"use client";

import Image from "next/image";
import { QuantityInput } from "@/components/quantity-input";
import { cart } from "@/components/use-cart";
import type { CartLine } from "@/lib/schemas";
import { formatCents } from "@/lib/money";
import type { QuoteLine } from "@/lib/types";

const REMOVE_BUTTON =
  "min-h-11 px-1 text-sm font-medium text-stone-600 underline underline-offset-2 hover:text-stone-900";

export function MissingProductRow({ productId }: { productId: number }) {
  return (
    <li className="flex items-center justify-between gap-4 py-5">
      <p className="text-sm font-medium text-red-700">
        This product is no longer sold. Remove it to continue.
      </p>
      <button
        type="button"
        className={REMOVE_BUTTON}
        onClick={() => cart.remove(productId)}
      >
        Remove<span className="sr-only"> the product that is not sold</span>
      </button>
    </li>
  );
}

export function CartLineRow({
  line,
  product,
}: {
  line: CartLine;
  product: QuoteLine;
}) {
  const { productId, quantity } = line;
  const { name, stock } = product;

  return (
    <li className="flex gap-4 py-5">
      <Image
        src={product.imageUrl}
        alt=""
        width={400}
        height={300}
        className="h-15 w-20 shrink-0 sm:h-18 sm:w-24 rounded-lg object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <div>
            <h2 className="font-semibold">{name}</h2>
            <p className="text-sm text-stone-600 tabular-nums">
              {formatCents(product.priceCents)} each
            </p>
          </div>
          <p className="font-semibold tabular-nums">
            {formatCents(product.lineTotalCents)}
          </p>
        </div>

        {stock === 0 && (
          <p className="text-sm font-medium text-red-700">
            Out of stock. Remove it to continue.
          </p>
        )}
        {stock > 0 && quantity > stock && (
          <p className="text-sm font-medium text-red-700">
            Only {stock} left.{" "}
            <button
              type="button"
              className="min-h-11 underline underline-offset-2"
              onClick={() => cart.setQuantity(productId, stock)}
            >
              Change quantity to {stock}
            </button>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {stock > 0 && (
            <QuantityInput
              productName={name}
              value={quantity}
              stock={stock}
              onChange={(value) => cart.setQuantity(productId, value)}
            />
          )}
          <button
            type="button"
            className={REMOVE_BUTTON}
            onClick={() => cart.remove(productId)}
          >
            Remove<span className="sr-only"> {name}</span>
          </button>
        </div>
      </div>
    </li>
  );
}
