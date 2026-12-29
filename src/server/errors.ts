import type { ErrorCode } from "@/lib/types";

/**
 * An expected failure, with a message that is safe to show to the user.
 * It knows nothing about HTTP: the API layer turns the code into a status.
 */
export class AppError extends Error {
  constructor(
    readonly code: Exclude<ErrorCode, "INTERNAL_ERROR">,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}
