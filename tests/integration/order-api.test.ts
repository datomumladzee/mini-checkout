import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, test } from "vitest";
import { GET } from "@/app/api/orders/[id]/route";
import { POST } from "@/app/api/orders/route";
import { prisma } from "@/server/db";
import {
  createProduct,
  getStock,
  orderRequest,
  resetDatabase,
} from "./helpers";

beforeEach(resetDatabase);

const post = (body: unknown, key: string | null = randomUUID()) =>
  POST(
    new Request("http://test/api/orders", {
      method: "POST",
      headers: key === null ? {} : { "Idempotency-Key": key },
      body: JSON.stringify(body),
    }),
  );

const get = (id: string) =>
  GET(new Request("http://test"), { params: Promise.resolve({ id }) });

describe("POST /api/orders", () => {
  test("answers 201 for a new order and 200 for a repeated one", async () => {
    const mug = await createProduct("mug", { priceCents: 1400 });
    const body = orderRequest([{ productId: mug.id, quantity: 2 }]);
    const key = randomUUID();

    const first = await post(body, key);
    const second = await post(body, key);

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    const order = await first.json();
    expect(order).toMatchObject({
      status: "CONFIRMED",
      items: [
        { productName: "Product mug", quantity: 2, lineTotalCents: 2800 },
      ],
      totals: { subtotalCents: 2800, shippingCents: 500, totalCents: 3300 },
    });
    expect(await second.json()).toEqual(order);
  });

  test("a fake price from the client has no effect", async () => {
    const mug = await createProduct("mug", { priceCents: 1400 });

    const response = await post({
      ...orderRequest([]),
      items: [
        { productId: mug.id, quantity: 1, priceCents: 1, unitPriceCents: 1 },
      ],
      subtotalCents: 1,
      shippingCents: 0,
      totalCents: 1,
      status: "CANCELLED",
    });

    const { id } = await response.json();
    expect(
      await prisma.order.findUnique({
        where: { id },
        include: { items: true },
      }),
    ).toMatchObject({
      status: "CONFIRMED",
      subtotalCents: 1400,
      shippingCents: 500,
      totalCents: 1900,
      items: [{ unitPriceCents: 1400 }],
    });
  });

  test("answers 409 with the product when there is not enough stock", async () => {
    const mug = await createProduct("mug", { stock: 2 });

    const response = await post(
      orderRequest([{ productId: mug.id, quantity: 3 }]),
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: {
        code: "OUT_OF_STOCK",
        message: "Only 2 left of Product mug.",
        details: {
          productId: mug.id,
          productName: "Product mug",
          available: 2,
        },
      },
    });
  });

  test.each([null, "", "not-a-uuid"])(
    "needs a valid Idempotency-Key header, not %s",
    async (key) => {
      const mug = await createProduct("mug");
      const body = orderRequest([{ productId: mug.id, quantity: 1 }]);

      const response = await post(body, key);

      expect(response.status).toBe(400);
      expect(await getStock(mug.id)).toBe(10);
    },
  );

  test.each([
    ["an empty name", { customerName: "   " }],
    ["a name with a null character", { customerName: "Ana\u0000" }],
    ["a wrong email", { customerEmail: "ana@" }],
    ["no items", { items: [] }],
    ["a negative quantity", { items: [{ productId: 1, quantity: -1 }] }],
  ])("answers 400 for %s", async (_name, change) => {
    const mug = await createProduct("mug");
    const body = orderRequest([{ productId: mug.id, quantity: 1 }]);

    const response = await post({ ...body, ...change });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: "INVALID_INPUT" },
    });
    expect(await prisma.order.count()).toBe(0);
  });
});

describe("GET /api/orders/:id", () => {
  test("returns the order without its idempotency key", async () => {
    const mug = await createProduct("mug");
    const body = orderRequest([{ productId: mug.id, quantity: 1 }]);
    const created = await (await post(body)).json();

    const response = await get(created.id);

    expect(response.status).toBe(200);
    const order = await response.json();
    expect(order).toEqual(created);
    expect(order).not.toHaveProperty("idempotencyKey");
  });

  test.each([randomUUID(), "123", "not-a-uuid"])(
    "answers 404 for %s",
    async (id) => {
      const response = await get(id);

      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        error: { code: "NOT_FOUND" },
      });
    },
  );
});
