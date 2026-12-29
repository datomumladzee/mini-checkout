import { describe, expect, test } from "vitest";
import { quoteRequestSchema } from "@/lib/schemas";

const isValid = (items: unknown) =>
  quoteRequestSchema.safeParse({ items }).success;

describe("cart validation", () => {
  test.each([1, 99])("accepts a quantity of %s", (quantity) => {
    expect(isValid([{ productId: 1, quantity }])).toBe(true);
  });

  test.each([0, -1, 1.5, 100, "2", null, undefined, NaN])(
    "rejects a quantity of %s",
    (quantity) => {
      expect(isValid([{ productId: 1, quantity }])).toBe(false);
    },
  );

  test.each([0, -1, 1.5, "1", 2_147_483_648])(
    "rejects a product ID of %s",
    (productId) => {
      expect(isValid([{ productId, quantity: 1 }])).toBe(false);
    },
  );

  test("rejects an empty cart", () => {
    expect(isValid([])).toBe(false);
  });

  test("rejects a cart with too many lines", () => {
    const line = (_: unknown, i: number) => ({ productId: i + 1, quantity: 1 });

    expect(isValid(Array.from({ length: 50 }, line))).toBe(true);
    expect(isValid(Array.from({ length: 51 }, line))).toBe(false);
  });

  test("drops fields that the client must not decide, like the price", () => {
    const result = quoteRequestSchema.parse({
      items: [{ productId: 1, quantity: 1, priceCents: 1 }],
    });

    expect(result.items).toEqual([{ productId: 1, quantity: 1 }]);
  });
});
