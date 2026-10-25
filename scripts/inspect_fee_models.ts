import fs from 'fs';

const dbPath = './database/backups/database-latest.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

console.log('Sample Fee Bill:');
console.log(db.tables.fee_bills[0]);

console.log('\nSample Fee Receipt:');
console.log(db.tables.fee_receipts[0]);

console.log('\nFee Receipt fields:');
console.log(Object.keys(db.tables.fee_receipts[0] || {}));
