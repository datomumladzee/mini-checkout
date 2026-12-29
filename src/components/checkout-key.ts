import { z } from "zod";

const STORAGE_KEY = "mini-checkout:checkout-key";

/**
 * The idempotency key of this checkout. It stays the same until an order is
 * placed, so a second click or a retry can never create a second order. It is
 * in sessionStorage because the user may reload the page after a lost answer.
 */
export function getCheckoutKey(): string {
  const saved = z.uuid().safeParse(sessionStorage.getItem(STORAGE_KEY));
  if (saved.success) return saved.data;

  const key = crypto.randomUUID();
  sessionStorage.setItem(STORAGE_KEY, key);
  return key;
}

export function forgetCheckoutKey() {
  sessionStorage.removeItem(STORAGE_KEY);
}
