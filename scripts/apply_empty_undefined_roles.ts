import fs from 'fs';
import path from 'path';
import { INITIAL_STAFF, INITIAL_USER_ACCOUNTS } from '../src/db';

const dbPath = path.resolve(process.cwd(), 'src/db.ts');
let content = fs.readFileSync(dbPath, 'utf8');

// 1. Defined staff IDs and User Account IDs to preserve
const DEFINED_STAFF_IDS = new Set(['ST-DIR', 'ST-PRIN', 'ST-FIN']);
const DEFINED_USER_IDS = new Set([
  'USR-SUPERADMIN',
  'USR-ADMIN-OBIYE',
  'USR-ADMIN-PURITY',
  'USR-DIR-TERER',
  'USR-ADMIN-MUTAI',
  'USR-BURSAR-BOWEN'
]);

// 2. Filter Staff
const keptStaffList = INITIAL_STAFF.filter((s: any) => DEFINED_STAFF_IDS.has(s.id));
console.log(`Original staff count: ${INITIAL_STAFF.length}, Kept defined staff count: ${keptStaffList.length}`);
keptStaffList.forEach((s: any) => console.log(` - ${s.id}: ${s.fullName} (${s.role})`));

// Replace INITIAL_STAFF in db.ts
const staffStart = content.indexOf('export const INITIAL_STAFF: Staff[] = [');
const staffEnd = content.indexOf('export const INITIAL_PARENTS: Parent[] = [];', staffStart);

if (staffStart === -1 || staffEnd === -1) {
  throw new Error('Could not locate INITIAL_STAFF block in src/db.ts');
}

const newStaffBlock = `export const INITIAL_STAFF: Staff[] = ${JSON.stringify(keptStaffList, null, 2)};\n\n\n\n`;
content = content.substring(0, staffStart) + newStaffBlock + content.substring(staffEnd);

// 3. Filter User Accounts
const keptUserList = INITIAL_USER_ACCOUNTS.filter((u: any) => {
  if (u.role === 'Student') return true;
  return DEFINED_USER_IDS.has(u.id);
});

console.log(`Original users count: ${INITIAL_USER_ACCOUNTS.length}, Kept users count: ${keptUserList.length}`);
const keptNonStudents = keptUserList.filter((u: any) => u.role !== 'Student');
console.log(`Kept non-student accounts (${keptNonStudents.length}):`);
keptNonStudents.forEach((u: any) => console.log(` - ${u.id}: ${u.fullName} (${u.role}) <${u.email}> [${u.phone}]`));

// Replace INITIAL_USER_ACCOUNTS in db.ts
const userStart = content.indexOf('export const INITIAL_USER_ACCOUNTS: UserAccount[] = [');
const userEnd = content.indexOf('export class EastportCollegeDatabase {', userStart);

if (userStart === -1 || userEnd === -1) {
  throw new Error('Could not locate INITIAL_USER_ACCOUNTS block in src/db.ts');
}

// Find the closing array bracket before userEnd
const beforeClass = content.substring(userStart, userEnd);
const lastSemicolon = beforeClass.lastIndexOf('];');
if (lastSemicolon === -1) {
  throw new Error('Could not find closing bracket for INITIAL_USER_ACCOUNTS');
}

const newUserBlock = `export const INITIAL_USER_ACCOUNTS: UserAccount[] = ${JSON.stringify(keptUserList, null, 2)};\n\n\n`;
content = content.substring(0, userStart) + newUserBlock + content.substring(userStart + lastSemicolon + 2);

fs.writeFileSync(dbPath, content, 'utf8');
console.log('Successfully updated src/db.ts INITIAL_STAFF and INITIAL_USER_ACCOUNTS!');
