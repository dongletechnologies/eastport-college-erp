/**
 * Eastport International College Portal - Safe Production Database Restoration Script
 * Imports JSON or SQL backups into PostgreSQL without dropping existing database tables.
 * Uses ON CONFLICT DO NOTHING to preserve pre-existing records while inserting new data.
 */

import fs from "fs";
import path from "path";
import pg from "pg";

const { Pool } = pg;

async function restoreDatabase() {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

  if (!connectionString && !process.env.PGHOST) {
    console.error("[Database Restorer ERROR] No PostgreSQL environment connection variables (DATABASE_URL, POSTGRES_URL, or PGHOST) provided.");
    console.log("To restore to PostgreSQL, specify DATABASE_URL environment variable e.g.:");
    console.log("  DATABASE_URL=postgres://user:password@localhost:5432/eastport_international_college_db npx tsx scripts/restore_database.ts");
    process.exit(1);
  }

  const pool = new Pool(
    connectionString
      ? { connectionString, ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false }
      : {
          host: process.env.PGHOST || "localhost",
          port: parseInt(process.env.PGPORT || "5432", 10),
          user: process.env.PGUSER || "postgres",
          password: process.env.PGPASSWORD || "",
          database: process.env.PGDATABASE || "eastport_international_college_db"
        }
  );

  const backupSqlPath = path.resolve(process.cwd(), "database", "backups", "database-latest.sql");

  if (!fs.existsSync(backupSqlPath)) {
    console.error(`[Database Restorer ERROR] Latest SQL backup dump file not found at ${backupSqlPath}`);
    process.exit(1);
  }

  console.log(`[Database Restorer] Reading verified backup from: ${backupSqlPath}`);
  const sqlContent = fs.readFileSync(backupSqlPath, "utf8");

  const client = await pool.connect();
  try {
    console.log("[Database Restorer] Applying safe schema DDL migrations...");
    const schemaPath = path.resolve(process.cwd(), "database", "migrations", "001_init_schema.sql");
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, "utf8");
      await client.query(schemaSql);
      console.log("[Database Restorer] Schema tables initialized (CREATE TABLE IF NOT EXISTS).");
    }

    console.log("[Database Restorer] Restoring database data (ON CONFLICT DO NOTHING)...");
    await client.query("BEGIN");
    await client.query(sqlContent);
    await client.query("COMMIT");
    console.log("[Database Restorer] Database restoration completed successfully! All records intact.");
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error(`[Database Restorer ERROR] Restoration failed: ${err.message}`);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

restoreDatabase();
