import { z } from "zod";
import { Prisma, type Order, type OrderItem } from "@/generated/prisma/client";
import type { CartLine, OrderRequest } from "@/lib/schemas";
import type {
  KeyReusedDetails,
  OrderDetails,
  OutOfStockDetails,
} from "@/lib/types";
import { mergeLines } from "@/server/cart";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { logger } from "@/server/logger";
import { calculateLineTotal, calculateTotals } from "@/server/pricing";

type OrderWithItems = Order & { items: OrderItem[] };
type CreateOrderResult = { order: OrderDetails; isNew: boolean };

const withItems = {
  items: { orderBy: { id: "asc" } },
} satisfies Prisma.OrderInclude;

/** Returns null when there is no such order. */
export async function getOrder(id: string): Promise<OrderDetails | null> {
  // PostgreSQL throws on text that is not a UUID. For the user that is simply
  // an order that does not exist.
  if (!z.uuid().safeParse(id).success) return null;

  const order = await prisma.order.findUnique({
    where: { id },
    include: withItems,
  });
  return order && toOrderDetails(order);
}

export async function createOrder(
  request: OrderRequest,
  idempotencyKey: string,
): Promise<CreateOrderResult> {
  try {
    const result = await createOrderOnce(request, idempotencyKey);
    if (result.isNew) {
      const { id, totals } = result.order;
      logger.info({ orderId: id, ...totals }, "Order created");
    }
    return result;
  } catch (error) {
    if (error instanceof AppError) {
      const { code, details } = error;
      logger.info({ code, details }, "Order rejected");
    }
    throw error;
  }
}

/**
 * Creates an order at most once per idempotency key. A repeated request returns
 * the order that was already saved, and takes no stock again.
 */
async function createOrderOnce(
  request: OrderRequest,
  idempotencyKey: string,
): Promise<CreateOrderResult> {
  const earlier = await findRepeatedOrder(request, idempotencyKey);
  if (earlier) return { order: earlier, isNew: false };

  try {
    return { order: await placeOrder(request, idempotencyKey), isNew: true };
  } catch (error) {
    // The transaction is rolled back at this point. Maybe it failed only
    // because the same request arrived twice at the same moment, and the other
    // one was faster. There are two ways to lose that race:
    // - the other one saved the key first, so our INSERT was rejected
    // - the other one took the last item, so we got OUT_OF_STOCK
    // In both cases the other one is committed, so its order can be found now.
    if (isDuplicateKey(error) || isOutOfStock(error)) {
      const winner = await findRepeatedOrder(request, idempotencyKey);
      if (winner) return { order: winner, isNew: false };
    }
    throw error;
  }
}

/**
 * Finds the order that was saved with this key. The key promises "this is the
 * same request", so a different cart or customer is an error. Returning the old
 * order would hide that the new one was never placed.
 */
async function findRepeatedOrder(
  request: OrderRequest,
  idempotencyKey: string,
): Promise<OrderDetails | null> {
  const order = await prisma.order.findUnique({
    where: { idempotencyKey },
    include: withItems,
  });
  if (!order) return null;

  const lines = mergeLines(request.items);
  const isSameRequest =
    order.customerName === request.customerName &&
    order.customerEmail === request.customerEmail &&
    order.items.length === lines.length &&
    order.items.every((item) =>
      lines.some(
        (line) =>
          line.productId === item.productId && line.quantity === item.quantity,
      ),
    );
  if (!isSameRequest) {
    throw new AppError(
      "IDEMPOTENCY_KEY_REUSED",
      "This checkout was already used for an order with different details.",
      { orderId: order.id } satisfies KeyReusedDetails,
    );
  }
  return toOrderDetails(order);
}

function isDuplicateKey(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function isOutOfStock(error: unknown): boolean {
  return error instanceof AppError && error.code === "OUT_OF_STOCK";
}

/**
 * Takes the stock and saves the order in one transaction: either everything is
 * saved or nothing is.
 */
async function placeOrder(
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
      include: withItems,
    });
  });

  return toOrderDetails(order);
}

/** Cancels a confirmed order and gives its stock back. */
export async function cancelOrder(id: string): Promise<OrderDetails> {
  const existing = await getOrder(id);
  if (!existing) throw new AppError("NOT_FOUND", "This order does not exist.");

  const order = await prisma.$transaction(async (tx) => {
    // The status is part of the WHERE condition. If two requests cancel at the
    // same moment, the second one waits here, then finds no CONFIRMED order,
    // and never gets to the stock below. Checking `existing` is not enough.
    const { count } = await tx.order.updateMany({
      where: { id, status: "CONFIRMED" },
      data: { status: "CANCELLED" },
    });
    if (count === 0) {
      throw new AppError(
        "INVALID_ORDER_STATUS",
        "This order is already cancelled.",
      );
    }

    const cancelled = await tx.order.findUniqueOrThrow({
      where: { id },
      include: { items: { orderBy: { productId: "asc" } } },
    });
    // Same lock order as in placeOrder, so that cancelling and ordering cannot
    // block each other in a circle.
    for (const { productId, quantity } of cancelled.items) {
      await tx.product.update({
        where: { id: productId },
        data: { stock: { increment: quantity } },
      });
    }
    return cancelled;
  });

  logger.info({ orderId: id }, "Order cancelled");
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
