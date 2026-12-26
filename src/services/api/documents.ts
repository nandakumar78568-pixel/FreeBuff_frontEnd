import { apiClient } from './client';
import type { DocumentLinkView, DocumentType, DocumentView } from '@/types/api';

export const documentsApi = {
  listForApplication: async (applicationId: string): Promise<DocumentView[]> => {
    const { data } = await apiClient.get<DocumentView[]>(
      `/api/v1/applications/${applicationId}/documents`,
    );
    return data;
  },

  get: async (id: string): Promise<DocumentView> => {
    const { data } = await apiClient.get<DocumentView>(`/api/v1/documents/${id}`);
    return data;
  },

  upload: async (
    applicationId: string,
    type: DocumentType,
    file: File,
    onProgress?: (percent: number) => void,
  ): Promise<DocumentView> => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await apiClient.post<DocumentView>(
      `/api/v1/applications/${applicationId}/documents`,
      form,
      {
        params: { type },
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total && onProgress) {
            onProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      },
    );
    return data;
  },

  uploadVersion: async (
    documentId: string,
    file: File,
    onProgress?: (percent: number) => void,
  ): Promise<DocumentView> => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await apiClient.post<DocumentView>(
      `/api/v1/documents/${documentId}/versions`,
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total && onProgress) {
            onProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      },
    );
    return data;
  },

  remove: (id: string) => apiClient.delete<void>(`/api/v1/documents/${id}`),

  fetchContentBlob: async (
    id: string,
    version?: number,
  ): Promise<{ blob: Blob; contentType: string }> => {
    const res = await apiClient.get<Blob>(`/api/v1/documents/${id}/content`, {
      params: version ? { version } : undefined,
      responseType: 'blob',
    });
    return {
      blob: res.data,
      contentType: (res.headers['content-type'] as string) || res.data.type || 'application/octet-stream',
    };
  },

  createDownloadLink: async (id: string, version?: number): Promise<DocumentLinkView> => {
    const { data } = await apiClient.post<DocumentLinkView>(
      `/api/v1/documents/${id}/download-links`,
      undefined,
      { params: version ? { version } : undefined },
    );
    return data;
  },
};
