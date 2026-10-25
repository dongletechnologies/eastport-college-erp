import fs from 'fs';
import { INITIAL_STAFF, INITIAL_USER_ACCOUNTS } from '../src/db';

const emailMap: Record<string, string> = {
  // Admins & Directors
  'Kevin Nyabuto': 'nyabuto@eastportcollege.ac.ke',
  'Kevin Obiye': 'obiye@eastportcollege.ac.ke',
  'Purity Wanjiru': 'purity@eastportcollege.ac.ke',
  'Moses Terer': 'terer@eastportcollege.ac.ke',
  'MOSES TERER': 'terer@eastportcollege.ac.ke',

  // Principals & Deans
  'KIPKOECH MUTAI': 'kipkoech@eastportcollege.ac.ke',
  'Dr. Emmanuel Kibet': 'emmanuel@eastportcollege.ac.ke',
  'DR. EMMANUEL KIBET': 'emmanuel@eastportcollege.ac.ke',
  'JACKLINE CHEROTICH': 'jackline@eastportcollege.ac.ke',
  'DR. AUSTIN KIPRONO': 'kiprono@eastportcollege.ac.ke',
  'DR. KIPRONO': 'austin@eastportcollege.ac.ke',

  // Marketing & Front Office
  'KOECH K. ERICK': 'erick@eastportcollege.ac.ke',
  'ABIGAEL CHERONO': 'abigael@eastportcollege.ac.ke',
  'ROZZIE CHEPKOECH': 'rozzie@eastportcollege.ac.ke',

  // Finance & Bursar
  'SHARON BOWEN': 'sharon@eastportcollege.ac.ke',
  'MERCY JEPKEMOI': 'mercy@eastportcollege.ac.ke',

  // Faculty / Lecturers
  'WICKLIFF KIGEN': 'wickliff@eastportcollege.ac.ke',
  'DAVID KIPROP': 'david@eastportcollege.ac.ke',
  'ALFRED BYEGON': 'alfred@eastportcollege.ac.ke',
  'VINCENT KIPKOECH BETT': 'vincent@eastportcollege.ac.ke',
  'FAITH CHEPKIRUI': 'faith@eastportcollege.ac.ke',
  'ENG. BERNARD KEMBOI': 'bernard@eastportcollege.ac.ke',
  'CHEF COLLINS KIPROTICH': 'collins@eastportcollege.ac.ke',
  'SHARON CHELANGAT': 'chelangat@eastportcollege.ac.ke',
  'HERR FELIX': 'felix@eastportcollege.ac.ke',
  'DUNCAN KIPCHUMBA': 'duncan@eastportcollege.ac.ke',

  // Operations & Student Services
  'Ezekiel Kiprotich': 'ezekiel@eastportcollege.ac.ke',
  'EZEKIEL KIPROTICH': 'ezekiel@eastportcollege.ac.ke',
  'Titus Kipruto': 'titus@eastportcollege.ac.ke',
  'TITUS KIPRUTO': 'titus@eastportcollege.ac.ke',
  'Isaac Kipchumba': 'isaac@eastportcollege.ac.ke',
  'ISAAC KIPCHUMBA': 'isaac@eastportcollege.ac.ke',
  'Joseph Cheruiyot': 'joseph@eastportcollege.ac.ke',
  'JOSEPH CHERUIYOT': 'joseph@eastportcollege.ac.ke',
  'Beatrice Chebet': 'beatrice@eastportcollege.ac.ke',
  'BEATRICE CHEBET': 'beatrice@eastportcollege.ac.ke',
  'Faith Chelangat': 'chelangat.warden@eastportcollege.ac.ke',
  'FAITH CHELANGAT': 'chelangat.warden@eastportcollege.ac.ke',
  'Sister Mercy Cherono': 'cherono@eastportcollege.ac.ke',
  'SISTER MERCY CHERONO': 'cherono@eastportcollege.ac.ke',
  'Gabriel Korir': 'gabriel@eastportcollege.ac.ke',
  'GABRIEL KORIR': 'gabriel@eastportcollege.ac.ke',
  'Peter Kiplangat': 'peter@eastportcollege.ac.ke',
  'PETER KIPLANGAT': 'peter@eastportcollege.ac.ke'
};

const dbTsPath = './src/db.ts';
let content = fs.readFileSync(dbTsPath, 'utf8');

// 1. UPDATE INITIAL_STAFF
const updatedStaff = INITIAL_STAFF.map(s => {
  const newEmail = emailMap[s.fullName] || s.email;
  return {
    ...s,
    email: newEmail
  };
});

const staffStartMarker = 'export const INITIAL_STAFF: Staff[] = [';
const parentsStartMarker = 'export const INITIAL_PARENTS: Parent[] = [];';

const stStart = content.indexOf(staffStartMarker);
const pStart = content.indexOf(parentsStartMarker, stStart);
const stEnd = content.lastIndexOf('];', pStart);

if (stStart === -1 || pStart === -1 || stEnd === -1) {
  throw new Error('Could not find INITIAL_STAFF boundaries');
}

const newStaffCode = `export const INITIAL_STAFF: Staff[] = ${JSON.stringify(updatedStaff, null, 2)};`;

// 2. UPDATE INITIAL_USER_ACCOUNTS
const updatedAccounts = INITIAL_USER_ACCOUNTS.map(a => {
  const newEmail = emailMap[a.fullName] || a.email;
  return {
    ...a,
    email: newEmail
  };
});

const accStartMarker = 'export const INITIAL_USER_ACCOUNTS: UserAccount[] = [';
const dbClassMarker = 'export class EastportCollegeDatabase {';

const accStart = content.indexOf(accStartMarker);
const dbStart = content.indexOf(dbClassMarker, accStart);
const accEnd = content.lastIndexOf('];', dbStart);

if (accStart === -1 || dbStart === -1 || accEnd === -1) {
  throw new Error('Could not find INITIAL_USER_ACCOUNTS boundaries');
}

const newAccountsCode = `export const INITIAL_USER_ACCOUNTS: UserAccount[] = ${JSON.stringify(updatedAccounts, null, 2)};`;

// Apply replacements: bottom to top
content = content.substring(0, accStart) + newAccountsCode + content.substring(accEnd + 2);

const stStart2 = content.indexOf(staffStartMarker);
const pStart2 = content.indexOf(parentsStartMarker, stStart2);
const stEnd2 = content.lastIndexOf('];', pStart2);

content = content.substring(0, stStart2) + newStaffCode + content.substring(stEnd2 + 2);

fs.writeFileSync(dbTsPath, content, 'utf8');
console.log('Successfully updated staff and user accounts with short one-name emails in src/db.ts!');
