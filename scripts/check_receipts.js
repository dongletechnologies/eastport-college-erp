const fs = require('fs');
const db = JSON.parse(fs.readFileSync('/var/www/eastport-erp/system/database/server_data_stores.json', 'utf8'));
console.log('Receipts count:', db.fee_receipts.length);
const ids = new Set();
let dupes = 0;
for (const r of db.fee_receipts) {
  if (ids.has(r.id)) dupes++;
  else ids.add(r.id);
}
console.log('Unique receipt IDs:', ids.size, 'Duplicates:', dupes);
console.log('Sample receipt:', db.fee_receipts[0]);
