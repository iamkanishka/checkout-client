/**
 * @module vault
 * Services for the Checkout.com vault and ancillary APIs.
 */

import type { HttpClient } from "../http.js";
import type { Links, RequestOptions } from "../types.js";
import { buildQuery } from "../utils/index.js";

// ── Tokens ────────────────────────────────────────────────────────────────────

export interface TokenRequest {
  readonly type: string;
  readonly number?: string;
  readonly expiry_month?: number;
  readonly expiry_year?: number;
  readonly cvv?: string;
  readonly name?: string;
}

export interface TokenResponse {
  readonly type: string;
  readonly token: string;
  readonly expires_on: string;
  readonly expiry_month: number;
  readonly expiry_year: number;
  readonly scheme: string;
  readonly last4: string;
  readonly bin: string;
  readonly name?: string;
}

export class TokensService {
  constructor(private readonly http: HttpClient) {}
  create(body: TokenRequest, opts?: RequestOptions): Promise<TokenResponse> {
    return this.http.post<TokenResponse>("/tokens", body, opts);
  }
}

// ── Instruments ───────────────────────────────────────────────────────────────

export interface CreateInstrumentRequest {
  readonly type: string;
  readonly token?: string;
  readonly customer?: Record<string, unknown>;
}

export interface InstrumentResponse {
  readonly id: string;
  readonly type: string;
  readonly fingerprint: string;
  readonly scheme: string;
  readonly last4: string;
  readonly bin: string;
  readonly expiry_month: number;
  readonly expiry_year: number;
}

export interface UpdateInstrumentRequest {
  readonly expiry_month?: number;
  readonly expiry_year?: number;
  readonly name?: string;
}

export class InstrumentsService {
  constructor(private readonly http: HttpClient) {}
  create(body: CreateInstrumentRequest, opts?: RequestOptions): Promise<InstrumentResponse> {
    return this.http.post<InstrumentResponse>("/instruments", body, opts);
  }
  get(instrumentId: string, opts?: RequestOptions): Promise<InstrumentResponse> {
    return this.http.get<InstrumentResponse>(`/instruments/${instrumentId}`, opts);
  }
  update(
    instrumentId: string,
    body: UpdateInstrumentRequest,
    opts?: RequestOptions
  ): Promise<InstrumentResponse> {
    return this.http.patch<InstrumentResponse>(`/instruments/${instrumentId}`, body, opts);
  }
  delete(instrumentId: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/instruments/${instrumentId}`, opts);
  }
  getBankAccountFieldFormatting(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>("/validation/bank-accounts", opts);
  }
}

// ── Customers ─────────────────────────────────────────────────────────────────

export interface CreateCustomerRequest {
  readonly email?: string;
  readonly name?: string;
  readonly phone?: Record<string, unknown>;
}

export interface CustomerResponse {
  readonly id: string;
  readonly email: string;
  readonly name: string;
}

export class CustomersService {
  constructor(private readonly http: HttpClient) {}
  create(body: CreateCustomerRequest, opts?: RequestOptions): Promise<CustomerResponse> {
    return this.http.post<CustomerResponse>("/customers", body, opts);
  }
  get(customerId: string, opts?: RequestOptions): Promise<CustomerResponse> {
    return this.http.get<CustomerResponse>(`/customers/${customerId}`, opts);
  }
  update(
    customerId: string,
    body: Partial<CreateCustomerRequest>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.patch(`/customers/${customerId}`, body, opts);
  }
  delete(customerId: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/customers/${customerId}`, opts);
  }
}

// ── Transfers ─────────────────────────────────────────────────────────────────

export interface TransferRequest {
  readonly transfer_type: string;
  readonly source?: Record<string, unknown>;
  readonly destination?: Record<string, unknown>;
  readonly amount: number;
  readonly currency: string;
  readonly reference?: string;
}

export interface TransferResponse {
  readonly id: string;
  readonly status: string;
  readonly reference?: string;
  readonly _links?: Links;
}

export class TransfersService {
  constructor(private readonly http: HttpClient) {}
  /** Initiates a transfer. A `Cko-Idempotency-Key` is auto-injected. */
  create(body: TransferRequest, opts?: RequestOptions): Promise<TransferResponse> {
    return this.http.post<TransferResponse>("/transfers", body, opts);
  }
  get(transferId: string, opts?: RequestOptions): Promise<TransferResponse> {
    return this.http.get<TransferResponse>(`/transfers/${transferId}`, opts);
  }
}

// ── Balances ──────────────────────────────────────────────────────────────────

export interface BalanceEntry {
  readonly descriptor: string;
  readonly holding: number;
  readonly payable: number;
  readonly currency: string;
}

export class BalancesService {
  constructor(private readonly http: HttpClient) {}
  get(entityId: string, opts?: RequestOptions): Promise<{ data: readonly BalanceEntry[] }> {
    return this.http.get(`/balances/${entityId}`, opts);
  }
}

// ── Forex ─────────────────────────────────────────────────────────────────────

export interface GetFXRatesParams {
  readonly product: string;
  readonly source: string;
  readonly currency_pairs: string;
  readonly processing_channel_id?: string;
}

export interface FXRate {
  readonly currency_pair: string;
  readonly exchange_rate: number;
}

export interface FXRatesResponse {
  readonly product: string;
  readonly source: string;
  readonly rates: readonly FXRate[];
  readonly invalid_currency_pairs?: readonly string[];
}

export class ForexService {
  constructor(private readonly http: HttpClient) {}
  getRates(params: GetFXRatesParams, opts?: RequestOptions): Promise<FXRatesResponse> {
    const q = buildQuery({
      product: params.product,
      source: params.source,
      currency_pairs: params.currency_pairs,
      processing_channel_id: params.processing_channel_id,
    });
    return this.http.get<FXRatesResponse>(`/forex/rates${q}`, opts);
  }
}

// ── Card Metadata ─────────────────────────────────────────────────────────────

export interface CardMetadataRequest {
  readonly source: Record<string, unknown>;
  readonly format?: string;
}

export interface CardMetadataResponse {
  readonly bin: string;
  readonly scheme: string;
  readonly scheme_local: string;
  readonly card_type: string;
  readonly card_category: string;
  readonly issuer: string;
  readonly issuer_country: string;
  readonly issuer_country_name: string;
  readonly product_id: string;
  readonly product_type: string;
}

export class CardMetadataService {
  constructor(private readonly http: HttpClient) {}
  get(body: CardMetadataRequest, opts?: RequestOptions): Promise<CardMetadataResponse> {
    return this.http.post<CardMetadataResponse>("/metadata/card", body, opts);
  }
}

// ── Network Tokens ────────────────────────────────────────────────────────────

export interface NetworkTokenResponse {
  readonly token_id: string;
  readonly token_status: string;
  readonly expires_on: string;
}

export interface CryptogramResponse {
  readonly token_id: string;
  readonly cryptogram: string;
  readonly expires_on: string;
}

export class NetworkTokensService {
  constructor(private readonly http: HttpClient) {}
  provision(body: Record<string, unknown>, opts?: RequestOptions): Promise<NetworkTokenResponse> {
    return this.http.post<NetworkTokenResponse>("/network-tokens", body, opts);
  }
  get(tokenId: string, opts?: RequestOptions): Promise<NetworkTokenResponse> {
    return this.http.get<NetworkTokenResponse>(`/network-tokens/${tokenId}`, opts);
  }
  requestCryptogram(
    tokenId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<CryptogramResponse> {
    return this.http.post<CryptogramResponse>(`/network-tokens/${tokenId}/cryptogram`, body, opts);
  }
  delete(tokenId: string, opts?: RequestOptions): Promise<void> {
    return this.http.patch(`/network-tokens/${tokenId}`, { status: "deleted" }, opts);
  }
}

// ── Account Updater ───────────────────────────────────────────────────────────

export class AccountUpdaterService {
  constructor(private readonly http: HttpClient) {}
  getUpdatedCredentials(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/account-updater/card-credentials", body, opts);
  }
}

// ── Apple Pay ─────────────────────────────────────────────────────────────────

export class ApplePayService {
  constructor(private readonly http: HttpClient) {}
  generateCSR(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/applepay/certificates/signingrequests", body, opts);
  }
  uploadCertificate(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/applepay/certificates", body, opts);
  }
  enrollDomain(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/applepay/domains", body, opts);
  }
}

// ── Google Pay ────────────────────────────────────────────────────────────────

export class GooglePayService {
  constructor(private readonly http: HttpClient) {}
  enrollEntity(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/google-pay/merchants", body, opts);
  }
  registerDomain(
    entityId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post(`/google-pay/merchants/${entityId}/domains`, body, opts);
  }
  getRegisteredDomains(entityId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/google-pay/merchants/${entityId}/domains`, opts);
  }
  getEnrollmentState(entityId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/google-pay/merchants/${entityId}`, opts);
  }
}

// ── Forward API ───────────────────────────────────────────────────────────────

export interface ForwardRequest {
  readonly destination: Record<string, unknown>;
  readonly reference?: string;
  readonly body?: string;
}

export class ForwardService {
  constructor(private readonly http: HttpClient) {}
  sendRequest(body: ForwardRequest, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.post("/forward", body, opts);
  }
  getRequest(forwardId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/forward/${forwardId}`, opts);
  }
  createSecret(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/forward/secrets", body, opts);
  }
  listSecrets(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get("/forward/secrets", opts);
  }
  updateSecret(
    secretId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.patch(`/forward/secrets/${secretId}`, body, opts);
  }
  deleteSecret(secretId: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/forward/secrets/${secretId}`, opts);
  }
}

// ── Compliance ────────────────────────────────────────────────────────────────

export interface ComplianceRequestRecord {
  readonly id: string;
  readonly status: string;
  readonly required_by: string;
  readonly type: string;
  readonly description: string;
}

export class ComplianceService {
  constructor(private readonly http: HttpClient) {}
  get(requestId: string, opts?: RequestOptions): Promise<ComplianceRequestRecord> {
    return this.http.get<ComplianceRequestRecord>(`/compliance/requests/${requestId}`, opts);
  }
  respond(
    requestId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post(`/compliance/requests/${requestId}/responses`, body, opts);
  }
}

// ── Agentic Commerce ──────────────────────────────────────────────────────────

export interface DelegatedTokenRequest {
  readonly principal: Record<string, unknown>;
  readonly agent: Record<string, unknown>;
  readonly constraints: Record<string, unknown>;
}

export interface DelegatedTokenResponse {
  readonly token: string;
  readonly expires_on: string;
}

export class AgenticCommerceService {
  constructor(private readonly http: HttpClient) {}
  createDelegatedToken(
    body: DelegatedTokenRequest,
    opts?: RequestOptions
  ): Promise<DelegatedTokenResponse> {
    return this.http.post<DelegatedTokenResponse>(
      "/agentic-commerce/delegated-payment-tokens",
      body,
      opts
    );
  }
}

// ── Sessions (Standalone 3DS) ─────────────────────────────────────────────────

export interface ThreeDSSessionResponse {
  readonly id: string;
  readonly session_secret?: string;
  readonly status: string;
  readonly next_actions?: readonly string[];
  readonly _links?: Links;
}

export class SessionsService {
  constructor(private readonly http: HttpClient) {}
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<ThreeDSSessionResponse> {
    return this.http.post<ThreeDSSessionResponse>("/sessions", body, opts);
  }
  get(sessionId: string, opts?: RequestOptions): Promise<ThreeDSSessionResponse> {
    return this.http.get<ThreeDSSessionResponse>(`/sessions/${sessionId}`, opts);
  }
  update(
    sessionId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<ThreeDSSessionResponse> {
    return this.http.put<ThreeDSSessionResponse>(`/sessions/${sessionId}`, body, opts);
  }
  complete(sessionId: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/sessions/${sessionId}/complete`, undefined, opts);
  }
  update3DSMethodCompletion(
    sessionId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.put(`/sessions/${sessionId}/3ds-method-completion`, body, opts);
  }
}

// ── Reports ───────────────────────────────────────────────────────────────────

export interface Report {
  readonly id: string;
  readonly created_on: string;
  readonly type: string;
  readonly description: string;
  readonly from: string;
  readonly to: string;
  readonly files?: readonly Record<string, unknown>[];
}

export class ReportsService {
  constructor(private readonly http: HttpClient) {}
  list(opts?: RequestOptions): Promise<{ count: number; data: readonly Report[] }> {
    return this.http.get("/reporting/reports", opts);
  }
  get(reportId: string, opts?: RequestOptions): Promise<Report> {
    return this.http.get<Report>(`/reporting/reports/${reportId}`, opts);
  }
  getFile(
    reportId: string,
    fileId: string,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.get(`/reporting/reports/${reportId}/files/${fileId}`, opts);
  }
}

// ── Financial Actions ─────────────────────────────────────────────────────────

export interface FinancialActionsParams {
  readonly from?: string;
  readonly to?: string;
  readonly entity_id?: string;
  readonly action_id?: string;
  readonly limit?: number;
  readonly skip?: number;
}

export class FinancialActionsService {
  constructor(private readonly http: HttpClient) {}
  list(
    params: FinancialActionsParams = {},
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    const q = buildQuery(params as Record<string, string | number | undefined>);
    return this.http.get(`/reporting/statements${q}`, opts);
  }
}
