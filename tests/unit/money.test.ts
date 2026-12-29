import { expect, test } from "vitest";
import { formatCents } from "@/lib/money";

test.each([
  [0, "$0.00"],
  [5, "$0.05"],
  [1999, "$19.99"],
  [123456, "$1,234.56"],
])("formats %i cents as %s", (cents, expected) => {
  expect(formatCents(cents)).toBe(expected);
});
