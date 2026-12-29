import type { ReactNode } from "react";

/** A centered message with an action: empty, error and not-found states. */
export function MessagePage({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <div className="mt-2 mb-6 text-stone-600">{children}</div>
      {action}
    </div>
  );
}
