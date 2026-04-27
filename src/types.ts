/**
 * @module types
 * Shared domain types used throughout the checkout package.
 */

// ── Common primitives ─────────────────────────────────────────────────────────

/** A HAL-style hypermedia link. */
export interface Link {
  readonly href: string;
}

/** HAL-style `_links` map. */
export type Links = Record<string, Link>;

/** Arbitrary key-value metadata attached to Checkout.com resources. */
export type Metadata = Record<string, unknown>;

/** A postal address. */
export interface Address {
  readonly address_line1?: string;
  readonly address_line2?: string;
  readonly city?: string;
  readonly state?: string;
  readonly zip?: string;
  readonly country?: string;
}

/** A phone number with country dial code. */
export interface Phone {
  readonly country_code?: string;
  readonly number?: string;
}

// ── Payment source / destination ─────────────────────────────────────────────

/**
 * Use a discriminated union or `Record<string, unknown>` for Source/Destination
 * to support all Checkout.com source types: token, card, instrument,
 * network_token, applepay, googlepay, bank_account, and local APMs.
 */
export type Source = { type: string } & Record<string, unknown>;
export type Destination = { type: string } & Record<string, unknown>;

// ── Pagination ────────────────────────────────────────────────────────────────

export interface PageInfo {
  readonly total_count: number;
  readonly limit?: number;
  readonly skip?: number;
}

// ── Request options ───────────────────────────────────────────────────────────

/** Per-request options, passed as the last argument to any service method. */
export interface RequestOptions {
  /**
   * Override the auto-generated `Cko-Idempotency-Key` for this request.
   *
   * @example
   * ```ts
   * await client.payments.request(req, { idempotencyKey: "order-42-attempt-1" });
   * ```
   */
  readonly idempotencyKey?: string;

  /**
   * Abort the request by passing an `AbortSignal`.
   *
   * @example
   * ```ts
   * const controller = new AbortController();
   * setTimeout(() => controller.abort(), 5_000);
   * await client.payments.request(req, { signal: controller.signal });
   * ```
   */
  readonly signal?: AbortSignal;
}

// ── Configuration ─────────────────────────────────────────────────────────────

/** API environments. */
export type Environment = "production" | "sandbox";

/** Retry configuration. */
export interface RetryConfig {
  /**
   * Maximum total attempts (initial + retries). Default: `4`.
   */
  readonly maxAttempts?: number;
  /**
   * Base delay in milliseconds for exponential backoff. Default: `500`.
   */
  readonly baseDelayMs?: number;
  /**
   * Maximum delay cap in milliseconds. Default: `30_000`.
   */
  readonly maxDelayMs?: number;
}

/**
 * Configuration for {@link CheckoutClient}.
 * Only `prefix` is required; all other fields have sensible defaults.
 */
export interface CheckoutConfig {
  /**
   * The first 8 characters of your `client_id`, excluding `"cli_"`.
   *
   * **Required.** Find it: Dashboard → Settings → Account details →
   * Connection settings.
   */
  readonly prefix: string;

  /**
   * Target environment. Default: `"production"`.
   */
  readonly environment?: Environment;

  // ── Authentication ──────────────────────────────────────────────────────────

  /**
   * OAuth 2.0 access key ID (recommended for server-to-server integrations).
   * Pair with {@link accessKeySecret}. Tokens are fetched, cached in-memory,
   * and proactively refreshed 90 s before expiry.
   */
  readonly accessKeyId?: string;

  /**
   * OAuth 2.0 access key secret.
   */
  readonly accessKeySecret?: string;

  /**
   * Static secret API key (`sk_...`).
   * Used when OAuth credentials are not configured.
   */
  readonly secretKey?: string;

  /**
   * Public API key (`pk_...`) for client-side tokenization only.
   */
  readonly publicKey?: string;

  // ── Connectivity ────────────────────────────────────────────────────────────

  /**
   * Route requests through AWS PrivateLink.
   * Base URL becomes `https://pl-{prefix}.api.checkout.com`.
   * Requires VPC endpoint setup and Checkout.com account allowlisting.
   */
  readonly privateLink?: boolean;

  // ── Request behaviour ───────────────────────────────────────────────────────

  /**
   * Prefix prepended to auto-generated idempotency keys.
   * Useful for log correlation: `"myapp-{uuid}"`.
   */
  readonly idempotencyKeyPrefix?: string;

  /**
   * Per-request timeout in milliseconds. Default: `30_000` (30 s).
   */
  readonly timeoutMs?: number;

  /**
   * Retry configuration. Defaults to 4 attempts with full-jitter backoff.
   */
  readonly retry?: RetryConfig;

  // ── Observability ───────────────────────────────────────────────────────────

  /**
   * Custom `fetch` implementation for mocking, proxies, or instrumentation.
   * Defaults to the global `fetch`.
   *
   * Must match the standard Fetch API signature:
   * `(input: string | URL | Request, init?: RequestInit) => Promise<Response>`
   */
  readonly fetch?: (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

  /**
   * Override the `User-Agent` header. Defaults to `"checkout-ts/{version}"`.
   */
  readonly userAgent?: string;

  /**
   * Custom logger. Receives `debug` and `warn` calls.
   * Defaults to `console` in development, silent in production.
   */
  readonly logger?: Logger;
}

// ── Logger ────────────────────────────────────────────────────────────────────

export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
}

/** A no-op logger (default when no logger is provided). */
export const noopLogger: Logger = {
  debug: () => undefined,
  warn: () => undefined,
};
