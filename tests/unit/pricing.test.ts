import { describe, expect, test } from "vitest";
import { calculateTotals } from "@/server/pricing";

describe("calculateTotals", () => {
  test("adds price times quantity for every line", () => {
    const totals = calculateTotals([
      { priceCents: 1400, quantity: 2 },
      { priceCents: 950, quantity: 3 },
    ]);

    expect(totals).toEqual({
      subtotalCents: 5650,
      shippingCents: 500,
      totalCents: 6150,
    });
  });

  test.each([
    { subtotal: 9_999, shipping: 500, total: 10_499 },
    { subtotal: 10_000, shipping: 0, total: 10_000 },
    { subtotal: 10_001, shipping: 0, total: 10_001 },
  ])(
    "a subtotal of $subtotal cents ships for $shipping cents",
    ({ subtotal, shipping, total }) => {
      expect(calculateTotals([{ priceCents: subtotal, quantity: 1 }])).toEqual({
        subtotalCents: subtotal,
        shippingCents: shipping,
        totalCents: total,
      });
    },
  );

  test("reaches free shipping through quantity, not only through price", () => {
    const totals = calculateTotals([{ priceCents: 5_000, quantity: 2 }]);

    expect(totals.shippingCents).toBe(0);
  });

  test("stays exact where decimal dollars would not", () => {
    // In floating point, 0.1 + 0.2 is 0.30000000000000004.
    const totals = calculateTotals([
      { priceCents: 10, quantity: 1 },
      { priceCents: 20, quantity: 1 },
    ]);

    expect(totals.subtotalCents).toBe(30);
  });

  test("an empty cart costs nothing", () => {
    expect(calculateTotals([])).toEqual({
      subtotalCents: 0,
      shippingCents: 0,
      totalCents: 0,
    });
  });
});
