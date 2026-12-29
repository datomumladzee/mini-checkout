import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { FREE_SHIPPING_FROM_CENTS } from "@/server/pricing";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return <CartView freeShippingFromCents={FREE_SHIPPING_FROM_CENTS} />;
}
