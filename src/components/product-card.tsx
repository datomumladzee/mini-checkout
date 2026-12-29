import Image from "next/image";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { BlockedIcon, WarningIcon } from "@/components/icons";
import { formatCents } from "@/lib/money";
import type { Product } from "@/lib/types";

const LOW_STOCK_LIMIT = 5;

// Placed on the picture, where it is seen first. The icon and the text say the
// same as the color, for people who cannot tell the colors apart.
const BADGE =
  "absolute top-3 left-3 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-semibold";

function StockLabel({ stock }: { stock: number }) {
  if (stock === 0) {
    return (
      <p className={`${BADGE} border-red-300 bg-red-50 text-red-800`}>
        <BlockedIcon />
        Out of stock
      </p>
    );
  }
  if (stock <= LOW_STOCK_LIMIT) {
    return (
      <p className={`${BADGE} border-amber-300 bg-amber-50 text-amber-900`}>
        <WarningIcon />
        Only {stock} left
      </p>
    );
  }
  return <p className="text-sm text-stone-600">In stock</p>;
}

export function ProductCard({ product }: { product: Product }) {
  const soldOut = product.stock === 0;

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition-shadow hover:border-stone-300 hover:shadow-md">
      <Image
        src={product.imageUrl}
        // The product name follows right below, so the picture is decoration.
        alt=""
        width={400}
        height={300}
        // The pictures are about 1 KB each, so waiting for scroll saves nothing.
        loading="eager"
        className={`w-full ${soldOut ? "opacity-50 grayscale" : ""}`}
      />
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-semibold text-stone-900">{product.name}</h2>
          <p className="font-semibold text-stone-900 tabular-nums">
            {formatCents(product.priceCents)}
          </p>
        </div>
        <p className="mb-3 text-sm text-stone-600">{product.description}</p>
        <div className="mt-auto flex flex-col gap-3">
          <StockLabel stock={product.stock} />
          <AddToCartButton
            productId={product.id}
            productName={product.name}
            stock={product.stock}
          />
        </div>
      </div>
    </article>
  );
}
