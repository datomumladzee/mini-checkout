import { randomUUID } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { prisma } from "@/server/db";
import { serializeError } from "@/server/logger";
import { createProduct, resetDatabase } from "./helpers";

beforeEach(resetDatabase);

test("a logged database error never contains customer data", async () => {
  const mug = await createProduct("mug");
  const data = {
    idempotencyKey: randomUUID(),
    customerName: "Secret Name",
    customerEmail: "secret@example.com",
    subtotalCents: 100,
    shippingCents: 0,
    totalCents: 100,
  };
  const badItem = { productId: mug.id, productName: "Mug", unitPriceCents: 1 };

  const errors = await Promise.all([
    // Rejected by the database.
    prisma.order
      .create({
        data: { ...data, items: { create: { ...badItem, quantity: 0 } } },
      })
      .catch((error: unknown) => error),
    // Rejected by Prisma, which likes to print the values.
    prisma.order
      .create({ data: { ...data, totalCents: "100" as unknown as number } })
      .catch((error: unknown) => error),
  ]);

  const [databaseError, prismaError] = errors.map(serializeError);
  expect(JSON.stringify([databaseError, prismaError])).not.toMatch(/secret/i);
  // The reason must still be there, or the log would be useless.
  expect(databaseError?.message).toContain("OrderItem_quantity_positive");
  expect(prismaError?.message).toContain("totalCents");
});
