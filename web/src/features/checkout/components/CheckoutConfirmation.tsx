"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, MessageSquare, Printer, Store } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { PageContainer } from "@/src/components/PageContainer";
import type { BuyerOrder } from "@/src/features/marketplace/types";
import { getBuyerOrder, listBuyerOrders } from "@/src/features/orders/api/orders";
import { OrderQr } from "@/src/features/orders/components/OrderQr";
import { ApiError, isAbortError } from "@/src/lib/api";
import { authClient } from "@/src/lib/auth-client";
import { formatPeso } from "@/src/lib/money";

export function CheckoutConfirmation({ checkoutId, orderId }: { checkoutId: string | null; orderId: string | null }) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const load = orderId
      ? getBuyerOrder(orderId, controller.signal).then((order) => [order])
      : listBuyerOrders(undefined, controller.signal).then((res) =>
        checkoutId ? res.orders.filter((o) => o.checkoutId === checkoutId) : res.orders.slice(0, 1),
      );
    load
      .then((result) => setOrders(result))
      .catch((reason) => {
        if (isAbortError(reason)) return;
        if (reason instanceof ApiError && reason.status === 401) {
          const target = orderId ? `/checkout?order=${encodeURIComponent(orderId)}` : `/checkout?checkout=${encodeURIComponent(checkoutId ?? "")}`;
          router.replace(`/login?next=${encodeURIComponent(target)}`);
          return;
        }
        setError(reason instanceof ApiError ? reason.message : "Could not load confirmed reservation details.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [checkoutId, orderId, router]);

  const totalCashDue = useMemo(
    () => orders.reduce((sum, order) => sum + Number(order.totalAmount), 0),
    [orders],
  );

  if (loading) {
    return (
      <main className="min-h-[calc(100dvh-72px)] bg-agrivive-paper py-8">
        <PageContainer className="space-y-6">
          <Skeleton className="h-36 rounded-2xl" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-[460px] rounded-2xl" />
            <Skeleton className="h-[460px] rounded-2xl" />
          </div>
        </PageContainer>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100dvh-72px)] bg-agrivive-paper py-6 text-foreground sm:py-8 lg:py-10">
      <PageContainer className="space-y-6">
        <Breadcrumbs items={[{ label: "Marketplace", href: "/marketplace" }, { label: "Checkout confirmation" }]} />

        <section className="relative overflow-hidden rounded-2xl border border-agrivive-sage/60 bg-white p-6 shadow-xs sm:p-7">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-agrivive-primary" aria-hidden="true" />
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-agrivive-mist px-3 py-1 text-xs font-semibold text-agrivive-forest">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Reservation confirmed
              </span>
              <h1 className="font-heading text-2xl font-bold tracking-tight text-agrivive-ink sm:text-3xl">
                {orders.length > 1 ? `Your ${orders.length} pickup QR passes are ready` : "Your pickup QR pass is ready"}
              </h1>
              <p className="max-w-2xl text-sm text-neutral-600">
                Present each QR code at the matching market stall to pay cash ({formatPeso(totalCashDue)} total) and pick up your produce on time.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button type="button" variant="outline" onClick={() => window.print()} className="min-h-11 rounded-xl border-agrivive-line bg-white">
                <Printer className="size-4" aria-hidden="true" />
                <span>Print passes</span>
              </Button>
              <Button render={<Link href="/orders" />} nativeButton={false} variant="outline" className="min-h-11 rounded-xl border-agrivive-line bg-white">
                <span>All orders</span>
              </Button>
              <Button render={<Link href="/marketplace" />} nativeButton={false} className="min-h-11 rounded-xl bg-agrivive-primary text-white hover:bg-agrivive-primary/90">
                <span>Continue shopping</span>
                <ArrowRight data-icon="inline-end" />
              </Button>
            </div>
          </div>
        </section>

        {error ? (
          <Alert variant="destructive" className="rounded-2xl bg-white">
            <AlertTitle>Could not load pickup passes</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : orders.length === 0 ? (
          <Alert className="rounded-2xl border-agrivive-line bg-white">
            <AlertTitle>Reservation created</AlertTitle>
            <AlertDescription>
              Open <Link href="/orders" className="font-semibold text-agrivive-primary underline">My Orders</Link> to view your active pickup QR passes.
            </AlertDescription>
          </Alert>
        ) : (
          <div className={`grid gap-6 ${orders.length > 1 ? "lg:grid-cols-2" : "mx-auto max-w-xl"}`}>
            {orders.map((order) => (
              <div key={order.id} className="flex flex-col gap-3">
                <OrderQr order={order} buyerName={session?.user?.name} />
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-agrivive-line bg-white px-4 py-3 text-xs shadow-xs">
                  <Link
                    href={`/sellers/${order.sellerId}`}
                    className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-agrivive-ink hover:text-agrivive-primary"
                  >
                    <Store className="size-4 text-agrivive-primary" aria-hidden="true" />
                    <span>Visit stall page</span>
                  </Link>
                  <Link
                    href={`/orders/${order.id}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-agrivive-mist px-3 font-semibold text-agrivive-forest hover:bg-agrivive-mist/80"
                  >
                    <MessageSquare className="size-3.5" aria-hidden="true" />
                    <span>Order details &amp; chat</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </PageContainer>
    </main>
  );
}
