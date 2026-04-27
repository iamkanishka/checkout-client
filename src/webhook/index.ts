/**
 * @module webhook
 * HMAC-SHA256 signature verification for inbound Checkout.com webhooks.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

/** Thrown when the `Cko-Signature` header is missing or does not match. */
export class InvalidWebhookSignatureError extends Error {
  constructor() {
    super("checkout/webhook: invalid signature");
    this.name = "InvalidWebhookSignatureError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Top-level structure of a Checkout.com webhook notification. */
export interface WebhookEvent {
  readonly id: string;
  readonly type: string;
  readonly created_on: string;
  readonly data?: Record<string, unknown>;
}

/**
 * Verifies the HMAC-SHA256 signature of an inbound Checkout.com webhook.
 *
 * The signing key is the one you configure on the Workflows webhook action
 * in the Checkout.com Dashboard.
 *
 * Comparison is constant-time to prevent timing attacks.
 *
 * @throws {InvalidWebhookSignatureError} when the signature is missing or invalid
 *
 * @example
 * ```ts
 * import { verifyWebhook, InvalidWebhookSignatureError } from "checkout-sdk/webhook";
 *
 * app.post("/webhooks/checkout", (req, res) => {
 *   try {
 *     const event = verifyWebhook(req.headers["cko-signature"], req.body, process.env.CKO_WEBHOOK_KEY!);
 *     console.log(event.type, event.id);
 *     res.sendStatus(200);
 *   } catch (err) {
 *     if (err instanceof InvalidWebhookSignatureError) {
 *       res.sendStatus(403);
 *     } else {
 *       res.sendStatus(500);
 *     }
 *   }
 * });
 * ```
 */
export function verifyWebhook(
  /** Value of the `Cko-Signature` request header. */
  signature: string | string[] | undefined,
  /** Raw request body as a `Buffer` or `string`. */
  body: Buffer | string,
  /** Signing key configured on the Workflows webhook action. */
  signingKey: string,
): WebhookEvent {
  const sig = Array.isArray(signature) ? signature[0] : signature;
  if (!sig) throw new InvalidWebhookSignatureError();

  const rawBody = Buffer.isBuffer(body) ? body : Buffer.from(body, "utf8");
  const mac = createHmac("sha256", signingKey).update(rawBody).digest();
  const expected = Buffer.from(sig, "hex");

  if (
    mac.length !== expected.length ||
    !timingSafeEqual(mac, expected)
  ) {
    throw new InvalidWebhookSignatureError();
  }

  return JSON.parse(rawBody.toString("utf8")) as WebhookEvent;
}
