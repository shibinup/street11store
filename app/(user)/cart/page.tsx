import type { Metadata } from "next";
import CartPageClient from "@/app/components/CartPageClient";

export const metadata: Metadata = {
  title: "Cart | Street 11 Store",
  description:
    "Review your selected football matchday kits, adjust quantities, and proceed to checkout.",
};

export default function CartPage() {
  return <CartPageClient />;
}
