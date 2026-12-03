"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { Conversation } from "../api";
import { useBuyerConversations } from "../hooks/useBuyerConversations";
import { launchContextFromConversation } from "../types";
import { ConversationList } from "./ConversationList";
import { ConversationThread } from "./ConversationThread";
import { ConversationDetailsPanel } from "./ConversationDetailsPanel";

export function BuyerConversations() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [detailsOpen, setDetailsOpen] = useState(false);

  const requestedConversationId = searchParams?.get("conversationId") ?? null;
  const requestedProductId = searchParams?.get("productId") ?? null;
  const requestedSellerId = searchParams?.get("sellerId") ?? null;
  const { items, loading, error, launchContext, launchLoading, load } = useBuyerConversations(requestedProductId, requestedSellerId);

  useEffect(() => {
    if (!detailsOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDetailsOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [detailsOpen]);

  const selectedConversation = items.find((item) => item.id === requestedConversationId) ?? null;
  const productMatch = requestedProductId ? items.find((i) => i.productId === requestedProductId) ?? null : null;
  const sellerMatch = launchContext ? items.find((i) => i.sellerId === launchContext.sellerId) ?? null : null;
  const matched = selectedConversation ?? productMatch ?? sellerMatch;
  const activeConversation = matched ?? (launchContext ? null : items.find((i) => !i.archivedAt) ?? null);
  const activeContext = launchContext
    ? { ...(activeConversation ? launchContextFromConversation(activeConversation) : {}), ...launchContext }
    : activeConversation ? launchContextFromConversation(activeConversation) : null;

  const hasSelection = Boolean(activeContext && !launchLoading && (requestedConversationId || requestedProductId || requestedSellerId));
  const sellerLabel = activeContext ? activeContext.sellerShopName || activeContext.sellerName || "Seller" : "";
  const trail = [
    ...(activeContext?.productId ? [{ label: "Listing", href: `/marketplace/${activeContext.productId}` }] : []),
    { label: "Messages", href: "/messages" },
    ...(hasSelection ? [{ label: sellerLabel }] : []),
  ];

  const handleSelect = (item: Conversation) => {
    setDetailsOpen(false);
    router.replace(`/messages?conversationId=${encodeURIComponent(item.id)}`, { scroll: false });
  };
  const handleBack = () => {
    setDetailsOpen(false);
    router.replace("/messages", { scroll: false });
  };
  const handleConversationCreated = (conv: Conversation) => {
    const params = new URLSearchParams();
    params.set("conversationId", conv.id);
    if (requestedProductId) params.set("productId", requestedProductId);
    router.replace(`/messages?${params.toString()}`, { scroll: false });
    void load();
  };

  return (
    <main className="min-h-[calc(100dvh-70px)] bg-agrivive-background px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:px-5 sm:pt-4">
      <div className="mx-auto max-w-[1600px]">
        <Breadcrumbs items={trail} />

        {error ? (
          <Alert variant="destructive" className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <AlertTitle>Messages could not load</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </div>
            <button type="button" onClick={() => void load()} className="min-h-10 rounded-full border border-current px-3.5 text-xs font-semibold hover:bg-white/60">
              Try again
            </button>
          </Alert>
        ) : null}

        <div className="relative flex h-[calc(100dvh-146px)] min-h-[540px] overflow-hidden rounded-2xl border border-agrivive-border bg-white shadow-sm">
          <div className={`w-full shrink-0 border-r border-agrivive-border lg:w-[330px] xl:w-[340px] ${hasSelection ? "hidden lg:flex" : "flex"}`}>
            <ConversationList items={items} selectedId={activeConversation?.id ?? null} loading={loading} onSelect={handleSelect} onChanged={() => void load()} className="w-full" />
          </div>

          <div className={`flex min-w-0 flex-1 ${hasSelection ? "flex" : "hidden lg:flex"}`}>
            {activeContext ? (
              <ConversationThread
                context={activeContext}
                existing={activeConversation}
                onBack={handleBack}
                onOpenDetails={() => setDetailsOpen(true)}
                detailsOpen={detailsOpen}
                onConversationCreated={handleConversationCreated}
                onStateChanged={() => void load()}
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center bg-agrivive-background/40 p-8 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-agrivive-mist text-agrivive-primary">
                  <MessageSquare className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-heading text-lg font-bold text-agrivive-text">Select a chat</h2>
                <p className="mt-1.5 max-w-sm text-sm text-agrivive-muted">
                  Pick a seller conversation on the left, or open any produce listing to ask a question.
                </p>
                <Link href="/marketplace" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-agrivive-primary px-5 text-xs font-semibold text-white transition-colors hover:bg-agrivive-primaryPressed">
                  Browse produce
                </Link>
              </div>
            )}
          </div>

          {activeContext ? (
            <div className="hidden w-[310px] shrink-0 border-l border-agrivive-border xl:flex">
              <ConversationDetailsPanel context={activeContext} conversation={activeConversation} onStateChanged={() => void load()} />
            </div>
          ) : null}

          {activeContext && detailsOpen ? (
            <div className="fixed inset-0 z-50 flex justify-end bg-black/40 xl:hidden" onClick={() => setDetailsOpen(false)}>
              <div role="dialog" aria-modal="true" aria-label="Stall and chat details" className="h-full w-full max-w-xs border-l border-agrivive-border bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
                <ConversationDetailsPanel context={activeContext} conversation={activeConversation} onStateChanged={() => void load()} onClose={() => setDetailsOpen(false)} />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
