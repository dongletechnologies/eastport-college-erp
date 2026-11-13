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

export default pool;
