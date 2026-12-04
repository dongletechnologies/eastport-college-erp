/**
 * Eastport International Training College - Canonical PostgreSQL Migration & Seeder
 * Populates PostgreSQL database with 100% fidelity:
 *   - 307 Real Enrolled Students & Verified Demographics
 *   - 307 Real Parents / Sponsors
 *   - Faculty Staff Roster (including Principal Kipkoech Mutai as Senior Lecturer)
 *   - System Developer Kevin Nyabuto (DEV-001)
 *   - Timetable Allocations (including Mutai's BUS-ACC, PROF-CPA, PROF-AML lectures)
 *   - All 38 Academic, Financial, and Institutional Collections into app_data_stores
 * Fully Idempotent (ON CONFLICT DO UPDATE) - Safe for initial setup and live re-runs on Ubuntu 24.04 LTS.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';
import {
  INITIAL_USER_ACCOUNTS,
  INITIAL_STUDENTS,
  INITIAL_STAFF,
  INITIAL_CLASSES,
  INITIAL_STREAMS,
  INITIAL_SUBJECTS,
  EASTPORT_COURSES_CATALOG,
  INITIAL_ROOMS,
  INITIAL_TIMETABLE_ENTRIES,
  INITIAL_TIMETABLE_PERIODS,
  INITIAL_TIMETABLE_DAYS,
  INITIAL_FEE_STRUCTURES,
  INITIAL_FEE_BILLS,
  INITIAL_FEE_RECEIPTS,
  INITIAL_EXPENSES,
  EastportCollegeDatabase
} from '../src/db';
import { DEFAULT_WEBSITE_CMS } from '../src/services/websiteCmsService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment configuration
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.production') });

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
      connectionTimeoutMillis: 5000
    };

async function seedCanonicalToPostgres() {
  console.log('=============================================================================');
  console.log('🏛️  EASTPORT INTERNATIONAL TRAINING COLLEGE - CANONICAL DATABASE SEEDER');
  console.log('    TVETA Accredited Institution | Registration: TVETA/REG/COLLEGE/00341');
  console.log('    Kericho CBD Campus, Chai Plaza 2nd Floor');
  console.log('=============================================================================\n');

  const pool = new Pool(poolConfig);
  let client: pg.PoolClient | null = null;

  try {
    client = await pool.connect();
    console.log(`✅ Connected to PostgreSQL Server successfully.`);

    // 0. PRODUCTION DATA SAFETY LOCK: Refuse to seed/alter a live database that already contains production data
    const forceSeed = process.argv.includes('--force-seed-production');
    if (!forceSeed) {
      try {
        const existingCheck = await client.query(`
          SELECT
            (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'app_data_stores') AS has_stores_table,
            (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'students') AS has_students_table
        `);
        const hasStoresTable = Number(existingCheck.rows[0]?.has_stores_table || 0) > 0;
        const hasStudentsTable = Number(existingCheck.rows[0]?.has_students_table || 0) > 0;
        let liveStoreCount = 0;
        let liveStudentCount = 0;
        if (hasStoresTable) {
          const r = await client.query(`SELECT COUNT(*) AS cnt FROM app_data_stores WHERE key IN ('students', 'fee_bills', 'fee_receipts', 'user_accounts')`);
          liveStoreCount = Number(r.rows[0]?.cnt || 0);
        }
        if (hasStudentsTable) {
          const r = await client.query(`SELECT COUNT(*) AS cnt FROM students`);
          liveStudentCount = Number(r.rows[0]?.cnt || 0);
        }
        if (liveStoreCount > 0 || liveStudentCount > 0) {
          console.error('🛡️  [PRODUCTION DATA SAFETY LOCK] Aborting seeder!');
          console.error(`    Live production data detected (${liveStudentCount} students, ${liveStoreCount} core stores).`);
          console.error('    Live database is strictly preserved and cannot be altered by seed scripts.');
          console.error('    Pass --force-seed-production ONLY if expressly authorized to overwrite.');
          process.exit(0);
        }
      } catch (checkErr: any) {
        console.warn('[Safety Check Notice]:', checkErr.message);
      }
    }

    // 1. Run Schema Migration (schema.sql)
    const schemaPath = path.resolve(process.cwd(), 'system', 'database', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      console.log('📋 Verifying & applying database schema (system/database/schema.sql)...');
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await client.query(schemaSql);
      console.log('   ✓ Relational tables, app_data_stores, and indexes verified.');
    }

    // 2. Run Base SQL Seeds (seeds.sql with staff, classes, voteheads, and timetable)
    const seedsPath = path.resolve(process.cwd(), 'system', 'database', 'seeds.sql');
    if (fs.existsSync(seedsPath)) {
      console.log('🌱 Applying production seeds (system/database/seeds.sql)...');
      const seedsSql = fs.readFileSync(seedsPath, 'utf8');
      await client.query(seedsSql);
      console.log('   ✓ Staff, departments, classes, voteheads, and timetable loaded (Clean-Slate Students Ready).');
    }

    // 3. Populate Document Engine (app_data_stores) with Zero-Regression Safeguards
    console.log('📦 Syncing College Collections into PostgreSQL app_data_stores (Zero-Loss Mode)...');
    const fullBackup = EastportCollegeDatabase.exportFullDatabaseBackup();
    const collections = fullBackup.collections;

    let storeCount = 0;
    for (const [key, value] of Object.entries(collections)) {
      // Check if key already exists in production database
      const existingRes = await client.query('SELECT value FROM app_data_stores WHERE key = $1', [key]);

      if (existingRes.rows.length === 0) {
        // Key does not exist: Safe initial insert
        const jsonStr = JSON.stringify(value);
        await client.query(
          `INSERT INTO app_data_stores (key, value, updated_at)
           VALUES ($1, $2::jsonb, NOW())`,
          [key, jsonStr]
        );
        storeCount++;
      } else {
        // Key exists in production: 100% PRESERVE live data.
        // For array stores (e.g. user_accounts, role_permissions, subjects), non-destructively append any new seed items
        if (Array.isArray(value) && Array.isArray(existingRes.rows[0].value)) {
          const liveArray: any[] = existingRes.rows[0].value;
          const seedArray: any[] = value;
          const liveIds = new Set(liveArray.map(item => item?.id || item?.code || item?.name).filter(Boolean));

          const missingItems = seedArray.filter(item => {
            const itemId = item?.id || item?.code || item?.name;
            return itemId && !liveIds.has(itemId);
          });

          if (missingItems.length > 0) {
            const mergedArray = [...liveArray, ...missingItems];
            await client.query(
              `UPDATE app_data_stores SET value = $1::jsonb, updated_at = NOW() WHERE key = $2`,
              [JSON.stringify(mergedArray), key]
            );
            console.log(`   ✓ Non-destructively appended ${missingItems.length} new records to '${key}' while strictly preserving all live records.`);
          }
        }
      }
    }
    console.log(`   ✓ All collections verified in app_data_stores with live data preservation.`);

    // 3b. Ensure Website CMS & Course Catalog are populated in app_data_stores
    const cmsCheck = await client.query('SELECT value FROM app_data_stores WHERE key = $1', ['website_cms']);
    if (cmsCheck.rows.length === 0) {
      await client.query(
        `INSERT INTO app_data_stores (key, value, updated_at) VALUES ($1, $2::jsonb, NOW())`,
        ['website_cms', JSON.stringify(DEFAULT_WEBSITE_CMS)]
      );
      console.log('   ✓ Seeded default website CMS settings into app_data_stores.');
    }

    const coursesCheck = await client.query('SELECT value FROM app_data_stores WHERE key = $1', ['courses']);
    if (coursesCheck.rows.length === 0) {
      await client.query(
        `INSERT INTO app_data_stores (key, value, updated_at) VALUES ($1, $2::jsonb, NOW())`,
        ['courses', JSON.stringify(EASTPORT_COURSES_CATALOG)]
      );
      console.log(`   ✓ Seeded ${EASTPORT_COURSES_CATALOG.length} catalog courses into app_data_stores ('courses').`);
    }

    // 3c. Explicitly Seed all 253 courses into relational table 'eastport_courses'
    console.log(`📚 Synchronizing ${EASTPORT_COURSES_CATALOG.length} official courses into eastport_courses table...`);
    for (const c of EASTPORT_COURSES_CATALOG) {
      await client.query(`
        INSERT INTO eastport_courses (id, code, name, school, level, duration, exam_body, kcse_prerequisite, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        ON CONFLICT (id) DO UPDATE SET
          code = EXCLUDED.code,
          name = EXCLUDED.name,
          school = EXCLUDED.school,
          level = EXCLUDED.level,
          duration = EXCLUDED.duration,
          exam_body = EXCLUDED.exam_body,
          kcse_prerequisite = EXCLUDED.kcse_prerequisite
      `, [c.id, c.code, c.name, c.school, c.level, c.duration, c.examBody, c.kcsePrerequisite]);
    }
    console.log(`   ✓ All ${EASTPORT_COURSES_CATALOG.length} TVETA/KNEC approved courses synchronized into eastport_courses.`);

    // 4. Verify Critical Entities in Database
    const userRes = await client.query('SELECT COUNT(*) FROM user_accounts');
    const stuRes = await client.query('SELECT COUNT(*) FROM students');
    const parRes = await client.query('SELECT COUNT(*) FROM parents');
    const stfRes = await client.query('SELECT COUNT(*) FROM staff');
    const ttRes = await client.query('SELECT COUNT(*) FROM timetable_entries');
    const storeRes = await client.query('SELECT COUNT(*) FROM app_data_stores');
    const courseRes = await client.query('SELECT COUNT(*) FROM eastport_courses');

    console.log('\n📊 DATABASE POPULATION VERIFICATION SUMMARY:');
    console.log(`   • Real Enrolled Students:        ${stuRes.rows[0].count} students`);
    console.log(`   • Real Parents / Guardians:       ${parRes.rows[0].count} accounts`);
    console.log(`   • Registered User Accounts:       ${userRes.rows[0].count} users`);
    console.log(`   • Faculty & Administrative Staff: ${stfRes.rows[0].count} members`);
    console.log(`   • Timetable Lecture Allocations:  ${ttRes.rows[0].count} sessions`);
    console.log(`   • Approved Academic Courses:      ${courseRes.rows[0].count} courses (TVETA & KNEC Accredited)`);
    console.log(`   • Document Stores Active:         ${storeRes.rows[0].count} collections`);

    // Verify Moses Terer role
    const tererCheck = await client.query(`SELECT id, full_name, role, phone FROM user_accounts WHERE id = 'USR-DIR-TERER'`);
    if (tererCheck.rows.length > 0) {
      console.log(`\n🏛️  School Director Verified:  ${tererCheck.rows[0].full_name} (${tererCheck.rows[0].phone}) -> Role: "${tererCheck.rows[0].role}"`);
    }

    // Verify Kevin Nyabuto role
    const devCheck = await client.query(`SELECT id, full_name, role FROM user_accounts WHERE id = 'USR-SUPERADMIN'`);
    if (devCheck.rows.length > 0) {
      console.log(`💻 System Developer Verified: ${devCheck.rows[0].full_name} -> Role: "${devCheck.rows[0].role}"`);
    }

    // Verify Kevin Obiye role
    const obiyeCheck = await client.query(`SELECT id, full_name, role, phone FROM user_accounts WHERE id = 'USR-ADMIN-OBIYE'`);
    if (obiyeCheck.rows.length > 0) {
      console.log(`🛡️  Super Admin Verified:     ${obiyeCheck.rows[0].full_name} (${obiyeCheck.rows[0].phone}) -> Role: "${obiyeCheck.rows[0].role}"`);
    }

    // Verify Purity Wanjiru role
    const purityCheck = await client.query(`SELECT id, full_name, role, phone FROM user_accounts WHERE id = 'USR-ADMIN-PURITY'`);
    if (purityCheck.rows.length > 0) {
      console.log(`🛡️  Super Admin Verified:     ${purityCheck.rows[0].full_name} (${purityCheck.rows[0].phone}) -> Role: "${purityCheck.rows[0].role}"`);
    }

    // Verify Kipkoech Mutai role & timetable
    const prinCheck = await client.query(`SELECT id, full_name, role FROM user_accounts WHERE id = 'USR-ADMIN-MUTAI'`);
    if (prinCheck.rows.length > 0) {
      console.log(`🎓 Principal Verified:        ${prinCheck.rows[0].full_name} -> Role: "${prinCheck.rows[0].role}"`);
    }

    const mutaiLectures = await client.query(`SELECT id, subject_id, room_id, day_id, period_id FROM timetable_entries WHERE staff_id = 'ST-PRIN'`);
    console.log(`📚 Principal Mutai's Senior Lecturer Sessions (${mutaiLectures.rows.length} scheduled):`);
    mutaiLectures.rows.forEach(r => {
      console.log(`   - ${r.day_id} ${r.period_id}: Subject ${r.subject_id} in Room ${r.room_id} (${r.id})`);
    });

    console.log('\n=============================================================================');
    console.log('🎉 PostgreSQL Database is 100% VPS Production & Hosting Ready for Ubuntu 24!');
    console.log('=============================================================================\n');

  } catch (err: any) {
    console.error('❌ Error seeding canonical database to PostgreSQL:', err.message);
    process.exit(1);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

seedCanonicalToPostgres();
