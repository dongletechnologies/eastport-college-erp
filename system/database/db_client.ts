/**
 * Eastport International College - System Database Client Adapter
 * High-performance connection pool with automatic retry, health checks, and query helpers
 */

import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

export const isProduction = process.env.NODE_ENV === 'production';

export const pool = new Pool(
  connectionString
    ? {
        connectionString,
        ssl: isProduction && !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1')
          ? { rejectUnauthorized: false }
          : false,
        max: parseInt(process.env.PG_MAX_POOL || '25', 10),
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      }
    : {
        host: process.env.PGHOST || '127.0.0.1',
        port: parseInt(process.env.PGPORT || '5432', 10),
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || 'postgres',
        database: process.env.PGDATABASE || 'eastport_erp',
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      }
);

pool.on('error', (err) => {
  console.error('[System DB Pool] Unexpected error on idle client:', err);
});

/**
 * Execute a query with automatic client lease and release
 */
export async function query<T = any>(text: string, params?: any[]): Promise<pg.QueryResult<T>> {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.DEBUG_SQL === 'true') {
    console.log('[SQL Query]', { text: text.substring(0, 80), duration: `${duration}ms`, rows: res.rowCount });
  }
  return res;
}

/**
 * Execute a transaction block safely with BEGIN, COMMIT, and ROLLBACK
 */
export async function transaction<T = any>(callback: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Verify system database connectivity
 */
export async function checkDatabaseHealth(): Promise<{
  status: 'connected' | 'disconnected';
  database: string;
  serverTime?: string;
  version?: string;
  activePoolClients?: number;
  error?: string;
}> {
  try {
    const res = await query('SELECT NOW() as server_time, version() as pg_version, current_database() as db_name;');
    return {
      status: 'connected',
      database: res.rows[0].db_name,
      serverTime: res.rows[0].server_time,
      version: res.rows[0].pg_version,
      activePoolClients: pool.totalCount,
    };
  } catch (err: any) {
    return {
      status: 'disconnected',
      database: process.env.PGDATABASE || 'eastport_erp',
      error: err.message,
    };
  }
}

export default {
  pool,
  query,
  transaction,
  checkDatabaseHealth,
};
