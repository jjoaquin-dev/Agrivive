"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ApiError } from "@/src/lib/api";
import { useLiveEvent } from "@/src/lib/useLiveEvent";
import { getAdminMe } from "./api/me";
import {
  type AdminMeResponse,
  type AdminPermission,
  INVESTIGATION_PERMISSIONS,
} from "./types";

interface AdminAuthContextValue {
  me: AdminMeResponse | null;
  loading: boolean;
  error: string | null;
  unauthorized: boolean;
  accessDenied: boolean;
  isSuperAdmin: boolean;
  hasPermission: (perm: AdminPermission) => boolean;
  hasAnyInvestigationPermission: boolean;
  isFeatureEnabled: (key: "accreditation") => boolean;
  refreshMe: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<AdminMeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);

  const load = useCallback(async (signal?: AbortSignal, quiet = false) => {
    if (!quiet) {
      setLoading(true);
      setError(null);
      setUnauthorized(false);
      setAccessDenied(false);
    }
    try {
      const data = await getAdminMe(signal);
      setMe(data);
    } catch (err) {
      if (signal?.aborted) return;
      if (err instanceof ApiError && err.status === 401) {
        setMe(null);
        setUnauthorized(true);
      } else if (err instanceof ApiError && err.status === 403) {
        setMe(null);
        setAccessDenied(true);
        setError(err.message);
      } else if (!quiet) {
        setError((err as Error)?.message || "Could not load your administrator session.");
      }
    } finally {
      if (!signal?.aborted && !quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: Boolean(me),
    needsUser: true,
    match: (event) =>
      event.type === "feature.changed" ||
      event.type === "admin.changed" ||
      (event.type === "user.changed" && event.userId === me?.account.id),
  });

  const isSuperAdmin = me?.account.primaryRole === "super_admin";

  const hasPermission = useCallback(
    (perm: AdminPermission) => {
      if (!me) return false;
      if (me.account.primaryRole === "super_admin") return true;
      return me.permissions.includes(perm);
    },
    [me],
  );

  const hasAnyInvestigationPermission = Boolean(
    me &&
      (me.account.primaryRole === "super_admin" ||
        INVESTIGATION_PERMISSIONS.some((p) => me.permissions.includes(p))),
  );

  const isFeatureEnabled = useCallback(
    (key: "accreditation") => {
      const found = me?.features.find((f) => f.key === key);
      return Boolean(found?.enabled);
    },
    [me],
  );

  return (
    <AdminAuthContext.Provider
      value={{
        me,
        loading,
        error,
        unauthorized,
        accessDenied,
        isSuperAdmin,
        hasPermission,
        hasAnyInvestigationPermission,
        isFeatureEnabled,
        refreshMe: () => load(),
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return ctx;
}
