import { Suspense } from "react";
import { BuyerSiteHeader } from "@/src/components/BuyerSiteHeader";
import { PageContainer } from "@/src/components/PageContainer";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckoutView } from "@/src/features/checkout/components/CheckoutView";

function CheckoutFallback() {
  return (
    <main className="min-h-[calc(100dvh-72px)] bg-agrivive-paper py-8">
      <PageContainer className="space-y-6">
        <Skeleton className="h-10 w-56 rounded-xl" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </PageContainer>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <>
      <BuyerSiteHeader />
      <Suspense fallback={<CheckoutFallback />}>
        <CheckoutView />
      </Suspense>
    </>
  );
}

export const metadata = {
  title: "Checkout and Pickup Passes | Agrivive",
  description: "Confirm your produce reservation and view stall pickup details and QR passes.",
};
