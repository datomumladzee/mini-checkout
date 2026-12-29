import { errorResponse, parseBody } from "@/app/api/http";
import { quoteRequestSchema } from "@/lib/schemas";
import { quoteCart } from "@/server/cart";

export async function POST(request: Request) {
  try {
    const { items } = await parseBody(request, quoteRequestSchema);
    return Response.json(await quoteCart(items));
  } catch (error) {
    return errorResponse(error);
  }
}
