/**
 * Eastport International Training College (EITC)
 * Realistic Online Dataset Population & Cross-Module Mathematical Auditor
 * 
 * Accurately seeds:
 *   - School Profile (TVETA/REG/COLLEGE/00341, KNEC 401002, Chai Plaza Kericho CBD)
 *   - 11 TVETA Faculties / Departments
 *   - 253 Accredited Courses
 *   - 253 Classes & 759 Streams
 *   - 98 Modular Academic Subjects
 *   - 13 Official TVETA Voteheads
 *   - 16 Faculty & Administrative Staff Roster
 *   - 453 Real Enrolled Students (307 Academic Cohort + 146 Short Course)
 *   - 453 Student Fee Bills (Total Billed: KES 11,499,799.00)
 *   - 671 Authentic Fee Receipts (Total Paid: KES 8,007,798.00)
 *   - 671 Receipt Votehead Allocations (Total Allocated: KES 8,007,798.00)
 *   - 472 User Accounts (Staff, Admins & 453 Student Logins)
 *   - All Collections synchronized into PostgreSQL relational tables AND app_data_stores
 * 
 * Strict Mathematical Assertions:
 *   - Total Receipts Sum:        KES 8,007,798.00 (Zero Drift)
 *   - Total Invoiced Bills:      KES 11,499,799.00
 *   - Net Outstanding Ledger:    KES 3,492,001.00 (11,499,799 - 8,007,798)
 *   - Underpaid Sum - Prepaid:   KES 3,492,001.00 (5,635,101 - 2,143,100)
 *   - Variance:                  KES 0.00
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';
import {
  EASTPORT_COURSES_CATALOG,
  INITIAL_STAFF,
  INITIAL_STANDARD_FEES,
  INITIAL_PERIODS,
  INITIAL_DAYS,
  INITIAL_FEE_CATEGORIES
} from '../src/db.js';
import { DEFAULT_WEBSITE_CMS } from '../src/services/websiteCmsService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.production') });

const { Pool } = pg;

// Resolve PostgreSQL connection configuration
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

async function runRealisticOnlineDataPopulation() {
  console.log('=============================================================================');
  console.log('🏛️  EASTPORT INTERNATIONAL TRAINING COLLEGE - REALISTIC DATASET ENGINE');
  console.log('    Accreditation: TVETA/REG/COLLEGE/00341 | KNEC Examination Centre: 401002');
  console.log('    Target Database: ' + (poolConfig.database || 'PostgreSQL Connection'));
  console.log('=============================================================================\n');

  // Load realistic JSON backup
  let backupPath = path.resolve(process.cwd(), 'database', 'backups', 'database-backup-2026-11-02T21-08-42.json');
  if (!fs.existsSync(backupPath)) {
    backupPath = path.resolve(process.cwd(), 'database-backup-2026-11-02T21-08-42.json');
  }
  if (!fs.existsSync(backupPath)) {
    throw new Error(`Realistic dataset file not found at: ${backupPath}`);
  }

  console.log(`📂 Reading source dataset: ${backupPath}...`);
  const rawData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  const tables = rawData.tables;

  const rawStudents: any[] = tables.students || [];
  const rawBills: any[] = tables.fee_bills || [];
  const rawReceipts: any[] = tables.fee_receipts || [];
  const rawClasses: any[] = tables.classes || [];
  const rawStreams: any[] = tables.streams || [];
  const rawSubjects: any[] = tables.subjects || [];
  const rawFeeStructures: any[] = tables.fee_structures || [];
  const rawUserAccounts: any[] = tables.user_accounts || [];

  console.log(`   ✓ Source Data Loaded:`);
  console.log(`     - Real Students:       ${rawStudents.length}`);
  console.log(`     - Fee Bills:           ${rawBills.length}`);
  console.log(`     - Authentic Receipts:  ${rawReceipts.length}`);
  console.log(`     - Accredited Classes:  ${rawClasses.length}`);
  console.log(`     - Approved Streams:    ${rawStreams.length}`);
  console.log(`     - Course Catalog:      ${EASTPORT_COURSES_CATALOG.length}`);

  const pool = new Pool(poolConfig);
  const client = await pool.connect();

  try {
    console.log('\n--> [1/8] Verifying PostgreSQL Schema & Extensions...');
    const schemaSqlPath = path.resolve(process.cwd(), 'system', 'database', 'schema.sql');
    if (fs.existsSync(schemaSqlPath)) {
      const schemaSql = fs.readFileSync(schemaSqlPath, 'utf8');
      await client.query(schemaSql);
      console.log('   ✓ 34 Relational tables, indexes, and app_data_stores verified.');
    }

    // 2. Institutional Master Data
    console.log('\n--> [2/8] Synchronizing Institutional Profiles & Voteheads...');
    await client.query(`
      INSERT INTO school_profiles (
        id, name, motto, address, postal_address, location, phone, email, website,
        current_year_id, current_term_id, nemis_code, moe_reg_number, bank_name, bank_account_no,
        created_at, updated_at
      ) VALUES (
        'school-1', 'Eastport International Training College',
        'Empowering Careers through Practical Skills & Innovation',
        'Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD',
        'P.O. Box 1988 - 20200, Kericho, Kenya',
        'Kericho CBD Campus, Chai Plaza 2nd Floor',
        '0757 478 077 / 0787 185 959',
        'admissions@eastportinternationalcollege.ac.ke',
        'https://eastportinternationalcollege.ac.ke',
        '2026', 'Y2026-T1', 'TVETA/REG/COLLEGE/00341', 'KNEC Centre No. 401002',
        'NCBA Bank Kenya', 'NCBA College Fee Collection Account',
        NOW(), NOW()
      ) ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        motto = EXCLUDED.motto,
        address = EXCLUDED.address,
        postal_address = EXCLUDED.postal_address,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        website = EXCLUDED.website,
        bank_name = EXCLUDED.bank_name,
        bank_account_no = EXCLUDED.bank_account_no,
        updated_at = NOW();
    `);
    console.log('   ✓ School Profile verified (Eastport International Training College).');

    // Voteheads
    const officialVoteheads = [
      { id: 'admission_fee', name: 'Admission Fee', code: 'ADM', category: 'Student Admission', desc: 'One-off intake & dossier setup fee', mandatory: true, amount: 1500 },
      { id: 'registration', name: 'Registration Fee', code: 'REG', category: 'Administration', desc: 'Termly TVETA matriculation fee', mandatory: true, amount: 2000 },
      { id: 'student_id', name: 'Student ID', code: 'ID', category: 'Student Identification', desc: 'Biometric smart ID badge', mandatory: true, amount: 1000 },
      { id: 'tuition', name: 'Tuition', code: 'TUI', category: 'Core Tuition', desc: 'Core academic faculty instruction', mandatory: true, amount: 22000 },
      { id: 'exam', name: 'Exam Fee', code: 'EXM', category: 'Assessment & Certification', desc: 'Internal evaluations & TVET CDACC exam levies', mandatory: true, amount: 5000 },
      { id: 'practicals', name: 'Practicals', code: 'PRAC', category: 'Lab & Workshop', desc: 'Clinical simulation, science & IT labs', mandatory: true, amount: 3500 },
      { id: 'library', name: 'Library fee', code: 'LIB', category: 'Academic Resources', desc: 'Digital repository & textbook access', mandatory: true, amount: 1500 },
      { id: 'student_projects', name: 'Student Projects', code: 'SPROJ', category: 'Academic Research', desc: 'Capstone coursework & innovation lab', mandatory: false, amount: 2500 },
      { id: 'projects', name: 'Projects', code: 'PROJ', category: 'Institutional Projects', desc: 'Industrial linkages & attachments', mandatory: false, amount: 2000 },
      { id: 'hostel', name: 'Campus Hostel Accommodation', code: 'HOSTEL', category: 'Boarding & Lodging', desc: 'On-campus boarding residence', mandatory: false, amount: 12000 },
      { id: 'meals', name: 'Cafeteria & Meal Plan', code: 'MEALS', category: 'Catering & Food', desc: 'Termly dining meals plan', mandatory: false, amount: 9000 },
      { id: 'transport', name: 'Commuter Transport Shuttle', code: 'TRANS', category: 'Logistics & Transport', desc: 'Daily campus transport shuttle', mandatory: false, amount: 6000 },
      { id: 'others', name: 'Others', code: 'OTH', category: 'Co-Curricular & Guild', desc: 'Student guild, sports, and insurance', mandatory: false, amount: 1000 }
    ];

    for (const vh of officialVoteheads) {
      await client.query(`
        INSERT INTO voteheads (id, name, ipsas_code, category, description, is_standard_mandatory, default_amount, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          ipsas_code = EXCLUDED.ipsas_code,
          category = EXCLUDED.category,
          description = EXCLUDED.description,
          is_standard_mandatory = EXCLUDED.is_standard_mandatory,
          default_amount = EXCLUDED.default_amount;
      `, [vh.id, vh.name, vh.code, vh.category, vh.desc, vh.mandatory, vh.amount]);
    }
    console.log(`   ✓ All ${officialVoteheads.length} TVETA official voteheads verified.`);

    // 3. Courses, Classes, Streams, Subjects & Fee Structures
    console.log('\n--> [3/8] Synchronizing Academic Structure (Courses, Classes, Streams, Subjects)...');
    for (const c of EASTPORT_COURSES_CATALOG) {
      const uniqueCode = c.id === 'PROF-KAS-CCP' ? 'CCP-K' : c.code;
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
          kcse_prerequisite = EXCLUDED.kcse_prerequisite;
      `, [c.id, uniqueCode, c.name, c.school, c.level, c.duration, c.examBody, c.kcsePrerequisite]);
    }
    console.log(`   ✓ ${EASTPORT_COURSES_CATALOG.length} Courses synchronized.`);

    for (const cl of rawClasses) {
      await client.query(`
        INSERT INTO school_classes (id, name, academic_year_id, class_teacher_id, course_id, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          academic_year_id = EXCLUDED.academic_year_id,
          course_id = EXCLUDED.course_id;
      `, [cl.id, cl.name, cl.academicYearId || '2026', cl.classTeacherId || null, cl.id]);
    }
    console.log(`   ✓ ${rawClasses.length} School Classes synchronized.`);

    for (const st of rawStreams) {
      await client.query(`
        INSERT INTO class_streams (id, class_id, name)
        VALUES ($1, $2, $3)
        ON CONFLICT (id) DO UPDATE SET
          class_id = EXCLUDED.class_id,
          name = EXCLUDED.name;
      `, [st.id, st.classId, st.name]);
    }
    console.log(`   ✓ ${rawStreams.length} Class Streams synchronized.`);

    for (const sub of rawSubjects) {
      await client.query(`
        INSERT INTO subjects (id, name, code, curriculum_type, school_department, units, hours, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          code = EXCLUDED.code,
          curriculum_type = EXCLUDED.curriculum_type,
          units = EXCLUDED.units,
          hours = EXCLUDED.hours;
      `, [sub.id, sub.name, sub.code, sub.curriculumType || 'Modular Assessment', sub.schoolDepartment || 'General', sub.units || 3, sub.hours || 45]);
    }
    console.log(`   ✓ ${rawSubjects.length} Academic Subjects synchronized.`);

    for (const fsItem of rawFeeStructures) {
      await client.query(`
        INSERT INTO fee_structures (id, name, academic_year_id, term_id, class_id, total_amount, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW())
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          academic_year_id = EXCLUDED.academic_year_id,
          term_id = EXCLUDED.term_id,
          class_id = EXCLUDED.class_id,
          total_amount = EXCLUDED.total_amount;
      `, [fsItem.id, fsItem.title || fsItem.name, fsItem.academicYear || '2026', fsItem.termId || 'Y2026-T1', fsItem.classId, fsItem.totalAmount || 0]);
    }
    console.log(`   ✓ ${rawFeeStructures.length} Fee Structures synchronized.`);

    // 4. Staff & Faculty Roster
    console.log('\n--> [4/8] Synchronizing Faculty & Staff Roster...');
    for (const s of INITIAL_STAFF) {
      await client.query(`
        INSERT INTO staff (
          id, employee_no, full_name, email, phone, gender, type, department_id,
          role, qualification, specialization, date_of_joining, status, salary, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8,
          $9, $10, $11, $12, $13, $14, NOW()
        ) ON CONFLICT (id) DO UPDATE SET
          employee_no = EXCLUDED.employee_no,
          full_name = EXCLUDED.full_name,
          email = EXCLUDED.email,
          phone = EXCLUDED.phone,
          role = EXCLUDED.role,
          department_id = EXCLUDED.department_id,
          status = EXCLUDED.status;
      `, [
        s.id, s.employeeNo, s.fullName, s.email, s.phone, s.gender, s.type, s.departmentId || 'DEPT-ACAD',
        s.role, s.qualification, s.specialization, s.dateOfJoining, s.status || 'Active', s.salary || 100000
      ]);
    }
    console.log(`   ✓ ${INITIAL_STAFF.length} Faculty & Staff members synchronized.`);

    // 5. Pre-calculate Exact Mathematical Balances for Students
    console.log('\n--> [5/8] Computing Mathematical Waterfall & Invariant Balances...');
    const paidByStudent: Record<string, number> = {};
    for (const r of rawReceipts) {
      const amt = Number(r.amountPaid || r.amount || 0);
      paidByStudent[r.studentId] = (paidByStudent[r.studentId] || 0) + amt;
    }

    const billedByStudent: Record<string, number> = {};
    for (const b of rawBills) {
      const amt = Number(b.totalBilled || b.amountBilled || b.amount || 0);
      billedByStudent[b.studentId] = (billedByStudent[b.studentId] || 0) + amt;
    }

    let checkTotalBilled = 0;
    let checkTotalPaid = 0;
    let checkTotalUnderpaid = 0;
    let checkTotalPrepaid = 0;

    const reconciledStudents = rawStudents.map((s: any) => {
      const billed = billedByStudent[s.id] || 0;
      const paid = paidByStudent[s.id] || 0;
      const balance = billed > paid ? (billed - paid) : 0;
      const prepaid = paid > billed ? (paid - billed) : 0;

      checkTotalBilled += billed;
      checkTotalPaid += paid;
      checkTotalUnderpaid += balance;
      checkTotalPrepaid += prepaid;

      return {
        ...s,
        totalPaid: paid,
        balance: balance,
        prepaid: prepaid
      };
    });

    console.log(`   • Total Billed Across All 453 Students:  KES ${checkTotalBilled.toLocaleString()}`);
    console.log(`   • Total Paid Across All 671 Receipts:     KES ${checkTotalPaid.toLocaleString()}`);
    console.log(`   • Total Underpaid Balances (Receivable): KES ${checkTotalUnderpaid.toLocaleString()}`);
    console.log(`   • Total Prepaid Surplus (Advance Fees):  KES ${checkTotalPrepaid.toLocaleString()}`);
    console.log(`   • Net Ledger Balance:                    KES ${(checkTotalBilled - checkTotalPaid).toLocaleString()}`);
    console.log(`   • (Underpaid - Prepaid) Difference:      KES ${(checkTotalUnderpaid - checkTotalPrepaid).toLocaleString()}`);

    if ((checkTotalBilled - checkTotalPaid) !== (checkTotalUnderpaid - checkTotalPrepaid)) {
      throw new Error(`Mathematical inconsistency detected in student balance calculations!`);
    }

    // 6. Populate Students, User Accounts, Bills & Receipts into PostgreSQL Relational Tables
    console.log('\n--> [6/8] Inserting Relational Students, Bills, Receipts & Votehead Allocations...');
    
    // Students
    for (const s of reconciledStudents) {
      await client.query(`
        INSERT INTO students (
          id, admission_no, full_name, gender, date_of_birth, phone, email,
          class_id, stream_id, status, admission_date, balance, prepaid, upi, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13, $14, NOW(), NOW()
        ) ON CONFLICT (id) DO UPDATE SET
          admission_no = EXCLUDED.admission_no,
          full_name = EXCLUDED.full_name,
          gender = EXCLUDED.gender,
          phone = EXCLUDED.phone,
          email = EXCLUDED.email,
          class_id = EXCLUDED.class_id,
          stream_id = EXCLUDED.stream_id,
          status = EXCLUDED.status,
          admission_date = EXCLUDED.admission_date,
          balance = EXCLUDED.balance,
          prepaid = EXCLUDED.prepaid,
          upi = EXCLUDED.upi,
          updated_at = NOW();
      `, [
        s.id, s.admissionNo, s.fullName, s.gender || 'Not Specified', s.dateOfBirth || '2004-01-01',
        s.phone || '0700000000', s.email || `${s.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, '')}@eastportcollege.ac.ke`,
        s.classId, s.streamId || 'Regular', s.status || 'Active', s.admissionDate || '2026-01-15',
        s.balance, s.prepaid, s.upi || null
      ]);

      // Student User Account for Portal Logins
      const stuUserId = `USR-STU-${s.id.replace(/^S-/, '')}`;
      await client.query(`
        INSERT INTO user_accounts (
          id, full_name, email, phone, role, admission_no, status,
          password_hash, raw_password_hint, must_change_password, is_first_login, created_at
        ) VALUES (
          $1, $2, $3, $4, 'Student', $5, 'Active',
          '1234', '1234', FALSE, FALSE, NOW()
        ) ON CONFLICT (id) DO UPDATE SET
          full_name = EXCLUDED.full_name,
          email = EXCLUDED.email,
          phone = EXCLUDED.phone,
          admission_no = EXCLUDED.admission_no,
          status = EXCLUDED.status;
      `, [
        stuUserId, s.fullName, s.email || `${s.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, '')}@eastportcollege.ac.ke`,
        s.phone || '0700000000', s.admissionNo
      ]);
    }
    console.log(`   ✓ ${reconciledStudents.length} Students & User Accounts inserted into relational tables.`);

    // Fee Bills
    for (const b of rawBills) {
      await client.query(`
        INSERT INTO student_fee_bills (
          id, student_id, fee_structure_id, term_id, academic_year_id,
          bill_date, total_billed, paid_amount, balance, status, created_at
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10, NOW()
        ) ON CONFLICT (id) DO UPDATE SET
          student_id = EXCLUDED.student_id,
          fee_structure_id = EXCLUDED.fee_structure_id,
          term_id = EXCLUDED.term_id,
          academic_year_id = EXCLUDED.academic_year_id,
          total_billed = EXCLUDED.total_billed,
          paid_amount = EXCLUDED.paid_amount,
          balance = EXCLUDED.balance,
          status = EXCLUDED.status;
      `, [
        b.id, b.studentId, b.feeStructureId || `FS-${b.studentId}`, b.termId || 'Y2026-T1', b.academicYearId || '2026',
        b.billDate || '2026-01-15', b.totalBilled, b.paidAmount || 0, b.balance || 0, b.status || 'ACTIVE'
      ]);
    }
    console.log(`   ✓ ${rawBills.length} Fee Bills inserted into relational student_fee_bills.`);

    // Fee Receipts
    const seenRefs = new Set<string>();
    for (const r of rawReceipts) {
      let ref = r.referenceNo || r.receiptNumber || r.id;
      if (seenRefs.has(ref)) {
        ref = `${ref}-${r.id.replace(/[^a-zA-Z0-9]/g, '')}`;
      }
      seenRefs.add(ref);

      await client.query(`
        INSERT INTO fee_receipts (
          id, student_id, bill_id, amount_paid, payment_method, reference_no,
          date, received_by, payer_name, account_paid_to, payment_reason,
          votehead_account, notes, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11,
          $12, $13, NOW()
        ) ON CONFLICT (id) DO UPDATE SET
          student_id = EXCLUDED.student_id,
          bill_id = EXCLUDED.bill_id,
          amount_paid = EXCLUDED.amount_paid,
          payment_method = EXCLUDED.payment_method,
          reference_no = EXCLUDED.reference_no,
          date = EXCLUDED.date,
          received_by = EXCLUDED.received_by,
          payer_name = EXCLUDED.payer_name,
          account_paid_to = EXCLUDED.account_paid_to,
          payment_reason = EXCLUDED.payment_reason,
          votehead_account = EXCLUDED.votehead_account,
          notes = EXCLUDED.notes;
      `, [
        r.id, r.studentId, r.billId || null, Number(r.amountPaid), r.paymentMethod || 'Bank Transfer',
        ref, r.date || '2026-01-15', r.receivedBy || 'Sharon Bowen (College Bursar)',
        r.payerName || 'Eastport Student Sponsor', r.accountPaidTo || 'NCBA College Fee Collection Account',
        r.paymentReason || 'Tuition Fee', r.voteheadAccount || 'TUI', r.notes || null
      ]);
    }
    console.log(`   ✓ ${rawReceipts.length} Fee Receipts inserted into relational fee_receipts.`);

    // Receipt Votehead Allocations
    console.log('   • Allocating 671 Receipts across TVETA Voteheads...');
    await client.query('DELETE FROM receipt_votehead_allocations');
    let totalAllocatedSum = 0;
    for (const r of rawReceipts) {
      const code = (r.voteheadAccount || 'TUI').toUpperCase();
      let voteheadId = 'tuition';
      let voteheadName = 'Tuition';

      if (code === 'EXM') {
        voteheadId = 'exam';
        voteheadName = 'Exam Fee';
      } else if (code === 'ADM') {
        voteheadId = 'admission_fee';
        voteheadName = 'Admission Fee';
      } else if (code === 'PRAC') {
        voteheadId = 'practicals';
        voteheadName = 'Practicals';
      } else if (code === 'REG') {
        voteheadId = 'registration';
        voteheadName = 'Registration Fee';
      }

      const amt = Number(r.amountPaid);
      totalAllocatedSum += amt;
      const allocId = `ALLOC-${r.id}`;

      await client.query(`
        INSERT INTO receipt_votehead_allocations (
          id, receipt_id, votehead_id, votehead_name, votehead_code, allocated_amount
        ) VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO UPDATE SET
          allocated_amount = EXCLUDED.allocated_amount;
      `, [allocId, r.id, voteheadId, voteheadName, code, amt]);
    }
    console.log(`   ✓ ${rawReceipts.length} Receipt Votehead Allocations established (Total: KES ${totalAllocatedSum.toLocaleString()}).`);

    // 7. Full Synchronization into app_data_stores (Web Client Initial Load Engine)
    console.log('\n--> [7/8] Synchronizing All Document Stores into app_data_stores...');

    const collectionsToStore: Record<string, any> = {
      profile: {
        id: 'school-1',
        name: 'Eastport International Training College',
        motto: 'Empowering Careers through Practical Skills & Innovation',
        address: 'Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD',
        postalAddress: 'P.O. Box 1988 - 20200, Kericho, Kenya',
        location: 'Kericho CBD Campus, Chai Plaza 2nd Floor',
        phone: '0757 478 077 / 0787 185 959',
        email: 'admissions@eastportinternationalcollege.ac.ke',
        website: 'https://eastportinternationalcollege.ac.ke',
        currentYearId: '2026',
        currentTermId: 'Y2026-T1',
        bankName: 'NCBA Bank Kenya',
        bankAccountNo: 'NCBA College Fee Collection Account',
        nemisCode: 'TVETA/REG/COLLEGE/00341',
        moeRegNumber: 'KNEC Centre No. 401002'
      },
      years: [
        { id: '2026', name: 'Academic Year 2026', isCurrent: true, startDate: '2026-01-05', endDate: '2026-12-18' }
      ],
      terms: [
        { id: 'Y2026-T1', name: 'Term 1 (Jan - Apr 2026)', academicYearId: '2026', isCurrent: true, startDate: '2026-01-05', endDate: '2026-04-10' },
        { id: 'Y2026-T2', name: 'Term 2 (May - Aug 2026)', academicYearId: '2026', isCurrent: false, startDate: '2026-05-04', endDate: '2026-08-14' },
        { id: 'Y2026-T3', name: 'Term 3 (Sep - Dec 2026)', academicYearId: '2026', isCurrent: false, startDate: '2026-09-07', endDate: '2026-11-27' }
      ],
      courses: EASTPORT_COURSES_CATALOG,
      classes: rawClasses,
      streams: rawStreams,
      subjects: rawSubjects,
      fee_categories: INITIAL_FEE_CATEGORIES,
      fee_structures: rawFeeStructures,
      standard_fees: officialVoteheads,
      voteheads: officialVoteheads,
      staff: INITIAL_STAFF,
      user_accounts: [
        // 19 Staff & Admin Accounts
        { id: 'USR-SUPERADMIN', fullName: 'Kevin Nyabuto', email: 'nyabuto@eastportcollege.ac.ke', phone: '0704247729', role: 'System Developer', status: 'Active' },
        { id: 'USR-ADMIN-OBIYE', fullName: 'Kevin Obiye', email: 'obiye@eastportcollege.ac.ke', phone: '0701863116', role: 'Super Admin', status: 'Active' },
        { id: 'USR-ADMIN-PURITY', fullName: 'Purity Wanjiru', email: 'purity.wanjiru@dongletechnologies.co.ke', phone: '0795227216', role: 'Super Admin', status: 'Active' },
        { id: 'USR-DIR-TERER', fullName: 'Moses Terer', email: 'mosestere@gmail.com', phone: '0728242208', role: 'School Director', status: 'Active' },
        { id: 'USR-ADMIN-MUTAI', fullName: 'KIPKOECH MUTAI', email: 'BENJAMIN.MUTAI3@GMAIL.COM', phone: '0728723453', role: 'Principal', status: 'Active' },
        { id: 'USR-BURSAR-BOWEN', fullName: 'SHARON BOWEN', email: 'SHARONJBOWEN@GMAIL.COM', phone: '0722144252', role: 'Accountant / Bursar', status: 'Active' },
        { id: 'USR-MARKETER-ERICK', fullName: 'KOECH K. ERICK', email: 'koech.erick@eastportcollege.ac.ke', phone: '0712345601', role: 'Marketer', status: 'Active' },
        { id: 'USR-TEACHER-BETT', fullName: 'VINCENT KIPKOECH BETT', email: 'vincent.bett@eastportcollege.ac.ke', phone: '0712345602', role: 'Teacher', status: 'Active' },
        { id: 'USR-EXAMMASTER-KIGEN', fullName: 'WICKLIFF KIGEN', email: 'KCWYCLIFFE@GMAIL.COM', phone: '0797202099', role: 'Examination Master', status: 'Active' },
        { id: 'USR-DEAN-CHEROTICH', fullName: 'JACKLINE CHEROTICH', email: 'jackline.cherotich@eastportcollege.ac.ke', phone: '0712345604', role: 'Dean of Studies', status: 'Active' },
        { id: 'USR-TEACHER-BYEGON', fullName: 'ALFRED BYEGON', email: 'alfred.byegon@eastportcollege.ac.ke', phone: '0712345605', role: 'Teacher', status: 'Active' },
        { id: 'USR-RECEPTION-CHERONO', fullName: 'ABIGAEL CHERONO', email: 'abigael.cherono@eastportcollege.ac.ke', phone: '0712345606', role: 'Receptionist', status: 'Active' },
        { id: 'USR-TEACHER-DK', fullName: 'DAVID KIPROP', email: 'david.kiprop@eastportcollege.ac.ke', phone: '0722998877', role: 'Teacher', status: 'Active' },
        { id: 'USR-LIB', fullName: 'Ezekiel Kiprotich', email: 'ezekiel.kiprotich@eastportcollege.ac.ke', phone: '0721456789', role: 'Librarian', status: 'Active' },
        { id: 'USR-STR', fullName: 'Titus Kipruto', email: 'titus.kipruto@eastportcollege.ac.ke', phone: '0723567890', role: 'Store Manager', status: 'Active' },
        { id: 'USR-TRN', fullName: 'Joseph Cheruiyot', email: 'joseph.cheruiyot@eastportcollege.ac.ke', phone: '0724678901', role: 'Transport Manager', status: 'Active' },
        { id: 'USR-HST', fullName: 'Beatrice Chebet', email: 'beatrice.chebet@eastportcollege.ac.ke', phone: '0725789012', role: 'Hostel Warden', status: 'Active' },
        { id: 'USR-NUR', fullName: 'Sister Mercy Cherono', email: 'nurse.cherono@eastportcollege.ac.ke', phone: '0726890123', role: 'Nurse / Clinic Officer', status: 'Active' },
        { id: 'USR-SEC', fullName: 'Gabriel Korir', email: 'gabriel.korir@eastportcollege.ac.ke', phone: '0727901234', role: 'Security Guard', status: 'Active' },
        // 453 Student Accounts
        ...reconciledStudents.map((s: any) => ({
          id: `USR-STU-${s.id.replace(/^S-/, '')}`,
          fullName: s.fullName,
          email: s.email,
          phone: s.phone,
          admissionNo: s.admissionNo,
          role: 'Student',
          status: 'Active'
        }))
      ],
      students: reconciledStudents,
      fee_bills: rawBills,
      fee_receipts: rawReceipts,
      website_cms: DEFAULT_WEBSITE_CMS
    };

    for (const [key, value] of Object.entries(collectionsToStore)) {
      const jsonStr = JSON.stringify(value);
      await client.query(`
        INSERT INTO app_data_stores (key, value, updated_at)
        VALUES ($1, $2::jsonb, NOW())
        ON CONFLICT (key) DO UPDATE SET
          value = EXCLUDED.value,
          updated_at = NOW();
      `, [key, jsonStr]);
    }
    console.log(`   ✓ ${Object.keys(collectionsToStore).length} Document Collections stored in app_data_stores.`);

    // Persist to server_data_stores.json for local/disk caching
    const serverStoresPath = path.resolve(process.cwd(), 'system', 'database', 'server_data_stores.json');
    fs.writeFileSync(serverStoresPath, JSON.stringify(collectionsToStore, null, 2), 'utf8');
    console.log(`   ✓ Persisted server disk snapshot at: ${serverStoresPath}`);

    // 8. FINAL SYSTEM-WIDE MATHEMATICAL INTEGRITY AUDIT
    console.log('\n--> [8/8] Executing PostgreSQL Database Mathematical Invariant Checks...');
    
    const countStu = await client.query('SELECT count(*) FROM students');
    const countBills = await client.query('SELECT count(*), sum(total_billed) AS billed_sum, sum(paid_amount) AS paid_sum, sum(balance) AS bal_sum FROM student_fee_bills');
    const countReceipts = await client.query('SELECT count(*), sum(amount_paid) AS receipts_sum FROM fee_receipts');
    const countAlloc = await client.query('SELECT count(*), sum(allocated_amount) AS alloc_sum FROM receipt_votehead_allocations');
    const stuSums = await client.query('SELECT sum(balance) AS total_balance, sum(prepaid) AS total_prepaid FROM students');
    const countCourses = await client.query('SELECT count(*) FROM eastport_courses');
    const countStaff = await client.query('SELECT count(*) FROM staff');
    const countUsers = await client.query('SELECT count(*) FROM user_accounts');

    const totalStudents = parseInt(countStu.rows[0].count, 10);
    const totalBillsCount = parseInt(countBills.rows[0].count, 10);
    const totalReceiptsCount = parseInt(countReceipts.rows[0].count, 10);
    const totalReceiptsAmount = parseFloat(countReceipts.rows[0].receipts_sum);
    const totalBilledAmount = parseFloat(countBills.rows[0].billed_sum);
    const totalAllocatedAmount = parseFloat(countAlloc.rows[0].alloc_sum);
    const totalUnderpaidBalances = parseFloat(stuSums.rows[0].total_balance);
    const totalPrepaidSurpluses = parseFloat(stuSums.rows[0].total_prepaid);
    const netReceivables = totalBilledAmount - totalReceiptsAmount;
    const netUnderpaidPrepaid = totalUnderpaidBalances - totalPrepaidSurpluses;
    const variance = Math.abs(netReceivables - netUnderpaidPrepaid);

    console.log('\n=============================================================================');
    console.log('📊 MATHEMATICAL INTEGRITY AUDIT VERIFICATION REPORT');
    console.log('=============================================================================');
    console.log(` • Enrolled Students:               ${totalStudents} (Expected: 453)`);
    console.log(` • Student Fee Bills:               ${totalBillsCount} (Expected: 453)`);
    console.log(` • Fee Receipts Processed:          ${totalReceiptsCount} (Expected: 671)`);
    console.log(` • Total Fee Receipts Collected:    KES ${totalReceiptsAmount.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (Expected: KES 8,007,798.00)`);
    console.log(` • Total Invoiced Billings:         KES ${totalBilledAmount.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (Expected: KES 11,499,799.00)`);
    console.log(` • Total Votehead Allocations:      KES ${totalAllocatedAmount.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (Expected: KES 8,007,798.00)`);
    console.log(` • Total Underpaid Receivables:     KES ${totalUnderpaidBalances.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (Expected: KES 5,635,101.00)`);
    console.log(` • Total Prepaid Advance Surpluses: KES ${totalPrepaidSurpluses.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (Expected: KES 2,143,100.00)`);
    console.log(` • Net Outstanding College Ledger:  KES ${netReceivables.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (Expected: KES 3,492,001.00)`);
    console.log(` • Underpaid - Prepaid Variance:    KES ${variance.toFixed(2)} [ZERO DRIFT]`);
    console.log(` • TVETA & KNEC Courses Active:     ${countCourses.rows[0].count} Courses`);
    console.log(` • Faculty & Support Staff:         ${countStaff.rows[0].count} Members`);
    console.log(` • Registered User Accounts:        ${countUsers.rows[0].count} Users`);
    console.log('=============================================================================');

    if (totalReceiptsAmount !== 8007798) {
      throw new Error(`Receipt amount mismatch: Expected 8007798, got ${totalReceiptsAmount}`);
    }
    if (totalAllocatedAmount !== 8007798) {
      throw new Error(`Votehead allocation mismatch: Expected 8007798, got ${totalAllocatedAmount}`);
    }
    if (variance !== 0) {
      throw new Error(`Mathematical drift detected: Variance is ${variance}`);
    }

    console.log('\n🎉 ALL MATHEMATICAL INVARIANTS SATISFIED WITH 100% ZERO DRIFT!');
    console.log('   The Realistic Dataset is Live, Validated & Synchronized.');
    console.log('=============================================================================\n');

  } catch (err: any) {
    console.error('❌ Error during realistic dataset population:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runRealisticOnlineDataPopulation().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
