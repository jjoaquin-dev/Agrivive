"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { authClient } from "@/src/lib/auth-client";
import { isAbortError } from "@/src/lib/api";
import { usePolling } from "@/src/lib/usePolling";
import { listBuyerNotices, markAllBuyerNoticesRead, markBuyerNoticeRead } from "../api/notices";
import type { BuyerNotice } from "../types";

export type NoticeFilterTab = "all" | "reservations" | "produce" | "updates";

const isProduceNotice = (kind: string) =>
  kind === "seller_new_listing" || kind === "seller_price_drop" || kind === "seller_restock";

export function useBuyerNotifications() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [notices, setNotices] = useState<BuyerNotice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<NoticeFilterTab>("all");
  const sessionUser = session?.user as { id?: string; role?: string[]; accountStatus?: string } | undefined;
  const isBuyerActive = Boolean(
    sessionUser?.id &&
      Array.isArray(sessionUser.role) &&
      sessionUser.role.includes("buyer") &&
      sessionUser.accountStatus !== "pending_accreditation",
  );
  const currentRecipient = useRef(isBuyerActive ? sessionUser?.id : undefined);
  currentRecipient.current = isBuyerActive ? sessionUser?.id : undefined;

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!currentRecipient.current) {
      setNotices([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await listBuyerNotices(signal);
      if (!signal?.aborted) setNotices(result);
    } catch (err) {
      if (!isAbortError(err)) setNotices([]);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionPending) return;
    if (!isBuyerActive) {
      setNotices([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, isBuyerActive, sessionPending]);

  // Quiet refresh so new notices and the bell dot show up without a page reload.
  usePolling(async (signal) => {
    const result = await listBuyerNotices(signal);
    if (!signal.aborted) setNotices(result);
  }, {
    enabled: isBuyerActive && !loading,
    intervalMs: 20_000,
    runImmediately: false,
    live: { needsUser: true, match: (event) => event.type === "notice.created" },
  });

  const unreadCount = useMemo(
    () => notices.filter((n) => !n.readAt).length,
    [notices]
  );

  const counts = useMemo(() => {
    return {
      all: notices.length,
      reservations: notices.filter((n) => n.kind.includes("cancellation") || (Boolean(n.orderId) && !n.kind.includes("trust"))).length,
      produce: notices.filter((n) => isProduceNotice(n.kind)).length,
      updates: notices.filter((n) => n.kind.includes("trust") || (!n.orderId && !isProduceNotice(n.kind))).length,
    };
  }, [notices]);

  const filteredNotices = useMemo(() => {
    if (activeTab === "reservations") {
      return notices.filter((n) => n.kind.includes("cancellation") || (Boolean(n.orderId) && !n.kind.includes("trust")));
    }
    if (activeTab === "produce") {
      return notices.filter((n) => isProduceNotice(n.kind));
    }
    if (activeTab === "updates") {
      return notices.filter((n) => n.kind.includes("trust") || (!n.orderId && !isProduceNotice(n.kind)));
    }
    return notices;
  }, [activeTab, notices]);

  const markAsRead = useCallback(async (notice: BuyerNotice) => {
    if (notice.readAt) return;
    setNotices((curr) =>
      curr.map((item) => (item.id === notice.id ? { ...item, readAt: new Date().toISOString() } : item))
    );
    try {
      await markBuyerNoticeRead(notice.id);
    } catch {
      // optimistic state kept for seamless UX
    }
  }, []);

  const markAllRead = useCallback(async () => {
    if (!unreadCount) return;
    setSaving(true);
    const before = notices;
    setNotices((curr) =>
      curr.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }))
    );
    try {
      await markAllBuyerNoticesRead();
    } catch {
      setNotices(before); // the server did not save it, so show them as unread again
    } finally {
      setSaving(false);
    }
  }, [unreadCount, notices]);

  return {
    notices: filteredNotices,
    allNoticesCount: notices.length,
    unreadCount,
    counts,
    loading,
    saving,
    activeTab,
    setActiveTab,
    markAsRead,
    markAllRead,
    refresh: load,
  };
}
