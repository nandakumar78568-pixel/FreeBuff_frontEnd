import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { authApi, refreshAccessToken, setAccessToken } from '@/services/api';
import { setOnUnauthorized } from '@/services/api/client';
import type { UserView } from '@/types/api';

interface AuthContextValue {
  user: UserView | null;
  initializing: boolean;
  isAuthenticated: boolean;
  loginApplicant: (identifier: string, otp: string) => Promise<UserView>;
  loginStaff: (email: string, password: string, totp: string) => Promise<UserView>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const SESSION_HINT_KEY = 'docverify_has_session';

function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function setSessionHint(active: boolean): void {
  try {
    if (active) localStorage.setItem(SESSION_HINT_KEY, '1');
    else localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserView | null>(null);
  const [initializing, setInitializing] = useState(true);

  const loadSession = useCallback(async () => {
    if (!hasSessionHint()) {
      setUser(null);
      setInitializing(false);
      return;
    }
    try {
      const token = await refreshAccessToken();
      if (!token) {
        setSessionHint(false);
        setUser(null);
        return;
      }
      const profile = await authApi.me();
      setUser(profile);
    } catch {
      setSessionHint(false);
      setAccessToken(null);
      setUser(null);
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      setSessionHint(false);
      setAccessToken(null);
      setUser(null);
    });
    void loadSession();
    return () => setOnUnauthorized(null);
  }, [loadSession]);

  const loginApplicant = useCallback(async (identifier: string, otp: string) => {
    const res = await authApi.loginApplicant(identifier.trim(), otp.trim());
    setAccessToken(res.accessToken);
    setSessionHint(true);
    const profile = await authApi.me();
    setUser(profile);
    return profile;
  }, []);

  const loginStaff = useCallback(async (email: string, password: string, totp: string) => {
    const res = await authApi.loginStaff(email.trim(), password, totp.trim());
    setAccessToken(res.accessToken);
    setSessionHint(true);
    const profile = await authApi.me();
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session even if server cookie was already invalid
    } finally {
      setSessionHint(false);
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await authApi.me();
    setUser(profile);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
        isAuthenticated: Boolean(user),
        loginApplicant,
        loginStaff,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
