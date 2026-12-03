import { BuyerSiteHeader } from "@/src/components/BuyerSiteHeader";
import { SellersDirectory } from "@/src/features/marketplace/components/SellersDirectory";

export default function SellersPage() {
  return (
    <>
      <BuyerSiteHeader />
      <SellersDirectory />
    </>
  );
}

export const metadata = {
  title: "Local Stalls and Sellers | Agrivive",
  description: "Browse verified public market stalls and local produce sellers across Davao City.",
};
