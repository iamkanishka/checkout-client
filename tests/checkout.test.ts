/**
 * Test suite for checkout-client
 *
 * All tests use a mock `fetch` — no live API calls.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { CheckoutClient, CheckoutError } from "../src/index.js";
import { verifyWebhook, InvalidWebhookSignatureError } from "../src/webhook/index.js";
import { createHmac } from "crypto";
 

// ── Helpers ───────────────────────────────────────────────────────────────────

function mockFetch(status: number, body: unknown): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name: string) => (name === "Cko-Request-Id" ? "req_test_123" : null),
    },
    text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)),
  }) as unknown as typeof fetch;
}

function makeClient(fetchFn: typeof fetch, prefix = "testpfx1") {
  return new CheckoutClient({
    prefix,
    environment: "sandbox",
    secretKey: "sk_sbox_test",
    fetch: fetchFn,
    retry: { maxAttempts: 1 },
  });
}

function sigHeader(key: string, body: string): string {
  return createHmac("sha256", key).update(body).digest("hex");
}

// ── Constructor ───────────────────────────────────────────────────────────────

describe("CheckoutClient constructor", () => {
  it("throws when prefix is empty", () => {
    expect(() => new CheckoutClient({ prefix: "", secretKey: "sk_test" })).toThrow(
      /prefix is required/i,
    );
  });

  it("creates a client when prefix is provided", () => {
    const c = new CheckoutClient({ prefix: "abcd1234", secretKey: "sk_test" });
    expect(c).toBeInstanceOf(CheckoutClient);
  });

  it("exposes all service namespaces", () => {
    const c = new CheckoutClient({ prefix: "abcd1234", secretKey: "sk_test" });
    expect(c.payments).toBeDefined();
    expect(c.flow).toBeDefined();
    expect(c.paymentLinks).toBeDefined();
    expect(c.hostedPayments).toBeDefined();
    expect(c.paymentContexts).toBeDefined();
    expect(c.paymentSetups).toBeDefined();
    expect(c.paymentMethods).toBeDefined();
    expect(c.tokens).toBeDefined();
    expect(c.instruments).toBeDefined();
    expect(c.customers).toBeDefined();
    expect(c.transfers).toBeDefined();
    expect(c.balances).toBeDefined();
    expect(c.forex).toBeDefined();
    expect(c.cardMetadata).toBeDefined();
    expect(c.networkTokens).toBeDefined();
    expect(c.accountUpdater).toBeDefined();
    expect(c.applePay).toBeDefined();
    expect(c.googlePay).toBeDefined();
    expect(c.forward).toBeDefined();
    expect(c.compliance).toBeDefined();
    expect(c.agenticCommerce).toBeDefined();
    expect(c.sessions).toBeDefined();
    expect(c.reports).toBeDefined();
    expect(c.financialActions).toBeDefined();
    expect(c.disputes).toBeDefined();
    expect(c.workflows).toBeDefined();
    expect(c.cardholders).toBeDefined();
    expect(c.cardholderAccessTokens).toBeDefined();
    expect(c.cards).toBeDefined();
    expect(c.controls).toBeDefined();
    expect(c.controlProfiles).toBeDefined();
    expect(c.controlGroups).toBeDefined();
    expect(c.issuingTransactions).toBeDefined();
    expect(c.issuingDisputes).toBeDefined();
    expect(c.issuingSandbox).toBeDefined();
    expect(c.platformEntities).toBeDefined();
    expect(c.platformInstruments).toBeDefined();
    expect(c.payoutSchedules).toBeDefined();
    expect(c.reserveRules).toBeDefined();
    expect(c.identityApplicants).toBeDefined();
    expect(c.identityVerification).toBeDefined();
    expect(c.amlScreening).toBeDefined();
    expect(c.faceAuth).toBeDefined();
    expect(c.idDocuments).toBeDefined();
  });
});

// ── URL construction ──────────────────────────────────────────────────────────

describe("URL construction", () => {
  it("targets sandbox when environment=sandbox", async () => {
    const fetchFn = mockFetch(201, { id: "pay_1", status: "Authorized" });
    await makeClient(fetchFn).payments.request({ currency: "GBP" });
    const url = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(url).toContain("sandbox.checkout.com");
  });

  it("targets production when environment=production", async () => {
    const fetchFn = mockFetch(201, { id: "pay_1", status: "Authorized" });
    const c = new CheckoutClient({
      prefix: "testpfx1",
      secretKey: "sk_test",
      fetch: fetchFn,
      retry: { maxAttempts: 1 },
    });
    await c.payments.request({ currency: "GBP" });
    const url = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(url).toContain("testpfx1.api.checkout.com");
    expect(url).not.toContain("sandbox");
  });

  it("uses PrivateLink prefix when privateLink=true", async () => {
    const fetchFn = mockFetch(201, { id: "pay_1", status: "Authorized" });
    const c = new CheckoutClient({
      prefix: "testpfx1",
      secretKey: "sk_test",
      privateLink: true,
      fetch: fetchFn,
      retry: { maxAttempts: 1 },
    });
    await c.payments.request({ currency: "GBP" });
    const url = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(url).toContain("pl-testpfx1.api.checkout.com");
  });
});

// ── Authentication ────────────────────────────────────────────────────────────

describe("Authentication", () => {
  it("sends Bearer Authorization header with static secret key", async () => {
    const fetchFn = mockFetch(201, { id: "pay_1" });
    await makeClient(fetchFn).payments.request({ currency: "GBP" });
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer sk_sbox_test");
  });

  it("fetches OAuth token when accessKeyId+accessKeySecret are set", async () => {
    let callCount = 0;
    const fetchFn = vi.fn().mockImplementation((url: string) => {
      callCount++;
      if ((url as string).includes("/connect/token")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          text: () => Promise.resolve(JSON.stringify({ access_token: "tok_oauth", expires_in: 3600 })),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 201,
        headers: { get: () => null },
        text: () => Promise.resolve(JSON.stringify({ id: "pay_1", status: "Authorized" })),
      });
    }) as unknown as typeof fetch;

    const c = new CheckoutClient({
      prefix: "testpfx1",
      environment: "sandbox",
      accessKeyId: "ack_test",
      accessKeySecret: "secret",
      fetch: fetchFn,
      retry: { maxAttempts: 1 },
    });

    await c.payments.request({ currency: "GBP" });
    // First call: token endpoint. Second call: payments.
    expect(callCount).toBe(2);
    const paymentCallHeaders = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[1][1].headers as Record<string, string>;
    expect(paymentCallHeaders["Authorization"]).toBe("Bearer tok_oauth");
  });

  it("caches OAuth token and does not re-fetch on subsequent requests", async () => {
    let tokenFetches = 0;
    const fetchFn = vi.fn().mockImplementation((url: string) => {
      if ((url as string).includes("/connect/token")) {
        tokenFetches++;
        return Promise.resolve({
          ok: true,
          status: 200,
          text: () => Promise.resolve(JSON.stringify({ access_token: "tok_cached", expires_in: 3600 })),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 201,
        headers: { get: () => null },
        text: () => Promise.resolve(JSON.stringify({ id: "pay_1" })),
      });
    }) as unknown as typeof fetch;

    const c = new CheckoutClient({
      prefix: "testpfx1",
      environment: "sandbox",
      accessKeyId: "ack_test",
      accessKeySecret: "secret",
      fetch: fetchFn,
      retry: { maxAttempts: 1 },
    });

    await c.payments.request({ currency: "GBP" });
    await c.payments.request({ currency: "GBP" });
    await c.payments.request({ currency: "GBP" });

    expect(tokenFetches).toBe(1);
  });
});

// ── Idempotency ───────────────────────────────────────────────────────────────

describe("Idempotency", () => {
  it("auto-injects Cko-Idempotency-Key on POST /payments", async () => {
    const fetchFn = mockFetch(201, { id: "pay_1", status: "Authorized" });
    await makeClient(fetchFn).payments.request({ currency: "GBP" });
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Cko-Idempotency-Key"]).toBeTruthy();
    // Should look like a UUID v4
    expect(headers["Cko-Idempotency-Key"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it("auto-injects Cko-Idempotency-Key on POST /transfers", async () => {
    const fetchFn = mockFetch(202, { id: "xfer_1", status: "pending" });
    await makeClient(fetchFn).transfers.create({ transfer_type: "commission", amount: 1000, currency: "GBP" });
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Cko-Idempotency-Key"]).toBeTruthy();
  });

  it("auto-injects Cko-Idempotency-Key on POST /payment-contexts", async () => {
    const fetchFn = mockFetch(201, { id: "ctx_1" });
    await makeClient(fetchFn).paymentContexts.request({ currency: "GBP" });
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Cko-Idempotency-Key"]).toBeTruthy();
  });

  it("respects custom idempotencyKey option", async () => {
    const fetchFn = mockFetch(201, { id: "pay_1" });
    await makeClient(fetchFn).payments.request({ currency: "GBP" }, { idempotencyKey: "my-custom-key" });
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Cko-Idempotency-Key"]).toBe("my-custom-key");
  });

  it("prepends idempotencyKeyPrefix to auto-generated keys", async () => {
    const fetchFn = mockFetch(201, { id: "pay_1" });
    const c = new CheckoutClient({
      prefix: "testpfx1",
      secretKey: "sk_sbox_test",
      idempotencyKeyPrefix: "myapp",
      fetch: fetchFn,
      retry: { maxAttempts: 1 },
    });
    await c.payments.request({ currency: "GBP" });
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Cko-Idempotency-Key"]).toMatch(/^myapp-/);
  });

  it("does NOT inject idempotency key on GET requests", async () => {
    const fetchFn = mockFetch(200, { id: "pay_1", status: "Captured" });
    await makeClient(fetchFn).payments.get("pay_1");
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Cko-Idempotency-Key"]).toBeUndefined();
  });

  it("does NOT inject idempotency key on POST /customers", async () => {
    const fetchFn = mockFetch(201, { id: "cus_1" });
    await makeClient(fetchFn).customers.create({ email: "test@example.com" });
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Cko-Idempotency-Key"]).toBeUndefined();
  });
});

// ── CheckoutError ─────────────────────────────────────────────────────────────

describe("CheckoutError", () => {
  it("throws CheckoutError on 422 with error_codes parsed", async () => {
    const fetchFn = mockFetch(422, {
      error_type: "request_invalid",
      error_codes: ["amount_invalid"],
      message: "Validation failed",
    });
    await expect(makeClient(fetchFn).payments.request({ currency: "GBP" })).rejects.toMatchObject({
      statusCode: 422,
      errorCodes: ["amount_invalid"],
      apiMessage: "Validation failed",
      errorType: "request_invalid",
      requestId: "req_test_123",
    });
  });

  it("is instanceof CheckoutError", async () => {
    const fetchFn = mockFetch(404, { message: "Not found" });
    try {
      await makeClient(fetchFn).payments.get("pay_missing");
      throw new Error("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(CheckoutError);
    }
  });

  it("predicate helpers work correctly", () => {
    const cases: [number, string, boolean][] = [
      [404, "isNotFound", true],
      [429, "isRateLimited", true],
      [409, "isConflict", true],
      [401, "isUnauthorized", true],
      [403, "isForbidden", true],
      [422, "isValidationError", true],
      [500, "isServerError", true],
      [503, "isServerError", true],
      [200, "isNotFound", false],
      [400, "isRateLimited", false],
    ];
    for (const [status, method, expected] of cases) {
      const err = new CheckoutError(status, "", "", "{}");
      expect((err as unknown as Record<string, () => boolean>)[method]()).toBe(expected);
    }
  });

  it("Error message contains status code and requestId", () => {
    const err = new CheckoutError(422, "req_abc", "", JSON.stringify({ message: "bad", error_codes: ["x"] }));
    expect(err.message).toContain("422");
    expect(err.message).toContain("req_abc");
    expect(err.message).toContain("bad");
    expect(err.message).toContain("x");
  });
});

// ── Retry ─────────────────────────────────────────────────────────────────────

describe("Retry behaviour", () => {
  it("retries on 429 and succeeds on third attempt", async () => {
    let calls = 0;
    const fetchFn = vi.fn().mockImplementation(() => {
      calls++;
      if (calls < 3) {
        return Promise.resolve({
          ok: false,
          status: 429,
          headers: { get: () => null },
          text: () => Promise.resolve("{}"),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 201,
        headers: { get: () => null },
        text: () => Promise.resolve(JSON.stringify({ id: "pay_1", status: "Authorized" })),
      });
    }) as unknown as typeof fetch;

    const c = new CheckoutClient({
      prefix: "testpfx1",
      secretKey: "sk_sbox_test",
      environment: "sandbox",
      fetch: fetchFn,
      retry: { maxAttempts: 5, baseDelayMs: 0, maxDelayMs: 0 },
    });

    const result = await c.payments.request({ currency: "GBP" });
    expect(result.id).toBe("pay_1");
    expect(calls).toBe(3);
  });

  it("retries on 500 and succeeds", async () => {
    let calls = 0;
    const fetchFn = vi.fn().mockImplementation(() => {
      calls++;
      if (calls === 1) {
        return Promise.resolve({ ok: false, status: 500, headers: { get: () => null }, text: () => Promise.resolve("{}") });
      }
      return Promise.resolve({ ok: true, status: 201, headers: { get: () => null }, text: () => Promise.resolve(JSON.stringify({ id: "pay_1" })) });
    }) as unknown as typeof fetch;

    const c = new CheckoutClient({ prefix: "testpfx1", secretKey: "sk_test", environment: "sandbox", fetch: fetchFn, retry: { maxAttempts: 3, baseDelayMs: 0, maxDelayMs: 0 } });
    const result = await c.payments.request({ currency: "GBP" });
    expect(result.id).toBe("pay_1");
    expect(calls).toBe(2);
  });

  it("does NOT retry on 400", async () => {
    let calls = 0;
    const fetchFn = vi.fn().mockImplementation(() => {
      calls++;
      return Promise.resolve({ ok: false, status: 400, headers: { get: () => null }, text: () => Promise.resolve(JSON.stringify({ error_codes: ["bad"] })) });
    }) as unknown as typeof fetch;

    const c = new CheckoutClient({ prefix: "testpfx1", secretKey: "sk_test", environment: "sandbox", fetch: fetchFn, retry: { maxAttempts: 5, baseDelayMs: 0, maxDelayMs: 0 } });
    await expect(c.payments.request({ currency: "GBP" })).rejects.toThrow(CheckoutError);
    expect(calls).toBe(1);
  });

  it("does NOT retry on 409", async () => {
    let calls = 0;
    const fetchFn = vi.fn().mockImplementation(() => {
      calls++;
      return Promise.resolve({ ok: false, status: 409, headers: { get: () => null }, text: () => Promise.resolve("{}") });
    }) as unknown as typeof fetch;

    const c = new CheckoutClient({ prefix: "testpfx1", secretKey: "sk_test", environment: "sandbox", fetch: fetchFn, retry: { maxAttempts: 5, baseDelayMs: 0, maxDelayMs: 0 } });
    await expect(c.payments.request({ currency: "GBP" })).rejects.toBeInstanceOf(CheckoutError);
    expect(calls).toBe(1);
  });

  it("exhausts retries and throws last error", async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: false, status: 503, headers: { get: () => null }, text: () => Promise.resolve("{}") }) as unknown as typeof fetch;
    const c = new CheckoutClient({ prefix: "testpfx1", secretKey: "sk_test", environment: "sandbox", fetch: fetchFn, retry: { maxAttempts: 3, baseDelayMs: 0, maxDelayMs: 0 } });
    const err = await c.payments.request({ currency: "GBP" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CheckoutError);
    expect((err as CheckoutError).statusCode).toBe(503);
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(3);
  });
});

// ── Payments API ──────────────────────────────────────────────────────────────

describe("PaymentsService", () => {
  it("request → POST /payments with correct body", async () => {
    const fetchFn = mockFetch(201, { id: "pay_abc", status: "Authorized", amount: 10000, currency: "GBP" });
    const c = makeClient(fetchFn);
    const resp = await c.payments.request({ amount: 10000, currency: "GBP", source: { type: "token", token: "tok_test" } });
    expect(resp.id).toBe("pay_abc");
    expect(resp.status).toBe("Authorized");
    const call = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(call[0]).toContain("/payments");
    expect(call[1].method).toBe("POST");
    const body = JSON.parse(call[1].body as string) as Record<string, unknown>;
    expect(body["currency"]).toBe("GBP");
    expect(body["amount"]).toBe(10000);
  });

  it("get → GET /payments/{id}", async () => {
    const fetchFn = mockFetch(200, { id: "pay_xyz", status: "Captured" });
    const resp = await makeClient(fetchFn).payments.get("pay_xyz");
    expect(resp.status).toBe("Captured");
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("/payments/pay_xyz");
  });

  it("getActions → GET /payments/{id}/actions", async () => {
    const fetchFn = mockFetch(200, [{ id: "act_1", type: "Authorization" }]);
    const actions = await makeClient(fetchFn).payments.getActions("pay_1");
    expect(actions).toHaveLength(1);
    expect(actions[0]?.id).toBe("act_1");
  });

  it("capture → POST /payments/{id}/captures with idempotency key", async () => {
    const fetchFn = mockFetch(202, { action_id: "act_cap_1" });
    const resp = await makeClient(fetchFn).payments.capture("pay_1", { amount: 5000 });
    expect(resp.action_id).toBe("act_cap_1");
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Cko-Idempotency-Key"]).toBeTruthy();
  });

  it("refund → POST /payments/{id}/refunds", async () => {
    const fetchFn = mockFetch(202, { action_id: "act_ref_1" });
    const resp = await makeClient(fetchFn).payments.refund("pay_1", { amount: 2500 });
    expect(resp.action_id).toBe("act_ref_1");
  });

  it("void → POST /payments/{id}/voids", async () => {
    const fetchFn = mockFetch(202, { action_id: "act_void_1" });
    const resp = await makeClient(fetchFn).payments.void("pay_1");
    expect(resp.action_id).toBe("act_void_1");
  });

  it("reverse → POST /payments/{id}/reversals", async () => {
    const fetchFn = mockFetch(202, { action_id: "act_rev_1" });
    const resp = await makeClient(fetchFn).payments.reverse("pay_1");
    expect(resp.action_id).toBe("act_rev_1");
  });

  it("cancelRetry → POST /payments/{id}/cancellations", async () => {
    const fetchFn = mockFetch(202, { action_id: "act_can_1" });
    const resp = await makeClient(fetchFn).payments.cancelRetry("pay_1");
    expect(resp.action_id).toBe("act_can_1");
  });

  it("incrementAuthorization → POST /payments/{id}/authorizations", async () => {
    const fetchFn = mockFetch(202, { action_id: "act_inc_1" });
    const resp = await makeClient(fetchFn).payments.incrementAuthorization("pay_1", { amount: 5000 });
    expect(resp.action_id).toBe("act_inc_1");
  });

  it("list → GET /payments?reference=ORD-1&limit=10", async () => {
    const fetchFn = mockFetch(200, { total_count: 3, data: [] });
    const resp = await makeClient(fetchFn).payments.list({ reference: "ORD-1", limit: 10 });
    expect(resp.total_count).toBe(3);
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("reference=ORD-1");
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("limit=10");
  });

  it("search → POST /payments/search", async () => {
    const fetchFn = mockFetch(200, { total_count: 5, data: [] });
    const resp = await makeClient(fetchFn).payments.search({ reference: "ORD-2" });
    expect(resp.total_count).toBe(5);
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("/payments/search");
  });
});

// ── Transfers ─────────────────────────────────────────────────────────────────

describe("TransfersService", () => {
  it("create injects idempotency key", async () => {
    const fetchFn = mockFetch(202, { id: "xfer_1", status: "pending" });
    await makeClient(fetchFn).transfers.create({ transfer_type: "commission", amount: 1000, currency: "GBP" });
    const headers = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].headers as Record<string, string>;
    expect(headers["Cko-Idempotency-Key"]).toBeTruthy();
  });

  it("get → GET /transfers/{id}", async () => {
    const fetchFn = mockFetch(200, { id: "xfer_1", status: "completed" });
    const resp = await makeClient(fetchFn).transfers.get("xfer_1");
    expect(resp.id).toBe("xfer_1");
  });
});

// ── Forex ─────────────────────────────────────────────────────────────────────

describe("ForexService", () => {
  it("getRates → GET /forex/rates with query params", async () => {
    const fetchFn = mockFetch(200, { product: "card_payouts", source: "visa", rates: [{ currency_pair: "GBPUSD", exchange_rate: 1.27 }] });
    const resp = await makeClient(fetchFn).forex.getRates({ product: "card_payouts", source: "visa", currency_pairs: "GBPUSD" });
    expect(resp.rates).toHaveLength(1);
    expect(resp.rates[0]?.currency_pair).toBe("GBPUSD");
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("currency_pairs=GBPUSD");
  });
});

// ── Balances ──────────────────────────────────────────────────────────────────

describe("BalancesService", () => {
  it("get → GET /balances/{entityId}", async () => {
    const fetchFn = mockFetch(200, { data: [{ currency: "GBP", holding: 100000, payable: 50000 }] });
    const resp = await makeClient(fetchFn).balances.get("ent_1");
    expect(resp.data).toHaveLength(1);
    expect(resp.data[0]?.currency).toBe("GBP");
  });
});

// ── Disputes ──────────────────────────────────────────────────────────────────

describe("DisputesService", () => {
  it("list → GET /disputes with filters", async () => {
    const fetchFn = mockFetch(200, { total_count: 2, data: [{ id: "dis_1" }, { id: "dis_2" }] });
    const resp = await makeClient(fetchFn).disputes.list({ limit: 10, statuses: "evidence_required" });
    expect(resp.total_count).toBe(2);
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("statuses=evidence_required");
  });

  it("accept → POST /disputes/{id}/accept", async () => {
    const fetchFn = mockFetch(204, null);
    await makeClient(fetchFn).disputes.accept("dis_1");
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("/disputes/dis_1/accept");
  });

  it("uploadFile → POST /files", async () => {
    const fetchFn = mockFetch(200, { id: "file_abc" });
    const resp = await makeClient(fetchFn).disputes.uploadFile({ purpose: "dispute_evidence" });
    expect(resp["id"]).toBe("file_abc");
  });
});

// ── Workflows ─────────────────────────────────────────────────────────────────

describe("WorkflowsService", () => {
  it("create → POST /workflows", async () => {
    const fetchFn = mockFetch(201, { id: "wf_1" });
    const resp = await makeClient(fetchFn).workflows.create({ name: "test", active: true });
    expect(resp.id).toBe("wf_1");
  });

  it("list → GET /workflows", async () => {
    const fetchFn = mockFetch(200, { data: [{ id: "wf_1", name: "test", active: true }] });
    const resp = await makeClient(fetchFn).workflows.list();
    expect(resp.data).toHaveLength(1);
    expect(resp.data[0]?.id).toBe("wf_1");
  });

  it("delete → DELETE /workflows/{id}", async () => {
    const fetchFn = mockFetch(204, null);
    await makeClient(fetchFn).workflows.delete("wf_1");
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("/workflows/wf_1");
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].method).toBe("DELETE");
  });
});

// ── Cardholders ───────────────────────────────────────────────────────────────

describe("CardholdersService", () => {
  it("create → POST /issuing/cardholders", async () => {
    const fetchFn = mockFetch(201, { id: "crh_1", type: "individual", status: "active" });
    const resp = await makeClient(fetchFn).cardholders.create({ type: "individual", first_name: "Jane", last_name: "Smith" });
    expect(resp.id).toBe("crh_1");
  });

  it("get → GET /issuing/cardholders/{id}", async () => {
    const fetchFn = mockFetch(200, { id: "crh_1", type: "individual", status: "active" });
    const resp = await makeClient(fetchFn).cardholders.get("crh_1");
    expect(resp.id).toBe("crh_1");
  });
});

// ── Cards ─────────────────────────────────────────────────────────────────────

describe("CardsService", () => {
  it("create → POST /issuing/cards", async () => {
    const fetchFn = mockFetch(201, { id: "crd_1", type: "virtual", status: "inactive" });
    const resp = await makeClient(fetchFn).cards.create({ type: "virtual", cardholder_id: "crh_1", card_product_id: "pro_1" });
    expect(resp.id).toBe("crd_1");
  });

  it("activate → POST /issuing/cards/{id}/activate", async () => {
    const fetchFn = mockFetch(204, null);
    await makeClient(fetchFn).cards.activate("crd_1");
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("/issuing/cards/crd_1/activate");
  });

  it("suspend → POST /issuing/cards/{id}/suspend", async () => {
    const fetchFn = mockFetch(204, null);
    await makeClient(fetchFn).cards.suspend("crd_1", { reason: "lost" });
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("/issuing/cards/crd_1/suspend");
  });

  it("revoke → POST /issuing/cards/{id}/revoke", async () => {
    const fetchFn = mockFetch(204, null);
    await makeClient(fetchFn).cards.revoke("crd_1", { reason: "stolen" });
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("/issuing/cards/crd_1/revoke");
  });
});

// ── Platform Entities ─────────────────────────────────────────────────────────

describe("PlatformEntitiesService", () => {
  it("onboard → POST /accounts/entities", async () => {
    const fetchFn = mockFetch(200, { id: "ent_new", status: "pending" });
    const resp = await makeClient(fetchFn).platformEntities.onboard({ reference: "m-001" });
    expect(resp.id).toBe("ent_new");
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("/accounts/entities");
  });
});

// ── Sessions (3DS) ────────────────────────────────────────────────────────────

describe("SessionsService", () => {
  it("create → POST /sessions", async () => {
    const fetchFn = mockFetch(201, { id: "sid_1", status: "pending" });
    const resp = await makeClient(fetchFn).sessions.create({ source: { type: "card" } });
    expect(resp.id).toBe("sid_1");
  });
});

// ── Agentic Commerce ──────────────────────────────────────────────────────────

describe("AgenticCommerceService", () => {
  it("createDelegatedToken → POST /agentic-commerce/delegated-payment-tokens", async () => {
    const fetchFn = mockFetch(201, { token: "dpt_abc", expires_on: "2025-12-31T23:59:59Z" });
    const resp = await makeClient(fetchFn).agenticCommerce.createDelegatedToken({
      principal: { type: "customer", customer_id: "cus_1" },
      agent: { name: "bot-v1" },
      constraints: { max_amount: 5000, currency: "GBP" },
    });
    expect(resp.token).toBe("dpt_abc");
  });
});

// ── Forward ───────────────────────────────────────────────────────────────────

describe("ForwardService", () => {
  it("createSecret → POST /forward/secrets", async () => {
    const fetchFn = mockFetch(201, { id: "sec_1" });
    const resp = await makeClient(fetchFn).forward.createSecret({ key: "my-key", value: "secret" });
    expect(resp["id"]).toBe("sec_1");
  });

  it("deleteSecret → DELETE /forward/secrets/{id}", async () => {
    const fetchFn = mockFetch(204, null);
    await makeClient(fetchFn).forward.deleteSecret("sec_1");
    expect((fetchFn as ReturnType<typeof vi.fn>).mock.calls[0][1].method).toBe("DELETE");
  });
});

// ── Compliance ────────────────────────────────────────────────────────────────

describe("ComplianceService", () => {
  it("get → GET /compliance/requests/{id}", async () => {
    const fetchFn = mockFetch(200, { id: "creq_1", status: "pending", required_by: "2025-12-31", type: "kyc", description: "KYC required" });
    const resp = await makeClient(fetchFn).compliance.get("creq_1");
    expect(resp.status).toBe("pending");
  });
});

// ── Identity Applicants ───────────────────────────────────────────────────────

describe("IdentityApplicantsService", () => {
  it("create → POST /identity/applicants", async () => {
    const fetchFn = mockFetch(201, { id: "app_1", first_name: "Jane", last_name: "Smith", email: "jane@ex.com", status: "pending", created_at: "2025-01-01" });
    const resp = await makeClient(fetchFn).identityApplicants.create({ first_name: "Jane", last_name: "Smith" });
    expect(resp.id).toBe("app_1");
  });
});

// ── Reports ───────────────────────────────────────────────────────────────────

describe("ReportsService", () => {
  it("list → GET /reporting/reports", async () => {
    const fetchFn = mockFetch(200, { count: 2, data: [{ id: "rep_1" }, { id: "rep_2" }] });
    const resp = await makeClient(fetchFn).reports.list();
    expect(resp.count).toBe(2);
  });
});

// ── Webhook verification ──────────────────────────────────────────────────────

describe("verifyWebhook", () => {
  it("returns parsed event when signature is valid", () => {
    const key = "test-signing-key";
    const body = JSON.stringify({ id: "evt_1", type: "payment_captured", created_on: "2025-01-01" });
    const sig = sigHeader(key, body);
    const event = verifyWebhook(sig, body, key);
    expect(event.id).toBe("evt_1");
    expect(event.type).toBe("payment_captured");
  });

  it("throws InvalidWebhookSignatureError when signature is wrong", () => {
    expect(() => verifyWebhook("deadbeef", "{}", "correct-key")).toThrow(InvalidWebhookSignatureError);
  });

  it("throws InvalidWebhookSignatureError when signature is missing", () => {
    expect(() => verifyWebhook(undefined, "{}", "key")).toThrow(InvalidWebhookSignatureError);
  });

  it("throws InvalidWebhookSignatureError when signature is empty string", () => {
    expect(() => verifyWebhook("", "{}", "key")).toThrow(InvalidWebhookSignatureError);
  });

  it("accepts a Buffer body", () => {
    const key = "key";
    const body = Buffer.from(JSON.stringify({ id: "evt_2", type: "payment_refunded", created_on: "2025-01-01" }));
    const sig = createHmac("sha256", key).update(body).digest("hex");
    const event = verifyWebhook(sig, body, key);
    expect(event.type).toBe("payment_refunded");
  });

  it("accepts an array signature (Express multi-header)", () => {
    const key = "k";
    const body = JSON.stringify({ id: "evt_3", type: "x", created_on: "2025" });
    const sig = sigHeader(key, body);
    const event = verifyWebhook([sig, "ignored"], body, key);
    expect(event.id).toBe("evt_3");
  });
});

// ── AbortSignal ───────────────────────────────────────────────────────────────

describe("AbortSignal support", () => {
  it("propagates AbortSignal to fetch", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchFn = vi.fn().mockRejectedValue(new DOMException("aborted", "AbortError")) as unknown as typeof fetch;
    const c = makeClient(fetchFn);
    await expect(c.payments.request({ currency: "GBP" }, { signal: controller.signal })).rejects.toThrow();
  });
});

// ── No-credentials error ──────────────────────────────────────────────────────

describe("No credentials", () => {
  it("throws when no credentials are configured", async () => {
    const c = new CheckoutClient({ prefix: "testpfx1", fetch: mockFetch(200, {}), retry: { maxAttempts: 1 } });
    await expect(c.payments.get("pay_1")).rejects.toThrow(/no credentials/i);
  });
});
