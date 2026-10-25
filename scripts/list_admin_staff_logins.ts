import fs from 'fs';

const db = JSON.parse(fs.readFileSync('./database/backups/database-latest.json', 'utf8'));
const accounts: any[] = db.tables.user_accounts || [];

console.log(`Total user accounts: ${accounts.length}`);

const staffAndAdminAccounts = accounts.filter(a => {
  const role = (a.role || '').toLowerCase();
  return !role.includes('student') && !role.includes('parent');
});

console.log(`Staff and Admin accounts count: ${staffAndAdminAccounts.length}\n`);

staffAndAdminAccounts.forEach((a, idx) => {
  console.log(`${idx + 1}. [${a.role}] ${a.fullName} | Phone: ${a.phone} | Email: ${a.email} | EmpNo: ${a.employeeNo || a.id} | Password: ${a.password || '1234'}`);
});
