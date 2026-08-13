/**
 * Novahost VPS PostgreSQL Database Adapter
 * Configured for real-time multi-user school ledger access
 */

import pg from 'pg';

const { Pool } = pg;

// Read connection configuration from environment or fallback
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

let pool: pg.Pool | null = null;

if (connectionString || process.env.PGHOST) {
  pool = new Pool(
    connectionString
      ? {
          connectionString,
          ssl: process.env.NODE_ENV === 'production' && !connectionString.includes('localhost') ? { rejectUnauthorized: false } : false
        }
      : {
          host: process.env.PGHOST || 'localhost',
          port: parseInt(process.env.PGPORT || '5432', 10),
          user: process.env.PGUSER || 'postgres',
          password: process.env.PGPASSWORD || '',
          database: process.env.PGDATABASE || 'dongle_scholar_db',
          max: 20, // Max concurrent database connections
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 5000,
        }
  );

  pool.on('error', (err) => {
    console.error('Unexpected error on idle PostgreSQL client on Novahost VPS:', err);
  });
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
