import pino from "pino";

/**
 * Keeps customer data out of the logs. Database errors can contain the values
 * of the failed row, and Prisma prints all query values in the middle of its
 * messages. So only the parts that are known to be safe are logged.
 */
export function serializeError(error: unknown) {
  if (!(error instanceof Error)) return { type: typeof error };
  return {
    type: error.name,
    code: "code" in error ? error.code : undefined,
    // The last line is the reason. The lines before it can hold the values.
    message: error.message.trim().split("\n").at(-1),
    // A stack starts with a copy of the message, so keep only the "at" lines.
    stack: error.stack
      ?.split("\n")
      .filter((line) => line.trimStart().startsWith("at "))
      .join("\n"),
  };
}

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  serializers: { err: serializeError },
});
