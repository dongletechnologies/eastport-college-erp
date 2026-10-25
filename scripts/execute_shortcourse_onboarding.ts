import fs from 'fs';
import {
  INITIAL_STUDENTS,
  INITIAL_FEE_BILLS,
  INITIAL_FEE_RECEIPTS,
  INITIAL_USER_ACCOUNTS
} from '../src/db';

const dbTsPath = './src/db.ts';
let content = fs.readFileSync(dbTsPath, 'utf8');

const newStudents: any[] = JSON.parse(fs.readFileSync('./scripts/onboarding_new_students.json', 'utf8'));
const newBills: any[] = JSON.parse(fs.readFileSync('./scripts/onboarding_new_bills.json', 'utf8'));
const newReceipts: any[] = JSON.parse(fs.readFileSync('./scripts/onboarding_new_receipts.json', 'utf8'));

console.log(`Imported ${INITIAL_STUDENTS.length} existing students.`);
console.log(`Imported ${INITIAL_FEE_BILLS.length} existing bills.`);
console.log(`Imported ${INITIAL_FEE_RECEIPTS.length} existing receipts.`);
console.log(`Imported ${INITIAL_USER_ACCOUNTS.length} existing accounts.`);

console.log(`Appending ${newStudents.length} new students, ${newBills.length} new bills, ${newReceipts.length} new receipts.`);

// 1. BOUNDARIES FOR INITIAL_STUDENTS
const sStartMarker = 'export const INITIAL_STUDENTS: Student[] = [';
const aStartMarker = 'export const INITIAL_APPLICANTS: Applicant[] = [';
const sStart = content.indexOf(sStartMarker);
const aStart = content.indexOf(aStartMarker, sStart);
const sEnd = content.lastIndexOf('];', aStart);

if (sStart === -1 || aStart === -1 || sEnd === -1) {
  throw new Error('Could not find INITIAL_STUDENTS boundaries');
}

const mergedStudents = [...INITIAL_STUDENTS, ...newStudents];
const newStudentsCode = `export const INITIAL_STUDENTS: Student[] = ${JSON.stringify(mergedStudents, null, 2)};`;

// 2. BOUNDARIES FOR INITIAL_FEE_BILLS
const bStartMarker = 'export const INITIAL_FEE_BILLS: StudentFeeBill[] = [';
const rStartMarker = 'export const INITIAL_FEE_RECEIPTS: FeeReceipt[] = [';
const bStart = content.indexOf(bStartMarker);
const rStart = content.indexOf(rStartMarker, bStart);
const bEnd = content.lastIndexOf('];', rStart);

if (bStart === -1 || rStart === -1 || bEnd === -1) {
  throw new Error('Could not find INITIAL_FEE_BILLS boundaries');
}

const mergedBills = [...INITIAL_FEE_BILLS, ...newBills];
const newBillsCode = `export const INITIAL_FEE_BILLS: StudentFeeBill[] = ${JSON.stringify(mergedBills, null, 2)};`;

// 3. BOUNDARIES FOR INITIAL_FEE_RECEIPTS
const expMarker = 'export const INITIAL_EXPENSES: SchoolExpense[] = [';
const expStart = content.indexOf(expMarker, rStart);
const rEnd = content.lastIndexOf('];', expStart);

if (expStart === -1 || rEnd === -1) {
  throw new Error('Could not find INITIAL_FEE_RECEIPTS boundaries');
}

const mergedReceipts = [...INITIAL_FEE_RECEIPTS, ...newReceipts];
const newReceiptsCode = `export const INITIAL_FEE_RECEIPTS: FeeReceipt[] = ${JSON.stringify(mergedReceipts, null, 2)};`;

// 4. BOUNDARIES FOR INITIAL_USER_ACCOUNTS
const accStartMarker = 'export const INITIAL_USER_ACCOUNTS: UserAccount[] = [';
const dbClassMarker = 'export class EastportCollegeDatabase {';
const accStart = content.indexOf(accStartMarker);
const dbStart = content.indexOf(dbClassMarker, accStart);
const accEnd = content.lastIndexOf('];', dbStart);

if (accStart === -1 || dbStart === -1 || accEnd === -1) {
  throw new Error('Could not find INITIAL_USER_ACCOUNTS boundaries');
}

const newUserAccounts = newStudents.map((s, idx) => ({
  id: `USR-STU-${308 + idx}`,
  schoolId: 'school-1',
  schoolName: 'Eastport International College',
  fullName: s.fullName,
  email: s.email,
  phone: s.phone,
  admissionNo: s.admissionNo,
  role: 'Student',
  password: '1234',
  passwordHash: '1234',
  rawPasswordHint: '1234',
  status: 'Active',
  createdAt: '2026-01-01'
}));

const mergedAccounts = [...INITIAL_USER_ACCOUNTS, ...newUserAccounts];
const newAccountsCode = `export const INITIAL_USER_ACCOUNTS: UserAccount[] = ${JSON.stringify(mergedAccounts, null, 2)};`;

// Apply replacements from bottom to top to preserve indices
content = content.substring(0, accStart) + newAccountsCode + content.substring(accEnd + 2);

// Recalculate earlier markers because content length changed
const rStart2 = content.indexOf(rStartMarker);
const expStart2 = content.indexOf(expMarker, rStart2);
const rEnd2 = content.lastIndexOf('];', expStart2);
content = content.substring(0, rStart2) + newReceiptsCode + content.substring(rEnd2 + 2);

const bStart2 = content.indexOf(bStartMarker);
const rStart3 = content.indexOf(rStartMarker, bStart2);
const bEnd2 = content.lastIndexOf('];', rStart3);
content = content.substring(0, bStart2) + newBillsCode + content.substring(bEnd2 + 2);

const sStart2 = content.indexOf(sStartMarker);
const aStart2 = content.indexOf(aStartMarker, sStart2);
const sEnd2 = content.lastIndexOf('];', aStart2);
content = content.substring(0, sStart2) + newStudentsCode + content.substring(sEnd2 + 2);

fs.writeFileSync(dbTsPath, content, 'utf8');
console.log(`\nSuccessfully updated src/db.ts:`);
console.log(`- Students: ${mergedStudents.length}`);
console.log(`- Bills: ${mergedBills.length}`);
console.log(`- Receipts: ${mergedReceipts.length}`);
console.log(`- User Accounts: ${mergedAccounts.length}`);
