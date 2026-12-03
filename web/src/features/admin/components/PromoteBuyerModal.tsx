"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AdminDialog } from "./AdminDialog";
import { promoteBuyer, searchBuyersToPromote } from "../api/superAdmin";
import type { PromotableBuyer } from "../types";

export function PromoteBuyerModal({
  open,
  onClose,
  onPromoted,
}: {
  open: boolean;
  onClose: () => void;
  onPromoted: () => void;
}) {
  const [search, setSearch] = useState("");
  const [buyers, setBuyers] = useState<PromotableBuyer[]>([]);
  const [loading, setLoading] = useState(false);
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    searchBuyersToPromote(search, controller.signal)
      .then((res) => setBuyers(res.buyers))
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError((err as Error)?.message || "Could not search eligible Buyers.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [open, search]);

  async function handlePromote(buyerId: string) {
    setPromotingId(buyerId);
    setError(null);
    try {
      await promoteBuyer({ userId: buyerId });
      onPromoted();
      onClose();
    } catch (err) {
      setError((err as Error)?.message || "Could not promote Buyer to Admin.");
    } finally {
      setPromotingId(null);
    }
  }

  return (
    <AdminDialog
      open={open}
      onClose={onClose}
      busy={Boolean(promotingId)}
      title="Promote Active Buyer to Admin"
      description="Only standalone active Buyers without a Seller profile or trust restriction can be promoted. Promotion removes Buyer access and starts with zero permissions."
    >
      <div className="space-y-4">
        {error ? (
          <p role="alert" className="rounded-xl border border-[#F5B5B5] bg-[#FDE8E8]/60 px-3.5 py-2.5 text-xs font-semibold text-[#991B1B]">
            {error}
          </p>
        ) : null}

        <div>
          <label htmlFor="promote-buyer-search" className="block text-xs font-semibold text-neutral-800">
            Search active Buyers by name or email
          </label>
          <input
            id="promote-buyer-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email"
            className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3.5 text-sm text-neutral-900"
          />
        </div>

        <div className="max-h-72 space-y-2 overflow-y-auto">
          {loading ? (
            <p className="py-6 text-center text-sm text-neutral-600">Searching eligible Buyers...</p>
          ) : buyers.length === 0 ? (
            <p className="py-6 text-center text-sm text-neutral-600">
              No eligible standalone active Buyers matched your search.
            </p>
          ) : (
            buyers.map((buyer) => (
              <div
                key={buyer.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-agrivive-border bg-agrivive-background p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-neutral-900">{buyer.name}</p>
                  <p className="truncate text-xs text-neutral-600">{buyer.email}</p>
                </div>
                <Button
                  type="button"
                  disabled={Boolean(promotingId)}
                  onClick={() => void handlePromote(buyer.id)}
                  className="min-h-11 rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
                >
                  {promotingId === buyer.id ? "Promoting..." : "Promote to Admin"}
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminDialog>
  );
}
