// The only place that calculates money. The cart and the order both use it, so
// the customer always pays the total that the rules say.

const SHIPPING_FEE_CENTS = 500;
export const FREE_SHIPPING_FROM_CENTS = 10_000;

export type PricedLine = { priceCents: number; quantity: number };

export type Totals = {
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
};

export function calculateTotals(lines: PricedLine[]): Totals {
  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.priceCents * line.quantity,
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
