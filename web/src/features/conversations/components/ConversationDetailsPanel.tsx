"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, ReceiptText, Store, X } from "lucide-react";
import { getMarketplaceSeller } from "../../marketplace/api/marketplace";
import type { MarketplaceSellerProfile } from "../../marketplace/types";
import type { ConversationLaunchContext } from "../types";
import type { Conversation } from "../api";
import { ConversationStateButtons } from "./ConversationStateActions";
import { formatPeso } from "@/src/lib/money";

function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

function todayHoursLabel(hours?: MarketplaceSellerProfile["openingHours"]) {
  if (!hours?.length) return null;
  const weekday = new Date().getDay();
  const entry = hours.find((h) => h.weekday === weekday);
  if (!entry) return null;
  if (entry.isClosed) return "Closed today";
  return `${formatMinutes(entry.opensMinute)} - ${formatMinutes(entry.closesMinute)}`;
}

export function ConversationDetailsPanel({
  context,
  conversation,
  onStateChanged,
  onClose,
  className = "",
}: {
  context: ConversationLaunchContext;
  conversation?: Conversation | null;
  onStateChanged?: () => void;
  onClose?: () => void;
  className?: string;
}) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [sellerProfile, setSellerProfile] = useState<MarketplaceSellerProfile | null>(null);
  const shopName = sellerProfile?.shopName || context.sellerShopName || context.sellerName || "Market Stall";
  const initials = shopName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    setAvatarFailed(false);
    setSellerProfile(null);
    const controller = new AbortController();
    void getMarketplaceSeller(context.sellerId, controller.signal)
      .then((profile) => {
        if (!controller.signal.aborted) setSellerProfile(profile);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [context.sellerId]);

  const hoursText = todayHoursLabel(sellerProfile?.openingHours);
  const avatarSrc = sellerProfile?.image || context.sellerImage;

  return (
    <aside
      data-lenis-prevent
      className={`flex h-full w-full flex-col overflow-y-auto bg-white p-5 ${className}`}
      aria-label="Conversation details"
    >
      {onClose ? (
        <div className="mb-3 flex items-center justify-between border-b border-agrivive-border pb-3">
          <span className="font-heading text-sm font-bold text-agrivive-text">Stall &amp; Chat Details</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex size-10 items-center justify-center rounded-full text-agrivive-muted hover:bg-agrivive-background hover:text-agrivive-text"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-col items-center border-b border-agrivive-border pb-5 text-center">
        <div className="relative size-18 overflow-hidden rounded-full border border-agrivive-border bg-agrivive-mist">
          {avatarSrc && !avatarFailed ? (
            <Image
              src={avatarSrc}
              alt={shopName}
              fill
              className="object-cover"
              unoptimized
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <div className="flex size-full items-center justify-center font-heading text-lg font-bold text-agrivive-primary">
              {initials}
            </div>
          )}
        </div>

        <h3 className="mt-3 font-heading text-base font-bold text-agrivive-text">{shopName}</h3>
        <Link
          href={`/sellers/${context.sellerId}`}
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-agrivive-border bg-white px-4 text-xs font-semibold text-agrivive-text transition-colors hover:border-agrivive-primary hover:bg-agrivive-mist"
        >
          <Store className="size-4 text-agrivive-primary" aria-hidden="true" />
          <span>View Stall Profile</span>
        </Link>
      </div>

      {sellerProfile ? (
        <div className="space-y-3 border-b border-agrivive-border py-4 text-xs">
          <p className="font-heading text-xs font-bold uppercase tracking-wider text-agrivive-muted">
            Stall Info
          </p>
          {sellerProfile.detailAddress ? (
            <div className="flex items-start gap-2.5 text-agrivive-text">
              <MapPin className="mt-0.5 size-4 shrink-0 text-agrivive-primary" aria-hidden="true" />
              <span>{sellerProfile.detailAddress}</span>
            </div>
          ) : null}
          {hoursText ? (
            <div className="flex items-start gap-2.5 text-agrivive-text">
              <Clock className="mt-0.5 size-4 shrink-0 text-agrivive-primary" aria-hidden="true" />
              <span>Today: {hoursText}</span>
            </div>
          ) : null}
          {sellerProfile.pickupInstructions ? (
            <div className="rounded-xl border border-agrivive-border bg-[#FAF9F6] p-3 text-xs leading-relaxed text-agrivive-muted">
              <span className="block font-semibold text-agrivive-text">Pickup note</span>
              {sellerProfile.pickupInstructions}
            </div>
          ) : null}
        </div>
      ) : null}

      {(context.productId || conversation?.orderId) ? (
        <div className="border-b border-agrivive-border py-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-agrivive-muted">
              {conversation?.orderId ? "Order" : "Inquired Produce"}
            </span>
            <Link
              href={conversation?.orderId ? `/orders/${conversation.orderId}` : `/marketplace/${context.productId}`}
              className="text-xs font-semibold text-agrivive-primary hover:underline"
            >
              Open
            </Link>
          </div>
          <Link
            href={conversation?.orderId ? `/orders/${conversation.orderId}` : `/marketplace/${context.productId}`}
            className="flex items-center gap-3 rounded-xl border border-agrivive-border bg-[#FAF9F6] p-2.5 transition-colors hover:bg-agrivive-mist/50"
          >
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-agrivive-border bg-white">
              {context.productImageUrl ? (
                <img src={context.productImageUrl} alt="" className="size-full object-cover" />
              ) : conversation?.orderId ? (
                <ReceiptText className="size-5 text-agrivive-primary" aria-hidden="true" />
              ) : (
                <Store className="size-5 text-agrivive-primary" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-agrivive-text">
                {context.productName || (conversation?.orderId ? `Order #${conversation.orderId.slice(0, 8).toUpperCase()}` : "Fresh Produce")}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-agrivive-muted">
                {context.productPrice != null ? (
                  <span className="font-semibold text-agrivive-text">
                    {formatPeso(context.productPrice)}
                    {context.scalingType ? `/${context.scalingType}` : ""}
                  </span>
                ) : null}
                {context.productQty != null ? (
                  <span>· {Number(context.productQty) > 0 ? `${Number(context.productQty)} ${context.scalingType || "unit"}` : "Sold out"}</span>
                ) : null}
              </div>
            </div>
          </Link>
        </div>
      ) : null}

      {conversation && onStateChanged ? (
        <div className="pt-4">
          <ConversationStateButtons conversation={conversation} onChanged={onStateChanged} />
        </div>
      ) : null}
    </aside>
  );
}
