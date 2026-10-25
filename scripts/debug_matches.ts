import fs from 'fs';

const dbPath = './database/backups/database-latest.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const dbStudents: any[] = db.tables.students;

console.log('Search for JOY CHEROTICH:');
const joyMatches = dbStudents.filter(s => s.fullName.includes('CHEROTICH') || s.fullName.includes('JOY') || s.admissionNo.includes('009'));
console.log(joyMatches.map(s => ({ id: s.id, adm: s.admissionNo, name: s.fullName, class: s.classId })));

console.log('\nSearch for MESHACK:');
const meshackMatches = dbStudents.filter(s => s.fullName.includes('MESHACK') || s.admissionNo.includes('093'));
console.log(meshackMatches.map(s => ({ id: s.id, adm: s.admissionNo, name: s.fullName, class: s.classId })));

console.log('\nSearch for FANCY CHEPKEMOI:');
const fancyMatches = dbStudents.filter(s => s.fullName.includes('FANCY') || s.admissionNo.includes('024'));
console.log(fancyMatches.map(s => ({ id: s.id, adm: s.admissionNo, name: s.fullName, class: s.classId })));
