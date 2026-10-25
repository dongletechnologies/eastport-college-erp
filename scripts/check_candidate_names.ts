import fs from 'fs';

const db = JSON.parse(fs.readFileSync('./database/backups/database-latest.json', 'utf8'));
const students: any[] = db.tables.students;

const namesToCheck = [
  'DAISY CHEPKOECH',
  'SHEILA CHEPKORIR',
  'SHEILLA CHEPTOO',
  'NELSON KEMBOI',
  'VENESSA KAVETSA',
  'LINNER CHEPCHIRCHIR',
  'DORCAS CHELANGAT',
  'MARYLINE CHEPKOECH',
  'ARON LABOSO',
  'MERCY CHEBET',
  'ENOCK KIPKOECH',
  'BRIAN KIPRUTO',
  'BRIAN NGENO'
];

namesToCheck.forEach(n => {
  const parts = n.split(' ');
  const matches = students.filter(s => {
    return parts.every(p => s.fullName.toUpperCase().includes(p)) ||
           (parts.length > 1 && s.fullName.toUpperCase().includes(parts[0]) && s.fullName.toUpperCase().includes(parts[1]));
  });
  if (matches.length > 0) {
    console.log(`Match for "${n}":`, matches.map(m => ({ id: m.id, adm: m.admissionNo, name: m.fullName })));
  } else {
    console.log(`No match for "${n}" in 307 students`);
  }
});
