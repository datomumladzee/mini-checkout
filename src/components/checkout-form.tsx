"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { forgetCheckoutKey, getCheckoutKey } from "@/components/checkout-key";
import { TextField } from "@/components/text-field";
import { ApiError, postJson } from "@/lib/api-client";
import { customerSchema, type CartLine } from "@/lib/schemas";
import type { KeyReusedDetails, OrderDetails } from "@/lib/types";

type FieldErrors = { customerName?: string[]; customerEmail?: string[] };

export function CheckoutForm({
  lines,
  canOrder,
  onPlaced,
  onItemProblem,
}: {
  lines: CartLine[];
  canOrder: boolean;
  onPlaced: (order: OrderDetails) => void;
  onItemProblem: () => void;
}) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const customer = customerSchema.safeParse(
      Object.fromEntries(new FormData(form)),
    );
    if (!customer.success) {
      const errors = z.flattenError(customer.error).fieldErrors;
      setFieldErrors(errors);
      const firstInvalid = errors.customerName
        ? "customerName"
        : "customerEmail";
      form.querySelector<HTMLInputElement>(`[name=${firstInvalid}]`)?.focus();
      return;
    }

    setFieldErrors({});
    setFailure(null);
    setIsSending(true);
    try {
      const order = await postJson<OrderDetails>(
        "/api/orders",
        { ...customer.data, items: lines },
        { headers: { "Idempotency-Key": getCheckoutKey() } },
      );
      forgetCheckoutKey();
      // The button stays disabled until the next page is open.
      onPlaced(order);
    } catch (error) {
      const failure =
        error instanceof ApiError
          ? error
          : new ApiError("INTERNAL_ERROR", "Something went wrong.");
      setFailure(failure);
      setIsSending(false);
      if (isItemProblem(failure)) onItemProblem();
    }
  }

  return (
    // noValidate: we show our own messages, from the same rules as the server.
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <TextField
        label="Full name"
        name="customerName"
        autoComplete="name"
        error={fieldErrors.customerName?.[0]}
      />
      <TextField
        label="Email"
        name="customerEmail"
        type="email"
        autoComplete="email"
        error={fieldErrors.customerEmail?.[0]}
      />
      {failure && <Failure failure={failure} />}
      <button
        type="submit"
        className="button-primary"
        disabled={!canOrder || isSending}
      >
        {isSending ? "Placing your order…" : "Place order"}
      </button>
    </form>
  );
}

function isItemProblem({ code }: ApiError) {
  return code === "OUT_OF_STOCK" || code === "NOT_FOUND";
}

function Failure({ failure }: { failure: ApiError }) {
  const mayHaveWorked =
    failure.code === "NETWORK_ERROR" || failure.code === "INTERNAL_ERROR";

  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
    >
      <p className="font-medium">{failure.message}</p>
      {isItemProblem(failure) && (
        <p className="mt-1">
          Nothing was ordered.{" "}
          <a href="#items" className="underline underline-offset-2">
            Change your items
          </a>{" "}
          and place the order again.
        </p>
      )}
      {mayHaveWorked && (
        <p className="mt-1">Trying again is safe: you will not order twice.</p>
      )}
      {failure.code === "IDEMPOTENCY_KEY_REUSED" && (
        <div className="mt-3 flex flex-wrap gap-3">
          <Link
            href={`/orders/${(failure.details as KeyReusedDetails).orderId}`}
            className="button-secondary"
          >
            View that order
          </Link>
          {/* A new key means a new order. The click then submits the form. */}
          <button
            type="submit"
            className="button-secondary"
            onClick={forgetCheckoutKey}
          >
            Order this too
          </button>
        </div>
      )}
    </div>
  );
}
