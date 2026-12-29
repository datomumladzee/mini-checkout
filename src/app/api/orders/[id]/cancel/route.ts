import { errorResponse } from "@/app/api/http";
import { cancelOrder } from "@/server/orders";

export async function POST(
  _request: Request,
  { params }: RouteContext<"/api/orders/[id]/cancel">,
) {
  try {
    const { id } = await params;
    return Response.json(await cancelOrder(id));
  } catch (error) {
    return errorResponse(error);
  }
}
