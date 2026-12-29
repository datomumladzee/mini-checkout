import type { ApiErrorBody, ErrorCode } from "@/lib/types";

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | "NETWORK_ERROR",
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** POSTs JSON to our own API. Every failure becomes an ApiError. */
export async function postJson<T>(
  url: string,
  body: unknown,
  options: { headers?: Record<string, string>; signal?: AbortSignal } = {},
): Promise<T> {
  let response: Response;
  let data: unknown;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...options.headers },
      body: JSON.stringify(body),
      signal: options.signal,
    });
    data = await response.json();
  } catch {
    // No connection, or an answer that is not JSON, such as a proxy error page.
    throw new ApiError(
      "NETWORK_ERROR",
      "We could not reach the shop. Check your connection and try again.",
    );
  }

  if (!response.ok) {
    const { error } = data as ApiErrorBody;
    throw new ApiError(error.code, error.message, error.details);
  }
  return data as T;
}
