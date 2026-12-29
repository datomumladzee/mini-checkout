import { runPrisma } from "../test-database";

/** Every run starts with the same products and full stock. */
export default function globalSetup() {
  runPrisma("migrate deploy");
  runPrisma("db execute --file tests/e2e/reset.sql");
  runPrisma("db seed");
}
