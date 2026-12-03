"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, MessageSquare, MoreHorizontal, Search, X } from "lucide-react";
import type { Conversation } from "../api";
import { ConversationListRow } from "./ConversationListRow";

type TabType = "all" | "unread" | "orders";
type ViewType = "inbox" | "archived" | "blocked";

function emptyStateText(view: ViewType, activeTab: TabType, search: string) {
  if (search) return { title: "No matching chats", body: "Try another seller name, produce item, or keyword." };
  if (view === "archived") return { title: "No archived chats", body: "Nothing to show in this view right now." };
  if (view === "blocked") return { title: "No blocked chats", body: "Nothing to show in this view right now." };
  if (activeTab === "unread") return { title: "You are all caught up", body: "No unread messages waiting right now." };
  return { title: "No messages yet", body: "Ask a seller about fresh produce to start a chat." };
}

export function ConversationList({
  items,
  selectedId,
  loading,
  onSelect,
  onChanged,
  className = "",
}: {
  items: Conversation[];
  selectedId: string | null;
  loading: boolean;
  onSelect: (conversation: Conversation) => void;
  onChanged: () => void;
  className?: string;
}) {
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<ViewType>("inbox");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  const inboxItems = useMemo(() => items.filter((i) => !i.archivedAt && !i.myBlockedAt), [items]);
  const unreadTotal = useMemo(() => inboxItems.filter((i) => i.unreadCount > 0).length, [inboxItems]);
  const hasOrderChats = useMemo(() => inboxItems.some((i) => i.contextType === "order"), [inboxItems]);

  const filteredItems = useMemo(() => {
    let list = items.filter((i) => (view === "archived" ? Boolean(i.archivedAt && !i.myBlockedAt) : view === "blocked" ? Boolean(i.myBlockedAt) : !i.archivedAt && !i.myBlockedAt));
    if (view === "inbox" && activeTab === "unread") list = list.filter((i) => i.unreadCount > 0);
    if (view === "inbox" && activeTab === "orders") list = list.filter((i) => i.contextType === "order");
    const query = search.trim().toLowerCase();
    return query ? list.filter((item) => [item.sellerShopName, item.sellerName, item.productName, item.lastMessageBody].some((v) => v?.toLowerCase().includes(query))) : list;
  }, [items, search, activeTab, view]);

  const tabs: { id: TabType; label: string; count?: number }[] = [
    { id: "all", label: "All", count: inboxItems.length },
    { id: "unread", label: "Unread", count: unreadTotal },
    ...(hasOrderChats ? [{ id: "orders" as const, label: "Orders" }] : []),
  ];
  const empty = emptyStateText(view, activeTab, search.trim());

  return (
    <aside className={`flex h-full flex-col overflow-hidden bg-white ${className}`} aria-label="Messages list">
      <div className="border-b border-agrivive-border px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-heading text-lg font-bold leading-tight text-agrivive-text">Messages</h1>
            <p className="mt-0.5 text-xs text-agrivive-muted">
              {unreadTotal > 0 ? `${unreadTotal} unread chat${unreadTotal === 1 ? "" : "s"}` : "Buyer inbox"}
            </p>
          </div>
          <div ref={menuRef} className="relative shrink-0">
            <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-label="More message views" aria-expanded={menuOpen} aria-haspopup="menu" className="flex size-11 items-center justify-center rounded-full text-agrivive-muted transition-colors hover:bg-agrivive-background hover:text-agrivive-text">
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
            {menuOpen ? (
              <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-44 rounded-xl border border-agrivive-border bg-white p-1.5 shadow-lg">
                {([["inbox", "Inbox"], ["archived", "Archived chats"], ["blocked", "Blocked chats"]] as const).map(([next, label]) => (
                  <button key={next} type="button" role="menuitem" onClick={() => { setView(next); setMenuOpen(false); }} className={`flex min-h-10 w-full items-center rounded-lg px-3 text-left text-xs font-semibold ${view === next ? "bg-agrivive-mist text-agrivive-primary" : "text-agrivive-text hover:bg-agrivive-background"}`}>
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="relative mt-3">
          <label htmlFor="buyer-inbox-search" className="sr-only">Search conversations</label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-agrivive-muted" aria-hidden="true" />
          <input id="buyer-inbox-search" type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search seller, produce, or message" className="min-h-11 w-full rounded-full border border-agrivive-border bg-agrivive-background/70 py-2 pl-10 pr-10 text-sm text-agrivive-text placeholder:text-agrivive-muted transition-colors focus:border-agrivive-primary focus:bg-white" />
          {search ? (
            <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-agrivive-muted hover:text-agrivive-text">
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {view !== "inbox" ? (
          <button type="button" onClick={() => setView("inbox")} className="mt-3 flex min-h-10 w-full items-center gap-2 rounded-xl border border-agrivive-border bg-agrivive-background px-3 text-xs font-semibold text-agrivive-text transition-colors hover:bg-agrivive-mist">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>{view === "archived" ? "Archived chats" : "Blocked chats"} · Back to inbox</span>
          </button>
        ) : (
          <div role="tablist" aria-label="Filter conversations" className="mt-3 -mb-3 flex items-center gap-1 border-b border-agrivive-border">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button key={tab.id} type="button" role="tab" aria-selected={isActive} onClick={() => setActiveTab(tab.id)} className={`relative flex min-h-10 items-center gap-1.5 px-3 text-xs font-semibold transition-colors ${isActive ? "text-agrivive-primary after:absolute after:inset-x-1 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-agrivive-primary" : "text-agrivive-muted hover:text-agrivive-text"}`}>
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" && tab.count > 0 ? (
                    <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${isActive ? "bg-agrivive-mist text-agrivive-primaryPressed" : "bg-agrivive-background text-agrivive-muted"}`}>{tab.count}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div data-lenis-prevent className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-2 p-3">
            {[0, 1, 2].map((key) => <div key={key} className="h-18 animate-pulse rounded-xl bg-agrivive-background" />)}
          </div>
        ) : null}

        {!loading && filteredItems.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-agrivive-mist text-agrivive-primary">
              <MessageSquare className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-agrivive-text">{empty.title}</p>
            <p className="mt-1 text-xs text-agrivive-muted">{empty.body}</p>
            {view === "inbox" && activeTab === "all" && !search ? (
              <Link href="/marketplace" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-agrivive-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-agrivive-primaryPressed">
                Browse produce
              </Link>
            ) : null}
          </div>
        ) : null}

        {!loading && filteredItems.map((item) => (
          <ConversationListRow key={item.id} item={item} isSelected={selectedId === item.id} onSelect={onSelect} onChanged={onChanged} />
        ))}
      </div>
    </aside>
  );
}
