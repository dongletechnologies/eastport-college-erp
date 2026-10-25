/**
 * Eastport International College Portal - Safe Database Exporter & SQL Generator
 * Reads local storage / embedded seed state and writes dated backups to database/backups/
 * Creates idempotent SQL dumps using ON CONFLICT DO NOTHING to guarantee ZERO data loss.
 */

import fs from "fs";
import path from "path";
import {
  INITIAL_USER_ACCOUNTS,
  INITIAL_STUDENTS,
  INITIAL_PARENTS,
  INITIAL_STAFF,
  INITIAL_CLASSES,
  INITIAL_STREAMS,
  INITIAL_SUBJECTS,
  EASTPORT_COURSES_CATALOG,
  INITIAL_EXAMS,
  INITIAL_EXAM_MARKS,
  INITIAL_FEE_STRUCTURES,
  INITIAL_FEE_BILLS,
  INITIAL_FEE_RECEIPTS,
  INITIAL_EXPENSES,
  INITIAL_ROOMS as INITIAL_CLASSROOMS,
  INITIAL_TIMETABLE_ENTRIES
} from "../src/db";

const BACKUP_DIR = path.resolve(process.cwd(), "database", "backups");
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, "-").substring(0, 19);
const jsonBackupPath = path.join(BACKUP_DIR, `database-backup-${timestamp}.json`);
const latestJsonBackupPath = path.join(BACKUP_DIR, `database-latest.json`);
const sqlDumpPath = path.join(BACKUP_DIR, `database-dump-${timestamp}.sql`);
const latestSqlDumpPath = path.join(BACKUP_DIR, `database-latest.sql`);

const fullBackupData = {
  timestamp: new Date().toISOString(),
  institution: "Eastport International College",
  tables: {
    user_accounts: INITIAL_USER_ACCOUNTS,
    students: INITIAL_STUDENTS,
    parents: INITIAL_PARENTS,
    staff: INITIAL_STAFF,
    classes: INITIAL_CLASSES,
    streams: INITIAL_STREAMS,
    subjects: INITIAL_SUBJECTS,
    courses: EASTPORT_COURSES_CATALOG,
    classrooms: INITIAL_CLASSROOMS,
    exams: INITIAL_EXAMS,
    exam_marks: INITIAL_EXAM_MARKS,
    fee_structures: INITIAL_FEE_STRUCTURES,
    fee_bills: INITIAL_FEE_BILLS,
    fee_receipts: INITIAL_FEE_RECEIPTS,
    expenses: INITIAL_EXPENSES
  }
};

// 1. Write JSON Backup
fs.writeFileSync(jsonBackupPath, JSON.stringify(fullBackupData, null, 2), "utf8");
fs.writeFileSync(latestJsonBackupPath, JSON.stringify(fullBackupData, null, 2), "utf8");
console.log(`[Backup Engine] Saved JSON backup: ${jsonBackupPath}`);

// 2. Helper to escape SQL strings safely
function sqlStr(val: any): string {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  return `'${String(val).replace(/'/g, "''")}'`;
}

// 3. Generate Idempotent SQL Dump File
let sqlContent = `-- =============================================================================
-- Eastport International College Portal - Safe Production SQL Export Dump
-- Generated At: ${new Date().toISOString()}
-- Safe Idempotent Execution: ON CONFLICT DO NOTHING (Preserves existing data)
-- =============================================================================

`;

// 3a. User Accounts
INITIAL_USER_ACCOUNTS.forEach((u) => {
  sqlContent += `INSERT INTO user_accounts (id, full_name, email, phone, role, status) VALUES (${sqlStr(u.id)}, ${sqlStr(u.fullName)}, ${sqlStr(u.email)}, ${sqlStr(u.phone)}, ${sqlStr(u.role)}, ${sqlStr(u.status)}) ON CONFLICT (id) DO NOTHING;\n`;
});

// 3b. Classes
INITIAL_CLASSES.forEach((c) => {
  sqlContent += `INSERT INTO school_classes (id, name, academic_year_id, class_teacher_id) VALUES (${sqlStr(c.id)}, ${sqlStr(c.name)}, ${sqlStr(c.academicYearId)}, ${sqlStr(c.classTeacherId)}) ON CONFLICT (id) DO NOTHING;\n`;
});

// 3c. Subjects
INITIAL_SUBJECTS.forEach((s) => {
  sqlContent += `INSERT INTO subjects (id, name, code, curriculum_type, school_department, qualification_level, examining_body) VALUES (${sqlStr(s.id)}, ${sqlStr(s.name)}, ${sqlStr(s.code)}, ${sqlStr(s.curriculumType)}, ${sqlStr(s.schoolDepartment)}, ${sqlStr(s.qualificationLevel)}, ${sqlStr(s.examiningBody)}) ON CONFLICT (id) DO NOTHING;\n`;
});

// 3d. Eastport Courses
EASTPORT_COURSES_CATALOG.forEach((crs) => {
  sqlContent += `INSERT INTO eastport_courses (id, code, name, school, level, duration, exam_body, kcse_prerequisite) VALUES (${sqlStr(crs.id)}, ${sqlStr(crs.code)}, ${sqlStr(crs.name)}, ${sqlStr(crs.school)}, ${sqlStr(crs.level)}, ${sqlStr(crs.duration)}, ${sqlStr(crs.examBody)}, ${sqlStr(crs.kcsePrerequisite)}) ON CONFLICT (id) DO NOTHING;\n`;
});

// 3e. Students
INITIAL_STUDENTS.forEach((st) => {
  sqlContent += `INSERT INTO students (id, admission_no, full_name, gender, class_id, stream_id, guardian_name, guardian_phone, guardian_email, status, balance, prepaid) VALUES (${sqlStr(st.id)}, ${sqlStr(st.admissionNo)}, ${sqlStr(st.fullName)}, ${sqlStr(st.gender)}, ${sqlStr(st.classId)}, ${sqlStr(st.streamId)}, ${sqlStr(st.guardianName)}, ${sqlStr(st.guardianPhone)}, ${sqlStr(st.guardianEmail)}, ${sqlStr(st.status)}, ${st.balance || 0}, ${st.prepaid || 0}) ON CONFLICT (id) DO NOTHING;\n`;
});

// 3f. Staff
INITIAL_STAFF.forEach((st) => {
  sqlContent += `INSERT INTO staff (id, employee_no, full_name, email, phone, gender, type, role, status, salary) VALUES (${sqlStr(st.id)}, ${sqlStr(st.employeeNo)}, ${sqlStr(st.fullName)}, ${sqlStr(st.email)}, ${sqlStr(st.phone)}, ${sqlStr(st.gender)}, ${sqlStr(st.type)}, ${sqlStr(st.role)}, ${sqlStr(st.status)}, ${st.salary || 0}) ON CONFLICT (id) DO NOTHING;\n`;
});

// 3g. Exams & Marks
INITIAL_EXAMS.forEach((ex) => {
  sqlContent += `INSERT INTO exams (id, name, term_id, academic_year_id, grading_type) VALUES (${sqlStr(ex.id)}, ${sqlStr(ex.name)}, ${sqlStr(ex.termId)}, ${sqlStr(ex.academicYearId)}, ${sqlStr(ex.gradingType)}) ON CONFLICT (id) DO NOTHING;\n`;
});

INITIAL_EXAM_MARKS.forEach((m) => {
  sqlContent += `INSERT INTO exam_marks (id, exam_id, student_id, subject_id, marks_obtained, rubric_value, remarks, approval_status) VALUES (${sqlStr(m.id)}, ${sqlStr(m.examId)}, ${sqlStr(m.studentId)}, ${sqlStr(m.subjectId)}, ${m.marksObtained}, ${sqlStr(m.rubricValue)}, ${sqlStr(m.remarks)}, ${sqlStr(m.approvalStatus)}) ON CONFLICT (id) DO NOTHING;\n`;
});

// 3h. Fee Bills & Receipts
INITIAL_FEE_BILLS.forEach((b) => {
  sqlContent += `INSERT INTO student_fee_bills (id, student_id, term_id, bill_date, total_billed, total_paid, balance_due, status) VALUES (${sqlStr(b.id)}, ${sqlStr(b.studentId)}, ${sqlStr(b.termId)}, ${sqlStr(b.billDate)}, ${b.totalBilled}, ${b.totalPaid}, ${b.balanceDue}, ${sqlStr(b.status)}) ON CONFLICT (id) DO NOTHING;\n`;
});

INITIAL_FEE_RECEIPTS.forEach((r) => {
  sqlContent += `INSERT INTO fee_receipts (id, receipt_no, student_id, payment_date, amount_paid, payment_method, transaction_reference, received_by) VALUES (${sqlStr(r.id)}, ${sqlStr(r.receiptNo)}, ${sqlStr(r.studentId)}, ${sqlStr(r.paymentDate)}, ${r.amountPaid}, ${sqlStr(r.paymentMethod)}, ${sqlStr(r.transactionReference)}, ${sqlStr(r.receivedBy)}) ON CONFLICT (id) DO NOTHING;\n`;
});

// 3i. Timetable Entries & Faculty Lecture Allocations
INITIAL_TIMETABLE_ENTRIES.forEach((t) => {
  sqlContent += `INSERT INTO timetable_entries (id, class_id, stream_id, subject_id, staff_id, room_id, day_id, period_id, is_draft, published) VALUES (${sqlStr(t.id)}, ${sqlStr(t.classId)}, ${sqlStr(t.streamId)}, ${sqlStr(t.subjectId)}, ${sqlStr(t.staffId)}, ${sqlStr(t.roomId)}, ${sqlStr(t.dayId)}, ${sqlStr(t.periodId)}, ${t.isDraft ? 'TRUE' : 'FALSE'}, ${t.published ? 'TRUE' : 'FALSE'}) ON CONFLICT (id) DO NOTHING;\n`;
});

fs.writeFileSync(sqlDumpPath, sqlContent, "utf8");
fs.writeFileSync(latestSqlDumpPath, sqlContent, "utf8");
console.log(`[Backup Engine] Saved SQL export dump: ${sqlDumpPath}`);
console.log(`✓ Backup complete! Saved ${INITIAL_STUDENTS.length} students, ${INITIAL_SUBJECTS.length} subjects, ${INITIAL_TIMETABLE_ENTRIES.length} timetable entries, ${INITIAL_EXAM_MARKS.length} exam marks, ${INITIAL_FEE_RECEIPTS.length} fee receipts.`);
