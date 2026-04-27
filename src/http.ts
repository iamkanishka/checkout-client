/**
 * @module http
 * Core HTTP engine used by all service classes.
 * Handles OAuth token caching, retry with full-jitter backoff,
 * idempotency key injection, and error parsing.
 */

import { CheckoutError } from "./errors/index.js";
import type { CheckoutConfig, RequestOptions } from "./types.js";
import {
  buildQuery,
  isRetryable,
  jitterDelay,
  newUUIDv4,
  requiresIdempotencyKey,
  sleep,
} from "./utils/index.js";

export const VERSION = "1.0.0";

/**
 * Explicit fetch function type — avoids `typeof globalThis.fetch` which
 * triggers TS7017 when the `dom` lib is not in scope.
 */
type FetchFn = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

// ── Token cache ───────────────────────────────────────────────────────────────

interface CachedToken {
  value: string;
  /** Epoch ms at which we should proactively refresh. */
  refreshAt: number;
}

const REFRESH_BUFFER_MS = 90_000;
const MIN_EXPIRY_MS = 2 * REFRESH_BUFFER_MS;

class TokenCache {
  private cached: CachedToken | null = null;
  private inflight: Promise<string> | null = null;

  constructor(
    private readonly keyId: string,
    private readonly keySecret: string,
    private readonly tokenUrl: string,
    private readonly fetchFn: FetchFn,
  ) {}

  async get(signal?: AbortSignal): Promise<string> {
    const now = Date.now();
    if (this.cached && now < this.cached.refreshAt) {
      return this.cached.value;
    }
    // Coalesce concurrent callers onto a single in-flight fetch.
    if (this.inflight) return this.inflight;

    this.inflight = this.fetchToken(signal).finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  invalidate(): void {
    this.cached = null;
  }

  private async fetchToken(signal?: AbortSignal): Promise<string> {
    const body = new URLSearchParams({ grant_type: "client_credentials" });
    // btoa() is a Web standard available in Node 16+ — avoids Buffer dependency.
    const credentials = btoa(`${this.keyId}:${this.keySecret}`);

    const resp = await this.fetchFn(this.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${credentials}`,
      },
      body: body.toString(),
      signal: signal ?? null,
    });

    const text = await resp.text();
    if (!resp.ok) {
      throw new Error(
        `checkout/auth: token server returned HTTP ${resp.status}: ${text}`,
      );
    }

    interface TokenResponse {
      access_token: string;
      expires_in: number;
    }
    const payload = JSON.parse(text) as TokenResponse;
    if (!payload.access_token) {
      throw new Error("checkout/auth: empty access_token in response");
    }

    const expiryMs = Math.max(payload.expires_in * 1000, MIN_EXPIRY_MS);
    this.cached = {
      value: payload.access_token,
      refreshAt: Date.now() + expiryMs - REFRESH_BUFFER_MS,
    };
    return payload.access_token;
  }
}

// ── HttpClient ────────────────────────────────────────────────────────────────

/** Internal HTTP client shared by all service classes. */
export class HttpClient {
  private readonly cfg: Required<
    Pick<
      CheckoutConfig,
      | "prefix"
      | "environment"
      | "privateLink"
      | "idempotencyKeyPrefix"
      | "timeoutMs"
      | "userAgent"
    >
  > & {
    retry: Required<NonNullable<CheckoutConfig["retry"]>>;
    fetch: FetchFn;
    logger: NonNullable<CheckoutConfig["logger"]>;
  };

  private readonly tokenCache: TokenCache | null;

  private readonly secretKey: string;
  private readonly publicKey: string;

  constructor(config: CheckoutConfig) {
    if (!config.prefix) {
      throw new TypeError(
        "checkout: config.prefix is required (first 8 chars of your client_id)",
      );
    }

    this.cfg = {
      prefix: config.prefix,
      environment: config.environment ?? "production",
      privateLink: config.privateLink ?? false,
      idempotencyKeyPrefix: config.idempotencyKeyPrefix ?? "",
      timeoutMs: config.timeoutMs ?? 30_000,
      userAgent: config.userAgent ?? `checkout-ts/${VERSION}`,
      retry: {
        maxAttempts: config.retry?.maxAttempts ?? 4,
        baseDelayMs: config.retry?.baseDelayMs ?? 500,
        maxDelayMs: config.retry?.maxDelayMs ?? 30_000,
      },
      fetch: config.fetch ?? ((input, init) => globalThis.fetch(input as string, init)),
      logger: config.logger ?? { debug: () => undefined, warn: () => undefined },
    };

    this.secretKey = config.secretKey ?? "";
    this.publicKey = config.publicKey ?? "";

    this.tokenCache =
      config.accessKeyId && config.accessKeySecret
        ? new TokenCache(
            config.accessKeyId,
            config.accessKeySecret,
            this.authUrl(),
            this.cfg.fetch,
          )
        : null;
  }

  // ── URL builders ──────────────────────────────────────────────────────────

  apiUrl(): string {
    const prefix = this.cfg.privateLink ? "pl-" : "";
    const domain =
      this.cfg.environment === "sandbox"
        ? ".api.sandbox.checkout.com"
        : ".api.checkout.com";
    return `https://${prefix}${this.cfg.prefix}${domain}`;
  }

  authUrl(): string {
    const domain =
      this.cfg.environment === "sandbox"
        ? ".access.sandbox.checkout.com"
        : ".access.checkout.com";
    return `https://${this.cfg.prefix}${domain}/connect/token`;
  }

  // ── Public HTTP verbs (used by service classes) ───────────────────────────

  get<T>(path: string, opts?: RequestOptions): Promise<T> {
    return this.request<T>("GET", path, undefined, opts);
  }

  post<T>(path: string, body?: unknown, opts?: RequestOptions): Promise<T> {
    return this.request<T>("POST", path, body, opts);
  }

  put<T>(path: string, body?: unknown, opts?: RequestOptions): Promise<T> {
    return this.request<T>("PUT", path, body, opts);
  }

  patch<T>(path: string, body?: unknown, opts?: RequestOptions): Promise<T> {
    return this.request<T>("PATCH", path, body, opts);
  }

  delete<T = void>(path: string, opts?: RequestOptions): Promise<T> {
    return this.request<T>("DELETE", path, undefined, opts);
  }

  /** Expose buildQuery for service classes that construct query strings. */
  buildQuery(
    params: Readonly<Record<string, string | number | boolean | undefined>>,
  ): string {
    return buildQuery(params);
  }

  // ── Core request loop ─────────────────────────────────────────────────────

  private async request<T>(
    method: string,
    path: string,
    body: unknown,
    opts?: RequestOptions,
  ): Promise<T> {
    const idempKey =
      opts?.idempotencyKey ??
      (requiresIdempotencyKey(method, path)
        ? this.cfg.idempotencyKeyPrefix
          ? `${this.cfg.idempotencyKeyPrefix}-${newUUIDv4()}`
          : newUUIDv4()
        : undefined);

    const { maxAttempts, baseDelayMs, maxDelayMs } = this.cfg.retry;
    let lastError: unknown;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (attempt > 0) {
        const delay = jitterDelay(attempt - 1, baseDelayMs, maxDelayMs);
        this.cfg.logger.warn("checkout: retrying request", {
          attempt,
          path,
          delayMs: delay,
        });
        await sleep(delay);
      }

      try {
        return await this.execute<T>(method, path, body, idempKey, opts?.signal);
      } catch (err) {
        lastError = err;
        if (err instanceof CheckoutError) {
          if (!isRetryable(err.statusCode)) throw err;
          if (err.isUnauthorized()) this.tokenCache?.invalidate();
        }
        // Network/transport errors will retry.
      }
    }

    throw lastError;
  }

  private async execute<T>(
    method: string,
    path: string,
    body: unknown,
    idempKey: string | undefined,
    signal: AbortSignal | undefined,
  ): Promise<T> {
    const url = `${this.apiUrl()}${path}`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": this.cfg.userAgent,
    };

    if (idempKey) headers["Cko-Idempotency-Key"] = idempKey;

    const token = await this.resolveAuth(signal);
    headers["Authorization"] = `Bearer ${token}`;

    this.cfg.logger.debug("checkout →", { method, url });

    const timeoutController = new AbortController();
    const timeoutId = setTimeout(
      () => timeoutController.abort(new Error(`checkout: timeout after ${this.cfg.timeoutMs}ms`)),
      this.cfg.timeoutMs,
    );

    // Combine caller signal with our timeout signal.
    const combinedSignal = signal
      ? AbortSignal.any([signal, timeoutController.signal])
      : timeoutController.signal;

    let resp: Response;
    try {
      resp = await this.cfg.fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : null,
        signal: combinedSignal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const text = await resp.text();

    this.cfg.logger.debug("checkout ←", {
      status: resp.status,
      requestId: resp.headers.get("Cko-Request-Id") ?? "",
    });

    if (resp.status < 200 || resp.status > 299) {
      const requestId = resp.headers.get("Cko-Request-Id") ?? "";
      throw new CheckoutError(resp.status, requestId, idempKey ?? "", text);
    }

    if (!text || method === "DELETE") return undefined as unknown as T;
    return JSON.parse(text) as T;
  }

  private async resolveAuth(signal?: AbortSignal): Promise<string> {
    if (this.tokenCache) return this.tokenCache.get(signal);
    if (this.secretKey) return this.secretKey;
    if (this.publicKey) return this.publicKey;
    throw new Error(
      "checkout: no credentials configured — set accessKeyId+accessKeySecret, secretKey, or publicKey",
    );
  }
}
