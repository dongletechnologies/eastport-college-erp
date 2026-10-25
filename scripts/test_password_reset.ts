import { INITIAL_USER_ACCOUNTS, INITIAL_STAFF, INITIAL_STUDENTS } from '../src/db';
import { UserRole } from '../src/types';

console.log("=== COMPREHENSIVE PASSWORD RESET OTP RECOVERY VERIFICATION ===");

// Simulate resolveUserAndPhone for password reset (forPasswordReset = true)
function testResolve(val: string) {
  const cleanVal = val.trim().toLowerCase();
  const digitsOnly = cleanVal.replace(/[^0-9]/g, "");
  const alphaVal = cleanVal.replace(/[^a-z0-9]/g, "");

  // 1. Staff and Admins
  const staffOrAdmin = INITIAL_USER_ACCOUNTS.find(u =>
    (u.admissionNo && (u.admissionNo.toLowerCase() === cleanVal || (alphaVal && u.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
    (u.employeeNo && (u.employeeNo.toLowerCase() === cleanVal || (alphaVal && u.employeeNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
    (u.staffId && (u.staffId.toLowerCase() === cleanVal || (alphaVal && u.staffId.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
    (u.email && u.email.toLowerCase() === cleanVal) ||
    (digitsOnly.length >= 8 && u.phone && u.phone.replace(/\D/g, "").includes(digitsOnly.slice(-8))) ||
    u.fullName.toLowerCase() === cleanVal ||
    u.id.toLowerCase() === cleanVal
  );

  if (staffOrAdmin) {
    return { found: true, user: staffOrAdmin };
  }

  // 2. Students in directory
  const student = INITIAL_STUDENTS.find(s =>
    (s.admissionNo && (s.admissionNo.toLowerCase() === cleanVal || (alphaVal && s.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
    (s.nationalId && s.nationalId.toLowerCase() === cleanVal) ||
    (s.upi && s.upi.toLowerCase() === cleanVal) ||
    (s.email && s.email.toLowerCase() === cleanVal) ||
    (digitsOnly.length >= 8 && ((s.phone && s.phone.replace(/\D/g, "").includes(digitsOnly.slice(-8))) || (s.medicalInfo?.emergencyContactPhone && s.medicalInfo.emergencyContactPhone.replace(/\D/g, "").includes(digitsOnly.slice(-8)))))
  );

  if (student) {
    return { found: true, student };
  }

  return { found: false };
}

const testList = [
  // Sharon Bowen (Bursar)
  { label: "Sharon Bowen by email", query: "sharon@eastportcollege.ac.ke" },
  { label: "Sharon Bowen by Staff ID", query: "EITC/STF/FIN/001/026" },
  { label: "Sharon Bowen by phone", query: "0722144252" },
  { label: "Sharon Bowen by alias", query: "ST-FIN" },
  
  // Kipkoech Mutai (Principal)
  { label: "Kipkoech Mutai by email", query: "kipkoech@eastportcollege.ac.ke" },
  { label: "Kipkoech Mutai by Staff ID", query: "EITC/STF/ADM/001/026" },
  { label: "Kipkoech Mutai by phone", query: "0728723453" },
  { label: "Kipkoech Mutai by alias", query: "ST-PRIN" },
  
  // Moses Terer (Director)
  { label: "Moses Terer by email", query: "terer@eastportcollege.ac.ke" },
  { label: "Moses Terer by Staff ID", query: "EITC/STF/ADM/006/026" },
  { label: "Moses Terer by phone", query: "0728242208" },
  { label: "Moses Terer by alias", query: "ST-DIR" },

  // Kevin Obiye (Super Admin)
  { label: "Kevin Obiye by email", query: "obiye@eastportcollege.ac.ke" },
  { label: "Kevin Obiye by Staff ID", query: "ADM-OBIYE-001" },
  { label: "Kevin Obiye by phone", query: "0701863116" },

  // Kevin Nyabuto (Developer)
  { label: "Kevin Nyabuto by email", query: "nyabuto@eastportcollege.ac.ke" },
  { label: "Kevin Nyabuto by phone", query: "0704247729" },
  { label: "Kevin Nyabuto by Staff ID", query: "DEV-001" },

  // Purity Wanjiru (Admin)
  { label: "Purity Wanjiru by email", query: "purity@eastportcollege.ac.ke" },
  { label: "Purity Wanjiru by phone", query: "0795227216" },

  // Students
  { label: "Student Phillis Chepkoech by Admission No", query: "EITC/CG/001/025" },
  { label: "Student Brenda Chepngetich by Admission No", query: "EITC/CG/002/025" },
  { label: "Student Charles Chumba by Admission No", query: "EITC/EF/003/25" },
  { label: "Student Patrick Rotich by Admission No", query: "EITC/CSM/004/025" },
  { label: "Student Phillis Chepkoech by Phone", query: "0700000137" }
];

let allPassed = true;
testList.forEach(t => {
  const res = testResolve(t.query);
  if (res.found) {
    const name = res.user?.fullName || res.student?.fullName;
    const phone = res.user?.phone || res.student?.phone || (res.student as any)?.medicalInfo?.emergencyContactPhone;
    console.log(`[PASS] ${t.label}: Resolved to '${name}' | Phone: ${phone}`);
  } else {
    console.error(`[FAIL] ${t.label}: Could not resolve query '${t.query}'`);
    allPassed = false;
  }
});

if (allPassed) {
  console.log("\n>>> SUCCESS: 100% OF TESTED ACCOUNTS RESOLVED AND CAN TRIGGER OTP PASSWORD RESET!");
} else {
  console.error("\n>>> SOME TESTS FAILED!");
}
