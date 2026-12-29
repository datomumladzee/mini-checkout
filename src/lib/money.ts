const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** For display only. All calculations stay in integer cents. */
export function formatCents(cents: number): string {
  return usd.format(cents / 100);
}
