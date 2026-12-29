import type { Product } from "@/lib/types";
import { prisma } from "@/server/db";

export function listProducts(): Promise<Product[]> {
  return prisma.product.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      imageUrl: true,
      priceCents: true,
      stock: true,
    },
    orderBy: { id: "asc" },
  });
}
