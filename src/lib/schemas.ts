import { z } from "zod";

export const MAX_QUANTITY = 99;
// Not a business rule, only a limit on how much work one request can cause.
const MAX_CART_LINES = 50;

export const cartLineSchema = z.object({
  // int32 matches the database column. A larger ID would make the query fail.
  productId: z.int32().positive(),
  quantity: z.int().min(1).max(MAX_QUANTITY),
});

export type CartLine = z.infer<typeof cartLineSchema>;

export const cartLinesSchema = z
  .array(cartLineSchema)
  .min(1)
  .max(MAX_CART_LINES);

export const quoteRequestSchema = z.object({ items: cartLinesSchema });
