import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CancelOrderButton } from "@/components/cancel-order-button";
import { TotalsList } from "@/components/totals-list";
import { formatCents } from "@/lib/money";
import { getOrder } from "@/server/orders";

export const metadata: Metadata = {
  title: "Your order",
  // The page shows personal data, so search engines must not list it.
  robots: { index: false },
};

export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function OrderPage({ params }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const isCancelled = order.status === "CANCELLED";

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {isCancelled ? "Order cancelled" : "Order confirmed"}
      </h1>
      <p className="mt-2 mb-6 text-stone-600">
        {isCancelled
          ? "This order was cancelled. Nothing will be delivered."
          : `Thank you, ${order.customerName}. Save this page's link to find your order again.`}
      </p>

      <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-stone-600">Order number</dt>
          <dd className="break-all">{order.id}</dd>
          <dt className="text-stone-600">Placed on</dt>
          <dd>{dateFormat.format(new Date(order.createdAt))} UTC</dd>
          <dt className="text-stone-600">Email</dt>
          <dd className="break-all">{order.customerEmail}</dd>
        </dl>

        <h2 className="mt-6 border-t border-stone-200 pt-5 font-semibold">
          Items
        </h2>
        <ul className="mb-5 divide-y divide-stone-100">
          {order.items.map((item) => (
            <li
              key={item.productId}
              className="flex justify-between gap-4 py-3 tabular-nums"
            >
              <div>
                <p>{item.productName}</p>
                <p className="text-sm text-stone-600">
                  {item.quantity} × {formatCents(item.unitPriceCents)}
                </p>
              </div>
              <p>{formatCents(item.lineTotalCents)}</p>
            </li>
          ))}
        </ul>
        <div className="border-t border-stone-200 pt-5">
          <TotalsList totals={order.totals} />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-start gap-3">
        <Link href="/" className="button-primary">
          Continue shopping
        </Link>
        {!isCancelled && <CancelOrderButton orderId={order.id} />}
      </div>
    </div>
  );
}
