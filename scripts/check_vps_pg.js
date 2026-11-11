const { Client } = require('pg');
async function checkPg() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/eastport_college'
  });
  try {
    await client.connect();
    const res = await client.query('SELECT store_key, length(store_data::text) as bytes FROM vps_document_stores ORDER BY bytes DESC;');
    console.log('Postgres Document Stores on VPS:');
    res.rows.forEach(r => console.log(`${r.store_key}: ${(r.bytes / 1024).toFixed(2)} KB`));
    await client.end();
  } catch (e) {
    console.log('Postgres check error:', e.message);
  }
}
checkPg();
