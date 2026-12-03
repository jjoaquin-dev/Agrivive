"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, FileText, ShieldCheck, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminPerformance, type AdminPerformance } from "@/src/features/admin/api/performance";
import { AdminPageHeader } from "@/src/features/admin/components/AdminPageHeader";
import { TrustMonitoringCard } from "@/src/features/admin/components/TrustMonitoringCard";
import { AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

export default function AdminPerformancePage() {
  const [data, setData] = useState<AdminPerformance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal, quiet = false) => {
    if (!quiet) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await getAdminPerformance(signal);
      setData(res);
    } catch (err) {
      if (signal?.aborted) return;
      if (!quiet) setError((err as Error)?.message || "Failed to load platform metrics.");
    } finally {
      if (!signal?.aborted && !quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: true,
    needsUser: true,
    match: (event) =>
      event.type === "order.changed" ||
      event.type === "product.changed" ||
      event.type === "user.changed" ||
      event.type === "report.changed" ||
      event.type === "accreditation.changed",
  });

  const kpis = data
    ? [
        {
          label: "Marketplace Accounts",
          value: data.users.sellers + data.users.buyers,
          sub: `${data.users.sellers} sellers · ${data.users.buyers} buyers`,
          icon: Users,
        },
        {
          label: "Produce Listings",
          value: data.listings.total,
          sub: `${data.listings.active} active and marketable`,
          icon: Activity,
        },
        {
          label: "Total Reservations",
          value: Object.values(data.orders).reduce((acc, c) => acc + c, 0),
          sub: `${data.orders.completed ?? 0} completed · ${data.orders.pending ?? 0} pending`,
          icon: FileText,
        },
        {
          label: "Verified Trust Signals",
          value: data.trust.verifiedEvents,
          sub: `${data.trust.reportFlags} reports · ${data.trust.evidenceFiles} evidence files`,
          icon: ShieldCheck,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Platform Metrics & Automated Trust Signals"
        description="Aggregate counts across buyers, sellers, listings, reservations, and automated trust scoring."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B6DCA2] bg-[#EAF7E2] px-2.5 py-0.5 text-xs font-semibold text-[#2F6819]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[#2F6819]" />
            Live sync
          </span>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading platform metrics..." />
      ) : error || !data ? (
        <AdminErrorState message={error || "Could not load platform metrics."} onRetry={() => void load()} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.label} className="rounded-2xl border-agrivive-border shadow-[0_2px_10px_rgba(20,35,26,0.03)]">
                  <CardHeader className="flex-row items-center justify-between pb-2">
                    <CardTitle className="text-xs font-semibold text-neutral-600">{item.label}</CardTitle>
                    <span className="flex size-8 items-center justify-center rounded-lg bg-agrivive-mist text-agrivive-primary">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-3xl font-bold tabular-nums text-neutral-900">
                      {item.value}
                    </div>
                    <p className="mt-1 text-xs text-neutral-600">{item.sub}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <TrustMonitoringCard monitoring={data.trustMonitoring} actions={data.trustActions} />
        </div>
      )}
    </div>
  );
}
