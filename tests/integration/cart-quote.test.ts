import { beforeEach, expect, test } from "vitest";
import { POST } from "@/app/api/cart/quote/route";
import { createProduct, resetDatabase } from "./helpers";

beforeEach(resetDatabase);

const quote = (body: string) =>
  POST(
    new Request("http://test/api/cart/quote", { method: "POST", body: body }),
  );
const quoteItems = (items: unknown) => quote(JSON.stringify({ items }));

test("returns current prices and totals in the order of the cart", async () => {
  const mug = await createProduct("mug", { priceCents: 1400, stock: 5 });
  const pen = await createProduct("pen", { priceCents: 250, stock: 5 });

  const response = await quoteItems([
    { productId: pen.id, quantity: 2 },
    { productId: mug.id, quantity: 1 },
  ]);

  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body).toMatchObject({
    lines: [
      { productId: pen.id, quantity: 2, lineTotalCents: 500 },
      { productId: mug.id, quantity: 1, lineTotalCents: 1400 },
    ],
    missingProductIds: [],
    totals: { subtotalCents: 1900, shippingCents: 500, totalCents: 2400 },
    canCheckout: true,
  });
});

test("blocks checkout when the quantity is above the stock", async () => {
  const mug = await createProduct("mug", { stock: 3 });

  const atLimit = await quoteItems([{ productId: mug.id, quantity: 3 }]);
  const aboveLimit = await quoteItems([{ productId: mug.id, quantity: 4 }]);

  expect(await atLimit.json()).toMatchObject({ canCheckout: true });
  expect(await aboveLimit.json()).toMatchObject({
    lines: [{ quantity: 4, stock: 3 }],
    canCheckout: false,
  });
});

test("reports a removed product instead of failing", async () => {
  const mug = await createProduct("mug", { priceCents: 1400 });

  const response = await quoteItems([
    { productId: mug.id, quantity: 1 },
    { productId: 999, quantity: 1 },
  ]);

  expect(await response.json()).toMatchObject({
    lines: [{ productId: mug.id }],
    missingProductIds: [999],
    totals: { subtotalCents: 1400 },
    canCheckout: false,
  });
});

test("merges repeated products and checks the limit again", async () => {
  const mug = await createProduct("mug", { stock: 99 });
  const line = (quantity: number) => ({ productId: mug.id, quantity });

  const merged = await quoteItems([line(40), line(59)]);
  const tooMany = await quoteItems([line(40), line(60)]);

  expect(await merged.json()).toMatchObject({ lines: [{ quantity: 99 }] });
  expect(tooMany.status).toBe(400);
});

test("answers bad input with 400 and the shared error format", async () => {
  const invalid = await quoteItems([{ productId: 1, quantity: 0 }]);
  const notJson = await quote("not json");

  expect(invalid.status).toBe(400);
  expect(await invalid.json()).toMatchObject({
    error: { code: "INVALID_INPUT", details: [{ field: "items.0.quantity" }] },
  });
  expect(notJson.status).toBe(400);
});
