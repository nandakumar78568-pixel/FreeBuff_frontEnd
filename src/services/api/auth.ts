import { apiClient } from './client';
import type { TokenResponse, TotpSetupResponse, UserView } from '@/types/api';

export const authApi = {
  requestOtp: (identifier: string) =>
    apiClient.post<void>('/api/v1/auth/otp-requests', { identifier }),

  loginApplicant: async (identifier: string, otp: string): Promise<TokenResponse> => {
    const { data } = await apiClient.post<TokenResponse>('/api/v1/auth/session', {
      identifier,
      otp,
    });
    return data;
  },

  loginStaff: async (email: string, password: string, totp: string): Promise<TokenResponse> => {
    const { data } = await apiClient.post<TokenResponse>('/api/v1/auth/session', {
      email,
      password,
      totp,
    });
    return data;
  },

  renew: async (): Promise<TokenResponse> => {
    const { data } = await apiClient.put<TokenResponse>('/api/v1/auth/session');
    return data;
  },

  logout: () => apiClient.delete<void>('/api/v1/auth/session'),

  startTotpSetup: async (email: string, password: string): Promise<TotpSetupResponse> => {
    const { data } = await apiClient.post<TotpSetupResponse>('/api/v1/auth/totp-setups', {
      email,
      password,
    });
    return data;
  },

  confirmTotpSetup: (email: string, password: string, code: string) =>
    apiClient.post<void>('/api/v1/auth/totp-confirmations', { email, password, code }),

  me: async (): Promise<UserView> => {
    const { data } = await apiClient.get<UserView>('/api/v1/me');
    return data;
  },

  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post<void>('/api/v1/me/password-changes', { currentPassword, newPassword }),
};
