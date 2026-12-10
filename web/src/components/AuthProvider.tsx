'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { type Api, createApi, requestLogin } from '@/lib/api';
import { clearToken, decodeUser, loadToken, saveToken } from '@/lib/session';
import type { SessionUser } from '@/lib/types';

interface AuthState {
  /** Falso hasta leer localStorage, para no redirigir al login antes de tiempo. */
  ready: boolean;
  user: SessionUser | null;
  api: Api | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setToken(loadToken());
    setReady(true);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setToken(null);
    router.replace('/login');
  }, [router]);

  const login = useCallback(async (username: string, password: string) => {
    const accessToken = await requestLogin(username, password);
    saveToken(accessToken);
    setToken(accessToken);
  }, []);

  const user = useMemo(() => (token ? decodeUser(token) : null), [token]);
  const api = useMemo(() => (token ? createApi(token, logout) : null), [token, logout]);
  const value = useMemo(
    () => ({ ready, user, api, login, logout }),
    [ready, user, api, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}
