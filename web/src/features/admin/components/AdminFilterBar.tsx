"use client";

import { Search, X } from "lucide-react";

export interface FilterTabOption {
  label: string;
  value: string;
}

export function AdminFilterBar({
  searchId,
  searchLabel,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  quickTabs,
  activeTab,
  onTabChange,
  hasActiveFilters,
  onClearFilters,
  children,
}: {
  searchId: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  quickTabs?: FilterTabOption[];
  activeTab?: string;
  onTabChange?: (value: string) => void;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label="Filter controls"
      className="space-y-3 rounded-2xl border border-agrivive-border bg-white p-4 shadow-[0_2px_10px_rgba(20,35,26,0.03)]"
    >
      {quickTabs && quickTabs.length > 0 && onTabChange ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-agrivive-border/80 pb-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Quick filters">
            {quickTabs.map((tab) => {
              const selected = activeTab === tab.value;
              return (
                <button
                  key={tab.value || "__all"}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onTabChange(tab.value)}
                  className={`inline-flex min-h-11 cursor-pointer items-center rounded-xl px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary ${
                    selected
                      ? "bg-agrivive-mist text-agrivive-forest ring-1 ring-agrivive-primary/30"
                      : "text-neutral-700 hover:bg-agrivive-background"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && onClearFilters ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-xl px-3 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            >
              <X aria-hidden="true" className="size-3.5" />
              <span>Clear filters</span>
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <label htmlFor={searchId} className="block text-xs font-semibold text-neutral-700">
            {searchLabel}
          </label>
          <div className="relative mt-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-500" />
            <input
              id={searchId}
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-11 w-full rounded-xl border border-agrivive-border bg-white pl-10 pr-9 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-agrivive-primary focus:outline-none focus:ring-2 focus:ring-agrivive-primary/15"
            />
            {searchValue ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
