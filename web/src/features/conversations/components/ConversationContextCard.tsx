import Link from "next/link";
import { ChevronRight, ReceiptText, Store } from "lucide-react";
import type { ConversationLaunchContext } from "../types";
import { formatPeso } from "@/src/lib/money";
import { formatNumber } from "@/src/lib/format";

function formatMoney(value: string | number | null | undefined) {
  if (value == null || value === "") return null;
  const num = Number(value);
  if (Number.isNaN(num)) return null;
  return formatPeso(num);
}

/** Pinned compact strip showing the produce listing or order this chat refers to. */
export function ConversationContextCard({
  context,
  orderId,
}: {
  context: ConversationLaunchContext;
  orderId?: string | null;
}) {
  const isOrder = context.contextType === "order" && Boolean(orderId);
  const isProduct = context.contextType === "product" || Boolean(context.productId);
  const title = isOrder
    ? `${context.productName || "Reservation"} · Order #${orderId!.slice(0, 8).toUpperCase()}`
    : isProduct
      ? context.productName || "Fresh Produce"
      : context.sellerShopName || context.sellerName || "Stall inquiry";

  const formattedPrice = formatMoney(context.productPrice);
  const qtyNumber = context.productQty != null ? Number(context.productQty) : null;
  const isAvailable = qtyNumber != null && qtyNumber > 0;
  const stockLabel = qtyNumber != null
    ? isAvailable
      ? `${formatNumber(qtyNumber)} ${context.scalingType || "unit"} left`
      : "Sold out"
    : null;

  const href = isOrder
    ? `/orders/${orderId}`
    : context.productId
      ? `/marketplace/${context.productId}`
      : null;

  const content = (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-agrivive-border bg-white">
          {context.productImageUrl ? (
            <img src={context.productImageUrl} alt={title} className="size-full object-cover" />
          ) : isOrder ? (
            <ReceiptText className="size-4 text-agrivive-primary" aria-hidden="true" />
          ) : (
            <Store className="size-4 text-agrivive-primary" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-agrivive-text">{title}</span>
            {stockLabel ? (
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  isAvailable
                    ? "bg-[#FEF3C7] text-[#92400E]"
                    : "bg-[#FEF2F2] text-[#991B1B]"
                }`}
              >
                {stockLabel}
              </span>
            ) : null}
          </div>
          {formattedPrice ? (
            <p className="truncate text-xs text-agrivive-muted">
              {formattedPrice}
              {context.scalingType ? ` / ${context.scalingType}` : ""}
            </p>
          ) : (
            <p className="truncate text-xs text-agrivive-muted">
              {isOrder ? "Reservation discussion" : "Direct chat with seller"}
            </p>
          )}
        </div>
      </div>

      {href ? (
        <span className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-agrivive-border bg-white px-3 text-xs font-semibold text-agrivive-text transition-colors group-hover:border-agrivive-primary group-hover:text-agrivive-primary">
          <span>{isOrder ? "View order" : "View listing"}</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group block border-b border-agrivive-border bg-[#FAF9F6] px-4 py-2.5 transition-colors hover:bg-[#F4F7EE] sm:px-5"
        aria-label={isOrder ? `View order ${orderId}` : `View listing for ${title}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className="border-b border-agrivive-border bg-[#FAF9F6] px-4 py-2.5 sm:px-5">
      {content}
    </div>
  );
}
