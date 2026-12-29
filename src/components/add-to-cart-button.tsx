"use client";

import { cart, useCart } from "@/components/use-cart";
import { MAX_QUANTITY } from "@/lib/schemas";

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

  return (
    <div className="flex items-center">
      <button
        type="button"
        className="button-primary flex-1"
        aria-label={`Add to cart: ${productName}`}
        disabled={lines === null || inCart >= limit}
        onClick={() => cart.addOne(productId)}
      >
        Add to cart
      </button>
      <p role="status" className="text-sm text-stone-600 tabular-nums">
        {inCart > 0 && <span className="ml-3">{inCart} in cart</span>}
      </p>
    </div>
  );
}
