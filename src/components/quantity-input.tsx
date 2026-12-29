"use client";

import { useState } from "react";
import { MAX_QUANTITY } from "@/lib/schemas";

const BUTTON =
  "size-11 text-lg text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:text-stone-300";

export function QuantityInput({
  productName,
  value,
  stock,
  onChange,
}: {
  productName: string;
  value: number;
  stock: number;
  onChange: (quantity: number) => void;
}) {
  // Holds the text while the user types, so the field can be empty for a
  // moment. The cart only changes when the user leaves the field.
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    const quantity = Number(draft);
    if (draft && Number.isInteger(quantity) && quantity >= 1) {
      onChange(quantity);
    }
    setDraft(null);
  }

  return (
    <div className="inline-flex items-center overflow-hidden rounded-lg border border-stone-300 bg-white">
      <button
        type="button"
        className={BUTTON}
        aria-label={`Decrease quantity of ${productName}`}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={`Quantity of ${productName}`}
        className="h-11 w-12 border-x border-stone-300 text-center tabular-nums"
        value={draft ?? value}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <button
        type="button"
        className={BUTTON}
        aria-label={`Increase quantity of ${productName}`}
        disabled={value >= Math.min(stock, MAX_QUANTITY)}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
