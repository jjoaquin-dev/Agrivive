import type { MarketplaceSortBy } from "../types";

const STALL_CATEGORIES = [
  "",
  "Leafy Greens",
  "Fruit Vegetables",
  "Root Vegetables",
  "Pod Vegetables",
  "Tuber Vegetables",
  "Bulb Vegetables",
  "Stem Vegetables",
  "Flower Vegetables",
  "Seed Vegetables",
];

const STALL_SORTS: { value: MarketplaceSortBy; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "lowest_price", label: "Lowest price" },
  { value: "recommended", label: "Recommended" },
];

export function SellerProductsToolbar({
  count,
  categoryFilter,
  sortBy,
  onCategoryChange,
  onSortChange,
}: {
  count: number;
  categoryFilter: string;
  sortBy: MarketplaceSortBy;
  onCategoryChange: (category: string) => void;
  onSortChange: (sortBy: MarketplaceSortBy) => void;
}) {
  return (
    <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 id="seller-products-heading" className="font-heading text-2xl font-bold">Available products</h2>
        <p className="mt-1 text-sm text-muted-foreground">{count} products shown</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="stall-category-filter" className="sr-only">Filter by vegetable category</label>
        <select
          id="stall-category-filter"
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="min-h-11 rounded-xl border border-agrivive-line bg-white px-3 text-xs font-semibold text-agrivive-ink cursor-pointer"
        >
          {STALL_CATEGORIES.map((cat) => (
            <option key={cat || "all"} value={cat}>{cat || "All categories"}</option>
          ))}
        </select>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sort seller products">
          {STALL_SORTS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={sortBy === opt.value}
              onClick={() => onSortChange(opt.value)}
              className={`min-h-11 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                sortBy === opt.value
                  ? "border-agrivive-primary bg-agrivive-primary text-white"
                  : "border-agrivive-line bg-white text-agrivive-ink hover:bg-agrivive-wash"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
