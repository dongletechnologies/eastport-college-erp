import 'dotenv/config';
/**
 * Novahost VPS PostgreSQL Database Adapter
 * Configured for real-time multi-user school ledger access, auto-schema initialization,
 * two-way sync, and M-Pesa transaction auditing.
 */

import pg from 'pg';

const { Pool } = pg;

// Read connection configuration from environment or fallback
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

let pool: pg.Pool | null = null;

if (connectionString || process.env.PGHOST) {
  const poolConfig: pg.PoolConfig = connectionString
    ? {
        connectionString,
        ssl: process.env.NODE_ENV === 'production' && !connectionString.includes('localhost') ? { rejectUnauthorized: false } : false,
        max: 25, // Max concurrent database connections
        idleTimeoutMillis: 30000, // Close idle clients after 30s
        connectionTimeoutMillis: 5000, // Timeout after 5s if pool cannot acquire client (prevents indefinite freeze)
        statement_timeout: 15000, // Terminate any query taking > 15s to prevent persistent row locks
        query_timeout: 15000,
      }
    : {
        host: process.env.PGHOST || 'localhost',
        port: parseInt(process.env.PGPORT || '5432', 10),
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || '',
        database: process.env.PGDATABASE || 'eastport_erp',
        ssl: false,
        max: 25,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
        statement_timeout: 15000,
        query_timeout: 15000,
      };

  pool = new Pool(poolConfig);

  pool.on('error', (err: any) => {
    // Normal PostgreSQL connection recycling on idle termination
    if (err?.message?.includes('terminating connection') || err?.code === '57P01') {
      return;
    }
    console.warn('[PostgreSQL Pool Warning]:', err.message);
  });
}

/**
 * Initializes the PostgreSQL schema required for full ERP operation.
 * Creates `app_data_stores`, `mpesa_transactions`, and `system_audit_logs` tables and indexes.
 */
export async function initVpsPostgresSchema(): Promise<{ success: boolean; message: string }> {
  if (!pool) {
    return {
      success: false,
      message: 'PostgreSQL pool not active (running in in-memory mode).'
    };
  }

  let client: any = null;
  try {
    client = await pool.connect();
    await client.query('BEGIN');

    // 1. Generic Key-Value Document Store for College Collections
    await client.query(`
      CREATE TABLE IF NOT EXISTS app_data_stores (
        key VARCHAR(255) PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // 2. High-Performance Dedicated M-Pesa C2B / STK Transactions Ledger
    await client.query(`
      CREATE TABLE IF NOT EXISTS mpesa_transactions (
        id VARCHAR(255) PRIMARY KEY,
        mpesa_receipt VARCHAR(100),
        phone VARCHAR(50),
        amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        student_adm_no VARCHAR(100),
        student_id VARCHAR(100),
        student_name VARCHAR(255),
        raw_payload JSONB,
        status VARCHAR(50) DEFAULT 'PROCESSED',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // 3. Security and Transaction Audit Trail (Aligned with production VPS schema)
    await client.query(`
      CREATE TABLE IF NOT EXISTS system_audit_logs (
        id VARCHAR(64) PRIMARY KEY,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        user_name VARCHAR(255) NOT NULL,
        user_role VARCHAR(100) NOT NULL,
        action TEXT NOT NULL,
        module VARCHAR(100) NOT NULL,
        details JSONB,
        ip_address VARCHAR(50) DEFAULT '127.0.0.1'
      );
    `);

    // Create Indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_mpesa_receipt ON mpesa_transactions (mpesa_receipt);
      CREATE INDEX IF NOT EXISTS idx_mpesa_student_adm ON mpesa_transactions (student_adm_no);
      CREATE INDEX IF NOT EXISTS idx_mpesa_status ON mpesa_transactions (status);
      CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON system_audit_logs (timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_module ON system_audit_logs (module);
      CREATE INDEX IF NOT EXISTS idx_app_data_stores_updated ON app_data_stores (updated_at DESC);
    `);

    await client.query('COMMIT');
    console.log('[PostgreSQL VPS] Database schema tables and indexes successfully verified and initialized.');
    return {
      success: true,
      message: 'PostgreSQL VPS schema initialized successfully.'
    };
  } catch (err: any) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch {}
    }
    console.warn('[PostgreSQL VPS Notice] Schema initialization notice:', err.message);
    return {
      success: false,
      message: `Failed to initialize PostgreSQL schema: ${err.message}`
    };
  } finally {
    if (client) {
      try { client.release(); } catch {}
    }
  }
}

/**
 * Saves or updates a JSON document in `app_data_stores`
 */
export async function saveToVpsPostgres(key: string, data: any): Promise<boolean> {
  if (!pool) return false;
  try {
    const jsonStr = JSON.stringify(data);
    await pool.query(
      `INSERT INTO app_data_stores (key, value, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key)
       DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [key, jsonStr]
    );
    return true;
  } catch (err: any) {
    console.error(`[PostgreSQL VPS Error] Failed to save key '${key}':`, err.message);
    return false;
  }
}

/**
 * Deletes a document by key from `app_data_stores`
 */
export async function deleteFromVpsPostgres(key: string): Promise<boolean> {
  if (!pool) return false;
  try {
    await pool.query('DELETE FROM app_data_stores WHERE key = $1', [key]);
    return true;
  } catch (err: any) {
    console.error(`[PostgreSQL VPS Error] Failed to delete key '${key}':`, err.message);
    return false;
  }
}

/**
 * Retrieves a single store by key from `app_data_stores`
 */
export async function getFromVpsPostgres<T>(key: string): Promise<T | null> {
  if (!pool) return null;
  try {
    const res = await pool.query('SELECT value FROM app_data_stores WHERE key = $1', [key]);
    if (res.rows.length > 0) {
      return res.rows[0].value as T;
    }
    return null;
  } catch (err: any) {
    console.error(`[PostgreSQL VPS Error] Failed to fetch key '${key}':`, err.message);
    return null;
  }
}

/**
 * Retrieves all stored documents from `app_data_stores`
 */
export async function getAllVpsPostgresStores(): Promise<Record<string, any>> {
  if (!pool) return {};
  try {
    const res = await pool.query('SELECT key, value FROM app_data_stores');
    const result: Record<string, any> = {};
    for (const row of res.rows) {
      result[row.key] = row.value;
    }
    return result;
  } catch (err: any) {
    console.error('[PostgreSQL VPS Error] Failed to fetch all stores:', err.message);
    return {};
  }
}

/**
 * Records an M-Pesa payment transaction into the dedicated `mpesa_transactions` table
 */
export async function recordMpesaTransaction(tx: {
  id: string;
  mpesaReceipt: string;
  phone: string;
  amount: number;
  studentAdmNo?: string;
  studentId?: string;
  studentName?: string;
  rawPayload?: any;
  status?: string;
}): Promise<boolean> {
  if (!pool) return false;
  try {
    await pool.query(
      `INSERT INTO mpesa_transactions (id, mpesa_receipt, phone, amount, student_adm_no, student_id, student_name, raw_payload, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, NOW())
       ON CONFLICT (id)
       DO UPDATE SET
         status = EXCLUDED.status,
         student_adm_no = EXCLUDED.student_adm_no,
         student_id = EXCLUDED.student_id,
         student_name = EXCLUDED.student_name`,
      [
        tx.id,
        tx.mpesaReceipt,
        tx.phone,
        tx.amount,
        tx.studentAdmNo || null,
        tx.studentId || null,
        tx.studentName || null,
        JSON.stringify(tx.rawPayload || {}),
        tx.status || 'PROCESSED'
      ]
    );
    return true;
  } catch (err: any) {
    console.error('[PostgreSQL VPS Error] Failed to record M-Pesa transaction:', err.message);
    return false;
  }
}

/**
 * Retrieves M-Pesa transactions from PostgreSQL
 */
export async function getVpsMpesaTransactions(limit: number = 100): Promise<any[]> {
  if (!pool) return [];
  try {
    const res = await pool.query('SELECT * FROM mpesa_transactions ORDER BY created_at DESC LIMIT $1', [limit]);
    return res.rows;
  } catch (err: any) {
    console.error('[PostgreSQL VPS Error] Failed to fetch M-Pesa transactions:', err.message);
    return [];
  }
}

/**
 * Inserts a security audit record into `system_audit_logs`
 * Compatible with production VPS schema: (id, action, user_name, user_role, details JSONB, module, ip_address, timestamp)
 */
export async function logVpsAudit(log: {
  id: string;
  action: string;
  user: string;
  role?: string;
  details: any;
  module?: string;
  ipAddress?: string;
}): Promise<boolean> {
  if (!pool) return false;
  try {
    await pool.query(
      `INSERT INTO system_audit_logs
       (id, action, user_name, user_role, details, module, ip_address, timestamp)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, NOW())`,
      [
        log.id,
        log.action,
        log.user,
        log.role || 'Admin',
        JSON.stringify(log.details),
        log.module || 'System',
        log.ipAddress || '127.0.0.1'
      ]
    );
    return true;
  } catch (err: any) {
    console.error('[PostgreSQL VPS Error] Failed to record audit log:', err.message);
    return false;
  }
}

export async function testVpsDatabaseConnection(): Promise<{ connected: boolean; message: string; timestamp: string }> {
  if (!pool) {
    return {
      connected: false,
      message: 'Local memory mode (No DATABASE_URL or PGHOST provided). Ready to connect to Novahost VPS PostgreSQL when credentials are set.',
      timestamp: new Date().toISOString()
    };
  }

  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as server_time, version() as pg_version');
    client.release();
    return {
      connected: true,
      message: `Successfully connected to Novahost VPS PostgreSQL. Server time: ${result.rows[0].server_time}`,
      timestamp: new Date().toISOString()
    };
  } catch (err: any) {
    return {
      connected: false,
      message: `VPS PostgreSQL connection attempt failed: ${err.message}`,
      timestamp: new Date().toISOString()
    };
  }
}

export async function queryVpsDatabase(text: string, params?: any[]) {
  if (!pool) {
    throw new Error('PostgreSQL database pool not initialized. Set DATABASE_URL or PGHOST env variables.');
  }
  return pool.query(text, params);
}

/**
 * Dual-Write Bridge: Synchronizes collection updates to 3NF Normalized Relational Tables
 */
export async function syncStoreToRelational(key: string, data: any): Promise<boolean> {
  if (!pool || !data) return false;
  try {
    switch (key) {
      case 'students': {
        const list = Array.isArray(data) ? data : [data];
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          for (const st of list) {
            if (!st || !st.id) continue;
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
                emergency_contact_phone, previous_school, updated_at
              ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18,
                $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, NOW()
              )
              ON CONFLICT (id) DO UPDATE SET
                admission_no = COALESCE(EXCLUDED.admission_no, students.admission_no),
                full_name = EXCLUDED.full_name,
                gender = COALESCE(EXCLUDED.gender, students.gender),
                date_of_birth = COALESCE(EXCLUDED.date_of_birth, students.date_of_birth),
                phone = COALESCE(EXCLUDED.phone, students.phone),
                email = COALESCE(EXCLUDED.email, students.email),
                national_id = COALESCE(EXCLUDED.national_id, students.national_id),
                class_id = COALESCE(EXCLUDED.class_id, students.class_id),
                stream_id = COALESCE(EXCLUDED.stream_id, students.stream_id),
                course_name = COALESCE(EXCLUDED.course_name, students.course_name),
                school_department = COALESCE(EXCLUDED.school_department, students.school_department),
                guardian_id = COALESCE(EXCLUDED.guardian_id, students.guardian_id),
                guardian_name = COALESCE(EXCLUDED.guardian_name, students.guardian_name),
                guardian_phone = COALESCE(EXCLUDED.guardian_phone, students.guardian_phone),
                guardian_email = COALESCE(EXCLUDED.guardian_email, students.guardian_email),
                upi = COALESCE(EXCLUDED.upi, students.upi),
                knec_no = COALESCE(EXCLUDED.knec_no, students.knec_no),
                status = COALESCE(EXCLUDED.status, students.status),
                admission_date = COALESCE(EXCLUDED.admission_date, students.admission_date),
                photo_url = COALESCE(EXCLUDED.photo_url, students.photo_url),
                balance = COALESCE(EXCLUDED.balance, students.balance),
                prepaid = COALESCE(EXCLUDED.prepaid, students.prepaid),
                is_exam_debarred = COALESCE(EXCLUDED.is_exam_debarred, students.is_exam_debarred),
                medical_conditions = COALESCE(EXCLUDED.medical_conditions, students.medical_conditions),
                emergency_contact_name = COALESCE(EXCLUDED.emergency_contact_name, students.emergency_contact_name),
                emergency_contact_phone = COALESCE(EXCLUDED.emergency_contact_phone, students.emergency_contact_phone),
                previous_school = COALESCE(EXCLUDED.previous_school, students.previous_school),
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
          await client.query('COMMIT');
          return true;
        } catch (err: any) {
          await client.query('ROLLBACK');
          console.error('[syncStoreToRelational students error]:', err.message);
          return false;
        } finally {
          client.release();
        }
      }

      case 'user_accounts': {
        const list = Array.isArray(data) ? data : [data];
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          for (const u of list) {
            if (!u || !u.id) continue;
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
                password_hash = COALESCE(EXCLUDED.password_hash, user_accounts.password_hash),
                raw_password_hint = COALESCE(EXCLUDED.raw_password_hint, user_accounts.raw_password_hint),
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
          await client.query('COMMIT');
          return true;
        } catch (err: any) {
          await client.query('ROLLBACK');
          console.error('[syncStoreToRelational user_accounts error]:', err.message);
          return false;
        } finally {
          client.release();
        }
      }

      case 'staff': {
        const list = Array.isArray(data) ? data : [data];
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          for (const s of list) {
            if (!s || !s.id) continue;
            await client.query(`
              INSERT INTO staff (id, employee_no, full_name, email, phone, gender, type, department_id, role, is_read_only, finance_access)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
              ON CONFLICT (id) DO UPDATE SET
                employee_no = EXCLUDED.employee_no,
                full_name = EXCLUDED.full_name,
                email = EXCLUDED.email,
                phone = EXCLUDED.phone,
                gender = EXCLUDED.gender,
                type = EXCLUDED.type,
                department_id = EXCLUDED.department_id,
                role = EXCLUDED.role,
                is_read_only = EXCLUDED.is_read_only,
                finance_access = EXCLUDED.finance_access
            `, [
              s.id,
              s.employeeNo || s.employee_no || s.id,
              s.fullName || s.full_name,
              s.email || null,
              s.phone || null,
              s.gender || 'Male',
              s.type || 'Teaching',
              s.departmentId || s.department_id || null,
              s.role || 'Staff',
              Boolean(s.isReadOnly),
              s.financeAccess || s.finance_access || null
            ]);
          }
          await client.query('COMMIT');
          return true;
        } catch (err: any) {
          await client.query('ROLLBACK');
          console.error('[syncStoreToRelational staff error]:', err.message);
          return false;
        } finally {
          client.release();
        }
      }

      case 'fee_bills': {
        const list = Array.isArray(data) ? data : [data];
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          for (const b of list) {
            if (!b || !b.id) continue;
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
          await client.query('COMMIT');
          return true;
        } catch (err: any) {
          await client.query('ROLLBACK');
          console.error('[syncStoreToRelational fee_bills error]:', err.message);
          return false;
        } finally {
          client.release();
        }
      }

      case 'fee_receipts': {
        const list = Array.isArray(data) ? data : [data];
        if (list.length === 0) return true;
        const client = await pool.connect();
        try {
          let targetList = list;
          if (list.length > 500) {
            const existingRes = await client.query('SELECT id FROM fee_receipts');
            const existingIds = new Set(existingRes.rows.map((r: any) => r.id));
            targetList = list.filter((r: any) => !existingIds.has(r.id) || r.isReversed);
          }

          if (targetList.length === 0) {
            return true;
          }

          await client.query('BEGIN');
          for (const r of targetList) {
            if (!r || !r.id) continue;
            await client.query(`
              INSERT INTO fee_receipts (
                id, student_id, bill_id, amount_paid, payment_method, reference_no,
                receipt_number, date, received_by, payer_name, account_paid_to,
                payment_reason, votehead_account, notes, is_reversed, reverse_reason, created_at
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW())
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
                notes = EXCLUDED.notes,
                is_reversed = EXCLUDED.is_reversed,
                reverse_reason = EXCLUDED.reverse_reason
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
              r.notes || null,
              Boolean(r.isReversed),
              r.reverseReason || r.reverse_reason || null
            ]);
          }
          await client.query('COMMIT');
          return true;
        } catch (err: any) {
          await client.query('ROLLBACK');
          console.error('[syncStoreToRelational fee_receipts error]:', err.message);
          return false;
        } finally {
          client.release();
        }
      }

      default:
        return false;
    }
  } catch (outerErr: any) {
    console.error(`[syncStoreToRelational general error for ${key}]:`, outerErr.message);
    return false;
  }
}

export default pool;
