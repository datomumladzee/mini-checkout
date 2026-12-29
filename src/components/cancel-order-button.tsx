"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ApiError, postJson } from "@/lib/api-client";
import type { OrderDetails } from "@/lib/types";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function cancelOrder() {
    dialogRef.current?.close();
    setError(null);
    startTransition(async () => {
      try {
        await postJson<OrderDetails>(`/api/orders/${orderId}/cancel`, {});
      } catch (error) {
        const alreadyCancelled =
          error instanceof ApiError && error.code === "INVALID_ORDER_STATUS";
        // Cancelled in another tab: the page only has to show the new status.
        if (!alreadyCancelled) {
          setError(
            error instanceof ApiError ? error.message : "Something went wrong.",
          );
          return;
        }
      }
      // The page is rendered on the server, so ask for it again.
      router.refresh();
    });
  }

  return (
    <div>
      <button
        type="button"
        className="button-secondary"
        disabled={isPending}
        onClick={() => dialogRef.current?.showModal()}
      >
        {isPending ? "Cancelling…" : "Cancel order"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="cancel-heading"
        className="m-auto w-full max-w-sm rounded-xl p-6 backdrop:bg-black/40"
      >
        <h2 id="cancel-heading" className="text-lg font-semibold">
          Cancel this order?
        </h2>
        <p className="mt-1 mb-5 text-sm text-stone-600">
          This cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="button-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            Keep order
          </button>
          <button
            type="button"
            className="button-primary"
            onClick={cancelOrder}
          >
            Yes, cancel it
          </button>
        </div>
      </dialog>
    </div>
  );
}
