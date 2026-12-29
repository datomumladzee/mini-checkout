import { prisma } from "@/server/db";
import { logger } from "@/server/logger";

export const dynamic = "force-dynamic";

/** For Docker and load balancers: can this server do useful work right now? */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", database: "ok" });
  } catch (error) {
    logger.error({ err: error }, "Health check failed");
    return Response.json(
      { status: "error", database: "unreachable" },
      { status: 503 },
    );
  }
}
