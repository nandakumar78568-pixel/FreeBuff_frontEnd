import { apiClient } from './client';
import type {
  AuditEventView,
  CertificateView,
  DashboardSummaryView,
  NotificationView,
  PageResult,
  PublicCertificateView,
  Role,
  ServiceTokenView,
  UserAdminView,
  UserStatus,
} from '@/types/api';

export const reportingApi = {
  dashboardSummary: async (): Promise<DashboardSummaryView> => {
    const { data } = await apiClient.get<DashboardSummaryView>('/api/v1/dashboard/summary');
    return data;
  },

  certificate: async (applicationId: string): Promise<CertificateView> => {
    const { data } = await apiClient.get<CertificateView>(
      `/api/v1/applications/${applicationId}/certificate`,
    );
    return data;
  },

  verifyPublicCertificate: async (code: string): Promise<PublicCertificateView> => {
    const { data } = await apiClient.get<PublicCertificateView>(
      `/api/v1/public/certificates/${encodeURIComponent(code.trim())}`,
    );
    return data;
  },

  notifications: async (): Promise<NotificationView[]> => {
    const { data } = await apiClient.get<NotificationView[]>('/api/v1/notifications');
    return data;
  },

  auditEvents: async (params: {
    actorId?: string;
    entityType?: string;
    entityId?: string;
    action?: string;
    page?: number;
    size?: number;
  }): Promise<PageResult<AuditEventView>> => {
    const { data } = await apiClient.get<PageResult<AuditEventView>>('/api/v1/audit-events', {
      params,
    });
    return data;
  },

  listUsers: async (params: {
    role?: Role;
    status?: UserStatus;
    page?: number;
    size?: number;
  }): Promise<PageResult<UserAdminView>> => {
    const { data } = await apiClient.get<PageResult<UserAdminView>>('/api/v1/users', { params });
    return data;
  },

  createUser: async (payload: {
    name: string;
    email: string;
    role: Role;
    password: string;
  }): Promise<UserAdminView> => {
    const { data } = await apiClient.post<UserAdminView>('/api/v1/users', payload);
    return data;
  },

  updateUser: async (
    id: string,
    payload: { name?: string; role?: Role; status?: UserStatus },
  ): Promise<UserAdminView> => {
    const { data } = await apiClient.patch<UserAdminView>(`/api/v1/users/${id}`, payload);
    return data;
  },

  resetUserTotp: (id: string) => apiClient.post<void>(`/api/v1/users/${id}/totp-resets`),

  issueServiceToken: async (): Promise<ServiceTokenView> => {
    const { data } = await apiClient.post<ServiceTokenView>('/api/v1/service-tokens');
    return data;
  },
};
