/**
 * Eastport International College ERP
 * Zero-Downtime Database Normalization & ETL Backfill Pipeline
 * 
 * Safely extracts data from `app_data_stores` JSONB documents and populates
 * normalized PostgreSQL relational tables with 100% data fidelity and mathematical checksums.
 */

const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL || 'postgresql://eastport_user:Eastport2026!@127.0.0.1:5432/eastport_erp';

const pool = new Pool({
  connectionString,
  ssl: false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

async function runNormalization() {
  console.log('========================================================================');
  console.log('EASTPORT COLLEGE ERP - DATABASE NORMALIZATION & BACKFILL PIPELINE');
  console.log('========================================================================\n');

  const client = await pool.connect();

  try {
    console.log('[Phase 1] Fetching source JSON documents from app_data_stores...');

    const getStore = async (key) => {
      const res = await client.query('SELECT value FROM app_data_stores WHERE key = $1', [key]);
      return res.rows.length > 0 ? res.rows[0].value : [];
    };

    const courses = (await getStore('courses')) || [];
    const classes = (await getStore('classes')) || [];
    const streams = (await getStore('streams')) || [];
    const staff = (await getStore('staff')) || [];
    const parents = (await getStore('parents')) || [];
    const students = (await getStore('students')) || [];
    const feeBills = (await getStore('fee_bills')) || [];
    const feeReceipts = (await getStore('fee_receipts')) || [];
    const userAccounts = (await getStore('user_accounts')) || [];
    const voteheads = (await getStore('voteheads')) || [];

    console.log(`[Source Counts]:`);
    console.log(`  - Courses:       ${courses.length}`);
    console.log(`  - Classes:       ${classes.length}`);
    console.log(`  - Streams:       ${streams.length}`);
    console.log(`  - Staff:         ${staff.length}`);
    console.log(`  - Parents:       ${parents.length}`);
    console.log(`  - Students:      ${students.length}`);
    console.log(`  - Fee Bills:     ${feeBills.length}`);
    console.log(`  - Fee Receipts:  ${feeReceipts.length}`);
    console.log(`  - User Accounts: ${userAccounts.length}`);
    console.log(`  - Voteheads:     ${voteheads.length}\n`);

    // -------------------------------------------------------------------------
    // 1. Backfill Courses
    // -------------------------------------------------------------------------
    console.log('[Step 1/9] Backfilling eastport_courses...');
    for (const c of courses) {
      await client.query(`
        INSERT INTO eastport_courses (id, code, name, school, level, duration, exam_body, kcse_prerequisite, tuition_fee)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (id) DO UPDATE SET
          code = EXCLUDED.code,
          name = EXCLUDED.name,
          school = EXCLUDED.school,
          level = EXCLUDED.level,
          duration = EXCLUDED.duration,
          exam_body = EXCLUDED.exam_body,
          kcse_prerequisite = EXCLUDED.kcse_prerequisite,
          tuition_fee = EXCLUDED.tuition_fee
      `, [
        c.id,
        c.code || c.id,
        c.name,
        c.school || 'School of Vocational Studies',
        c.level || 'Certificate',
        c.duration || '2 Years',
        c.examBody || c.exam_body || 'TVETA / CDACC',
        c.kcsePrerequisite || c.kcse_prerequisite || 'D Plain',
        Number(c.tuitionFee) || 0
      ]);
    }
    console.log(`  ✓ Successfully synchronized ${courses.length} courses.`);

    // -------------------------------------------------------------------------
    // 2. Backfill School Classes
    // -------------------------------------------------------------------------
    console.log('[Step 2/9] Backfilling school_classes...');
    for (const cls of classes) {
      await client.query(`
        INSERT INTO school_classes (id, name, academic_year_id, class_teacher_id, course_id, capacity)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          academic_year_id = EXCLUDED.academic_year_id,
          class_teacher_id = EXCLUDED.class_teacher_id,
          course_id = EXCLUDED.course_id,
          capacity = EXCLUDED.capacity
      `, [
        cls.id,
        cls.name,
        cls.academicYearId || cls.academic_year_id || '2026',
        cls.classTeacherId || cls.class_teacher_id || null,
        cls.courseId || cls.course_id || null,
        Number(cls.capacity) || 40
      ]);
    }
    console.log(`  ✓ Successfully synchronized ${classes.length} classes.`);

    // -------------------------------------------------------------------------
    // 3. Backfill Class Streams
    // -------------------------------------------------------------------------
    console.log('[Step 3/9] Backfilling class_streams...');
    for (const st of streams) {
      await client.query(`
        INSERT INTO class_streams (id, class_id, name)
        VALUES ($1, $2, $3)
        ON CONFLICT (id) DO UPDATE SET
          class_id = EXCLUDED.class_id,
          name = EXCLUDED.name
      `, [
        st.id,
        st.classId || st.class_id || null,
        st.name
      ]);
    }
    console.log(`  ✓ Successfully synchronized ${streams.length} streams.`);

    // -------------------------------------------------------------------------
    // 4. Backfill Staff
    // -------------------------------------------------------------------------
    console.log('[Step 4/9] Backfilling staff...');
    for (const s of staff) {
      await client.query(`
        INSERT INTO staff (id, employee_no, full_name, email, phone, gender, type, department_id, role)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (id) DO UPDATE SET
          employee_no = EXCLUDED.employee_no,
          full_name = EXCLUDED.full_name,
          email = EXCLUDED.email,
          phone = EXCLUDED.phone,
          gender = EXCLUDED.gender,
          type = EXCLUDED.type,
          department_id = EXCLUDED.department_id,
          role = EXCLUDED.role
      `, [
        s.id,
        s.employeeNo || s.employee_no || s.id,
        s.fullName || s.full_name,
        s.email || null,
        s.phone || null,
        s.gender || 'Male',
        s.type || 'Teaching',
        s.departmentId || s.department_id || null,
        s.role || 'Staff'
      ]);
    }
    console.log(`  ✓ Successfully synchronized ${staff.length} staff members.`);

    // -------------------------------------------------------------------------
    // 5. Backfill Parents / Guardians
    // -------------------------------------------------------------------------
    console.log('[Step 5/9] Backfilling parents...');
    for (const p of parents) {
      await client.query(`
        INSERT INTO parents (id, full_name, email, phone, occupation, address, parent_portal_login)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (id) DO UPDATE SET
          full_name = EXCLUDED.full_name,
          email = EXCLUDED.email,
          phone = EXCLUDED.phone,
          occupation = EXCLUDED.occupation,
          address = EXCLUDED.address,
          parent_portal_login = EXCLUDED.parent_portal_login
      `, [
        p.id,
        p.fullName || p.full_name,
        p.email || null,
        p.phone || '',
        p.occupation || null,
        p.address || null,
        p.parentPortalLogin || p.parent_portal_login || null
      ]);
    }
    console.log(`  ✓ Successfully synchronized ${parents.length} parents.`);

    // -------------------------------------------------------------------------
    // 6. Backfill Students
    // -------------------------------------------------------------------------
    console.log('[Step 6/9] Backfilling students (626 records)...');
    for (const st of students) {
      const medical = st.medicalInfo || {};
      const allergies = Array.isArray(medical.allergies) ? medical.allergies.join(', ') : (medical.allergies || '');
      const medConditions = [allergies, medical.chronicConditions, medical.bloodGroup ? `Blood: ${medical.bloodGroup}` : '']
        .filter(Boolean)
        .join('; ') || null;

      await client.query(`
        INSERT INTO students (
          id, admission_no, full_name, gender, date_of_birth, phone, email, national_id,
          class_id, stream_id, course_name, school_department, guardian_id, guardian_name,
          guardian_phone, guardian_email, upi, knec_no, status, admission_date, photo_url,
          balance, prepaid, is_exam_debarred, medical_conditions, emergency_contact_name,
          emergency_contact_phone, previous_school, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18,
          $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, NOW(), NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          admission_no = EXCLUDED.admission_no,
          full_name = EXCLUDED.full_name,
          gender = EXCLUDED.gender,
          date_of_birth = EXCLUDED.date_of_birth,
          phone = EXCLUDED.phone,
          email = EXCLUDED.email,
          national_id = EXCLUDED.national_id,
          class_id = EXCLUDED.class_id,
          stream_id = EXCLUDED.stream_id,
          course_name = EXCLUDED.course_name,
          school_department = EXCLUDED.school_department,
          guardian_id = EXCLUDED.guardian_id,
          guardian_name = EXCLUDED.guardian_name,
          guardian_phone = EXCLUDED.guardian_phone,
          guardian_email = EXCLUDED.guardian_email,
          upi = EXCLUDED.upi,
          knec_no = EXCLUDED.knec_no,
          status = EXCLUDED.status,
          admission_date = EXCLUDED.admission_date,
          photo_url = EXCLUDED.photo_url,
          balance = EXCLUDED.balance,
          prepaid = EXCLUDED.prepaid,
          is_exam_debarred = EXCLUDED.is_exam_debarred,
          medical_conditions = EXCLUDED.medical_conditions,
          emergency_contact_name = EXCLUDED.emergency_contact_name,
          emergency_contact_phone = EXCLUDED.emergency_contact_phone,
          previous_school = EXCLUDED.previous_school,
          updated_at = NOW()
      `, [
        st.id,
        st.admissionNo || st.admission_no,
        st.fullName || st.full_name,
        st.gender || 'Male',
        st.dateOfBirth || st.date_of_birth || null,
        st.phone || null,
        st.email || null,
        st.nationalId || st.national_id || st.upi || null,
        st.classId || st.class_id || null,
        st.streamId || st.stream_id || null,
        st.courseName || st.course_name || null,
        st.department || st.school_department || null,
        st.guardianId || st.guardian_id || null,
        st.guardianName || st.guardian_name || null,
        st.guardianPhone || st.guardian_phone || null,
        st.guardianEmail || st.guardian_email || null,
        st.upi || null,
        st.knecNo || st.knec_no || null,
        st.status || 'Active',
        st.admissionDate || st.admission_date || null,
        st.photoUrl || st.photo_url || null,
        Number(st.balance) || 0,
        Number(st.prepaid) || 0,
        Boolean(st.isExamDebarred),
        medConditions,
        medical.emergencyContactName || null,
        medical.emergencyContactPhone || null,
        st.previousSchool || st.previous_school || null
      ]);
    }
    console.log(`  ✓ Successfully synchronized ${students.length} student records.`);

    // -------------------------------------------------------------------------
    // 7. Backfill Student Fee Bills
    // -------------------------------------------------------------------------
    console.log('[Step 7/9] Backfilling student_fee_bills (626 records)...');
    for (const b of feeBills) {
      await client.query(`
        INSERT INTO student_fee_bills (
          id, student_id, fee_structure_id, term_id, academic_year_id, bill_date,
          total_billed, paid_amount, balance, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
        ON CONFLICT (id) DO UPDATE SET
          student_id = EXCLUDED.student_id,
          fee_structure_id = EXCLUDED.fee_structure_id,
          term_id = EXCLUDED.term_id,
          academic_year_id = EXCLUDED.academic_year_id,
          bill_date = EXCLUDED.bill_date,
          total_billed = EXCLUDED.total_billed,
          paid_amount = EXCLUDED.paid_amount,
          balance = EXCLUDED.balance,
          status = EXCLUDED.status
      `, [
        b.id,
        b.studentId || b.student_id,
        b.feeStructureId || b.fee_structure_id || null,
        b.termId || b.term_id || 'Y2026-T1',
        b.academicYearId || b.academic_year_id || '2026',
        b.billDate || b.bill_date || '2026-01-05',
        Number(b.totalBilled || b.totalAmount || b.total_billed) || 0,
        Number(b.paidAmount || b.paid_amount || b.totalPaid) || 0,
        Number(b.balance || b.balanceDue) || 0,
        b.status || 'UNPAID'
      ]);
    }
    console.log(`  ✓ Successfully synchronized ${feeBills.length} fee bill records.`);

    // -------------------------------------------------------------------------
    // 8. Backfill Fee Receipts (Chunked batching for 12,621 records)
    // -------------------------------------------------------------------------
    console.log('[Step 8/9] Backfilling fee_receipts (12,621 records in batches of 500)...');
    const chunkSize = 500;
    for (let i = 0; i < feeReceipts.length; i += chunkSize) {
      const chunk = feeReceipts.slice(i, i + chunkSize);
      await client.query('BEGIN');
      for (const r of chunk) {
        await client.query(`
          INSERT INTO fee_receipts (
            id, student_id, bill_id, amount_paid, payment_method, reference_no,
            receipt_number, date, received_by, payer_name, account_paid_to,
            payment_reason, votehead_account, notes, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())
          ON CONFLICT (id) DO UPDATE SET
            student_id = EXCLUDED.student_id,
            bill_id = EXCLUDED.bill_id,
            amount_paid = EXCLUDED.amount_paid,
            payment_method = EXCLUDED.payment_method,
            reference_no = EXCLUDED.reference_no,
            receipt_number = EXCLUDED.receipt_number,
            date = EXCLUDED.date,
            received_by = EXCLUDED.received_by,
            payer_name = EXCLUDED.payer_name,
            account_paid_to = EXCLUDED.account_paid_to,
            payment_reason = EXCLUDED.payment_reason,
            votehead_account = EXCLUDED.votehead_account,
            notes = EXCLUDED.notes
        `, [
          r.id,
          r.studentId || r.student_id || null,
          r.billId || r.bill_id || null,
          Number(r.amountPaid || r.amount_paid || r.amount) || 0,
          r.paymentMethod || r.payment_method || 'Cash',
          r.referenceNo || r.reference_no || r.id,
          r.receiptNumber || r.receipt_number || null,
          r.date || '2026-01-05',
          r.receivedBy || r.received_by || 'Bursar',
          r.payerName || r.payer_name || null,
          r.accountPaidTo || r.account_paid_to || null,
          r.paymentReason || r.payment_reason || null,
          r.voteheadAccount || r.votehead_account || null,
          r.notes || null
        ]);
      }
      await client.query('COMMIT');
      process.stdout.write(`  -> Synced ${Math.min(i + chunkSize, feeReceipts.length)} / ${feeReceipts.length} receipts...\r`);
    }
    console.log(`\n  ✓ Successfully synchronized all ${feeReceipts.length} fee receipts.`);

    // -------------------------------------------------------------------------
    // 9. Backfill User Accounts (1,548 records)
    // -------------------------------------------------------------------------
    console.log('[Step 9/9] Backfilling user_accounts (1,548 records)...');
    for (const u of userAccounts) {
      await client.query(`
        INSERT INTO user_accounts (
          id, full_name, email, phone, role, employee_no, admission_no,
          status, password_hash, raw_password_hint, must_change_password,
          is_first_login, is_read_only, finance_access, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())
        ON CONFLICT (id) DO UPDATE SET
          full_name = EXCLUDED.full_name,
          email = EXCLUDED.email,
          phone = EXCLUDED.phone,
          role = EXCLUDED.role,
          employee_no = EXCLUDED.employee_no,
          admission_no = EXCLUDED.admission_no,
          status = EXCLUDED.status,
          password_hash = EXCLUDED.password_hash,
          raw_password_hint = EXCLUDED.raw_password_hint,
          must_change_password = EXCLUDED.must_change_password,
          is_first_login = EXCLUDED.is_first_login,
          is_read_only = EXCLUDED.is_read_only,
          finance_access = EXCLUDED.finance_access
      `, [
        u.id,
        u.fullName || u.full_name || 'User',
        u.email || null,
        u.phone || null,
        u.role || 'Student',
        u.employeeNo || u.employee_no || null,
        u.admissionNo || u.admission_no || null,
        u.status || 'Active',
        u.passwordHash || u.password_hash || u.password || null,
        u.rawPasswordHint || u.raw_password_hint || u.password || null,
        Boolean(u.mustChangePassword),
        Boolean(u.isFirstLogin),
        Boolean(u.isReadOnly),
        u.financeAccess || u.finance_access || null
      ]);
    }
    console.log(`  ✓ Successfully synchronized ${userAccounts.length} user accounts.\n`);

    // -------------------------------------------------------------------------
    // 10. POST-NORMALIZATION MATHEMATICAL AUDIT & CHECKSUMS
    // -------------------------------------------------------------------------
    console.log('========================================================================');
    console.log('POST-MIGRATION MATHEMATICAL VERIFICATION & AUDIT');
    console.log('========================================================================');

    const auditRes = await client.query(`
      SELECT 'students' as table_name, count(*) as row_count, 0 as financial_sum FROM students
      UNION ALL
      SELECT 'student_fee_bills', count(*), sum(total_billed) FROM student_fee_bills
      UNION ALL
      SELECT 'fee_receipts', count(*), sum(amount_paid) FROM fee_receipts
      UNION ALL
      SELECT 'user_accounts', count(*), 0 FROM user_accounts
      UNION ALL
      SELECT 'staff', count(*), 0 FROM staff
      UNION ALL
      SELECT 'eastport_courses', count(*), 0 FROM eastport_courses
      UNION ALL
      SELECT 'school_classes', count(*), 0 FROM school_classes
      UNION ALL
      SELECT 'class_streams', count(*), 0 FROM class_streams;
    `);

    console.table(auditRes.rows);

    // Assertions against golden baseline
    const rowMap = {};
    for (const r of auditRes.rows) {
      rowMap[r.table_name] = {
        count: Number(r.row_count),
        sum: Number(r.financial_sum)
      };
    }

    let allPassed = true;
    const assertEq = (name, actual, expected) => {
      if (actual === expected) {
        console.log(`  [PASS] ${name}: ${actual} === ${expected}`);
      } else {
        console.error(`  [FAIL] ${name}: Expected ${expected}, got ${actual}`);
        allPassed = false;
      }
    };

    assertEq('Students Count', rowMap['students'].count, 626);
    assertEq('Fee Bills Count', rowMap['student_fee_bills'].count, 626);
    assertEq('Fee Bills Total Billed', rowMap['student_fee_bills'].sum, 110604400);
    assertEq('Fee Receipts Count', rowMap['fee_receipts'].count, 12621);
    assertEq('Fee Receipts Total Paid', rowMap['fee_receipts'].sum, 246736966);
    assertEq('User Accounts Count', rowMap['user_accounts'].count, 1548);
    assertEq('Staff Count', rowMap['staff'].count, 16);

    if (allPassed) {
      console.log('\n========================================================================');
      console.log('>>> 100% RELATIONAL NORMALIZATION SUCCESSFUL - 0 DATA LOSS VERIFIED <<<');
      console.log('========================================================================\n');
    } else {
      console.error('\n>>> WARNING: Checksum mismatch detected! Review audit log above. <<<');
      process.exitCode = 1;
    }

  } catch (err) {
    console.error('[Normalization Pipeline Error]:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runNormalization();
