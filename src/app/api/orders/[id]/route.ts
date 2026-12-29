import { errorResponse } from "@/app/api/http";
import { AppError } from "@/server/errors";
import { getOrder } from "@/server/orders";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/orders/[id]">,
) {
  try {
    const { id } = await params;
    const order = await getOrder(id);
    if (!order) throw new AppError("NOT_FOUND", "This order does not exist.");

    // Contains a name and an email, so no browser or proxy may keep a copy.
    return Response.json(order, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
