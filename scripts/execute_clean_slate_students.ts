/**
 * Eastport International College - Safe Clean-Slate Student Data Purge
 * Executed with explicit administrator confirmation under accidental-data-loss-prevention protocol.
 * Purges: students, student fee bills, student fee receipts, and student user accounts.
 * Preserves 100%: courses, departments, fee structures, rooms, timetables, staff, and top administrators.
 */

import fs from "fs";
import path from "path";

const dbPath = path.resolve(process.cwd(), "src", "db.ts");
const backupPath = path.resolve(process.cwd(), "src", "db.ts.pre_clean_slate.bak");

console.log("[Clean Slate Engine] Reading src/db.ts...");
let content = fs.readFileSync(dbPath, "utf8");

// 1. Take safety backup of src/db.ts
fs.writeFileSync(backupPath, content, "utf8");
console.log(`[Clean Slate Engine] Preserved safety copy at: ${backupPath}`);

// 2. Replace INITIAL_STUDENTS
const studentsStartMarker = "export const INITIAL_STUDENTS: Student[] = [";
const applicantsMarker = "export const INITIAL_APPLICANTS: Applicant[] = [";

const studentsIdx = content.indexOf(studentsStartMarker);
const applicantsIdx = content.indexOf(applicantsMarker);

if (studentsIdx === -1 || applicantsIdx === -1) {
  throw new Error("Could not find INITIAL_STUDENTS or INITIAL_APPLICANTS marker!");
}

console.log(`[Clean Slate Engine] Purging INITIAL_STUDENTS (slice ${studentsIdx} to ${applicantsIdx})...`);
content = content.substring(0, studentsIdx) +
  "export const INITIAL_STUDENTS: Student[] = [];\n\n\n" +
  content.substring(applicantsIdx);

// 3. Replace INITIAL_FEE_BILLS
const feeBillsStartMarker = "export const INITIAL_FEE_BILLS: StudentFeeBill[] = [";
const feeReceiptsStartMarker = "export const INITIAL_FEE_RECEIPTS: FeeReceipt[] = [";

const feeBillsIdx = content.indexOf(feeBillsStartMarker);
const feeReceiptsIdx = content.indexOf(feeReceiptsStartMarker);

if (feeBillsIdx === -1 || feeReceiptsIdx === -1) {
  throw new Error("Could not find INITIAL_FEE_BILLS or INITIAL_FEE_RECEIPTS marker!");
}

console.log(`[Clean Slate Engine] Purging INITIAL_FEE_BILLS (slice ${feeBillsIdx} to ${feeReceiptsIdx})...`);
content = content.substring(0, feeBillsIdx) +
  "export const INITIAL_FEE_BILLS: StudentFeeBill[] = [];\n\n\n" +
  content.substring(feeReceiptsIdx);

// 4. Replace INITIAL_FEE_RECEIPTS
const feeReceiptsStart2 = "export const INITIAL_FEE_RECEIPTS: FeeReceipt[] = [";
const expensesStartMarker = "export const INITIAL_EXPENSES: SchoolExpense[] = [";

const feeReceiptsIdx2 = content.indexOf(feeReceiptsStart2);
const expensesIdx = content.indexOf(expensesStartMarker);

if (feeReceiptsIdx2 === -1 || expensesIdx === -1) {
  throw new Error("Could not find INITIAL_FEE_RECEIPTS or INITIAL_EXPENSES marker!");
}

console.log(`[Clean Slate Engine] Purging INITIAL_FEE_RECEIPTS (slice ${feeReceiptsIdx2} to ${expensesIdx})...`);
content = content.substring(0, feeReceiptsIdx2) +
  "export const INITIAL_FEE_RECEIPTS: FeeReceipt[] = [];\n\n\n" +
  content.substring(expensesIdx);

// 5. Filter INITIAL_USER_ACCOUNTS to retain only Staff & Admins
const userAccountsMarker = "export const INITIAL_USER_ACCOUNTS: UserAccount[] = [";
const dbClassMarker = "export class EastportCollegeDatabase {";

const userAccountsIdx = content.indexOf(userAccountsMarker);
const dbClassIdx = content.indexOf(dbClassMarker);

if (userAccountsIdx === -1 || dbClassIdx === -1) {
  throw new Error("Could not find INITIAL_USER_ACCOUNTS or EastportCollegeDatabase marker!");
}

// Find USR-STU-001 marker
const firstStudentAccMarker = '{\n    "id": "USR-STU-001",';
const firstStudentAccIdx = content.indexOf(firstStudentAccMarker, userAccountsIdx);

if (firstStudentAccIdx === -1 || firstStudentAccIdx > dbClassIdx) {
  throw new Error("Could not find USR-STU-001 inside INITIAL_USER_ACCOUNTS!");
}

// Locate the comma/newline preceding USR-STU-001
let staffSlice = content.substring(userAccountsIdx, firstStudentAccIdx).trimEnd();
if (staffSlice.endsWith(",")) {
  staffSlice = staffSlice.slice(0, -1);
}

console.log(`[Clean Slate Engine] Retaining staff/admin accounts and removing student user accounts...`);
content = content.substring(0, userAccountsIdx) +
  staffSlice +
  "\n];\n\n\n" +
  content.substring(dbClassIdx);

// 6. Inject the Client-Side Browser LocalStorage Clean-Slate Purge Key in EastportCollegeDatabase.initialize
const mockPurgeHook = 'const MOCK_DATA_PURGE_KEY = "eastport_purged_unrealistic_mock_data_v3";';
const cleanSlateRoutine = `    // 1b. Clean-Slate Student Purge for High-Speed Manual Registrar Onboarding
    const CLEAN_SLATE_STUDENTS_PURGE_KEY = "eastport_clean_slate_manual_intake_2026_v1";
    if (!localStorage.getItem(CLEAN_SLATE_STUDENTS_PURGE_KEY)) {
      try {
        const activeSchoolId = this.getActiveSchoolId();
        const purgeKeys = [
          "students",
          "fee_bills",
          "fee_receipts",
          "exam_marks",
          "alumni_records",
          "student_attendance"
        ];
        purgeKeys.forEach((k) => {
          localStorage.removeItem(\`\${this.STORAGE_PREFIX}\${activeSchoolId}_\${k}\`);
          localStorage.removeItem(\`\${this.STORAGE_PREFIX}\${k}\`);
          localStorage.removeItem(\`eitc_\${activeSchoolId}_\${k}\`);
          localStorage.removeItem(\`eitc_\${k}\`);
          localStorage.removeItem(\`dongle_scholar_\${k}\`);
          this.memoryStore.delete(\`\${activeSchoolId}_\${k}\`);
          this.memoryStore.delete(k);
        });

        // Retain only staff and administration accounts in user_accounts cache
        const userStorageKey = \`\${this.STORAGE_PREFIX}\${activeSchoolId}_user_accounts\`;
        const rawUsers = localStorage.getItem(userStorageKey) || localStorage.getItem(\`\${this.STORAGE_PREFIX}user_accounts\`);
        if (rawUsers) {
          try {
            const parsedUsers = JSON.parse(rawUsers);
            if (Array.isArray(parsedUsers)) {
              const staffOnly = parsedUsers.filter((u: any) => u.role !== "Student" && u.role !== "student" && !u.admissionNo);
              localStorage.setItem(userStorageKey, JSON.stringify(staffOnly));
              localStorage.setItem(\`\${this.STORAGE_PREFIX}user_accounts\`, JSON.stringify(staffOnly));
              this.memoryStore.set(\`\${activeSchoolId}_user_accounts\`, staffOnly);
              this.memoryStore.set("user_accounts", staffOnly);
            }
          } catch {
            // ignore JSON parse error
          }
        }
        localStorage.setItem(CLEAN_SLATE_STUDENTS_PURGE_KEY, "true");
        console.log("[Eastport Database] Clean-Slate Student Ledger Reset completed successfully.");
      } catch (e) {
        console.warn("[Clean Slate Notice]:", e);
      }
    }

    const MOCK_DATA_PURGE_KEY = "eastport_purged_unrealistic_mock_data_v3";`;

if (content.includes(mockPurgeHook)) {
  content = content.replace(mockPurgeHook, cleanSlateRoutine);
  console.log("[Clean Slate Engine] Injected browser client-side storage auto-purge routine.");
} else {
  console.warn("[Clean Slate Engine] Could not locate MOCK_DATA_PURGE_KEY hook!");
}

// 7. Write updated content to src/db.ts
fs.writeFileSync(dbPath, content, "utf8");
console.log("[Clean Slate Engine] Successfully updated src/db.ts!");
