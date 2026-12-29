import { expect, test, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { prisma } from "@/server/db";

test("reports ok when the database answers", async () => {
  const response = await GET();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok", database: "ok" });
});

test("answers 503 without internal details when the database is down", async () => {
  vi.spyOn(prisma, "$queryRaw").mockRejectedValueOnce(
    new Error("connect ECONNREFUSED db:5432"),
  );

  const response = await GET();

  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({
    status: "error",
    database: "unreachable",
  });
});
