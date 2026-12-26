import { apiClient } from './client';
import type {
  AssignmentView,
  DecisionOutcome,
  DecisionView,
  DigiLockerLinkView,
  FindingStatus,
  FindingView,
  PageResult,
  QueueItemView,
  RuleType,
  RuleView,
  ValidationReportView,
  ValidationRunView,
  VerificationRequestView,
  VerificationStatus,
} from '@/types/api';

export interface PublishRulePayload {
  code: string;
  name: string;
  type: RuleType;
  params: Record<string, unknown>;
  severity: string;
}

export const analysisApi = {
  runValidation: async (applicationId: string): Promise<ValidationRunView> => {
    const { data } = await apiClient.post<ValidationRunView>(
      `/api/v1/applications/${applicationId}/validation-runs`,
    );
    return data;
  },

  getValidationRun: async (runId: string): Promise<ValidationRunView> => {
    const { data } = await apiClient.get<ValidationRunView>(`/api/v1/validation-runs/${runId}`);
    return data;
  },

  getValidationReport: async (applicationId: string): Promise<ValidationReportView> => {
    const { data } = await apiClient.get<ValidationReportView>(
      `/api/v1/applications/${applicationId}/validation-report`,
    );
    return data;
  },

  listFindings: async (applicationId: string): Promise<FindingView[]> => {
    const { data } = await apiClient.get<FindingView[]>(
      `/api/v1/applications/${applicationId}/findings`,
    );
    return data;
  },

  getFinding: async (id: string): Promise<FindingView> => {
    const { data } = await apiClient.get<FindingView>(`/api/v1/findings/${id}`);
    return data;
  },

  disposeFinding: async (
    id: string,
    status: Exclude<FindingStatus, 'OPEN'>,
    comment: string,
  ): Promise<FindingView> => {
    const { data } = await apiClient.patch<FindingView>(`/api/v1/findings/${id}`, {
      status,
      comment,
    });
    return data;
  },

  reviewQueue: async (params: {
    assignee?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PageResult<QueueItemView>> => {
    const { data } = await apiClient.get<PageResult<QueueItemView>>('/api/v1/review-queue', {
      params,
    });
    return data;
  },

  assignReviewer: async (applicationId: string, reviewerId: string): Promise<AssignmentView> => {
    const { data } = await apiClient.post<AssignmentView>(
      `/api/v1/applications/${applicationId}/assignments`,
      { reviewerId },
    );
    return data;
  },

  recordDecision: async (
    applicationId: string,
    outcome: DecisionOutcome,
    reason: string,
    correctionDeadline?: string,
  ): Promise<DecisionView> => {
    const { data } = await apiClient.post<DecisionView>(
      `/api/v1/applications/${applicationId}/decisions`,
      { outcome, reason, ...(correctionDeadline ? { correctionDeadline } : {}) },
    );
    return data;
  },

  decisionHistory: async (applicationId: string): Promise<DecisionView[]> => {
    const { data } = await apiClient.get<DecisionView[]>(
      `/api/v1/applications/${applicationId}/decisions`,
    );
    return data;
  },

  startVerification: async (documentId: string): Promise<VerificationRequestView> => {
    const { data } = await apiClient.post<VerificationRequestView>(
      `/api/v1/documents/${documentId}/verification-requests`,
    );
    return data;
  },

  getVerificationRequest: async (id: string): Promise<VerificationRequestView> => {
    const { data } = await apiClient.get<VerificationRequestView>(
      `/api/v1/verification-requests/${id}`,
    );
    return data;
  },

  searchVerificationRequests: async (params: {
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PageResult<VerificationRequestView>> => {
    const { data } = await apiClient.get<PageResult<VerificationRequestView>>(
      '/api/v1/verification-requests',
      { params },
    );
    return data;
  },

  resolveVerification: async (
    id: string,
    status: Extract<VerificationStatus, 'VERIFIED' | 'MISMATCH_DETECTED' | 'EXPIRED'>,
    note: string,
  ): Promise<VerificationRequestView> => {
    const { data } = await apiClient.patch<VerificationRequestView>(
      `/api/v1/verification-requests/${id}`,
      { status, note },
    );
    return data;
  },

  startDigiLockerLink: async (): Promise<DigiLockerLinkView> => {
    const { data } = await apiClient.post<DigiLockerLinkView>('/api/v1/digilocker/links');
    return data;
  },

  listRules: async (): Promise<RuleView[]> => {
    const { data } = await apiClient.get<RuleView[]>('/api/v1/rules');
    return data;
  },

  createRule: async (payload: PublishRulePayload): Promise<RuleView> => {
    const { data } = await apiClient.post<RuleView>('/api/v1/rules', payload);
    return data;
  },

  replaceRule: async (code: string, payload: PublishRulePayload): Promise<RuleView> => {
    const { data } = await apiClient.put<RuleView>(`/api/v1/rules/${code}`, payload);
    return data;
  },
};
