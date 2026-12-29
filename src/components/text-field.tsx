import type { ComponentProps } from "react";

export function TextField({
  label,
  name,
  error,
  ...inputProps
}: {
  label: string;
  name: string;
  error?: string;
} & ComponentProps<"input">) {
  const errorId = `${name}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-11 rounded-lg border border-stone-300 bg-white px-3 aria-invalid:border-red-600"
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
