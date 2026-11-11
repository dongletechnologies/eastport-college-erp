const { Client } = require('pg');
const fs = require('fs');

async function main() {
  const jsonPath = '/var/www/eastport-erp/system/database/server_data_stores.json';
  if (!fs.existsSync(jsonPath)) {
    console.error('File not found:', jsonPath);
    process.exit(1);
  }

  const db = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  console.log(`Loaded JSON: students=${db.students?.length}, user_accounts=${db.user_accounts?.length}, fee_receipts=${db.fee_receipts?.length}, fee_bills=${db.fee_bills?.length}`);

  const client = new Client({
    host: '127.0.0.1',
    port: 5432,
    user: 'eastport_user',
    password: 'Eastport2026SecurePass!',
    database: 'eastport_erp'
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL eastport_erp.');

    // 1. Delete heavy consistency_audit_report
    await client.query("DELETE FROM app_data_stores WHERE key = 'consistency_audit_report'");
    console.log('✓ Cleaned consistency_audit_report');

    // 2. Set students
    await client.query(
      "INSERT INTO app_data_stores (key, value, updated_at) VALUES ('students', $1, NOW()) ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()",
      [JSON.stringify(db.students)]
    );
    console.log(`✓ Updated students: ${db.students.length} records`);

    // 3. Set user_accounts
    await client.query(
      "INSERT INTO app_data_stores (key, value, updated_at) VALUES ('user_accounts', $1, NOW()) ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()",
      [JSON.stringify(db.user_accounts)]
    );
    console.log(`✓ Updated user_accounts: ${db.user_accounts.length} records`);

    // 4. Set fee_receipts
    await client.query(
      "INSERT INTO app_data_stores (key, value, updated_at) VALUES ('fee_receipts', $1, NOW()) ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()",
      [JSON.stringify(db.fee_receipts)]
    );
    console.log(`✓ Updated fee_receipts: ${db.fee_receipts.length} records`);

    // 5. Set fee_bills
    await client.query(
      "INSERT INTO app_data_stores (key, value, updated_at) VALUES ('fee_bills', $1, NOW()) ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()",
      [JSON.stringify(db.fee_bills)]
    );
    console.log(`✓ Updated fee_bills: ${db.fee_bills.length} records`);

    const summary = await client.query(`
      SELECT key, jsonb_array_length(value) as count, pg_size_pretty(length(value::text)::bigint) as size
      FROM app_data_stores 
      WHERE key IN ('students', 'user_accounts', 'fee_receipts', 'fee_bills')
      ORDER BY key;
    `);
    console.log('\nFinal VPS Database State:');
    summary.rows.forEach(r => console.log(` - ${r.key}: ${r.count} items (${r.size})`));

    await client.end();
    console.log('\nAll stores synchronized successfully!');
  } catch (err) {
    console.error('Database update failed:', err);
    process.exit(1);
  }
}

main();
