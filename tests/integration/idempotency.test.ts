import { randomUUID } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { prisma } from "@/server/db";
import { createOrder } from "@/server/orders";
import {
  competeForProduct,
  createProduct,
  getStock,
  orderRequest,
  resetDatabase,
} from "./helpers";

beforeEach(resetDatabase);

test("the same key again returns the first order and takes no stock", async () => {
  const mug = await createProduct("mug", { stock: 10 });
  const request = orderRequest([{ productId: mug.id, quantity: 2 }]);
  const key = randomUUID();

  const first = await createOrder(request, key);
  const second = await createOrder(request, key);

  expect(first.isNew).toBe(true);
  expect(second).toEqual({ order: first.order, isNew: false });
  expect(await getStock(mug.id)).toBe(8);
  expect(await prisma.order.count()).toBe(1);
});

test("a retry still works after the last item was taken by the first try", async () => {
  const clock = await createProduct("clock", { stock: 1 });
  const request = orderRequest([{ productId: clock.id, quantity: 1 }]);
  const key = randomUUID();

  const first = await createOrder(request, key);
  const retry = await createOrder(request, key);

  expect(retry.order.id).toBe(first.order.id);
});

// With enough stock, the slower request fails on the unique key. With only one
// item left it never gets that far: it fails on the stock.
test.each([
  { stock: 10, stockAfter: 9 },
  { stock: 1, stockAfter: 0 },
])(
  "the same key at the same moment creates one order (stock $stock)",
  async ({ stock, stockAfter }) => {
    const mug = await createProduct("mug", { stock });
    const request = orderRequest([{ productId: mug.id, quantity: 1 }]);
    const key = randomUUID();

    const results = await competeForProduct(
      mug.id,
      Array.from({ length: 5 }, () => () => createOrder(request, key)),
    );

    const created = results.map((r) =>
      r.status === "fulfilled" ? r.value : r.reason,
    );
    expect(created.filter((c) => c.isNew)).toHaveLength(1);
    expect(new Set(created.map((c) => c.order?.id)).size).toBe(1);
    expect(await prisma.order.count()).toBe(1);
    expect(await getStock(mug.id)).toBe(stockAfter);
  },
);

test("a failed order does not use up its key", async () => {
  const mug = await createProduct("mug", { stock: 1 });
  const key = randomUUID();
  const order = (quantity: number) =>
    createOrder(orderRequest([{ productId: mug.id, quantity }]), key);

  await expect(order(2)).rejects.toMatchObject({ code: "OUT_OF_STOCK" });

  expect((await order(1)).isNew).toBe(true);
});

test("the same key with other details is rejected, not hidden", async () => {
  const mug = await createProduct("mug", { stock: 10 });
  const pen = await createProduct("pen", { stock: 10 });
  const request = orderRequest([{ productId: mug.id, quantity: 1 }]);
  const key = randomUUID();
  const { order } = await createOrder(request, key);

  const differentRequests = [
    { ...request, items: [{ productId: mug.id, quantity: 2 }] },
    { ...request, items: [{ productId: pen.id, quantity: 1 }] },
    {
      ...request,
      items: [...request.items, { productId: pen.id, quantity: 1 }],
    },
    { ...request, customerName: "Someone Else" },
    { ...request, customerEmail: "other@example.com" },
  ];

  for (const different of differentRequests) {
    await expect(createOrder(different, key)).rejects.toMatchObject({
      code: "IDEMPOTENCY_KEY_REUSED",
      details: { orderId: order.id },
    });
  }
  expect(await getStock(mug.id)).toBe(9);
  expect(await getStock(pen.id)).toBe(10);
});

test("the same key with another cart at the same moment is rejected too", async () => {
  const mug = await createProduct("mug", { stock: 10 });
  const key = randomUUID();
  const order = (quantity: number) =>
    createOrder(orderRequest([{ productId: mug.id, quantity }]), key);

  const results = await competeForProduct(mug.id, [
    () => order(1),
    () => order(2),
  ]);

  expect(results.map((r) => r.status).sort()).toEqual([
    "fulfilled",
    "rejected",
  ]);
  expect(results.find((r) => r.status === "rejected")?.reason).toMatchObject({
    code: "IDEMPOTENCY_KEY_REUSED",
  });
  expect(await prisma.order.count()).toBe(1);
});
