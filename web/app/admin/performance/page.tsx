"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, FileText, ShieldCheck, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminPerformance, type AdminPerformance } from "@/src/features/admin/api/performance";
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-neutral-900">
          Platform Metrics &amp; Automated Trust Signals
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Aggregate counts across buyers, sellers, listings, reservations, and automated trust scoring.
        </p>
      </div>

      {loading ? (
        <AdminLoadingState label="Loading platform metrics..." />
      ) : error || !data ? (
        <AdminErrorState message={error || "Could not load platform metrics."} onRetry={() => void load()} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-neutral-600">Marketplace Accounts</CardTitle>
                <Users aria-hidden="true" className="size-4 text-agrivive-primary" />
              </CardHeader>
              <CardContent>
                <div className="font-heading text-2xl font-bold text-neutral-900">
                  {data.users.sellers + data.users.buyers}
                </div>
                <p className="mt-1 text-xs text-neutral-600">
                  {data.users.sellers} sellers, {data.users.buyers} buyers
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-neutral-600">Produce Listings</CardTitle>
                <Activity aria-hidden="true" className="size-4 text-agrivive-primary" />
              </CardHeader>
              <CardContent>
                <div className="font-heading text-2xl font-bold text-neutral-900">{data.listings.total}</div>
                <p className="mt-1 text-xs text-neutral-600">
                  {data.listings.active} active and marketable
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-neutral-600">Total Reservations</CardTitle>
                <FileText aria-hidden="true" className="size-4 text-agrivive-primary" />
              </CardHeader>
              <CardContent>
                <div className="font-heading text-2xl font-bold text-neutral-900">
                  {Object.values(data.orders).reduce((acc, c) => acc + c, 0)}
                </div>
                <p className="mt-1 text-xs text-neutral-600">
                  {data.orders.completed ?? 0} completed, {data.orders.pending ?? 0} pending
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-neutral-600">Verified Trust Signals</CardTitle>
                <ShieldCheck aria-hidden="true" className="size-4 text-agrivive-primary" />
              </CardHeader>
              <CardContent>
                <div className="font-heading text-2xl font-bold text-neutral-900">
                  {data.trust.verifiedEvents}
                </div>
                <p className="mt-1 text-xs text-neutral-600">
                  {data.trust.reportFlags} reports, {data.trust.evidenceFiles} evidence files
                </p>
              </CardContent>
            </Card>
          </div>

          <TrustMonitoringCard monitoring={data.trustMonitoring} actions={data.trustActions} />
        </div>
      )}
    </div>
  );
}
