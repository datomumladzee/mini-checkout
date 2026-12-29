"use client";

import { useEffect, useState } from "react";
import { ApiError, postJson } from "@/lib/api-client";
import type { CartLine } from "@/lib/schemas";
import type { CartQuote } from "@/lib/types";

type Result = {
  lines: CartLine[];
  attempt: number;
  quote: CartQuote | null;
  error: string | null;
};

/** Asks the server for current prices each time the cart changes. */
export function useCartQuote(lines: CartLine[] | null) {
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!lines || lines.length === 0) return;

    // Fast clicks start several requests. Cancelling the old ones makes sure a
    // late answer never replaces a newer one.
    const controller = new AbortController();
    postJson<CartQuote>(
      "/api/cart/quote",
      { items: lines },
      { signal: controller.signal },
    )
      .then((quote) => setResult({ lines, attempt, quote, error: null }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof ApiError ? error.message : "Something went wrong.";
        setResult({ lines, attempt, quote: null, error: message });
      });
    return () => controller.abort();
  }, [lines, attempt]);

  return {
    /** The last quote. It can be one step old while isUpdating is true. */
    quote: result?.quote ?? null,
    error: result?.error ?? null,
    isUpdating: result?.lines !== lines || result?.attempt !== attempt,
    retry: () => setAttempt((n) => n + 1),
  };
}
