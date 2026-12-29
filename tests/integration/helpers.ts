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
