/**
 * @module checkout-client
 *
 * Production-grade TypeScript client for the Checkout.com API.
 * All 168 endpoints. OAuth 2.0. Full-jitter retry. Idempotency.
 * Webhook verification. Zero runtime dependencies.
 *
 * @example
 * ```ts
 * import { CheckoutClient } from "checkout-client";
 *
 * const client = new CheckoutClient({
 *   prefix:          process.env.CHECKOUT_PREFIX!,
 *   accessKeyId:     process.env.CHECKOUT_ACCESS_KEY_ID,
 *   accessKeySecret: process.env.CHECKOUT_ACCESS_KEY_SECRET,
 * });
 *
 * const payment = await client.payments.request({
 *   amount:   10_000,
 *   currency: "GBP",
 *   source:   { type: "token", token: "tok_..." },
 * });
 *
 * await client.payments.capture(payment.id);
 * ```
 */

export { CheckoutError } from "./errors/index.js";
export { verifyWebhook, InvalidWebhookSignatureError } from "./webhook/index.js";
export type { WebhookEvent } from "./webhook/index.js";
export type {
  CheckoutConfig,
  Environment,
  RetryConfig,
  RequestOptions,
  Logger,
  Metadata,
  Address,
  Phone,
  Source,
  Destination,
  Links,
  Link,
} from "./types.js";

// Sub-module re-exports (consumers can also import from the deep paths)
export type {
  PaymentResponse,
  PaymentListResponse,
  PaymentAction,
  ActionResponse,
  CaptureRequest,
  RefundRequest,
  VoidRequest,
  ReverseRequest,
  IncrementAuthRequest,
  SearchRequest,
  PaymentRequest,
  ListPaymentsParams,
} from "./payments/index.js";
export type {
  TransferRequest,
  TransferResponse,
  BalanceEntry,
  GetFXRatesParams,
  FXRate,
  FXRatesResponse,
  DelegatedTokenRequest,
  DelegatedTokenResponse,
  ThreeDSSessionResponse,
} from "./vault/index.js";
export type {
  Dispute,
  ListDisputesParams,
  DisputeEvidenceRequest,
  Workflow,
  CreateWorkflowRequest,
} from "./disputes/index.js";
export type {
  CreateCardholderRequest,
  CardholderResponse,
  CreateCardRequest,
  CardResponse,
  ControlResponse,
  EntityResponse,
  ApplicantResponse,
  IssuingDisputeResponse,
} from "./issuing/index.js";

import { HttpClient } from "./http.js";
import type { CheckoutConfig } from "./types.js";

import {
  PaymentsService,
  FlowService,
  PaymentLinksService,
  HostedPaymentsService,
  PaymentContextsService,
  PaymentSetupsService,
  PaymentMethodsService,
} from "./payments/index.js";

import {
  TokensService,
  InstrumentsService,
  CustomersService,
  TransfersService,
  BalancesService,
  ForexService,
  CardMetadataService,
  NetworkTokensService,
  AccountUpdaterService,
  ApplePayService,
  GooglePayService,
  ForwardService,
  ComplianceService,
  AgenticCommerceService,
  SessionsService,
  ReportsService,
  FinancialActionsService,
} from "./vault/index.js";

import { DisputesService, WorkflowsService } from "./disputes/index.js";

import {
  CardholdersService,
  CardholderAccessTokensService,
  CardsService,
  ControlsService,
  ControlProfilesService,
  ControlGroupsService,
  IssuingTransactionsService,
  IssuingDisputesService,
  IssuingSandboxService,
  PlatformEntitiesService,
  PlatformInstrumentsService,
  PayoutSchedulesService,
  ReserveRulesService,
  IdentityApplicantsService,
  IdentityVerificationService,
  AMLScreeningService,
  FaceAuthService,
  IDDocumentService,
} from "./issuing/index.js";

/**
 * The main Checkout.com API client.
 *
 * Create one instance per application and reuse it — all service properties
 * are lazy-initialized and safe for concurrent use.
 */
export class CheckoutClient {
  private readonly http: HttpClient;

  // ── Payment services ──────────────────────────────────────────────────────

  /** Payments: request, capture, refund, void, reverse, list, search. */
  readonly payments: PaymentsService;
  /** Flow: hosted payment sessions. */
  readonly flow: FlowService;
  /** Payment Links: create shareable payment URLs. */
  readonly paymentLinks: PaymentLinksService;
  /** Hosted Payments Page: redirect-based payment pages. */
  readonly hostedPayments: HostedPaymentsService;
  /** Payment Contexts: wallet-initiated payment contexts. */
  readonly paymentContexts: PaymentContextsService;
  /** Payment Setups: pre-authorized payment setups. */
  readonly paymentSetups: PaymentSetupsService;
  /** Payment Methods: list available payment methods. */
  readonly paymentMethods: PaymentMethodsService;

  // ── Vault services ────────────────────────────────────────────────────────

  /** Tokens: card tokenization (use your public key). */
  readonly tokens: TokensService;
  /** Instruments: vaulted payment instruments. */
  readonly instruments: InstrumentsService;
  /** Customers: customer records and stored instruments. */
  readonly customers: CustomersService;
  /** Transfers: fund transfers between entities. */
  readonly transfers: TransfersService;
  /** Balances: entity balance enquiries. */
  readonly balances: BalancesService;
  /** Forex: indicative FX exchange rates. */
  readonly forex: ForexService;
  /** Card Metadata: BIN-level card data. */
  readonly cardMetadata: CardMetadataService;
  /** Network Tokens: provision and manage network tokens. */
  readonly networkTokens: NetworkTokensService;
  /** Account Updater: retrieve updated card credentials. */
  readonly accountUpdater: AccountUpdaterService;
  /** Apple Pay: CSR generation, certificate upload, domain enrollment. */
  readonly applePay: ApplePayService;
  /** Google Pay: entity enrollment, domain registration. */
  readonly googlePay: GooglePayService;
  /** Forward: proxy requests to third-party APIs using vaulted credentials. */
  readonly forward: ForwardService;
  /** Compliance Requests: respond to Checkout.com compliance requests. */
  readonly compliance: ComplianceService;
  /** Agentic Commerce: issue spending-constrained tokens for AI agents. */
  readonly agenticCommerce: AgenticCommerceService;
  /** Sessions: standalone 3DS authentication sessions. */
  readonly sessions: SessionsService;
  /** Reports: financial reports. */
  readonly reports: ReportsService;
  /** Financial Actions: statement-level financial action records. */
  readonly financialActions: FinancialActionsService;

  // ── Disputes & Workflows ──────────────────────────────────────────────────

  /** Disputes: chargebacks and evidence management. */
  readonly disputes: DisputesService;
  /** Workflows: event-driven notification pipelines. */
  readonly workflows: WorkflowsService;

  // ── Card Issuing ──────────────────────────────────────────────────────────

  /** Cardholders: create and manage cardholders. */
  readonly cardholders: CardholdersService;
  /** Cardholder Access Tokens: short-lived tokens for secure credential display. */
  readonly cardholderAccessTokens: CardholderAccessTokensService;
  /** Cards: create, activate, suspend, renew, and revoke issued cards. */
  readonly cards: CardsService;
  /** Controls: spending controls on cards and cardholders. */
  readonly controls: ControlsService;
  /** Control Profiles: reusable control sets. */
  readonly controlProfiles: ControlProfilesService;
  /** Control Groups: grouped control profiles. */
  readonly controlGroups: ControlGroupsService;
  /** Issuing Transactions: view issued card transactions. */
  readonly issuingTransactions: IssuingTransactionsService;
  /** Issuing Disputes: dispute issued card transactions. */
  readonly issuingDisputes: IssuingDisputesService;
  /** Issuing Sandbox: simulate card events in sandbox. */
  readonly issuingSandbox: IssuingSandboxService;

  // ── Platforms ─────────────────────────────────────────────────────────────

  /** Platform Entities: onboard and manage sub-entities. */
  readonly platformEntities: PlatformEntitiesService;
  /** Platform Payment Instruments: sub-entity payment instruments. */
  readonly platformInstruments: PlatformInstrumentsService;
  /** Payout Schedules: configure sub-entity payout schedules. */
  readonly payoutSchedules: PayoutSchedulesService;
  /** Reserve Rules: configure sub-entity reserve rules. */
  readonly reserveRules: ReserveRulesService;

  // ── Identity ──────────────────────────────────────────────────────────────

  /** Identity Applicants: create and manage KYC applicants. */
  readonly identityApplicants: IdentityApplicantsService;
  /** Identity Verification: run and retrieve identity verifications. */
  readonly identityVerification: IdentityVerificationService;
  /** AML Screening: create and retrieve AML screenings. */
  readonly amlScreening: AMLScreeningService;
  /** Face Authentication: biometric face authentication sessions. */
  readonly faceAuth: FaceAuthService;
  /** ID Documents: ID document verification sessions. */
  readonly idDocuments: IDDocumentService;

  constructor(config: CheckoutConfig) {
    this.http = new HttpClient(config);

    // Payments
    this.payments = new PaymentsService(this.http);
    this.flow = new FlowService(this.http);
    this.paymentLinks = new PaymentLinksService(this.http);
    this.hostedPayments = new HostedPaymentsService(this.http);
    this.paymentContexts = new PaymentContextsService(this.http);
    this.paymentSetups = new PaymentSetupsService(this.http);
    this.paymentMethods = new PaymentMethodsService(this.http);

    // Vault
    this.tokens = new TokensService(this.http);
    this.instruments = new InstrumentsService(this.http);
    this.customers = new CustomersService(this.http);
    this.transfers = new TransfersService(this.http);
    this.balances = new BalancesService(this.http);
    this.forex = new ForexService(this.http);
    this.cardMetadata = new CardMetadataService(this.http);
    this.networkTokens = new NetworkTokensService(this.http);
    this.accountUpdater = new AccountUpdaterService(this.http);
    this.applePay = new ApplePayService(this.http);
    this.googlePay = new GooglePayService(this.http);
    this.forward = new ForwardService(this.http);
    this.compliance = new ComplianceService(this.http);
    this.agenticCommerce = new AgenticCommerceService(this.http);
    this.sessions = new SessionsService(this.http);
    this.reports = new ReportsService(this.http);
    this.financialActions = new FinancialActionsService(this.http);

    // Disputes & Workflows
    this.disputes = new DisputesService(this.http);
    this.workflows = new WorkflowsService(this.http);

    // Issuing
    this.cardholders = new CardholdersService(this.http);
    this.cardholderAccessTokens = new CardholderAccessTokensService(this.http);
    this.cards = new CardsService(this.http);
    this.controls = new ControlsService(this.http);
    this.controlProfiles = new ControlProfilesService(this.http);
    this.controlGroups = new ControlGroupsService(this.http);
    this.issuingTransactions = new IssuingTransactionsService(this.http);
    this.issuingDisputes = new IssuingDisputesService(this.http);
    this.issuingSandbox = new IssuingSandboxService(this.http);

    // Platforms
    this.platformEntities = new PlatformEntitiesService(this.http);
    this.platformInstruments = new PlatformInstrumentsService(this.http);
    this.payoutSchedules = new PayoutSchedulesService(this.http);
    this.reserveRules = new ReserveRulesService(this.http);

    // Identity
    this.identityApplicants = new IdentityApplicantsService(this.http);
    this.identityVerification = new IdentityVerificationService(this.http);
    this.amlScreening = new AMLScreeningService(this.http);
    this.faceAuth = new FaceAuthService(this.http);
    this.idDocuments = new IDDocumentService(this.http);
  }
}
