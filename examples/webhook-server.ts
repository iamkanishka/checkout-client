/**
 * @file examples/webhook-server.ts
 *
 * Production-ready webhook handler using Node's built-in `http` module.
 *
 * Run:
 *   CHECKOUT_WEBHOOK_KEY=your-signing-key npx tsx examples/webhook-server.ts
 */

import http from "node:http";
import { verifyWebhook, InvalidWebhookSignatureError } from "../src/webhook/index.js";
import type { WebhookEvent } from "../src/webhook/index.js";

const SIGNING_KEY = process.env["CHECKOUT_WEBHOOK_KEY"];
if (!SIGNING_KEY) throw new Error("CHECKOUT_WEBHOOK_KEY env var is required");

function collectBody(req: http.IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.url !== "/webhooks/checkout" || req.method !== "POST") {
    res.writeHead(404).end();
    return;
  }

  let event: WebhookEvent;
  try {
    const rawBody = await collectBody(req);
    const sig = req.headers["cko-signature"];
    event = verifyWebhook(sig, rawBody, SIGNING_KEY!);
  } catch (err) {
    if (err instanceof InvalidWebhookSignatureError) {
      console.warn("[webhook] rejected: invalid signature");
      res.writeHead(403).end();
      return;
    }
    console.error("[webhook] error reading body:", err);
    res.writeHead(500).end();
    return;
  }

  console.log(`[webhook] received type=${event.type} id=${event.id}`);

  // Dispatch by event type
  switch (event.type) {
    case "payment_captured":
      handlePaymentCaptured(event);
      break;
    case "payment_refunded":
      handlePaymentRefunded(event);
      break;
    case "payment_declined":
      handlePaymentDeclined(event);
      break;
    case "dispute_evidence_required":
      handleDisputeEvidenceRequired(event);
      break;
    default:
      console.log(`[webhook] unhandled event type: ${event.type}`);
  }

  // Always acknowledge quickly with 200
  res.writeHead(200).end();
});

function handlePaymentCaptured(event: WebhookEvent): void {
  const { id, amount, currency } = event.data as Record<string, unknown>;
  console.log(`[webhook] payment captured: id=${String(id)} amount=${String(amount)} ${String(currency)}`);
  // → fulfil order, send confirmation email, update database
}

function handlePaymentRefunded(event: WebhookEvent): void {
  const { action_id } = event.data as Record<string, unknown>;
  console.log(`[webhook] payment refunded: action_id=${String(action_id)}`);
}

function handlePaymentDeclined(event: WebhookEvent): void {
  const { response_summary } = event.data as Record<string, unknown>;
  console.warn(`[webhook] payment declined: ${String(response_summary)}`);
}

function handleDisputeEvidenceRequired(event: WebhookEvent): void {
  const { id } = event.data as Record<string, unknown>;
  console.warn(`[webhook] dispute evidence required: dispute_id=${String(id)}`);
  // → trigger your dispute management workflow
}

const PORT = process.env["PORT"] ? Number(process.env["PORT"]) : 8080;
server.listen(PORT, () => {
  console.log(`[webhook] server listening on http://localhost:${PORT}/webhooks/checkout`);
});
