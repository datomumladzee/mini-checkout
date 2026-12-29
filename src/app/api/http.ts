import type { z } from "zod";
import type { ApiErrorBody, ErrorCode } from "@/lib/types";
import { AppError } from "@/server/errors";
import { logger } from "@/server/logger";

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  NOT_FOUND: 404,
  OUT_OF_STOCK: 409,
  IDEMPOTENCY_KEY_REUSED: 409,
  INVALID_ORDER_STATUS: 409,
  INTERNAL_ERROR: 500,
};

/** Turns any thrown value into the one error format the API uses. */
export function errorResponse(error: unknown): Response {
  if (error instanceof AppError) {
    const { code, message, details } = error;
    return Response.json(
      { error: { code, message, details } } satisfies ApiErrorBody,
      {
        status: STATUS_BY_CODE[code],
      },
    );
  }

  // The real reason goes to the log only. The client gets a generic message.
  logger.error({ err: error }, "Unexpected error");
  return Response.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
      },
    } satisfies ApiErrorBody,
    { status: STATUS_BY_CODE.INTERNAL_ERROR },
  );
}

/** Reads a JSON body and checks it, or throws INVALID_INPUT with the reasons. */
export async function parseBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new AppError("INVALID_INPUT", "The request body is not valid JSON.");
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError(
      "INVALID_INPUT",
      "Some of the data is not valid.",
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }
  return result.data;
}
