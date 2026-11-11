const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'system', 'database', 'server_data_stores.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

const students = db.students || [];
console.log(`Loaded ${students.length} students from database.`);

// Keep existing staff/admin accounts
const existingAccounts = db.user_accounts || [];
const staffAndAdminAccounts = existingAccounts.filter(u => u.role !== 'Student');
console.log(`Preserving ${staffAndAdminAccounts.length} staff, faculty and administrator user accounts.`);

// Create high-fidelity Student User Accounts for all 626 verified students
const studentAccounts = students.map((s, idx) => {
  const seq = idx + 1;
  const seqStr = String(seq).padStart(4, '0');
  const userId = `USR-STU-${seqStr}`;

  return {
    id: userId,
    studentId: s.id,
    schoolId: 'school-1',
    schoolName: 'Eastport International College',
    fullName: s.fullName,
    email: s.email || `${s.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, '')}@eastportcollege.ac.ke`,
    phone: s.phone || '0700000000',
    admissionNo: s.admissionNo,
    role: 'Student',
    status: 'Active',
    password: '1234',
    passwordHash: '1234',
    password_hash: '1234',
    rawPasswordHint: '1234',
    raw_password_hint: '1234',
    course: s.courseName || s.course || '',
    courseCode: s.courseCode || '',
    classId: s.classId || '',
    department: s.department || '',
    gender: s.gender || 'Not Specified',
    admissionDate: s.admissionDate || '2026-01-01',
    mustChangePassword: false,
    isFirstLogin: true,
    isPhoneVerified: false,
    createdAt: s.admissionDate || '2026-01-01'
  };
});

console.log(`Generated ${studentAccounts.length} enriched student accounts with courses, classes & default credentials.`);

// Clean up stores
db.user_accounts = [...staffAndAdminAccounts, ...studentAccounts];

// Ensure no heavy consistency_audit_report bloat
delete db.consistency_audit_report;

// Write back to server_data_stores.json
fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');

const stat = fs.statSync(dbPath);
console.log(`✓ server_data_stores.json updated successfully.`);
console.log(`  - Students: ${db.students.length}`);
console.log(`  - Total User Accounts: ${db.user_accounts.length} (${studentAccounts.length} students + ${staffAndAdminAccounts.length} staff)`);
console.log(`  - Fee Bills: ${db.fee_bills.length}`);
console.log(`  - Fee Receipts: ${db.fee_receipts.length}`);
console.log(`  - Database File Size: ${(stat.size / 1024).toFixed(2)} KB`);
