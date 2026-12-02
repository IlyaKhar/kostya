import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '../api/endpoints';
import { setAccessToken } from '../api/client';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  setSession: (user: User, accessToken: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const setSession = (nextUser: User, accessToken: string) => {
    setAccessToken(accessToken);
    setUser(nextUser);
  };

  useEffect(() => {
    const onLogout = () => {
      setAccessToken(null);
      setUser(null);
    };
    const onTokens = (event: Event) => {
      const detail = (event as CustomEvent<{ user?: User; accessToken?: string }>).detail;
      if (detail?.user && detail.accessToken) setSession(detail.user, detail.accessToken);
    };
    window.addEventListener('auth:logout', onLogout);
    window.addEventListener('auth:tokens', onTokens);
    authApi
      .refresh()
      .then((response) => setSession(response.data.user, response.data.accessToken))
      .catch(() => {
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
    return () => {
      window.removeEventListener('auth:logout', onLogout);
      window.removeEventListener('auth:tokens', onTokens);
    };
  }, []);

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  const value = useMemo(() => ({ user, loading, setSession, logout }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider отсутствует');
  return context;
}
