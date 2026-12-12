import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { UserAccount } from "@/types/domain";
import { apiClient } from "@/api/client";

const SESSION_KEY = "prodvizhenie_auth_user_v1";

interface AuthContextValue {
  user: UserAccount | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<UserAccount>;
  logout: () => void;
  updateProfile: (patch: Partial<UserAccount>) => Promise<UserAccount>;
  refreshUser: (updated: UserAccount) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as UserAccount) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const account = await apiClient.login(email, password);
      setUser(account);
      return account;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<UserAccount>) => {
      if (!user) throw new Error("Не авторизован");
      const updated = await apiClient.updateUser(user.id, patch);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const refreshUser = useCallback((updated: UserAccount) => {
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, updateProfile, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth должен использоваться внутри AuthProvider");
  return ctx;
}
