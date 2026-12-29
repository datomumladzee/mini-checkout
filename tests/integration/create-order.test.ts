import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, test } from "vitest";
import type { CartLine } from "@/lib/schemas";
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

const order = async (...items: CartLine[]) =>
  (await createOrder(orderRequest(items), randomUUID())).order;

describe("saving an order", () => {
  test("saves the items and totals, and reduces the stock", async () => {
    const mug = await createProduct("mug", { priceCents: 1400, stock: 10 });
    const pen = await createProduct("pen", { priceCents: 250, stock: 5 });

    const created = await order(
      { productId: pen.id, quantity: 2 },
      { productId: mug.id, quantity: 3 },
    );

    const saved = await prisma.order.findUniqueOrThrow({
      where: { id: created.id },
      include: { items: { orderBy: { productId: "asc" } } },
    });
    expect(saved).toMatchObject({
      status: "CONFIRMED",
      customerName: "Ana Smith",
      customerEmail: "ana@example.com",
      subtotalCents: 4700,
      shippingCents: 500,
      totalCents: 5200,
      items: [
        {
          productId: mug.id,
          productName: "Product mug",
          unitPriceCents: 1400,
          quantity: 3,
        },
        {
          productId: pen.id,
          productName: "Product pen",
          unitPriceCents: 250,
          quantity: 2,
        },
      ],
    });
    expect(await getStock(mug.id)).toBe(7);
    expect(await getStock(pen.id)).toBe(3);
  });

  test("joins repeated products into one item", async () => {
    const mug = await createProduct("mug", { stock: 5 });

    const created = await order(
      { productId: mug.id, quantity: 2 },
      { productId: mug.id, quantity: 3 },
    );

    expect(created.items).toMatchObject([{ productId: mug.id, quantity: 5 }]);
    expect(await getStock(mug.id)).toBe(0);
  });

  test("an old order keeps its name and price when the product changes", async () => {
    const mug = await createProduct("mug", { priceCents: 1400 });
    const created = await order({ productId: mug.id, quantity: 1 });

    await prisma.product.update({
      where: { id: mug.id },
      data: { name: "New name", priceCents: 9900 },
    });

    const saved = await prisma.order.findUniqueOrThrow({
      where: { id: created.id },
      include: { items: true },
    });
    expect(saved.totalCents).toBe(1900);
    expect(saved.items).toMatchObject([
      { productName: "Product mug", unitPriceCents: 1400 },
    ]);
  });
});

describe("when an order is not possible", () => {
  test("one item without enough stock cancels the whole order", async () => {
    const mug = await createProduct("mug", { stock: 10 });
    const pen = await createProduct("pen", { stock: 1 });

    // The mug comes first, so its stock is already taken when the pen fails.
    const result = order(
      { productId: mug.id, quantity: 2 },
      { productId: pen.id, quantity: 2 },
    );

    await expect(result).rejects.toMatchObject({
      code: "OUT_OF_STOCK",
      details: {
        productId: pen.id,
        productName: "Product pen",
        available: 1,
      },
    });
    expect(await getStock(mug.id)).toBe(10);
    expect(await getStock(pen.id)).toBe(1);
    expect(await prisma.order.count()).toBe(0);
    expect(await prisma.orderItem.count()).toBe(0);
  });

  test("a product that does not exist is reported as not found", async () => {
    const mug = await createProduct("mug", { stock: 10 });

    const result = order(
      { productId: mug.id, quantity: 1 },
      { productId: 999, quantity: 1 },
    );

    await expect(result).rejects.toMatchObject({
      code: "NOT_FOUND",
      details: { productId: 999 },
    });
    expect(await getStock(mug.id)).toBe(10);
  });

  test("repeated products cannot go around the quantity limit", async () => {
    const mug = await createProduct("mug", { stock: 200 });

    const result = order(
      { productId: mug.id, quantity: 60 },
      { productId: mug.id, quantity: 60 },
    );

    await expect(result).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(await getStock(mug.id)).toBe(200);
  });
});

describe("many buyers at the same time", () => {
  test("10 orders for the last item: exactly one succeeds", async () => {
    const clock = await createProduct("clock", { stock: 1 });

    const results = await competeForProduct(
      clock.id,
      Array.from(
        { length: 10 },
        () => () => order({ productId: clock.id, quantity: 1 }),
      ),
    );

    const failed = results.filter((r) => r.status === "rejected");
    expect(failed).toHaveLength(9);
    for (const { reason } of failed) {
      expect(reason).toMatchObject({ code: "OUT_OF_STOCK" });
    }
    expect(await getStock(clock.id)).toBe(0);
    expect(await prisma.order.count()).toBe(1);
  });

  test("two orders with the same products in opposite order both finish", async () => {
    const mug = await createProduct("mug", { stock: 10 });
    const pen = await createProduct("pen", { stock: 10 });
    const mugLine = { productId: mug.id, quantity: 1 };
    const penLine = { productId: pen.id, quantity: 1 };

    const results = await competeForProduct(mug.id, [
      () => order(mugLine, penLine),
      () => order(penLine, mugLine),
    ]);

    expect(results.map((r) => r.status)).toEqual(["fulfilled", "fulfilled"]);
    expect(await getStock(mug.id)).toBe(8);
    expect(await getStock(pen.id)).toBe(8);
  });
});
