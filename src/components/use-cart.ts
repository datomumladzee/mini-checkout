"use client";

import { useSyncExternalStore } from "react";
import { addOne, parseCart, removeLine, setQuantity } from "@/lib/cart-lines";
import type { CartLine } from "@/lib/schemas";

const STORAGE_KEY = "mini-checkout:cart";

const listeners = new Set<() => void>();

function readStorage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Some browsers block storage completely. The shop should still open.
    return null;
  }
}

// React compares snapshots by reference, so the same saved text must always
// give the same array. Otherwise it would render forever.
let lastRaw: string | null = null;
let lastLines: CartLine[] = [];

function getSnapshot(): CartLine[] {
  const raw = readStorage();
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastLines = parseCart(raw);
  }
  return lastLines;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Fires when another tab changes the cart, so all tabs stay equal.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function save(lines: CartLine[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Storage is full or blocked: the cart simply does not change.
  }
  listeners.forEach((listener) => listener());
}

export const cart = {
  addOne: (productId: number) => save(addOne(getSnapshot(), productId)),
  setQuantity: (productId: number, quantity: number) =>
    save(setQuantity(getSnapshot(), productId, quantity)),
  remove: (productId: number) => save(removeLine(getSnapshot(), productId)),
  clear: () => save([]),
};

/**
 * The cart lines, or null while they are not known yet. The server cannot see
 * localStorage, so it renders the null state. The browser starts with the same
 * null state and then switches, which avoids a hydration error.
 */
export function useCart(): CartLine[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
