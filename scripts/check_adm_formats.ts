import fs from 'fs';

const db = JSON.parse(fs.readFileSync('./database/backups/database-latest.json', 'utf8'));
const students: any[] = db.tables.students;

console.log('Sample admission numbers (first 10):');
console.log(students.slice(0, 10).map(s => s.admissionNo));

console.log('\nSample admission numbers (last 10):');
console.log(students.slice(297).map(s => s.admissionNo));
