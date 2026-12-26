# College DocVerify — Backend-to-Frontend API Mapping

> Generated from inspecting `college-docverify/services/core-api` and `college-docverify/docs/openapi.yaml` in `nandakumar78568-pixel/FreeBuff_BackEnd`. No backend code was modified.

## Base URL & Security Contract

- **Core API Default URL**: `http://localhost:8080` (configurable via `VITE_API_BASE_URL`)
- **CORS (`SecurityConfig.java`)**:
  - Allowed origins: `${WEB_ORIGIN:http://localhost:5173}`
  - Allowed methods: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`
  - Allowed headers: `Authorization`, `Content-Type`, `If-Match`, `Idempotency-Key`
  - Exposed headers: `ETag`, `Location`, `X-Trace-Id`, `Idempotent-Replayed`
  - Credentials: `true` (required for the HttpOnly `refresh_token` cookie on `PUT`/`DELETE /api/v1/auth/session`, path `/api/v1/auth`, `SameSite=Strict`)
- **Authentication**:
  - Bearer JWT (`Authorization: Bearer <accessToken>`) with `roles` claim (`ROLE_` prefix mapped by Spring Security)
  - Access token TTL: `15m`; Refresh token TTL: `7d` (HttpOnly cookie)
  - Error format: RFC 7807 `application/problem+json` with `type`, `title`, `status`, `detail`, `traceId`

## Roles

- `APPLICANT` — Login via email/mobile OTP
- `VERIFIER` — Login via email + password + TOTP
- `ADMISSION_OFFICER` — Login via email + password + TOTP
- `ADMIN` — Login via email + password + TOTP
- `AUDITOR` — Login via email + password + TOTP
- `SERVICE` — Internal AI service token (not used in browser UI)

---

## Complete REST Endpoint Inventory

### 1. Authentication & Profile (`AuthController`, `MeController`)
| Method | Endpoint | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/otp-requests` | Public | `{ identifier }` | — | `202` |
| `POST` | `/api/v1/auth/session` | Public | Applicant: `{ identifier, otp }` / Staff: `{ email, password, totp }` | `TokenResponse` + Set-Cookie `refresh_token` | `201` |
| `PUT` | `/api/v1/auth/session` | Cookie | `refresh_token` cookie | `TokenResponse` + rotated cookie | `200` |
| `DELETE` | `/api/v1/auth/session` | Cookie | `refresh_token` cookie | Clears cookie | `204` |
| `POST` | `/api/v1/auth/totp-setups` | Public | `{ email, password }` | `{ secret, otpauthUri }` | `201` |
| `POST` | `/api/v1/auth/totp-confirmations` | Public | `{ email, password, code }` | — | `204` |
| `GET` | `/api/v1/me` | Authenticated | — | `UserView` | `200` |
| `POST` | `/api/v1/me/password-changes` | Authenticated | `{ currentPassword, newPassword }` | — | `200`/`204` |

### 2. Admissions & Applications (`CategoryController`, `ApplicationController`, `ChecklistController`, `ConsentController`)
| Method | Endpoint | Auth | Request | Response |
|---|---|---|---|---|
| `GET` | `/api/v1/admission-categories` | Authenticated | — | `CategoryView[]` |
| `POST` | `/api/v1/applications` | `APPLICANT` | `{ categoryId, year }` | `ApplicationView` (`ETag`) |
| `GET` | `/api/v1/applications` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | Query: `status`, `categoryId`, `year`, `sort`, `page`, `size` | `PageResult<ApplicationView>` |
| `GET` | `/api/v1/applications/{id}` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | — | `ApplicationView` (`ETag`) |
| `PATCH` | `/api/v1/applications/{id}` | `APPLICANT` | Header `If-Match: "<version>"`, body `{ applicantName?, dateOfBirth?, parentName? }` | `ApplicationView` (`ETag`) |
| `POST` | `/api/v1/applications/{id}/submissions` | `APPLICANT` | — | `ApplicationView` (`202`) |
| `GET` | `/api/v1/checklists?categoryId={uuid}` | Authenticated | — | `ChecklistView` |
| `GET` | `/api/v1/checklists/{id}` | Authenticated | — | `ChecklistView` |
| `POST` | `/api/v1/checklists` | `ADMIN` | `PublishChecklistRequest` | `ChecklistView` |
| `GET` | `/api/v1/consents` | `APPLICANT` | — | `ConsentView[]` |
| `POST` | `/api/v1/consents` | `APPLICANT` | `{ purpose }` | `ConsentView` |
| `DELETE` | `/api/v1/consents/{id}` | `APPLICANT` | — | `200`/`204` |

### 3. Documents (`DocumentController`, `PublicDocumentController`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| `POST` | `/api/v1/applications/{applicationId}/documents?type={DocumentType}` | `APPLICANT` | `multipart/form-data` with part `file`. Max 5 MB. PDF/JPG/PNG (`PHOTO`/`SIGNATURE` images only). Rejects encrypted PDFs. (`201`) |
| `GET` | `/api/v1/applications/{applicationId}/documents` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | `DocumentView[]` |
| `GET` | `/api/v1/documents/{id}` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | `DocumentView` |
| `DELETE` | `/api/v1/documents/{id}` | `APPLICANT` | `204` |
| `POST` | `/api/v1/documents/{id}/versions` | `APPLICANT` | `multipart/form-data` with part `file` (`201`) |
| `GET` | `/api/v1/documents/{id}/content?version={int}` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | Raw binary (`application/pdf`, `image/jpeg`, `image/png`) |
| `POST` | `/api/v1/documents/{id}/download-links?version={int}` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | Short-lived signed URL `DocumentLinkView` (`201`) |
| `GET` | `/api/v1/public/documents/{documentId}/content` | Public (signed) | Query: `version`, `expires`, `signature` |

### 4. Validation & Rules (`ValidationController`, `RuleController`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| `POST` | `/api/v1/applications/{applicationId}/validation-runs` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | Triggers validation run (`202`, `Location: /api/v1/validation-runs/{id}`) |
| `GET` | `/api/v1/validation-runs/{id}` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | `ValidationRunView` (`RUNNING`, `COMPLETED`, `FAILED`) |
| `GET` | `/api/v1/applications/{applicationId}/validation-report` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | `ValidationReportView` (summary counts + `ValidationResultView[]`) |
| `GET` | `/api/v1/rules` | `ADMIN`, `AUDITOR` | `RuleView[]` |
| `POST` | `/api/v1/rules` | `ADMIN` | `PublishRuleRequest` |
| `PUT` | `/api/v1/rules/{code}` | `ADMIN` | `PublishRuleRequest` |

### 5. Findings (`FindingController`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| `GET` | `/api/v1/applications/{applicationId}/findings` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | `FindingView[]` with `evidence[]` (`documentId`, `field`, `value`, `page`, `box`, `confidence`) |
| `GET` | `/api/v1/findings/{id}` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | `FindingView` |
| `PATCH` | `/api/v1/findings/{id}` | `VERIFIER` | `{ status: "CONFIRMED" | "DISMISSED", comment }` (only transitions from `OPEN`) |

### 6. Review Workflow (`ReviewController`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| `GET` | `/api/v1/review-queue` | `VERIFIER`, `ADMISSION_OFFICER` | Query: `assignee` (`me`/`unassigned`/`<uuid>`), `status`, `page`, `size` |
| `POST` | `/api/v1/applications/{applicationId}/assignments` | `VERIFIER`, `ADMISSION_OFFICER` | `{ reviewerId }` |
| `POST` | `/api/v1/applications/{applicationId}/decisions` | `VERIFIER`, `ADMISSION_OFFICER` | `{ outcome: "APPROVE" | "REQUEST_CORRECTION" | "REJECT", reason, correctionDeadline? }` (`201`) |
| `GET` | `/api/v1/applications/{applicationId}/decisions` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | `DecisionView[]` |

### 7. Source Verification & DigiLocker (`VerificationController`, `DigiLockerController`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| `POST` | `/api/v1/documents/{documentId}/verification-requests` | `VERIFIER`, `ADMISSION_OFFICER` | Background check (`202`, `Location`) |
| `GET` | `/api/v1/verification-requests/{id}` | `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER` | `VerificationRequestView` |
| `GET` | `/api/v1/verification-requests` | `VERIFIER`, `ADMISSION_OFFICER` | Query: `status`, `page`, `size` |
| `PATCH` | `/api/v1/verification-requests/{id}` | `VERIFIER`, `ADMISSION_OFFICER` | `{ status: "VERIFIED" | "MISMATCH_DETECTED" | "EXPIRED", note }` |
| `POST` | `/api/v1/digilocker/links` | `APPLICANT` | Returns `{ id, authorizeUrl, expiresAt }` |
| `GET` | `/api/v1/digilocker/callback` | Public | OAuth HTML callback |

### 8. Reporting, Certificates, Notifications, Audit & Admin
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| `GET` | `/api/v1/dashboard/summary` | Staff (`VERIFIER`, `ADMISSION_OFFICER`, `ADMIN`, `AUDITOR`) | `DashboardSummaryView` |
| `GET` | `/api/v1/applications/{applicationId}/certificate` | `APPLICANT`, Staff | `CertificateView` |
| `GET` | `/api/v1/public/certificates/{code}` | Public | `PublicCertificateView` (masked holder name) |
| `GET` | `/api/v1/notifications` | `ADMIN`, `AUDITOR` | `NotificationView[]` |
| `GET` | `/api/v1/audit-events` | `AUDITOR`, `ADMIN` | Query: `actorId`, `entityType`, `entityId`, `action`, `page`, `size` |
| `GET` / `POST` | `/api/v1/users` | `ADMIN` | User management |
| `GET` / `PATCH` | `/api/v1/users/{id}` | `ADMIN` | User details & update |
| `POST` | `/api/v1/users/{id}/totp-resets` | `ADMIN` | Reset staff TOTP |
| `POST` | `/api/v1/service-tokens` | `ADMIN` | Issue AI `SERVICE` token (shown once) |

### 9. Internal Only (Never called by browser)
- `POST /internal/v1/analysis-results` (`ROLE_SERVICE`)
- `GET /internal/v1/documents/{documentId}/content` (`ROLE_SERVICE`)

---

## Explicitly Identified Backend Gaps (No Endpoint Invented)

1. **Raw Extracted Fields API**: `DocumentAnalysis.extractedFields(UUID applicationId)` exists internally in `core-api`, and the `extracted_fields` table stores `field`, `value`, `confidence`, `page`, and `box` (`[x, y, w, h]`), **but no public REST endpoint exposes raw extracted fields per document**. The frontend displays extracted field evidence exclusively from `FindingView.evidence[]` and surfaces a clear informational notice when no raw-extraction endpoint is available.
2. **Global Documents / Findings List APIs**: There is no `GET /api/v1/documents` or `GET /api/v1/findings` endpoint. For `APPLICANT`, `VERIFIER`, and `ADMISSION_OFFICER`, the frontend aggregates across applications retrieved from `GET /api/v1/applications`.
3. **Document Processing Trend Time-Series API**: `GET /api/v1/dashboard/summary` returns snapshot counts only (`applicationsByStatus`, `applicationsByCategory`, `openFindingsBySeverity`, `verificationRequestsByStatus`). The frontend computes real date-grouped trends from fetched `applications`, `documents`, and `findings` timestamps where available and clearly labels snapshot vs. computed series.
4. **`SUPERSEDED` Finding Status**: Backend `FindingStatus` enum only defines `OPEN`, `CONFIRMED`, and `DISMISSED`. The Findings UI includes a `SUPERSEDED` filter tab to reflect the spec cleanly, showing 0 items with a transparent note that the current backend enum does not emit `SUPERSEDED`.
5. **User Notifications Feed for Applicants/Verifiers**: `GET /api/v1/notifications` is restricted to `ADMIN` and `AUDITOR`. Other roles see a clear role-scoped notice rather than a failing request.
6. **Direct Analysis Jobs Listing API**: There is no `GET /api/v1/validation-runs` list endpoint; validation runs are polled individually via `GET /api/v1/validation-runs/{id}` and summarized per application via `GET /api/v1/applications/{applicationId}/validation-report`.
7. **Admin/Auditor Access to Applications**: `ApplicationController`, `DocumentController`, and `FindingController` only allow `APPLICANT`, `VERIFIER`, `ADMISSION_OFFICER`. `ADMIN` and `AUDITOR` have access to `dashboard/summary`, `rules`, `checklists`, `notifications`, `audit-events`, `users`, and `service-tokens`. The UI adapts navigation and calls cleanly to the authenticated user's exact role.
