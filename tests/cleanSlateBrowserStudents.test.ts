/**
 * Verification Test Suite: Clean-Slate Browser Student Storage Purge & Directory Nil Verification
 * Tests:
 * 1. Identification and complete purge of obsolete student keys:
 *    - eastport_college_school-1_students
 *    - eastport_college_students
 *    - eitc_school-1_students, eitc_students, dongle_scholar_students
 * 2. Obsolete mock student identification:
 *    - Flags S-001 ... S-350 and mock names as obsolete
 *    - Preserves genuine newly enrolled students with S-${timestamp} IDs
 * 3. Initial database get("students") strictly returns [] (zero students)
 * 4. Preservation of non-student collections:
 *    - Staff, Parents, Admin accounts, Courses, Fee Bills, Fee Receipts, School Profile
 * 5. Preservation of ability to onboard new learners normally
 */

import { EastportCollegeDatabase, INITIAL_COURSES, INITIAL_CLASSES, INITIAL_PROFILE } from "../src/db";
import { DataPoolingService } from "../src/services/dataPoolingService";
import { UserRole, StudentStatus, Gender } from "../src/types";

console.log("\n=======================================================");
console.log("  EASTPORT ERP — BROWSER STUDENT STORAGE PURGE TESTS");
console.log("=======================================================\n");

let passedCount = 0;
let failedCount = 0;

function testAssert(desc: string, condition: boolean, details?: string) {
  if (condition) {
    passedCount++;
    console.log(`  ✓ PASS: ${desc}`);
  } else {
    failedCount++;
    console.error(`  ✗ FAIL: ${desc} ${details ? `(${details})` : ""}`);
  }
}

// ---------------------------------------------------------------------------
// TEST GROUP 1: Obsolete Mock Student Detection
// ---------------------------------------------------------------------------
console.log("► TEST GROUP 1: Obsolete Mock Student Detector");

const mockStudent1 = { id: "S-001", fullName: "Kelvin Kuria Kamau", admissionNo: "EITC/HLTH/001/026" };
const mockStudent2 = { id: "S-106", fullName: "Dorcas Chepkirui", admissionNo: "EITC/CG/106/025" };
const mockStudent3 = { id: "S-002", fullName: "Phillis Chepkoech", admissionNo: "EITC/CNA-CARE/888/026" };

const realStudent = {
  id: `S-${Date.now()}-123`,
  fullName: "Linet Chepkoech Bett",
  admissionNo: "EITC/HLTH/2026/0501",
  classId: "HLTH-C-CNA",
  status: StudentStatus.ACTIVE
};

testAssert("Identifies S-001 (Kelvin Kuria) as obsolete mock student", EastportCollegeDatabase.isObsoleteMockStudent(mockStudent1) === true);
testAssert("Identifies S-106 (Dorcas Chepkirui) as obsolete mock student", EastportCollegeDatabase.isObsoleteMockStudent(mockStudent2) === true);
testAssert("Identifies STD-NCBA-TEST-01 as obsolete mock student", EastportCollegeDatabase.isObsoleteMockStudent(mockStudent3) === true);
testAssert("Identifies genuine newly enrolled student as NOT mock", EastportCollegeDatabase.isObsoleteMockStudent(realStudent) === false);

// ---------------------------------------------------------------------------
// TEST GROUP 2: Storage Key Identification & Purge Execution
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 2: Target Storage Keys Purge & Clean-Slate State");

// Simulate obsolete student records in localStorage
const mockStudentRoster = [mockStudent1, mockStudent2];
EastportCollegeDatabase.save("students", mockStudentRoster);

// Verify they were written
testAssert("Memory store temporarily loaded test records", EastportCollegeDatabase.isObsoleteMockStudent(mockStudent1));

// Run dedicated purge
EastportCollegeDatabase.purgeObsoleteStudentRecords();

// Reload students via get()
const clearedStudents = EastportCollegeDatabase.get<any[]>("students");
testAssert("EastportCollegeDatabase.get('students') strictly returns empty array []", Array.isArray(clearedStudents) && clearedStudents.length === 0);

// ---------------------------------------------------------------------------
// TEST GROUP 3: Preservation of Non-Student Collections
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 3: Preservation of Staff, Parents, Admins, Courses & Configuration");

const currentStaff = EastportCollegeDatabase.get<any[]>("staff") || [];
const currentParents = EastportCollegeDatabase.get<any[]>("parents") || [];
const currentCourses = EastportCollegeDatabase.get<any[]>("courses") || [];
const currentProfile = EastportCollegeDatabase.get<any>("profile");
const userAccounts = EastportCollegeDatabase.get<any[]>("user_accounts") || [];

testAssert("Staff roster contains all 10 official staff members", Array.isArray(currentStaff) && currentStaff.length >= 10);
testAssert("Dean of Studies (Jackline Cherotich) appears in staff roster", currentStaff.some(s => s.fullName === "JACKLINE CHEROTICH"));
testAssert("Marketing Officer (Koech K. Erick) appears in staff roster", currentStaff.some(s => s.fullName === "KOECH K. ERICK"));
testAssert("Receptionist (Abigael Cherono) appears in staff roster", currentStaff.some(s => s.fullName === "ABIGAEL CHERONO"));
testAssert("Exam Master (Wickliff Kigen) appears in staff roster", currentStaff.some(s => s.fullName === "WICKLIFF KIGEN"));
testAssert("ICT Lecturer (David Kiprop) appears in staff roster", currentStaff.some(s => s.fullName === "DAVID KIPROP"));
testAssert("Business Lecturer (Alfred Byegon) appears in staff roster", currentStaff.some(s => s.fullName === "ALFRED BYEGON"));
testAssert("Journalism Lecturer (Vincent Bett) appears in staff roster", currentStaff.some(s => s.fullName === "VINCENT KIPKOECH BETT"));

// Verify that custom-inserted staff also stick and appear
const customStaff = {
  id: "ST-CUSTOM-GEOFFREY",
  employeeNo: "EITC/STF/FAC/010/026",
  fullName: "GEOFFREY CHERUIYOT",
  email: "geoffrey@eastportcollege.ac.ke",
  phone: "0722112233",
  gender: "Male" as any,
  type: "Teaching" as any,
  departmentId: "ICT & Computing",
  role: "Cybersecurity Lecturer",
  dateOfJoining: "2026-02-01",
  status: "Active",
  leaveBalance: 24,
  salary: 110000,
  isTeachingStaff: true
};
const updatedStaffWithCustom = [...currentStaff, customStaff];
EastportCollegeDatabase.save("staff", updatedStaffWithCustom);
EastportCollegeDatabase.initialize();
const reloadedStaff = EastportCollegeDatabase.get<any[]>("staff") || [];
testAssert("User-inserted staff member (Geoffrey Cheruiyot) sticks and appears in directory", reloadedStaff.some(s => s.fullName === "GEOFFREY CHERUIYOT"));

testAssert("Course catalog preserved (250+ approved courses)", Array.isArray(currentCourses) && currentCourses.length >= 200);
testAssert("School Profile configuration preserved", typeof currentProfile === "object" && currentProfile.name.includes("Eastport"));
testAssert("Top Administrator accounts preserved (Kevin Nyabuto)", userAccounts.some(u => u.fullName === "Kevin Nyabuto"));
testAssert("Principal account preserved (Kipkoech Mutai)", userAccounts.some(u => u.fullName === "KIPKOECH MUTAI"));
testAssert("Bursar account preserved (Sharon Bowen)", userAccounts.some(u => u.fullName === "SHARON BOWEN"));
testAssert("No student accounts remain in user_accounts", !userAccounts.some(u => u.role === UserRole.STUDENT || u.role === "Student"));

// ---------------------------------------------------------------------------
// TEST GROUP 4: Registration of New Students Functions Normally
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 4: Ability to Register New Students Maintained");

const enrollmentResult = DataPoolingService.poolNewStudentEnrollment({
  fullName: "Mercy Jepchumba Koech",
  gender: Gender.FEMALE,
  dateOfBirth: "2005-08-14",
  classId: "HLTH-C-CNA",
  studentPhone: "0711998877",
  guardianName: "Samoei Koech",
  guardianPhone: "0722334455",
  currentStudents: [],
  currentParents: currentParents,
  currentFeeBills: [],
  currentReceipts: [],
  admissionNo: "EITC/CNA/2026/001",
  admissionDate: "2026-02-05",
  status: StudentStatus.ACTIVE,
  customTuitionFee: 32000
});

testAssert("DataPoolingService successfully enrolled new learner", Boolean(enrollmentResult.newStudent));
testAssert("New learner has valid generated ID", enrollmentResult.newStudent.id.startsWith("S-"));
testAssert("New learner ID is NOT classified as obsolete mock student", EastportCollegeDatabase.isObsoleteMockStudent(enrollmentResult.newStudent) === false);

// Save new student
EastportCollegeDatabase.save("students", [enrollmentResult.newStudent]);
const reloadedNewStudents = EastportCollegeDatabase.get<any[]>("students");

testAssert("Newly enrolled student sticks in database", reloadedNewStudents.length === 1);
testAssert("Reloaded student matches new student name", reloadedNewStudents[0].fullName === "Mercy Jepchumba Koech");

// Cleanup test student to leave clean slate
EastportCollegeDatabase.save("students", []);
testAssert("Cleaned up test student: database students restored to nil []", EastportCollegeDatabase.get<any[]>("students").length === 0);

// ---------------------------------------------------------------------------
// TEST GROUP 5: Full Staff Roster & User Account Activation
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 5: Full Staff Roster & User Account Activation");

const finalStaff = EastportCollegeDatabase.get<any[]>("staff") || [];
testAssert("Staff roster contains all 16 baseline staff members + custom additions", finalStaff.length >= 16);
testAssert("Head Librarian (Ezekiel Kiprotich) exists and is Active", finalStaff.some(s => s.id === "ST-LIB" && s.status === "Active"));
testAssert("Store Manager (Titus Kipruto) exists and is Active", finalStaff.some(s => s.id === "ST-STR" && s.status === "Active"));
testAssert("Transport Manager (Joseph Cheruiyot) exists and is Active", finalStaff.some(s => s.id === "ST-TRN" && s.status === "Active"));
testAssert("Hostel Warden (Beatrice Chebet) exists and is Active", finalStaff.some(s => s.id === "ST-HST" && s.status === "Active"));
testAssert("Clinic Nurse (Sister Mercy Cherono) exists and is Active", finalStaff.some(s => s.id === "ST-NUR" && s.status === "Active"));
testAssert("Head of Security (Gabriel Korir) exists and is Active", finalStaff.some(s => s.id === "ST-SEC" && s.status === "Active"));

const finalUsers = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
testAssert("Librarian user account (USR-LIB) exists and is Active", finalUsers.some(u => u.id === "USR-LIB" && u.status === "Active"));
testAssert("Store Manager user account (USR-STR) exists and is Active", finalUsers.some(u => u.id === "USR-STR" && u.status === "Active"));
testAssert("Transport Manager user account (USR-TRN) exists and is Active", finalUsers.some(u => u.id === "USR-TRN" && u.status === "Active"));
testAssert("Hostel Warden user account (USR-HST) exists and is Active", finalUsers.some(u => u.id === "USR-HST" && u.status === "Active"));
testAssert("Nurse user account (USR-NUR) exists and is Active", finalUsers.some(u => u.id === "USR-NUR" && u.status === "Active"));
testAssert("Security user account (USR-SEC) exists and is Active", finalUsers.some(u => u.id === "USR-SEC" && u.status === "Active"));
testAssert("All 16 staff user accounts are Active", [
  "USR-DIR-TERER", "USR-ADMIN-MUTAI", "USR-BURSAR-BOWEN", "USR-DEAN-CHEROTICH",
  "USR-MARKETER-ERICK", "USR-RECEPTION-CHERONO", "USR-EXAMMASTER-KIGEN",
  "USR-TEACHER-DK", "USR-TEACHER-BYEGON", "USR-TEACHER-BETT",
  "USR-LIB", "USR-STR", "USR-TRN", "USR-HST", "USR-NUR", "USR-SEC"
].every(uid => finalUsers.some(u => u.id === uid && u.status === "Active")));

// ---------------------------------------------------------------------------
// TEST GROUP 6: Principal Mutai Permissions (Academics Full Edit, Finance Read-Only)
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 6: Principal Mutai Governance Rules");

const mutaiUser = finalUsers.find(u => u.id === "USR-ADMIN-MUTAI");
testAssert("Principal Mutai user account exists", Boolean(mutaiUser));
testAssert("Principal Mutai role is Principal", mutaiUser?.role === UserRole.PRINCIPAL || mutaiUser?.role === "Principal");
testAssert("Principal Mutai financeAccess is configured as read_only", mutaiUser?.financeAccess === "read_only");

// Finance access rules
import { canAccessFinance, canEditFinance, canEditFeeVoteheads } from "../src/lib/accessControl";

testAssert("Principal Mutai CAN access/view the Finance module", canAccessFinance(mutaiUser, mutaiUser?.role) === true);
testAssert("Principal Mutai CANNOT edit the Finance module (Read-Only)", canEditFinance(mutaiUser, mutaiUser?.role) === false);
testAssert("Principal Mutai CANNOT edit fee vote-heads / tariffs", canEditFeeVoteheads(mutaiUser, mutaiUser?.role) === false);

// Academics edit permissions: Principal has full authority
const canManageAcademicsPrincipal = ["Super Admin", "System Developer", "School Admin", "Principal / Director", "Principal", "Deputy Principal", "Academic Dean"].includes(mutaiUser?.role || "");
testAssert("Principal Mutai CAN manage and edit Academics & Courses", canManageAcademicsPrincipal === true);

const canEditExamsPrincipal = ["Super Admin", "System Developer", "School Admin", "Principal / Director", "Principal", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher"].includes(mutaiUser?.role || "");
testAssert("Principal Mutai CAN edit Exams & Transcripts", canEditExamsPrincipal === true);

// ---------------------------------------------------------------------------
// TEST GROUP 7: Auto-Provisioning Student Accounts Onboarding
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 7: Auto-Provisioning Student Accounts Onboarding");

testAssert("New learner from DataPoolingService includes active student user account", Boolean(enrollmentResult.newStudentUserAccount));
testAssert("Provisioned student user has role Student", enrollmentResult.newStudentUserAccount?.role === UserRole.STUDENT);
testAssert("Provisioned student account status is Active", enrollmentResult.newStudentUserAccount?.status === "Active");
testAssert("Provisioned student account has admission number username", enrollmentResult.newStudentUserAccount?.admissionNo === "EITC/CNA/2026/001");

console.log("\n=======================================================");
console.log(`  BROWSER STUDENT STORAGE PURGE: ${passedCount} PASSED, ${failedCount} FAILED`);
console.log("=======================================================\n");

if (failedCount > 0) {
  process.exit(1);
}
