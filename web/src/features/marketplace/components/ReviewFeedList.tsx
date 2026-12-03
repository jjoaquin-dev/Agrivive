import { CheckCircle2, Star } from "lucide-react";
import { RatingStars } from "@/src/components/RatingStars";
import { formatDate } from "@/src/lib/format";

export type ReviewFeedItem = {
  id: string;
  buyerName: string;
  rating: number;
  review: string | null;
  sellerResponse?: string | null;
  createdAt: string;
  photos?: string[];
};

function hasRichContent(item: ReviewFeedItem): boolean {
  return Boolean(item.review?.trim() || item.sellerResponse?.trim() || (item.photos && item.photos.length > 0));
}

export function ReviewFeedList({
  reviews,
  verifiedLabel,
  onClearFilters,
}: {
  reviews: ReviewFeedItem[];
  verifiedLabel: string;
  onClearFilters?: () => void;
}) {
  if (reviews.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-agrivive-line bg-[#FAF9F5] p-6 text-center">
        <p className="text-sm font-semibold text-agrivive-ink">No reviews match this filter.</p>
        {onClearFilters ? (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-agrivive-line bg-white px-4 text-xs font-semibold text-agrivive-primary hover:bg-agrivive-wash cursor-pointer"
          >
            Reset filters
          </button>
        ) : null}
      </div>
    );
  }

  const featured = reviews.filter(hasRichContent);
  const quickRatings = reviews.filter((r) => !hasRichContent(r));

  return (
    <div className="space-y-4">
      {featured.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {featured.map((review) => {
            const initial = review.buyerName.trim().slice(0, 1).toUpperCase() || "B";
            return (
              <article
                key={review.id}
                className="flex flex-col justify-between rounded-2xl border border-agrivive-line border-t-2 border-t-agrivive-ink bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <RatingStars rating={review.rating} />
                    <time className="text-xs text-neutral-600 tabular-nums" dateTime={review.createdAt}>
                      {formatDate(review.createdAt, { month: "short", day: "numeric", year: "numeric" })}
                    </time>
                  </div>

                  {review.review ? (
                    <p className="mt-3 text-[15px] leading-relaxed text-agrivive-ink">{review.review}</p>
                  ) : null}

                  {review.photos && review.photos.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {review.photos.map((url, idx) => (
                        <img
                          key={`${review.id}-${idx}`}
                          src={url}
                          alt={`Photo ${idx + 1} from ${review.buyerName}`}
                          loading="lazy"
                          className="size-20 rounded-xl border border-agrivive-line object-cover"
                        />
                      ))}
                    </div>
                  ) : null}

                  {review.sellerResponse ? (
                    <div className="mt-4 rounded-xl border border-agrivive-line bg-agrivive-wash px-3.5 py-2.5 text-xs">
                      <p className="font-semibold text-agrivive-forest">Reply from stall</p>
                      <p className="mt-1 leading-relaxed text-neutral-700">{review.sellerResponse}</p>
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-neutral-100 pt-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="flex size-7 shrink-0 items-center justify-center rounded-full border border-agrivive-line bg-agrivive-wash font-heading text-xs font-bold text-agrivive-ink"
                    >
                      {initial}
                    </span>
                    <span className="truncate text-xs font-semibold text-agrivive-ink">{review.buyerName}</span>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-agrivive-forest">
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    {verifiedLabel}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}

      {quickRatings.length > 0 ? (
        <div className="rounded-2xl border border-agrivive-line bg-[#FAF9F5] p-4">
          <p className="text-xs font-semibold text-neutral-700">
            Ratings without written comments ({quickRatings.length})
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {quickRatings.map((item) => (
              <div
                key={item.id}
                className="inline-flex items-center gap-2 rounded-xl border border-agrivive-line bg-white px-3 py-1.5 text-xs"
              >
                <span className="font-semibold text-agrivive-ink">{item.buyerName}</span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-amber-800 tabular-nums">
                  {item.rating}
                  <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                </span>
                <time className="text-neutral-600 tabular-nums" dateTime={item.createdAt}>
                  {formatDate(item.createdAt, { month: "short", day: "numeric" })}
                </time>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
