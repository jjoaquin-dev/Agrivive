"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TrustAccessNotice } from "@/src/features/trust/components/TrustAccessNotice";
import { getBuyerProfile } from "@/src/features/profile/api/profile";
import { formatPeso as money } from "@/src/lib/money";
import { useCart } from "../CartProvider";
import { CartItemComponent } from "./CartItemComponent";
import { CartSellerHeaderComponent } from "./CartSellerHeaderComponent";

export function CartDrawer() {
  const pathname = usePathname();
  const router = useRouter();
  const { items, itemCount, isReady, drawerOpen, setDrawerOpen, updateQuantity, removeItem } = useCart();
  const [trustWarning, setTrustWarning] = useState<string | null>(null);
  const [trustRestriction, setTrustRestriction] = useState<string | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    let cancelled = false;
    getBuyerProfile()
      .then((res) => {
        if (!cancelled) {
          setTrustWarning(res.trustWarning ?? null);
          setTrustRestriction(res.trustRestriction?.message ?? null);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [drawerOpen]);

  const total = useMemo(() => items.reduce((sum, item) => sum + Number(item.productPrice) * item.quantity, 0), [items]);

  const itemsBySeller = useMemo(() => {
    const groups = new Map<string, typeof items>();
    for (const item of items) {
      const key = item.seller.shopName || "Local Stall";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(item);
    }
    return Array.from(groups.entries());
  }, [items]);

  if (pathname === "/") return null;

  function handleProceedToCheckout() {
    if (!items.length || !isReady || Boolean(trustRestriction)) return;
    setDrawerOpen(false);
    router.push("/checkout");
  }

  return (
    <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent side="right" className="flex flex-col gap-0 bg-agrivive-background sm:max-w-lg p-0">
        <SheetHeader className="border-b border-border/80 bg-white p-5 pr-14 text-left">
          <SheetTitle className="font-heading text-xl font-bold text-foreground">
            Your cart <span className="font-body text-sm font-medium text-muted-foreground">({itemCount} items)</span>
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            Review produce from local stalls. Each store receives its own pickup pass.
          </SheetDescription>
        </SheetHeader>

        {!isReady ? (
          <div className="m-6 h-40 animate-pulse rounded-2xl bg-white" aria-label="Loading cart" />
        ) : items.length > 0 ? (
          <div data-lenis-prevent className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-5">
            {trustWarning ? (
              <Alert className="border-amber-500/30 bg-amber-500/10 text-amber-900">
                <AlertTriangle className="size-4 shrink-0 text-amber-600" />
                <AlertTitle className="font-semibold text-amber-900">
                  {trustWarning.toLowerCase().includes("cancel") ? "Cancellation warning" : "Missed pickup warning"}
                </AlertTitle>
                <AlertDescription className="text-xs leading-relaxed text-amber-800">
                  {trustWarning}
                </AlertDescription>
              </Alert>
            ) : null}
            {itemsBySeller.map(([shopName, sellerItems]) => (
              <div key={shopName} className="space-y-2.5">
                <CartSellerHeaderComponent shopName={shopName} />
                <div className="space-y-3">
                  {sellerItems.map((item, index) => (
                    <div key={item.id} className="cart-item-enter" style={{ animationDelay: `${index * 70}ms` }}>
                      <CartItemComponent
                        item={item}
                        onUpdateQuantity={(quantity) => updateQuantity(item.id, quantity)}
                        onRemove={() => removeItem(item.id)}
                        onNavigate={() => setDrawerOpen(false)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <Image src="/brand/empty-cart.webp" alt="" width={360} height={377} sizes="160px" className="h-auto w-40 max-w-full" />
            <h3 className="mt-4 font-heading text-lg font-bold">Your cart is empty</h3>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">Reserve fresh surplus produce from Davao public markets.</p>
            <Button render={<Link href="/marketplace" />} nativeButton={false} onClick={() => setDrawerOpen(false)} className="mt-5 min-h-12 rounded-xl px-6">
              Browse marketplace<ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        )}

        {items.length > 0 ? (
          <SheetFooter className="border-t border-border/80 bg-white p-5">
            {trustRestriction ? (
              <TrustAccessNotice message={trustRestriction} onNavigate={() => setDrawerOpen(false)} />
            ) : null}
            <div className="flex items-center justify-between pb-3">
              <span className="text-sm font-medium text-muted-foreground">Total to pay at pickup</span>
              <span className="font-heading text-2xl font-bold text-agrivive-primary">{money(total)}</span>
            </div>
            <Button
              type="button"
              onClick={handleProceedToCheckout}
              disabled={!isReady || Boolean(trustRestriction)}
              className="group min-h-12 h-12 w-full rounded-xl text-sm font-semibold active:translate-y-px"
            >
              Proceed to checkout<ArrowRight data-icon="inline-end" className="transition-transform duration-200 group-hover:translate-x-1" />
            </Button>
            <p className="pt-2 text-center text-xs text-muted-foreground">
              Agrivive does not check produce quality. Please look over your items when you pick up.
            </p>
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
