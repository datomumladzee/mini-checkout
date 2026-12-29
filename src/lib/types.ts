export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  stock: number;
};

export type Totals = {
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
};

export type QuoteLine = {
  productId: number;
  name: string;
  imageUrl: string;
  priceCents: number;
  quantity: number;
  lineTotalCents: number;
  stock: number;
};

export type CartQuote = {
  /** In the same order as the request. */
  lines: QuoteLine[];
  /** Products that were in the cart but do not exist any more. */
  missingProductIds: number[];
  totals: Totals;
  /** False when a product is missing or there is not enough stock. */
  canCheckout: boolean;
};

export type OrderDetails = {
  id: string;
  status: "CONFIRMED" | "CANCELLED";
  customerName: string;
  customerEmail: string;
  items: {
    productId: number;
    productName: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }[];
  totals: Totals;
  /** ISO 8601, in UTC. */
  createdAt: string;
};

/** The details of an OUT_OF_STOCK error. */
export type OutOfStockDetails = {
  productId: number;
  productName: string;
  available: number;
};

/** The details of an IDEMPOTENCY_KEY_REUSED error. */
export type KeyReusedDetails = { orderId: string };

export type ErrorCode =
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "OUT_OF_STOCK"
  | "IDEMPOTENCY_KEY_REUSED"
  | "INVALID_ORDER_STATUS"
  | "INTERNAL_ERROR";

/** The body of every failed API response. */
export type ApiErrorBody = {
  error: { code: ErrorCode; message: string; details?: unknown };
};
