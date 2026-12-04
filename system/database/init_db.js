#!/usr/bin/env node
/**
 * Eastport International College - Unified Database Initializer
 * Runs schema migrations and seeds for PostgreSQL / VPS Production
 * Supports cross-platform execution (Linux, macOS, Windows)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root or current working dir
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env.production') });

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

const poolConfig = connectionString
  ? {
      connectionString,
      ssl: process.env.NODE_ENV === 'production' && !connectionString.includes('localhost')
        ? { rejectUnauthorized: false }
        : false
    }
  : {
      host: process.env.PGHOST || '127.0.0.1',
      port: parseInt(process.env.PGPORT || '5432', 10),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || 'postgres',
      database: process.env.PGDATABASE || 'eastport_erp',
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    };

async function runDatabaseInit() {
  console.log('\n======================================================');
  console.log('🏛️  EASTPORT INTERNATIONAL COLLEGE - VPS DATABASE INIT');
  console.log('======================================================\n');
  console.log(`📡 Connecting to PostgreSQL Target: ${connectionString ? connectionString.replace(/:[^:@]+@/, ':****@') : `${poolConfig.user}@${poolConfig.host}:${poolConfig.port}/${poolConfig.database}`}`);

  const pool = new Pool(poolConfig);

  try {
    const client = await pool.connect();
    console.log(' Connection to PostgreSQL server successful!\n');

    const schemaPath = path.resolve(__dirname, 'schema.sql');
    const seedsPath = path.resolve(__dirname, 'seeds.sql');

    if (fs.existsSync(schemaPath)) {
      console.log(' Executing Schema Migration (system/database/schema.sql)...');
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await client.query(schemaSql);
      console.log(' Schema tables, indexes, and constraints successfully created.');
    } else {
      console.warn('⚠️  Warning: schema.sql not found at', schemaPath);
    }

    const forceSeed = process.argv.includes('--force-seed-production');
    let hasLiveProductionData = false;
    try {
      const checkRes = await client.query(`SELECT COUNT(*) AS cnt FROM app_data_stores WHERE key IN ('students', 'fee_bills', 'fee_receipts')`);
      hasLiveProductionData = Number(checkRes.rows[0]?.cnt || 0) > 0;
    } catch {}

    if (fs.existsSync(seedsPath)) {
      if (hasLiveProductionData && !forceSeed) {
        console.log(' 🛡️  [Production Data Guard] Live data already exists in app_data_stores — skipping seeds.sql to keep production data untouched.');
      } else {
        console.log(' Populating Initial Seed Data (system/database/seeds.sql)...');
        const seedsSql = fs.readFileSync(seedsPath, 'utf8');
        await client.query(seedsSql);
        console.log(' Seed records (Admin, Schools, Courses, Voteheads, Hostels) loaded.');
      }
    } else {
      console.warn('⚠️  Warning: seeds.sql not found at', seedsPath);
    }

    // Reconcile students with missing admission_date
    await client.query(`
      UPDATE students
      SET admission_date = CASE 
        WHEN admission_no LIKE '%/026%' OR admission_no LIKE '%/26%' THEN '2026-01-12'::date
        ELSE '2025-01-13'::date
      END
      WHERE admission_date IS NULL;
    `);

    // Verify key tables
    const tableCheck = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    console.log('\n Verified Database Tables in Production:');
    tableCheck.rows.forEach((row, i) => {
      console.log(`   ${(i + 1).toString().padStart(2, ' ')}. ${row.table_name}`);
    });

    // Check count of user accounts & courses
    const usersCount = await client.query('SELECT COUNT(*) FROM user_accounts;');
    const coursesCount = await client.query('SELECT COUNT(*) FROM eastport_courses;');
    const voteheadsCount = await client.query('SELECT COUNT(*) FROM voteheads;');

    console.log('\n📊 Database Summary:');
    console.log(`   • Total Tables: ${tableCheck.rows.length}`);
    console.log(`   • User Accounts: ${usersCount.rows[0].count}`);
    console.log(`   • Courses Loaded: ${coursesCount.rows[0].count}`);
    console.log(`   • Voteheads Active: ${voteheadsCount.rows[0].count}`);

    client.release();
    await pool.end();

    console.log('\n VPS Database Initialization Completed Successfully!');
    console.log('======================================================\n');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Database Initialization Failed:');
    console.error(err.message);
    console.log('\n💡 VPS Troubleshooting Tips:');
    console.log('1. Ensure PostgreSQL is running on the VPS: sudo systemctl status postgresql');
    console.log('2. Verify the DATABASE_URL in your .env / .env.production file');
    console.log('3. Run bash system/database/init_db.sh to automatically create user & database');
    console.log('======================================================\n');
    process.exit(1);
  }
}

runDatabaseInit();
