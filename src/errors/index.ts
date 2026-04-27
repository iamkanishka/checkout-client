/**
 * @module errors
 *
 * Defines {@link CheckoutError} — the typed error returned for every
 * non-2xx response from the Checkout.com API.
 */

/** Shape of the Checkout.com error response body. */
interface ErrorBody {
  readonly error_type?: string;
  readonly error_codes?: readonly string[];
  readonly message?: string;
}

/**
 * Thrown whenever the Checkout.com API returns a non-2xx HTTP status.
 *
 * ```ts
 * import { CheckoutError } from "checkout-sdk/errors";
 *
 * try {
 *   await client.payments.request({ ... });
 * } catch (err) {
 *   if (err instanceof CheckoutError) {
 *     console.log(err.statusCode, err.requestId, err.errorCodes);
 *   }
 * }
 * ```
 */
export class CheckoutError extends Error {
  /** HTTP status code. */
  readonly statusCode: number;

  /**
   * Value of the `Cko-Request-Id` response header.
   * Always include this when contacting Checkout.com support.
   */
  readonly requestId: string;

  /**
   * The `Cko-Idempotency-Key` that was sent with the request,
   * if one was injected or provided.
   */
  readonly idempotencyKey: string;

  /** Checkout.com `error_type` field, e.g. `"request_invalid"`. */
  readonly errorType: string;

  /** Individual validation error codes, e.g. `["amount_invalid"]`. */
  readonly errorCodes: readonly string[];

  /** Human-readable error summary from the response body. */
  readonly apiMessage: string;

  /** The complete, unmodified response body for debugging. */
  readonly rawBody: string;

  constructor(
    statusCode: number,
    requestId: string,
    idempotencyKey: string,
    rawBody: string,
  ) {
    let errorType = "";
    let errorCodes: readonly string[] = [];
    let apiMessage = "";

    try {
      const parsed = JSON.parse(rawBody) as ErrorBody;
      errorType = parsed.error_type ?? "";
      errorCodes = parsed.error_codes ?? [];
      apiMessage = parsed.message ?? "";
    } catch {
      // Non-JSON body — leave fields empty.
    }

    const parts: string[] = [`checkout: HTTP ${statusCode}`];
    if (requestId) parts.push(`[request_id=${requestId}]`);
    if (apiMessage) parts.push(apiMessage);
    if (errorCodes.length > 0) parts.push(`(codes: ${errorCodes.join(", ")})`);

    super(parts.join(" "));
    this.name = "CheckoutError";

    this.statusCode = statusCode;
    this.requestId = requestId;
    this.idempotencyKey = idempotencyKey;
    this.errorType = errorType;
    this.errorCodes = errorCodes;
    this.apiMessage = apiMessage;
    this.rawBody = rawBody;

    // Maintain proper prototype chain in transpiled ES5+ code.
    Object.setPrototypeOf(this, new.target.prototype);
  }

  /** Returns `true` when the error is a 404 Not Found response. */
  isNotFound(): boolean {
    return this.statusCode === 404;
  }

  /**
   * Returns `true` when the error is a 429 Too Many Requests response.
   * The client will have already exhausted its configured retry attempts.
   */
  isRateLimited(): boolean {
    return this.statusCode === 429;
  }

  /**
   * Returns `true` when the error is a 409 Conflict response.
   * This typically indicates an idempotency key collision.
   */
  isConflict(): boolean {
    return this.statusCode === 409;
  }

  /** Returns `true` when the error is a 401 Unauthorized response. */
  isUnauthorized(): boolean {
    return this.statusCode === 401;
  }

  /** Returns `true` when the error is a 403 Forbidden response. */
  isForbidden(): boolean {
    return this.statusCode === 403;
  }

  /** Returns `true` when the error is a 422 Unprocessable Entity response. */
  isValidationError(): boolean {
    return this.statusCode === 422;
  }

  /** Returns `true` when the error is a 5xx server error. */
  isServerError(): boolean {
    return this.statusCode >= 500;
  }
}
