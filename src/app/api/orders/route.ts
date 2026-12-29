import { z } from "zod";
import { errorResponse, parseBody } from "@/app/api/http";
import { orderRequestSchema } from "@/lib/schemas";
import { AppError } from "@/server/errors";
import { createOrder } from "@/server/orders";

export async function POST(request: Request) {
  try {
    const key = z.uuid().safeParse(request.headers.get("Idempotency-Key"));
    if (!key.success) {
      throw new AppError(
        "INVALID_INPUT",
        "The Idempotency-Key header must be a UUID.",
      );
    }
    const orderRequest = await parseBody(request, orderRequestSchema);

    const { order, isNew } = await createOrder(orderRequest, key.data);
    return Response.json(order, { status: isNew ? 201 : 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
