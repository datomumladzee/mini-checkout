export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  stock: number;
};

export type ErrorCode = "INVALID_INPUT" | "NOT_FOUND" | "INTERNAL_ERROR";

/** The body of every failed API response. */
export type ApiErrorBody = {
  error: { code: ErrorCode; message: string; details?: unknown };
};
