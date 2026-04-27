/**
 * @module disputes
 * Services for the Checkout.com Disputes and Workflows APIs.
 */

import type { HttpClient } from "../http.js";
import type { RequestOptions } from "../types.js";
import { buildQuery } from "../utils/index.js";

// ── Disputes ──────────────────────────────────────────────────────────────────

export interface ListDisputesParams {
  readonly limit?: number;
  readonly skip?: number;
  readonly from?: string;
  readonly to?: string;
  readonly statuses?: string;
  readonly payment_id?: string;
  readonly reference?: string;
}

export interface Dispute {
  readonly id: string;
  readonly category: string;
  readonly status: string;
  readonly amount: number;
  readonly currency: string;
  readonly payment_id: string;
  readonly reference: string;
  readonly reason_code: string;
  readonly reason_description: string;
  readonly received_on: string;
  readonly last_update: string;
  readonly evidence?: Record<string, unknown>;
}

export interface DisputeEvidenceRequest {
  readonly proof_of_delivery_or_service_file?: string;
  readonly proof_of_delivery_or_service_text?: string;
  readonly invoice_or_receipt_file?: string;
  readonly invoice_or_receipt_text?: string;
  readonly customer_communication_file?: string;
  readonly customer_communication_text?: string;
  readonly refund_or_cancellation_policy_file?: string;
  readonly refund_or_cancellation_policy_text?: string;
  readonly additional_evidence_file?: string;
  readonly additional_evidence_text?: string;
}

/** Disputes service — 12 operations. */
export class DisputesService {
  constructor(private readonly http: HttpClient) {}

  list(
    params: ListDisputesParams = {},
    opts?: RequestOptions
  ): Promise<{ total_count: number; data: readonly Dispute[] }> {
    const q = buildQuery(params as Record<string, string | number | undefined>);
    return this.http.get(`/disputes${q}`, opts);
  }
  get(disputeId: string, opts?: RequestOptions): Promise<Dispute> {
    return this.http.get<Dispute>(`/disputes/${disputeId}`, opts);
  }
  accept(disputeId: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/disputes/${disputeId}/accept`, undefined, opts);
  }
  provideEvidence(
    disputeId: string,
    body: DisputeEvidenceRequest,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.put(`/disputes/${disputeId}/evidence`, body, opts);
  }
  getEvidence(disputeId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/disputes/${disputeId}/evidence`, opts);
  }
  submitEvidence(disputeId: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/disputes/${disputeId}/evidence/submit`, undefined, opts);
  }
  submitArbitrationEvidence(disputeId: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/disputes/${disputeId}/evidence/arbitration/submit`, undefined, opts);
  }
  getSubmittedArbitrationEvidence(
    disputeId: string,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.get(`/disputes/${disputeId}/evidence/arbitration/submitted`, opts);
  }
  getSubmittedEvidence(disputeId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/disputes/${disputeId}/evidence/submitted`, opts);
  }
  getSchemeFiles(disputeId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/disputes/${disputeId}/schemefiles`, opts);
  }
  uploadFile(
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post("/files", body, opts);
  }
  getFile(fileId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/files/${fileId}`, opts);
  }
}

// ── Workflows ─────────────────────────────────────────────────────────────────

export interface Workflow {
  readonly id: string;
  readonly name: string;
  readonly active: boolean;
  readonly conditions?: readonly Record<string, unknown>[];
  readonly actions?: readonly Record<string, unknown>[];
}

export interface CreateWorkflowRequest {
  readonly name: string;
  readonly active: boolean;
  readonly conditions?: readonly Record<string, unknown>[];
  readonly actions?: readonly Record<string, unknown>[];
}

/** Workflows service — 21 operations. */
export class WorkflowsService {
  constructor(private readonly http: HttpClient) {}

  list(opts?: RequestOptions): Promise<{ data: readonly Workflow[] }> {
    return this.http.get("/workflows", opts);
  }
  create(body: CreateWorkflowRequest, opts?: RequestOptions): Promise<{ id: string }> {
    return this.http.post("/workflows", body, opts);
  }
  get(workflowId: string, opts?: RequestOptions): Promise<Workflow> {
    return this.http.get<Workflow>(`/workflows/${workflowId}`, opts);
  }
  patch(
    workflowId: string,
    body: Partial<CreateWorkflowRequest>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.patch(`/workflows/${workflowId}`, body, opts);
  }
  delete(workflowId: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/workflows/${workflowId}`, opts);
  }
  addAction(
    workflowId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post(`/workflows/${workflowId}/actions`, body, opts);
  }
  updateAction(
    workflowId: string,
    actionId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.put(`/workflows/${workflowId}/actions/${actionId}`, body, opts);
  }
  removeAction(workflowId: string, actionId: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/workflows/${workflowId}/actions/${actionId}`, opts);
  }
  addCondition(
    workflowId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<Record<string, unknown>> {
    return this.http.post(`/workflows/${workflowId}/conditions`, body, opts);
  }
  updateCondition(
    workflowId: string,
    conditionId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.put(`/workflows/${workflowId}/conditions/${conditionId}`, body, opts);
  }
  removeCondition(workflowId: string, conditionId: string, opts?: RequestOptions): Promise<void> {
    return this.http.delete(`/workflows/${workflowId}/conditions/${conditionId}`, opts);
  }
  test(workflowId: string, body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/workflows/${workflowId}/test`, body, opts);
  }
  getEventTypes(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get("/workflows/event-types", opts);
  }
  getEvent(eventId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/workflows/events/${eventId}`, opts);
  }
  getActionInvocations(eventId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/workflows/events/${eventId}/actions`, opts);
  }
  getSubjectEvents(subjectId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.get(`/workflows/subjects/${subjectId}/events`, opts);
  }
  reflowByEvent(eventId: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/workflows/events/${eventId}/reflow`, undefined, opts);
  }
  reflowByEventAndWorkflow(
    eventId: string,
    workflowId: string,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.post(
      `/workflows/events/${eventId}/workflow/${workflowId}/reflow`,
      undefined,
      opts
    );
  }
  reflow(body: Record<string, unknown>, opts?: RequestOptions): Promise<void> {
    return this.http.post("/workflows/events/reflow", body, opts);
  }
  reflowBySubject(subjectId: string, opts?: RequestOptions): Promise<void> {
    return this.http.post(`/workflows/subjects/${subjectId}/reflow`, undefined, opts);
  }
  reflowBySubjectAndWorkflow(
    subjectId: string,
    workflowId: string,
    opts?: RequestOptions
  ): Promise<void> {
    return this.http.post(
      `/workflows/subjects/${subjectId}/workflow/${workflowId}/reflow`,
      undefined,
      opts
    );
  }
}
