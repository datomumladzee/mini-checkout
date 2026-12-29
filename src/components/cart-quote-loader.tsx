"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { MessagePage } from "@/components/message-page";
import { useCart } from "@/components/use-cart";
import { useCartQuote } from "@/components/use-cart-quote";
import type { CartLine } from "@/lib/schemas";
import type { CartQuote } from "@/lib/types";

type Loaded = {
  lines: CartLine[];
  quote: CartQuote;
  isUpdating: boolean;
  refreshQuote: () => void;
};

/**
 * The cart and the checkout page both need the cart with current prices. This
 * handles the empty, error and loading states once for both of them.
 */
export function CartQuoteLoader({
  children,
}: {
  children: (loaded: Loaded) => ReactNode;
}) {
  const lines = useCart();
  const { quote, error, isUpdating, retry } = useCartQuote(lines);

  if (lines?.length === 0) {
    return (
      <MessagePage
        title="Your cart is empty"
        action={
          <Link href="/" className="button-primary">
            Browse products
          </Link>
        }
      >
        <p>Products you add will show up here.</p>
      </MessagePage>
    );
  }

  if (error && !isUpdating) {
    return (
      <MessagePage
        title="We could not load your cart"
        action={
          <button type="button" className="button-primary" onClick={retry}>
            Try again
          </button>
        }
      >
        <p role="alert">{error}</p>
        <p>Your products are still saved.</p>
      </MessagePage>
    );
  }

  if (!lines || !quote) {
    return (
      <div role="status">
        <span className="sr-only">Loading your cart…</span>
        <div className="mb-6 h-9 w-32 animate-pulse rounded bg-stone-200" />
        <div className="h-64 animate-pulse rounded-xl bg-stone-200" />
      </div>
    );
  }

  return children({ lines, quote, isUpdating, refreshQuote: retry });
}
