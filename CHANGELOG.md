# Changelog

All notable changes follow [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Versioning follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] — 2026-04-26

### Added

**Core**

- `CheckoutClient` — single entry point with 43 typed service namespaces
- `CheckoutConfig` — fully typed configuration with `prefix`, `environment`,
  `accessKeyId`/`accessKeySecret` (OAuth 2.0), `secretKey`, `publicKey`,
  `privateLink`, `idempotencyKeyPrefix`, `timeoutMs`, `retry`, `fetch`, `userAgent`, `logger`
- `HttpClient` — internal HTTP engine powering all services
- OAuth 2.0 token cache: in-memory, singleflight coalescing, proactive
  refresh 90 s before expiry
- Full-jitter exponential backoff retry on 429 and 5xx
- `Cko-Idempotency-Key` auto-injection (UUID v4) on `POST /payments`,
  `POST /payment-contexts`, and `POST /transfers`; override with `idempotencyKey` option
- `AbortSignal` support on every request via the `signal` option
- Per-request timeout via `timeoutMs` config (default 30 s)
- `Logger` interface with `debug`/`warn` methods
- AWS PrivateLink: `privateLink: true` → `https://pl-{prefix}.api.checkout.com`
- Dual-module build: ESM (`dist/esm/`) + CommonJS (`dist/cjs/`)
- Full TypeScript declaration files (`dist/types/`)
- Deep import paths: `checkout-client/payments`, `/vault`, `/disputes`,
  `/issuing`, `/webhook`, `/errors`
- Zero runtime dependencies

**Errors**

- `CheckoutError` — typed error with `statusCode`, `requestId`, `idempotencyKey`,
  `errorType`, `errorCodes`, `apiMessage`, `rawBody`; predicate helpers:
  `isNotFound()`, `isRateLimited()`, `isConflict()`, `isUnauthorized()`,
  `isForbidden()`, `isValidationError()`, `isServerError()`

**Webhook**

- `verifyWebhook(signature, body, signingKey)` — HMAC-SHA256 constant-time verification
- `InvalidWebhookSignatureError` — thrown on missing or invalid signature
- `WebhookEvent` — typed webhook payload
- Accepts `string | string[] | undefined` for the signature header
- Accepts `Buffer | string` for the raw body

**Services — all 168 Checkout.com API endpoints**

| Service | Operations |
|---|---|
| `payments` | request, list, get, getActions, incrementAuthorization, cancelRetry, capture, refund, reverse, void, search |
| `flow` | createSession, submitSession, createAndSubmit |
| `paymentLinks` | create, get |
| `hostedPayments` | create, get |
| `paymentContexts` | request, get |
| `paymentSetups` | create, update, get, confirm |
| `paymentMethods` | list |
| `tokens` | create |
| `instruments` | create, get, update, delete, getBankAccountFieldFormatting |
| `customers` | create, get, update, delete |
| `transfers` | create, get |
| `balances` | get |
| `forex` | getRates |
| `cardMetadata` | get |
| `networkTokens` | provision, get, requestCryptogram, delete |
| `accountUpdater` | getUpdatedCredentials |
| `applePay` | generateCSR, uploadCertificate, enrollDomain |
| `googlePay` | enrollEntity, registerDomain, getRegisteredDomains, getEnrollmentState |
| `forward` | sendRequest, getRequest, createSecret, listSecrets, updateSecret, deleteSecret |
| `sessions` | create, get, update, complete, update3DSMethodCompletion |
| `compliance` | get, respond |
| `agenticCommerce` | createDelegatedToken |
| `reports` | list, get, getFile |
| `financialActions` | list |
| `disputes` | list, get, accept, provideEvidence, getEvidence, submitEvidence, submitArbitrationEvidence, getSubmittedArbitrationEvidence, getSubmittedEvidence, getSchemeFiles, uploadFile, getFile |
| `workflows` | list, create, get, patch, delete, addAction, updateAction, removeAction, addCondition, updateCondition, removeCondition, test, getEventTypes, getEvent, getActionInvocations, getSubjectEvents, reflowByEvent, reflowByEventAndWorkflow, reflow, reflowBySubject, reflowBySubjectAndWorkflow |
| `cardholders` | create, get, update, listCards |
| `cardholderAccessTokens` | request |
| `cards` | create, get, update, getCredentials, activate, suspend, revoke, renew, scheduleRevocation, deleteScheduledRevocation, enrol3DS, get3DSEnrollment, update3DSEnrollment |
| `controls` | create, listByTarget, get, update, delete |
| `controlProfiles` | create, list, get, update, delete, addTarget, removeTarget |
| `controlGroups` | create, listByTarget, get, delete |
| `issuingTransactions` | list, get |
| `issuingDisputes` | create, get, cancel, escalate |
| `issuingSandbox` | simulateAuthorization, simulateIncrementalAuthorization, simulateClearing, simulateRefund, simulateReversal |
| `platformEntities` | onboard, get, update, uploadFile, getFile, listMembers, reinviteMember |
| `platformInstruments` | add, get, update, list |
| `payoutSchedules` | get, update |
| `reserveRules` | add, get, update, list |
| `identityApplicants` | create, get, update, anonymize |
| `identityVerification` | createAndStart, create, get, anonymize, createAttempt, listAttempts, getAttempt, getReport |
| `amlScreening` | create, get |
| `faceAuth` | create, get, anonymize, createAttempt, listAttempts, getAttempt |
| `idDocuments` | create, get, anonymize, createAttempt, listAttempts, getAttempt, getReport |

**Testing**

- 68 tests via Vitest, all passing
- Mock `fetch` only — zero live API calls, no credentials needed
- Coverage reporting via `@vitest/coverage-v8`

[1.0.0]: https://github.com/your-org/checkout/releases/tag/v1.0.0
