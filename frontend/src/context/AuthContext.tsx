'use client';

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { authAPI, setTokens, clearTokens, getTokens } from '@/lib/api';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, fullName: string, password: string, confirmPassword: string, role: 'renter' | 'owner') => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      const tokens = getTokens();
      if (!tokens) {
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const profile = await authAPI.getProfile();
        if (!cancelled) setUser(profile);
      } catch {
        clearTokens();
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authAPI.login({ email, password });
    setTokens(res.tokens);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (
    email: string, fullName: string, password: string, confirmPassword: string, role: 'renter' | 'owner'
  ) => {
    const res = await authAPI.register({
      email, full_name: fullName, password, confirm_password: confirmPassword, role,
    });
    setTokens(res.tokens);
    setUser(res.user);
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await authAPI.getProfile();
      setUser(profile);
    } catch { /* ignore */ }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
