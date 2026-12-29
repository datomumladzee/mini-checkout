"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CartLines } from "@/components/cart-lines";
import { CartQuoteLoader } from "@/components/cart-quote-loader";
import { CheckoutForm } from "@/components/checkout-form";
import { TotalsList } from "@/components/totals-list";
import { cart } from "@/components/use-cart";
import type { OrderDetails } from "@/lib/types";

const CARD = "rounded-xl border border-stone-200 bg-white p-5 sm:p-6";

export function CheckoutView() {
  const router = useRouter();
  const [isPlaced, setIsPlaced] = useState(false);

  function openOrder(order: OrderDetails) {
    setIsPlaced(true);
    cart.clear();
    // replace: "back" should not return to a checkout that is finished.
    router.replace(`/orders/${order.id}`);
  }

  // Without this, the now empty cart would show "Your cart is empty" for a
  // moment before the order page opens.
  if (isPlaced) {
    return (
      <p role="status" className="py-16 text-center text-stone-600">
        Order placed. Opening your confirmation…
      </p>
    );
  }

  return (
    <CartQuoteLoader>
      {({ lines, quote, isUpdating, refreshQuote }) => (
        <>
          <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">
            Checkout
          </h1>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <section aria-labelledby="details-heading" className={CARD}>
              <h2 id="details-heading" className="mb-4 font-semibold">
                Your details
              </h2>
              <CheckoutForm
                lines={lines}
                canOrder={quote.canCheckout && !isUpdating}
                onPlaced={openOrder}
                // Shows the new stock next to the product that caused it.
                onItemProblem={refreshQuote}
              />
              {!quote.canCheckout && (
                <p className="mt-3 text-sm font-medium text-red-700">
                  Some products need a change before you can order.
                </p>
              )}
            </section>

            <section
              id="items"
              aria-labelledby="items-heading"
              aria-busy={isUpdating}
              className={CARD}
            >
              <h2 id="items-heading" className="font-semibold">
                Your items
              </h2>
              <CartLines lines={lines} quote={quote} />
              <div
                className={`border-t border-stone-200 pt-5 ${isUpdating ? "opacity-50" : ""}`}
              >
                <TotalsList totals={quote.totals} />
              </div>
            </section>
          </div>
        </>
      )}
    </CartQuoteLoader>
  );
}
