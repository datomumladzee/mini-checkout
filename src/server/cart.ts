import { MAX_QUANTITY, type CartLine } from "@/lib/schemas";
import type { CartQuote, QuoteLine } from "@/lib/types";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { calculateLineTotal, calculateTotals } from "@/server/pricing";

/**
 * Joins lines with the same product into one. The limit is checked again here,
 * because two valid lines of 60 would otherwise become 120.
 */
export function mergeLines(lines: CartLine[]): CartLine[] {
  const quantities = new Map<number, number>();
  for (const { productId, quantity } of lines) {
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }

  return Array.from(quantities, ([productId, quantity]) => {
    if (quantity > MAX_QUANTITY) {
      throw new AppError(
        "INVALID_INPUT",
        `You can order at most ${MAX_QUANTITY} of one product.`,
        { productId },
      );
    }
    return { productId, quantity };
  });
}

/**
 * Current prices, stock and totals for a cart. This only informs the customer:
 * it reserves nothing. Stock is really checked when the order is created.
 */
export async function quoteCart(cartLines: CartLine[]): Promise<CartQuote> {
  const requested = mergeLines(cartLines);
  const products = await prisma.product.findMany({
    where: { id: { in: requested.map((line) => line.productId) } },
  });
  const productsById = new Map(products.map((p) => [p.id, p]));

  const lines: QuoteLine[] = [];
  const missingProductIds: number[] = [];

  for (const { productId, quantity } of requested) {
    const product = productsById.get(productId);
    if (!product) {
      missingProductIds.push(productId);
      continue;
    }
    const { name, imageUrl, priceCents, stock } = product;
    lines.push({
      productId,
      name,
      imageUrl,
      priceCents,
      quantity,
      lineTotalCents: calculateLineTotal({ priceCents, quantity }),
      stock,
    });
  }

  return {
    lines,
    missingProductIds,
    totals: calculateTotals(lines),
    canCheckout:
      missingProductIds.length === 0 &&
      lines.every((line) => line.quantity <= line.stock),
  };
}
