import { formatCents } from "@/lib/money";
import type { Totals } from "@/lib/types";

export function TotalsList({ totals }: { totals: Totals }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-2 tabular-nums">
      <dt className="text-stone-600">Subtotal</dt>
      <dd className="text-right">{formatCents(totals.subtotalCents)}</dd>
      <dt className="text-stone-600">Shipping</dt>
      <dd className="text-right">
        {totals.shippingCents === 0
          ? "Free"
          : formatCents(totals.shippingCents)}
      </dd>
      <dt className="mt-2 border-t border-stone-200 pt-3 text-lg font-bold">
        Total
      </dt>
      <dd className="mt-2 border-t border-stone-200 pt-3 text-right text-lg font-bold">
        {formatCents(totals.totalCents)}
      </dd>
    </dl>
  );
}
