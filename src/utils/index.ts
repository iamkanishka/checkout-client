/**
 * @module utils
 * Internal utilities — not part of the public API.
 */

import { randomBytes } from "node:crypto";

// ── UUID v4 (crypto.randomBytes — no external deps) ──────────────────────────

/**
 * Generates an RFC 4122 version-4 UUID using Node's `crypto.randomBytes`.
 * Falls back to `crypto.randomUUID` if available (Node ≥ 15).
 */
export function newUUIDv4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const b = randomBytes(16);
  // Set version 4 and variant bits.
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  return [
    b.toString("hex", 0, 4),
    b.toString("hex", 4, 6),
    b.toString("hex", 6, 8),
    b.toString("hex", 8, 10),
    b.toString("hex", 10, 16),
  ].join("-");
}

// ── Idempotency ───────────────────────────────────────────────────────────────

/**
 * POST path prefixes that require a `Cko-Idempotency-Key`,
 * per the Checkout.com idempotency documentation.
 */
const IDEMPOTENT_PREFIXES = [
  "/payment-contexts",
  "/payments",
  "/transfers",
] as const;

/**
 * Returns `true` when a POST to `path` requires an idempotency key.
 */
export function requiresIdempotencyKey(method: string, path: string): boolean {
  if (method !== "POST") return false;
  const cleanPath = path.includes("?") ? path.slice(0, path.indexOf("?")) : path;
  return IDEMPOTENT_PREFIXES.some((p) => cleanPath.startsWith(p));
}

/**
 * Builds a URL query string from a partial record, omitting undefined/empty values.
 */
export function buildQuery(
  params: Readonly<Record<string, string | number | boolean | undefined>>,
): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== null) {
      qs.set(k, String(v));
    }
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

// ── Full-jitter exponential backoff ──────────────────────────────────────────

/**
 * Computes a full-jitter delay for the given attempt (0-indexed):
 *
 * ```
 * delay = random(0, min(base * 2^attempt, maxDelay))
 * ```
 *
 * `Math.random()` is used intentionally — retry jitter does not need
 * cryptographic randomness.
 */
export function jitterDelay(
  attempt: number,
  baseMs: number,
  maxMs: number,
): number {
  const window = Math.min(baseMs * Math.pow(2, attempt), maxMs);
  return Math.floor(Math.random() * window);
}

/**
 * Returns `true` for HTTP statuses that should trigger a retry.
 * 409 Conflict is intentionally excluded — callers decide.
 */
export function isRetryable(status: number): boolean {
  return status === 429 || status >= 500;
}

// ── Promise sleep ─────────────────────────────────────────────────────────────

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
