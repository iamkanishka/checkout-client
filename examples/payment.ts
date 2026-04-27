/**
 * @file examples/payment.ts
 *
 * Demonstrates a complete payment lifecycle using checkout-client.
 *
 * Run:
 *   CHECKOUT_PREFIX=abcd1234 \
 *   CHECKOUT_ACCESS_KEY_ID=ack_... \
 *   CHECKOUT_ACCESS_KEY_SECRET=... \
 *   npx tsx examples/payment.ts
 */

import { CheckoutClient, CheckoutError } from "../src/index.js";

function mustEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

async function main(): Promise<void> {
  // ── 1. Create client ───────────────────────────────────────────────────────
  const client = new CheckoutClient({
    prefix: mustEnv("CHECKOUT_PREFIX"),
    environment: "sandbox",
    accessKeyId: process.env["CHECKOUT_ACCESS_KEY_ID"],
    accessKeySecret: process.env["CHECKOUT_ACCESS_KEY_SECRET"],
    secretKey: process.env["CHECKOUT_SECRET_KEY"],
    retry: { maxAttempts: 4, baseDelayMs: 500, maxDelayMs: 30_000 },
    logger: {
      debug: (msg, meta) => console.log(`[debug] ${msg}`, meta ?? ""),
      warn: (msg, meta) => console.warn(`[warn]  ${msg}`, meta ?? ""),
    },
  });

  const orderId = `ORD-${Date.now()}`;
  console.log(`\nProcessing order ${orderId}...\n`);

  try {
    // ── 2. Request a payment (auth only) ──────────────────────────────────────
    console.log("1. Requesting payment...");
    const payment = await client.payments.request(
      {
        amount: 10_000, // GBP £100.00 in minor units
        currency: "GBP",
        reference: orderId,
        capture: false,
        source: {
          type: "card",
          number: "4242424242424242",
          expiry_month: 12,
          expiry_year: 2027,
          cvv: "100",
        },
        customer: {
          email: "jane@example.com",
          name: "Jane Smith",
        },
      },
      { idempotencyKey: `${orderId}-request` },
    );

    console.log(`   ✓ Payment ${payment.id} — status=${payment.status} approved=${payment.approved}`);

    if (!payment.approved) {
      console.log(`   ✗ Declined: ${payment.response_summary}`);
      return;
    }

    // ── 3. Capture ────────────────────────────────────────────────────────────
    console.log("2. Capturing...");
    const capture = await client.payments.capture(
      payment.id,
      { reference: `${orderId}-capture` },
      { idempotencyKey: `${orderId}-capture` },
    );
    console.log(`   ✓ Captured — action_id=${capture.action_id}`);

    // ── 4. Get full details ───────────────────────────────────────────────────
    console.log("3. Fetching payment details...");
    const detail = await client.payments.get(payment.id);
    console.log(`   ✓ Status: ${detail.status}`);

    // ── 5. Partial refund ─────────────────────────────────────────────────────
    console.log("4. Issuing partial refund (£25.00)...");
    const refund = await client.payments.refund(
      payment.id,
      { amount: 2_500, reference: `${orderId}-refund` },
      { idempotencyKey: `${orderId}-refund` },
    );
    console.log(`   ✓ Refunded — action_id=${refund.action_id}`);

    // ── 6. Actions ────────────────────────────────────────────────────────────
    console.log("5. Fetching all actions...");
    const actions = await client.payments.getActions(payment.id);
    console.log(`   ✓ ${actions.length} action(s):`);
    for (const a of actions) {
      console.log(`      - ${a.type}: ${a.response_summary} (${a.amount})`);
    }

    // ── 7. FX rates ───────────────────────────────────────────────────────────
    console.log("6. Fetching FX rates...");
    const rates = await client.forex.getRates({
      product: "card_payouts",
      source: "visa",
      currency_pairs: "GBPUSD,GBPEUR",
    });
    console.log(`   ✓ ${rates.rates.length} rate(s):`);
    for (const r of rates.rates) {
      console.log(`      ${r.currency_pair}: ${r.exchange_rate}`);
    }

    console.log("\n✅ All steps completed successfully.\n");
  } catch (err) {
    if (err instanceof CheckoutError) {
      console.error(`\n❌ API Error HTTP ${err.statusCode} [${err.requestId}]`);
      console.error(`   Type:    ${err.errorType}`);
      console.error(`   Message: ${err.apiMessage}`);
      if (err.errorCodes.length > 0) {
        console.error(`   Codes:   ${err.errorCodes.join(", ")}`);
      }
    } else {
      throw err;
    }
  }
}

main().catch(console.error);
