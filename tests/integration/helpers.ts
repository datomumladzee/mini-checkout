import { PrismaPg } from "@prisma/adapter-pg";
import { expect, vi } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import type { CartLine, OrderRequest } from "@/lib/schemas";
import { prisma } from "@/server/db";

/**
 * Deletes all rows. It asks the database for its own name first, so a wrong
 * connection string can never wipe real data.
 */
export async function resetDatabase() {
  const rows = await prisma.$queryRaw<{ name: string }[]>`
    SELECT current_database() AS name
  `;
  const name = rows[0]?.name ?? "";
  if (!name.endsWith("_test")) {
    throw new Error(`Refusing to delete data in "${name}".`);
  }
  await prisma.$executeRaw`
    TRUNCATE "OrderItem", "Order", "Product" RESTART IDENTITY
  `;
}

export function createProduct(
  slug: string,
  values: { priceCents?: number; stock?: number } = {},
) {
  return prisma.product.create({
    data: {
      slug,
      name: `Product ${slug}`,
      description: "A test product",
      imageUrl: `/products/${slug}.svg`,
      priceCents: 1000,
      stock: 10,
      ...values,
    },
  });
}

export async function getStock(productId: number) {
  const { stock } = await prisma.product.findUniqueOrThrow({
    where: { id: productId },
  });
  return stock;
}

export function orderRequest(items: CartLine[]): OrderRequest {
  return { customerName: "Ana Smith", customerEmail: "ana@example.com", items };
}

// A second client with its own connections, so that holding a lock here does
// not use up the connections of the code under test.
const observer = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

/**
 * Makes requests compete for real. Starting them together is not enough: the
 * first could finish before the second begins, and the test would prove
 * nothing. So this locks the product, starts all requests, waits until every
 * one of them is stuck on the lock, and only then lets them go.
 */
export async function competeForProduct<T>(
  productId: number,
  requests: (() => Promise<T>)[],
): Promise<PromiseSettledResult<T>[]> {
  const { results } = await observer.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id FROM "Product" WHERE id = ${productId} FOR UPDATE
    `;
    const results = Promise.allSettled(requests.map((start) => start()));
    await vi.waitFor(async () => {
      expect(await countWaitingForLock()).toBe(requests.length);
    }, 3_000);
    // In an object, so that the transaction ends without waiting for them.
    return { results };
  });
  return results;
}

async function countWaitingForLock() {
  const [row] = await observer.$queryRaw<{ count: number }[]>`
    SELECT count(*)::int AS count
    FROM pg_stat_activity
    WHERE datname = current_database() AND wait_event_type = 'Lock'
  `;
  return row?.count;
}
