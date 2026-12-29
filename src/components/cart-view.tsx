"use client";

import Link from "next/link";
import { CartLines } from "@/components/cart-lines";
import { CartQuoteLoader } from "@/components/cart-quote-loader";
import { TotalsList } from "@/components/totals-list";

export function CartView() {
  return (
    <CartQuoteLoader>
      {({ lines, quote, isUpdating }) => (
        <>
          <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">
            Cart
          </h1>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_20rem]">
            <div className="rounded-xl border border-stone-200 bg-white px-4 sm:px-6">
              <CartLines lines={lines} quote={quote} />
            </div>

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
              <div className="mt-5">
                {quote.canCheckout ? (
                  <Link href="/checkout" className="button-primary w-full">
                    Go to checkout
                  </Link>
                ) : (
                  <p className="text-sm font-medium text-red-700">
                    Some products need a change before you can check out.
                  </p>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </CartQuoteLoader>
  );
}
