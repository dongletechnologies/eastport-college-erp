/**
 * Eastport International Training College (EITC)
 * Clean-Slate Student & Ledger Reset Script
 * 
 * Safely purges:
 *   - Students table & document store (students: 0)
 *   - Student fee bills & document store (fee_bills: 0)
 *   - Student fee receipts & document store (fee_receipts: 0)
 *   - Receipt votehead allocations (0 records)
 *   - Student portal accounts (leaves only 19 staff/admin accounts)
 *   - Exam marks, hostel allocations, library borrows
 * 
 * Strictly Preserves (100% Intact):
 *   - School Profile (school-1, TVETA/REG/COLLEGE/00341, KNEC Centre 401002, Chai Plaza Kericho CBD)
 *   - 253 TVETA & KNEC Accredited Courses (eastport_courses)
 *   - 253 Classes & 759 Streams (school_classes, class_streams)
 *   - 98 Modular Academic Subjects (subjects)
 *   - 13 Official TVETA Voteheads (voteheads)
 *   - 253 Fee Structures (fee_structures)
 *   - 16 Staff & Faculty Profiles (staff)
 *   - All 19 Administrative & Staff User Accounts (user_accounts)
 *   - Timetable Lectures & Periods (timetable_entries)
 *   - Website CMS Settings (website_cms)
 */

import fs from 'fs';
import path from 'path';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.production') });

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

const poolConfig: pg.PoolConfig = connectionString
  ? {
      connectionString,
      ssl: process.env.NODE_ENV === 'production' && !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1')
        ? { rejectUnauthorized: false }
        : false
    }
  : {
      host: process.env.PGHOST || '127.0.0.1',
      port: parseInt(process.env.PGPORT || '5432', 10),
      user: process.env.PGUSER || 'eastport_user',
      password: process.env.PGPASSWORD || 'eastport_secure_pass_2026',
      database: process.env.PGDATABASE || 'eastport_erp',
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000
    };

async function executeCleanSlateReset() {
  console.log('=============================================================================');
  console.log('🧹  EASTPORT INTERNATIONAL TRAINING COLLEGE - CLEAN SLATE RESET ENGINE');
  console.log('    Operating Principle: Preserve Foundation | Reset Student Roster to Clean 0');
  console.log('    Accreditation: TVETA/REG/COLLEGE/00341 | Chai Plaza 2nd Floor, Kericho CBD');
  console.log('=============================================================================\n');

  const pool = new Pool(poolConfig);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    console.log('--> [1/5] Purging Student & Financial Transaction Ledger...');
    
    // Purge child transactional tables first to satisfy foreign keys
    const delAllocs = await client.query('DELETE FROM receipt_votehead_allocations');
    console.log(`   ✓ Removed ${delAllocs.rowCount} receipt votehead allocations.`);

    const delReceipts = await client.query('DELETE FROM fee_receipts');
    console.log(`   ✓ Removed ${delReceipts.rowCount} fee receipts.`);

    const delBills = await client.query('DELETE FROM student_fee_bills');
    console.log(`   ✓ Removed ${delBills.rowCount} student fee bills.`);

    const delExams = await client.query('DELETE FROM exam_marks');
    console.log(`   ✓ Removed ${delExams.rowCount} student exam marks.`);

    const delHostel = await client.query('DELETE FROM hostel_allocations');
    console.log(`   ✓ Removed ${delHostel.rowCount} hostel room allocations.`);

    const delLib = await client.query('DELETE FROM library_borrows');
    console.log(`   ✓ Removed ${delLib.rowCount} library book borrows.`);

    const delStudents = await client.query('DELETE FROM students');
    console.log(`   ✓ Removed ${delStudents.rowCount} student records (Students Register is now 0).`);

    const delStudentUsers = await client.query("DELETE FROM user_accounts WHERE role = 'Student' OR admission_no IS NOT NULL");
    console.log(`   ✓ Removed ${delStudentUsers.rowCount} student portal logins (Staff & Admin logins preserved).`);

    console.log('\n--> [2/5] Updating Document Collections in app_data_stores...');

    // Clear document stores for students and transactions
    await client.query("UPDATE app_data_stores SET value = '[]'::jsonb, updated_at = NOW() WHERE key IN ('students', 'fee_bills', 'fee_receipts', 'exam_marks', 'alumni_records', 'student_attendance')");

    // Retain only staff and admin accounts in app_data_stores for user_accounts
    const userRes = await client.query('SELECT value FROM app_data_stores WHERE key = $1', ['user_accounts']);
    if (userRes.rows.length > 0 && Array.isArray(userRes.rows[0].value)) {
      const allUsers = userRes.rows[0].value;
      const staffOnly = allUsers.filter((u: any) => u.role !== 'Student' && u.role !== 'student' && !u.admissionNo);
      await client.query('UPDATE app_data_stores SET value = $1::jsonb, updated_at = NOW() WHERE key = $2', [JSON.stringify(staffOnly), 'user_accounts']);
      console.log(`   ✓ Updated app_data_stores 'user_accounts' to retain ${staffOnly.length} Staff/Admin accounts only.`);
    }

    console.log('   ✓ Cleared students, fee_bills, fee_receipts, and exam_marks in app_data_stores.');

    // Commit transaction
    await client.query('COMMIT');
    console.log('\n--> [3/5] Database Changes Successfully Committed.');

    // 4. Update disk snapshot server_data_stores.json
    console.log('\n--> [4/5] Updating Disk Snapshot (system/database/server_data_stores.json)...');
    const diskPath = path.resolve(process.cwd(), 'system', 'database', 'server_data_stores.json');
    if (fs.existsSync(diskPath)) {
      try {
        const diskData = JSON.parse(fs.readFileSync(diskPath, 'utf8'));
        diskData.students = [];
        diskData.fee_bills = [];
        diskData.fee_receipts = [];
        diskData.exam_marks = [];
        if (Array.isArray(diskData.user_accounts)) {
          diskData.user_accounts = diskData.user_accounts.filter((u: any) => u.role !== 'Student' && u.role !== 'student' && !u.admissionNo);
        }
        fs.writeFileSync(diskPath, JSON.stringify(diskData, null, 2), 'utf8');
        console.log(`   ✓ Updated ${diskPath} with clean-slate arrays.`);
      } catch (err: any) {
        console.warn(`   ⚠️ Notice updating disk cache:`, err.message);
      }
    }

    // 5. Verification & Audit Checks
    console.log('\n--> [5/5] Running Post-Reset Audit Verification Checks...');

    const chkStu = await client.query('SELECT count(*) FROM students');
    const chkBills = await client.query('SELECT count(*) FROM student_fee_bills');
    const chkRec = await client.query('SELECT count(*) FROM fee_receipts');
    const chkAlloc = await client.query('SELECT count(*) FROM receipt_votehead_allocations');
    const chkUsers = await client.query('SELECT count(*) FROM user_accounts');
    const chkStaff = await client.query('SELECT count(*) FROM staff');
    const chkCourses = await client.query('SELECT count(*) FROM eastport_courses');
    const chkClasses = await client.query('SELECT count(*) FROM school_classes');
    const chkVoteheads = await client.query('SELECT count(*) FROM voteheads');
    const chkProfile = await client.query('SELECT count(*) FROM school_profiles');

    const countStudents = parseInt(chkStu.rows[0].count, 10);
    const countBills = parseInt(chkBills.rows[0].count, 10);
    const countReceipts = parseInt(chkRec.rows[0].count, 10);
    const countAllocs = parseInt(chkAlloc.rows[0].count, 10);
    const countUsers = parseInt(chkUsers.rows[0].count, 10);
    const countStaff = parseInt(chkStaff.rows[0].count, 10);
    const countCourses = parseInt(chkCourses.rows[0].count, 10);
    const countClasses = parseInt(chkClasses.rows[0].count, 10);
    const countVoteheads = parseInt(chkVoteheads.rows[0].count, 10);
    const countProfile = parseInt(chkProfile.rows[0].count, 10);

    console.log('\n=============================================================================');
    console.log('📊 CLEAN-SLATE RESET POST-PURGE AUDIT MATRIX');
    console.log('=============================================================================');
    console.log(` • Enrolled Students:            ${countStudents} [CLEAN SLATE: 0]`);
    console.log(` • Student Fee Bills:            ${countBills} [CLEAN SLATE: 0]`);
    console.log(` • Fee Receipts Processed:       ${countReceipts} [CLEAN SLATE: 0]`);
    console.log(` • Votehead Allocations:         ${countAllocs} [CLEAN SLATE: 0]`);
    console.log(` • Registered User Accounts:     ${countUsers} (Staff & Admins)`);
    console.log(` • Faculty & Support Staff:      ${countStaff} Members [100% PRESERVED]`);
    console.log(` • TVETA & KNEC Courses:         ${countCourses} Courses [100% PRESERVED]`);
    console.log(` • School Classes:               ${countClasses} Classes [100% PRESERVED]`);
    console.log(` • Official TVETA Voteheads:     ${countVoteheads} Voteheads [100% PRESERVED]`);
    console.log(` • Institutional Profile:        ${countProfile} Profile [100% PRESERVED]`);
    console.log('=============================================================================');

    if (countStudents !== 0 || countBills !== 0 || countReceipts !== 0 || countAllocs !== 0) {
      throw new Error('Clean slate reset failed: non-zero records remain in student/financial tables.');
    }

    if (countCourses < 250 || countStaff < 15 || countVoteheads !== 13) {
      throw new Error('Clean slate reset warning: institutional master data was affected!');
    }

    console.log('\n🎉 CLEAN SLATE COMPLETED SUCCESSFULLY!');
    console.log('   The system is now pristine and waiting for fresh student intake onboarding');
    console.log('   via the Master Course Intake Excel workbook (Eastport_Master_Course_Intake_2026.xlsx).');
    console.log('=============================================================================\n');

  } catch (err: any) {
    await client.query('ROLLBACK');
    console.error('❌ Error executing clean slate reset:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

executeCleanSlateReset().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
