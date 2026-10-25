import fs from 'fs';

const dbPath = './database/backups/database-latest.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

console.log('Tables available:', Object.keys(db.tables));
console.log('Students count:', db.tables.students?.length);
console.log('Fee receipts count:', db.tables.fee_receipts?.length || db.tables.feeReceipts?.length);
console.log('Fee bills count:', db.tables.fee_bills?.length || db.tables.student_fee_bills?.length || db.tables.feeBills?.length);

const students = db.tables.students || [];
console.log('First 3 students:');
students.slice(0, 3).forEach((s: any) => {
  console.log({ id: s.id, admissionNo: s.admissionNo, fullName: s.fullName, classId: s.classId });
});
console.log('Total students:', students.length);
