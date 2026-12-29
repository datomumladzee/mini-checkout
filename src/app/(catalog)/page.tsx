import { MessagePage } from "@/components/message-page";
import { ProductCard } from "@/components/product-card";
import { formatCents } from "@/lib/money";
import { FREE_SHIPPING_FROM_CENTS } from "@/server/pricing";
import { listProducts } from "@/server/products";

// Shows live stock, so it is rendered for every request. This also means the
// production build does not need a database.
export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const products = await listProducts();

  if (products.length === 0) {
    return (
      <MessagePage title="No products yet">
        <p>The catalog is empty. Please come back later.</p>
      </MessagePage>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Products
      </h1>
      <p className="mt-1 mb-6 text-stone-600">
        Free shipping on orders of {formatCents(FREE_SHIPPING_FROM_CENTS)} or
        more.
      </p>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </>
  );
}
