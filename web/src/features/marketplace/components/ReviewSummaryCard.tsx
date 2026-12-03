import { Filter, Star } from "lucide-react";
import { RatingStars } from "@/src/components/RatingStars";

type ReviewSummaryCardProps = {
  average: string | null;
  count: number;
  breakdown: Record<number, number>;
  singular: "rating" | "review";
  starFilter?: number | null;
  onSelectStar?: (star: number | null) => void;
  notesOnly?: boolean;
  onToggleNotesOnly?: () => void;
  notesCount?: number;
};

export function ReviewSummaryCard({
  average,
  count,
  breakdown,
  singular,
  starFilter = null,
  onSelectStar,
  notesOnly = false,
  onToggleNotesOnly,
  notesCount,
}: ReviewSummaryCardProps) {
  const averageNumber = Number(average ?? 0);
  const interactive = Boolean(onSelectStar);
  const hasFilter = starFilter !== null || notesOnly;

  return (
    <section
      aria-label="Rating summary and filters"
      className="rounded-2xl border border-agrivive-line border-t-2 border-t-agrivive-ink bg-white p-5 sm:p-6"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)_auto] lg:items-center">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-4xl font-bold leading-none tracking-tight text-agrivive-ink tabular-nums sm:text-5xl">
              {averageNumber.toFixed(1)}
            </span>
            <span className="text-sm font-medium text-neutral-600">/ 5</span>
          </div>
          <div className="mt-2.5">
            <RatingStars rating={averageNumber} />
          </div>
          <p className="mt-1.5 text-xs font-medium text-neutral-600">
            {count} verified {count === 1 ? singular : `${singular}s`}
          </p>
        </div>

        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 lg:border-x lg:border-agrivive-line lg:px-6">
          {[5, 4, 3, 2, 1].map((star) => {
            const starCount = breakdown[star] ?? 0;
            const percent = count > 0 ? (starCount / count) * 100 : 0;
            const selected = starFilter === star;
            const bar = (
              <>
                <span className="w-3 text-right font-semibold text-agrivive-ink tabular-nums">{star}</span>
                <Star aria-hidden="true" className="size-3 shrink-0 fill-amber-400 text-amber-400" />
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${percent}%` }} />
                </div>
                <span className="w-6 text-right text-neutral-600 tabular-nums">{starCount}</span>
              </>
            );
            return interactive ? (
              <button
                key={star}
                type="button"
                onClick={() => onSelectStar?.(selected ? null : star)}
                aria-pressed={selected}
                className={`flex min-h-8 items-center gap-2 rounded-lg px-2 text-xs transition-colors cursor-pointer ${
                  selected ? "bg-agrivive-mist ring-1 ring-agrivive-primary" : "hover:bg-agrivive-wash"
                }`}
              >
                {bar}
              </button>
            ) : (
              <div key={star} className="flex items-center gap-2 px-2 py-1 text-xs">
                {bar}
              </div>
            );
          })}
        </div>

        {interactive ? (
          <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
            {onToggleNotesOnly && typeof notesCount === "number" && notesCount > 0 ? (
              <button
                type="button"
                onClick={onToggleNotesOnly}
                aria-pressed={notesOnly}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  notesOnly
                    ? "border-agrivive-primary bg-agrivive-primary text-white"
                    : "border-agrivive-line bg-agrivive-wash text-agrivive-ink hover:bg-agrivive-mist"
                }`}
              >
                <Filter className="size-3.5" aria-hidden="true" />
                With comments ({notesCount})
              </button>
            ) : null}
            {hasFilter ? (
              <button
                type="button"
                onClick={() => {
                  onSelectStar?.(null);
                  if (notesOnly) onToggleNotesOnly?.();
                }}
                className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-line bg-white px-3.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 cursor-pointer"
              >
                Show all ({count})
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
