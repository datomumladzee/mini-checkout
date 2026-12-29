import pino from "pino";

// Database errors can carry the values of the failed row, including the
// customer's name and email. Only these fields are safe to log, so the error's
// other properties and its cause are left out.
function serializeError(error: unknown) {
  if (!(error instanceof Error)) return { type: typeof error };
  return {
    type: error.name,
    code: "code" in error ? error.code : undefined,
    message: error.message,
    stack: error.stack,
  };
}

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  serializers: { err: serializeError },
});
