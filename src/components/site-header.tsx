import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="text-brand text-lg font-bold tracking-tight">
          Mini Checkout
        </Link>
      </div>
    </header>
  );
}
