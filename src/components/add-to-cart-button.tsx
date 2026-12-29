"use client";

import { useEffect, useState } from "react";
import { cart, useCart } from "@/components/use-cart";
import { MAX_QUANTITY } from "@/lib/schemas";

const FEEDBACK_MS = 1500;

export function AddToCartButton({
  productId,
  productName,
  stock,
}: {
  productId: number;
  productName: string;
  stock: number;
}) {
  const lines = useCart();
  const inCart = lines?.find((l) => l.productId === productId)?.quantity ?? 0;
  const limit = Math.min(stock, MAX_QUANTITY);

  const [wasClicked, setWasClicked] = useState(false);
  // If the browser blocks storage, a click adds nothing. Then do not say so.
  const showAdded = wasClicked && inCart > 0;

  useEffect(() => {
    if (!wasClicked) return;
    const timer = setTimeout(() => setWasClicked(false), FEEDBACK_MS);
    return () => clearTimeout(timer);
    // inCart is here so that every new click starts the time again.
  }, [wasClicked, inCart]);

  return (
    <div className="flex items-center">
      <button
        type="button"
        className="button-primary flex-1"
        aria-label={`Add to cart: ${productName}`}
        disabled={lines === null || inCart >= limit}
        onClick={() => {
          cart.addOne(productId);
          setWasClicked(true);
        }}
      >
        {showAdded ? "✓ Added" : "Add to cart"}
      </button>
      {inCart > 0 && (
        <p className="ml-3 text-sm text-stone-600 tabular-nums">
          {inCart} in cart
        </p>
      )}
      {/* Only filled after a click. Otherwise a screen reader would read it for
          every saved product when the page opens. */}
      <p role="status" className="sr-only">
        {showAdded && `${productName} added. ${inCart} in cart.`}
      </p>
    </div>
  );
}
