import { describe, expect, test } from "vitest";
import { addOne, parseCart, removeLine, setQuantity } from "@/lib/cart-lines";

describe("parseCart", () => {
  test("reads a saved cart", () => {
    const lines = [{ productId: 1, quantity: 2 }];

    expect(parseCart(JSON.stringify(lines))).toEqual(lines);
  });

  test.each([null, "", "{broken", "null", "42", '{"productId":1}'])(
    "treats %s as an empty cart",
    (raw) => {
      expect(parseCart(raw)).toEqual([]);
    },
  );

  test("drops bad lines and keeps the good ones", () => {
    const raw = JSON.stringify([
      { productId: 1, quantity: 2 },
      { productId: 2, quantity: -5 },
      { productId: 3, quantity: 1.5 },
      { productId: "4", quantity: 1 },
      null,
      { productId: 1, quantity: 9 },
      { productId: 5, quantity: 99 },
    ]);

    expect(parseCart(raw)).toEqual([
      { productId: 1, quantity: 2 },
      { productId: 5, quantity: 99 },
    ]);
  });

  test("ignores a price that was saved or added by hand", () => {
    const raw = JSON.stringify([{ productId: 1, quantity: 1, priceCents: 1 }]);

    expect(parseCart(raw)).toEqual([{ productId: 1, quantity: 1 }]);
  });
});

describe("cart changes", () => {
  const cart = [
    { productId: 1, quantity: 1 },
    { productId: 2, quantity: 99 },
  ];

  test("adding a new product adds a line", () => {
    expect(addOne(cart, 3)).toEqual([...cart, { productId: 3, quantity: 1 }]);
  });

  test("adding the same product again raises its quantity", () => {
    expect(addOne(cart, 1)[0]).toEqual({ productId: 1, quantity: 2 });
  });

  test("the quantity stays between 1 and 99", () => {
    expect(addOne(cart, 2)[1]?.quantity).toBe(99);
    expect(setQuantity(cart, 1, 0)[0]?.quantity).toBe(1);
    expect(setQuantity(cart, 1, 500)[0]?.quantity).toBe(99);
  });

  test("removing a product keeps the others", () => {
    expect(removeLine(cart, 1)).toEqual([{ productId: 2, quantity: 99 }]);
  });
});
