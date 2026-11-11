const { Client } = require('pg');
const fs = require('fs');

async function syncToPostgres() {
  const cleanJsonPath = '/tmp/clean_server_stores.json';
  const targetJsonPath = '/var/www/eastport-erp/system/database/server_data_stores.json';

  if (!fs.existsSync(cleanJsonPath)) {
    console.error('File not found:', cleanJsonPath);
    process.exit(1);
  }

  // Copy clean JSON to server_data_stores.json
  fs.copyFileSync(cleanJsonPath, targetJsonPath);
  console.log(`✓ Copied clean database to ${targetJsonPath}`);

  const db = JSON.parse(fs.readFileSync(targetJsonPath, 'utf8'));

  const client = new Client({
    host: '127.0.0.1',
    port: 5432,
    user: 'eastport_user',
    password: 'Eastport2026SecurePass!',
    database: 'eastport_erp'
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL eastport_erp database.');

    // 1. Remove heavy consistency_audit_report
    await client.query("DELETE FROM app_data_stores WHERE key = 'consistency_audit_report'");
    console.log('✓ Removed consistency_audit_report from PostgreSQL.');

    // 2. Cleanly replace fee_receipts with the verified 1,214 receipts
    if (db.fee_receipts && Array.isArray(db.fee_receipts)) {
      await client.query(
        "INSERT INTO app_data_stores (key, value, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()",
        ['fee_receipts', JSON.stringify(db.fee_receipts)]
      );
      console.log(`✓ Updated fee_receipts in PostgreSQL: ${db.fee_receipts.length} verified records.`);
    }

    // 3. Cleanly replace user_accounts with enriched 645 accounts
    if (db.user_accounts && Array.isArray(db.user_accounts)) {
      await client.query(
        "INSERT INTO app_data_stores (key, value, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()",
        ['user_accounts', JSON.stringify(db.user_accounts)]
      );
      console.log(`✓ Updated user_accounts in PostgreSQL: ${db.user_accounts.length} accounts.`);
    }

    // 4. Cleanly update students
    if (db.students && Array.isArray(db.students)) {
      await client.query(
        "INSERT INTO app_data_stores (key, value, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()",
        ['students', JSON.stringify(db.students)]
      );
      console.log(`✓ Updated students in PostgreSQL: ${db.students.length} verified students.`);
    }

    // 5. Cleanly update fee_bills
    if (db.fee_bills && Array.isArray(db.fee_bills)) {
      await client.query(
        "INSERT INTO app_data_stores (key, value, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()",
        ['fee_bills', JSON.stringify(db.fee_bills)]
      );
      console.log(`✓ Updated fee_bills in PostgreSQL: ${db.fee_bills.length} bills.`);
    }

    const checkRes = await client.query("SELECT key, pg_size_pretty(length(value::text)::bigint) as size FROM app_data_stores ORDER BY length(value::text) DESC LIMIT 10;");
    console.log('\nPostgreSQL Stores Size after cleanup:');
    checkRes.rows.forEach(r => console.log(`  ${r.key}: ${r.size}`));

    await client.end();
  } catch (err) {
    console.error('PostgreSQL update error:', err);
    process.exit(1);
  }
}

syncToPostgres();
