/**
 * Runs the API tests in their own database schema, created from the real
 * migrations and dropped afterwards, so existing data is never touched.
 * Usage: pnpm test
 */
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const SCHEMA = "api_test";

const url = new URL(process.env.DATABASE_URL ?? "");

if (!["localhost", "127.0.0.1"].includes(url.hostname)) {
  console.error(`Refusing to run tests against ${url.hostname}.`);
  process.exit(1);
}

url.searchParams.set("schema", SCHEMA);

const env = { ...process.env, DATABASE_URL: url.toString(), NODE_ENV: "test" };
const run = (args: string[]) =>
  spawnSync(process.execPath, args, { env, stdio: "inherit" }).status ?? 1;

async function dropSchema() {
  const prisma = new PrismaClient({ datasourceUrl: url.toString() });

  await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${SCHEMA}" CASCADE`);
  await prisma.$disconnect();
}

async function main() {
  await dropSchema();

  let status = run([
    require.resolve("prisma/build/index.js"),
    "migrate",
    "deploy",
  ]);

  if (status === 0) {
    status = run([
      "--require",
      "tsx/cjs",
      "--require",
      "tsconfig-paths/register",
      "--test",
      "--test-reporter=spec",
      // They share one database.
      "--test-concurrency=1",
      "test/country-access.test.ts",
      "test/notifications.test.ts",
      "test/logger.test.ts",
    ]);
  }

  await dropSchema();
  process.exit(status);
}

void main();
