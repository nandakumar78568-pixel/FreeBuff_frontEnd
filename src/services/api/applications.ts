import { apiClient } from './client';
import type {
  ApplicationStatus,
  ApplicationView,
  CategoryView,
  ChecklistItem,
  ChecklistView,
  ConsentPurpose,
  ConsentView,
  PageResult,
} from '@/types/api';

export interface ApplicationListParams {
  status?: ApplicationStatus;
  categoryId?: string;
  year?: number;
  sort?: string;
  page?: number;
  size?: number;
}

export interface UpdateApplicationPayload {
  applicantName?: string;
  dateOfBirth?: string;
  parentName?: string;
}

export const applicationsApi = {
  categories: async (): Promise<CategoryView[]> => {
    const { data } = await apiClient.get<CategoryView[]>('/api/v1/admission-categories');
    return data;
  },

  list: async (params: ApplicationListParams = {}): Promise<PageResult<ApplicationView>> => {
    const { data } = await apiClient.get<PageResult<ApplicationView>>('/api/v1/applications', {
      params,
    });
    return data;
  },

  get: async (id: string): Promise<{ application: ApplicationView; etag?: string }> => {
    const res = await apiClient.get<ApplicationView>(`/api/v1/applications/${id}`);
    return {
      application: res.data,
      etag: res.headers.etag as string | undefined,
    };
  },

  start: async (categoryId: string, year: number): Promise<ApplicationView> => {
    const { data } = await apiClient.post<ApplicationView>('/api/v1/applications', {
      categoryId,
      year,
    });
    return data;
  },

  update: async (
    id: string,
    version: number | string,
    payload: UpdateApplicationPayload,
  ): Promise<ApplicationView> => {
    const normalizedTag = String(version).startsWith('"') ? String(version) : `"${version}"`;
    const { data } = await apiClient.patch<ApplicationView>(`/api/v1/applications/${id}`, payload, {
      headers: { 'If-Match': normalizedTag },
    });
    return data;
  },

  submit: async (id: string): Promise<ApplicationView> => {
    const { data } = await apiClient.post<ApplicationView>(`/api/v1/applications/${id}/submissions`);
    return data;
  },

  activeChecklist: async (categoryId: string): Promise<ChecklistView> => {
    const { data } = await apiClient.get<ChecklistView>('/api/v1/checklists', {
      params: { categoryId },
    });
    return data;
  },

  publishChecklist: async (categoryId: string, items: ChecklistItem[]): Promise<ChecklistView> => {
    const { data } = await apiClient.post<ChecklistView>('/api/v1/checklists', {
      categoryId,
      items,
    });
    return data;
  },

  listConsents: async (): Promise<ConsentView[]> => {
    const { data } = await apiClient.get<ConsentView[]>('/api/v1/consents');
    return data;
  },

  grantConsent: async (purpose: ConsentPurpose): Promise<ConsentView> => {
    const { data } = await apiClient.post<ConsentView>('/api/v1/consents', { purpose });
    return data;
  },

  withdrawConsent: (id: string) => apiClient.delete<void>(`/api/v1/consents/${id}`),
};
