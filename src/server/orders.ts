import type { Order, OrderItem, Prisma } from "@/generated/prisma/client";
import type { CartLine, OrderRequest } from "@/lib/schemas";
import type { OrderDetails, OutOfStockDetails } from "@/lib/types";
import { mergeLines } from "@/server/cart";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { calculateLineTotal, calculateTotals } from "@/server/pricing";

type OrderWithItems = Order & { items: OrderItem[] };

/**
 * Takes the stock and saves the order in one transaction: either everything is
 * saved or nothing is.
 */
export async function createOrder(
  request: OrderRequest,
  idempotencyKey: string,
): Promise<OrderDetails> {
  // Each update below locks its product until the transaction ends. When every
  // order locks products from the lowest ID to the highest, two orders can
  // never wait for each other in a circle, so there is no deadlock.
  const lines = mergeLines(request.items).sort(
    (a, b) => a.productId - b.productId,
  );

  const order = await prisma.$transaction(async (tx) => {
    // One by one, not with Promise.all: the order of the locks matters.
    const items = [];
    for (const line of lines) {
      items.push(await takeStock(tx, line));
    }

    return tx.order.create({
      data: {
        idempotencyKey,
        customerName: request.customerName,
        customerEmail: request.customerEmail,
        ...calculateTotals(items),
        items: {
          create: items.map((item) => ({
            productId: item.id,
            productName: item.name,
            unitPriceCents: item.priceCents,
            quantity: item.quantity,
          })),
        },
      },
      include: { items: true },
    });
  });

  return toOrderDetails(order);
}

/**
 * Checks and reduces the stock in one SQL statement. PostgreSQL locks the row,
 * so two buyers cannot both take the last item. The second one waits, and then
 * its WHERE condition is checked again with the new stock.
 */
async function takeStock(
  tx: Prisma.TransactionClient,
  { productId, quantity }: CartLine,
) {
  const [product] = await tx.$queryRaw<
    { id: number; name: string; priceCents: number }[]
  >`
    UPDATE "Product"
    SET stock = stock - ${quantity}, "updatedAt" = now()
    WHERE id = ${productId} AND stock >= ${quantity}
    RETURNING id, name, "priceCents"
  `;
  if (product) return { ...product, quantity };

  // Nothing was updated. This read only finds out why, for the error message.
  // Throwing rolls back the stock of the products before this one.
  const existing = await tx.product.findUnique({ where: { id: productId } });
  if (!existing) {
    throw new AppError(
      "NOT_FOUND",
      "A product in your cart is no longer sold.",
      { productId },
    );
  }
  throw new AppError(
    "OUT_OF_STOCK",
    existing.stock === 0
      ? `${existing.name} is out of stock.`
      : `Only ${existing.stock} left of ${existing.name}.`,
    {
      productId,
      productName: existing.name,
      available: existing.stock,
    } satisfies OutOfStockDetails,
  );
}

function toOrderDetails(order: OrderWithItems): OrderDetails {
  return {
    id: order.id,
    status: order.status,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    items: order.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      lineTotalCents: calculateLineTotal({
        priceCents: item.unitPriceCents,
        quantity: item.quantity,
      }),
    })),
    totals: {
      subtotalCents: order.subtotalCents,
      shippingCents: order.shippingCents,
      totalCents: order.totalCents,
    },
    createdAt: order.createdAt.toISOString(),
  };
}
