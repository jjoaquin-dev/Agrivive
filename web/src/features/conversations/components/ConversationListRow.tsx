import { Store } from "lucide-react";
import type { Conversation } from "../api";
import { ConversationRowMenu } from "./ConversationRowMenu";
import { formatDate, formatTime } from "@/src/lib/format";

function formatListTime(value: string) {
  const date = new Date(value);
  if (date.toDateString() === new Date().toDateString()) return formatTime(date);
  return formatDate(date, { month: "short", day: "numeric" });
}

export function displayName(item: Conversation) {
  return item.sellerShopName || item.sellerName || "Seller";
}

function previewSnippet(body: string | null) {
  if (!body) return "No messages yet";
  const match = body.match(/(https?:\/\/[^\s]+?\.(?:png|jpg|jpeg|webp|gif)(?:\?[^\s]*)?)/i);
  if (match && body.replace(match[1], "").trim() === "") return "Photo";
  return body;
}

/** One conversation row in the buyer inbox rail. */
export function ConversationListRow({ item, isSelected, onSelect, onChanged }: {
  item: Conversation;
  isSelected: boolean;
  onSelect: (conversation: Conversation) => void;
  onChanged: () => void;
}) {
  const title = displayName(item);
  const unread = item.unreadCount > 0;
  const contextLabel = item.productName
    ? item.productName
    : item.orderId
      ? `Order #${item.orderId.slice(0, 8).toUpperCase()}`
      : "Stall inquiry";

  return (
    <div
      className={`group flex items-center gap-1 border-b border-agrivive-border/70 border-l-[3px] pr-1.5 transition-colors ${
        isSelected
          ? "border-l-agrivive-primary bg-[#F4F8EC]"
          : unread
            ? "border-l-agrivive-primary bg-[#FAFDF6] hover:bg-[#F4F8EC]"
            : "border-l-transparent bg-white hover:bg-agrivive-background/60"
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-current={isSelected ? "true" : undefined}
        className="flex min-w-0 flex-1 items-start gap-3 px-3.5 py-3 text-left"
      >
        <div className="mt-0.5 size-11 shrink-0 overflow-hidden rounded-full border border-agrivive-border bg-agrivive-mist">
          {item.sellerImage ? (
            <img src={item.sellerImage} alt="" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center text-agrivive-primary">
              <Store className="size-4" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className={`truncate text-sm ${unread || isSelected ? "font-bold text-agrivive-text" : "font-semibold text-agrivive-text"}`}>
              {title}
            </span>
            <span className={`shrink-0 text-xs ${unread ? "font-semibold text-agrivive-primary" : "text-agrivive-muted"}`}>
              {formatListTime(item.lastMessageAt)}
            </span>
          </div>

          <p className="mt-0.5 truncate text-xs font-medium text-agrivive-primaryPressed">
            {contextLabel}
          </p>

          <div className="mt-1 flex items-center justify-between gap-2">
            <p className={`truncate text-xs ${unread ? "font-medium text-agrivive-text" : "text-agrivive-muted"}`}>
              {previewSnippet(item.lastMessageBody)}
            </p>
            {unread ? (
              <span
                aria-label={`${item.unreadCount} unread`}
                className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-agrivive-primary px-1.5 text-xs font-bold text-white"
              >
                {item.unreadCount > 99 ? "99+" : item.unreadCount}
              </span>
            ) : null}
          </div>
        </div>
      </button>

      <ConversationRowMenu item={item} onChanged={onChanged} />
    </div>
  );
}
