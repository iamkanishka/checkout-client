/**
 * @module payments
 * Services for the Checkout.com Payments, Flow, Payment Links, Hosted Payments,
 * Payment Contexts, Payment Setups, and Payment Methods APIs.
 */

import type { HttpClient } from "../http.js";
import type { Links, Metadata, RequestOptions, Source, Destination } from "../types.js";
import { buildQuery } from "../utils/index.js";

// ── Shared types ──────────────────────────────────────────────────────────────

export interface PaymentResponse {
  readonly id: string;
  readonly action_id: string;
  readonly amount: number;
  readonly currency: string;
  readonly approved: boolean;
  readonly status: string;
  readonly auth_code: string;
  readonly response_code: string;
  readonly response_summary: string;
  readonly reference: string;
  readonly customer?: Record<string, unknown>;
  readonly source?: Record<string, unknown>;
  readonly balances?: Record<string, unknown>;
  readonly "3ds"?: Record<string, unknown>;
  readonly risk?: Record<string, unknown>;
  readonly processed_on?: string;
  readonly expires_on?: string;
  readonly scheme?: string;
  readonly metadata?: Metadata;
  readonly _links?: Links;
}

export interface PaymentListResponse {
  readonly total_count: number;
  readonly data: readonly PaymentResponse[];
}

export interface PaymentAction {
  readonly id: string;
  readonly type: string;
  readonly processed_on: string;
  readonly amount: number;
  readonly approved: boolean;
  readonly auth_code: string;
  readonly response_code: string;
  readonly response_summary: string;
  readonly reference: string;
  readonly metadata?: Metadata;
}

export interface ActionResponse {
  readonly action_id: string;
  readonly reference?: string;
  readonly _links?: Links;
}

// ── Payments ──────────────────────────────────────────────────────────────────

export interface PaymentRequest {
  readonly source?: Source;
  readonly destination?: Destination;
  readonly amount?: number;
  readonly currency: string;
  readonly reference?: string;
  readonly payment_type?: string;
  readonly capture?: boolean;
  readonly capture_on?: string;
  readonly customer?: Record<string, unknown>;
  readonly billing_descriptor?: Record<string, unknown>;
  readonly shipping?: Record<string, unknown>;
  readonly "3ds"?: Record<string, unknown>;
  readonly risk?: Record<string, unknown>;
  readonly marketplace?: Record<string, unknown>;
  readonly processing_channel_id?: string;
  readonly merchant_initiated?: boolean;
  readonly metadata?: Metadata;
  readonly description?: string;
}

export interface ListPaymentsParams {
  readonly reference?: string;
  readonly limit?: number;
  readonly skip?: number;
}

export interface CaptureRequest {
  readonly amount?: number;
  readonly reference?: string;
  readonly description?: string;
  readonly metadata?: Metadata;
}

export interface RefundRequest {
  readonly amount?: number;
  readonly reference?: string;
  readonly description?: string;
  readonly metadata?: Metadata;
}

export interface VoidRequest {
  readonly reference?: string;
  readonly metadata?: Metadata;
}

export interface ReverseRequest {
  readonly reference?: string;
  readonly metadata?: Metadata;
}

export interface IncrementAuthRequest {
  readonly amount: number;
  readonly reference?: string;
  readonly metadata?: Metadata;
}

export interface SearchRequest {
  readonly reference?: string;
  readonly limit?: number;
  readonly skip?: number;
}

/** Payments service — 11 operations. */
export class PaymentsService {
  constructor(private readonly http: HttpClient) {}

  /** Initiates a payment or payout. A `Cko-Idempotency-Key` is auto-injected. */
  request(body: PaymentRequest, opts?: RequestOptions): Promise<PaymentResponse> {
    return this.http.post<PaymentResponse>("/payments", body, opts);
  }

  /** Returns payments matching `params.reference`, newest first. */
  list(params: ListPaymentsParams = {}, opts?: RequestOptions): Promise<PaymentListResponse> {
    const q = buildQuery({ reference: params.reference, limit: params.limit, skip: params.skip });
    return this.http.get<PaymentListResponse>(`/payments${q}`, opts);
  }

  /** Retrieves full payment details by ID. */
  get(paymentId: string, opts?: RequestOptions): Promise<PaymentResponse> {
    return this.http.get<PaymentResponse>(`/payments/${paymentId}`, opts);
  }

  /** Returns all actions taken on a payment. */
  getActions(paymentId: string, opts?: RequestOptions): Promise<readonly PaymentAction[]> {
    return this.http.get<readonly PaymentAction[]>(`/payments/${paymentId}/actions`, opts);
  }

  /** Increments an existing authorization. */
  incrementAuthorization(
    paymentId: string,
    body: IncrementAuthRequest,
    opts?: RequestOptions
  ): Promise<ActionResponse> {
    return this.http.post<ActionResponse>(`/payments/${paymentId}/authorizations`, body, opts);
  }

  /** Cancels a scheduled payment retry. */
  cancelRetry(paymentId: string, opts?: RequestOptions): Promise<ActionResponse> {
    return this.http.post<ActionResponse>(`/payments/${paymentId}/cancellations`, undefined, opts);
  }

  /** Captures an authorized payment. Omit `body.amount` for a full capture. */
  capture(
    paymentId: string,
    body: CaptureRequest = {},
    opts?: RequestOptions
  ): Promise<ActionResponse> {
    return this.http.post<ActionResponse>(`/payments/${paymentId}/captures`, body, opts);
  }

  /** Refunds a captured payment. Omit `body.amount` for a full refund. */
  refund(
    paymentId: string,
    body: RefundRequest = {},
    opts?: RequestOptions
  ): Promise<ActionResponse> {
    return this.http.post<ActionResponse>(`/payments/${paymentId}/refunds`, body, opts);
  }

  /** Reverses a payment. */
  reverse(
    paymentId: string,
    body: ReverseRequest = {},
    opts?: RequestOptions
  ): Promise<ActionResponse> {
    return this.http.post<ActionResponse>(`/payments/${paymentId}/reversals`, body, opts);
  }

  /** Voids an uncaptured authorization. */
  void(paymentId: string, body: VoidRequest = {}, opts?: RequestOptions): Promise<ActionResponse> {
    return this.http.post<ActionResponse>(`/payments/${paymentId}/voids`, body, opts);
  }

  /** Searches payments using structured filters. */
  search(body: SearchRequest, opts?: RequestOptions): Promise<PaymentListResponse> {
    return this.http.post<PaymentListResponse>("/payments/search", body, opts);
  }
}

// ── Flow ─────────────────────────────────────────────────────────────────────

export interface FlowSessionRequest {
  readonly amount: number;
  readonly currency: string;
  readonly reference?: string;
  readonly success_url?: string;
  readonly failure_url?: string;
  readonly processing_channel_id?: string;
  readonly metadata?: Metadata;
}

export interface FlowSessionResponse {
  readonly id: string;
  readonly status: string;
  readonly _links?: Links;
}

/** Flow hosted-payment-sessions service — 3 operations. */
export class FlowService {
  constructor(private readonly http: HttpClient) {}

  createSession(body: FlowSessionRequest, opts?: RequestOptions): Promise<FlowSessionResponse> {
    return this.http.post<FlowSessionResponse>("/payment-sessions", body, opts);
  }

  submitSession(
    sessionId: string,
    body: unknown,
    opts?: RequestOptions
  ): Promise<FlowSessionResponse> {
    return this.http.post<FlowSessionResponse>(`/payment-sessions/${sessionId}/submit`, body, opts);
  }

  createAndSubmit(body: FlowSessionRequest, opts?: RequestOptions): Promise<FlowSessionResponse> {
    return this.http.post<FlowSessionResponse>("/payment-sessions/collect", body, opts);
  }
}

// ── Payment Links ─────────────────────────────────────────────────────────────

export interface CreatePaymentLinkRequest {
  readonly amount: number;
  readonly currency: string;
  readonly reference?: string;
  readonly expires_on?: string;
  readonly metadata?: Metadata;
}

export interface PaymentLinkResponse {
  readonly id: string;
  readonly expires_on?: string;
  readonly _links?: Links;
}

/** Payment Links service — 2 operations. */
export class PaymentLinksService {
  constructor(private readonly http: HttpClient) {}

  create(body: CreatePaymentLinkRequest, opts?: RequestOptions): Promise<PaymentLinkResponse> {
    return this.http.post<PaymentLinkResponse>("/payment-links", body, opts);
  }

  get(linkId: string, opts?: RequestOptions): Promise<PaymentLinkResponse> {
    return this.http.get<PaymentLinkResponse>(`/payment-links/${linkId}`, opts);
  }
}

// ── Hosted Payments Page ──────────────────────────────────────────────────────

export interface HostedPageRequest {
  readonly amount: number;
  readonly currency: string;
  readonly reference?: string;
  readonly success_url?: string;
  readonly failure_url?: string;
  readonly cancel_url?: string;
  readonly metadata?: Metadata;
}

export interface HostedPageResponse {
  readonly id: string;
  readonly _links?: Links;
}

/** Hosted Payments Page service — 2 operations. */
export class HostedPaymentsService {
  constructor(private readonly http: HttpClient) {}

  create(body: HostedPageRequest, opts?: RequestOptions): Promise<HostedPageResponse> {
    return this.http.post<HostedPageResponse>("/hosted-payments", body, opts);
  }

  get(pageId: string, opts?: RequestOptions): Promise<HostedPageResponse> {
    return this.http.get<HostedPageResponse>(`/hosted-payments/${pageId}`, opts);
  }
}

// ── Payment Contexts ──────────────────────────────────────────────────────────

export interface PaymentContextRequest {
  readonly source?: Source;
  readonly amount?: number;
  readonly currency: string;
  readonly processing_channel_id?: string;
}

export interface PaymentContextResponse {
  readonly id: string;
  readonly partner_metadata?: Record<string, unknown>;
  readonly _links?: Links;
}

/** Payment Contexts service — 2 operations. */
export class PaymentContextsService {
  constructor(private readonly http: HttpClient) {}

  /** Creates a payment context. A `Cko-Idempotency-Key` is auto-injected. */
  request(body: PaymentContextRequest, opts?: RequestOptions): Promise<PaymentContextResponse> {
    return this.http.post<PaymentContextResponse>("/payment-contexts", body, opts);
  }

  get(contextId: string, opts?: RequestOptions): Promise<PaymentContextResponse> {
    return this.http.get<PaymentContextResponse>(`/payment-contexts/${contextId}`, opts);
  }
}

// ── Payment Setups ────────────────────────────────────────────────────────────

export interface PaymentSetupResponse {
  readonly id: string;
  readonly status: string;
  readonly _links?: Links;
}

/** Payment Setups service — 4 operations. */
export class PaymentSetupsService {
  constructor(private readonly http: HttpClient) {}

  create(body: unknown, opts?: RequestOptions): Promise<PaymentSetupResponse> {
    return this.http.post<PaymentSetupResponse>("/payment-setups", body, opts);
  }

  update(setupId: string, body: unknown, opts?: RequestOptions): Promise<PaymentSetupResponse> {
    return this.http.put<PaymentSetupResponse>(`/payment-setups/${setupId}`, body, opts);
  }

  get(setupId: string, opts?: RequestOptions): Promise<PaymentSetupResponse> {
    return this.http.get<PaymentSetupResponse>(`/payment-setups/${setupId}`, opts);
  }

  confirm(setupId: string, body?: unknown, opts?: RequestOptions): Promise<PaymentSetupResponse> {
    return this.http.post<PaymentSetupResponse>(`/payment-setups/${setupId}/confirm`, body, opts);
  }
}

// ── Payment Methods ───────────────────────────────────────────────────────────

/** Payment Methods service — 1 operation. */
export class PaymentMethodsService {
  constructor(private readonly http: HttpClient) {}

  list(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>("/payment-methods", opts);
  }
}
