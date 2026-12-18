// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { createHash } from "crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { readFileSync } from "fs";
import path from "path";
import { Pool } from "pg";

import * as schema from "./schema";

const client = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(client, { schema });
export default db;
export { schema };

export async function runMigrations() {
  const migrationsFolder = new URL("./migrations", import.meta.url).pathname;
  console.log("[Migrations] Folder:", migrationsFolder);

  const { rows: tableRows } = await client.query(
    `SELECT 1 FROM information_schema.tables
     WHERE table_schema = 'consent_management'
     AND table_name = 'consent_notices'
     LIMIT 1`,
  );
  const tablesExist = tableRows.length > 0;
  console.log("[Migrations] Tables exist:", tablesExist);

  if (tablesExist) {
    await seedDrizzleMigrationTable(migrationsFolder);
  } else {
    await client.query(`DELETE FROM drizzle.__drizzle_migrations`).catch(() => {});
    console.log("[Migrations] Cleared stale tracking entries");
  }

  const { rows: tracked } = await client.query(
    `SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at`,
  ).catch(() => ({ rows: [] }));
  console.log("[Migrations] Tracked migration count:", tracked.length);

  console.log("[Migrations] Running migrate()...");
  await migrate(db, { migrationsFolder });
  console.log("[Migrations] Completed successfully.");
}

async function seedDrizzleMigrationTable(migrationsFolder: string) {
  await client.query(`CREATE SCHEMA IF NOT EXISTS drizzle`);
  await client.query(`
    CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
      id        SERIAL PRIMARY KEY,
      hash      TEXT NOT NULL,
      created_at BIGINT
    )
  `);

  const { rows: existing } = await client.query(
    `SELECT 1 FROM drizzle.__drizzle_migrations LIMIT 1`,
  );
  if (existing.length > 0) return;

  const { rows: dbColumns } = await client.query(`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'consent_management' AND table_name = 'consent_notices'
  `);
  const existingColumns = new Set(dbColumns.map((r: any) => r.column_name));

  const journal = JSON.parse(
    readFileSync(path.join(migrationsFolder, "meta/_journal.json"), "utf8"),
  );

  for (const entry of journal.entries) {
    const sql = readFileSync(
      path.join(migrationsFolder, `${entry.tag}.sql`),
      "utf8",
    );

    const addedColumns = [...sql.matchAll(/ADD COLUMN "([^"]+)"/g)].map((m) => m[1]);
    const missingColumns = addedColumns.filter((col) => !existingColumns.has(col));
    if (missingColumns.length > 0) {
      console.log(`[Migrations] Skipping seed for ${entry.tag} (missing: ${missingColumns.join(", ")})`);
      continue;
    }

    const hash = createHash("sha256").update(sql).digest("hex");
    await client.query(
      `INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)`,
      [hash, entry.when],
    );
  }
}
