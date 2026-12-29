import type { Totals } from "@/lib/types";

// The only place that calculates money. The cart and the order both use it, so
// the customer always pays the total that the rules say.

const SHIPPING_FEE_CENTS = 500;
export const FREE_SHIPPING_FROM_CENTS = 10_000;

export type PricedLine = { priceCents: number; quantity: number };

export function calculateLineTotal(line: PricedLine): number {
  return line.priceCents * line.quantity;
}

export function calculateTotals(lines: PricedLine[]): Totals {
  const subtotalCents = lines.reduce(
    (sum, line) => sum + calculateLineTotal(line),
    0,
  );
  // An empty cart ships nothing, so it costs nothing.
  const freeShipping =
    lines.length === 0 || subtotalCents >= FREE_SHIPPING_FROM_CENTS;
  const shippingCents = freeShipping ? 0 : SHIPPING_FEE_CENTS;

  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };
}
