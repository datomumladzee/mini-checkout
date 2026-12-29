import { beforeEach, expect, test } from "vitest";
import { GET } from "@/app/api/products/route";
import { createProduct, resetDatabase } from "./helpers";

beforeEach(resetDatabase);

test("GET /api/products returns all products, including sold out ones", async () => {
  await createProduct("mug", { priceCents: 1400, stock: 3 });
  await createProduct("pen", { priceCents: 200, stock: 0 });

  const response = await GET();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    products: [
      {
        id: 1,
        slug: "mug",
        name: "Product mug",
        description: "A test product",
        imageUrl: "/products/mug.svg",
        priceCents: 1400,
        stock: 3,
      },
      expect.objectContaining({ slug: "pen", stock: 0 }),
    ],
  });
});
