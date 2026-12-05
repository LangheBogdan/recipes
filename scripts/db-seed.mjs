import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_DB_PATH,
  DEFAULT_SCHEMA_PATH,
  DEFAULT_SEED_PATH,
} from "./db.mjs";

export function seedDatabase({
  dbPath = DEFAULT_DB_PATH,
  schemaPath = DEFAULT_SCHEMA_PATH,
  seedPath = DEFAULT_SEED_PATH,
} = {}) {
  mkdirSync(path.dirname(dbPath), { recursive: true });
  if (existsSync(dbPath)) {
    rmSync(dbPath, { force: true });
  }

  const schemaSql = readFileSync(schemaPath, "utf8");
  const seedSql = readFileSync(seedPath, "utf8");

  const db = new DatabaseSync(dbPath);
  try {
    db.exec(schemaSql);
    db.exec(seedSql);
  } finally {
    db.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  seedDatabase();
  console.log(`Seeded ${DEFAULT_DB_PATH} from ${DEFAULT_SCHEMA_PATH} and ${DEFAULT_SEED_PATH}`);
}
