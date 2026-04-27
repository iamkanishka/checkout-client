/**
 * @module issuing
 * Services for Card Issuing, Platforms, and Identity APIs.
 */

import type { HttpClient } from "../http.js";
import type { RequestOptions } from "../types.js";

// ── Cardholders ───────────────────────────────────────────────────────────────

export interface CreateCardholderRequest {
  readonly type: "individual" | "corporate";
  readonly first_name?: string;
  readonly middle_name?: string;
  readonly last_name?: string;
  readonly email?: string;
  readonly phone_number?: Record<string, unknown>;
  readonly date_of_birth?: string;
  readonly billing_address?: Record<string, unknown>;
  readonly residency?: string;
  readonly reference?: string;
}

export interface CardholderResponse {
  readonly id: string;
  readonly type: string;
  readonly first_name: string;
  readonly last_name: string;
  readonly email: string;
  readonly status: string;
  readonly reference?: string;
  readonly created_date: string;
  readonly last_modified_date: string;
}

export class CardholdersService {
  constructor(private readonly http: HttpClient) {}
  create(body: CreateCardholderRequest, opts?: RequestOptions): Promise<CardholderResponse> {
    return this.http.post<CardholderResponse>("/issuing/cardholders", body, opts);
  }
  get(cardholderId: string, opts?: RequestOptions): Promise<CardholderResponse> {
    return this.http.get<CardholderResponse>(`/issuing/cardholders/${cardholderId}`, opts);
  }
  update(
    cardholderId: string,
    body: Partial<CreateCardholderRequest>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.patch(`/issuing/cardholders/${cardholderId}`, body, opts);
  }
  listCards(cardholderId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/issuing/cardholders/${cardholderId}/cards`, opts);
  }
}

// ── Cardholder Access Tokens ──────────────────────────────────────────────────

export interface AccessTokenResponse {
  readonly token: string;
  readonly token_type: string;
  readonly expires_on: string;
}

export class CardholderAccessTokensService {
  constructor(private readonly http: HttpClient) {}
  request(
    cardholderId: string,
    body: { type?: string } = {},
    opts?: RequestOptions
  ): Promise<AccessTokenResponse> {
    return this.http.post<AccessTokenResponse>(
      `/issuing/cardholders/${cardholderId}/access-tokens`,
      body,
      opts
    );
  }
}

// ── Cards ─────────────────────────────────────────────────────────────────────

export interface CreateCardRequest {
  readonly type: "virtual" | "physical";
  readonly cardholder_id: string;
  readonly card_product_id: string;
  readonly lifetime?: Record<string, unknown>;
  readonly reference?: string;
  readonly display_name?: string;
  readonly shipping_instructions?: Record<string, unknown>;
}

export interface CardResponse {
  readonly id: string;
  readonly display_name?: string;
  readonly last_four: string;
  readonly expiry_month: number;
  readonly expiry_year: number;
  readonly billing_currency: string;
  readonly issuing_country: string;
  readonly reference?: string;
  readonly cardholder_id: string;
  readonly card_product_id: string;
  readonly status: string;
  readonly type: string;
  readonly created_date: string;
}

export class CardsService {
  constructor(private readonly http: HttpClient) {}
  create(body: CreateCardRequest, opts?: RequestOptions): Promise<CardResponse> {
    return this.http.post<CardResponse>("/issuing/cards", body, opts);
  }
  get(cardId: string, opts?: RequestOptions): Promise<CardResponse> {
    return this.http.get<CardResponse>(`/issuing/cards/${cardId}`, opts);
  }
  update(cardId: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.patch(`/issuing/cards/${cardId}`, body, opts);
  }
  getCredentials(cardId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/issuing/cards/${cardId}/credentials`, opts);
  }
  activate(cardId: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/issuing/cards/${cardId}/activate`, undefined, opts);
  }
  suspend(cardId: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/issuing/cards/${cardId}/suspend`, body, opts);
  }
  revoke(cardId: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/issuing/cards/${cardId}/revoke`, body, opts);
  }
  renew(cardId: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/issuing/cards/${cardId}/renew`, body, opts);
  }
  scheduleRevocation(
    cardId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.post(`/issuing/cards/${cardId}/revoke/schedule`, body, opts);
  }
  deleteScheduledRevocation(cardId: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/issuing/cards/${cardId}/revoke/schedule`, opts);
  }
  enrol3DS(cardId: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/issuing/cards/${cardId}/3ds-enrollment`, body, opts);
  }
  get3DSEnrollment(cardId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/issuing/cards/${cardId}/3ds-enrollment`, opts);
  }
  update3DSEnrollment(
    cardId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.patch(`/issuing/cards/${cardId}/3ds-enrollment`, body, opts);
  }
}

// ── Controls ──────────────────────────────────────────────────────────────────

export interface ControlResponse {
  readonly id: string;
  readonly target_id: string;
  readonly control_type: string;
  readonly description: string;
  readonly created_date: string;
}

export class ControlsService {
  constructor(private readonly http: HttpClient) {}
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<ControlResponse> {
    return this.http.post<ControlResponse>("/issuing/controls", body, opts);
  }
  listByTarget(targetId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/issuing/controls?target_id=${targetId}`, opts);
  }
  get(controlId: string, opts?: RequestOptions): Promise<ControlResponse> {
    return this.http.get<ControlResponse>(`/issuing/controls/${controlId}`, opts);
  }
  update(controlId: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.put(`/issuing/controls/${controlId}`, body, opts);
  }
  delete(controlId: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/issuing/controls/${controlId}`, opts);
  }
}

// ── Control Profiles ──────────────────────────────────────────────────────────

export class ControlProfilesService {
  constructor(private readonly http: HttpClient) {}
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.post("/issuing/control-profiles", body, opts);
  }
  list(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get("/issuing/control-profiles", opts);
  }
  get(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/issuing/control-profiles/${id}`, opts);
  }
  update(id: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.patch(`/issuing/control-profiles/${id}`, body, opts);
  }
  delete(id: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/issuing/control-profiles/${id}`, opts);
  }
  addTarget(id: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/issuing/control-profiles/${id}/targets`, body, opts);
  }
  removeTarget(id: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/issuing/control-profiles/${id}/targets/remove`, body, opts);
  }
}

// ── Control Groups ────────────────────────────────────────────────────────────

export class ControlGroupsService {
  constructor(private readonly http: HttpClient) {}
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.post("/issuing/control-groups", body, opts);
  }
  listByTarget(targetId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/issuing/control-groups?target_id=${targetId}`, opts);
  }
  get(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/issuing/control-groups/${id}`, opts);
  }
  delete(id: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/issuing/control-groups/${id}`, opts);
  }
}

// ── Issuing Transactions ──────────────────────────────────────────────────────

export class IssuingTransactionsService {
  constructor(private readonly http: HttpClient) {}
  list(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get("/issuing/transactions", opts);
  }
  get(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/issuing/transactions/${id}`, opts);
  }
}

// ── Issuing Disputes ──────────────────────────────────────────────────────────

export interface IssuingDisputeResponse {
  readonly id: string;
  readonly status: string;
  readonly amount: number;
  readonly currency: string;
  readonly reason_code: string;
  readonly reference?: string;
  readonly created_date: string;
}

export class IssuingDisputesService {
  constructor(private readonly http: HttpClient) {}
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<IssuingDisputeResponse> {
    return this.http.post<IssuingDisputeResponse>("/issuing/disputes", body, opts);
  }
  get(id: string, opts?: RequestOptions): Promise<IssuingDisputeResponse> {
    return this.http.get<IssuingDisputeResponse>(`/issuing/disputes/${id}`, opts);
  }
  cancel(id: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/issuing/disputes/${id}/cancel`, undefined, opts);
  }
  escalate(id: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/issuing/disputes/${id}/escalate`, undefined, opts);
  }
}

// ── Issuing Sandbox ───────────────────────────────────────────────────────────

export class IssuingSandboxService {
  constructor(private readonly http: HttpClient) {}
  simulateAuthorization(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/issuing/simulate/authorizations", body, opts);
  }
  simulateIncrementalAuthorization(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/issuing/simulate/authorizations/increment", body, opts);
  }
  simulateClearing(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/issuing/simulate/clearing", body, opts);
  }
  simulateRefund(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/issuing/simulate/refunds", body, opts);
  }
  simulateReversal(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/issuing/simulate/reversals", body, opts);
  }
}

// ── Platform Entities ─────────────────────────────────────────────────────────

export interface EntityResponse {
  readonly id: string;
  readonly reference?: string;
  readonly status: string;
  readonly capabilities?: Record<string, unknown>;
}

export class PlatformEntitiesService {
  constructor(private readonly http: HttpClient) {}
  onboard(body: Record<string, unknown>, opts?: RequestOptions): Promise<EntityResponse> {
    return this.http.post<EntityResponse>("/accounts/entities", body, opts);
  }
  get(entityId: string, opts?: RequestOptions): Promise<EntityResponse> {
    return this.http.get<EntityResponse>(`/accounts/entities/${entityId}`, opts);
  }
  update(
    entityId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<EntityResponse> {
    return this.http.put<EntityResponse>(`/accounts/entities/${entityId}`, body, opts);
  }
  uploadFile(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/accounts/files", body, opts);
  }
  getFile(fileId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/accounts/files/${fileId}`, opts);
  }
  listMembers(entityId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/accounts/entities/${entityId}/members`, opts);
  }
  reinviteMember(entityId: string, memberId: string, opts?: RequestOptions): Promise<void> {
    return this.http.put(
      `/accounts/entities/${entityId}/members/${memberId}/reinvite`,
      undefined,
      opts
    );
  }
}

// ── Platform Payment Instruments ──────────────────────────────────────────────

export class PlatformInstrumentsService {
  constructor(private readonly http: HttpClient) {}
  add(
    entityId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post(`/accounts/entities/${entityId}/payment-instruments`, body, opts);
  }
  get(
    entityId: string,
    instrumentId: string,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.get(
      `/accounts/entities/${entityId}/payment-instruments/${instrumentId}`,
      opts
    );
  }
  update(
    entityId: string,
    instrumentId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.patch(
      `/accounts/entities/${entityId}/payment-instruments/${instrumentId}`,
      body,
      opts
    );
  }
  list(entityId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/accounts/entities/${entityId}/payment-instruments`, opts);
  }
}

// ── Payout Schedules ──────────────────────────────────────────────────────────

export class PayoutSchedulesService {
  constructor(private readonly http: HttpClient) {}
  get(entityId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/accounts/entities/${entityId}/payout-schedules`, opts);
  }
  update(entityId: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.put(`/accounts/entities/${entityId}/payout-schedules`, body, opts);
  }
}

// ── Reserve Rules ─────────────────────────────────────────────────────────────

export class ReserveRulesService {
  constructor(private readonly http: HttpClient) {}
  add(
    entityId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post(`/accounts/entities/${entityId}/reserve-rules`, body, opts);
  }
  get(entityId: string, ruleId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/accounts/entities/${entityId}/reserve-rules/${ruleId}`, opts);
  }
  update(
    entityId: string,
    ruleId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.put(`/accounts/entities/${entityId}/reserve-rules/${ruleId}`, body, opts);
  }
  list(entityId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/accounts/entities/${entityId}/reserve-rules`, opts);
  }
}

// ── Identity Applicants ───────────────────────────────────────────────────────

export interface ApplicantResponse {
  readonly id: string;
  readonly first_name: string;
  readonly last_name: string;
  readonly email: string;
  readonly status: string;
  readonly created_at: string;
}

export class IdentityApplicantsService {
  constructor(private readonly http: HttpClient) {}
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<ApplicantResponse> {
    return this.http.post<ApplicantResponse>("/identity/applicants", body, opts);
  }
  get(id: string, opts?: RequestOptions): Promise<ApplicantResponse> {
    return this.http.get<ApplicantResponse>(`/identity/applicants/${id}`, opts);
  }
  update(id: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.patch(`/identity/applicants/${id}`, body, opts);
  }
  anonymize(id: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/identity/applicants/${id}/anonymize`, undefined, opts);
  }
}

// ── Identity Verification ─────────────────────────────────────────────────────

export class IdentityVerificationService {
  constructor(private readonly http: HttpClient) {}
  createAndStart(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/identity/verifications", body, opts);
  }
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.post("/identity/verifications/create", body, opts);
  }
  get(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/verifications/${id}`, opts);
  }
  anonymize(id: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/identity/verifications/${id}/anonymize`, undefined, opts);
  }
  createAttempt(
    id: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post(`/identity/verifications/${id}/attempts`, body, opts);
  }
  listAttempts(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/verifications/${id}/attempts`, opts);
  }
  getAttempt(
    id: string,
    attemptId: string,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/verifications/${id}/attempts/${attemptId}`, opts);
  }
  getReport(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/verifications/${id}/report`, opts);
  }
}

// ── AML Screening ─────────────────────────────────────────────────────────────

export class AMLScreeningService {
  constructor(private readonly http: HttpClient) {}
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.post("/identity/aml-screenings", body, opts);
  }
  get(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/aml-screenings/${id}`, opts);
  }
}

// ── Face Authentication ───────────────────────────────────────────────────────

export class FaceAuthService {
  constructor(private readonly http: HttpClient) {}
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.post("/identity/face-authentications", body, opts);
  }
  get(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/face-authentications/${id}`, opts);
  }
  anonymize(id: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/identity/face-authentications/${id}/anonymize`, undefined, opts);
  }
  createAttempt(
    id: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post(`/identity/face-authentications/${id}/attempts`, body, opts);
  }
  listAttempts(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/face-authentications/${id}/attempts`, opts);
  }
  getAttempt(
    id: string,
    attemptId: string,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/face-authentications/${id}/attempts/${attemptId}`, opts);
  }
}

// ── ID Document Verification ──────────────────────────────────────────────────

export class IDDocumentService {
  constructor(private readonly http: HttpClient) {}
  create(body: Record<string, unknown>, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.post("/identity/id-document-verifications", body, opts);
  }
  get(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/id-document-verifications/${id}`, opts);
  }
  anonymize(id: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/identity/id-document-verifications/${id}/anonymize`, undefined, opts);
  }
  createAttempt(
    id: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post(`/identity/id-document-verifications/${id}/attempts`, body, opts);
  }
  listAttempts(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/id-document-verifications/${id}/attempts`, opts);
  }
  getAttempt(
    id: string,
    attemptId: string,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/id-document-verifications/${id}/attempts/${attemptId}`, opts);
  }
  getReport(id: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/identity/id-document-verifications/${id}/report`, opts);
  }
}
