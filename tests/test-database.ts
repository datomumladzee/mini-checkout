import { execSync } from "node:child_process";

/** The tests delete all rows, so only a database named *_test is accepted. */
export function getTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error("TEST_DATABASE_URL is not set. Copy .env.example to .env.");
  }
  const databaseName = new URL(url).pathname.slice(1);
  if (!databaseName.endsWith("_test")) {
    throw new Error(
      `Refusing to run: "${databaseName}" does not look like a test database.`,
    );
  }
  return url;
}

/** Runs a Prisma command, such as "migrate deploy", on the test database. */
export function runPrisma(command: string) {
  execSync(`node_modules/.bin/prisma ${command}`, {
    env: { ...process.env, DATABASE_URL: getTestDatabaseUrl() },
    stdio: "pipe",
  });
}
