"use client";

import { useState } from "react";
import { CheckCheck, ExternalLink, ImageOff, Store } from "lucide-react";
import type { ConversationMessage } from "../api";
import { formatTime } from "@/src/lib/format";

function formatMessageTime(value: string) {
  return formatTime(value, { hour: "numeric", minute: "2-digit" });
}

function parseMessageContent(text: string) {
  const match = text.match(/(https?:\/\/[^\s]+?\.(?:png|jpg|jpeg|webp|gif)(?:\?[^\s]*)?)/i);
  if (!match) return { text, imageUrl: null };
  const imageUrl = match[1];
  return { text: text.replace(imageUrl, "").trim(), imageUrl };
}

export function ConversationMessageBubble({
  item,
  isMine,
  sellerImage,
  isFirstInGroup = true,
  isLastInGroup = true,
}: {
  item: ConversationMessage;
  isMine: boolean;
  sellerImage: string | null;
  sellerName?: string;
  isFirstInGroup?: boolean;
  isLastInGroup?: boolean;
}) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const { text, imageUrl } = parseMessageContent(item.body);

  return (
    <div className={`flex flex-col ${isMine ? "items-end" : "items-start"} ${isFirstInGroup ? "mt-3.5" : "mt-1"}`}>
      <div className={`flex max-w-[min(84%,520px)] items-end gap-2 ${isMine ? "flex-row-reverse" : "flex-row"}`}>
        {!isMine ? (
          <div className="size-7 shrink-0">
            {isFirstInGroup ? (
              <div className="size-7 overflow-hidden rounded-full border border-agrivive-border bg-agrivive-mist">
                {sellerImage && !avatarFailed ? (
                  <img
                    src={sellerImage}
                    alt=""
                    className="size-full object-cover"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-agrivive-primary">
                    <Store className="size-3.5" aria-hidden="true" />
                  </div>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        <div
          className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
            isMine
              ? `bg-agrivive-primary text-white ${isLastInGroup ? "rounded-br-sm" : ""}`
              : `border border-agrivive-border bg-white text-agrivive-text shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${isLastInGroup ? "rounded-bl-sm" : ""}`
          }`}
        >
          {imageUrl ? (
            <div className="mb-1.5 min-h-[140px] min-w-[200px] overflow-hidden rounded-xl bg-black/5">
              {!imageFailed ? (
                <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="group relative block">
                  <img
                    src={imageUrl}
                    alt="Chat photo attachment"
                    className="max-h-60 w-full rounded-xl object-cover transition-opacity group-hover:opacity-90"
                    onError={() => setImageFailed(true)}
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-xs font-medium text-white">
                    <ExternalLink className="size-3" aria-hidden="true" />
                    <span>Open</span>
                  </span>
                </a>
              ) : (
                <div className="flex h-28 flex-col items-center justify-center gap-1 text-xs text-agrivive-muted">
                  <ImageOff className="size-4" aria-hidden="true" />
                  <span>Could not load image</span>
                </div>
              )}
            </div>
          ) : null}
          {text ? <p className="whitespace-pre-wrap break-words">{text}</p> : null}
        </div>
      </div>

      {isLastInGroup ? (
        <div className={`mt-1 flex items-center gap-1 px-1 text-[11px] text-agrivive-muted ${isMine ? "justify-end" : "ml-9 justify-start"}`}>
          <span>{formatMessageTime(item.createdAt)}</span>
          {isMine ? <CheckCheck className="size-3 text-agrivive-primary" aria-label="Sent" /> : null}
        </div>
      ) : null}
    </div>
  );
}
