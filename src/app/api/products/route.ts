import { errorResponse } from "@/app/api/http";
import { listProducts } from "@/server/products";

// Stock changes all the time, so this must never be answered at build time.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json({ products: await listProducts() });
  } catch (error) {
    return errorResponse(error);
  }
}
