import type { Instrumentation } from "next";

/**
 * Next.js calls this for errors that nobody caught, for example when a page
 * cannot read the database. API routes log their own errors in errorResponse.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
) => {
  const { logger } = await import("@/server/logger");
  logger.error({ err: error, path: request.path }, "Page failed to render");
};
