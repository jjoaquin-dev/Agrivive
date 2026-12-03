"use client";

export interface AdminColumn<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
}

export function AdminResponsiveList<T>({
  rows,
  getKey,
  columns,
  renderMobileCard,
}: {
  rows: T[];
  getKey: (row: T) => string;
  columns: AdminColumn<T>[];
  renderMobileCard: (row: T) => React.ReactNode;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-agrivive-border bg-white shadow-[0_2px_10px_rgba(20,35,26,0.03)] md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-agrivive-border bg-agrivive-wash text-xs font-semibold text-neutral-700">
              {columns.map((col) => (
                <th key={col.key} className={`px-4 py-3 ${col.align === "right" ? "text-right" : ""}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-agrivive-border">
            {rows.map((row) => (
              <tr key={getKey(row)} className="transition-colors hover:bg-agrivive-background/60">
                {columns.map((col) => (
                  <td key={col.key} className={`px-4 py-3.5 ${col.align === "right" ? "text-right" : ""}`}>
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {rows.map((row) => (
          <article
            key={getKey(row)}
            className="rounded-2xl border border-agrivive-border bg-white p-4 shadow-[0_2px_10px_rgba(20,35,26,0.03)]"
          >
            {renderMobileCard(row)}
          </article>
        ))}
      </div>
    </>
  );
}
