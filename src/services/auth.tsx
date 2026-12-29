import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { authApi, setAuthToken, setUnauthorizedHandler } from '@/services/api';
import { asUser, User } from '@/types';

const TOKEN_KEY = 'study_planner_token';
const USER_KEY = 'study_planner_user';

type AuthContextValue = {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function extractToken(payload: any): string | null {
  if (!payload || typeof payload !== 'object') return null;
  return (
    payload.access_token ??
    payload.accessToken ??
    payload.token ??
    payload.data?.access_token ??
    payload.data?.token ??
    null
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthToken(null);
      setToken(null);
      setUser(null);
      AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]).catch(() => {});
    });
    (async () => {
      try {
        const [savedToken, savedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);
        if (savedToken) {
          setAuthToken(savedToken);
          setToken(savedToken);
          if (savedUser) {
            try {
              setUser(JSON.parse(savedUser));
            } catch {
              setUser(asUser({ email: '', name: 'USER' }));
            }
          } else {
            try {
              const me = await authApi.me();
              const u = asUser(me?.user ?? me ?? {});
              setUser(u);
              await AsyncStorage.setItem(USER_KEY, JSON.stringify(u));
            } catch {
              // token may be stale; keep user null
            }
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = useCallback(async (t: string, u: User) => {
    setAuthToken(t);
    setToken(t);
    setUser(u);
    await AsyncStorage.multiSet([
      [TOKEN_KEY, t],
      [USER_KEY, JSON.stringify(u)],
    ]);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password });
      const t = extractToken(res);
      const u = asUser(res?.user ?? res?.data?.user ?? res ?? {});
      if (!t) throw new Error('Login succeeded but no token was returned');
      await persist(t, u);
    },
    [persist]
  );

  const register = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.register({ email, password });
      const t = extractToken(res);
      const u = asUser(res?.user ?? res?.data?.user ?? res ?? {});
      if (t) {
        await persist(t, u);
        return;
      }
      // Some backends require a separate login after registering
      await login(email, password);
    },
    [persist, login]
  );

  const logout = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.me();
      const u = asUser(me?.user ?? me ?? {});
      setUser(u);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(u));
    } catch {
      // keep existing user
    }
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout, refreshUser }),
    [user, token, loading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** Redirects to /login when there is no authenticated session. Use in protected screens. */
export function useRequireAuth() {
  const { token, loading } = useAuth();
  useEffect(() => {
    if (!loading && !token) {
      router.replace('/login');
    }
  }, [loading, token]);
  return { ready: !loading && !!token };
}
