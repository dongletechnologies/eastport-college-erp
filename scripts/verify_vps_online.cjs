const { Client } = require('pg');
const fs = require('fs');

async function main() {
  const targetJsonPath = '/var/www/eastport-erp/system/database/server_data_stores.json';
  let fileDb = null;
  if (fs.existsSync(targetJsonPath)) {
    try {
      fileDb = JSON.parse(fs.readFileSync(targetJsonPath, 'utf8'));
      console.log('JSON File Store Stats:');
      console.log(` - students: ${fileDb.students?.length}`);
      console.log(` - user_accounts: ${fileDb.user_accounts?.length}`);
      console.log(` - fee_receipts: ${fileDb.fee_receipts?.length}`);
      console.log(` - fee_bills: ${fileDb.fee_bills?.length}`);
    } catch (e) {
      console.error('Error reading JSON file:', e.message);
    }
  }

  const client = new Client({
    host: '127.0.0.1',
    port: 5432,
    user: 'eastport_user',
    password: 'Eastport2026SecurePass!',
    database: 'eastport_erp'
  });

  try {
    await client.connect();
    
    // Check if fee_receipts in postgres has 32080 old entries while fileDb has the clean 1214 entries:
    if (fileDb && fileDb.fee_receipts && fileDb.fee_receipts.length > 0 && fileDb.fee_receipts.length < 5000) {
      const pRes = await client.query("SELECT jsonb_array_length(value) as count FROM app_data_stores WHERE key = 'fee_receipts'");
      const currentPgReceipts = pRes.rows[0]?.count || 0;
      if (currentPgReceipts > 5000) {
        console.log(`PostgreSQL has ${currentPgReceipts} receipts, cleaning to match ${fileDb.fee_receipts.length} verified receipts...`);
        await client.query("UPDATE app_data_stores SET value = $1, updated_at = NOW() WHERE key = 'fee_receipts'", [JSON.stringify(fileDb.fee_receipts)]);
        console.log('✓ Successfully synced clean fee_receipts to PostgreSQL.');
      }
    }

    const res = await client.query(`
      SELECT key, jsonb_array_length(value) as count, pg_size_pretty(length(value::text)::bigint) as size
      FROM app_data_stores 
      WHERE key IN ('students', 'user_accounts', 'fee_receipts', 'fee_bills')
      ORDER BY key;
    `);
    console.log('\nVPS PostgreSQL Data Store Verification:');
    res.rows.forEach(r => console.log(` - ${r.key}: ${r.count} items (${r.size})`));
    await client.end();
  } catch (e) {
    console.error('Postgres error:', e);
    process.exit(1);
  }
}

main();
