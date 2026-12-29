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

export type ErrorCode = "INVALID_INPUT" | "NOT_FOUND" | "INTERNAL_ERROR";

/** The body of every failed API response. */
export type ApiErrorBody = {
  error: { code: ErrorCode; message: string; details?: unknown };
};
