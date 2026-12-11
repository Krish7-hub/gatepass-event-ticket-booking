import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, session, setUnauthorizedHandler } from './lib/api';
import type { User } from './lib/types';

interface AuthValue {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => session.load()?.user ?? null);

  const logout = useCallback(() => { session.clear(); setUser(null); }, []);
  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  const value = useMemo<AuthValue>(() => {
    const finish = ({ user, token }: { user: User; token: string }) => { session.save({ token, user }); setUser(user); };
    return {
      user,
      logout,
      login: async (email, password) => finish(await api.login({ email, password })),
      register: async (name, email, password) => finish(await api.register({ name, email, password })),
    };
  }, [user, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
