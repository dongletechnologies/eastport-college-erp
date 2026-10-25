import fs from 'fs';
import path from 'path';
import { INITIAL_USER_ACCOUNTS } from '../src/db';

const dbPath = path.resolve(process.cwd(), 'src/db.ts');
let dbContent = fs.readFileSync(dbPath, 'utf8');

const updatedAccounts = INITIAL_USER_ACCOUNTS.map((acc: any) => {
  const isDefault = acc.password === '1234' || acc.passwordHash === '1234';
  if (isDefault) {
    return {
      ...acc,
      mustChangePassword: true,
      isFirstLogin: true,
      isPhoneVerified: acc.role === 'Student' ? false : (acc.isPhoneVerified ?? false)
    };
  }
  return acc;
});

const uStart = dbContent.indexOf('export const INITIAL_USER_ACCOUNTS: UserAccount[] = [');
const uEnd = dbContent.indexOf('export class EastportCollegeDatabase {', uStart);

if (uStart === -1 || uEnd === -1) {
  throw new Error('Could not locate INITIAL_USER_ACCOUNTS block in src/db.ts');
}

const beforeClass = dbContent.substring(uStart, uEnd);
const lastSemicolon = beforeClass.lastIndexOf('];');
if (lastSemicolon === -1) {
  throw new Error('Could not find closing bracket for INITIAL_USER_ACCOUNTS');
}

const newBlock = `export const INITIAL_USER_ACCOUNTS: UserAccount[] = ${JSON.stringify(updatedAccounts, null, 2)};\n\n\n`;
dbContent = dbContent.substring(0, uStart) + newBlock + dbContent.substring(uStart + lastSemicolon + 2);

fs.writeFileSync(dbPath, dbContent, 'utf8');
console.log(`Updated ${updatedAccounts.length} accounts in INITIAL_USER_ACCOUNTS with mustChangePassword: true and isFirstLogin: true!`);
