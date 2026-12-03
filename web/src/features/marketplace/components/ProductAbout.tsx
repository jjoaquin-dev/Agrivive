import type { MarketplaceProduct } from "../types";

/** Seller notes under the photo. Keeps structured field holders visible when left empty. */
export function ProductAbout({
  product,
}: {
  product: Pick<MarketplaceProduct, "description" | "storageTip" | "bestFor">;
}) {
  const description = product.description?.trim();
  const rows = [
    { label: "Storage", value: product.storageTip?.trim() },
    { label: "Best for", value: product.bestFor?.trim() },
  ];

  return (
    <section
      aria-labelledby="about-this-item"
      className="rounded-2xl border border-agrivive-border bg-white p-5 shadow-sm sm:p-6"
    >
      <h2
        id="about-this-item"
        className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
      >
        About this item
      </h2>

      <div
        className={`mt-3 rounded-xl border p-3.5 text-sm leading-relaxed ${
          description
            ? "border-agrivive-line bg-agrivive-wash/60 text-agrivive-ink"
            : "border-dashed border-agrivive-line bg-[#FAF9F5] text-neutral-600"
        }`}
      >
        {description || "No seller description added yet."}
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className={`rounded-xl border px-3.5 py-2.5 text-sm ${
              row.value
                ? "border-agrivive-line bg-white"
                : "border-dashed border-agrivive-line bg-[#FAF9F5]"
            }`}
          >
            <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
              {row.label}
            </dt>
            <dd className={`mt-1 ${row.value ? "text-agrivive-ink" : "text-neutral-600"}`}>
              {row.value || "Not specified by seller"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
