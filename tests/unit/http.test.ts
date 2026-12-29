import { expect, test } from "vitest";
import { errorResponse } from "@/app/api/http";
import { AppError } from "@/server/errors";

test("an expected error keeps its code, message and details", async () => {
  const response = errorResponse(
    new AppError("NOT_FOUND", "Product not found.", { productId: 7 }),
  );

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({
    error: {
      code: "NOT_FOUND",
      message: "Product not found.",
      details: { productId: 7 },
    },
  });
});

test("an unexpected error does not leak internal details", async () => {
  const response = errorResponse(new Error("connect failed: secret-host"));

  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({
    error: {
      code: "INTERNAL_ERROR",
      message: "Something went wrong. Please try again.",
    },
  });
});
