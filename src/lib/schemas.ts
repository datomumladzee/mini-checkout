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

export const customerSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1, "Please enter your name.")
    .max(100, "Please use at most 100 characters.")
    // PostgreSQL cannot store a null character, and no name needs a control
    // character.
    .regex(/^\P{Cc}*$/u, "Please use only normal characters."),
  customerEmail: z
    .email("Please enter a valid email address.")
    .max(254, "This email address is too long."),
});

export const orderRequestSchema = customerSchema.extend({
  items: cartLinesSchema,
});

export type OrderRequest = z.infer<typeof orderRequestSchema>;
