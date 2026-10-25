import fs from 'fs';

const dbPath = './database/backups/database-latest.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

const feeBills: any[] = db.tables.fee_bills;
const feeReceipts: any[] = db.tables.fee_receipts;

console.log(`Total fee bills: ${feeBills.length}`);
console.log(`Total fee receipts: ${feeReceipts.length}`);

// Map bills by studentId
const billsByStudent = new Map<string, any[]>();
feeBills.forEach(b => {
  if (!billsByStudent.has(b.studentId)) billsByStudent.set(b.studentId, []);
  billsByStudent.get(b.studentId)!.push(b);
});

console.log(`Distinct students with bills: ${billsByStudent.size}`);

// Check student receipts
const receiptsByStudent = new Map<string, any[]>();
feeReceipts.forEach(r => {
  if (!receiptsByStudent.has(r.studentId)) receiptsByStudent.set(r.studentId, []);
  receiptsByStudent.get(r.studentId)!.push(r);
});

console.log(`Distinct students with receipts: ${receiptsByStudent.size}`);
console.log('\nSample receipt:');
console.log(feeReceipts[0]);
