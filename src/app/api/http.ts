import type { ApiErrorBody, ErrorCode } from "@/lib/types";
import { AppError } from "@/server/errors";
import { logger } from "@/server/logger";

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  NOT_FOUND: 404,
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
