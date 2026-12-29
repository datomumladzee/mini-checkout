import { cartLineSchema, MAX_QUANTITY, type CartLine } from "@/lib/schemas";

/**
 * Reads the saved cart. Users, extensions and old versions of the app can all
 * change localStorage, so every line is checked. Bad lines are dropped and the
 * good ones are kept.
 */
export function parseCart(raw: string | null): CartLine[] {
  if (!raw) return [];

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];

  const lines: CartLine[] = [];
  for (const item of data) {
    const result = cartLineSchema.safeParse(item);
    const isRepeated = lines.some(
      (l) => l.productId === result.data?.productId,
    );
    if (result.success && !isRepeated) lines.push(result.data);
  }
  return lines;
}

export function addOne(lines: CartLine[], productId: number): CartLine[] {
  const existing = lines.find((line) => line.productId === productId);
  if (!existing) return [...lines, { productId, quantity: 1 }];
  return setQuantity(lines, productId, existing.quantity + 1);
}

export function setQuantity(
  lines: CartLine[],
  productId: number,
  quantity: number,
): CartLine[] {
  const allowed = Math.min(Math.max(quantity, 1), MAX_QUANTITY);
  return lines.map((line) =>
    line.productId === productId ? { ...line, quantity: allowed } : line,
  );
}

export function removeLine(lines: CartLine[], productId: number): CartLine[] {
  return lines.filter((line) => line.productId !== productId);
}
