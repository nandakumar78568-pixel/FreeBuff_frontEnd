// Exact TypeScript mirrors of the College DocVerify Spring Boot OpenAPI schemas.

export type Role =
  | 'APPLICANT'
  | 'VERIFIER'
  | 'ADMISSION_OFFICER'
  | 'ADMIN'
  | 'AUDITOR'
  | 'SERVICE';

export type UserStatus = 'ACTIVE' | 'DISABLED';

export type ApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PROCESSING'
  | 'UNDER_REVIEW'
  | 'CORRECTION_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'WITHDRAWN';

export type DocumentType =
  | 'TENTH_MARKSHEET'
  | 'TWELFTH_MARKSHEET'
  | 'DEGREE_CERTIFICATE'
  | 'DIPLOMA_CERTIFICATE'
  | 'TRANSFER_CERTIFICATE'
  | 'COMMUNITY_CERTIFICATE'
  | 'INCOME_CERTIFICATE'
  | 'ENTRANCE_SCORE_CARD'
  | 'ID_PROOF'
  | 'PHOTO'
  | 'SIGNATURE';

export type DocumentStatus =
  | 'VERIFIED'
  | 'MISMATCH_DETECTED'
  | 'EXPIRED'
  | 'VERIFICATION_PENDING'
  | 'SOURCE_UNAVAILABLE'
  | 'MANUAL_REVIEW_REQUIRED';

export type VerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'MISMATCH_DETECTED'
  | 'EXPIRED'
  | 'SOURCE_UNAVAILABLE'
  | 'MANUAL_REVIEW_REQUIRED';

// Note: Backend FindingStatus enum only defines OPEN | CONFIRMED | DISMISSED.
// SUPERSEDED is handled in UI filter definitions with an explicit note.
export type FindingStatus = 'OPEN' | 'CONFIRMED' | 'DISMISSED';
export type FindingStatusFilter = 'ALL' | FindingStatus | 'SUPERSEDED';

export type FindingCategory =
  | 'MISSING_DOCUMENT'
  | 'MISSING_FIELD'
  | 'EXPIRED_DOCUMENT'
  | 'DATA_MISMATCH'
  | 'DOCUMENT_TYPE_MISMATCH'
  | 'TAMPER_SUSPECTED'
  | 'DUPLICATE_DOCUMENT'
  | 'PHOTO_CHECK'
  | 'OTHER';

export type FindingSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export type RunStatus = 'RUNNING' | 'COMPLETED' | 'FAILED';

export type DecisionOutcome = 'APPROVE' | 'REQUEST_CORRECTION' | 'REJECT';

export type RuleType =
  | 'REQUIRED_DOCUMENT'
  | 'MISSING_FIELD'
  | 'DOCUMENT_EXPIRY'
  | 'CROSS_DOCUMENT_MATCH';

export type ConsentPurpose =
  | 'ADMISSION_PROCESSING'
  | 'DIGILOCKER_FETCH'
  | 'COMMUNICATIONS';

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  traceId?: string;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface TotpSetupResponse {
  secret: string;
  otpauthUri: string;
}

export interface UserView {
  id: string;
  name: string;
  email?: string;
  mobile?: string;
  role: Role;
}

export interface UserAdminView extends UserView {
  status: UserStatus;
  totpEnabled: boolean;
  createdAt: string;
}

export interface CategoryView {
  id: string;
  code: string;
  name: string;
}

export interface ChecklistItem {
  documentType: DocumentType;
  required: boolean;
  description?: string;
}

export interface ChecklistView {
  id: string;
  categoryId: string;
  version: number;
  effectiveFrom: string;
  active: boolean;
  items: ChecklistItem[];
}

export interface ConsentView {
  id: string;
  purpose: ConsentPurpose;
  noticeVersion: string;
  grantedAt: string;
  withdrawnAt?: string;
  active: boolean;
}

export interface ApplicationView {
  id: string;
  applicantId: string;
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  year: number;
  status: ApplicationStatus;
  applicantName?: string;
  dateOfBirth?: string;
  parentName?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  assignedReviewerId?: string;
  assignedAt?: string;
  correctionDeadline?: string;
}

export interface DocumentVersionView {
  versionNo: number;
  mime: string;
  sizeBytes: number;
  sha256: string;
  uploadedAt: string;
}

export interface DocumentView {
  id: string;
  applicationId: string;
  type: DocumentType;
  status: DocumentStatus;
  currentVersion: number;
  versions: DocumentVersionView[];
  createdAt: string;
  updatedAt: string;
}

export interface DocumentLinkView {
  documentId: string;
  versionNo: number;
  storage: string;
  url: string;
  expiresAt: string;
}

export interface FindingEvidence {
  documentId?: string;
  field?: string;
  value?: string;
  page?: number;
  box?: number[]; // [x, y, w, h]
  confidence?: number;
}

export interface FindingView {
  id: string;
  applicationId: string;
  runId?: string;
  documentId?: string;
  category: FindingCategory | string;
  severity: FindingSeverity | string;
  status: FindingStatus;
  advisory: boolean;
  reason: string;
  evidence: FindingEvidence[];
  reviewedBy?: string;
  reviewedAt?: string;
  reviewComment?: string;
  createdAt: string;
}

export interface ValidationRunView {
  id: string;
  applicationId: string;
  ruleSetVersion?: string;
  status: RunStatus;
  startedAt: string;
  finishedAt?: string;
  rulesEvaluated: number;
  failedRules: number;
  findingCount: number;
  errorMessage?: string;
}

export interface ValidationResultView {
  ruleCode: string;
  ruleVersion: number;
  ruleName: string;
  outcome: 'PASS' | 'FAIL' | 'NOT_APPLICABLE';
  message?: string;
  documentId?: string;
}

export interface ValidationReportSummary {
  rulesEvaluated: number;
  passed: number;
  failed: number;
  notApplicable: number;
  findings: number;
}

export interface ValidationReportView {
  applicationId: string;
  runId?: string;
  ruleSetVersion?: string;
  status: RunStatus;
  startedAt?: string;
  finishedAt?: string;
  summary: ValidationReportSummary;
  rules: ValidationResultView[];
}

export interface RuleView {
  id: string;
  code: string;
  name: string;
  type: RuleType;
  params: Record<string, unknown>;
  severity: string;
  version: number;
  active: boolean;
}

export interface QueueItemView {
  applicationId: string;
  applicantName?: string;
  categoryCode: string;
  categoryName: string;
  status: ApplicationStatus | string;
  submittedAt?: string;
  assignedReviewerId?: string;
  assignedAt?: string;
  openFindings: number;
  openHighFindings: number;
}

export interface AssignmentView {
  applicationId: string;
  reviewerId: string;
  reviewerName: string;
  assignedAt: string;
  status: string;
}

export interface DecisionView {
  id: string;
  applicationId: string;
  reviewerId: string;
  outcome: DecisionOutcome;
  reason: string;
  correctionDeadline?: string;
  decidedAt: string;
}

export interface VerificationRequestView {
  id: string;
  applicationId: string;
  documentId: string;
  provider: string;
  status: VerificationStatus;
  sourceRef?: string;
  detail?: string;
  attempts: number;
  requestedBy?: string;
  requestedAt: string;
  respondedAt?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface DigiLockerLinkView {
  id: string;
  authorizeUrl: string;
  expiresAt: string;
}

export interface DashboardSummaryView {
  generatedAt: string;
  totalApplications: number;
  applicationsByStatus: Record<string, number>;
  applicationsByCategory: Record<string, number>;
  pendingReviews: number;
  openFindings: number;
  openFindingsBySeverity: Record<string, number>;
  verificationRequestsByStatus: Record<string, number>;
  manualVerificationQueue: number;
}

export interface CertificateView {
  applicationId: string;
  code: string;
  issuedAt: string;
  publicPath: string;
}

export interface PublicCertificateView {
  code: string;
  status: string;
  categoryCode: string;
  admissionYear: number;
  holderName: string;
  issuedAt: string;
}

export interface NotificationView {
  id: string;
  outboxEventId: string;
  channel: string;
  template: string;
  recipient: string;
  status: string;
  payload?: string;
  error?: string;
  createdAt: string;
  processedAt?: string;
}

export interface AuditEventView {
  id: string;
  actorId?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  occurredAt: string;
  ip?: string;
  traceId?: string;
}

export interface ServiceTokenView {
  token: string;
  expiresInSeconds: number;
}

export const DOCUMENT_TYPES: {
  value: DocumentType;
  label: string;
  pdfAllowed: boolean;
  provider: 'DigiLocker' | 'QR' | 'Manual';
}[] = [
  { value: 'TENTH_MARKSHEET', label: '10th Marksheet', pdfAllowed: true, provider: 'DigiLocker' },
  { value: 'TWELFTH_MARKSHEET', label: '12th Marksheet', pdfAllowed: true, provider: 'DigiLocker' },
  { value: 'DEGREE_CERTIFICATE', label: 'Degree Certificate', pdfAllowed: true, provider: 'DigiLocker' },
  { value: 'DIPLOMA_CERTIFICATE', label: 'Diploma Certificate', pdfAllowed: true, provider: 'DigiLocker' },
  { value: 'TRANSFER_CERTIFICATE', label: 'Transfer Certificate', pdfAllowed: true, provider: 'DigiLocker' },
  { value: 'COMMUNITY_CERTIFICATE', label: 'Community Certificate', pdfAllowed: true, provider: 'QR' },
  { value: 'INCOME_CERTIFICATE', label: 'Income Certificate', pdfAllowed: true, provider: 'QR' },
  { value: 'ENTRANCE_SCORE_CARD', label: 'Entrance Score Card', pdfAllowed: true, provider: 'DigiLocker' },
  { value: 'ID_PROOF', label: 'Government ID Proof', pdfAllowed: true, provider: 'QR' },
  { value: 'PHOTO', label: 'Passport Photograph', pdfAllowed: false, provider: 'Manual' },
  { value: 'SIGNATURE', label: 'Applicant Signature', pdfAllowed: false, provider: 'Manual' },
];

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB (matches backend application.yml)
