"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Info, Store } from "lucide-react";
import { formatDate } from "@/src/lib/format";
import { useConversationThread } from "../hooks/useConversationThread";
import type { Conversation } from "../api";
import type { ConversationLaunchContext } from "../types";
import { ConversationContextCard } from "./ConversationContextCard";
import { ConversationMessageBubble } from "./ConversationMessageBubble";
import { ConversationInput } from "./ConversationInput";
import { ConversationRowMenu } from "./ConversationRowMenu";

function displayName(context: ConversationLaunchContext) {
  return context.sellerShopName || context.sellerName || "Seller";
}

function formatDayDivider(value: string) {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return formatDate(date, { month: "short", day: "numeric" });
}

const BUYER_PROMPTS = ["Is this still available?", "What time can I pick this up?", "How fresh is today's harvest?"];

export function ConversationThread({
  context,
  existing,
  onBack,
  onOpenDetails,
  detailsOpen = false,
  onConversationCreated,
  onStateChanged,
}: {
  context: ConversationLaunchContext;
  existing: Conversation | null;
  onBack: () => void;
  onOpenDetails?: () => void;
  detailsOpen?: boolean;
  onConversationCreated: (conversation: Conversation) => void;
  onStateChanged: () => void;
}) {
  const thread = useConversationThread(context.contextType, context.contextId, 0, existing?.id, context.productId, onConversationCreated);
  const [headerAvatarFailed, setHeaderAvatarFailed] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const endOfMessages = useRef<HTMLDivElement | null>(null);
  const sellerName = displayName(context);

  useEffect(() => { setHeaderAvatarFailed(false); }, [context.sellerId, context.sellerImage]);
  useEffect(() => { endOfMessages.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [thread.messages.length]);

  const subtitle = existing?.orderId
    ? `Order #${existing.orderId.slice(0, 8).toUpperCase()}`
    : context.productName ? `Listing: ${context.productName}` : "Direct stall chat";

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-white" aria-label={`Conversation with ${sellerName}`}>
      <header className="flex items-center justify-between gap-2 border-b border-agrivive-border bg-white px-3 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button type="button" onClick={onBack} className="flex size-11 shrink-0 items-center justify-center rounded-full text-agrivive-text hover:bg-agrivive-background lg:hidden" aria-label="Back to messages">
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <div className="size-10 shrink-0 overflow-hidden rounded-full border border-agrivive-border bg-agrivive-mist">
            {context.sellerImage && !headerAvatarFailed ? (
              <img src={context.sellerImage} alt="" className="size-full object-cover" onError={() => setHeaderAvatarFailed(true)} />
            ) : (
              <div className="flex size-full items-center justify-center text-agrivive-primary">
                <Store className="size-4" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-heading text-base font-bold leading-tight text-agrivive-text">{sellerName}</h2>
            <p className="truncate text-xs text-agrivive-muted">{subtitle}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onOpenDetails ? (
            <button type="button" onClick={onOpenDetails} aria-label="Seller and listing details" aria-expanded={detailsOpen} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-agrivive-border bg-white px-3 text-xs font-semibold text-agrivive-text transition-colors hover:bg-agrivive-background xl:hidden">
              <Info className="size-4 text-agrivive-primary" aria-hidden="true" />
              <span className="hidden sm:inline">Details</span>
            </button>
          ) : null}
          {existing ? <ConversationRowMenu item={existing} onChanged={onStateChanged} horizontal /> : null}
        </div>
      </header>

      <ConversationContextCard context={context} orderId={existing?.orderId} />

      <div data-lenis-prevent className="flex-1 overflow-y-auto bg-agrivive-background/55 px-4 py-4 sm:px-6">
        {thread.loading ? (
          <div className="space-y-3" aria-label="Loading messages">
            <div className="h-12 w-2/5 animate-pulse rounded-2xl bg-agrivive-border/60" />
            <div className="ml-auto h-12 w-3/5 animate-pulse rounded-2xl bg-agrivive-border/60" />
            <div className="h-12 w-1/3 animate-pulse rounded-2xl bg-agrivive-border/60" />
          </div>
        ) : null}

        {!thread.loading && thread.error && thread.messages.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
            <p className="text-sm font-semibold text-agrivive-error">{thread.error}</p>
            <button type="button" onClick={() => void thread.reload()} className="mt-3 inline-flex min-h-11 items-center rounded-full border border-agrivive-border bg-white px-4 text-xs font-semibold text-agrivive-text hover:bg-agrivive-background">
              Try again
            </button>
          </div>
        ) : null}

        {!thread.loading && !thread.error && thread.messages.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-agrivive-mist text-agrivive-primary">
              <Store className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-3 font-heading text-sm font-bold text-agrivive-text">Message {sellerName}</h3>
            <p className="mt-1 max-w-xs text-xs text-agrivive-muted">Ask about today&apos;s harvest, stock, or pickup hours.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {BUYER_PROMPTS.map((prompt) => (
                <button key={prompt} type="button" onClick={() => { setDraft(prompt); inputRef.current?.focus(); }} className="min-h-10 rounded-full border border-[#DDEBCB] bg-[#F7FAF2] px-3.5 text-xs font-medium text-agrivive-primaryPressed transition-colors hover:bg-agrivive-mist">
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {!thread.loading && thread.messages.map((item, index) => {
          const prev = index > 0 ? thread.messages[index - 1] : null;
          const next = index < thread.messages.length - 1 ? thread.messages[index + 1] : null;
          const dayLabel = formatDayDivider(item.createdAt);
          const showDivider = !prev || formatDayDivider(prev.createdAt) !== dayLabel;
          const nextDayDiff = !next || formatDayDivider(next.createdAt) !== dayLabel;
          const isFirstInGroup = !prev || prev.senderId !== item.senderId || showDivider;
          const isLastInGroup = !next || next.senderId !== item.senderId || nextDayDiff;

          return (
            <div key={item.id}>
              {showDivider ? (
                <div className="my-4 flex items-center justify-center">
                  <span className="rounded-full border border-agrivive-border bg-white px-3 py-0.5 text-xs font-medium text-agrivive-muted">{dayLabel}</span>
                </div>
              ) : null}
              <ConversationMessageBubble
                item={item}
                isMine={Boolean(thread.conversation && item.senderId === thread.conversation.buyerId)}
                sellerImage={context.sellerImage}
                sellerName={sellerName}
                isFirstInGroup={isFirstInGroup}
                isLastInGroup={isLastInGroup}
              />
            </div>
          );
        })}
        <div ref={endOfMessages} />
      </div>

      {existing?.blocked ? (
        <div role="status" className="border-t border-rose-200 bg-rose-50 px-4 py-3 text-center text-sm text-rose-900">
          {existing.myBlockedAt ? "You blocked this chat. Unblock from details to send messages again." : "This chat was blocked, so you cannot send messages."}
        </div>
      ) : (
        <ConversationInput onSendMessage={thread.send} sending={thread.sending} requiresAuth={thread.requiresAuth} error={thread.error} draft={draft} onDraftChange={setDraft} inputRef={inputRef} />
      )}
    </section>
  );
}
