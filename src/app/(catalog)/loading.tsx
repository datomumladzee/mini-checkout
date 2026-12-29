export default function CatalogLoading() {
  return (
    <div role="status">
      <span className="sr-only">Loading products…</span>
      <div className="mb-6 h-9 w-40 animate-pulse rounded bg-stone-200" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="h-80 animate-pulse rounded-xl bg-stone-200"
          />
        ))}
      </div>
    </div>
  );
}
