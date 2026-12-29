"use client";

import Link from "next/link";
import { CartIcon } from "@/components/icons";
import { useCart } from "@/components/use-cart";

export function CartLink() {
  const lines = useCart();
  const count = lines?.reduce((sum, line) => sum + line.quantity, 0) ?? 0;

  return (
    <Link
      href="/cart"
      className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-stone-800 hover:bg-stone-100"
    >
      <CartIcon />
      Cart
      {count > 0 && (
        <span className="bg-brand min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs text-white tabular-nums">
          {count}
          <span className="sr-only"> items</span>
        </span>
      )}
    </Link>
  );
}
