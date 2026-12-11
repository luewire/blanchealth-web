"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ADMIN_INFO_KEY,
  ADMIN_TOKEN_KEY,
  endAdminSession,
  verifyAdminCode,
  type AdminIdentity,
} from "@/lib/adminClient";

interface AdminContextValue {
  ready: boolean;
  token: string | null;
  adminInfo: AdminIdentity | null;
  loginWithCode: (code: string) => Promise<{ ok: true } | { ok: false; reason: string }>;
  logout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [adminInfo, setAdminInfo] = useState<AdminIdentity | null>(null);

  useEffect(() => {
    try {
      const savedToken = window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
      const savedInfo = window.sessionStorage.getItem(ADMIN_INFO_KEY);
      if (savedToken) {
        setToken(savedToken);
        if (savedInfo) {
          try {
            setAdminInfo(JSON.parse(savedInfo) as AdminIdentity);
          } catch {
            setAdminInfo(null);
          }
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setReady(true);
    }
  }, []);

  const loginWithCode = useCallback(async (code: string) => {
    const res = await verifyAdminCode(code);
    if (!res.ok) {
      return { ok: false as const, reason: res.reason };
    }
    try {
      window.sessionStorage.setItem(ADMIN_TOKEN_KEY, res.token);
      window.sessionStorage.setItem(ADMIN_INFO_KEY, JSON.stringify(res.admin));
    } catch {
      // ignore storage errors
    }
    setToken(res.token);
    setAdminInfo(res.admin);
    return { ok: true as const };
  }, []);

  const logout = useCallback(async () => {
    const currentToken = token;
    try {
      window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      window.sessionStorage.removeItem(ADMIN_INFO_KEY);
    } catch {
      // ignore storage errors
    }
    setToken(null);
    setAdminInfo(null);
    if (currentToken) {
      try {
        await endAdminSession(currentToken);
      } catch {
        // ignore network errors during logout cleanup
      }
    }
  }, [token]);

  const value = useMemo<AdminContextValue>(
    () => ({
      ready,
      token,
      adminInfo,
      loginWithCode,
      logout,
    }),
    [ready, token, adminInfo, loginWithCode, logout],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error("useAdmin harus dipanggil di dalam AdminProvider.");
  }
  return ctx;
}
