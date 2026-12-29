import { randomUUID } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { POST } from "@/app/api/orders/[id]/cancel/route";
import { prisma } from "@/server/db";
import { cancelOrder, createOrder } from "@/server/orders";
import {
  competeForProduct,
  createProduct,
  getStock,
  orderRequest,
  resetDatabase,
} from "./helpers";

beforeEach(resetDatabase);

const cancel = (id: string) =>
  POST(new Request("http://test", { method: "POST" }), {
    params: Promise.resolve({ id }),
  });

async function placeOrder(productId: number, quantity: number) {
  const request = orderRequest([{ productId, quantity }]);
  return (await createOrder(request, randomUUID())).order;
}

test("cancelling changes the status and returns the stock", async () => {
  const mug = await createProduct("mug", { stock: 10 });
  const order = await placeOrder(mug.id, 3);
  expect(await getStock(mug.id)).toBe(7);

  const response = await cancel(order.id);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ...order, status: "CANCELLED" });
  expect(await getStock(mug.id)).toBe(10);
});

test("cancelling again answers 409 and returns no more stock", async () => {
  const mug = await createProduct("mug", { stock: 10 });
  const order = await placeOrder(mug.id, 3);

  await cancel(order.id);
  const second = await cancel(order.id);

  expect(second.status).toBe(409);
  expect(await second.json()).toMatchObject({
    error: { code: "INVALID_ORDER_STATUS" },
  });
  expect(await getStock(mug.id)).toBe(10);
});

test("cancelling 5 times at the same moment returns the stock once", async () => {
  const mug = await createProduct("mug", { stock: 10 });
  const order = await placeOrder(mug.id, 3);

  const results = await competeForProduct(
    mug.id,
    Array.from({ length: 5 }, () => () => cancelOrder(order.id)),
  );

  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(await getStock(mug.id)).toBe(10);
});

test("cancelling and ordering the same products cannot deadlock", async () => {
  const mug = await createProduct("mug", { stock: 10 });
  const pen = await createProduct("pen", { stock: 10 });
  const item = { productName: "x", unitPriceCents: 1, quantity: 1 };
  // Saved directly, because createOrder would sort the items.
  const oldOrder = await prisma.order.create({
    data: {
      idempotencyKey: randomUUID(),
      customerName: "Ana Smith",
      customerEmail: "ana@example.com",
      subtotalCents: 2,
      shippingCents: 500,
      totalCents: 502,
      items: {
        create: [
          { ...item, productId: pen.id },
          { ...item, productId: mug.id },
        ],
      },
    },
  });
  const newOrder = orderRequest([
    { productId: mug.id, quantity: 1 },
    { productId: pen.id, quantity: 1 },
  ]);

  const results = await competeForProduct<unknown>(mug.id, [
    () => createOrder(newOrder, randomUUID()),
    () => cancelOrder(oldOrder.id),
  ]);

  expect(results.map((r) => r.status)).toEqual(["fulfilled", "fulfilled"]);
  expect(await getStock(mug.id)).toBe(10);
  expect(await getStock(pen.id)).toBe(10);
});

test.each([randomUUID(), "not-a-uuid"])(
  "answers 404 for the unknown order %s",
  async (id) => {
    expect((await cancel(id)).status).toBe(404);
  },
);
