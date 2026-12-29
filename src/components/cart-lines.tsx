import { CartLineRow, MissingProductRow } from "@/components/cart-line-row";
import type { CartLine } from "@/lib/schemas";
import type { CartQuote } from "@/lib/types";

export function CartLines({
  lines,
  quote,
}: {
  lines: CartLine[];
  quote: CartQuote;
}) {
  return (
    <ul className="divide-y divide-stone-200">
      {lines.map((line) => {
        const { productId } = line;
        if (quote.missingProductIds.includes(productId)) {
          return <MissingProductRow key={productId} productId={productId} />;
        }
        const product = quote.lines.find((l) => l.productId === productId);
        // Added in another tab a moment ago: the next quote will have it.
        if (!product) return null;
        return <CartLineRow key={productId} line={line} product={product} />;
      })}
    </ul>
  );
}
