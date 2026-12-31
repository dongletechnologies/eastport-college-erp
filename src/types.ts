/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// ==========================================
// COMMON ENUMS & CORE METADATA
// ==========================================

export enum UserRole {
  SUPER_ADMIN = "Super Admin",
  SYSTEM_DEVELOPER = "System Developer",
  ADMIN = "School Admin",
  DIRECTOR = "School Director",
  PRINCIPAL = "Principal",
  DEPUTY_PRINCIPAL = "Deputy Principal",
  ACADEMIC_DEAN = "Academic Dean",
  ACCOUNTANT = "Accountant / Bursar",
  BURSAR = "Accountant / Bursar",
  TEACHER = "Teacher",
  CLASS_TEACHER = "Class Teacher",
  PARENT = "Parent / Guardian",
  STUDENT = "Student",
  LIBRARIAN = "Librarian",
  INVENTORY_OFFICER = "Store Manager",
  STORE_MANAGER = "Store Manager",
  TRANSPORT_MANAGER = "Transport Manager",
  HOSTEL_WARDEN = "Hostel Warden",
  NURSE = "Nurse / Clinic Officer",
  RECEPTIONIST = "Receptionist",
  MARKETER = "Marketer",
  SECURITY_GUARD = "Security Guard",
  SYSTEM_AUDITOR = "System Auditor"
}

export enum StudentStatus {
  ACTIVE = "Active",
  GRADUATED = "Graduated",
  TRANSFERRED = "Transferred",
  SUSPENDED = "Suspended",
  INACTIVE = "Inactive"
}

export enum Gender {
  MALE = "Male",
  FEMALE = "Female",
  OTHER = "Other"
}

export interface UserAccount {
  id: string;
  schoolId: string;
  schoolName: string;
  fullName: string;
  email: string; // e.g. admin@scholarly.sc.ke
  role: UserRole | string;
  title?: string;
  organization?: string;
  password?: string;
  passwordHash?: string; // default "1234"
  status?: "Active" | "Inactive" | "Suspended" | "Pending Deletion Approval";
  createdAt?: string;
  lastLogin?: string;
  tscNo?: string;
  admissionNo?: string;
  employeeNo?: string;
  studentId?: string;
  nationalId?: string;
  phone?: string;
  isPhoneVerified?: boolean;
  phoneLinkedAt?: string;
  photoUrl?: string;
  gender?: Gender | string;
  mustChangePassword?: boolean;
  isFirstLogin?: boolean;
  rawPasswordHint?: string;
  deletionRequestedBy?: string;
  deletionReason?: string;
  deletionRequestedAt?: string;
  staffId?: string;
  secondaryRoles?: (UserRole | string)[];
  isTeachingFaculty?: boolean;
  isReadOnly?: boolean; // System-wide View-Only / Read-Only flag (e.g., Director Moses Terer)
  financeAccess?: "none" | "read_only" | "full"; // Finance module explicit permission level
}

export interface PendingDeletionRequest {
  id: string;
  itemType: "User Account" | "Student Record" | "Staff Member" | "Subject / Class" | "Vehicle / Route" | "Financial Record";
  itemId: string;
  itemTitle: string;
  details: string;
  requestedByRole: string;
  requestedByEmail?: string;
  requestedAt: string;
  reason?: string;
  status: "Pending Admin Approval" | "Approved" | "Rejected";
  schoolId?: string;
}

export interface ProfileFieldEditPolicy {
  // Student Profile Editing Restrictions
  allowStudentNameEdit: boolean; // Default: false (Protected legal name)
  allowStudentPhoneEdit: boolean; // Default: false (Admin controllable for SMS OTP)
  allowStudentEmailEdit: boolean; // Default: false
  allowStudentPhotoEdit: boolean; // Default: true
  allowStudentBioEdit: boolean; // Default: true
  allowStudentEmergencyContactEdit: boolean; // Default: true
  allowStudentNationalIdEdit: boolean; // Default: false

  // Staff & Faculty Profile Editing Restrictions
  allowStaffNameEdit: boolean; // Default: false
  allowStaffPhoneEdit: boolean; // Default: true
  allowStaffEmailEdit: boolean; // Default: false
  allowStaffPhotoEdit: boolean; // Default: true
  allowStaffBioEdit: boolean; // Default: true

  // Parent Profile Editing Restrictions
  allowParentNameEdit: boolean; // Default: false
  allowParentPhoneEdit: boolean; // Default: true
  allowParentEmailEdit: boolean; // Default: true

  // Metadata
  lastUpdated?: string;
  updatedBy?: string;
}

export const DEFAULT_PROFILE_FIELD_EDIT_POLICY: ProfileFieldEditPolicy = {
  allowStudentNameEdit: false, // Strictly locked by Registry
  allowStudentPhoneEdit: false, // Protected by Admin for SMS OTP security
  allowStudentEmailEdit: false, // Locked by Registry
  allowStudentPhotoEdit: false, // Locked by Registry for official biometric ID
  allowStudentBioEdit: true,
  allowStudentEmergencyContactEdit: true,
  allowStudentNationalIdEdit: false, // Locked by Registry for KNEC/TVETA compliance

  allowStaffNameEdit: false,
  allowStaffPhoneEdit: true,
  allowStaffEmailEdit: true, // Allowed: Staff can update their chosen personal or official email
  allowStaffPhotoEdit: true,
  allowStaffBioEdit: true,

  allowParentNameEdit: false,
  allowParentPhoneEdit: true,
  allowParentEmailEdit: true,

  lastUpdated: new Date().toISOString(),
  updatedBy: "System Default Security Policy"
};

// ==========================================
// 1. ADMISSIONS
// ==========================================
export interface Applicant {
  id: string;
  admissionNo?: string; // Generated on approval
  fullName: string;
  gender: Gender;
  dateOfBirth: string;
  classApplied?: string;
  streamApplied?: string;
  intendedGrade?: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  applicationDate?: string;
  documentsSubmitted?: any;
  interviewScore?: number; // percentage
  interviewRemarks?: string;
  subjectMarks?: {
    mathematics?: number;
    english?: number;
    kiswahili?: number;
    science?: number;
    generalAptitude?: number;
  };
  interviewerRatings?: {
    communication?: number; // 1-5;
    conduct?: number; // 1-5;
    reasoning?: number; // 1-5;
  };
  interviewerName?: string;
  interviewDate?: string;
  status: "Pending" | "Interview Scheduled" | "Passed" | "Failed" | "Approved" | "Converted" | "Pending Approval";
  documentAttached?: string; // name
  appliedDate?: string;
  // College Academic Qualifications & Self-Application
  kcseGrade?: string;
  kcseIndexNo?: string;
  nationalIdNo?: string;
  selfApplied?: boolean;
  applicationSource?: string;
  // Student registration override fields
  bloodGroup?: string;
  allergies?: string[];
  chronicConditions?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  previousSchool?: string;
  photoUrl?: string;
  // Year of Entry & Transfer Audit
  yearOfEntry?: "Year 1" | "Year 2" | "Year 3" | string;
  isTransferStudent?: boolean;
  transcriptsAudited?: boolean;
  transferLetterAudited?: boolean;
  // Dynamic Admissions Extensions
  siblingLinkedParentId?: string;
  documentsChecklist?: {
    birthCertificate: boolean;
    reportCard?: boolean;
    kcseCertificate?: boolean;
    leavingCertificate?: boolean;
    nationalIdCopy?: boolean;
    medicalConsent: boolean;
    parentIdCopy: boolean;
    passportPhoto: boolean;
    academicTranscripts?: boolean;
    transferLetter?: boolean;
  };
  admissionLetterIssued?: boolean;
  admissionLetterDate?: string;
}

// ==========================================
// 2. STUDENTS
// ==========================================
export interface Student {
  id: string;
  admissionNo: string;
  fullName: string;
  gender: Gender;
  dateOfBirth: string;
  classId: string; // e.g. "Class 8"
  streamId: string; // e.g. "North"
  guardianId?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  phone?: string; // Student Mobile Phone (for SMS OTP login & direct alerts)
  email?: string; // Student Email Address
  nationalId?: string; // Student National ID / NEMIS ID
  upi?: string; // KUCCPS / TVETA Student ID
  indexNo?: string;
  studentEmail?: string;
  knecNo?: string; // KNEC Assessment Code
  medicalInfo?: {
    bloodGroup?: string;
    allergies?: string[];
    chronicConditions?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
  };
  previousSchool?: string;
  status: StudentStatus;
  admissionDate: string;
  photoUrl?: string;
  balance?: number;
  prepaid?: number;
  isExamDebarred?: boolean;
  examDebarReason?: string;
  totalFeesCharged?: number; // Total billed / charged fee amount
  totalPaid?: number; // Total amount paid to date
  feeStanding?: "Paid" | "Partial" | "Unpaid" | string;
  enrolledSubjectIds?: string[];
  enrolledUnitCodes?: string[];
}

// ==========================================
// 3. PARENTS & GUARDIANS
// ==========================================
export interface Parent {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  occupation?: string;
  address?: string;
  linkedStudentIds: string[]; // Many-to-many link
  parentPortalLogin: string;
  photoUrl?: string;
  gender?: Gender | string;
  credentialsSent?: boolean;
  credentialsSentAt?: string;
  inviteSmsCount?: number;
}

// ==========================================
// 4. STAFF & HR
// ==========================================
export enum StaffType {
  TEACHING = "Teaching",
  NON_TEACHING = "Non-Teaching"
}

export interface Staff {
  id: string;
  staffId?: string;
  employeeNo: string;
  fullName: string;
  email: string;
  phone: string;
  gender: Gender;
  type: StaffType;
  departmentId: string;
  role: string; // e.g., Head Teacher, Maths Teacher, Librarian, Driver
  dateOfJoining: string;
  status: "Active" | "On Leave" | "Resigned" | "Terminated" | "Inactive" | string;
  leaveBalance: number; // days
  salary: number; // base salary
  photoUrl?: string;
  idNumber?: string;
  nationalId?: string;
  tscNo?: string; // TVETA Trainer / Faculty Registration number
  isTeachingStaff?: boolean;
  secondaryRoles?: (UserRole | string)[];
  assignedUnitCodes?: string[];
  specializations?: string[];
  isReadOnly?: boolean;
  financeAccess?: "none" | "read_only" | "full";
}

export type StaffLeaveType =
  | "Annual Leave"
  | "Sick Leave"
  | "Maternity Leave"
  | "Paternity Leave"
  | "Compassionate Leave"
  | "Study Leave";

export interface StaffLeaveRequest {
  id: string;
  staffId: string;
  staffName: string;
  staffRole: string;
  departmentId: string;
  leaveType: StaffLeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  requestedDays: number;
  reason: string;
  relieverStaffId?: string;
  relieverStaffName?: string;
  supportingDocUrl?: string;
  sickSheetSubmitted?: boolean; // Medical sick sheet presented upon return
  sickSheetRefNo?: string; // Hospital / Medical clearance reference
  status: "Pending Approval" | "Approved" | "Rejected";
  appliedDate: string;
  reviewedBy?: string;
  reviewedDate?: string;
  adminNotes?: string;
}

export interface StaffAttendance {
  id: string;
  staffId: string;
  date: string;
  status: "Present" | "Absent" | "On Leave" | "Late";
  checkInTime?: string;
  timeIn?: string;
  timeOut?: string;
  remarks?: string;
}

// ==========================================
// 5. ACADEMICS Structure
// ==========================================
export interface AcademicYear {
  id: string; // e.g., "2026"
  name: string; // e.g., "Academic Year 2026"
  isActive: boolean;
}

export interface Term {
  id: string; // e.g., "Y2026-T1"
  yearId: string;
  name: string; // "Term 1", "Term 2", "Term 3"
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface SchoolClass {
  id: string; // e.g., "Primary-1", "Class 8"
  name: string; // "Class 8"
  academicYearId: string;
  classTeacherId?: string; // staff ID
}

export interface ClassStream {
  id: string;
  classId: string;
  name: string; // e.g., "Full Time / Regular", "Part Time / Evening", "Weekend / Distance"
}

// College / TVETA Standard Aliases
export type StudyMode = ClassStream;
export type CourseStudyMode = ClassStream;

export interface Subject {
  id: string;
  name: string; // e.g., "Software Engineering", "Financial Accounting", "Supply Chain"
  code: string; // e.g., "DICT-101", "DBM-201"
  curriculumType: "TVET" | "KNEC" | "CDACC" | "Tertiary" | "College" | "Cambridge" | string;
  units?: number;
  hours?: number;
  schoolDepartment?: string;
  qualificationLevel?: string;
  examiningBody?: string;
  kcsePrerequisite?: string;
  duration?: string;
  assessmentScheme?: string;
  school?: string;
  // Admin-Only Special Fee & Offer Discount Settings
  courseFeeAmount?: number;
  hasSpecialOffer?: boolean;
  offerTitle?: string;
  discountAmount?: number;
  discountPercentage?: number;
  offerExpiryDate?: string;
}

export interface TeacherSubjectAllocation {
  id: string;
  staffId: string; // Teacher
  classId: string;
  streamId: string;
  subjectId: string;
}

export interface Classroom {
  id: string;
  name: string; // e.g., "Grade 8 West Room", "Science Lab 1"
  code?: string;
  capacity: number;
  examCapacity?: number;
  type?: string;
  building?: string;
  floor?: string;
  status?: string;
  equipment?: string[] | string;
  availableForTeaching?: boolean;
  availableForExams?: boolean;
}

// ==========================================
// 6. TIMETABLING TABLES (REQUIRED SPECS)
// ==========================================

export interface TimetablePeriod {
  id: string; // period order/id
  name: string; // e.g., "Period 1", "Break", "Lunch", "Assembly", "Games"
  startTime: string; // e.g., "08:00"
  endTime: string; // e.g., "08:45"
  isBreak: boolean;
  isLunch: boolean;
  isSpecial: boolean; // Assembly or games/clubs
}

export interface TimetableDay {
  id: string; // e.g. "MON", "TUE"
  name: string; // e.g. "Monday", "Tuesday"
}

export interface TimetableSlot {
  id: string; // e.g., "MON-Period-1"
  dayId: string;
  periodId: string;
}

export interface TimetableEntry {
  id: string;
  classId: string;
  streamId: string;
  subjectId: string;
  staffId: string; // Teacher
  roomId: string; // Location
  dayId: string; // "MON", "TUE", etc.
  periodId: string; // Period ID
  isDraft: boolean;
  published: boolean;
}

export interface TeacherAvailability {
  id: string;
  staffId: string;
  unavailableSlotIds: string[];
}

export interface TeacherWorkload {
  id: string;
  staffId: string;
  assignedLessonsCount?: number;
  maxWeeklyLessons?: number;
  maxLessonsPerWeek?: number;
  currentAppliedLessons?: number;
}

export interface RoomAllocation {
  id: string;
  classId: string;
  streamId: string;
  roomId: string;
}

export interface SubjectLessonRequirement {
  id: string;
  classId: string;
  streamId?: string;
  subjectId: string;
  lessonsPerWeek: number;
  doublePeriodsPerWeek?: number;
  isDoubleLesson?: boolean;
  preferredRoomType?: string;
}

export interface TimetableConflict {
  id: string;
  type: "Teacher Clash" | "Room Clash" | "Class Clash" | "Workload Overflow" | "Availability Conflict" | "Teacher_Double_Booking" | "Room_Double_Booking" | "Class_Double_Booking" | "Workload_Exceeded" | string;
  description?: string;
  message?: string;
  affectedIds?: string[];
  affectedEntries?: string[];
  severity: "High" | "Warning";
}

export interface TimetableVersion {
  id: string;
  versionName: string; // e.g., "2026 Term 1 Main"
  termId: string;
  isActive: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface SubstituteLesson {
  id: string;
  originalEntryId: string;
  date: string; // specific substitution date
  originalTeacherId: string;
  substituteTeacherId: string;
  reason: string;
  status: "Pending" | "Approved" | "Completed";
  notified: boolean;
}

// ==========================================
// 7. ATTENDANCE
// ==========================================
export interface StudentClassAttendance {
  id: string;
  studentId: string;
  classId: string;
  streamId: string;
  date: string;
  status: "Present" | "Absent" | "Late" | "Half Day" | "Excused" | "Sick" | string;
  markedByStaffId?: string;
  markedByTeacherName?: string;
  subjectId?: string; // Course Unit ID
  periodId?: string; // Timetable Period
  lessonTime?: string; // e.g. "08:00 AM - 10:00 AM"
  remarks?: string;
  attendanceSource?: "Rollbook Manual" | "Biometric Fingerprint Gate" | "RFID Smart Card Reader";
  biometricDeviceId?: string;
  timeIn?: string;
  timeOut?: string;
  smsSent?: boolean;
  isSaved?: boolean;
  savedAt?: string;
  savedBy?: string;
}

// ==========================================
// 8. EXAMS & MARKS
// ==========================================
export interface Exam {
  id: string; // e.g., "Term1-Mid"
  name: string; // "Term 1 Mid Term"
  termId: string;
  academicYearId: string;
  examDate: string;
  gradingType: "TVET" | "KNEC" | "CDACC" | "Tertiary" | "College" | "Cambridge" | "CBC" | string;
}

export interface ExamMark {
  id: string;
  examId: string;
  studentId: string;
  subjectId: string;
  marksObtained: number; // 0-100 percentage marks
  catScore?: number; // 0-30 CAT marks breakdown
  examScore?: number; // 0-70 End of Term/Semester exam breakdown
  rubricValue?: "Distinction" | "Credit" | "Pass" | "Referral" | "Exceeding Expectation" | "Meeting Expectation" | "Approaching Expectation" | "Emerging Expectation" | string; // CBC / TVET
  remarks?: string;
  approvalStatus?: "Approved" | "Pending Dean Approval" | "Rejected";
  submittedByRole?: string;
  submittedByTeacherId?: string;
  submittedByTeacherName?: string;
  recordedAt?: string;
  pendingMarksObtained?: number;
  pendingRubricValue?: "Exceeding Expectation" | "Meeting Expectation" | "Approaching Expectation" | "Emerging Expectation" | string;
  deanApprovalNote?: string;
  // Retake & Supplementary Examination Extensions
  isRetake?: boolean;
  attemptNumber?: number; // 1 = Initial Sitting, 2 = 1st Retake / Supplementary, 3 = 2nd Retake
  originalScore?: number;
  retakeStatus?: "Normal" | "Retake Required" | "Retake Registered" | "Scheduled" | "Cleared" | "Failed Retake";
  retakeIncidentId?: string;
  retakeExamDate?: string;
  clearedDate?: string;
}

export type TranscriptScope = "termly" | "cumulative" | "final_award";

export interface RetakeIncident {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  classId: string;
  courseName?: string;
  subjectId: string;
  unitCode: string;
  unitTitle: string;
  originalExamId: string;
  originalExamName: string;
  originalScore: number; // Score < 40%
  originalGrade: string;
  originalLecturerId?: string;
  originalLecturerName?: string;
  incidentDate: string;
  termId: string;
  academicYear: string;
  status: "Retake Required" | "Retake Registered" | "Scheduled" | "Cleared" | "Failed Retake";
  retakeExamDate?: string;
  retakeVenue?: string;
  retakeScore?: number;
  retakeGrade?: string;
  retakeRecordedBy?: string;
  retakeRecordedAt?: string;
  attemptNumber: number; // 1, 2, 3
  retakeFeeAmount?: number;
  retakeFeePaid?: boolean;
  remarks?: string;
}

export interface StudentCourseEnrollmentRecord {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  courseId: string;
  courseCode: string;
  courseName: string;
  schoolDepartment: string;
  academicYear: string;
  termEnrolled: string;
  assignedByRole: "Admin" | "Academic Dean" | "Registrar" | "Student Portal Self-Service" | string;
  assignedByUserId?: string;
  assignedByName?: string;
  enrollmentDate: string;
  status: "Active" | "Completed" | "Transferred" | "Deferred" | "Graduated";
  enrolledUnitCodes: string[];
  notes?: string;
}

export interface GradeScale {
  id: string;
  grade: string; // A, B, C, D, E, etc.
  minMark: number;
  maxMark: number;
  points: number;
  remarks: string;
}

export interface ExamSessionConfig {
  id: string; // e.g. "MORNING", "SECOND", "AFTERNOON", "OPTIONAL"
  name: string; // e.g. "Morning Session (8:00 AM - 10:00 AM)"
  startTime: string; // "08:00"
  endTime: string; // "10:00"
  defaultDurationHours: number; // 2
  isBreak?: boolean;
  isLunch?: boolean;
}

export interface ExamTimetableEntry {
  id: string;
  examName: string; // e.g. "Term 2 End of Term Evaluation 2026"
  term: string; // e.g. "Term 2 2026"
  date: string; // "YYYY-MM-DD"
  startTime: string; // "08:00"
  endTime: string; // "10:00"
  durationHours?: number; // 1, 1.5, 2, 2.5, 3, or custom
  sessionName: string; // "Morning Session" | "Second Session" | "Afternoon Session" | "Optional Session"
  subjectId: string;
  paperCode?: string; // e.g. "121/1 - Paper 1"
  classId: string;
  streamId?: string; // "All Streams" or stream ID
  roomId: string; // Exam Venue
  examCapacityOverride?: number;
  requiresComputerLab?: boolean;
  invigilatorId: string; // Primary Invigilator
  assistantInvigilatorId?: string; // Assistant Invigilator
  maxMarks?: number; // e.g. 100
  instructions?: string; // e.g. "Geometrical set & non-programmable calculators required"
  status: "Draft" | "Scheduled" | "Reviewed" | "Approved" | "Published" | "Completed" | "Rescheduled" | "Cancelled";
  changeReason?: string;
  lastModifiedBy?: string;
  lastModifiedAt?: string;
}

export interface ExamChangeLog {
  id: string;
  examEntryId: string;
  paperCode: string;
  subjectName: string;
  previousDate: string;
  newDate: string;
  previousTime: string;
  newTime: string;
  previousRoomId: string;
  newRoomId: string;
  previousInvigilatorId: string;
  newInvigilatorId: string;
  changedBy: string;
  timestamp: string;
  reason: string;
}

export interface ExamValidationReport {
  totalExams: number;
  scheduledExams: number;
  unscheduledExams: number;
  studentClashes: number;
  classClashes: number;
  roomClashes: number;
  invigilatorClashes: number;
  capacityIssues: number;
  computerLabIssues: number;
  missingInvigilators: number;
  teachingRoomConflicts: number;
  status: "READY FOR PUBLICATION" | "NOT READY FOR PUBLICATION";
  issues: string[];
}

export interface ExamVersion {
  id: string;
  term: string;
  versionName: string;
  status: string;
  createdAt: string;
  createdBy: string;
  entriesCount: number;
}

// ==========================================
// 9. FEES & FINANCE
// ==========================================
export interface FeeCategory {
  id: string; // e.g., "Tuition", "Transport", "Boarding", "Uniform"
  name: string;
  defaultAmount: number;
}

export interface FeeStructureVoteHeadItem {
  id: string;
  voteheadCode: string; // e.g. "TUI", "EXM", "PRAC", "LIB", "ACT", "MED", "REG", "CAU", "HOST", "MEAL", "ATT"
  name: string; // "Tuition Fee", "TVET CDACC Assessment Levy", etc.
  term1Amount: number;
  term2Amount: number;
  term3Amount: number;
  totalAnnualAmount: number;
  isMandatory: boolean;
  category: "Tuition" | "Statutory / Assessment" | "Practical & Consumables" | "Student Welfare & Amenities" | "Accommodation & Meals" | "Other";
}

export interface FeeStructureInstallmentMilestone {
  installmentNumber: number; // 1, 2, 3
  title: string; // "Installment 1 (Upon Reporting / Registration)"
  percentage: number; // 50
  dueDateDescription: string; // "Within 14 days of term opening"
  minAmountRequired?: number;
}

export interface FeeStructure {
  id: string;
  code?: string; // e.g. "FS-DIT-2026"
  title?: string; // e.g. "Diploma in Information Communication Technology (Level 6)"
  courseId?: string; // Links to EastportCourse id
  courseCode?: string;
  classId: string;
  academicYear?: string; // "2026"
  termId: string; // "Y2026-T1" or "Full Academic Year"
  modeOfStudy?: "Regular Full-Time (Day)" | "Boarding Resident" | "Weekend / Evening" | "Distance / Virtual";
  facultyDepartment?: string;
  level?: "Artisan" | "Certificate" | "Diploma" | "Higher Diploma" | "Short Course";
  entryRequirement?: string; // e.g. "KCSE C- & Above", "KCSE D- & Below", "Open"
  durationTerms?: string; // e.g. "8 Terms (2.5 - 3 Years)", "6 Terms", "3 Terms", "3 Months"
  examBody?: string; // e.g. "KNEC / TVET CDACC", "KASNEB", "ABMA / ICM / ABE"
  perSubjectRate?: number; // for modular exams (e.g. KES 5,000 / subject for CAMS, 7,000 for CPA Int)
  practicalFeePerTerm?: number; // Standardized practical fee (KES 5,000/term)
  practicalRequirements?: string[]; // Prescribed tools, textbooks, instruments
  uniformRequirements?: string[]; // Prescribed attire, dustcoats, chef jackets
  categoryAmounts: { categoryId: string; amount: number }[];
  voteheadItems?: FeeStructureVoteHeadItem[];
  installments?: FeeStructureInstallmentMilestone[];
  term1Total?: number;
  term2Total?: number;
  term3Total?: number;
  totalAmount: number;
  notes?: string[];
  status?: "Draft" | "Approved" | "Active" | "Archived";
  approvedBy?: string;
  approvedDate?: string;
  lastUpdated?: string;
}

export interface StudentFeeBill {
  id: string;
  studentId: string;
  termId: string;
  academicYearId?: string;
  totalBilled: number;
  totalAmount?: number;
  discount?: number;
  scholarship?: number;
  discountReason?: string;
  paidAmount: number;
  balance: number;
  status?: string;
  createdDate?: string;
  items?: any[];
}

export interface FeeReceipt {
  id: string;
  studentId: string;
  billId: string;
  amountPaid: number;
  paymentMethod: "Cash" | "Bank Transfer" | "M-Pesa" | "Cheque" | string;
  manualReceiptNumber?: string;
  referenceNo: string; // M-Pesa receipt code, deposit slip number etc.
  date: string;
  receivedBy: string;
  isReversed?: boolean;
  reverseReason?: string;
  reversedDate?: string;
  reversedBy?: string;
  accountPaidTo?: string;
  payerName?: string;
  notes?: string;
  paymentReason?: string; // e.g. "Tuition Fee", "Examination & Assessment Levy", "Admission & Registration", etc.
  voteheadAccount?: string;
  feeItemId?: string;
  receiptNumber?: string; // Manual physical receipt number (e.g. REC-2025-001, 0492)
  term?: string; // Term / Semester (e.g. "Term 1 2026", "Term 2 2025")
}

export interface SchoolExpense {
  id: string;
  category: string; // e.g., Fuel, Salaries, Maintenance, Food
  amount: number;
  date: string;
  description: string;
  approvedBy: string;
  accountDebitedFrom?: string;
}

export interface PocketMoneyTransaction {
  id: string;
  studentId: string;
  type: "Deposit" | "Withdrawal";
  amount: number;
  date: string;
  description: string;
  recordedBy: string;
  referenceNo?: string;
}

export interface OtherIncome {
  id: string;
  sourceCategory: "Government Capitation & Grants" | "Facility & Bus Hire" | "Canteen & Farm Produce Sales" | "Donations, Alumni & Philanthropy" | "Uniforms, Badges & Books" | "Tender, Registration & Application Fees" | "Interest & Investment Dividends" | "Project Harambee & Fundraising" | "Asset Disposal & Recycling" | "Other Miscellaneous Revenue";
  sourceName: string;
  amount: number;
  date: string;
  paymentMethod: "Bank Transfer" | "M-Pesa" | "Cash" | "Cheque";
  referenceNo: string;
  description: string;
  receivedBy: string;
  accountCreditedTo?: string;
  receiptNumber?: string;
  payerName?: string;
}

// ==========================================
// 10. COMMUNICATION
// ==========================================
export interface Announcement {
  id: string;
  title: string;
  content: string;
  recipientType: "All" | "Teachers" | "Parents" | "Students";
  date: string;
  author: string;
}

export interface DirectMessage {
  id: string;
  senderId: string; // staff or parent or admin
  senderName: string;
  recipientId: string;
  recipientName: string;
  subject: string;
  content: string;
  date: string;
  isRead: boolean;
}

// ==========================================
// 11. LIBRARY
// ==========================================
export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string; // fiction, math, science, etc.
  totalCopies?: number;
  copiesTotal?: number;
  availableCopies?: number;
  copiesAvailable?: number;
  locationRack?: string;
}

export interface BookIssue {
  id: string;
  bookId: string;
  borrowerType: "Student" | "Staff";
  borrowerId: string; // Student or Staff ID
  borrowerName: string;
  issueDate: string;
  returnDate?: string;
  dueDate: string;
  fineAmount: number;
  status: "Issued" | "Returned" | "Overdue";
}

// ==========================================
// 12. INVENTORY & ASSETS
// ==========================================
export interface SchoolAsset {
  id: string;
  name: string;
  category: "Property" | "Equipment" | "Vehicles" | "Computers" | "Lab Assets";
  serialNo?: string;
  quantity: number;
  onHandQuantity: number;
  status: "Operational" | "Under Maintenance" | "Damaged" | "ACTIVE";
  purchasedDate: string;
  supplier: string;
  assignedTo?: string; // staff title or dept
  cost?: number;
  usefulLife?: number;
  depreciationRate?: number;
  tagNumber?: string;
}

// ==========================================
// 13. TRANSPORT
// ==========================================
export interface TransportVehicle {
  id: string;
  plateNumber: string;
  model: string;
  capacity: number;
  driverId: string; // Staff ID (type non-teaching, role driver)
  status?: "Active" | "Maintenance" | "Out of Service" | string;
  insuranceExpiry?: string;
  mileage?: string;
}

export interface TransportRoute {
  id: string;
  name: string; // e.g., "Route A - Westlands"
  routeStops: string[]; // stopping markers
  feeAmount: number; // added transport fee
  vehicleId?: string;
  pickupTime?: string;
  dropoffTime?: string;
}

export interface StudentTransportAssignment {
  id: string;
  studentId: string;
  routeId: string;
  pickupPoint: string;
}

// ==========================================
// 14. HOSTEL / BOARDING
// ==========================================
export interface Dormitory {
  id: string;
  name: string; // e.g., "Kilimanjaro Dorm", "Elgon Dorm"
  genderAllowed: "Boys" | "Girls" | "Co-Ed" | "Male" | "Female" | "Any" | string;
  wardenName: string;
  capacity?: number;
}

export interface DormBed {
  id: string;
  dormId: string;
  roomNumber: string;
  bedNumber: string;
  isOccupied: boolean;
  occupiedByStudentId?: string;
}

// ==========================================
// 15. DISCIPLINE
// ==========================================
export interface DisciplineIncident {
  id: string;
  studentId: string;
  date: string;
  severity: "Low" | "Medium" | "High";
  incidentDescription: string;
  actionTaken: string;
  parentNotified: boolean;
  notifiedDate?: string;
  status: "Resolved" | "Under Review" | "Suspended Action";
}

// ==========================================
// 16. HEALTH / CLINIC
// ==========================================
export interface ClinicVisit {
  id: string;
  studentId: string;
  visitDate: string;
  symptoms: string;
  diagnosis: string;
  treatment: string;
  medicationGiven?: string;
  temperature?: string;
  emergencyContactNotified: boolean;
  referredToHospital: boolean;
}

// ==========================================
// 17. MEALS / CAFETERIA
// ==========================================
export interface MealPlan {
  id: string;
  dayOfWeek: string; // Monday, Tuesday, etc.
  breakfast: string;
  lunch: string;
  dinner: string;
}

export interface StudentMealSubscription {
  id: string;
  studentId: string;
  planType: "Full Boarding" | "Lunch Only" | "None";
  hasAllergies: boolean;
  allergyDetails?: string;
}

// ==========================================
// 18. DOCUMENTS
// ==========================================
export interface SchoolFile {
  id: string;
  name: string;
  type: "Admission Info" | "Transfer Letter" | "Academic Transcript" | "Certificate" | "Staff Documents" | "General";
  relatedToType: "Student" | "Staff" | "General";
  relatedId?: string; // Student ID or Staff ID
  uploadDate: string;
  fileSize: string;
  uploaderName: string;
}

// ==========================================
// 19. SYSTEM AUDIT & ACTIVITY LOGS
// ==========================================
export interface SystemAuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  module: string;
  ipAddress?: string;
}

// ==========================================
// 20. SYSTEM SETTINGS
// ==========================================
export interface AccreditationRecord {
  id: string;
  body: string;
  label: string;
  code: string;
  category?: "Regulatory Registration" | "Examination Body" | "Placement & Funding" | "Statutory License" | "Other";
  status?: "Active / Accredited" | "Pending Renewal" | "Provisional" | "Archived";
  issuedDate?: string;
  expiryDate?: string;
  notes?: string;
  isPrimary?: boolean;
  systemField?: "moeRegNumber" | "knecCode" | "nemisCode" | "cdaccCode" | "kraPin";
  updatedBy?: string;
  updatedAt?: string;
}

export interface SchoolProfile {
  id?: string;
  name: string;
  motto: string;
  address: string;
  postalAddress?: string;
  location?: string;
  phone: string;
  telephone?: string;
  email: string;
  website: string;
  currentYearId: string;
  currentTermId: string;
  logoUrl?: string;
  studentCardDesign?: string;
  staffCardDesign?: string;
  themeFont?: string;
  badgeStyle?: string;
  reportCardDesign?: string;
  transcriptDesign?: string;
  primaryColor?: string;
  secondaryColor?: string;
  educationSystem?: string;
  cambridgeCentreNumber?: string;
  schoolCategory?: string;
  nemisCode?: string;
  moeRegNumber?: string;
  knecCode?: string;
  cdaccCode?: string;
  kraPin?: string;
  kraEtimsDeviceId?: string;
  kraEtimsBranchCode?: string;
  kraTaxExemptionNumber?: string;
  kraEtimsEnvironment?: 'production' | 'sandbox' | 'disabled';
  kraTaxComplianceStatus?: 'Compliant' | 'Pending Verification' | 'Non-Compliant' | 'Exempt';
  kraVatRegistered?: boolean;
  kraPayeObligationNumber?: string;
  schoolType?: string;
  genderType?: string;
  smsSenderId?: string;
  mpesaPaybill?: string;
  mpesaAccountFormat?: string;
  bankName?: string;
  bankAccountNo?: string;
  bankBranch?: string;
  bankAccountName?: string;
  isOnboarded?: boolean;
  accreditations?: AccreditationRecord[];
}

// ==========================================
// 21. ASSIGNMENTS & HOMEWORK (MISSING RAYYAN LESSONS COVERED)
// ==========================================
export interface Assignment {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  className: string;
  dueDate: string;
  maxPoints: number;
  assignedByStaffId: string;
  assignedByStaffName: string;
  dateCreated: string;
  submissionsCount?: number;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  submissionDate: string;
  content: string;
  grade?: string;
  pointsAwarded?: number;
  feedback?: string;
  status: "Pending" | "Graded" | "Late Submit";
}

// ==========================================
// 22. SCHOOL WORK CALENDAR & EVENTS
// ==========================================
export interface SchoolEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  category:
    | "Academic"
    | "Graduation"
    | "Admissions"
    | "Sports"
    | "Holiday"
    | "Meeting"
    | "Exam"
    | "Co-curricular"
    | "Campus Life";
  audience: "All" | "Students" | "Teachers" | "Parents" | "Staff" | string;
  organizer: string;
  publishToWebsite?: boolean;
  featuredOnWebsite?: boolean;
  ctaLabel?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface EventParticipant {
  id: string;
  eventId: string;
  studentId: string;
  roleOrAward: string; // e.g. "Participant", "1st Place Winner", "Best Presenter", "Team Leader", "Volunteer", "Gold Medalist"
  certificateNo: string; // e.g. "CERT-2026-EVT02-S01"
  issueDate: string;
  certificateType?: "Participation" | "Excellence" | "Appreciation" | "Achievement" | "Merit" | "Honor";
  remarks?: string;
}

// ==========================================
// 23. PROCUREMENT & SUPPLY CHAIN
// ==========================================

export interface ProcurementRequisition {
  id: string; // e.g., "REQ-2026-001"
  department: string; // e.g., "Science Department", "Catering & Kitchen"
  title: string;
  budgetLineId: string; // Link to budget lines
  priority: "Low" | "Medium" | "High";
  attachment?: string; // support doc name/file path
  status: "Pending approval" | "Approved" | "Rejected";
  currentApprovalStage: "Dept Head" | "Finance" | "Principal" | "Completed";
  createdBy: string; // user name
  createdDate: string;
  totalCost: number;
}

export interface ProcurementRequisitionItem {
  id: string;
  requisitionId: string;
  description: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface ProcurementApproval {
  id: string;
  requisitionId: string;
  approverRole: string; // "Department Head" | "Finance" | "Principal"
  approverName: string;
  status: "Approved" | "Rejected";
  comments?: string;
  date: string;
}

export interface SupplierQuotation {
  id: string; // "QUO-2026-001"
  requisitionId: string;
  supplierId: string; // Links to existing or custom suppliers
  supplierName: string;
  submittedDate: string;
  totalAmount: number;
  attachment?: string;
  status: "Received" | "Under Review" | "Selected" | "Rejected";
  validUntil: string;
}

export interface QuotationItem {
  id: string;
  quotationId: string;
  description: string;
  quantity: number;
  quotedUnitCost: number;
  totalCost: number;
}

export interface PurchaseOrder {
  id: string; // LPO number, e.g., "LPO-2026-001"
  requisitionId: string;
  quotationId?: string;
  supplierId: string;
  supplierName: string;
  orderDate: string;
  deliveryDueDate: string;
  totalAmount: number;
  vatTreatment?: "Standard 16%" | "Zero Rated 0%" | "Exempt / Non-Taxable";
  taxableAmount?: number;
  vatAmount?: number;
  isVatInclusive?: boolean;
  status: "Draft" | "Pending Approval" | "Approved" | "Sent" | "Partially Delivered" | "Completed" | "Cancelled";
  termsAndConditions?: string;
}

export interface PurchaseOrderItem {
  id: string;
  purchaseOrderId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  vatRate?: number;
  isTaxable?: boolean;
}

export interface GoodsReceivedNote {
  id: string; // "GRN-2026-001"
  purchaseOrderId: string;
  receivedDate: string;
  receiverName: string;
  deliveryType: "Full" | "Partial";
  qualityCheck: "Excellent" | "Good" | "Fair" | "Poor";
  damageNotes?: string;
  status: "Recorded";
}

export interface GRNItem {
  id: string;
  grnId: string;
  description: string;
  quantityOrdered: number;
  quantityReceived: number;
  quantityDamaged: number;
  assetCreated?: boolean; // track if created asset
}

export interface SupplierInvoice {
  id: string; // e.g., "INV-89302"
  purchaseOrderId: string;
  grnId: string;
  invoiceDate: string;
  dueDate: string;
  totalAmount: number;
  taxAmount?: number;
  taxableAmount?: number;
  vatTreatment?: "Standard 16%" | "Zero Rated 0%" | "Exempt / Non-Taxable";
  isVatInclusive?: boolean;
  kraEtimsInvoiceNo?: string;
  kraCuSignature?: string;
  status: "Pending" | "Approved" | "Paid" | "Cancelled" | "Partially Paid";
  supplierId: string;
  supplierName: string;
  paidAmount?: number;
}

export interface SupplierInvoiceItem {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  vatRate?: number;
  isTaxable?: boolean;
}

export interface ProcurementPaymentVoucher {
  id: string; // e.g. "PV-2026-001"
  invoiceId: string;
  supplierId: string;
  supplierName: string;
  amount: number;
  grossInvoiceAmount?: number;
  vatAmountDeducted?: number;
  withholdingTaxDeducted?: number;
  whtRateApplied?: number; // e.g., 2% WHT VAT or 3% WHT Income Tax
  netAmountPaidToSupplier?: number;
  paymentDate: string;
  paymentMethod: "Cash" | "Bank" | "Cheque" | "M-Pesa";
  referenceNo: string; // cheque ref or M-Pesa receipt
  status: "Draft" | "Pending Approval" | "Approved" | "Paid";
  approvedBy?: string;
  paymentAccount?: string;
}

export interface ProcurementContract {
  id: string; // "CON-2026-001"
  supplierId: string;
  supplierName: string;
  title: string;
  contractValue: number;
  startDate: string;
  endDate: string;
  status: "Active" | "Pending Renewal" | "Completed" | "Terminated";
  documentAttachment?: string;
  renewalAlertDays: number;
}

export interface ContractMilestone {
  id: string;
  contractId: string;
  title: string;
  dueDate: string;
  value: number;
  status: "Pending" | "In Progress" | "Completed";
}

export interface ProcurementTender {
  id: string; // "TEN-2026-01"
  title: string;
  category: string; // e.g., "Building Construction", "ICT Equipments"
  openingDate: string;
  closingDate: string;
  status: "Draft" | "Open" | "Evaluation" | "Awarded" | "Closed";
  estimatedValue: number;
  description: string;
}

export interface TenderSubmission {
  id: string;
  tenderId: string;
  supplierName: string;
  submissionDate: string;
  bidAmount: number;
  technicalScore?: number;
  financialScore?: number;
  status: "Submitted" | "Passed" | "Failed" | "Awarded";
}

export interface TenderEvaluation {
  id: string;
  tenderId: string;
  submissionId: string;
  evaluatorName: string;
  score: number; // overall score (0-100)
  comments?: string;
  recommendation: string;
  evaluationDate: string;
}

export interface SupplierPerformance {
  id: string;
  supplierId: string;
  supplierName: string;
  deliveryRating: number; // 1-5
  qualityRating: number; // 1-5
  priceRating: number; // 1-5
  complianceStatus: "Compliant" | "Non-Compliant" | "Under Review";
  scorecardComments?: string;
  evaluationDate: string;
}

export interface ProcurementBudget {
  id: string; // e.g., "BGT-2026"
  academicYearId: string;
  department: string;
  allocatedAmount: number;
  spentAmount: number;
  balanceAmount: number;
}

export interface ProcurementBudgetLine {
  id: string; // e.g., "BGT-LINE-CATERING"
  budgetId: string;
  name: string; // "Kitchen Groceries", "Stationery", "Lab Reagents"
  allocatedAmount: number;
  spentAmount: number;
  assignedDepartment: string;
}

export interface ProcurementAuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  module: string;
  details: string;
}

// ==========================================
// 24. PRINCIPAL INTERACTIVE TO-DO TASK
// ==========================================
export interface PrincipalTodo {
  id: string;
  task: string;
  priority: "High" | "Medium" | "Low";
  dueDate: string;
  completed: boolean;
  category: "Academic" | "Finance" | "Staffing" | "Facility" | "Other";
  createdAt: string;
}

export interface EastportCourse {
  id: string;
  code: string;
  name: string;
  school: string;
  level: "Diploma" | "Certificate" | "Certificate / Diploma" | "Artisan" | "Professional" | "Professional Certification" | "International Diploma" | "International Certification" | "International Certificate" | "Short Course" | string;
  duration: string;
  durationTerms?: string; // e.g. "8 Terms", "6 Terms", "3 Terms", "1 Term (3 Months)"
  examBody: string;
  kcsePrerequisite: string;
  tuitionFee?: number;
  practicalFeePerTerm?: number; // Standardized practical fee (KES 5,000/term)
  perSubjectRate?: number; // for modular exams (e.g. KES 5,000 / subject)
  practicalRequirements?: string[];
  uniformRequirements?: string[];
  hasSpecialDiscount?: boolean;
  discountType?: "percentage" | "fixed";
  discountValue?: number;
  discountTitle?: string;
  discountExpiryDate?: string;
  isPopularOffer?: boolean;
  units?: CourseUnit[];
}

export interface CourseUnit {
  id: string;
  courseId: string;
  courseCode?: string;
  unitCode: string;
  unitTitle: string;
  unitType: "Core Competency" | "Basic Competency" | "Common Unit" | "Workshop Practical" | "Industrial Attachment" | "Elective" | "Theory & Lab";
  creditHours?: number;
  termOffered?: string;
  examType?: string;
  passingScore?: number;
  trainerLecturer?: string;
  description?: string;
}

export interface StandardFeeItem {
  id: string;
  name: string;
  code: string;
  category: "One-Time (On Admission)" | "Recurring (Annual)" | "Recurring (Per Term/Semester)" | "Recurring (Monthly / Add-on)";
  amount: number;
  priority?: number;
  isOneTime?: boolean;
  isActive?: boolean;
  isMandatory: boolean;
  applicableTo: "All Students" | "New Students Only" | "Returning Students Only" | "Boarding Students Only" | "Final Year / Modular Only" | string;
  description?: string;
  voteheadAccount?: string;
}

// Helper to format teacher names to avoid long names
export function formatTeacherName(fullName: string, gender: string): string {
  // Check if it already has Miss or Ms in original to preserve it
  let title = gender.toLowerCase() === "female" ? "Mrs." : "Mr.";
  if (/^Miss\s+/i.test(fullName)) {
    title = "Miss";
  } else if (/^Ms\.?\s+/i.test(fullName)) {
    title = "Ms.";
  } else if (/^Mrs\.?\s+/i.test(fullName)) {
    title = "Mrs.";
  }

  const cleanName = fullName
    .replace(/^(Mwalimu|Madam|Teacher|Nurse|Mr\.?|Mrs\.?|Miss|Ms\.?)\s+/i, "")
    .trim();

  const parts = cleanName.split(/\s+/).filter(Boolean);
  const lastName = parts.length > 0 ? parts[parts.length - 1] : cleanName;

  // Capitalize last name nicely
  const capitalizedLastName = lastName
    ? lastName.charAt(0).toUpperCase() + lastName.slice(1)
    : "";

  return `${title} ${capitalizedLastName}`;
}

export interface ZKTecoDevice {
  id: string;
  serialNumber: string;
  deviceName: string;
  ipAddress: string;
  location: string;
  status: "Online" | "Offline" | "Syncing";
  lastPing: string;
  firmwareVersion: string;
  enrolledUsers: number;
  totalLogsToday: number;
  connectionProtocol: "ADMS Push HTTP" | "ZKAccess TCP/IP" | "WebAPI Relay";
}

export interface BiometricGateLog {
  id: string;
  userType: "Student" | "Staff" | "Visitor";
  userId: string;
  userName: string;
  userCode: string;
  deviceSn: string;
  terminalLocation: string;
  timestamp: string;
  direction: "IN" | "OUT";
  authMode: "Fingerprint" | "Face Recognition" | "RFID Card" | "Palm Print";
  verificationStatus: "Access Granted" | "Access Denied" | "Expired ID" | "Flagged Fee Balance";
  photoUrl?: string;
}

// ==========================================
// 27. ALUMNI & GRADUATION CLEARANCE (EITC e-CLEARANCE)
// ==========================================

export type ClearanceDepartmentKey = 
  | "finance" 
  | "library" 
  | "academicDept" 
  | "hostel" 
  | "exams" 
  | "registry";

export interface DepartmentClearanceStatus {
  departmentKey: ClearanceDepartmentKey;
  departmentName: string;
  status: "Cleared" | "Pending" | "Attention Required" | "Waived";
  clearedBy?: string;
  clearedAt?: string;
  remarks?: string;
  outstandingAmount?: number; // e.g. Fee balance or lost book cost in KES
  unreturnedItems?: string[]; // e.g. ["Pathology Textbook Vol 1", "Laboratory Coat"]
}

export interface StudentClearanceRecord {
  id: string;
  studentId: string;
  admissionNo: string;
  fullName: string;
  gender: Gender | string;
  phone: string;
  email: string;
  courseId: string;
  courseName: string;
  departmentId: string;
  departmentName: string;
  cohort: string;
  graduationYear: number;
  overallStatus: "Cleared" | "In Progress" | "Blocked" | "Pending Submission";
  initiatedAt: string;
  completedAt?: string;
  departments: {
    finance: DepartmentClearanceStatus;
    library: DepartmentClearanceStatus;
    academicDept: DepartmentClearanceStatus;
    hostel: DepartmentClearanceStatus;
    exams: DepartmentClearanceStatus;
    registry: DepartmentClearanceStatus;
  };
  gownReturned: boolean;
  gownSerialNo?: string;
  certificateReleaseApproved: boolean;
  finalApprovedBy?: string;
  qrVerificationCode: string;
}

export interface AlumniRecord {
  id: string;
  studentId: string;
  admissionNo: string;
  fullName: string;
  gender: Gender | string;
  nationalId?: string;
  phone: string;
  email: string;
  photoUrl?: string;
  courseId: string;
  courseName: string;
  departmentId: string;
  departmentName: string;
  enrollmentYear: number;
  graduationYear: number;
  graduationDate: string;
  cohort: string; // e.g. "Class of 2024", "Class of 2025"
  awardLevel: "Artisan" | "Craft Certificate" | "Diploma" | "Higher Diploma" | "Professional (KASNEB/CDACC)" | "Short Course";
  finalGrade?: "Distinction" | "Credit" | "Pass" | string;
  gpa?: number;
  clearanceId?: string;
  clearanceStatus: "Fully Cleared" | "Pending Clearance" | "Conditional Release";
  certificateStatus: "Not Issued" | "Ready for Collection" | "Collected / Dispatched" | "Archived";
  certificateSerialNo?: string;
  certificateCollectedAt?: string;
  collectedBy?: string;
  employmentStatus: "Employed" | "Self-Employed / Entrepreneur" | "Freelancing / Contract" | "Further Studies" | "Seeking Employment";
  currentEmployer?: string;
  jobTitle?: string;
  industry?: string;
  linkedInUrl?: string;
  notes?: string;
  isRegisteredAlumniMember?: boolean;
}

export interface GraduationCohort {
  id: string;
  cohortName: string; // e.g. "Class of 2025 - December Congregation"
  graduationYear: number;
  graduationDate: string;
  venue: string;
  theme?: string;
  chiefGuest?: string;
  totalGraduands: number;
  fullyClearedCount: number;
  status: "Upcoming" | "Active Clearance" | "Completed" | "Archived";
}

export type GraduationPostingStatus =
  | "Draft"
  | "Provisional List Open"
  | "Final List Published"
  | "Conferred";

export interface GraduationPosting {
  id: string;
  title: string; // e.g. "1st Annual Graduation & Valedictory Ceremony - Class of 2026"
  graduationYear: number;
  graduationDate: string;
  venue: string;
  theme?: string;
  chiefGuest?: string;
  clearanceDeadline?: string;
  rehearsalDate?: string;
  gownCollectionDates?: string;
  graduationFeeKes?: number;
  noticeInstructions?: string;
  status: GraduationPostingStatus;
  publishToWebsite?: boolean;
  publicListScope?: "approved_only" | "provisional_and_approved";
  publishedAt?: string;
  postedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type GraduationListEntryStatus =
  | "Provisional"
  | "Cleared & Approved"
  | "Deferred"
  | "Conferred";

export interface GraduationListEntry {
  id: string;
  postingId: string;
  studentId: string;
  admissionNo: string;
  fullName: string;
  gender: Gender | string;
  phone?: string;
  email?: string;
  nationalId?: string;
  courseId?: string;
  courseName: string;
  schoolDepartment?: string;
  awardLevel: "Artisan" | "Craft Certificate" | "Diploma" | "Higher Diploma" | "Professional (KASNEB/CDACC)" | "Short Course";
  classification: "Distinction" | "Credit" | "Pass" | "Merit" | "Competent (CDACC)" | string;
  feeBalanceSnapshot: number;
  feeCleared: boolean;
  listStatus: GraduationListEntryStatus;
  gownSize?: "S" | "M" | "L" | "XL" | "XXL";
  remarks?: string;
  postedBy?: string;
  postedAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

// ==========================================
// 28. STUDENT AUTHENTICATION & LOGIN GOVERNANCE POLICY
// ==========================================

export interface StudentLoginPolicy {
  allowAdmissionNo: boolean;       // Default: true (Mandatory primary identifier)
  allowPhoneNumber: boolean;       // Default: false (Strictly disabled now; toggleable for future enabling)
  allowEmail: boolean;             // Default: false (Strictly disabled now; toggleable for future enabling)
  requirePassword: boolean;        // Default: true
  allowSmsOtpFastLogin: boolean;   // Default: false
  requireSubsequentLoginOtp: boolean; // Default: false (Administrator toggle: When true, forces SMS OTP on every subsequent student login; when false, subsequent student login only requires password)
  lastUpdated?: string;
  updatedBy?: string;
  notes?: string;
}

export const DEFAULT_STUDENT_LOGIN_POLICY: StudentLoginPolicy = {
  allowAdmissionNo: true,
  allowPhoneNumber: false,
  allowEmail: false,
  requirePassword: true,
  allowSmsOtpFastLogin: false,
  requireSubsequentLoginOtp: false,
  lastUpdated: new Date().toISOString(),
  updatedBy: "Academic Registry & System Governance",
  notes: "Student portal login is strictly governed by official Admission Number (ADM No). Mobile phone number and email logins for students are currently disabled and can be toggled by the Academic Registrar or Super Administrator. Subsequent login OTP can be toggled on/off by administrators."
};

// ==========================================
// 29. STAFF AUTHENTICATION & LOGIN GOVERNANCE POLICY
// ==========================================

export interface StaffLoginPolicy {
  allowStaffId: boolean;          // Default: true (Mandatory primary identifier: Employee No, Staff ID, TSC No)
  allowPhoneNumber: boolean;      // Default: false (Strictly disabled now; toggleable for future enabling)
  allowEmail: boolean;            // Default: false (Strictly disabled now; toggleable for future enabling)
  requirePassword: boolean;       // Default: true
  allowSmsOtpFastLogin: boolean;  // Default: false
  lastUpdated?: string;
  updatedBy?: string;
  notes?: string;
}

export const DEFAULT_STAFF_LOGIN_POLICY: StaffLoginPolicy = {
  allowStaffId: true,
  allowPhoneNumber: false,
  allowEmail: false,
  requirePassword: true,
  allowSmsOtpFastLogin: false,
  lastUpdated: new Date().toISOString(),
  updatedBy: "HR & System Governance",
  notes: "Staff portal login is strictly governed by official Staff ID / Employee Number. Mobile phone number and email logins for regular staff are currently disabled and can be toggled by the Super Administrator or Human Resources. Super Admin (Developer) retains unrestricted multi-identifier access (ID, Phone, Email)."
};

export interface SystemDeveloperConfig {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  employeeNo?: string;
  organization?: string;
  title?: string;
  role?: UserRole | string;
  status?: "Active" | "Suspended";
  passwordHash?: string;
  photoUrl?: string;
  lastUpdated?: string;
  notes?: string;
}

export const DEFAULT_DEVELOPER_CONFIG: SystemDeveloperConfig = {
  id: "USR-SUPERADMIN",
  fullName: "Kevin Nyabuto",
  email: "nyabuto@eastportcollege.ac.ke",
  phone: "0704247729",
  employeeNo: "DEV-001",
  organization: "Dongle Technologies Limited",
  title: "Lead System Administrator",
  role: UserRole.SYSTEM_DEVELOPER,
  status: "Active",
  passwordHash: "Dongle2026!",
  lastUpdated: new Date().toISOString(),
  notes: "System Developer & Lead System Administrator from Dongle Technologies Limited with full autonomy, unrestricted master engineering access across all portal modules, security governance, and RBAC matrix authority."
};

