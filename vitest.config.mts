import { config } from "dotenv";
import { defineConfig } from "vitest/config";

config({ quiet: true });

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    env: { LOG_LEVEL: "silent" },
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["tests/unit/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: "tests/integration/global-setup.ts",
          // The app reads DATABASE_URL. Here it always points to the test
          // database, never to the development one.
          env: { DATABASE_URL: process.env.TEST_DATABASE_URL ?? "" },
          // All files share one database, so they must run one at a time.
          fileParallelism: false,
        },
      },
    ],
  },
});
