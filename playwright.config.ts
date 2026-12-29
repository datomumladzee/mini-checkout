import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";
import { getTestDatabaseUrl } from "./tests/test-database";

config({ quiet: true });
// The server below and the global setup both inherit this. The browser test
// places orders, so it must never use the development database.
process.env.DATABASE_URL = getTestDatabaseUrl();

// Not 3000: a development server on that port would use the wrong database.
const PORT = 3001;

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    // CI has already built the app in an earlier step.
    command: `${process.env.CI ? "" : "npm run build && "}npm start -- --port ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    timeout: 120_000,
  },
});
