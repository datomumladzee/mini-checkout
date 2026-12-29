import { runPrisma } from "../test-database";

/** Runs once before all integration tests: brings the test database up to date. */
export default function setup() {
  runPrisma("migrate deploy");
}
