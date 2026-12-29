import type { ReactNode } from "react";

/** Always next to a text that says the same, so screen readers skip it. */
function Icon({ size, children }: { size: number; children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export function CartIcon() {
  return (
    <Icon size={20}>
      <path d="M2 3h3l2.6 12.4a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L21 7H6" />
      <circle cx="10" cy="20.5" r="1" />
      <circle cx="17" cy="20.5" r="1" />
    </Icon>
  );
}

export function WarningIcon() {
  return (
    <Icon size={14}>
      <path d="M12 3 2 20h20L12 3Z" />
      <path d="M12 10v4M12 17v.01" />
    </Icon>
  );
}

export function BlockedIcon() {
  return (
    <Icon size={14}>
      <circle cx="12" cy="12" r="9" />
      <path d="m6 6 12 12" />
    </Icon>
  );
}
