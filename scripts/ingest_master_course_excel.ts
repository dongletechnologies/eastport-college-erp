/**
 * Eastport International College - Master Course Excel Ingestion Engine
 * Ingests course-by-course Excel workbooks in a single pass:
 *  1. Auto-generates official sequential admission numbers if left blank
 *  2. Registers students into PostgreSQL `students`
 *  3. Creates student portal accounts in `user_accounts`
 *  4. Invoices fees across Term 1, Term 2, and Term 3 in `student_fee_bills`
 *  5. Posts itemized historical payments and receipt numbers in `fee_receipts`
 *  6. Reconciles live real-time balances in `students.balance`
 * 
 * Flags:
 *  --dry-run : Validates and simulates ingestion with a scorecard without committing
 *  --commit  : Permanently writes verified records to PostgreSQL database
 *  --file    : Custom path to Excel file (defaults to Eastport_Master_Course_Intake_2026.xlsx)
 */

import xlsx from 'xlsx';
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import dotenv from 'dotenv';
import { generateStudentAdmissionNo, getCourseCodeAbbreviation } from '../src/utils/idFormatter';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.production') });

const { Pool } = pg;

// Parse CLI arguments
const isCommit = process.argv.includes('--commit');
const isDryRun = !isCommit;
const fileArgIdx = process.argv.indexOf('--file');
const excelFilePath = fileArgIdx !== -1 && process.argv[fileArgIdx + 1]
  ? path.resolve(process.cwd(), process.argv[fileArgIdx + 1])
  : path.resolve(process.cwd(), 'Eastport_Master_Course_Intake_2026.xlsx');

// Database configuration
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const poolConfig = connectionString
  ? { connectionString, ssl: false }
  : {
      host: process.env.PGHOST || '127.0.0.1',
      port: parseInt(process.env.PGPORT || '5432', 10),
      user: process.env.PGUSER || 'eastport_user',
      password: process.env.PGPASSWORD || 'eastport_secure_2026',
      database: process.env.PGDATABASE || 'eastport_erp',
      max: 10
    };

/**
 * Normalizes Kenyan phone numbers to international 254 format
 */
function normalizeKenyanPhone(phone: any): string {
  if (!phone) return '';
  const cleaned = String(phone).replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0') && (cleaned.length === 10)) {
    return '254' + cleaned.slice(1);
  }
  if (cleaned.startsWith('7') || cleaned.startsWith('1')) {
    if (cleaned.length === 9) return '254' + cleaned;
  }
  if (cleaned.startsWith('254') && cleaned.length === 12) {
    return cleaned;
  }
  return cleaned || String(phone).trim();
}

/**
 * Parses flexible dates (DD/MM/YYYY, Excel serial, etc.) into ISO YYYY-MM-DD
 */
function parseDateToIso(val: any, fallback = '2026-01-15'): string {
  if (!val) return fallback;
  if (typeof val === 'number') {
    // Excel serial date to JS Date
    const jsDate = new Date((val - (25567 + 2)) * 86400 * 1000);
    if (!isNaN(jsDate.getTime())) {
      return jsDate.toISOString().split('T')[0];
    }
  }
  const str = String(val).trim();
  // Check DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }
  // Check YYYY-MM-DD
  const ymdMatch = str.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
  if (ymdMatch) {
    return `${ymdMatch[1]}-${ymdMatch[2].padStart(2, '0')}-${ymdMatch[3].padStart(2, '0')}`;
  }
  return fallback;
}

/**
 * Converts ISO YYYY-MM-DD to DD/MM/YYYY for human reports
 */
function formatIsoToDmy(iso: string): string {
  if (!iso || !iso.includes('-')) return iso;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

async function runMasterExcelIngestion() {
  console.log('=============================================================================');
  console.log('🏛️  EASTPORT INTERNATIONAL TRAINING COLLEGE — MASTER EXCEL INGESTION ENGINE');
  console.log('    TVETA Accredited Institution | Registration: TVETA/REG/COLLEGE/00341');
  console.log(`    Mode: ${isCommit ? '⚡ LIVE COMMIT MODE (PostgreSQL Direct Write)' : '🔍 DRY-RUN VALIDATION MODE (Simulation Only)'}`);
  console.log(`    File: ${excelFilePath}`);
  console.log('=============================================================================\n');

  if (!fs.existsSync(excelFilePath)) {
    console.error(`❌ Error: Excel file not found at: ${excelFilePath}`);
    process.exit(1);
  }

  const wb = xlsx.readFile(excelFilePath);
  const pool = new Pool(poolConfig);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Fetch existing sequence numbers and admission numbers
    await client.query(`
      INSERT INTO voteheads (id, name, ipsas_code, category, description, is_standard_mandatory, default_amount)
      VALUES
        ('tuition', 'Tuition', 'TUI', 'Core Tuition', 'Core academic instruction', TRUE, 22000.00),
        ('admission_fee', 'Admission Fee', 'ADM', 'Student Admission', 'Institutional intake fee', TRUE, 1500.00),
        ('registration', 'Registration Fee', 'REG', 'Administration', 'Matriculation fee', TRUE, 2000.00),
        ('exam', 'Exam Fee', 'EXM', 'Assessment', 'Examination assessment levies', TRUE, 5000.00)
      ON CONFLICT (id) DO NOTHING;
    `);

    const existingAdmRes = await client.query('SELECT admission_no FROM students');
    const existingAdmSet = new Set<string>();
    existingAdmRes.rows.forEach(r => existingAdmSet.add(r.admission_no.trim().toUpperCase()));

    // Course sequence tracker: courseCode -> currentMaxSequence
    const courseSeqTracker = new Map<string, number>();

    // Analyze existing admission numbers to set initial sequences
    for (const adm of existingAdmSet) {
      // EITC/{COURSE}/{SEQ}/{YEAR}
      const parts = adm.split('/');
      if (parts.length >= 4) {
        const cCode = parts[1].toUpperCase();
        const seq = parseInt(parts[2], 10);
        if (!isNaN(seq)) {
          const current = courseSeqTracker.get(cCode) || 0;
          if (seq > current) courseSeqTracker.set(cCode, seq);
        }
      }
    }

    let totalStudentsScanned = 0;
    let totalStudentsValid = 0;
    let totalBillsCreated = 0;
    let totalReceiptsCreated = 0;
    let totalBilledAllCourses = 0;
    let totalPaidAllCourses = 0;

    const courseBreakdown: Array<{
      sheetName: string;
      studentsCount: number;
      billed: number;
      paid: number;
      balance: number;
    }> = [];

    // 2. Iterate through Course Sheets
    for (const sheetName of wb.SheetNames) {
      if (sheetName.toLowerCase().includes('guide') || sheetName.toLowerCase().includes('instruction')) {
        continue; // Skip instruction guide sheet
      }

      const ws = wb.Sheets[sheetName];
      const rows: any[][] = xlsx.utils.sheet_to_json(ws, { header: 1 });

      if (rows.length < 6) {
        // Less than 6 rows means no data rows (row 5 is header, row 6+ is data)
        continue;
      }

      // Extract Course Metadata from top banner (Row 1 to 3)
      const bannerRow1 = rows[0] ? String(rows[0][0] || '') : '';
      const bannerRow2 = rows[1] ? String(rows[1][0] || '') : '';

      // Infer course code from banner or sheet name
      let courseCode = getCourseCodeAbbreviation(sheetName);
      if (bannerRow1.includes('(') && bannerRow1.includes(')')) {
        const match = bannerRow1.match(/\(([^)]+)\)/);
        if (match && match[1]) courseCode = match[1].trim().toUpperCase();
      }

      let courseTitle = sheetName.replace(/_/g, ' ');
      if (bannerRow1.includes(':')) {
        courseTitle = bannerRow1.split(':')[1].split('(')[0].trim();
      }

      let courseBilled = 0;
      let coursePaid = 0;
      let courseStudentCount = 0;

      // Ensure class exists for this course
      const classId = `CLS-${courseCode}`;
      await client.query(`
        INSERT INTO school_classes (id, name, academic_year_id)
        VALUES ($1, $2, '2026')
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name
      `, [classId, `${courseTitle} (Cohort 2026)`]);

      // Process Data Rows starting from Index 5 (Row 6 in Excel)
      for (let rIdx = 5; rIdx < rows.length; rIdx++) {
        const row = rows[rIdx];
        if (!row || row.length === 0) continue;

        const rawName = row[4]; // Column E: Full Name
        if (!rawName || String(rawName).trim() === '' || String(rawName).toLowerCase().includes('sample learner')) {
          continue; // Skip blank rows and template placeholder
        }

        totalStudentsScanned++;
        const fullName = String(rawName).trim().replace(/\s+/g, ' ');

        // Academic Year (Col B)
        const academicYear = row[1] ? parseInt(String(row[1]).trim(), 10) : 2026;
        const intakeTerm = row[2] ? String(row[2]).trim() : 'Term 1 (January)';
        const admDate = parseDateToIso(row[3], `${academicYear}-01-15`);

        // Admission Number (Col A)
        let admissionNo = row[0] ? String(row[0]).trim().toUpperCase() : '';
        if (!admissionNo) {
          // Auto-generate next sequential admission number for this course!
          const currentSeq = (courseSeqTracker.get(courseCode) || 0) + 1;
          courseSeqTracker.set(courseCode, currentSeq);
          admissionNo = generateStudentAdmissionNo(currentSeq, courseCode, academicYear);
        }

        // Student Demographics
        const gender = row[5] ? String(row[5]).trim() : 'Female';
        const phone = normalizeKenyanPhone(row[6]);
        const idNo = row[7] ? String(row[7]).trim() : '';
        const dob = parseDateToIso(row[8], '2004-01-01');
        const kcse = row[9] ? String(row[9]).trim() : 'C-';
        const studyMode = row[10] ? String(row[10]).trim() : 'Regular / Full-time';
        const county = row[11] ? String(row[11]).trim() : 'Kericho';
        const hostelReq = String(row[12] || '').toLowerCase() === 'yes';

        // Guardian Details
        const guardianName = row[13] ? String(row[13]).trim() : '';
        const guardianPhone = normalizeKenyanPhone(row[14]);

        const studentId = `STU-${admissionNo.replace(/[^A-Z0-9]/g, '-')}`;

        // Insert / Update Student Record
        await client.query(`
          INSERT INTO students (
            id, admission_no, full_name, gender, phone, national_id,
            date_of_birth, class_id, course_name, school_department,
            guardian_name, guardian_phone, status, admission_date,
            created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10,
            $11, $12, 'Active', $13,
            NOW(), NOW()
          )
          ON CONFLICT (admission_no) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            phone = EXCLUDED.phone,
            class_id = EXCLUDED.class_id,
            course_name = EXCLUDED.course_name,
            guardian_name = EXCLUDED.guardian_name,
            guardian_phone = EXCLUDED.guardian_phone;
        `, [
          studentId, admissionNo, fullName, gender, phone, idNo,
          dob, classId, courseTitle, 'Accredited TVET Division',
          guardianName, guardianPhone, admDate
        ]);

        // Auto-provision Student Portal Account in user_accounts
        const studentEmail = `${admissionNo.toLowerCase().replace(/[^a-z0-9]/g, '')}@student.eastportcollege.ac.ke`;
        await client.query(`
          INSERT INTO user_accounts (
            id, full_name, email, phone, admission_no, role, status, raw_password_hint
          ) VALUES (
            $1, $2, $3, $4, $5, 'Student', 'Active', '1234'
          )
          ON CONFLICT (email) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            phone = EXCLUDED.phone,
            admission_no = EXCLUDED.admission_no;
        `, [`USR-${studentId}`, fullName, studentEmail, phone || '0700000000', admissionNo]);

        // ---------------------------------------------------------------------
        // TABULATE TERMS: Term 1, Term 2, Term 3
        // ---------------------------------------------------------------------
        const termsData = [
          {
            termName: 'Term 1',
            termId: `Y${academicYear}-T1`,
            invoiced: parseFloat(row[16]) || 0,
            paid: parseFloat(row[17]) || 0,
            ref: row[18] ? String(row[18]).trim() : '',
            date: parseDateToIso(row[19], `${academicYear}-01-18`),
            method: row[20] ? String(row[20]).trim() : 'M-Pesa'
          },
          {
            termName: 'Term 2',
            termId: `Y${academicYear}-T2`,
            invoiced: parseFloat(row[22]) || 0,
            paid: parseFloat(row[23]) || 0,
            ref: row[24] ? String(row[24]).trim() : '',
            date: parseDateToIso(row[25], `${academicYear}-05-15`),
            method: row[26] ? String(row[26]).trim() : 'M-Pesa'
          },
          {
            termName: 'Term 3',
            termId: `Y${academicYear}-T3`,
            invoiced: parseFloat(row[28]) || 0,
            paid: parseFloat(row[29]) || 0,
            ref: row[30] ? String(row[30]).trim() : '',
            date: parseDateToIso(row[31], `${academicYear}-09-15`),
            method: row[32] ? String(row[32]).trim() : 'M-Pesa'
          }
        ];

        let studentTotalBilled = 0;
        let studentTotalPaid = 0;

        for (const t of termsData) {
          if (t.invoiced > 0 || t.paid > 0) {
            studentTotalBilled += t.invoiced;
            studentTotalPaid += t.paid;

            const billId = `BILL-${studentId}-${t.termId}`;
            const billBalance = Math.max(0, t.invoiced - t.paid);
            const billStatus = billBalance === 0 ? 'PAID' : t.paid > 0 ? 'PARTIAL' : 'PENDING';

            // Insert Fee Bill
            await client.query(`
              INSERT INTO student_fee_bills (
                id, student_id, term_id, academic_year_id, bill_date,
                total_billed, paid_amount, balance, status
              ) VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, $8, $9
              )
              ON CONFLICT (id) DO UPDATE SET
                total_billed = EXCLUDED.total_billed,
                paid_amount = EXCLUDED.paid_amount,
                balance = EXCLUDED.balance,
                status = EXCLUDED.status;
            `, [billId, studentId, t.termId, String(academicYear), t.date, t.invoiced, t.paid, billBalance, billStatus]);
            totalBillsCreated++;

            // Insert Fee Receipt if paid > 0
            if (t.paid > 0) {
              const receiptRef = t.ref || `REC-${academicYear}-${admissionNo.replace(/[^A-Z0-9]/g, '')}-${t.termName.replace(' ', '')}`;
              const receiptId = `RCPT-${receiptRef.replace(/[^A-Z0-9]/g, '-')}`;

              await client.query(`
                INSERT INTO fee_receipts (
                  id, student_id, bill_id, amount_paid, payment_method,
                  reference_no, date, received_by, payer_name, payment_reason
                ) VALUES (
                  $1, $2, $3, $4, $5,
                  $6, $7, 'Accountant / Bursar', $8, $9
                )
                ON CONFLICT (reference_no) DO UPDATE SET
                  amount_paid = EXCLUDED.amount_paid,
                  date = EXCLUDED.date;
              `, [receiptId, studentId, billId, t.paid, t.method, receiptRef, t.date, fullName, `${courseTitle} - ${t.termName} Tuition & Fees`]);

              // Allocate Tuition Votehead
              await client.query(`
                INSERT INTO receipt_votehead_allocations (
                  id, receipt_id, votehead_id, votehead_name, votehead_code, allocated_amount
                ) VALUES (
                  $1, $2, 'tuition', 'Tuition', 'TUI', $3
                )
                ON CONFLICT (id) DO NOTHING;
              `, [`ALLOC-${receiptId}-TUI`, receiptId, t.paid]);

              totalReceiptsCreated++;
            }
          }
        }

        // Update Student Net Balance
        const netStudentBalance = studentTotalBilled - studentTotalPaid;
        await client.query(`
          UPDATE students
          SET balance = $1,
              is_exam_debarred = $2
          WHERE id = $3;
        `, [netStudentBalance, netStudentBalance > 5000, studentId]);

        courseBilled += studentTotalBilled;
        coursePaid += studentTotalPaid;
        courseStudentCount++;
        totalStudentsValid++;
      }

      totalBilledAllCourses += courseBilled;
      totalPaidAllCourses += coursePaid;

      courseBreakdown.push({
        sheetName,
        studentsCount: courseStudentCount,
        billed: courseBilled,
        paid: coursePaid,
        balance: courseBilled - coursePaid
      });
    }

    // -------------------------------------------------------------------------
    // STRICT MULTI-TABLE MATHEMATICAL INTEGRITY AUDIT
    // -------------------------------------------------------------------------
    const auditRes = await client.query(`
      SELECT 
        (SELECT COALESCE(SUM(balance), 0) FROM students) AS sum_student_balances,
        (SELECT COALESCE(SUM(balance), 0) FROM student_fee_bills) AS sum_bill_balances,
        (SELECT COALESCE(SUM(total_billed), 0) FROM student_fee_bills) AS sum_total_billed,
        (SELECT COALESCE(SUM(amount_paid), 0) FROM fee_receipts) AS sum_receipts_paid,
        (SELECT COALESCE(SUM(allocated_amount), 0) FROM receipt_votehead_allocations) AS sum_votehead_allocations
    `);

    const dbAudit = auditRes.rows[0];
    const sumStudentBal = parseFloat(dbAudit.sum_student_balances);
    const sumBillBal = parseFloat(dbAudit.sum_bill_balances);
    const sumBilled = parseFloat(dbAudit.sum_total_billed);
    const sumReceipts = parseFloat(dbAudit.sum_receipts_paid);
    const sumAlloc = parseFloat(dbAudit.sum_votehead_allocations);

    const isMathConsistent = Math.abs(sumStudentBal - sumBillBal) < 0.01 &&
                            Math.abs(sumBilled - sumReceipts - sumBillBal) < 0.01 &&
                            Math.abs(sumReceipts - sumAlloc) < 0.01;

    if (!isMathConsistent) {
      throw new Error(`CRITICAL FINANCIAL IMBALANCE DETECTED!
Student Balances: ${sumStudentBal} | Bill Balances: ${sumBillBal}
Billed: ${sumBilled} | Receipts: ${sumReceipts} | Expected Balance: ${sumBilled - sumReceipts}
Receipt Allocations: ${sumAlloc} vs Receipts Paid: ${sumReceipts}`);
    }

    // Record Ingestion Action in system_audit_logs
    await client.query(`
      INSERT INTO system_audit_logs (
        id, action, user_name, user_role, details, module, ip_address, timestamp
      ) VALUES (
        $1, $2, $3, $4, $5::jsonb, $6, $7, NOW()
      )
    `, [
      `AUDIT-EXCEL-${Date.now()}`,
      isCommit ? 'Master Course Excel Ingestion Executed' : 'Master Course Excel Dry-Run Simulation Performed',
      'System Developer / Kevin Nyabuto',
      'System Developer',
      JSON.stringify({
        excelFile: path.basename(excelFilePath),
        studentsProcessed: totalStudentsValid,
        billsGenerated: totalBillsCreated,
        receiptsPosted: totalReceiptsCreated,
        totalBilled: totalBilledAllCourses,
        totalPaid: totalPaidAllCourses,
        mathIntegrityVerified: true,
        mode: isCommit ? 'COMMIT' : 'DRY_RUN'
      }),
      'Student Ingestion & Finance',
      '127.0.0.1'
    ]);

    if (isDryRun) {
      await client.query('ROLLBACK');
      console.log('🔒 DRY-RUN COMPLETE: Transaction rolled back cleanly. Database was not modified.\n');
    } else {
      await client.query('COMMIT');
      console.log('✅ COMMIT COMPLETE: All students, bills, and receipts permanently written to PostgreSQL!\n');
    }

    // -------------------------------------------------------------------------
    // SCORECARD SUMMARY REPORT
    // -------------------------------------------------------------------------
    console.log('=============================================================================');
    console.log(`📊 MASTER INGESTION SCORECARD (${isCommit ? 'COMMITTED TO DATABASE' : 'DRY-RUN SIMULATION'})`);
    console.log('=============================================================================');
    console.log(`Total Students Validated:     ${totalStudentsValid} of ${totalStudentsScanned} scanned`);
    console.log(`Total Fee Bills Invoiced:     ${totalBillsCreated}`);
    console.log(`Total Fee Receipts Recorded:  ${totalReceiptsCreated}`);
    console.log(`Total Academic Fees Billed:   KES ${totalBilledAllCourses.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);
    console.log(`Total Historical Fees Paid:   KES ${totalPaidAllCourses.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);
    console.log(`Total Outstanding Balance:    KES ${(totalBilledAllCourses - totalPaidAllCourses).toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);
    console.log('-----------------------------------------------------------------------------');
    console.log('🔒 STRICT FINANCIAL CONSISTENCY VERIFICATION (100% MATCH):');
    console.log(`  ✓ Sum of All Student Balances:     KES ${sumStudentBal.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);
    console.log(`  ✓ Sum of All Bill Balances:        KES ${sumBillBal.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (Variance: KES ${(sumStudentBal - sumBillBal).toFixed(2)})`);
    console.log(`  ✓ Cumulative Revenue Receipts:     KES ${sumReceipts.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);
    console.log(`  ✓ Votehead Allocations Ledger:     KES ${sumAlloc.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (Variance: KES ${(sumReceipts - sumAlloc).toFixed(2)})`);
    console.log(`  ✓ Fundamental Balance Equation:    KES ${sumBilled.toLocaleString()} - KES ${sumReceipts.toLocaleString()} == KES ${sumBillBal.toLocaleString()} [VERIFIED TRUE]`);
    console.log('-----------------------------------------------------------------------------');
    console.log('COURSE-BY-COURSE BREAKDOWN:');
    console.log('-----------------------------------------------------------------------------');
    for (const cb of courseBreakdown) {
      if (cb.studentsCount > 0) {
        console.log(`  • [${cb.sheetName.padEnd(26)}]: ${String(cb.studentsCount).padStart(3)} students | Billed: KES ${cb.billed.toLocaleString().padStart(9)} | Paid: KES ${cb.paid.toLocaleString().padStart(9)} | Bal: KES ${cb.balance.toLocaleString().padStart(9)}`);
      }
    }
    console.log('=============================================================================\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Ingestion Error encountered:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMasterExcelIngestion();
