"use client";

import Link from "next/link";
import { CartLineRow, MissingProductRow } from "@/components/cart-line-row";
import { MessagePage } from "@/components/message-page";
import { TotalsList } from "@/components/totals-list";
import { useCart } from "@/components/use-cart";
import { useCartQuote } from "@/components/use-cart-quote";

export function CartView() {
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

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">
        Cart
      </h1>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white px-4 sm:px-6">
          {lines.map((line) => {
            const { productId } = line;
            if (quote.missingProductIds.includes(productId)) {
              return (
                <MissingProductRow key={productId} productId={productId} />
              );
            }
            const product = quote.lines.find((l) => l.productId === productId);
            // Added in another tab a moment ago: the next quote will have it.
            if (!product) return null;
            return (
              <CartLineRow key={productId} line={line} product={product} />
            );
          })}
        </ul>

        <section
          aria-labelledby="summary-heading"
          aria-busy={isUpdating}
          className="rounded-xl border border-stone-200 bg-white p-5"
        >
          <h2 id="summary-heading" className="mb-4 font-semibold">
            Order summary
          </h2>
          {/* Faded while new totals are on the way. */}
          <div className={isUpdating ? "opacity-50" : ""}>
            <TotalsList totals={quote.totals} />
          </div>
        </section>
      </div>
    </>
  );
}
