/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  UserRole,
  StudentStatus,
  Gender,
  UserAccount,
  PendingDeletionRequest,
  Applicant,
  Student,
  Parent,
  Staff,
  StaffType,
  StaffAttendance,
  AcademicYear,
  Term,
  SchoolClass,
  ClassStream,
  Subject,
  EastportCourse,
  TeacherSubjectAllocation,
  Classroom,
  TimetablePeriod,
  TimetableDay,
  TimetableSlot,
  TimetableEntry,
  TeacherAvailability,
  TeacherWorkload,
  RoomAllocation,
  SubjectLessonRequirement,
  TimetableConflict,
  TimetableVersion,
  SubstituteLesson,
  StudentClassAttendance,
  Exam,
  ExamMark,
  GradeScale,
  FeeCategory,
  FeeStructure,
  StudentFeeBill,
  FeeReceipt,
  SchoolExpense,
  Announcement,
  DirectMessage,
  Book,
  BookIssue,
  SchoolAsset,
  TransportVehicle,
  TransportRoute,
  StudentTransportAssignment,
  Dormitory,
  DormBed,
  DisciplineIncident,
  ClinicVisit,
  MealPlan,
  StudentMealSubscription,
  SchoolFile,
  SystemAuditLog,
  SchoolProfile,
  Assignment,
  AssignmentSubmission,
  SchoolEvent,
  EventParticipant,
  ProcurementRequisition,
  ProcurementRequisitionItem,
  ProcurementApproval,
  SupplierQuotation,
  QuotationItem,
  PurchaseOrder,
  PurchaseOrderItem,
  GoodsReceivedNote,
  GRNItem,
  SupplierInvoice,
  SupplierInvoiceItem,
  ProcurementPaymentVoucher,
  ProcurementContract,
  ContractMilestone,
  ProcurementTender,
  TenderSubmission,
  TenderEvaluation,
  SupplierPerformance,
  ProcurementBudget,
  ProcurementBudgetLine,
  ProcurementAuditLog,
  PrincipalTodo
} from "./types";

// ==========================================
// SEED DATA DECLARATIONS
// ==========================================

const INITIAL_PROFILE: SchoolProfile = {
  id: "school-1",
  name: "Eastport International College",
  motto: "Excellence in Tertiary Education, Leadership & Innovation",
  address: "Chai Plaza 2nd Floor, Kenyatta Street, P.O. Box 2112 - 20200, Kericho Town CBD, Kenya",
  postalAddress: "P.O. Box 2112 - 20200, Kericho, Kenya",
  location: "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD",
  phone: "+254 757 478 077 / +254 787 185 959",
  email: "eastportinternationalcollege@gmail.com",
  website: "www.eastportinternationalcollege.co.ke",
  currentYearId: "2026",
  currentTermId: "Y2026-T1",
  logoUrl: "preset-shield",
  studentCardDesign: "navy",
  staffCardDesign: "navy",
  themeFont: "academic",
  badgeStyle: "bordered",
  reportCardDesign: "academic-classic",
  educationSystem: "tertiary",
  schoolCategory: "private",
  nemisCode: "TVET-COL-10023",
  moeRegNumber: "TVETA/PE/2020/4812",
  kraPin: "P051892341Z",
  kraEtimsDeviceId: "KRA-ETIMS-2026-001",
  kraEtimsBranchCode: "00",
  kraTaxExemptionNumber: "KRA-EXM-2024-882",
  kraEtimsEnvironment: "production",
  kraTaxComplianceStatus: "Compliant",
  kraVatRegistered: false,
  kraPayeObligationNumber: "PAYE-9921200",
  schoolType: "tertiary",
  genderType: "co-ed",
  isOnboarded: true
};

const INITIAL_ACADEMIC_YEARS: AcademicYear[] = [
  { id: "2025", name: "Academic Year 2025/2026", isActive: false },
  { id: "2026", name: "Academic Year 2026/2027", isActive: true }
];

const INITIAL_TERMS: Term[] = [
  { id: "Y2026-T1", yearId: "2026", name: "Semester 1", startDate: "2026-01-05", endDate: "2026-05-15", isActive: true },
  { id: "Y2026-T2", yearId: "2026", name: "Semester 2", startDate: "2026-06-01", endDate: "2026-09-30", isActive: false },
  { id: "Y2026-T3", yearId: "2026", name: "Semester 3 (Summer)", startDate: "2026-10-05", endDate: "2026-12-18", isActive: false }
];

export const EASTPORT_SCHOOLS_DEPARTMENTS = [
  "School of ICT & Computer Studies",
  "School of Business & Management Studies",
  "School of Health Sciences & Caregiver Studies",
  "School of Journalism, Media & Communication",
  "School of Hospitality, Tourism & Technical Studies",
  "School of Languages & International Studies"
];

export const EASTPORT_COURSES_CATALOG: EastportCourse[] = [
  // 1. School of ICT & Computer Studies
  { id: "C8", code: "DICT", name: "Diploma in Information Communication Technology (DICT)", school: "School of ICT & Computer Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C8-DDMA", code: "DDMA", name: "Diploma in Data Management & Analytics (DDMA)", school: "School of ICT & Computer Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C8-DCNSA", code: "DCNSA", name: "Diploma in Computer Networks & Systems Administration", school: "School of ICT & Computer Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C8-CICT", code: "CICT", name: "Certificate in Information Communication Technology (CICT)", school: "School of ICT & Computer Studies", level: "Certificate", duration: "1 Year", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade D & Above" },
  { id: "C8-CYBER", code: "CYBER", name: "Certificate in Information & Cyber Security", school: "School of ICT & Computer Studies", level: "Certificate", duration: "1 Year", examBody: "TVET CDACC / NITA", kcsePrerequisite: "KCSE Grade D & Above" },
  { id: "C8-CISSE", code: "CISSE", name: "Certified Information System Solution Expert (CISSE)", school: "School of ICT & Computer Studies", level: "Professional", duration: "6 Months", examBody: "NITA / Industry Cert", kcsePrerequisite: "Open / Basic Literacy" },
  { id: "C8-SOFT", code: "SOFT", name: "Certificate in Software & Web Development", school: "School of ICT & Computer Studies", level: "Certificate", duration: "6 Months", examBody: "NITA / Internal Cert", kcsePrerequisite: "KCSE Grade D & Above" },
  { id: "C8-GRAPH", code: "GRAPH", name: "Certificate in Graphic Design & Digital Media", school: "School of ICT & Computer Studies", level: "Certificate", duration: "6 Months", examBody: "NITA / Internal Cert", kcsePrerequisite: "KCSE Grade D & Above" },
  { id: "C8-PKG", code: "COMP-PKG", name: "Computer Proficiency & Accounting Packages (Quickbooks, Sage)", school: "School of ICT & Computer Studies", level: "Short Course", duration: "3 Months", examBody: "Eastport Internal Certificate", kcsePrerequisite: "Open to All" },

  // 2. School of Business & Management Studies
  { id: "G7", code: "DBM", name: "Diploma in Business Management & Administration", school: "School of Business & Management Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "G6", code: "DPSM", name: "Diploma in Procurement and Supply Chain Management", school: "School of Business & Management Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "G7-HRM", code: "DHRM", name: "Diploma in Human Resource Management (HRM)", school: "School of Business & Management Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "G7-PM", code: "DPM", name: "Diploma in Project Management", school: "School of Business & Management Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "G7-SM", code: "DSM", name: "Diploma in Sales and Marketing", school: "School of Business & Management Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "G7-SEC", code: "DSEC", name: "Diploma in Secretarial Studies & Executive Office Management", school: "School of Business & Management Studies", level: "Diploma", duration: "2 Years", examBody: "KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "G7-CPA", code: "CPA", name: "Certified Public Accountant (CPA - KASNEB)", school: "School of Business & Management Studies", level: "Professional", duration: "Modular (Level 1-3)", examBody: "KASNEB", kcsePrerequisite: "KCSE Grade C+ / ATD Pass" },
  { id: "G7-CPSP", code: "CPSP-K", name: "Certified Procurement & Supply Professional (CPSP-K)", school: "School of Business & Management Studies", level: "Professional", duration: "Modular", examBody: "KISM / KASNEB", kcsePrerequisite: "KCSE Grade C+ / Diploma" },
  { id: "G7-CHRP", code: "CHRP", name: "Certified Human Resource Professional (CHRP)", school: "School of Business & Management Studies", level: "Professional", duration: "Modular", examBody: "HRMPEB", kcsePrerequisite: "KCSE Grade C+ / Diploma" },

  // 3. School of Health Sciences & Caregiver Studies
  { id: "C12-CNA", code: "CNA", name: "Certified Nurse Assistant (CNA) / Caregiver Course", school: "School of Health Sciences & Caregiver Studies", level: "Certificate", duration: "1 Year", examBody: "TVET CDACC / NITA", kcsePrerequisite: "KCSE Grade D & Above" },
  { id: "C12-POTT", code: "POTT", name: "Diploma in Perioperative Theatre Technology", school: "School of Health Sciences & Caregiver Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C12-CHD", code: "DCHD", name: "Diploma in Community Health & Development", school: "School of Health Sciences & Caregiver Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C12-HRIT", code: "DHRIT", name: "Diploma in Health Records & Information Technology", school: "School of Health Sciences & Caregiver Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / Board", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C12-NUTR", code: "DNUT", name: "Diploma in Human Nutrition & Dietetics", school: "School of Health Sciences & Caregiver Studies", level: "Diploma", duration: "2 Years", examBody: "KNDI / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C12-COUNS", code: "DCOUNS", name: "Diploma in Counselling Psychology & Mental Health", school: "School of Health Sciences & Caregiver Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C12", code: "HSS", name: "Certificate in Health Support Services (H.S.S.)", school: "School of Health Sciences & Caregiver Studies", level: "Certificate", duration: "1 Year", examBody: "TVET CDACC", kcsePrerequisite: "KCSE Grade D & Above" },
  { id: "C12-PHLEB", code: "PHLEB", name: "Certificate in Phlebotomy & Laboratory Support", school: "School of Health Sciences & Caregiver Studies", level: "Certificate", duration: "6 Months", examBody: "NITA / Internal Cert", kcsePrerequisite: "KCSE Grade D & Above" },

  // 4. School of Journalism, Media & Communication
  { id: "C9", code: "DJMC", name: "Diploma in Journalism & Mass Communication", school: "School of Journalism, Media & Communication", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / ICM / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C9-BROAD", code: "DBROAD", name: "Diploma in Broadcast Journalism (TV & Radio)", school: "School of Journalism, Media & Communication", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C9-DIGI", code: "DDIGI", name: "Diploma in Digital Media & Content Creation", school: "School of Journalism, Media & Communication", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C9-PR", code: "DPR", name: "Diploma in Public Relations & Corporate Communication", school: "School of Journalism, Media & Communication", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C9-PHOTO", code: "CPHOTO", name: "Certificate in Photojournalism, Photography & Videography", school: "School of Journalism, Media & Communication", level: "Certificate", duration: "6 Months", examBody: "NITA / Internal Cert", kcsePrerequisite: "KCSE Grade D & Above" },

  // 5. School of Hospitality, Tourism & Technical Studies
  { id: "C10", code: "DCAT", name: "Diploma in Catering & Accommodation Management", school: "School of Hospitality, Tourism & Technical Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C10-FB", code: "DFB", name: "Diploma in Food & Beverage Management", school: "School of Hospitality, Tourism & Technical Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C10-TOUR", code: "DTOUR", name: "Diploma in Tourism & Travel Management", school: "School of Hospitality, Tourism & Technical Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C11", code: "DEEE", name: "Diploma in Electrical & Electronics Engineering", school: "School of Hospitality, Tourism & Technical Studies", level: "Diploma", duration: "2 Years", examBody: "TVET CDACC / KNEC", kcsePrerequisite: "KCSE Grade C- & Above" },
  { id: "C14", code: "HAIR", name: "Certificate in Hairdressing, Cosmetology & Beauty Therapy", school: "School of Hospitality, Tourism & Technical Studies", level: "Certificate", duration: "1 Year", examBody: "NITA / TVET CDACC", kcsePrerequisite: "KCSE Grade D / Open" },
  { id: "C10-BAKE", code: "BAKE", name: "Certificate in Baking, Pastry & Culinary Arts", school: "School of Hospitality, Tourism & Technical Studies", level: "Certificate", duration: "6 Months", examBody: "NITA / Internal Cert", kcsePrerequisite: "Open to All" },
  { id: "C13", code: "ELEC", name: "Certificate in Electrical Installation & Building Technology", school: "School of Hospitality, Tourism & Technical Studies", level: "Certificate", duration: "1 Year", examBody: "NITA / TVET CDACC", kcsePrerequisite: "KCSE Grade D & Above" },

  // 6. School of Languages & International Studies
  { id: "LANG-GER", code: "GER", name: "Certificate in German Language (A1, A2, B1, B2)", school: "School of Languages & International Studies", level: "Short Course", duration: "3-6 Months", examBody: "Goethe-Institut / Eastport Cert", kcsePrerequisite: "Open to All" },
  { id: "LANG-FRE", code: "FRE", name: "Certificate in French Language", school: "School of Languages & International Studies", level: "Short Course", duration: "3-6 Months", examBody: "Alliance Française / Eastport Cert", kcsePrerequisite: "Open to All" },
  { id: "LANG-IELTS", code: "IELTS", name: "IELTS Preparation & Academic English Certification", school: "School of Languages & International Studies", level: "Short Course", duration: "2-3 Months", examBody: "British Council / IELTS", kcsePrerequisite: "Open to All" }
];

const INITIAL_CLASSES: SchoolClass[] = EASTPORT_COURSES_CATALOG.map((c, i) => ({
  id: c.id,
  name: c.name,
  academicYearId: "2026",
  classTeacherId: i % 2 === 0 ? "ST-02" : "ST-01"
}));

const INITIAL_STREAMS: ClassStream[] = [
  { id: "C8-N", classId: "C8", name: "Jan Intake - Main Campus (Kericho CBD Chai Plaza)" },
  { id: "C8-W", classId: "C8", name: "May Intake - Town Campus" },
  { id: "G7-N", classId: "G7", name: "Jan Intake - Main Campus (Kericho)" },
  { id: "G6-E", classId: "G6", name: "Sept Intake - Main Campus" },
  { id: "C9-M", classId: "C9", name: "Jan Intake - Main Campus" },
  { id: "C10-M", classId: "C10", name: "May Intake - Main Campus" },
  { id: "C11-T", classId: "C11", name: "Jan Intake - Town Campus" },
  { id: "C12-M", classId: "C12", name: "Sept Intake - Main Campus" }
];

const INITIAL_SUBJECTS: Subject[] = [
  { id: "SUB-MAT", name: "Structured Programming (C++)", code: "CS101", curriculumType: "Tertiary" },
  { id: "SUB-ENG", name: "Database Systems & SQL", code: "DB201", curriculumType: "Tertiary" },
  { id: "SUB-KIS", name: "Data Networks & Security", code: "NET102", curriculumType: "Tertiary" },
  { id: "SUB-SCI", name: "Financial Accounting Principles", code: "BUS105", curriculumType: "Tertiary" },
  { id: "SUB-SOC", name: "Academic Communication & Research", code: "ENG101", curriculumType: "Tertiary" },
  { id: "SUB-AGR", name: "Web Application Engineering", code: "WEB202", curriculumType: "Tertiary" },
  { id: "SUB-ART", name: "Discrete Mathematics & Logic", code: "MAT104", curriculumType: "Tertiary" }
];

const INITIAL_ROOMS: Classroom[] = [
  { id: "RM-101", name: "Room 101", capacity: 40 },
  { id: "RM-102", name: "Room 102", capacity: 40 },
  { id: "LAB-SCI", name: "Science Laboratory", capacity: 30 },
  { id: "LAB-COMP", name: "Computer Lab", capacity: 35 }
];

const INITIAL_STAFF: Staff[] = [
  { id: "ST-PRIN", employeeNo: "EITC/001/ST/025", fullName: "M.K.BENJAMIN", email: "BENJAMIN.MUTAI3@GMAIL.COM", phone: "0728723453", gender: Gender.MALE, type: StaffType.NON_TEACHING, departmentId: "Accounting", role: "College Principal (Head of Administration & Accounting)", dateOfJoining: "2020-01-10", status: "Active", leaveBalance: 30, salary: 220000, tscNo: "TVET-PRIN-001" },
  { id: "ST-FIN", employeeNo: "EITC/002/ST/025", fullName: "SHARON BOWEN", email: "SHARONJBOWEN@GMAIL.COM", phone: "0722144252", gender: Gender.FEMALE, type: StaffType.NON_TEACHING, departmentId: "Procurement and Supply Chain", role: "Finance And Procurement", dateOfJoining: "2021-03-15", status: "Active", leaveBalance: 25, salary: 180000, tscNo: "TVET-FIN-002" },
  { id: "ST-01", employeeNo: "EITC/009/ST/025", fullName: "Timothy Koech", email: "timkoech98@gmail.com", phone: "0718902442", gender: Gender.MALE, type: StaffType.TEACHING, departmentId: "Journalism and Media studies", role: "Course Teacher", dateOfJoining: "2020-01-10", status: "Active", leaveBalance: 24, salary: 125000, tscNo: "TVET-887412" },
  { id: "ST-02", employeeNo: "EITC/003/ST/2025", fullName: "WICKLIFFE KIGEN", email: "KCWYCLIFFE@GMAIL.COM", phone: "0797202099", gender: Gender.MALE, type: StaffType.TEACHING, departmentId: "Information Communication Technology", role: "Course Teacher", dateOfJoining: "2021-03-15", status: "Active", leaveBalance: 20, salary: 115000, tscNo: "TVET-912445" },
  { id: "ST-03", employeeNo: "EMP-202603", fullName: "Mr. David Kiprop", email: "kiprop@eastportcollege.ac.ke", phone: "+254 700 000 003", gender: Gender.MALE, type: StaffType.TEACHING, departmentId: "DEPT-ACAD", role: "Lecturer - Research & Academic English", dateOfJoining: "2019-09-01", status: "Active", leaveBalance: 22, salary: 118000, tscNo: "TVET-765123" },
  { id: "ST-04", employeeNo: "EMP-202604", fullName: "Mrs. Grace Otieno", email: "grace@eastportcollege.ac.ke", phone: "+254 700 000 004", gender: Gender.FEMALE, type: StaffType.NON_TEACHING, departmentId: "DEPT-ADMIN", role: "College Head Librarian", dateOfJoining: "2018-05-12", status: "Active", leaveBalance: 14, salary: 65000 },
  { id: "ST-05", employeeNo: "EMP-202605", fullName: "Joseph Kamau", email: "kamau@eastportcollege.ac.ke", phone: "+254 700 000 005", gender: Gender.MALE, type: StaffType.NON_TEACHING, departmentId: "DEPT-OPS", role: "Campus Shuttle Fleet Driver", dateOfJoining: "2022-02-20", status: "Active", leaveBalance: 15, salary: 45000 },
  { id: "ST-06", employeeNo: "EMP-202606", fullName: "Nurse Mercy Mugo", email: "mercy@eastportcollege.ac.ke", phone: "+254 700 000 006", gender: Gender.FEMALE, type: StaffType.NON_TEACHING, departmentId: "DEPT-HEALTH", role: "College Health Officer", dateOfJoining: "2023-01-10", status: "Active", leaveBalance: 18, salary: 58000 }
];

const INITIAL_PARENTS: Parent[] = [
  { id: "P-01", fullName: "John Kamau Kuria", email: "john.kamau@eastportcollege.ac.ke", phone: "+254 722 100 200", occupation: "Business Owner / Sponsor", address: "Kilimani Estate, Nairobi", linkedStudentIds: ["S-01", "S-03"], parentPortalLogin: "john_kamau" },
  { id: "P-02", fullName: "Faith Chepkemoi", email: "faith.chepkemoi@eastportcollege.ac.ke", phone: "+254 733 400 500", occupation: "Clinical Officer / Sponsor", address: "Kileleshwa, Nairobi", linkedStudentIds: ["S-02"], parentPortalLogin: "faith_chep" }
];

const INITIAL_STUDENTS: Student[] = [
  { id: "S-01", admissionNo: "EIC-2026-0101", fullName: "Kelvin Kuria Kamau", gender: Gender.MALE, dateOfBirth: "2004-05-14", classId: "C8", streamId: "C8-N", guardianId: "P-01", medicalInfo: { bloodGroup: "A+", allergies: ["Peanuts"], chronicConditions: "", emergencyContactName: "John Kamau Kuria", emergencyContactPhone: "+254 722 100 200" }, previousSchool: "Alliance High School", status: StudentStatus.ACTIVE, admissionDate: "2024-01-05" },
  { id: "S-02", admissionNo: "EIC-2026-0102", fullName: "Mercy Chebet Kiprop", gender: Gender.FEMALE, dateOfBirth: "2005-09-22", classId: "G7", streamId: "G7-N", guardianId: "P-02", medicalInfo: { bloodGroup: "O+", allergies: [], chronicConditions: "Asthma", emergencyContactName: "Faith Chepkemoi", emergencyContactPhone: "+254 733 400 500" }, previousSchool: "Kenya High School", status: StudentStatus.ACTIVE, admissionDate: "2025-01-10" },
  { id: "S-03", admissionNo: "EIC-2026-0103", fullName: "Joy Kuria Kamau", gender: Gender.FEMALE, dateOfBirth: "2004-11-02", classId: "G6", streamId: "G6-E", guardianId: "P-01", medicalInfo: { bloodGroup: "B-", allergies: [], chronicConditions: "", emergencyContactName: "John Kamau Kuria", emergencyContactPhone: "+254 722 100 200" }, previousSchool: "Mangu High School", status: StudentStatus.ACTIVE, admissionDate: "2024-01-08" }
];

const INITIAL_APPLICANTS: Applicant[] = [
  {
    id: "A-01",
    fullName: "Ryan Omwamba",
    gender: Gender.MALE,
    dateOfBirth: "2003-04-18",
    classApplied: "G7",
    streamApplied: "G7-N",
    guardianName: "Robert Omwamba",
    guardianPhone: "+254 799 111 222",
    guardianEmail: "robert@omwamba.com",
    interviewScore: 82,
    interviewRemarks: "Excellent transcript and KCSE prerequisite grades verified by Registrar.",
    status: "Passed",
    appliedDate: "2026-05-15",
    yearOfEntry: "Year 1",
    isTransferStudent: false,
    transcriptsAudited: true,
    transferLetterAudited: true,
    documentAttached: "KCSE_Certificate_Ryan.pdf"
  },
  {
    id: "A-02",
    fullName: "Fatuma Ali",
    gender: Gender.FEMALE,
    dateOfBirth: "2004-02-28",
    classApplied: "C8",
    streamApplied: "C8-N",
    guardianName: "Ali Mohamed",
    guardianPhone: "+254 711 000 333",
    guardianEmail: "ali@mohamed.com",
    status: "Pending",
    appliedDate: "2026-06-01",
    yearOfEntry: "Year 2",
    isTransferStudent: true,
    transcriptsAudited: true,
    transferLetterAudited: true,
    documentAttached: "Transcripts_Fatuma.pdf"
  },
  {
    id: "A-03",
    fullName: "Cynthia Wanjiku",
    gender: Gender.FEMALE,
    dateOfBirth: "2003-08-12",
    classApplied: "G7",
    streamApplied: "G7-N",
    guardianName: "Patrick Njoroge",
    guardianPhone: "+254 722 777 888",
    guardianEmail: "patrick@njoroge.com",
    status: "Interview Scheduled",
    appliedDate: "2026-06-10",
    documentAttached: "KCSE_ResultSlip_Cynthia.pdf",
    interviewDate: "2026-06-20",
    interviewerName: "Auditing Registrar Officer Madam Jane Achieng",
    subjectMarks: {
      mathematics: 0,
      english: 0,
      kiswahili: 0,
      science: 0,
      generalAptitude: 0
    }
  },
  {
    id: "A-04",
    fullName: "David Kiprotich",
    gender: Gender.MALE,
    dateOfBirth: "2002-10-05",
    classApplied: "C8",
    streamApplied: "C8-W",
    guardianName: "Willy Kiprotich",
    guardianPhone: "+254 711 333 444",
    guardianEmail: "willy@kiprotich.co.ke",
    interviewRemarks: "Did not meet college KCSE prerequisite cutoff threshold for course placement.",
    interviewScore: 42,
    status: "Failed",
    appliedDate: "2026-05-20",
    documentAttached: "AcademicTranscript_David.pdf",
    subjectMarks: {
      mathematics: 40,
      english: 45,
      kiswahili: 35,
      science: 50,
      generalAptitude: 40
    }
  },
  {
    id: "A-05",
    fullName: "Sandra Nekesa",
    gender: Gender.FEMALE,
    dateOfBirth: "2014-11-30",
    classApplied: "G6",
    streamApplied: "G6-E",
    guardianName: "Evelyne Nekesa",
    guardianPhone: "+254 705 999 000",
    guardianEmail: "evelyne@nekesa.com",
    interviewScore: 91,
    interviewRemarks: "Highly impressive mathematics and creative aptitude. Strong recommendations for instant enrollment.",
    status: "Approved",
    appliedDate: "2026-06-05",
    documentAttached: "Nekesa_Transfer_Letter.pdf",
    subjectMarks: {
      mathematics: 95,
      english: 88,
      kiswahili: 90,
      science: 92,
      generalAptitude: 90
    },
    interviewerRatings: {
      communication: 5,
      conduct: 5,
      reasoning: 5
    },
    interviewerName: "Mr. David Kiprop"
  },
  {
    id: "A-06",
    fullName: "Austin Otieno",
    gender: Gender.MALE,
    dateOfBirth: "2015-01-14",
    classApplied: "G6",
    streamApplied: "G6-E",
    guardianName: "Linet Otieno",
    guardianPhone: "+254 712 345 678",
    guardianEmail: "linet@otieno.com",
    status: "Pending",
    appliedDate: "2026-06-11",
    documentAttached: "Birth_Cert_Austin.pdf"
  },
  {
    id: "A-07",
    fullName: "Abdirahman Yusuf",
    gender: Gender.MALE,
    dateOfBirth: "2012-12-05",
    classApplied: "C8",
    streamApplied: "C8-N",
    guardianName: "Yusuf Farah",
    guardianPhone: "+254 734 567 890",
    guardianEmail: "yusuf@farah.co.ke",
    status: "Interview Scheduled",
    appliedDate: "2026-06-12",
    documentAttached: "Yusuf_Transcript.pdf",
    interviewDate: "2026-06-22",
    interviewerName: "Mr. David Kiprop",
    subjectMarks: {
      mathematics: 0,
      english: 0,
      kiswahili: 0,
      science: 0,
      generalAptitude: 0
    }
  },
  {
    id: "A-08",
    fullName: "Grace Mutanu",
    gender: Gender.FEMALE,
    dateOfBirth: "2014-07-20",
    classApplied: "G7",
    streamApplied: "G7-N",
    guardianName: "Joseph Maweu",
    guardianPhone: "+254 723 456 789",
    guardianEmail: "joseph@maweu.org",
    interviewScore: 78,
    interviewRemarks: "Strong social-emotional intelligence. Language and logical reasoning scores are well above the threshold.",
    status: "Passed",
    appliedDate: "2026-06-03",
    documentAttached: "Grace_Mutanu_Cert.pdf"
  },
  {
    id: "A-09",
    fullName: "Ethan Mwangi",
    gender: Gender.MALE,
    dateOfBirth: "2013-05-18",
    classApplied: "C8",
    streamApplied: "C8-W",
    guardianName: "Charles Mwangi",
    guardianPhone: "+254 721 888 999",
    guardianEmail: "charles@mwangi.net",
    interviewScore: 88,
    interviewRemarks: "Approved by Academic Committee. Exemplary problem solver.",
    status: "Approved",
    appliedDate: "2026-06-05",
    documentAttached: "Ethan_Results.pdf",
    subjectMarks: {
      mathematics: 90,
      english: 85,
      kiswahili: 82,
      science: 94,
      generalAptitude: 89
    },
    interviewerRatings: {
      communication: 4,
      conduct: 5,
      reasoning: 5
    },
    interviewerName: "Madam Jane Achieng"
  },
  {
    id: "A-10",
    fullName: "Purity Kawira",
    gender: Gender.FEMALE,
    dateOfBirth: "2014-09-02",
    classApplied: "G7",
    streamApplied: "G7-N",
    guardianName: "Regina Kawira",
    guardianPhone: "+254 701 222 333",
    guardianEmail: "regina@kawira.com",
    interviewScore: 85,
    interviewRemarks: "Onboarded and fully converted student registry file generated successfully.",
    status: "Converted",
    admissionNo: "MS-0110",
    appliedDate: "2026-05-28",
    documentAttached: "Purity_Dossier.pdf"
  },
  {
    id: "A-11",
    fullName: "Michael Johnson",
    gender: Gender.MALE,
    dateOfBirth: "2013-11-12",
    classApplied: "C8",
    streamApplied: "C8-N",
    guardianName: "Arthur Johnson",
    guardianPhone: "+254 702 333 444",
    guardianEmail: "arthur@johnson.com",
    interviewScore: 90,
    interviewRemarks: "Enrolled in active student registry. Outstanding sports profile.",
    status: "Converted",
    admissionNo: "MS-0111",
    appliedDate: "2026-05-29",
    documentAttached: "Michael_Docs.pdf"
  },
  {
    id: "A-12",
    fullName: "Amina Farah",
    gender: Gender.FEMALE,
    dateOfBirth: "2015-03-24",
    classApplied: "G6",
    streamApplied: "G6-E",
    guardianName: "Farah Hussein",
    guardianPhone: "+254 703 444 555",
    guardianEmail: "farah@hussein.com",
    interviewScore: 87,
    interviewRemarks: "Converted and enrolled. Transitioned successfully to the directory.",
    status: "Converted",
    admissionNo: "MS-0112",
    appliedDate: "2026-06-02",
    documentAttached: "Amina_Farah.pdf"
  }
];

const INITIAL_TEACHER_SUBJECTS: TeacherSubjectAllocation[] = [
  { id: "TS-1", staffId: "ST-01", classId: "C8", streamId: "C8-N", subjectId: "SUB-MAT" },
  { id: "TS-2", staffId: "ST-01", classId: "C8", streamId: "C8-W", subjectId: "SUB-MAT" },
  { id: "TS-3", staffId: "ST-02", classId: "C8", streamId: "C8-N", subjectId: "SUB-KIS" },
  { id: "TS-4", staffId: "ST-03", classId: "C8", streamId: "C8-N", subjectId: "SUB-ENG" },
  { id: "TS-5", staffId: "ST-01", classId: "G7", streamId: "G7-N", subjectId: "SUB-SCI" },
  { id: "TS-6", staffId: "ST-02", classId: "G7", streamId: "G7-N", subjectId: "SUB-ART" },
  { id: "TS-7", staffId: "ST-03", classId: "G6", streamId: "G6-E", subjectId: "SUB-SOC" }
];

// ==========================================
// TIMETABLE SPECIFIC DATA (CRITICAL TASK)
// ==========================================

const INITIAL_PERIODS: TimetablePeriod[] = [
  { id: "P1", name: "Period 1", startTime: "08:00", endTime: "08:45", isBreak: false, isLunch: false, isSpecial: false },
  { id: "P2", name: "Period 2", startTime: "08:45", endTime: "09:30", isBreak: false, isLunch: false, isSpecial: false },
  { id: "P3", name: "Period 3", startTime: "09:30", endTime: "10:15", isBreak: false, isLunch: false, isSpecial: false },
  { id: "BREAK", name: "Break Time", startTime: "10:15", endTime: "10:45", isBreak: true, isLunch: false, isSpecial: false },
  { id: "P4", name: "Period 4", startTime: "10:45", endTime: "11:30", isBreak: false, isLunch: false, isSpecial: false },
  { id: "P5", name: "Period 5", startTime: "11:30", endTime: "12:15", isBreak: false, isLunch: false, isSpecial: false },
  { id: "P6", name: "Period 6", startTime: "12:15", endTime: "13:00", isBreak: false, isLunch: false, isSpecial: false },
  { id: "LUNCH", name: "Lunch Break", startTime: "13:00", endTime: "14:00", isBreak: false, isLunch: true, isSpecial: false },
  { id: "P7", name: "Period 7", startTime: "14:00", endTime: "14:45", isBreak: false, isLunch: false, isSpecial: false },
  { id: "P8", name: "Period 8", startTime: "14:45", endTime: "15:30", isBreak: false, isLunch: false, isSpecial: false },
  { id: "SPECIAL", name: "Assembly / Clubs", startTime: "15:30", endTime: "16:15", isBreak: false, isLunch: false, isSpecial: true }
];

export const INITIAL_DAYS: TimetableDay[] = [
  { id: "MON", name: "Monday" },
  { id: "TUE", name: "Tuesday" },
  { id: "WED", name: "Wednesday" },
  { id: "THU", name: "Thursday" },
  { id: "FRI", name: "Friday" },
  { id: "SAT", name: "Saturday" },
  { id: "SUN", name: "Sunday" }
];

// Initial pre-allocated lessons (entries) - Seeding clean entries that have no conflict
const INITIAL_TIMETABLE_ENTRIES: TimetableEntry[] = [
  // Class 8 North: MON Period 1 - Maths with Mr. Mwangi (ST-01), Room 101
  { id: "TE-01", classId: "C8", streamId: "C8-N", subjectId: "SUB-MAT", staffId: "ST-01", roomId: "RM-101", dayId: "MON", periodId: "P1", isDraft: false, published: true },
  // Class 8 North: MON Period 2 - Kiswahili with Madam Jane (ST-02), Room 101
  { id: "TE-02", classId: "C8", streamId: "C8-N", subjectId: "SUB-KIS", staffId: "ST-02", roomId: "RM-101", dayId: "MON", periodId: "P2", isDraft: false, published: true },
  // Class 8 North: MON Period 3 - English with Mr. Kiprop (ST-03), Room 101
  { id: "TE-03", classId: "C8", streamId: "C8-N", subjectId: "SUB-ENG", staffId: "ST-03", roomId: "RM-101", dayId: "MON", periodId: "P3", isDraft: false, published: true },

  // Class 8 West: MON Period 1 - Science (no conflict)
  { id: "TE-04", classId: "C8", streamId: "C8-W", subjectId: "SUB-SCI", staffId: "ST-03", roomId: "RM-102", dayId: "MON", periodId: "P1", isDraft: false, published: true },
  // Class 8 West: MON Period 2 - Maths with Mr. Mwangi (no conflict)
  { id: "TE-05", classId: "C8", streamId: "C8-W", subjectId: "SUB-MAT", staffId: "ST-01", roomId: "RM-102", dayId: "MON", periodId: "P2", isDraft: false, published: true },

  // Midweek Schedule
  { id: "TE-06", classId: "C8", streamId: "C8-N", subjectId: "SUB-MAT", staffId: "ST-01", roomId: "RM-101", dayId: "WED", periodId: "P1", isDraft: false, published: true },
  { id: "TE-07", classId: "C8", streamId: "C8-N", subjectId: "SUB-SCI", staffId: "ST-01", roomId: "LAB-SCI", dayId: "WED", periodId: "P4", isDraft: false, published: true }, // Lab allocation!
  { id: "TE-08", classId: "G7", streamId: "G7-N", subjectId: "SUB-ART", staffId: "ST-02", roomId: "LAB-COMP", dayId: "THU", periodId: "P5", isDraft: false, published: true }
];

const INITIAL_TEACHER_WORKLOAD: TeacherWorkload[] = [
  { id: "WL-01", staffId: "ST-01", maxLessonsPerWeek: 25, currentAppliedLessons: 12 },
  { id: "WL-02", staffId: "ST-02", maxLessonsPerWeek: 22, currentAppliedLessons: 10 },
  { id: "WL-03", staffId: "ST-03", maxLessonsPerWeek: 24, currentAppliedLessons: 14 }
];

const INITIAL_SUBJECT_REQUIREMENTS: SubjectLessonRequirement[] = [
  { id: "REQ-1", classId: "C8", subjectId: "SUB-MAT", lessonsPerWeek: 6, isDoubleLesson: true },
  { id: "REQ-2", classId: "C8", subjectId: "SUB-ENG", lessonsPerWeek: 5 },
  { id: "REQ-3", classId: "C8", subjectId: "SUB-KIS", lessonsPerWeek: 5 },
  { id: "REQ-4", classId: "C8", subjectId: "SUB-SCI", lessonsPerWeek: 4 },
  { id: "REQ-5", classId: "G7", subjectId: "SUB-ART", lessonsPerWeek: 3 }
];

const INITIAL_SUBSTITUTES: SubstituteLesson[] = [
  { id: "SUBST-1", originalEntryId: "TE-01", date: "2026-06-15", originalTeacherId: "ST-01", substituteTeacherId: "ST-03", reason: "Mwalimu Mwangi attending County Education Seminar", status: "Approved", notified: true }
];

// ==========================================
// OTHER APP REQUISITE MODULE DATA
// ==========================================

const INITIAL_STAFF_ATTENDANCE: StaffAttendance[] = [
  { id: "SA-01", staffId: "ST-01", date: "2026-06-12", status: "Present", checkInTime: "07:44" },
  { id: "SA-02", staffId: "ST-02", date: "2026-06-12", status: "Present", checkInTime: "07:51" },
  { id: "SA-03", staffId: "ST-03", date: "2026-06-12", status: "Present", checkInTime: "07:38" },
  { id: "SA-04", staffId: "ST-04", date: "2026-06-12", status: "Present", checkInTime: "08:12" },
  { id: "SA-05", staffId: "ST-05", date: "2026-06-12", status: "Present", checkInTime: "06:50" },
  { id: "SA-06", staffId: "ST-06", date: "2026-06-12", status: "Late", checkInTime: "08:05", remarks: "Nairobi traffic delay" }
];

const INITIAL_STUDENT_ATTENDANCE: StudentClassAttendance[] = [
  // 3 students marked for the current day
  { id: "SATT-01", studentId: "S-01", classId: "C8", streamId: "C8-N", date: "2026-06-12", status: "Present", smsSent: false },
  { id: "SATT-02", studentId: "S-02", classId: "G7", streamId: "G7-N", date: "2026-06-12", status: "Present", smsSent: false },
  { id: "SATT-03", studentId: "S-03", classId: "G6", streamId: "G6-E", date: "2026-06-12", status: "Absent", remarks: "Malaria, resting at home", smsSent: true }
];

const INITIAL_EXAMS: Exam[] = [
  { id: "EX-01", name: "Semester 1 Mid-Semester Examination", termId: "Y2026-T1", academicYearId: "2026", examDate: "2026-02-15", gradingType: "Tertiary" },
  { id: "EX-02", name: "Semester 1 Final Examination Series", termId: "Y2026-T1", academicYearId: "2026", examDate: "2026-04-03", gradingType: "Tertiary" },
  { id: "EX-CIE-01", name: "National TVETA Practical Modular Series", termId: "Y2026-T1", academicYearId: "2026", examDate: "2026-03-25", gradingType: "Tertiary" }
];

// Exam Marks scale (Grade scales)
const INITIAL_GRADING_SCALES: GradeScale[] = [
  { id: "G-A", grade: "A", minMark: 80, maxMark: 100, points: 12, remarks: "Excellent performance" },
  { id: "G-B", grade: "B", minMark: 65, maxMark: 79, points: 10, remarks: "Very Good" },
  { id: "G-C", grade: "C", minMark: 50, maxMark: 64, points: 8, remarks: "Good, can do better" },
  { id: "G-D", grade: "D", minMark: 35, maxMark: 49, points: 5, remarks: "Below average" },
  { id: "G-E", grade: "E", minMark: 0, maxMark: 34, points: 2, remarks: "Weak, support needed" }
];

const INITIAL_EXAM_MARKS: ExamMark[] = [
  // S-01 (Kelvin Kuria Kamau) - EX-01 (Term 1 Mid-Term)
  { id: "M-S01-EX01-MAT", examId: "EX-01", studentId: "S-01", subjectId: "SUB-MAT", marksObtained: 85, remarks: "Outstanding understanding of algebraic concepts." },
  { id: "M-S01-EX01-ENG", examId: "EX-01", studentId: "S-01", subjectId: "SUB-ENG", marksObtained: 78, remarks: "Very good creative writing and comprehension." },
  { id: "M-S01-EX01-KIS", examId: "EX-01", studentId: "S-01", subjectId: "SUB-KIS", marksObtained: 72, remarks: "Good grammar skills, keep practicing." },
  { id: "M-S01-EX01-SCI", examId: "EX-01", studentId: "S-01", subjectId: "SUB-SCI", marksObtained: 80, remarks: "Excellent in science experiment reports." },
  { id: "M-S01-EX01-SOC", examId: "EX-01", studentId: "S-01", subjectId: "SUB-SOC", marksObtained: 75, remarks: "Strong logical historical facts recollection." },
  { id: "M-S01-EX01-AGR", examId: "EX-01", studentId: "S-01", subjectId: "SUB-AGR", marksObtained: 82, remarks: "Great project on soil erosion prevention." },
  { id: "M-S01-EX01-ART", examId: "EX-01", studentId: "S-01", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Superb painting & color blending." },

  // S-01 (Kelvin Kuria Kamau) - EX-02 (Term 1 End-Term Assessment)
  { id: "M-S01-EX02-MAT", examId: "EX-02", studentId: "S-01", subjectId: "SUB-MAT", marksObtained: 89, remarks: "Brilliant growth. Perfect scores in arithmetic." },
  { id: "M-S01-EX02-ENG", examId: "EX-02", studentId: "S-01", subjectId: "SUB-ENG", marksObtained: 81, remarks: "Expressive essay and flawless reading flow." },
  { id: "M-S01-EX02-KIS", examId: "EX-02", studentId: "S-01", subjectId: "SUB-KIS", marksObtained: 76, remarks: "Improved writing skills and Swahili structure." },
  { id: "M-S01-EX02-SCI", examId: "EX-02", studentId: "S-01", subjectId: "SUB-SCI", marksObtained: 84, remarks: "Great analytical skills in biology topics." },
  { id: "M-S01-EX02-SOC", examId: "EX-02", studentId: "S-01", subjectId: "SUB-SOC", marksObtained: 79, remarks: "Active class participator. Keep it up." },
  { id: "M-S01-EX02-AGR", examId: "EX-02", studentId: "S-01", subjectId: "SUB-AGR", marksObtained: 85, remarks: "Demonstrated excellent skills in practicals." },
  { id: "M-S01-EX02-ART", examId: "EX-02", studentId: "S-01", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Creative sculpting project design." },

  // S-02 (Mercy Chebet Kiprop) - EX-01
  { id: "M-S02-EX01-MAT", examId: "EX-01", studentId: "S-02", subjectId: "SUB-MAT", marksObtained: 64, remarks: "Understands formulas, needs more practice speed." },
  { id: "M-S02-EX01-ENG", examId: "EX-01", studentId: "S-02", subjectId: "SUB-ENG", marksObtained: 75, remarks: "Fluent speaker and very imaginative stories." },
  { id: "M-S02-EX01-KIS", examId: "EX-01", studentId: "S-02", subjectId: "SUB-KIS", marksObtained: 68, remarks: "Steady progress, continues to improve Swahili." },
  { id: "M-S02-EX01-SCI", examId: "EX-01", studentId: "S-02", subjectId: "SUB-SCI", marksObtained: 70, remarks: "Well detailed physics project notes." },
  { id: "M-S02-EX01-SOC", examId: "EX-01", studentId: "S-02", subjectId: "SUB-SOC", marksObtained: 66, remarks: "Good conceptualization of Kenyan geography." },
  { id: "M-S02-EX01-AGR", examId: "EX-01", studentId: "S-02", subjectId: "SUB-AGR", marksObtained: 71, remarks: "Very active in garden clearing sessions." },
  { id: "M-S02-EX01-ART", examId: "EX-01", studentId: "S-02", subjectId: "SUB-ART", marksObtained: 3, rubricValue: "Meeting Expectation", remarks: "Great eye for color composition." },

  // S-02 (Mercy Chebet Kiprop) - EX-02
  { id: "M-S02-EX02-MAT", examId: "EX-02", studentId: "S-02", subjectId: "SUB-MAT", marksObtained: 70, remarks: "Good improvement in decimal equations." },
  { id: "M-S02-EX02-ENG", examId: "EX-02", studentId: "S-02", subjectId: "SUB-ENG", marksObtained: 79, remarks: "Top-tier vocabulary use. Keep rising." },
  { id: "M-S02-EX02-KIS", examId: "EX-02", studentId: "S-02", subjectId: "SUB-KIS", marksObtained: 72, remarks: "Commendable effort in Swahili sentence structuring." },
  { id: "M-S02-EX02-SCI", examId: "EX-02", studentId: "S-02", subjectId: "SUB-SCI", marksObtained: 74, remarks: "Shows deep interest in respiratory systems." },
  { id: "M-S02-EX02-SOC", examId: "EX-02", studentId: "S-02", subjectId: "SUB-SOC", marksObtained: 71, remarks: "Engages intelligently in class debates." },
  { id: "M-S02-EX02-AGR", examId: "EX-02", studentId: "S-02", subjectId: "SUB-AGR", marksObtained: 75, remarks: "Consistently completes agricultural diaries." },
  { id: "M-S02-EX02-ART", examId: "EX-02", studentId: "S-02", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Innovative fabric printing pattern." },

  // S-03 (Joy Kuria Kamau) - EX-01
  { id: "M-S03-EX01-MAT", examId: "EX-01", studentId: "S-03", subjectId: "SUB-MAT", marksObtained: 79, remarks: "Incredible quick problem solver." },
  { id: "M-S03-EX01-ENG", examId: "EX-01", studentId: "S-03", subjectId: "SUB-ENG", marksObtained: 83, remarks: "Exceptional grammar accuracy. Outstanding." },
  { id: "M-S03-EX01-KIS", examId: "EX-01", studentId: "S-03", subjectId: "SUB-KIS", marksObtained: 81, remarks: "A natural orator with fantastic Swahili speech." },
  { id: "M-S03-EX01-SCI", examId: "EX-01", studentId: "S-03", subjectId: "SUB-SCI", marksObtained: 78, remarks: "Curious nature, asks excellent science questions." },
  { id: "M-S03-EX01-SOC", examId: "EX-01", studentId: "S-03", subjectId: "SUB-SOC", marksObtained: 80, remarks: "Superb knowledge of historical figures." },
  { id: "M-S03-EX01-AGR", examId: "EX-01", studentId: "S-03", subjectId: "SUB-AGR", marksObtained: 84, remarks: "Very helpful in managing tools shelf." },
  { id: "M-S03-EX01-ART", examId: "EX-01", studentId: "S-03", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Extremely tidy work in calligraphy." },

  // S-03 (Joy Kuria Kamau) - EX-02
  { id: "M-S03-EX02-MAT", examId: "EX-02", studentId: "S-03", subjectId: "SUB-MAT", marksObtained: 83, remarks: "Excellent grade. Strong logical deductions." },
  { id: "M-S03-EX02-ENG", examId: "EX-02", studentId: "S-03", subjectId: "SUB-ENG", marksObtained: 88, remarks: "Absolute star. Superlative reading comprehension." },
  { id: "M-S03-EX02-KIS", examId: "EX-02", studentId: "S-03", subjectId: "SUB-KIS", marksObtained: 85, remarks: "Wonderful flow and rich vocabulary." },
  { id: "M-S03-EX02-SCI", examId: "EX-02", studentId: "S-03", subjectId: "SUB-SCI", marksObtained: 82, remarks: "Accurate drawing of biological specimens." },
  { id: "M-S03-EX02-SOC", examId: "EX-02", studentId: "S-03", subjectId: "SUB-SOC", marksObtained: 84, remarks: "Highly skilled in maps interpretation." },
  { id: "M-S03-EX02-AGR", examId: "EX-02", studentId: "S-03", subjectId: "SUB-AGR", marksObtained: 89, remarks: "Exceptional presentation on compost making." },
  { id: "M-S03-EX02-ART", examId: "EX-02", studentId: "S-03", subjectId: "SUB-ART", marksObtained: 4, rubricValue: "Exceeding Expectation", remarks: "Marvelous origami modeling skill." },

  // Cambridge IGCSE Series Marks (EX-CIE-01)
  { id: "M-S01-CIE-MAT", examId: "EX-CIE-01", studentId: "S-01", subjectId: "SUB-CIE-MAT", marksObtained: 92, remarks: "Outstanding problem-solving logic. Grade A* achieved." },
  { id: "M-S01-CIE-ENG", examId: "EX-CIE-01", studentId: "S-01", subjectId: "SUB-CIE-ENG", marksObtained: 86, remarks: "Fluent analysis of literature texts. Grade A." },
  { id: "M-S01-CIE-PHY", examId: "EX-CIE-01", studentId: "S-01", subjectId: "SUB-CIE-PHY", marksObtained: 88, remarks: "Great experimental report accuracy. Grade A." },
  { id: "M-S01-CIE-CHM", examId: "EX-CIE-01", studentId: "S-01", subjectId: "SUB-CIE-CHM", marksObtained: 82, remarks: "Strong organic chemistry understanding. Grade A." },
  { id: "M-S01-CIE-BIO", examId: "EX-CIE-01", studentId: "S-01", subjectId: "SUB-CIE-BIO", marksObtained: 91, remarks: "Exceptional cell biology diagrams. Grade A*." },
  { id: "M-S01-CIE-ICT", examId: "EX-CIE-01", studentId: "S-01", subjectId: "SUB-CIE-ICT", marksObtained: 85, remarks: "Solid programming & algorithm design. Grade A." },

  { id: "M-S02-CIE-MAT", examId: "EX-CIE-01", studentId: "S-02", subjectId: "SUB-CIE-MAT", marksObtained: 74, remarks: "Very good understanding of trigonometry. Grade B." },
  { id: "M-S02-CIE-ENG", examId: "EX-CIE-01", studentId: "S-02", subjectId: "SUB-CIE-ENG", marksObtained: 81, remarks: "High linguistic vocabulary expression. Grade A." },
  { id: "M-S02-CIE-PHY", examId: "EX-CIE-01", studentId: "S-02", subjectId: "SUB-CIE-PHY", marksObtained: 68, remarks: "Clear understanding of wave properties. Grade C." },
  { id: "M-S02-CIE-CHM", examId: "EX-CIE-01", studentId: "S-02", subjectId: "SUB-CIE-CHM", marksObtained: 75, remarks: "Accurate stoichiometric calculations. Grade B." },

  { id: "M-S03-CIE-MAT", examId: "EX-CIE-01", studentId: "S-03", subjectId: "SUB-CIE-MAT", marksObtained: 88, remarks: "Brilliant execution of calculus & geometry. Grade A." },
  { id: "M-S03-CIE-ENG", examId: "EX-CIE-01", studentId: "S-03", subjectId: "SUB-CIE-ENG", marksObtained: 94, remarks: "Distinction standard essay composition. Grade A*." },
  { id: "M-S03-CIE-BIO", examId: "EX-CIE-01", studentId: "S-03", subjectId: "SUB-CIE-BIO", marksObtained: 90, remarks: "Top score in genetics & evolution paper. Grade A*." }
];

// ==========================================
// FEES & FINANCE DATA
// ==========================================

const INITIAL_FEE_CATEGORIES: FeeCategory[] = [
  { id: "FC-TUI", name: "Tuition Fees", defaultAmount: 15000 },
  { id: "FC-DEV", name: "Development Fund", defaultAmount: 2000 },
  { id: "FC-LUN", name: "Lunch/Cafeteria", defaultAmount: 4500 },
  { id: "FC-TRA", name: "School Bus Transport", defaultAmount: 6000 },
  { id: "FC-BRD", name: "Boarding Fee", defaultAmount: 12000 }
];

const INITIAL_FEE_STRUCTURES: FeeStructure[] = [
  {
    id: "FS-C8",
    classId: "C8",
    termId: "Y2026-T1",
    categoryAmounts: [
      { categoryId: "FC-TUI", amount: 15000 },
      { categoryId: "FC-DEV", amount: 2000 },
      { categoryId: "FC-LUN", amount: 4500 }
    ],
    totalAmount: 21500
  },
  {
    id: "FS-G7",
    classId: "G7",
    termId: "Y2026-T1",
    categoryAmounts: [
      { categoryId: "FC-TUI", amount: 15000 },
      { categoryId: "FC-DEV", amount: 2000 },
      { categoryId: "FC-TRA", amount: 6000 }
    ],
    totalAmount: 23000
  }
];

const INITIAL_FEE_BILLS: StudentFeeBill[] = [
  { id: "FB-01", studentId: "S-01", termId: "Y2026-T1", totalBilled: 21500, discount: 1500, scholarship: 0, discountReason: "Sibling discount", paidAmount: 20000, balance: 0 },
  { id: "FB-02", studentId: "S-02", termId: "Y2026-T1", totalBilled: 23000, discount: 0, scholarship: 10000, discountReason: "Academic Talent Scholarship", paidAmount: 5000, balance: 8000 },
  { id: "FB-03", studentId: "S-03", termId: "Y2026-T1", totalBilled: 21500, discount: 1500, scholarship: 0, discountReason: "Sibling discount", paidAmount: 10000, balance: 10000 }
];

const INITIAL_RECEIPTS: FeeReceipt[] = [
  { id: "FR-01", studentId: "S-01", billId: "FB-01", amountPaid: 15000, paymentMethod: "M-Pesa", referenceNo: "RFF91XN892", date: "2026-01-10", receivedBy: "Bursar Nancy" },
  { id: "FR-02", studentId: "S-01", billId: "FB-01", amountPaid: 5000, paymentMethod: "Bank Transfer", referenceNo: "KCB-DEP-77382", date: "2026-01-22", receivedBy: "Bursar Nancy" },
  { id: "FR-03", studentId: "S-02", billId: "FB-02", amountPaid: 5000, paymentMethod: "M-Pesa", referenceNo: "QLD18JK499", date: "2026-01-12", receivedBy: "Bursar Nancy" },
  { id: "FR-04", studentId: "S-03", billId: "FB-03", amountPaid: 10000, paymentMethod: "Bank Transfer", referenceNo: "EQ-DEP-11002", date: "2026-01-15", receivedBy: "Bursar Nancy" }
];

const INITIAL_EXPENSES: SchoolExpense[] = [
  { id: "EXP-01", category: "Kitchen & Groceries", amount: 12500, date: "2026-06-08", description: "Purchased cabbages, rice and potatoes from Limuru supplier", approvedBy: "Head Teacher Mwangi" },
  { id: "EXP-02", category: "Bus Maintenance", amount: 8700, date: "2026-06-10", description: "Brake pad replacement and oil service for KBX 093J", approvedBy: "Administrator Kamau" }
];

// ==========================================
// REMAINING COMPLEMENTARY MODULE DATA
// ==========================================

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  { id: "ANN-01", title: "Semester Break & Registration Guidelines", content: "Campus will break for mid-semester recess on Friday 20th Feb at 12:00 PM. Online portal registration for Semester 2 modules opens next week.", recipientType: "All", date: "2026-02-12", author: "Academic Registrar" },
  { id: "ANN-02", title: "Faculty Course Syllabus Review", content: "All Department Heads and Lecturers to assemble in Main Conference Room tomorrow at 4:00 PM for modular curriculum progression mapping.", recipientType: "Teachers", date: "2026-06-12", author: "Dean of Academics" }
];

const INITIAL_DMS: DirectMessage[] = [
  { id: "DM-1", senderId: "ST-01", senderName: "Mwalimu Mwangi", recipientId: "P-01", recipientName: "John Kamau Kuria", subject: "Kelvin's Programming Assessment Performance", content: "Dear Sponsor, Kelvin scored 85% in C++ Structured Programming. His coursework submissions have been outstanding.", date: "2026-06-10 14:22:00", isRead: true },
  { id: "DM-2", senderId: "P-02", senderName: "Faith Chepkemoi", recipientId: "ST-06", recipientName: "Nurse Mercy Mugo", subject: "Asthma Inhaler Notification", content: "Dear Nurse Mercy, Mercy Chebet's inhaler has refills left. Please keep it logged at the campus health center.", date: "2026-06-12 09:12:00", isRead: false }
];

const INITIAL_BOOKS: Book[] = [
  { id: "BK-01", title: "Structured Programming & C++ Architecture", author: "Bjarne Stroustrup", isbn: "978-0321563", category: "Computer Science", totalCopies: 45, availableCopies: 42, locationRack: "CS-Rack 1" },
  { id: "BK-02", title: "Database Systems: Design, Implementation & Management", author: "Carlos Coronel", isbn: "978-1285186", category: "Information Technology", totalCopies: 40, availableCopies: 39, locationRack: "IT-Rack 2" },
  { id: "BK-03", title: "Financial Accounting & Managerial Reporting", author: "Jerry Weygandt", isbn: "978-1118334", category: "Business Administration", totalCopies: 35, availableCopies: 35, locationRack: "BUS-Rack 3" }
];

const INITIAL_BOOK_ISSUES: BookIssue[] = [
  { id: "BI-01", bookId: "BK-01", borrowerType: "Student", borrowerId: "S-01", borrowerName: "Kelvin Kuria Kamau", issueDate: "2026-06-01", dueDate: "2026-06-15", fineAmount: 0, status: "Issued" },
  { id: "BI-02", bookId: "BK-02", borrowerType: "Student", borrowerId: "S-02", borrowerName: "Mercy Chebet Kiprop", issueDate: "2026-05-10", returnDate: "2026-05-24", dueDate: "2026-05-24", fineAmount: 0, status: "Returned" }
];

const INITIAL_ASSETS: SchoolAsset[] = [
  { id: "AST-01", name: "Lenovo ThinkCentre Core i5 Desktop", category: "Computers", quantity: 45, onHandQuantity: 42, status: "Operational", purchasedDate: "2024-01-15", supplier: "Copy Cat Ltd" },
  { id: "AST-02", name: "Isuzu 33-Seater School Bus (KBX 093J)", category: "Vehicles", quantity: 1, onHandQuantity: 1, status: "Operational", purchasedDate: "2022-05-20", supplier: "Isuzu East Africa", assignedTo: "Joseph Kamau (Driver)" },
  { id: "AST-03", name: "Epson Interactive Projector Model L-X100", category: "Equipment", quantity: 8, onHandQuantity: 6, status: "Under Maintenance", purchasedDate: "2025-02-12", supplier: "Text Book Centre" },
  { id: "AST-04", name: "Ergonomic Student Wooden Desk & Chair Combo", category: "Property", quantity: 250, onHandQuantity: 245, status: "Operational", purchasedDate: "2023-08-10", supplier: "Nairobi Furniture Mart" },
  { id: "AST-05", name: "Chemistry Digital Microscope & Optics Set", category: "Lab Assets", quantity: 25, onHandQuantity: 25, status: "Operational", purchasedDate: "2024-11-05", supplier: "Science World Kenya" },
  { id: "AST-06", name: "Dining Hall Wooden Benches & Long Tables", category: "Property", quantity: 60, onHandQuantity: 58, status: "Operational", purchasedDate: "2023-01-20", supplier: "Rift Valley Joinery" },
  { id: "AST-07", name: "Clinic First Aid & Emergency Oxygen Kit", category: "Equipment", quantity: 10, onHandQuantity: 10, status: "Operational", purchasedDate: "2025-03-01", supplier: "AAR Medical Supplies" },
  { id: "AST-08", name: "Staff Room Executive Swivel Armchairs", category: "Property", quantity: 35, onHandQuantity: 32, status: "Operational", purchasedDate: "2024-06-18", supplier: "Office Mart Kenya" }
];

const INITIAL_VEHICLES: TransportVehicle[] = [
  { id: "VH-1", plateNumber: "KBX 093J", model: "Isuzu FRR 33-Seater", capacity: 33, driverId: "ST-05" }
];

const INITIAL_ROUTES: TransportRoute[] = [
  { id: "RT-01", name: "Route A - Westlands & Highridge", routeStops: ["School Gate", "Highridge Shopping Center", "Mpaka Rd", "Peponi Rd"], feeAmount: 6000 },
  { id: "RT-02", name: "Route B - Kilimani & Kileleshwa", routeStops: ["School Gate", "Prestige Plaza", "Yaya Center", "Dennis Pritt Rd"], feeAmount: 7000 }
];

const INITIAL_STUDENT_TRANSPORT: StudentTransportAssignment[] = [
  { id: "TSA-1", studentId: "S-02", routeId: "RT-02", pickupPoint: "Yaya Center Stopover" }
];

const INITIAL_DORMS: Dormitory[] = [
  { id: "DM-B1", name: "Mount Kenya Boys Dormitory", genderAllowed: "Boys", wardenName: "Mr. Kiprop", capacity: 20 },
  { id: "DM-G1", name: "Aberdare Girls Dormitory", genderAllowed: "Girls", wardenName: "Mrs. Grace Otieno", capacity: 20 }
];

const INITIAL_BEDS: DormBed[] = [
  { id: "BD-01", dormId: "DM-B1", roomNumber: "Room A1", bedNumber: "Bunk-1 Top", isOccupied: true, occupiedByStudentId: "S-01" },
  { id: "BD-02", dormId: "DM-B1", roomNumber: "Room A1", bedNumber: "Bunk-1 Bottom", isOccupied: false },
  { id: "BD-03", dormId: "DM-G1", roomNumber: "Room B3", bedNumber: "Bunk-2 Top", isOccupied: true, occupiedByStudentId: "S-02" }
];

const INITIAL_DISCIPLINE: DisciplineIncident[] = [
  { id: "DI-01", studentId: "S-01", date: "2026-06-05", severity: "Medium", incidentDescription: "Found with non-academic comic books during the science practical lesson.", actionTaken: "Comic book confiscated. Student asked to clean the lab during lunch hour and warned.", parentNotified: true, notifiedDate: "2026-06-05", status: "Resolved" }
];

const INITIAL_CLINIC: ClinicVisit[] = [
  { id: "CV-01", studentId: "S-02", visitDate: "2026-06-11", symptoms: "Nausea and slight fever", diagnosis: "Mild food poisoning / dehydration", treatment: "Given paracetamol and rehydration salts. Asked to rest in the ward for 2 hours.", temperature: "37.8 C", emergencyContactNotified: true, referredToHospital: false }
];

export const INITIAL_MEALS: MealPlan[] = [
  { id: "MP-1", dayOfWeek: "Monday", breakfast: "Chai & Sweet potatoes", lunch: "Githeri (Maize & Beans) with Spinach", dinner: "Ugali, Beef & Sukumawiki" },
  { id: "MP-2", dayOfWeek: "Tuesday", breakfast: "Porridge & Boiled eggs", lunch: "Rice & Beans with Cabbage", dinner: "Rice, Ndengu (Mung Beans) & Stew" },
  { id: "MP-3", dayOfWeek: "Wednesday", breakfast: "Chai & Bread with Jam", lunch: "Ugali & Sukumawiki with Eggs", dinner: "Ugali, Chicken Stew & Sukuma" },
  { id: "MP-4", dayOfWeek: "Thursday", breakfast: "Chai & Mandazi", lunch: "Mashed Potatoes with Peas", dinner: "Ugali, Beef Stew & Cabbage" },
  { id: "MP-5", dayOfWeek: "Friday", breakfast: "Cocoa & Arrowroot", lunch: "Pilau (Beef Pilau) with Kachumbari", dinner: "Chapati & Ndengu Stew" },
  { id: "MP-6", dayOfWeek: "Saturday", breakfast: "Tea & Fried Eggs with Pancakes", lunch: "Githeri Special & Avocado", dinner: "Ugali, Fried Fish & Greens" },
  { id: "MP-7", dayOfWeek: "Sunday", breakfast: "Mandazi & Spiced Milk Tea", lunch: "Chicken Rice Pilau & Fresh Juice", dinner: "Chapati, Beef Stew & Cabbage" }
];

const INITIAL_MEAL_SUBS: StudentMealSubscription[] = [
  { id: "MSUB-01", studentId: "S-01", planType: "Full Boarding", hasAllergies: true, allergyDetails: "Peanuts (anaphylactic trigger)" },
  { id: "MSUB-02", studentId: "S-02", planType: "Lunch Only", hasAllergies: false }
];

const INITIAL_FILES: SchoolFile[] = [
  { id: "F-01", name: "Kelvin_Kuria_Academic_Transcript_2025.pdf", type: "Academic Transcript", relatedToType: "Student", relatedId: "S-01", uploadDate: "2025-11-28", fileSize: "1.2 MB", uploaderName: "Dean of Academics" },
  { id: "F-02", name: "Staff_Code_Of_Conduct_Policy.pdf", type: "Admission Info", relatedToType: "General", uploadDate: "2026-01-02", fileSize: "480 KB", uploaderName: "Admin Assistant" }
];

const INITIAL_AUDIT_LOGS: SystemAuditLog[] = [
  { id: "LOG-01", timestamp: "2026-06-13 08:30:15", user: "Principal Admin", role: "Admin", action: "Approved transfer of Kelvin Kuria to West dormitory", module: "Hostel / Boarding", ipAddress: "192.168.1.10" },
  { id: "LOG-02", timestamp: "2026-06-13 08:31:04", user: "Teacher Mwangi", role: "Teacher", action: "Created Timetable Lesson for Class 8 Wednesday Period 4", module: "Timetabling", ipAddress: "192.168.1.20" }
];

const INITIAL_ASSIGNMENTS: Assignment[] = [
  {
    id: "ASM-01",
    title: "Mathematics Homework 1 - Fractions",
    description: "Solve all question exercises on Chapter 3 page 15-18. Complete in your main exercise book.",
    subjectId: "SB-MAT",
    subjectName: "Mathematics",
    classId: "C8",
    className: "Class 8",
    dueDate: "2026-06-20",
    maxPoints: 20,
    assignedByStaffId: "ST-01",
    assignedByStaffName: "Teacher James Mwangi",
    dateCreated: "2026-06-12",
    submissionsCount: 1
  },
  {
    id: "ASM-02",
    title: "English Essay - My Holiday Experience",
    description: "Write an elegant composition of at least 250 words about how you spent your last vacation. Focus on correct grammar and vocabulary.",
    subjectId: "SB-ENG",
    subjectName: "English Grammar",
    classId: "G7",
    className: "B.Sc Information Technology - Yr 2",
    dueDate: "2026-06-18",
    maxPoints: 30,
    assignedByStaffId: "ST-02",
    assignedByStaffName: "Teacher Nancy Wanjiku",
    dateCreated: "2026-06-13",
    submissionsCount: 0
  }
];

const INITIAL_SUBMISSIONS: AssignmentSubmission[] = [
  {
    id: "SUB-01",
    assignmentId: "ASM-01",
    studentId: "SD-01",
    studentName: "John Kinyua",
    submissionDate: "2026-06-13",
    content: "All Fraction exercise equations solved cleanly. Uploaded photo of page 15 exercise.",
    grade: "18/20",
    pointsAwarded: 18,
    feedback: "Excellent work! Slight arithmetic error on Question 5. Keep it up.",
    status: "Graded"
  }
];

const INITIAL_EVENTS: SchoolEvent[] = [
  {
    id: "EVT-01",
    title: "Term 1 AGM & Parents Day",
    description: "Annual general meeting with all parents and class consultations with class teachers.",
    date: "2026-06-24",
    startTime: "09:00",
    endTime: "16:00",
    location: "Main Assembly Hall",
    category: "Meeting",
    audience: "Parents",
    organizer: "Principal Admin"
  },
  {
    id: "EVT-02",
    title: "Inter-School Athletics Match",
    description: "Sports competition with neighboring county high schools. Football, track, and volley.",
    date: "2026-07-02",
    startTime: "10:30",
    endTime: "17:00",
    location: "Sports Stadium Yard",
    category: "Sports",
    audience: "All",
    organizer: "Teacher James Mwangi"
  },
  {
    id: "EVT-03",
    title: "Engineering & Computing Research Review",
    description: "Faculty members review student capstone projects and software architecture artifacts.",
    date: "2026-06-19",
    startTime: "08:00",
    endTime: "14:00",
    location: "Software Engineering Lab",
    category: "Academic",
    audience: "Students",
    organizer: "Teacher Nancy Wanjiku"
  }
];

const INITIAL_EVENT_PARTICIPANTS: EventParticipant[] = [
  {
    id: "EP-001",
    eventId: "EVT-02",
    studentId: "S-01", // Ryan Kipchumba
    roleOrAward: "1st Place Winner - 100m Sprint",
    certificateNo: "CERT-2026-ATH01",
    issueDate: "2026-07-02",
    remarks: "Excellence in 100m Track & Field Athletics Competition"
  },
  {
    id: "EP-002",
    eventId: "EVT-02",
    studentId: "S-02", // Cynthia Cherotich
    roleOrAward: "Team Captain & Runner Up",
    certificateNo: "CERT-2026-ATH02",
    issueDate: "2026-07-02",
    remarks: "Outstanding Leadership and Volleyball Team Tournament Performance"
  },
  {
    id: "EP-003",
    eventId: "EVT-03",
    studentId: "S-01", // Ryan Kipchumba
    roleOrAward: "Best Software Capstone Presenter",
    certificateNo: "CERT-2026-SCI01",
    issueDate: "2026-06-19",
    remarks: "Outstanding Cloud System Architecture Innovation"
  }
];

const INITIAL_PRINCIPAL_TODOS: PrincipalTodo[] = [
  {
    id: "TODO-01",
    task: "Review Semester 1 Modular Course Syllabus progress with Academic Dean",
    priority: "High",
    dueDate: "2026-06-25",
    completed: false,
    category: "Academic",
    createdAt: "2026-06-12"
  },
  {
    id: "TODO-02",
    task: "Audit Semester 1 Tuition Collection balances & approve Scholarship allocations",
    priority: "High",
    dueDate: "2026-06-28",
    completed: false,
    category: "Finance",
    createdAt: "2026-06-12"
  },
  {
    id: "TODO-03",
    task: "Inspect new Computer Lab server racks delivery and sign delivery notes",
    priority: "Medium",
    dueDate: "2026-06-30",
    completed: false,
    category: "Facility",
    createdAt: "2026-06-12"
  },
  {
    id: "TODO-04",
    task: "Approve teacher substitute requests for Swahili department",
    priority: "Medium",
    dueDate: "2026-06-15",
    completed: true,
    category: "Staffing",
    createdAt: "2026-06-12"
  },
  {
    id: "TODO-05",
    task: "Draft strategic agenda for upcoming Board of Management (B.O.M) development meeting",
    priority: "High",
    dueDate: "2026-06-22",
    completed: false,
    category: "Academic",
    createdAt: "2026-06-12"
  }
];

const INITIAL_PROCUREMENT_BUDGETS: ProcurementBudget[] = [
  { id: "BGT-2026-ACAD", academicYearId: "2026", department: "Academic Dept", allocatedAmount: 500000, spentAmount: 120000, balanceAmount: 380000 },
  { id: "BGT-2026-OPS", academicYearId: "2026", department: "Operations & Catering", allocatedAmount: 800000, spentAmount: 245000, balanceAmount: 555000 },
  { id: "BGT-2026-ADMIN", academicYearId: "2026", department: "Administration", allocatedAmount: 300000, spentAmount: 45000, balanceAmount: 255000 }
];

const INITIAL_PROCUREMENT_BUDGET_LINES: ProcurementBudgetLine[] = [
  { id: "BGT-LINE-LAB", budgetId: "BGT-2026-ACAD", name: "Science Lab Reagents", allocatedAmount: 150000, spentAmount: 45000, assignedDepartment: "Academic Dept" },
  { id: "BGT-LINE-BOOKS", budgetId: "BGT-2026-ACAD", name: "Textbooks & Library", allocatedAmount: 200000, spentAmount: 75000, assignedDepartment: "Academic Dept" },
  { id: "BGT-LINE-COMP", budgetId: "BGT-2026-ACAD", name: "ICT & Coding Kits", allocatedAmount: 150000, spentAmount: 0, assignedDepartment: "Academic Dept" },
  { id: "BGT-LINE-GROCERY", budgetId: "BGT-2026-OPS", name: "Kitchen & Bakery Groceries", allocatedAmount: 400000, spentAmount: 125000, assignedDepartment: "Operations & Catering" },
  { id: "BGT-LINE-FUEL", budgetId: "BGT-2026-OPS", name: "Vehicle Fuel & Transport maintenance", allocatedAmount: 300000, spentAmount: 112000, assignedDepartment: "Operations & Catering" },
  { id: "BGT-LINE-HARDWARE", budgetId: "BGT-2026-OPS", name: "Plumbing & Electrical maintenance", allocatedAmount: 100000, spentAmount: 8000, assignedDepartment: "Operations & Catering" },
  { id: "BGT-LINE-STATIONERY", budgetId: "BGT-2026-ADMIN", name: "Office Stationery & Printing", allocatedAmount: 150000, spentAmount: 15000, assignedDepartment: "Administration" },
  { id: "BGT-LINE-MARKETING", budgetId: "BGT-2026-ADMIN", name: "Public Relations & Printing catalogs", allocatedAmount: 150000, spentAmount: 30000, assignedDepartment: "Administration" }
];

const INITIAL_PROCUREMENT_REQUISITIONS: ProcurementRequisition[] = [
  { id: "REQ-2026-001", department: "Academic Dept", title: "Laboratory Beakers & Chemical Reagents", budgetLineId: "BGT-LINE-LAB", priority: "High", attachment: "lab_spec_2026.pdf", status: "Approved", currentApprovalStage: "Completed", createdBy: "Dean of Academics", createdDate: "2026-05-10", totalCost: 45000 },
  { id: "REQ-2026-002", department: "Operations & Catering", title: "Term 2 Bakery & Grocery Stock", budgetLineId: "BGT-LINE-GROCERY", priority: "High", status: "Approved", currentApprovalStage: "Completed", createdBy: "Catering Head", createdDate: "2026-05-14", totalCost: 125000 },
  { id: "REQ-2026-003", department: "Academic Dept", title: "Lenovo Student Coding Keyboards", budgetLineId: "BGT-LINE-COMP", priority: "Medium", status: "Pending approval", currentApprovalStage: "Finance", createdBy: "Dean of Academics", createdDate: "2026-06-01", totalCost: 35000 }
];

const INITIAL_PROCUREMENT_REQUISITION_ITEMS: ProcurementRequisitionItem[] = [
  { id: "REQ-ITEM-001", requisitionId: "REQ-2026-001", description: "Glass Beakers (500ml)", quantity: 50, unitCost: 300, totalCost: 15000 },
  { id: "REQ-ITEM-002", requisitionId: "REQ-2026-001", description: "Hydrochloric Acid (2.5L Pot)", quantity: 10, unitCost: 3000, totalCost: 30000 },
  { id: "REQ-ITEM-003", requisitionId: "REQ-2026-002", description: "Premium Baker Flour (50kg Bags)", quantity: 20, unitCost: 4500, totalCost: 90000 },
  { id: "REQ-ITEM-004", requisitionId: "REQ-2026-002", description: "Cabbages & Tomatoes delivery crates", quantity: 10, unitCost: 3500, totalCost: 35000 },
  { id: "REQ-ITEM-005", requisitionId: "REQ-2026-003", description: "USB Ergonomic Coding Keyboards", quantity: 35, unitCost: 1000, totalCost: 35000 }
];

const INITIAL_SUP_QUOTATIONS: SupplierQuotation[] = [
  { id: "QUO-2026-001", requisitionId: "REQ-2026-001", supplierId: "SUPP-01", supplierName: "Hillary Bett", submittedDate: "2026-05-11", totalAmount: 48000, attachment: "quotes_bett_lab.pdf", status: "Rejected", validUntil: "2026-08-11" },
  { id: "QUO-2026-002", requisitionId: "REQ-2026-001", supplierId: "SUPp-Nancy", supplierName: "Nancy Bett", submittedDate: "2026-05-12", totalAmount: 45000, attachment: "quotes_nancy_lab.pdf", status: "Selected", validUntil: "2026-08-12" },
  { id: "QUO-2026-003", requisitionId: "REQ-2026-002", supplierId: "SUPp-Albert", supplierName: "Albert Vegon", submittedDate: "2026-05-15", totalAmount: 125000, attachment: "grocery_quotes_vegon.pdf", status: "Selected", validUntil: "2026-08-15" }
];

const INITIAL_QUOTATION_ITEMS: QuotationItem[] = [
  { id: "QI-001", quotationId: "QUO-2026-002", description: "Glass Beakers (500ml)", quantity: 50, quotedUnitCost: 280, totalCost: 14000 },
  { id: "QI-002", quotationId: "QUO-2026-002", description: "Hydrochloric Acid (2.5L Pot)", quantity: 10, quotedUnitCost: 3100, totalCost: 31000 },
  { id: "QI-003", quotationId: "QUO-2026-003", description: "Premium Baker Flour (50kg Bags)", quantity: 20, quotedUnitCost: 4500, totalCost: 90000 },
  { id: "QI-004", quotationId: "QUO-2026-003", description: "Cabbages & Tomatoes delivery crates", quantity: 10, quotedUnitCost: 3500, totalCost: 35000 }
];

const INITIAL_PURCHASE_ORDERS: PurchaseOrder[] = [
  { id: "LPO-2026-001", requisitionId: "REQ-2026-001", quotationId: "QUO-2026-002", supplierId: "SUPp-Nancy", supplierName: "Nancy Bett", orderDate: "2026-05-14", deliveryDueDate: "2026-05-24", totalAmount: 45000, status: "Completed", termsAndConditions: "Payment upon invoice verification and quality approval." },
  { id: "LPO-2026-002", requisitionId: "REQ-2026-002", quotationId: "QUO-2026-003", supplierId: "SUPp-Albert", supplierName: "Albert Vegon", orderDate: "2026-05-16", deliveryDueDate: "2026-05-26", totalAmount: 125000, status: "Partially Delivered" }
];

const INITIAL_PURCHASE_ORDER_ITEMS: PurchaseOrderItem[] = [
  { id: "POI-001", purchaseOrderId: "LPO-2026-001", description: "Glass Beakers (500ml)", quantity: 50, unitPrice: 280, totalPrice: 14000 },
  { id: "POI-002", purchaseOrderId: "LPO-2026-001", description: "Hydrochloric Acid (2.5L Pot)", quantity: 10, unitPrice: 3100, totalPrice: 31000 },
  { id: "POI-003", purchaseOrderId: "LPO-2026-002", description: "Premium Baker Flour (50kg Bags)", quantity: 20, unitPrice: 4500, totalPrice: 90000 },
  { id: "POI-004", purchaseOrderId: "LPO-2026-002", description: "Cabbages & Tomatoes delivery crates", quantity: 10, unitPrice: 3500, totalPrice: 35000 }
];

const INITIAL_GOODS_RECEIVED_NOTES: GoodsReceivedNote[] = [
  { id: "GRN-2026-001", purchaseOrderId: "LPO-2026-001", receivedDate: "2026-05-20", receiverName: "Receiver Mercy", deliveryType: "Full", qualityCheck: "Excellent", status: "Recorded" },
  { id: "GRN-2026-002", purchaseOrderId: "LPO-2026-002", receivedDate: "2026-05-22", receiverName: "Receiver Mercy", deliveryType: "Partial", qualityCheck: "Good", damageNotes: "2 Bags of Baker flour received with water damage", status: "Recorded" }
];

const INITIAL_GRN_ITEMS: GRNItem[] = [
  { id: "GRNI-001", grnId: "GRN-2026-001", description: "Glass Beakers (500ml)", quantityOrdered: 50, quantityReceived: 50, quantityDamaged: 0, assetCreated: false },
  { id: "GRNI-002", grnId: "GRN-2026-001", description: "Hydrochloric Acid (2.5L Pot)", quantityOrdered: 10, quantityReceived: 10, quantityDamaged: 0, assetCreated: false },
  { id: "GRNI-003", grnId: "GRN-2026-002", description: "Premium Baker Flour (50kg Bags)", quantityOrdered: 20, quantityReceived: 12, quantityDamaged: 2, assetCreated: false }
];

const INITIAL_SUPPLIER_INVOICES: SupplierInvoice[] = [
  { id: "INV-BET-9981", purchaseOrderId: "LPO-2026-001", grnId: "GRN-2026-001", invoiceDate: "2026-05-21", dueDate: "2026-06-21", totalAmount: 45000, status: "Paid", supplierId: "SUPp-Nancy", supplierName: "Nancy Bett" },
  { id: "INV-VEG-4981", purchaseOrderId: "LPO-2026-002", grnId: "GRN-2026-002", invoiceDate: "2026-05-24", dueDate: "2026-06-24", totalAmount: 54000, status: "Pending", supplierId: "SUPp-Albert", supplierName: "Albert Vegon" }
];

const INITIAL_PAYMENT_VOUCHERS: ProcurementPaymentVoucher[] = [
  { id: "PV-2026-001", invoiceId: "INV-BET-9981", supplierId: "SUPp-Nancy", supplierName: "Nancy Bett", amount: 45000, paymentDate: "2026-05-25", paymentMethod: "Cheque", referenceNo: "CHQ-9281903", status: "Paid", approvedBy: "Accountant" }
];

const INITIAL_PROCUREMENT_CONTRACTS: ProcurementContract[] = [
  { id: "CON-2026-001", supplierId: "SUPp-Albert", supplierName: "Albert Vegon", title: "Catering Supplies Agreement 2026", contractValue: 400000, startDate: "2026-01-01", endDate: "2026-12-31", status: "Active", documentAttachment: "contract_vegon_pdf.pdf", renewalAlertDays: 30 },
  { id: "CON-2026-002", supplierId: "SUPP-01", supplierName: "Johana Siele", title: "Diesel & Oils supply contract for School Bus", contractValue: 300000, startDate: "2026-01-10", endDate: "2026-12-10", status: "Active", documentAttachment: "fuel_contract_siele.pdf", renewalAlertDays: 15 }
];

const INITIAL_PROCUREMENT_TENDERS: ProcurementTender[] = [
  { id: "TEN-2026-01", title: "Construction of TVET Computer Lab Extension", category: "Building Construction", openingDate: "2026-04-10", closingDate: "2026-05-10", status: "Awarded", estimatedValue: 1500000, description: "Tendering for general masonry, roofing, painting, networking cables and workshop tables." },
  { id: "TEN-2026-02", title: "Purchase of Term 2 Sports kits", category: "BOM Uniforms", openingDate: "2026-06-01", closingDate: "2026-06-30", status: "Open", estimatedValue: 180000, description: "Bids requested for jerseys, tracksuits and protective sports gear." }
];

const INITIAL_TENDER_SUBMISSIONS: TenderSubmission[] = [
  { id: "SUBM-01", tenderId: "TEN-2026-01", supplierName: "Kereicho Contractors Ltd", submissionDate: "2026-05-01", bidAmount: 1450000, technicalScore: 88, financialScore: 92, status: "Awarded" },
  { id: "SUBM-02", tenderId: "TEN-2026-01", supplierName: "Nancy Bett", submissionDate: "2026-05-04", bidAmount: 1600000, technicalScore: 75, financialScore: 80, status: "Failed" }
];

const INITIAL_TENDER_EVALUATIONS: TenderEvaluation[] = [
  { id: "EVAL-01", tenderId: "TEN-2026-01", submissionId: "SUBM-01", evaluatorName: "Principal Admin", score: 90, comments: "Highly competitive bid with solid credentials", recommendation: "Highly Recommended for award", evaluationDate: "2026-05-08" }
];

const INITIAL_SUPPLIER_PERFORMANCE: SupplierPerformance[] = [
  { id: "SP-01", supplierId: "SUPp-Albert", supplierName: "Albert Vegon", deliveryRating: 4.5, qualityRating: 4.8, priceRating: 4.2, complianceStatus: "Compliant", scorecardComments: "Dependable grocery stock, slightly delayed in invoicing logistics.", evaluationDate: "2026-06-01" },
  { id: "SP-02", supplierId: "SUPp-Nancy", supplierName: "Nancy Bett", deliveryRating: 5.0, qualityRating: 4.5, priceRating: 4.0, complianceStatus: "Compliant", scorecardComments: "Stellar performance in lab supplies delivery.", evaluationDate: "2026-06-10" }
];

const INITIAL_PROCUREMENT_APPROVALS: ProcurementApproval[] = [
  { id: "APP-01", requisitionId: "REQ-2026-001", approverRole: "Department Head", approverName: "HOD Science", status: "Approved", comments: "Required for student practical projects.", date: "2026-05-11" },
  { id: "APP-02", requisitionId: "REQ-2026-001", approverRole: "Finance", approverName: "Bursar James", status: "Approved", comments: "Validated within biochemistry budget.", date: "2026-05-12" },
  { id: "APP-03", requisitionId: "REQ-2026-001", approverRole: "Principal", approverName: "Principal Harmon", status: "Approved", comments: "Approved for full purchase immediately.", date: "2026-05-13" }
];

const INITIAL_PROCUREMENT_AUDITS: ProcurementAuditLog[] = [
  { id: "PA-001", timestamp: "2026-06-14T08:12:15Z", user: "Principal Admin", role: "Super Admin", action: "LPO Created", module: "Procurement", details: "LPO-2026-001 generated from approved requisition REQ-2026-001" },
  { id: "PA-002", timestamp: "2026-06-14T08:35:00Z", user: "Accountant", role: "Bursar", action: "Invoice Registered", module: "Procurement", details: "Supplier invoice INV-BET-9981 submitted by Nancy Bett registered." }
];

export const INITIAL_ROLE_PERMISSIONS: Record<string, string[]> = {
  "dashboard": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"],
  "visitor_gate_book": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Receptionist", "Security Guard"],
  "reception": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Receptionist"],
  "admissions": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Receptionist"],
  "students": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Receptionist", "Nurse / Clinic Officer", "System Auditor"],
  "parents": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Receptionist", "System Auditor"],
  "teachers": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "System Auditor"],
  "non_teaching_staff": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "System Auditor"],
  "academics": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian"],
  "timetabling": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "System Auditor"],
  "auto_scheduler": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean"],
  "assignments": ["Super Admin", "School Admin", "Principal / Director", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian"],
  "attendance": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Receptionist"],
  "exams": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "System Auditor"],
  "fees": ["Super Admin", "School Admin", "Principal / Director", "Accountant / Bursar", "Parent / Guardian", "Student", "System Auditor"],
  "finance_ledger": ["Super Admin", "School Admin", "Principal / Director", "Accountant / Bursar", "System Auditor"],
  "procurement": ["Super Admin", "School Admin", "Principal / Director", "Accountant / Bursar", "Store Manager", "System Auditor"],
  "library": ["Super Admin", "School Admin", "Librarian", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"],
  "inventory": ["Super Admin", "School Admin", "Store Manager", "Accountant / Bursar", "System Auditor"],
  "transport": ["Super Admin", "School Admin", "Transport Manager", "Parent / Guardian", "Student", "System Auditor"],
  "hostel": ["Super Admin", "School Admin", "Hostel Warden", "Parent / Guardian", "Student", "System Auditor"],
  "meals": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Teacher", "Class Teacher", "Hostel Warden", "Nurse / Clinic Officer", "Store Manager", "Receptionist", "Parent / Guardian", "Student", "System Auditor"],
  "discipline": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "System Auditor"],
  "health": ["Super Admin", "School Admin", "Nurse / Clinic Officer", "Parent / Guardian", "Student", "System Auditor"],
  "events": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"],
  "communication": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"],
  "documents": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"],
  "reports": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "System Auditor"],
  "admin_attendance": ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Receptionist"],
  "administration": ["Super Admin", "School Admin", "Principal / Director", "System Auditor"],
  "settings": ["Super Admin", "School Admin", "Principal / Director"]
};

// ==========================================
// CENTRAL DATABASE MANAGEMENT CLASS (LOCALSTORAGE API)
// ==========================================

const INITIAL_PROFILE_2: SchoolProfile = {
  id: "school-2",
  name: "Savannah Heights School",
  motto: "Leadership, Wisdom, and Discovery",
  address: "P.O. Box 78000-00200, Karen, Nairobi, Kenya",
  phone: "+254 722 987 654",
  email: "admissions@savannahheights.sc.ke",
  website: "www.savannahheights.sc.ke",
  currentYearId: "2026",
  currentTermId: "Y2026-T1",
  logoUrl: "preset-shield-gold",
  studentCardDesign: "navy",
  staffCardDesign: "navy",
  themeFont: "sleek",
  badgeStyle: "pill",
  reportCardDesign: "scholarly-elegant",
  educationSystem: "dual",
  schoolCategory: "private",
  nemisCode: "NEMIS-SCH-20944",
  moeRegNumber: "MOE/PE/2021/7811",
  kraPin: "P058829104A",
  kraEtimsDeviceId: "KRA-ETIMS-2026-002",
  kraEtimsBranchCode: "01",
  kraTaxExemptionNumber: "KRA-EXM-2025-104",
  kraEtimsEnvironment: "production",
  kraTaxComplianceStatus: "Compliant",
  kraVatRegistered: false,
  kraPayeObligationNumber: "PAYE-4412099",
  schoolType: "mixed",
  genderType: "co-ed",
  isOnboarded: true
};

const INITIAL_PARENTS_2: Parent[] = [
  { id: "P-201", fullName: "Lydia Chepngetich Lagat", email: "lydia@lagat.co.ke", phone: "+254 711 222 333", occupation: "Architect", address: "Karen Heights, Nairobi", linkedStudentIds: ["S-201"], parentPortalLogin: "lydia_lagat" },
  { id: "P-202", fullName: "Omar Juma Ahmed", email: "omar@juma.co.ke", phone: "+254 722 555 666", occupation: "Cleared Importer", address: "South C, Nairobi", linkedStudentIds: ["S-202", "S-203"], parentPortalLogin: "omar_juma" },
  { id: "P-203", fullName: "Joseph Nduku Mutisya", email: "joseph@nduku.co.ke", phone: "+254 733 999 888", occupation: "Civil Servant", address: "Runda Estate, Nairobi", linkedStudentIds: ["S-204"], parentPortalLogin: "joseph_nduku" }
];

const INITIAL_STUDENTS_2: Student[] = [
  { id: "S-201", admissionNo: "SH-2001", fullName: "Austin Kiprono Lagat", gender: Gender.MALE, dateOfBirth: "2012-08-15", classId: "C8", streamId: "C8-W", guardianId: "P-201", medicalInfo: { bloodGroup: "B+", allergies: [], chronicConditions: "", emergencyContactName: "Lydia Chepngetich", emergencyContactPhone: "+254 711 222 333" }, previousSchool: "Green Hills Academy", status: StudentStatus.ACTIVE, admissionDate: "2021-01-10" },
  { id: "S-202", admissionNo: "SH-2002", fullName: "Yusuf Omar Juma", gender: Gender.MALE, dateOfBirth: "2013-04-10", classId: "G7", streamId: "G7-N", guardianId: "P-202", medicalInfo: { bloodGroup: "O-", allergies: ["Dust"], chronicConditions: "", emergencyContactName: "Omar Juma", emergencyContactPhone: "+254 722 555 666" }, previousSchool: "Mombasa Primary", status: StudentStatus.ACTIVE, admissionDate: "2022-01-15" },
  { id: "S-203", admissionNo: "SH-2003", fullName: "Fatuma Ali Hassan", gender: Gender.FEMALE, dateOfBirth: "2014-11-20", classId: "G6", streamId: "G6-E", guardianId: "P-202", medicalInfo: { bloodGroup: "A+", allergies: [], chronicConditions: "Asthma", emergencyContactName: "Omar Juma", emergencyContactPhone: "+254 722 555 666" }, previousSchool: "Mombasa Primary", status: StudentStatus.ACTIVE, admissionDate: "2023-01-10" },
  { id: "S-204", admissionNo: "SH-2004", fullName: "Purity Mutheu Nduku", gender: Gender.FEMALE, dateOfBirth: "2013-05-18", classId: "G7", streamId: "G7-N", guardianId: "P-203", medicalInfo: { bloodGroup: "AB+", allergies: ["Shellfish"], chronicConditions: "", emergencyContactName: "Joseph Nduku", emergencyContactPhone: "+254 733 999 888" }, previousSchool: "Nairobi Academy", status: StudentStatus.ACTIVE, admissionDate: "2022-01-12" }
];

const INITIAL_STAFF_2: Staff[] = [
  { id: "ST-201", employeeNo: "EITC/009/ST/025", fullName: "Timothy Koech", email: "timkoech98@gmail.com", phone: "0718902442", gender: Gender.MALE, type: StaffType.TEACHING, departmentId: "Journalism and Media studies", role: "Course Teacher", dateOfJoining: "2020-01-05", status: "Active", leaveBalance: 20, salary: 85000 },
  { id: "ST-202", employeeNo: "EITC/003/ST/2025", fullName: "WICKLIFFE KIGEN", email: "KCWYCLIFFE@GMAIL.COM", phone: "0797202099", gender: Gender.MALE, type: StaffType.TEACHING, departmentId: "Information Communication Technology", role: "Course Teacher", dateOfJoining: "2019-05-10", status: "Active", leaveBalance: 18, salary: 95000 },
  { id: "ST-203", employeeNo: "EMP-SH03", fullName: "Dr. Evans Mwangi", email: "evans.mwangi@savannah.edu", phone: "+254 733 333 444", gender: Gender.MALE, type: StaffType.TEACHING, departmentId: "DEPT-ACAD", role: "Science Subject Head", dateOfJoining: "2021-09-01", status: "Active", leaveBalance: 22, salary: 110000 },
  { id: "ST-204", employeeNo: "EMP-SH04", fullName: "Grace Njeri", email: "njeri@savannah.edu", phone: "+254 700 999 888", gender: Gender.FEMALE, type: StaffType.NON_TEACHING, departmentId: "DEPT-ADMIN", role: "Head Librarian", dateOfJoining: "2021-03-15", status: "Active", leaveBalance: 15, salary: 46000 },
  { id: "ST-205", employeeNo: "EMP-SH05", fullName: "Robert Mwanzia", email: "mwanzia@savannah.edu", phone: "+254 711 777 888", gender: Gender.MALE, type: StaffType.NON_TEACHING, departmentId: "DEPT-OPS", role: "School Chef", dateOfJoining: "2022-06-01", status: "Active", leaveBalance: 12, salary: 38000 }
];

const INITIAL_CLASSES_2: SchoolClass[] = [
  { id: "C8", name: "Diploma in Electrical Eng - Yr 1", academicYearId: "2026", classTeacherId: "ST-201" },
  { id: "G7", name: "Diploma in Business Admin - Yr 2", academicYearId: "2026", classTeacherId: "ST-202" },
  { id: "G6", name: "Certificate in ICT - Modular", academicYearId: "2026", classTeacherId: "ST-203" }
];

const INITIAL_STREAMS_2: ClassStream[] = [
  { id: "C8-W", classId: "C8", name: "West" },
  { id: "G7-N", classId: "G7", name: "North" },
  { id: "G6-E", classId: "G6", name: "East" }
];

const INITIAL_TEACHER_SUBJECTS_2: TeacherSubjectAllocation[] = [
  { id: "TSA-201", staffId: "ST-201", subjectId: "SUB-MAT", classId: "C8", streamId: "C8-W" },
  { id: "TSA-202", staffId: "ST-202", subjectId: "SUB-ENG", classId: "G7", streamId: "G7-N" },
  { id: "TSA-203", staffId: "ST-203", subjectId: "SUB-SCI", classId: "G6", streamId: "G6-E" }
];

const INITIAL_EXAMS_2: Exam[] = [
  { id: "EX-201", name: "Term 1 Modular Assessment", termId: "Y2026-T1", academicYearId: "2026", examDate: "2026-01-10", gradingType: "TVET" },
  { id: "EX-202", name: "Term 1 Practical Evaluation", termId: "Y2026-T1", academicYearId: "2026", examDate: "2026-03-12", gradingType: "Tertiary" }
];

const INITIAL_EXAM_MARKS_2: ExamMark[] = [
  { id: "M-201", examId: "EX-201", studentId: "S-201", subjectId: "SUB-MAT", marksObtained: 85, remarks: "Excellent problem solving" },
  { id: "M-202", examId: "EX-201", studentId: "S-201", subjectId: "SUB-ENG", marksObtained: 78, remarks: "Good command of grammar" },
  { id: "M-203", examId: "EX-201", studentId: "S-201", subjectId: "SUB-SCI", marksObtained: 92, remarks: "Exceptional analytical skills" },
  { id: "M-204", examId: "EX-201", studentId: "S-202", subjectId: "SUB-MAT", marksObtained: 62, remarks: "Steady worker, can improve" },
  { id: "M-205", examId: "EX-201", studentId: "S-202", subjectId: "SUB-ENG", marksObtained: 84, remarks: "Outstanding essays" },
  { id: "M-206", examId: "EX-201", studentId: "S-202", subjectId: "SUB-SCI", marksObtained: 70, remarks: "Active participation" },
  { id: "M-207", examId: "EX-201", studentId: "S-203", subjectId: "SUB-MAT", marksObtained: 90, remarks: "Top score!" },
  { id: "M-208", examId: "EX-201", studentId: "S-203", subjectId: "SUB-ENG", marksObtained: 65, remarks: "Work on spelling" },
  { id: "M-209", examId: "EX-201", studentId: "S-203", subjectId: "SUB-SCI", marksObtained: 88, remarks: "Great understanding of concepts" },
  { id: "M-210", examId: "EX-201", studentId: "S-204", subjectId: "SUB-MAT", marksObtained: 74, remarks: "Consistent improvement" },
  { id: "M-211", examId: "EX-201", studentId: "S-204", subjectId: "SUB-ENG", marksObtained: 89, remarks: "Superb articulation" },
  { id: "M-212", examId: "EX-201", studentId: "S-204", subjectId: "SUB-SCI", marksObtained: 81, remarks: "Strong research skills" }
];

const INITIAL_FEE_BILLS_2: StudentFeeBill[] = [
  { id: "FB-201", studentId: "S-201", termId: "Y2026-T1", totalBilled: 45000, discount: 0, scholarship: 0, paidAmount: 35000, balance: 10000 },
  { id: "FB-202", studentId: "S-202", termId: "Y2026-T1", totalBilled: 40000, discount: 0, scholarship: 0, paidAmount: 40000, balance: 0 },
  { id: "FB-203", studentId: "S-203", termId: "Y2026-T1", totalBilled: 38000, discount: 0, scholarship: 0, paidAmount: 20000, balance: 18000 },
  { id: "FB-204", studentId: "S-204", termId: "Y2026-T1", totalBilled: 40000, discount: 0, scholarship: 0, paidAmount: 30000, balance: 10000 }
];

const INITIAL_RECEIPTS_2: FeeReceipt[] = [
  { id: "FR-201", billId: "FB-201", studentId: "S-201", amountPaid: 35000, date: "2026-02-10", paymentMethod: "M-Pesa", referenceNo: "SHM_MP_9812", receivedBy: "Bursar James" },
  { id: "FR-202", billId: "FB-202", studentId: "S-202", amountPaid: 40000, date: "2026-02-12", paymentMethod: "Bank Transfer", referenceNo: "SHM_EQ_4456", receivedBy: "Bursar James" },
  { id: "FR-203", billId: "FB-203", studentId: "S-203", amountPaid: 20000, date: "2026-02-15", paymentMethod: "M-Pesa", referenceNo: "SHM_MP_0129", receivedBy: "Bursar James" },
  { id: "FR-204", billId: "FB-204", studentId: "S-204", amountPaid: 30000, date: "2026-02-18", paymentMethod: "M-Pesa", referenceNo: "SHM_MP_2901", receivedBy: "Bursar James" }
];

const INITIAL_CLINIC_2: ClinicVisit[] = [
  { id: "CV-201", studentId: "S-202", visitDate: "2026-06-14", symptoms: "Breathing difficulty / chest tightness", diagnosis: "Mild Asthma attack", treatment: "Administered Albuterol inhaler, rested for 45 minutes", medicationGiven: "Albuterol Inhaler", emergencyContactNotified: false, referredToHospital: false },
  { id: "CV-202", studentId: "S-201", visitDate: "2026-06-15", symptoms: "Frontal headache & low-grade fever", diagnosis: "Dehydration & mild fatigue", treatment: "Provided 2x Paracetamol with 500ml water hydration", medicationGiven: "Paracetamol", emergencyContactNotified: false, referredToHospital: false }
];

const INITIAL_BOOKS_2: Book[] = [
  { id: "BK-201", title: "Calculus Made Simple", author: "Dr. Evans Mwangi", isbn: "978-0123456", category: "Mathematics", totalCopies: 20, availableCopies: 19, locationRack: "Shelf M2" },
  { id: "BK-202", title: "The River Between", author: "Ngugi wa Thiong'o", isbn: "978-9966123", category: "English Literature", totalCopies: 15, availableCopies: 15, locationRack: "Shelf E4" }
];

const INITIAL_BOOK_ISSUES_2: BookIssue[] = [
  { id: "BI-201", bookId: "BK-201", borrowerType: "Student", borrowerId: "S-201", borrowerName: "Austin Kiprono Lagat", issueDate: "2026-06-05", dueDate: "2026-06-20", returnDate: "", fineAmount: 0, status: "Issued" }
];

const INITIAL_PROCUREMENT_REQUISITIONS_2: ProcurementRequisition[] = [
  { id: "REQ-2026-H01", department: "Operations & Catering", title: "New Commercial Kitchen Cookers", budgetLineId: "BGT-LINE-GROCERY", priority: "High", attachment: "", status: "Approved", currentApprovalStage: "Completed", createdBy: "Robert Mwanzia", createdDate: "2026-06-10", totalCost: 180000 },
  { id: "REQ-2026-H02", department: "Academic Dept", title: "Library Reference Revision Textbooks", budgetLineId: "BGT-LINE-BOOKS", priority: "Medium", attachment: "", status: "Pending approval", currentApprovalStage: "Dept Head", createdBy: "Beatrice Waweru", createdDate: "2026-06-12", totalCost: 65000 }
];

const INITIAL_PRINCIPAL_TODOS_2: PrincipalTodo[] = [
  { id: "TODO-201", task: "Inspect Karen Heights water supply upgrade project with borehole technician", priority: "High", dueDate: "2026-07-20", completed: false, category: "Facility", createdAt: "2026-06-12" },
  { id: "TODO-202", task: "Approve budget for Savannah Term 1 Board of Directors luncheon", priority: "Medium", dueDate: "2026-07-22", completed: false, category: "Finance", createdAt: "2026-06-12" },
  { id: "TODO-203", task: "Review performance appraisal guidelines for new Swahili subject head", priority: "High", dueDate: "2026-07-18", completed: true, category: "Staffing", createdAt: "2026-06-12" }
];

// ==========================================
// ZION BROOKE INTERNATIONAL SCHOOL (CAMBRIDGE)
// ==========================================

const INITIAL_PROFILE_ZION: SchoolProfile = {
  id: "school-3",
  name: "Zion Brooke International School",
  motto: "Inspiring Excellence, Nurturing Global Leaders",
  address: "P.O. Box 95000-00100, Lavington, Nairobi, Kenya",
  phone: "+254 700 888 999",
  email: "admissions@zionbrooke.ac.ke",
  website: "www.zionbrooke.ac.ke",
  currentYearId: "2026",
  currentTermId: "Y2026-T1",
  logoUrl: "preset-crest",
  studentCardDesign: "emerald",
  staffCardDesign: "emerald",
  themeFont: "academic",
  badgeStyle: "pill",
  reportCardDesign: "scholarly-elegant",
  educationSystem: "cambridge",
  cambridgeCentreNumber: "KE088",
  schoolCategory: "private",
  nemisCode: "NEMIS-SCH-90812",
  moeRegNumber: "MOE/PE/2022/9901",
  kraPin: "P059912834Z",
  kraEtimsDeviceId: "KRA-ETIMS-2026-003",
  kraEtimsBranchCode: "01",
  kraTaxExemptionNumber: "KRA-EXM-2025-108",
  kraEtimsEnvironment: "production",
  kraTaxComplianceStatus: "Compliant",
  kraVatRegistered: false,
  kraPayeObligationNumber: "PAYE-8812003",
  schoolType: "mixed",
  genderType: "co-ed",
  isOnboarded: true
};

const INITIAL_PARENTS_3: Parent[] = [
  { id: "P-301", fullName: "Richard Zion Brooke", email: "richard@zionbrooke.com", phone: "+254 700 111 222", occupation: "Managing Director", address: "Lavington Crest, Nairobi", linkedStudentIds: ["S-301", "S-302"], parentPortalLogin: "richard_brooke" },
  { id: "P-302", fullName: "Eng. Patrick Kamau", email: "p.kamau@kamauconsulting.co.ke", phone: "+254 722 333 444", occupation: "Structural Engineer", address: "Karen Plains, Nairobi", linkedStudentIds: ["S-303"], parentPortalLogin: "patrick_kamau" },
  { id: "P-303", fullName: "Dr. Amina Hassan", email: "amina.hassan@un.org", phone: "+254 733 444 555", occupation: "UN Senior Economist", address: "Gigiri Ridge, Nairobi", linkedStudentIds: ["S-304"], parentPortalLogin: "amina_hassan" },
  { id: "P-304", fullName: "Charles Sterling", email: "c.sterling@sterlingcorp.co.uk", phone: "+254 711 555 666", occupation: "Investment Banker", address: "Muthaiga Estate, Nairobi", linkedStudentIds: ["S-305"], parentPortalLogin: "charles_sterling" }
];

const INITIAL_STUDENTS_3: Student[] = [
  { id: "S-301", admissionNo: "ZB-2026-001", fullName: "Ethan Zion Brooke", gender: Gender.MALE, dateOfBirth: "2010-03-14", classId: "Y10", streamId: "Y10-A", guardianId: "P-301", medicalInfo: { bloodGroup: "O+", allergies: [], chronicConditions: "", emergencyContactName: "Richard Brooke", emergencyContactPhone: "+254 700 111 222" }, previousSchool: "Hillcrest International School", status: StudentStatus.ACTIVE, admissionDate: "2022-09-01" },
  { id: "S-302", admissionNo: "ZB-2026-002", fullName: "Chloe Zion Brooke", gender: Gender.FEMALE, dateOfBirth: "2008-07-22", classId: "Y12", streamId: "Y12-S", guardianId: "P-301", medicalInfo: { bloodGroup: "A+", allergies: ["Peanuts"], chronicConditions: "", emergencyContactName: "Richard Brooke", emergencyContactPhone: "+254 700 111 222" }, previousSchool: "Braeburn Garden Estate", status: StudentStatus.ACTIVE, admissionDate: "2020-09-01" },
  { id: "S-303", admissionNo: "ZB-2026-003", fullName: "Liam Kamau", gender: Gender.MALE, dateOfBirth: "2009-11-05", classId: "Y11", streamId: "Y11-A", guardianId: "P-302", medicalInfo: { bloodGroup: "B+", allergies: [], chronicConditions: "", emergencyContactName: "Patrick Kamau", emergencyContactPhone: "+254 722 333 444" }, previousSchool: "Rosslyn Academy", status: StudentStatus.ACTIVE, admissionDate: "2021-09-01" },
  { id: "S-304", admissionNo: "ZB-2026-004", fullName: "Sophia Amina Hassan", gender: Gender.FEMALE, dateOfBirth: "2010-01-18", classId: "Y10", streamId: "Y10-A", guardianId: "P-303", medicalInfo: { bloodGroup: "O-", allergies: [], chronicConditions: "", emergencyContactName: "Amina Hassan", emergencyContactPhone: "+254 733 444 555" }, previousSchool: "International School of Kenya (ISK)", status: StudentStatus.ACTIVE, admissionDate: "2022-09-01" },
  { id: "S-305", admissionNo: "ZB-2026-005", fullName: "Alexander Sterling", gender: Gender.MALE, dateOfBirth: "2008-05-10", classId: "Y12", streamId: "Y12-S", guardianId: "P-304", medicalInfo: { bloodGroup: "AB+", allergies: ["Dust"], chronicConditions: "", emergencyContactName: "Charles Sterling", emergencyContactPhone: "+254 711 555 666" }, previousSchool: "Kenton College Prep", status: StudentStatus.ACTIVE, admissionDate: "2020-09-01" },
  { id: "S-306", admissionNo: "ZB-2026-006", fullName: "Maya Nduta", gender: Gender.FEMALE, dateOfBirth: "2013-09-30", classId: "Y7", streamId: "Y7-A", guardianId: "P-302", medicalInfo: { bloodGroup: "A-", allergies: [], chronicConditions: "", emergencyContactName: "Patrick Kamau", emergencyContactPhone: "+254 722 333 444" }, previousSchool: "Banda School", status: StudentStatus.ACTIVE, admissionDate: "2023-09-01" }
];

const INITIAL_STAFF_3: Staff[] = [
  { id: "ST-301", employeeNo: "EMP-ZB01", fullName: "Dr. Alistair Brooke", email: "alistair.brooke@zionbrooke.ac.ke", phone: "+254 700 888 001", gender: Gender.MALE, type: StaffType.TEACHING, departmentId: "DEPT-ACAD", role: "Principal / CIE Officer", dateOfJoining: "2018-01-10", status: "Active", leaveBalance: 25, salary: 280000 },
  { id: "ST-302", employeeNo: "EMP-ZB02", fullName: "Mrs. Catherine Vance", email: "catherine.vance@zionbrooke.ac.ke", phone: "+254 700 888 002", gender: Gender.FEMALE, type: StaffType.TEACHING, departmentId: "DEPT-ACAD", role: "Vice Principal Academic", dateOfJoining: "2019-04-15", status: "Active", leaveBalance: 20, salary: 210000 },
  { id: "ST-303", employeeNo: "EMP-ZB03", fullName: "Mr. Emmanuel Mutua", email: "e.mutua@zionbrooke.ac.ke", phone: "+254 700 888 003", gender: Gender.MALE, type: StaffType.TEACHING, departmentId: "DEPT-ACAD", role: "Head of Cambridge Mathematics", dateOfJoining: "2020-08-01", status: "Active", leaveBalance: 18, salary: 145000 },
  { id: "ST-304", employeeNo: "EMP-ZB04", fullName: "Ms. Sarah Jenkins", email: "s.jenkins@zionbrooke.ac.ke", phone: "+254 700 888 004", gender: Gender.FEMALE, type: StaffType.TEACHING, departmentId: "DEPT-ACAD", role: "Cambridge English First Language Lead", dateOfJoining: "2021-01-10", status: "Active", leaveBalance: 16, salary: 138000 },
  { id: "ST-305", employeeNo: "EMP-ZB05", fullName: "Dr. David Omondi", email: "d.omondi@zionbrooke.ac.ke", phone: "+254 700 888 005", gender: Gender.MALE, type: StaffType.TEACHING, departmentId: "DEPT-ACAD", role: "IGCSE & A-Level Physics Lead", dateOfJoining: "2020-01-15", status: "Active", leaveBalance: 20, salary: 155000 }
];

const INITIAL_CLASSES_3: SchoolClass[] = [
  { id: "Y7", name: "Year 7 (Lower Secondary)", academicYearId: "2026", classTeacherId: "ST-304" },
  { id: "Y10", name: "Year 10 (IGCSE)", academicYearId: "2026", classTeacherId: "ST-303" },
  { id: "Y11", name: "Year 11 (IGCSE)", academicYearId: "2026", classTeacherId: "ST-305" },
  { id: "Y12", name: "Year 12 (AS Level)", academicYearId: "2026", classTeacherId: "ST-302" },
  { id: "Y13", name: "Year 13 (A2 Level)", academicYearId: "2026", classTeacherId: "ST-301" }
];

const INITIAL_STREAMS_3: ClassStream[] = [
  { id: "Y7-A", classId: "Y7", name: "Alpha" },
  { id: "Y10-A", classId: "Y10", name: "Alpha (IGCSE)" },
  { id: "Y10-B", classId: "Y10", name: "Beta (IGCSE)" },
  { id: "Y11-A", classId: "Y11", name: "Alpha (IGCSE)" },
  { id: "Y12-S", classId: "Y12", name: "AS Sciences" },
  { id: "Y13-S", classId: "Y13", name: "A2 Sciences" }
];

const INITIAL_TEACHER_SUBJECTS_3: TeacherSubjectAllocation[] = [
  { id: "TSA-301", staffId: "ST-303", subjectId: "SUB-CIE-MAT", classId: "Y10", streamId: "Y10-A" },
  { id: "TSA-302", staffId: "ST-304", subjectId: "SUB-CIE-ENG", classId: "Y10", streamId: "Y10-A" },
  { id: "TSA-303", staffId: "ST-305", subjectId: "SUB-CIE-PHY", classId: "Y10", streamId: "Y10-A" },
  { id: "TSA-304", staffId: "ST-303", subjectId: "SUB-CIE-MAT", classId: "Y11", streamId: "Y11-A" },
  { id: "TSA-305", staffId: "ST-305", subjectId: "SUB-CIE-PHY", classId: "Y12", streamId: "Y12-S" }
];

const INITIAL_EXAMS_3: Exam[] = [
  { id: "EX-CIE-ZB1", name: "Cambridge IGCSE & Checkpoint Series 1", termId: "Y2026-T1", academicYearId: "2026", examDate: "2026-03-25", gradingType: "Cambridge" },
  { id: "EX-CIE-ZB2", name: "Cambridge AS & A-Level Mock Examination", termId: "Y2026-T1", academicYearId: "2026", examDate: "2026-04-10", gradingType: "Cambridge" }
];

const INITIAL_EXAM_MARKS_3: ExamMark[] = [
  // Ethan Zion Brooke (S-301) - Year 10 IGCSE
  { id: "M-ZB-301-MAT", examId: "EX-CIE-ZB1", studentId: "S-301", subjectId: "SUB-CIE-MAT", marksObtained: 94, remarks: "Outstanding problem-solving logic. Grade A* achieved." },
  { id: "ZB-301-ENG", examId: "EX-CIE-ZB1", studentId: "S-301", subjectId: "SUB-CIE-ENG", marksObtained: 88, remarks: "Fluent analysis of literature texts. Grade A." },
  { id: "ZB-301-PHY", examId: "EX-CIE-ZB1", studentId: "S-301", subjectId: "SUB-CIE-PHY", marksObtained: 92, remarks: "Great experimental report accuracy. Grade A*." },
  { id: "ZB-301-CHM", examId: "EX-CIE-ZB1", studentId: "S-301", subjectId: "SUB-CIE-CHM", marksObtained: 86, remarks: "Strong organic chemistry understanding. Grade A." },
  { id: "ZB-301-BIO", examId: "EX-CIE-ZB1", studentId: "S-301", subjectId: "SUB-CIE-BIO", marksObtained: 91, remarks: "Exceptional cell biology diagrams. Grade A*." },
  { id: "ZB-301-ICT", examId: "EX-CIE-ZB1", studentId: "S-301", subjectId: "SUB-CIE-ICT", marksObtained: 96, remarks: "Mastery of programming & algorithm logic. Grade A*." },

  // Chloe Zion Brooke (S-302) - Year 12 AS Level
  { id: "M-ZB-302-MAT", examId: "EX-CIE-ZB2", studentId: "S-302", subjectId: "SUB-CIE-MAT", marksObtained: 91, remarks: "Excellent execution of pure mathematics & mechanics. Grade A*." },
  { id: "M-ZB-302-PHY", examId: "EX-CIE-ZB2", studentId: "S-302", subjectId: "SUB-CIE-PHY", marksObtained: 89, remarks: "Flawless physics practical data analysis. Grade A." },
  { id: "M-ZB-302-CHM", examId: "EX-CIE-ZB2", studentId: "S-302", subjectId: "SUB-CIE-CHM", marksObtained: 95, remarks: "Top in Kenya candidate standard. Grade A*." },

  // Liam Kamau (S-303) - Year 11 IGCSE
  { id: "M-ZB-303-MAT", examId: "EX-CIE-ZB1", studentId: "S-303", subjectId: "SUB-CIE-MAT", marksObtained: 82, remarks: "Solid understanding of extended geometry. Grade A." },
  { id: "M-ZB-303-ENG", examId: "EX-CIE-ZB1", studentId: "S-303", subjectId: "SUB-CIE-ENG", marksObtained: 85, remarks: "Strong narrative essay composition. Grade A." },
  { id: "M-ZB-303-PHY", examId: "EX-CIE-ZB1", studentId: "S-303", subjectId: "SUB-CIE-PHY", marksObtained: 78, remarks: "Good grasp of electricity & magnetism. Grade B." },

  // Sophia Amina Hassan (S-304) - Year 10 IGCSE
  { id: "M-ZB-304-MAT", examId: "EX-CIE-ZB1", studentId: "S-304", subjectId: "SUB-CIE-MAT", marksObtained: 89, remarks: "Impressive algebraic problem solving. Grade A." },
  { id: "M-ZB-304-ENG", examId: "EX-CIE-ZB1", studentId: "S-304", subjectId: "SUB-CIE-ENG", marksObtained: 94, remarks: "Superb prose & critical commentary. Grade A*." },
  { id: "M-ZB-304-BIO", examId: "EX-CIE-ZB1", studentId: "S-304", subjectId: "SUB-CIE-BIO", marksObtained: 90, remarks: "High distinction in genetics paper. Grade A*." },

  // Alexander Sterling (S-305) - Year 12 AS Level
  { id: "M-ZB-305-MAT", examId: "EX-CIE-ZB2", studentId: "S-305", subjectId: "SUB-CIE-MAT", marksObtained: 86, remarks: "A-Level calculus competency demonstrated. Grade A." },
  { id: "M-ZB-305-PHY", examId: "EX-CIE-ZB2", studentId: "S-305", subjectId: "SUB-CIE-PHY", marksObtained: 84, remarks: "Thorough understanding of quantum phenomena. Grade A." }
];

const INITIAL_FEE_BILLS_3: StudentFeeBill[] = [
  { id: "FB-301", studentId: "S-301", termId: "Y2026-T1", totalBilled: 180000, discount: 0, scholarship: 0, paidAmount: 180000, balance: 0 },
  { id: "FB-302", studentId: "S-302", termId: "Y2026-T1", totalBilled: 220000, discount: 0, scholarship: 0, paidAmount: 220000, balance: 0 },
  { id: "FB-303", studentId: "S-303", termId: "Y2026-T1", totalBilled: 180000, discount: 0, scholarship: 0, paidAmount: 120000, balance: 60000 },
  { id: "FB-304", studentId: "S-304", termId: "Y2026-T1", totalBilled: 180000, discount: 0, scholarship: 0, paidAmount: 180000, balance: 0 }
];

const INITIAL_RECEIPTS_3: FeeReceipt[] = [
  { id: "FR-301", billId: "FB-301", studentId: "S-301", amountPaid: 180000, date: "2026-01-12", paymentMethod: "Bank Transfer", referenceNo: "ZB_EQUIT_9011", receivedBy: "Bursar Accounts" },
  { id: "FR-302", billId: "FB-302", studentId: "S-302", amountPaid: 220000, date: "2026-01-10", paymentMethod: "Bank Transfer", referenceNo: "ZB_NCBA_4421", receivedBy: "Bursar Accounts" },
  { id: "FR-303", billId: "FB-303", studentId: "S-303", amountPaid: 120000, date: "2026-01-18", paymentMethod: "M-Pesa", referenceNo: "ZB_MP_88120", receivedBy: "Bursar Accounts" }
];

const INITIAL_BOOKS_3: Book[] = [
  { id: "BK-301", title: "Cambridge IGCSE Mathematics Extended (5th Ed)", author: "Ric Pimentel & Frankie Pimentel", isbn: "978-1382006", category: "Mathematics", totalCopies: 35, availableCopies: 30, locationRack: "CIE Shelf A1" },
  { id: "BK-302", title: "Cambridge IGCSE Physics Coursebook with Digital Access", author: "David Sang", isbn: "978-1108888", category: "Physics", totalCopies: 25, availableCopies: 22, locationRack: "CIE Shelf P2" },
  { id: "BK-303", title: "Cambridge International AS and A Level Chemistry", author: "Lawrie Ryan & Roger Norris", isbn: "978-1108863", category: "Chemistry", totalCopies: 20, availableCopies: 18, locationRack: "CIE Shelf C1" }
];

const INITIAL_BOOK_ISSUES_3: BookIssue[] = [
  { id: "BI-301", bookId: "BK-301", borrowerType: "Student", borrowerId: "S-301", borrowerName: "Ethan Zion Brooke", issueDate: "2026-01-15", dueDate: "2026-06-30", returnDate: "", fineAmount: 0, status: "Issued" },
  { id: "BI-302", bookId: "BK-302", borrowerType: "Student", borrowerId: "S-302", borrowerName: "Chloe Zion Brooke", issueDate: "2026-01-15", dueDate: "2026-06-30", returnDate: "", fineAmount: 0, status: "Issued" }
];

// Additional high-fidelity mock data arrays for School 2 (Savannah Heights School)
const INITIAL_TIMETABLE_ENTRIES_2: TimetableEntry[] = [
  { id: "TE2-01", classId: "C8", streamId: "C8-W", subjectId: "SUB-MAT", staffId: "ST-201", roomId: "RM-101", dayId: "MON", periodId: "P1", isDraft: false, published: true },
  { id: "TE2-02", classId: "G7", streamId: "G7-N", subjectId: "SUB-ENG", staffId: "ST-202", roomId: "RM-102", dayId: "MON", periodId: "P2", isDraft: false, published: true },
  { id: "TE2-03", classId: "G6", streamId: "G6-E", subjectId: "SUB-SCI", staffId: "ST-203", roomId: "LAB-SCI", dayId: "MON", periodId: "P3", isDraft: false, published: true }
];

const INITIAL_SUBSTITUTES_2: SubstituteLesson[] = [
  { id: "SUBST-201", originalEntryId: "TE2-01", date: "2026-06-15", originalTeacherId: "ST-201", substituteTeacherId: "ST-202", reason: "Mr. David Kiprop attending seminar", status: "Approved", notified: true }
];

const INITIAL_STAFF_ATTENDANCE_2: StaffAttendance[] = [
  { id: "SA-201", staffId: "ST-201", date: "2026-06-12", status: "Present", checkInTime: "07:35" },
  { id: "SA-202", staffId: "ST-202", date: "2026-06-12", status: "Present", checkInTime: "07:42" },
  { id: "SA-203", staffId: "ST-203", date: "2026-06-12", status: "Present", checkInTime: "07:30" },
  { id: "SA-204", staffId: "ST-204", date: "2026-06-12", status: "Present", checkInTime: "08:00" },
  { id: "SA-205", staffId: "ST-205", date: "2026-06-12", status: "Present", checkInTime: "06:45" }
];

const INITIAL_STUDENT_ATTENDANCE_2: StudentClassAttendance[] = [
  { id: "SATT-201", studentId: "S-201", classId: "C8", streamId: "C8-W", date: "2026-06-12", status: "Present", smsSent: false },
  { id: "SATT-202", studentId: "S-202", classId: "G7", streamId: "G7-N", date: "2026-06-12", status: "Present", smsSent: false },
  { id: "SATT-203", studentId: "S-203", classId: "G6", streamId: "G6-E", date: "2026-06-12", status: "Present", smsSent: false },
  { id: "SATT-204", studentId: "S-204", classId: "G7", streamId: "G7-N", date: "2026-06-12", status: "Present", smsSent: false }
];

const INITIAL_EXPENSES_2: SchoolExpense[] = [
  { id: "EXP-201", category: "Kitchen & Groceries", amount: 18500, date: "2026-06-11", description: "Purchased fresh meat and flour supplies for school canteen", approvedBy: "Mr. David Kiprop" },
  { id: "EXP-202", category: "Bus Maintenance", amount: 9500, date: "2026-06-12", description: "Tyre replacement and general alignment service", approvedBy: "Robert Mwanzia" }
];

const INITIAL_DMS_2: DirectMessage[] = [
  { id: "DM-201", senderId: "ST-201", senderName: "Mr. David Kiprop", recipientId: "P-201", recipientName: "Lydia Chepngetich Lagat", subject: "Austin's Continuous Assessment", content: "Dear Lydia, Austin's understanding of Mathematics has improved remarkably. Keep supporting him at home.", date: "2026-06-11 11:30:00", isRead: true },
  { id: "DM-202", senderId: "P-202", senderName: "Omar Juma Ahmed", recipientId: "ST-203", recipientName: "Dr. Evans Mwangi", subject: "Science Fair Preparation", content: "Hi Dr. Evans, Yusuf wants to create an electric generator model. What materials does he need?", date: "2026-06-13 15:45:00", isRead: false }
];

const INITIAL_STUDENT_TRANSPORT_2: StudentTransportAssignment[] = [
  { id: "TSA-201", studentId: "S-201", routeId: "RT-01", pickupPoint: "Highridge Shopping Center" },
  { id: "TSA-202", studentId: "S-202", routeId: "RT-02", pickupPoint: "Yaya Center Stopover" }
];

const INITIAL_DISCIPLINE_2: DisciplineIncident[] = [
  { id: "DI-201", studentId: "S-201", date: "2026-06-10", severity: "Low", incidentDescription: "Lateness during morning assembly.", actionTaken: "Given verbal warning and asked to record lateness reasons.", parentNotified: true, notifiedDate: "2026-06-10", status: "Resolved" }
];

const INITIAL_MEAL_SUBS_2: StudentMealSubscription[] = [
  { id: "MSUB-201", studentId: "S-201", planType: "Full Boarding", hasAllergies: false },
  { id: "MSUB-202", studentId: "S-202", planType: "Lunch Only", hasAllergies: true, allergyDetails: "Dust and direct peanut triggers" }
];

const INITIAL_FILES_2: SchoolFile[] = [
  { id: "F-201", name: "Austin_Lagat_Academic_Transcript_2025.pdf", type: "Academic Transcript", relatedToType: "Student", relatedId: "S-201", uploadDate: "2025-11-28", fileSize: "1.4 MB", uploaderName: "Beatrice Waweru" }
];

const INITIAL_ASSIGNMENTS_2: Assignment[] = [
  {
    id: "ASM-201",
    title: "Algebraic Simplification Challenge",
    description: "Simplify the expressions on page 42-43 of Calculus Made Simple textbook. Solve equations 1 to 10.",
    subjectId: "SUB-MAT",
    subjectName: "Mathematics",
    classId: "C8",
    className: "Class 8",
    dueDate: "2026-06-25",
    maxPoints: 20,
    assignedByStaffId: "ST-201",
    assignedByStaffName: "Mr. David Kiprop",
    dateCreated: "2026-06-12",
    submissionsCount: 1
  }
];

const INITIAL_SUBMISSIONS_2: AssignmentSubmission[] = [
  {
    id: "SUB-201",
    assignmentId: "ASM-201",
    studentId: "S-201",
    studentName: "Austin Kiprono Lagat",
    submissionDate: "2026-06-14",
    content: "Solved all equations in the textbook cleanly. Verified with teacher guide.",
    grade: "19/20",
    pointsAwarded: 19,
    feedback: "Exceptional speed and precision. Keep practicing the harder equations!",
    status: "Graded"
  }
];

const INITIAL_AUDIT_LOGS_2: SystemAuditLog[] = [
  { id: "LOG-201", timestamp: "2026-06-13 09:15:00", user: "Beatrice Waweru", role: "Teacher", action: "Published continuous assessment results for term 1", module: "Exams", ipAddress: "192.168.1.15" }
];

const INITIAL_REQUISITION_ITEMS_2: ProcurementRequisitionItem[] = [
  { id: "REQ-ITEM-201", requisitionId: "REQ-2026-H01", description: "Stainless Commercial Gas Cooker", quantity: 2, unitCost: 90000, totalCost: 180000 },
  { id: "REQ-ITEM-202", requisitionId: "REQ-2026-H02", description: "Chemistry Revision textbooks", quantity: 30, unitCost: 1500, totalCost: 45000 },
  { id: "REQ-ITEM-203", requisitionId: "REQ-2026-H02", description: "Mathematics revision guides", quantity: 10, unitCost: 2000, totalCost: 20000 }
];

const INITIAL_PROCUREMENT_APPROVALS_2: ProcurementApproval[] = [
  { id: "APP-201", requisitionId: "REQ-2026-H01", approverRole: "Department Head", approverName: "Robert Mwanzia", status: "Approved", comments: "Highly urgent replacement for broken kitchen gas burner.", date: "2026-06-10" },
  { id: "APP-202", requisitionId: "REQ-2026-H01", approverRole: "Finance", approverName: "Bursar James", status: "Approved", comments: "Validated within catering maintenance budgets.", date: "2026-06-11" }
];

const INITIAL_SUP_QUOTATIONS_2: SupplierQuotation[] = [
  { id: "QUO-2026-201", requisitionId: "REQ-2026-H01", supplierId: "SUPp-Albert", supplierName: "Albert Vegon", submittedDate: "2026-06-11", totalAmount: 180000, attachment: "quotes_kitchen_vegon.pdf", status: "Selected", validUntil: "2026-09-11" }
];

const INITIAL_QUOTATION_ITEMS_2: QuotationItem[] = [
  { id: "QI-201", quotationId: "QUO-2026-201", description: "Stainless Commercial Gas Cooker", quantity: 2, quotedUnitCost: 90000, totalCost: 180000 }
];

const INITIAL_PURCHASE_ORDERS_2: PurchaseOrder[] = [
  { id: "LPO-2026-201", requisitionId: "REQ-2026-H01", quotationId: "QUO-2026-201", supplierId: "SUPp-Albert", supplierName: "Albert Vegon", orderDate: "2026-06-12", deliveryDueDate: "2026-06-25", totalAmount: 180000, status: "Completed", termsAndConditions: "Standard delivery terms." }
];

const INITIAL_PURCHASE_ORDER_ITEMS_2: PurchaseOrderItem[] = [
  { id: "POI-201", purchaseOrderId: "LPO-2026-201", description: "Stainless Commercial Gas Cooker", quantity: 2, unitPrice: 90000, totalPrice: 180000 }
];

const INITIAL_GOODS_RECEIVED_NOTES_2: GoodsReceivedNote[] = [
  { id: "GRN-2026-201", purchaseOrderId: "LPO-2026-201", receivedDate: "2026-06-18", receiverName: "Receiver Mercy", deliveryType: "Full", qualityCheck: "Excellent", status: "Recorded" }
];

const INITIAL_GRN_ITEMS_2: GRNItem[] = [
  { id: "GRNI-201", grnId: "GRN-2026-201", description: "Stainless Commercial Gas Cooker", quantityOrdered: 2, quantityReceived: 2, quantityDamaged: 0, assetCreated: true }
];

const INITIAL_SUPPLIER_INVOICES_2: SupplierInvoice[] = [
  { id: "INV-VEG-9901", purchaseOrderId: "LPO-2026-201", grnId: "GRN-2026-201", invoiceDate: "2026-06-19", dueDate: "2026-07-19", totalAmount: 180000, status: "Paid", supplierId: "SUPp-Albert", supplierName: "Albert Vegon" }
];

const INITIAL_PAYMENT_VOUCHERS_2: ProcurementPaymentVoucher[] = [
  { id: "PV-2026-201", invoiceId: "INV-VEG-9901", supplierId: "SUPp-Albert", supplierName: "Albert Vegon", amount: 180000, paymentDate: "2026-06-22", paymentMethod: "M-Pesa", referenceNo: "MP-9812903", status: "Paid", approvedBy: "Bursar James" }
];

const INITIAL_PROCUREMENT_CONTRACTS_2: ProcurementContract[] = [
  { id: "CON-2026-201", supplierId: "SUPp-Albert", supplierName: "Albert Vegon", title: "Catering Supplies Agreement 2026", contractValue: 400000, startDate: "2026-01-01", endDate: "2026-12-31", status: "Active", documentAttachment: "contract_vegon_pdf.pdf", renewalAlertDays: 30 }
];

const INITIAL_PROCUREMENT_TENDERS_2: ProcurementTender[] = [
  { id: "TEN-2026-201", title: "Renovation of School Library Hall", category: "Building Construction", openingDate: "2026-06-10", closingDate: "2026-07-10", status: "Open", estimatedValue: 800000, description: "Tendering for general shelving installation, painting, and high-durability floor tiling." }
];

const INITIAL_TENDER_SUBMISSIONS_2: TenderSubmission[] = [
  { id: "SUBM-201", tenderId: "TEN-2026-201", supplierName: "Karen Builders Ltd", submissionDate: "2026-06-15", bidAmount: 780000, technicalScore: 85, financialScore: 90, status: "Submitted" }
];

const INITIAL_TENDER_EVALUATIONS_2: TenderEvaluation[] = [
  { id: "EVAL-201", tenderId: "TEN-2026-201", submissionId: "SUBM-201", evaluatorName: "Robert Mwanzia", score: 88, comments: "Very comprehensive layout blueprint proposal.", recommendation: "Highly Recommended", evaluationDate: "2026-06-18" }
];

const INITIAL_SUPPLIER_PERFORMANCE_2: SupplierPerformance[] = [
  { id: "SP-201", supplierId: "SUPp-Albert", supplierName: "Albert Vegon", deliveryRating: 4.8, qualityRating: 4.9, priceRating: 4.5, complianceStatus: "Compliant", scorecardComments: "Exceptional commercial kitchen delivery support.", evaluationDate: "2026-06-20" }
];

const INITIAL_PROCUREMENT_AUDITS_2: ProcurementAuditLog[] = [
  { id: "PA-201", timestamp: "2026-06-12T10:00:00Z", user: "Bursar James", role: "Bursar", action: "LPO Created", module: "Procurement", details: "LPO-2026-201 generated from approved requisition REQ-2026-H01" }
];

export const INITIAL_USER_ACCOUNTS: UserAccount[] = [
  {
    id: "usr-superadmin",
    schoolId: "all",
    schoolName: "Super Admin Central Portal",
    fullName: "Kevin Nyabuto",
    email: "dongletechnologies@gmail.com",
    phone: "0704247729",
    employeeNo: "DEV-001",
    role: UserRole.SUPER_ADMIN,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-admin",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Arthur Pendelton",
    email: "admin@eastportcollege.ac.ke",
    employeeNo: "DIR-001",
    role: UserRole.ADMIN,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch3-admin",
    schoolId: "school-3",
    schoolName: "Zion Brooke International School",
    fullName: "Zion Brooke Admin",
    email: "admin@zionbrooke.ac.ke",
    employeeNo: "DIR-003",
    role: UserRole.ADMIN,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch3-principal",
    schoolId: "school-3",
    schoolName: "Zion Brooke International School",
    fullName: "Dr. Alistair Brooke",
    email: "principal@zionbrooke.ac.ke",
    employeeNo: "DIR-004",
    role: UserRole.PRINCIPAL,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-principal",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "M.K.BENJAMIN",
    email: "BENJAMIN.MUTAI3@GMAIL.COM",
    phone: "0728723453",
    employeeNo: "DIR-002",
    role: UserRole.PRINCIPAL,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-principal-alt",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "M.K.BENJAMIN",
    email: "principal@eastportcollege.ac.ke",
    phone: "0728723453",
    employeeNo: "DIR-002",
    role: UserRole.PRINCIPAL,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-deputy",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Mrs. J. Kendi",
    email: "deputy@eastportcollege.ac.ke",
    employeeNo: "STF-101",
    role: UserRole.DEPUTY_PRINCIPAL,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-dean",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Mr. P. Njoroge",
    email: "dean@eastportcollege.ac.ke",
    employeeNo: "STF-102",
    role: UserRole.ACADEMIC_DEAN,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-bursar",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "SHARON BOWEN",
    email: "SHARONJBOWEN@GMAIL.COM",
    phone: "0722144252",
    employeeNo: "FIN-001",
    role: UserRole.ACCOUNTANT,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-bursar-alt",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "SHARON BOWEN",
    email: "bursar@eastportcollege.ac.ke",
    phone: "0722144252",
    employeeNo: "FIN-001",
    role: UserRole.ACCOUNTANT,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-teacher1",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Mwalimu Mwangi",
    email: "mwangi@eastportcollege.ac.ke",
    employeeNo: "TUT-001",
    role: UserRole.TEACHER,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-teacher2",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Madam Jane Achieng",
    email: "jane@eastportcollege.ac.ke",
    employeeNo: "TUT-002",
    role: UserRole.CLASS_TEACHER,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-librarian",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Miss A. Mwangi",
    email: "librarian@eastportcollege.ac.ke",
    employeeNo: "LIB-001",
    role: UserRole.LIBRARIAN,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-inventory",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Mr. O. Omondi",
    email: "inventory@eastportcollege.ac.ke",
    employeeNo: "STR-001",
    role: UserRole.INVENTORY_OFFICER,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-transport",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Mr. D. Mutua",
    email: "transport@eastportcollege.ac.ke",
    employeeNo: "TRN-001",
    role: UserRole.TRANSPORT_MANAGER,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-warden",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Mr. J. West",
    email: "warden@eastportcollege.ac.ke",
    employeeNo: "HST-001",
    role: UserRole.HOSTEL_WARDEN,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-nurse",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Sister Grace",
    email: "nurse@eastportcollege.ac.ke",
    employeeNo: "NRS-001",
    role: UserRole.NURSE,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-reception",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Miss C. Gakii",
    email: "reception@eastportcollege.ac.ke",
    employeeNo: "REC-001",
    role: UserRole.RECEPTIONIST,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-security",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Officer Juma",
    email: "security@eastportcollege.ac.ke",
    employeeNo: "SEC-001",
    role: UserRole.SECURITY_GUARD,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-auditor",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "CPA Francis Otieno",
    email: "auditor@eastportcollege.ac.ke",
    employeeNo: "AUD-001",
    role: UserRole.SYSTEM_AUDITOR,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-parent",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "John Kamau Kuria",
    email: "john.kamau@eastportcollege.ac.ke",
    role: UserRole.PARENT,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch1-student",
    schoolId: "school-1",
    schoolName: "Eastport International College",
    fullName: "Kelvin Kuria Kamau",
    email: "kelvin.kuria@eastportcollege.ac.ke",
    admissionNo: "EIC-2026-0101",
    role: UserRole.STUDENT,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch2-admin",
    schoolId: "school-2",
    schoolName: "Savannah Heights School",
    fullName: "Savannah Admin",
    email: "admin@savannahheights.sc.ke",
    role: UserRole.ADMIN,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch2-principal",
    schoolId: "school-2",
    schoolName: "Savannah Heights School",
    fullName: "Dr. Sarah Njuguna",
    email: "principal@savannahheights.sc.ke",
    role: UserRole.PRINCIPAL,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch2-bursar",
    schoolId: "school-2",
    schoolName: "Savannah Heights School",
    fullName: "Mr. Paul Rotich",
    email: "bursar@savannahheights.sc.ke",
    role: UserRole.ACCOUNTANT,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch2-teacher",
    schoolId: "school-2",
    schoolName: "Savannah Heights School",
    fullName: "Mr. James Omondi",
    email: "omondi@savannahheights.sc.ke",
    role: UserRole.TEACHER,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch2-transport",
    schoolId: "school-2",
    schoolName: "Savannah Heights School",
    fullName: "Mr. Harrison Wekesa",
    email: "transport@savannahheights.sc.ke",
    role: UserRole.TRANSPORT_MANAGER,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch2-nurse",
    schoolId: "school-2",
    schoolName: "Savannah Heights School",
    fullName: "Nurse Alice Mbole",
    email: "nurse@savannahheights.sc.ke",
    role: UserRole.NURSE,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch2-warden",
    schoolId: "school-2",
    schoolName: "Savannah Heights School",
    fullName: "Matron Rose Chepkemoi",
    email: "warden@savannahheights.sc.ke",
    role: UserRole.HOSTEL_WARDEN,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch2-parent",
    schoolId: "school-2",
    schoolName: "Savannah Heights School",
    fullName: "Mary Wanjiku Kiprop",
    email: "mary.wanjiku@savannahheights.sc.ke",
    role: UserRole.PARENT,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  },
  {
    id: "usr-sch2-student",
    schoolId: "school-2",
    schoolName: "Savannah Heights School",
    fullName: "Mercy Chebet Kiprop",
    email: "mercy.chebet@savannahheights.sc.ke",
    role: UserRole.STUDENT,
    passwordHash: "1234",
    status: "Active",
    createdAt: "2026-01-01"
  }
];

export class DTSchoolManagementDatabase {
  private static STORAGE_PREFIX = "dt_school_";
  private static LEGACY_STORAGE_PREFIX = "myshule_";
  private static GLOBAL_KEYS = ["registered_schools", "profile", "role_permissions", "audit_logs", "user_accounts", "deleted_user_ids", "pending_deletions"];

  private static getActiveSchoolId(): string {
    try {
      const rawProfile = localStorage.getItem(`${this.STORAGE_PREFIX}profile`) || localStorage.getItem(`${this.LEGACY_STORAGE_PREFIX}profile`);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile);
        if (parsed && parsed.id) {
          return parsed.id;
        }
      }
    } catch (e) {
      // ignore
    }
    return "school-1";
  }

  public static initialize(): void {
    // Safety check for role_permissions upgrade on existing runs: 
    // Always merge and sanitize role_permissions, stripping 'Student' from administrative and finance modules.
    const storedPermsRaw = localStorage.getItem(`${this.STORAGE_PREFIX}role_permissions`);
    let permsToSave: Record<string, string[]> = { ...INITIAL_ROLE_PERMISSIONS };
    if (storedPermsRaw) {
      try {
        const parsed = JSON.parse(storedPermsRaw);
        permsToSave = { ...INITIAL_ROLE_PERMISSIONS, ...parsed };
      } catch {
        permsToSave = { ...INITIAL_ROLE_PERMISSIONS };
      }
    }
    
    // Ensure all default roles from INITIAL_ROLE_PERMISSIONS exist in permsToSave
    Object.keys(INITIAL_ROLE_PERMISSIONS).forEach(modKey => {
      const defaultRoles = INITIAL_ROLE_PERMISSIONS[modKey] || [];
      const currentRoles = permsToSave[modKey] || [];
      defaultRoles.forEach(r => {
        if (!currentRoles.includes(r)) {
          currentRoles.push(r);
        }
      });
      permsToSave[modKey] = currentRoles;
    });
    
    // Explicit security boundary: Students must never have access to admin/staff/financial management modules
    const restrictedForStudent = [
      "students", "parents", "teachers", "non_teaching_staff", "reception", "visitor_gate_book",
      "admissions", "academics", "fees", "finance_ledger", "procurement", "inventory",
      "reports", "administration", "settings"
    ];
    restrictedForStudent.forEach(mod => {
      if (permsToSave[mod]) {
        permsToSave[mod] = permsToSave[mod].filter((r: string) => r !== "Student");
      }
    });

    this.save("role_permissions", permsToSave);

    const storedSchoolsRaw = localStorage.getItem(`${this.STORAGE_PREFIX}registered_schools`);
    if (!storedSchoolsRaw) {
      this.save("registered_schools", [{ ...INITIAL_PROFILE }, { ...INITIAL_PROFILE_2 }, { ...INITIAL_PROFILE_ZION }]);
    } else {
      try {
        const currentSchools = JSON.parse(storedSchoolsRaw) as SchoolProfile[];
        let dirty = false;

        // Ensure school-2 exists
        if (!currentSchools.some(s => s.id === "school-2")) {
          currentSchools.push({ ...INITIAL_PROFILE_2 });
          dirty = true;
        }

        // Ensure school-3 (Zion Brooke International School) exists
        if (!currentSchools.some(s => s.id === "school-3" || s.name.toLowerCase().includes("zion brooke"))) {
          currentSchools.push({ ...INITIAL_PROFILE_ZION });
          dirty = true;
        }

        // Backfill missing integration placeholders for all existing tenant profiles
        currentSchools.forEach((s, idx) => {
          if (!s.kraPin) { s.kraPin = idx === 0 ? "P051892341Z" : (idx === 1 ? "P058829104A" : `P05${Math.floor(10000000 + Math.random() * 80000000)}Z`); dirty = true; }
          if (!s.kraEtimsDeviceId) { s.kraEtimsDeviceId = `KRA-ETIMS-2026-00${idx + 1}`; dirty = true; }
          if (!s.kraEtimsBranchCode) { s.kraEtimsBranchCode = "00"; dirty = true; }
          if (!s.kraTaxExemptionNumber) { s.kraTaxExemptionNumber = `KRA-EXM-2025-${100 + idx}`; dirty = true; }
          if (!s.kraEtimsEnvironment) { s.kraEtimsEnvironment = "production"; dirty = true; }
          if (!s.kraTaxComplianceStatus) { s.kraTaxComplianceStatus = "Compliant"; dirty = true; }
          if (s.kraVatRegistered === undefined) { s.kraVatRegistered = false; dirty = true; }
          if (!s.kraPayeObligationNumber) { s.kraPayeObligationNumber = `PAYE-${8812000 + idx}`; dirty = true; }
          if (!s.nemisCode) { s.nemisCode = `NEMIS-SCH-${10000 + idx * 102}`; dirty = true; }
          if (!s.moeRegNumber) { s.moeRegNumber = `MOE/PE/2021/${3000 + idx}`; dirty = true; }
        });

        if (dirty) {
          this.save("registered_schools", currentSchools);
        }
      } catch (e) {
        // ignore
      }
    }

    const storedProfileRaw = localStorage.getItem(`${this.STORAGE_PREFIX}profile`);
    if (!storedProfileRaw) {
      this.save("profile", INITIAL_PROFILE);
    } else {
      try {
        const currentProf = JSON.parse(storedProfileRaw) as SchoolProfile;
        let dirty = false;
        if (!currentProf.kraPin) { currentProf.kraPin = "P051892341Z"; dirty = true; }
        if (!currentProf.kraEtimsDeviceId) { currentProf.kraEtimsDeviceId = "KRA-ETIMS-2026-001"; dirty = true; }
        if (!currentProf.kraEtimsBranchCode) { currentProf.kraEtimsBranchCode = "00"; dirty = true; }
        if (!currentProf.kraTaxExemptionNumber) { currentProf.kraTaxExemptionNumber = "KRA-EXM-2024-882"; dirty = true; }
        if (!currentProf.kraEtimsEnvironment) { currentProf.kraEtimsEnvironment = "production"; dirty = true; }
        if (!currentProf.kraTaxComplianceStatus) { currentProf.kraTaxComplianceStatus = "Compliant"; dirty = true; }
        if (currentProf.kraVatRegistered === undefined) { currentProf.kraVatRegistered = false; dirty = true; }
        if (!currentProf.kraPayeObligationNumber) { currentProf.kraPayeObligationNumber = "PAYE-9921200"; dirty = true; }
        if (!currentProf.nemisCode) { currentProf.nemisCode = "NEMIS-SCH-10023"; dirty = true; }
        if (!currentProf.moeRegNumber) { currentProf.moeRegNumber = "MOE/PE/2018/3421"; dirty = true; }
        if (dirty) {
          this.save("profile", currentProf);
        }
      } catch (e) {
        // ignore
      }
    }

    const deletedUserIds = this.get<string[]>("deleted_user_ids") || [];
    const storedUserAccountsRaw = localStorage.getItem(`${this.STORAGE_PREFIX}user_accounts`);
    if (!storedUserAccountsRaw) {
      const filteredDefaults = INITIAL_USER_ACCOUNTS.filter(acc => !deletedUserIds.includes(acc.id) && !deletedUserIds.includes(acc.email));
      this.save("user_accounts", filteredDefaults);
    } else {
      try {
        const parsed = JSON.parse(storedUserAccountsRaw);
        let updated = false;
        // Filter out any users that were previously marked deleted
        const newAccs = parsed.filter((acc: any) => !deletedUserIds.includes(acc.id) && !deletedUserIds.includes(acc.email));
        if (newAccs.length !== parsed.length) {
          updated = true;
        }

        // Ensure every default account from INITIAL_USER_ACCOUNTS exists in user_accounts UNLESS DELETED
        INITIAL_USER_ACCOUNTS.forEach(defaultAcc => {
          if (deletedUserIds.includes(defaultAcc.id) || deletedUserIds.includes(defaultAcc.email)) {
            return;
          }
          const exists = newAccs.some((acc: any) => acc.id === defaultAcc.id || acc.email === defaultAcc.email);
          if (!exists) {
            newAccs.push(defaultAcc);
            updated = true;
          }
        });

        // Ensure Super Admin details match
        newAccs.forEach((acc: any) => {
          if (acc.role === "Super Admin" || acc.id === "usr-superadmin") {
            if (acc.email !== "dongletechnologies@gmail.com" || acc.fullName !== "Kevin Nyabuto") {
              acc.email = "dongletechnologies@gmail.com";
              acc.fullName = "Kevin Nyabuto";
              acc.phone = "0704247729";
              acc.employeeNo = "DEV-001";
              acc.passwordHash = "1234";
              updated = true;
            }
          }
        });

        if (updated) {
          this.save("user_accounts", newAccs);
        }
      } catch (e) {
        const filteredDefaults = INITIAL_USER_ACCOUNTS.filter(acc => !deletedUserIds.includes(acc.id) && !deletedUserIds.includes(acc.email));
        this.save("user_accounts", filteredDefaults);
      }
    }

    // Migrate legacy un-prefixed keys to school-1 partitioned keys
    const legacyKeys = [
      "years", "terms", "classes", "streams", "subjects", "rooms", "staff", "parents", "students", "applicants", "teacher_subjects",
      "timetable_periods", "timetable_days", "timetable_entries", "teacher_workload", "subject_requirements", "substitute_lessons",
      "staff_attendance", "student_attendance", "exams", "grading_scales", "exam_marks", "fee_categories", "fee_structures", "fee_bills",
      "fee_receipts", "expenses", "announcements", "dms", "books", "book_issues", "assets", "vehicles", "routes", "student_transport",
      "dorms", "beds", "discipline", "clinic", "meals", "meal_subs", "files", "assignments", "assignment_submissions", "events", "event_participants", "principal_todos",
      "procurement_requisitions", "procurement_requisition_items", "procurement_approvals", "supplier_quotations", "quotation_items",
      "purchase_orders", "purchase_order_items", "goods_received_notes", "grn_items", "supplier_invoices", "payment_vouchers", "contracts", "tenders",
      "tender_submissions", "tender_evaluations", "supplier_performance", "procurement_budgets", "procurement_budget_lines", "procurement_audit_logs"
    ];

    legacyKeys.forEach(key => {
      const legacyValue = localStorage.getItem(`${this.STORAGE_PREFIX}${key}`);
      if (legacyValue) {
        const partitionedKey = `${this.STORAGE_PREFIX}school-1_${key}`;
        if (!localStorage.getItem(partitionedKey)) {
          localStorage.setItem(partitionedKey, legacyValue);
        }
      }
    });

    // Seed all school partitions
    this.seedSchoolData("school-1", false);
    this.seedSchoolData("school-2", true);
    this.seedSchoolData("school-3", "school-3");

    // Migration to populate newly introduced mock data if they are empty or missing
    try {
      const p2 = `${this.STORAGE_PREFIX}school-2_`;
      const emptyCheckKeys = [
        { key: "timetable_entries", data: INITIAL_TIMETABLE_ENTRIES_2 },
        { key: "substitute_lessons", data: INITIAL_SUBSTITUTES_2 },
        { key: "staff_attendance", data: INITIAL_STAFF_ATTENDANCE_2 },
        { key: "student_attendance", data: INITIAL_STUDENT_ATTENDANCE_2 },
        { key: "expenses", data: INITIAL_EXPENSES_2 },
        { key: "dms", data: INITIAL_DMS_2 },
        { key: "student_transport", data: INITIAL_STUDENT_TRANSPORT_2 },
        { key: "discipline", data: INITIAL_DISCIPLINE_2 },
        { key: "meal_subs", data: INITIAL_MEAL_SUBS_2 },
        { key: "files", data: INITIAL_FILES_2 },
        { key: "audit_logs", data: INITIAL_AUDIT_LOGS_2 },
        { key: "assignments", data: INITIAL_ASSIGNMENTS_2 },
        { key: "assignment_submissions", data: INITIAL_SUBMISSIONS_2 },
        { key: "procurement_requisition_items", data: INITIAL_REQUISITION_ITEMS_2 },
        { key: "procurement_approvals", data: INITIAL_PROCUREMENT_APPROVALS_2 },
        { key: "supplier_quotations", data: INITIAL_SUP_QUOTATIONS_2 },
        { key: "quotation_items", data: INITIAL_QUOTATION_ITEMS_2 },
        { key: "purchase_orders", data: INITIAL_PURCHASE_ORDERS_2 },
        { key: "purchase_order_items", data: INITIAL_PURCHASE_ORDER_ITEMS_2 },
        { key: "goods_received_notes", data: INITIAL_GOODS_RECEIVED_NOTES_2 },
        { key: "grn_items", data: INITIAL_GRN_ITEMS_2 },
        { key: "supplier_invoices", data: INITIAL_SUPPLIER_INVOICES_2 },
        { key: "payment_vouchers", data: INITIAL_PAYMENT_VOUCHERS_2 },
        { key: "contracts", data: INITIAL_PROCUREMENT_CONTRACTS_2 },
        { key: "tenders", data: INITIAL_PROCUREMENT_TENDERS_2 },
        { key: "tender_submissions", data: INITIAL_TENDER_SUBMISSIONS_2 },
        { key: "tender_evaluations", data: INITIAL_TENDER_EVALUATIONS_2 },
        { key: "supplier_performance", data: INITIAL_SUPPLIER_PERFORMANCE_2 },
        { key: "procurement_audit_logs", data: INITIAL_PROCUREMENT_AUDITS_2 }
      ];

      emptyCheckKeys.forEach(({ key, data }) => {
        const stored = localStorage.getItem(`${p2}${key}`);
        if (!stored || stored === "[]") {
          localStorage.setItem(`${p2}${key}`, JSON.stringify(data));
        }
      });
    } catch (e) {
      // ignore
    }

    // Dynamic migration to remove cached " (CBC)" in older local storage setups
    try {
      const activeSchoolId = this.getActiveSchoolId();
      const classesRaw = localStorage.getItem(`${this.STORAGE_PREFIX}${activeSchoolId}_classes`);
      if (classesRaw) {
        const parsed: any[] = JSON.parse(classesRaw);
        let modified = false;
        const updated = parsed.map((cls) => {
          if (cls && typeof cls.name === "string" && cls.name.includes(" (CBC)")) {
            modified = true;
            return { ...cls, name: cls.name.replace(" (CBC)", "") };
          }
          return cls;
        });
        if (modified) {
          this.save("classes", updated);
        }
      }
    } catch (e) {
      // ignore
    }

    // Dynamic migration to ensure Saturday and Sunday exist in stored meals and timetable_days
    try {
      ["school-1", "school-2", "school-3"].forEach((schId) => {
        const mealsKey = `${this.STORAGE_PREFIX}${schId}_meals`;
        const rawMeals = localStorage.getItem(mealsKey);
        if (rawMeals) {
          const parsedMeals: any[] = JSON.parse(rawMeals);
          const hasSat = parsedMeals.some((m) => m && m.dayOfWeek && m.dayOfWeek.toLowerCase() === "saturday");
          const hasSun = parsedMeals.some((m) => m && m.dayOfWeek && m.dayOfWeek.toLowerCase() === "sunday");
          if (!hasSat || !hasSun) {
            const updated = [...parsedMeals];
            if (!hasSat) {
              updated.push({ id: "MP-6", dayOfWeek: "Saturday", breakfast: "Tea & Fried Eggs with Pancakes", lunch: "Githeri Special & Avocado", dinner: "Ugali, Fried Fish & Greens" });
            }
            if (!hasSun) {
              updated.push({ id: "MP-7", dayOfWeek: "Sunday", breakfast: "Mandazi & Spiced Milk Tea", lunch: "Chicken Rice Pilau & Fresh Juice", dinner: "Chapati, Beef Stew & Cabbage" });
            }
            localStorage.setItem(mealsKey, JSON.stringify(updated));
          }
        }

        const daysKey = `${this.STORAGE_PREFIX}${schId}_timetable_days`;
        const rawDays = localStorage.getItem(daysKey);
        if (rawDays) {
          const parsedDays: any[] = JSON.parse(rawDays);
          const hasSat = parsedDays.some((d) => d && d.name && d.name.toLowerCase() === "saturday");
          const hasSun = parsedDays.some((d) => d && d.name && d.name.toLowerCase() === "sunday");
          if (!hasSat || !hasSun) {
            const updated = [...parsedDays];
            if (!hasSat) updated.push({ id: "SAT", name: "Saturday" });
            if (!hasSun) updated.push({ id: "SUN", name: "Sunday" });
            localStorage.setItem(daysKey, JSON.stringify(updated));
          }
        }

        const permsKey = `${this.STORAGE_PREFIX}${schId}_role_permissions`;
        const rawPerms = localStorage.getItem(permsKey);
        if (rawPerms) {
          const parsedPerms: Record<string, string[]> = JSON.parse(rawPerms);
          const reqMealsRoles = ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Teacher", "Class Teacher", "Hostel Warden", "Nurse / Clinic Officer", "Store Manager", "Receptionist", "Parent / Guardian", "Student", "System Auditor"];
          if (!parsedPerms.meals || parsedPerms.meals.length < reqMealsRoles.length) {
            parsedPerms.meals = Array.from(new Set([...(parsedPerms.meals || []), ...reqMealsRoles]));
            localStorage.setItem(permsKey, JSON.stringify(parsedPerms));
          }
        }

        const assetsKey = `${this.STORAGE_PREFIX}${schId}_assets`;
        const rawAssets = localStorage.getItem(assetsKey);
        if (rawAssets) {
          try {
            const parsedAssets: SchoolAsset[] = JSON.parse(rawAssets);
            let dirty = false;
            INITIAL_ASSETS.forEach((initA) => {
              if (!parsedAssets.some((a) => a.id === initA.id || a.name === initA.name)) {
                parsedAssets.push(initA);
                dirty = true;
              }
            });
            if (dirty) {
              localStorage.setItem(assetsKey, JSON.stringify(parsedAssets));
            }
          } catch {
            localStorage.setItem(assetsKey, JSON.stringify(INITIAL_ASSETS));
          }
        }
      });
    } catch (e) {
      // ignore
    }

    // Automatically ensure cached active profile matches Eastport International College
    try {
      const currentProfile = this.get<SchoolProfile>("profile");
      if (currentProfile) {
        let dirty = false;
        if (currentProfile.name !== "Eastport International College" || currentProfile.email !== "eastportinternationalcollege@gmail.com" || !currentProfile.phone.includes("757")) {
          currentProfile.name = "Eastport International College";
          currentProfile.motto = "Excellence in Tertiary Education, Leadership & Innovation";
          currentProfile.address = "Chai Plaza 2nd Floor, Kenyatta Street, P.O. Box 2112 - 20200, Kericho Town CBD, Kenya";
          currentProfile.postalAddress = "P.O. Box 2112 - 20200, Kericho, Kenya";
          currentProfile.location = "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD";
          currentProfile.phone = "+254 757 478 077 / +254 787 185 959";
          currentProfile.email = "eastportinternationalcollege@gmail.com";
          currentProfile.website = "www.eastportinternationalcollege.co.ke";
          currentProfile.educationSystem = "tertiary";
          currentProfile.schoolType = "tertiary";
          dirty = true;
        }
        if (dirty) {
          this.save("profile", currentProfile);
        }
      } else {
        this.save("profile", INITIAL_PROFILE);
      }
    } catch (e) {
      console.warn("College context migration skipped:", e);
    }
  }

  public static seedSchoolData(schoolId: string, schoolTypeOption?: boolean | string): void {
    const prefix = `${this.STORAGE_PREFIX}${schoolId}_`;
    if (localStorage.getItem(`${prefix}students`)) {
      return; // Already seeded!
    }

    const saveDirect = (key: string, data: any) => {
      localStorage.setItem(`${prefix}${key}`, JSON.stringify(data));
    };

    if (schoolId === "school-3" || schoolTypeOption === "school-3") {
      saveDirect("years", INITIAL_ACADEMIC_YEARS);
      saveDirect("terms", INITIAL_TERMS);
      saveDirect("classes", INITIAL_CLASSES_3);
      saveDirect("streams", INITIAL_STREAMS_3);
      saveDirect("subjects", INITIAL_SUBJECTS);
      saveDirect("rooms", INITIAL_ROOMS);
      saveDirect("staff", INITIAL_STAFF_3);
      saveDirect("parents", INITIAL_PARENTS_3);
      saveDirect("students", INITIAL_STUDENTS_3);
      saveDirect("applicants", INITIAL_APPLICANTS);
      saveDirect("teacher_subjects", INITIAL_TEACHER_SUBJECTS_3);
      
      saveDirect("timetable_periods", INITIAL_PERIODS);
      saveDirect("timetable_days", INITIAL_DAYS);
      saveDirect("timetable_entries", INITIAL_TIMETABLE_ENTRIES_2);
      saveDirect("teacher_workload", INITIAL_TEACHER_WORKLOAD);
      saveDirect("subject_requirements", INITIAL_SUBJECT_REQUIREMENTS);
      saveDirect("substitute_lessons", INITIAL_SUBSTITUTES_2);

      saveDirect("staff_attendance", INITIAL_STAFF_ATTENDANCE_2);
      saveDirect("student_attendance", INITIAL_STUDENT_ATTENDANCE_2);
      saveDirect("exams", INITIAL_EXAMS_3);
      saveDirect("grading_scales", INITIAL_GRADING_SCALES);
      saveDirect("exam_marks", INITIAL_EXAM_MARKS_3);
      saveDirect("fee_categories", INITIAL_FEE_CATEGORIES);
      saveDirect("fee_structures", INITIAL_FEE_STRUCTURES);
      saveDirect("fee_bills", INITIAL_FEE_BILLS_3);
      saveDirect("fee_receipts", INITIAL_RECEIPTS_3);
      saveDirect("expenses", INITIAL_EXPENSES_2);
      saveDirect("announcements", INITIAL_ANNOUNCEMENTS);
      saveDirect("dms", INITIAL_DMS_2);
      saveDirect("books", INITIAL_BOOKS_3);
      saveDirect("book_issues", INITIAL_BOOK_ISSUES_3);
      saveDirect("assets", INITIAL_ASSETS);
      saveDirect("vehicles", INITIAL_VEHICLES);
      saveDirect("routes", INITIAL_ROUTES);
      saveDirect("student_transport", INITIAL_STUDENT_TRANSPORT_2);
      saveDirect("dorms", INITIAL_DORMS);
      saveDirect("beds", INITIAL_BEDS);
      saveDirect("discipline", INITIAL_DISCIPLINE_2);
      saveDirect("clinic", INITIAL_CLINIC_2);
      saveDirect("meals", INITIAL_MEALS);
      saveDirect("meal_subs", INITIAL_MEAL_SUBS_2);
      saveDirect("files", INITIAL_FILES_2);
      saveDirect("audit_logs", INITIAL_AUDIT_LOGS_2);
      saveDirect("assignments", INITIAL_ASSIGNMENTS_2);
      saveDirect("assignment_submissions", INITIAL_SUBMISSIONS_2);
      saveDirect("events", INITIAL_EVENTS);
      saveDirect("event_participants", INITIAL_EVENT_PARTICIPANTS);
      saveDirect("principal_todos", INITIAL_PRINCIPAL_TODOS_2);

      saveDirect("procurement_requisitions", INITIAL_PROCUREMENT_REQUISITIONS_2);
      saveDirect("procurement_requisition_items", INITIAL_REQUISITION_ITEMS_2);
      saveDirect("procurement_approvals", INITIAL_PROCUREMENT_APPROVALS_2);
      saveDirect("supplier_quotations", INITIAL_SUP_QUOTATIONS_2);
      saveDirect("quotation_items", INITIAL_QUOTATION_ITEMS_2);
      saveDirect("purchase_orders", INITIAL_PURCHASE_ORDERS_2);
      saveDirect("purchase_order_items", INITIAL_PURCHASE_ORDER_ITEMS_2);
      saveDirect("goods_received_notes", INITIAL_GOODS_RECEIVED_NOTES_2);
      saveDirect("grn_items", INITIAL_GRN_ITEMS_2);
      saveDirect("supplier_invoices", INITIAL_SUPPLIER_INVOICES_2);
      saveDirect("supplier_invoice_items", []);
      saveDirect("payment_vouchers", INITIAL_PAYMENT_VOUCHERS_2);
      saveDirect("contracts", INITIAL_PROCUREMENT_CONTRACTS_2);
      saveDirect("contract_milestones", []);
      saveDirect("tenders", INITIAL_PROCUREMENT_TENDERS_2);
      saveDirect("tender_submissions", INITIAL_TENDER_SUBMISSIONS_2);
      saveDirect("tender_evaluations", INITIAL_TENDER_EVALUATIONS_2);
      saveDirect("supplier_performance", INITIAL_SUPPLIER_PERFORMANCE_2);
      saveDirect("procurement_budgets", INITIAL_PROCUREMENT_BUDGETS);
      saveDirect("procurement_budget_lines", INITIAL_PROCUREMENT_BUDGET_LINES);
      saveDirect("procurement_audit_logs", INITIAL_PROCUREMENT_AUDITS_2);
    } else if (schoolTypeOption === true || schoolId === "school-2") {
      saveDirect("years", INITIAL_ACADEMIC_YEARS);
      saveDirect("terms", INITIAL_TERMS);
      saveDirect("classes", INITIAL_CLASSES_2);
      saveDirect("streams", INITIAL_STREAMS_2);
      saveDirect("subjects", INITIAL_SUBJECTS);
      saveDirect("rooms", INITIAL_ROOMS);
      saveDirect("staff", INITIAL_STAFF_2);
      saveDirect("parents", INITIAL_PARENTS_2);
      saveDirect("students", INITIAL_STUDENTS_2);
      saveDirect("applicants", INITIAL_APPLICANTS);
      saveDirect("teacher_subjects", INITIAL_TEACHER_SUBJECTS_2);
      
      saveDirect("timetable_periods", INITIAL_PERIODS);
      saveDirect("timetable_days", INITIAL_DAYS);
      saveDirect("timetable_entries", INITIAL_TIMETABLE_ENTRIES_2);
      saveDirect("teacher_workload", INITIAL_TEACHER_WORKLOAD);
      saveDirect("subject_requirements", INITIAL_SUBJECT_REQUIREMENTS);
      saveDirect("substitute_lessons", INITIAL_SUBSTITUTES_2);

      saveDirect("staff_attendance", INITIAL_STAFF_ATTENDANCE_2);
      saveDirect("student_attendance", INITIAL_STUDENT_ATTENDANCE_2);
      saveDirect("exams", INITIAL_EXAMS_2);
      saveDirect("grading_scales", INITIAL_GRADING_SCALES);
      saveDirect("exam_marks", INITIAL_EXAM_MARKS_2);
      saveDirect("fee_categories", INITIAL_FEE_CATEGORIES);
      saveDirect("fee_structures", INITIAL_FEE_STRUCTURES);
      saveDirect("fee_bills", INITIAL_FEE_BILLS_2);
      saveDirect("fee_receipts", INITIAL_RECEIPTS_2);
      saveDirect("expenses", INITIAL_EXPENSES_2);
      saveDirect("announcements", INITIAL_ANNOUNCEMENTS);
      saveDirect("dms", INITIAL_DMS_2);
      saveDirect("books", INITIAL_BOOKS_2);
      saveDirect("book_issues", INITIAL_BOOK_ISSUES_2);
      saveDirect("assets", INITIAL_ASSETS);
      saveDirect("vehicles", INITIAL_VEHICLES);
      saveDirect("routes", INITIAL_ROUTES);
      saveDirect("student_transport", INITIAL_STUDENT_TRANSPORT_2);
      saveDirect("dorms", INITIAL_DORMS);
      saveDirect("beds", INITIAL_BEDS);
      saveDirect("discipline", INITIAL_DISCIPLINE_2);
      saveDirect("clinic", INITIAL_CLINIC_2);
      saveDirect("meals", INITIAL_MEALS);
      saveDirect("meal_subs", INITIAL_MEAL_SUBS_2);
      saveDirect("files", INITIAL_FILES_2);
      saveDirect("audit_logs", INITIAL_AUDIT_LOGS_2);
      saveDirect("assignments", INITIAL_ASSIGNMENTS_2);
      saveDirect("assignment_submissions", INITIAL_SUBMISSIONS_2);
      saveDirect("events", INITIAL_EVENTS);
      saveDirect("event_participants", INITIAL_EVENT_PARTICIPANTS);
      saveDirect("principal_todos", INITIAL_PRINCIPAL_TODOS_2);

      saveDirect("procurement_requisitions", INITIAL_PROCUREMENT_REQUISITIONS_2);
      saveDirect("procurement_requisition_items", INITIAL_REQUISITION_ITEMS_2);
      saveDirect("procurement_approvals", INITIAL_PROCUREMENT_APPROVALS_2);
      saveDirect("supplier_quotations", INITIAL_SUP_QUOTATIONS_2);
      saveDirect("quotation_items", INITIAL_QUOTATION_ITEMS_2);
      saveDirect("purchase_orders", INITIAL_PURCHASE_ORDERS_2);
      saveDirect("purchase_order_items", INITIAL_PURCHASE_ORDER_ITEMS_2);
      saveDirect("goods_received_notes", INITIAL_GOODS_RECEIVED_NOTES_2);
      saveDirect("grn_items", INITIAL_GRN_ITEMS_2);
      saveDirect("supplier_invoices", INITIAL_SUPPLIER_INVOICES_2);
      saveDirect("supplier_invoice_items", []);
      saveDirect("payment_vouchers", INITIAL_PAYMENT_VOUCHERS_2);
      saveDirect("contracts", INITIAL_PROCUREMENT_CONTRACTS_2);
      saveDirect("contract_milestones", []);
      saveDirect("tenders", INITIAL_PROCUREMENT_TENDERS_2);
      saveDirect("tender_submissions", INITIAL_TENDER_SUBMISSIONS_2);
      saveDirect("tender_evaluations", INITIAL_TENDER_EVALUATIONS_2);
      saveDirect("supplier_performance", INITIAL_SUPPLIER_PERFORMANCE_2);
      saveDirect("procurement_budgets", INITIAL_PROCUREMENT_BUDGETS);
      saveDirect("procurement_budget_lines", INITIAL_PROCUREMENT_BUDGET_LINES);
      saveDirect("procurement_audit_logs", INITIAL_PROCUREMENT_AUDITS_2);
    } else {
      saveDirect("years", INITIAL_ACADEMIC_YEARS);
      saveDirect("terms", INITIAL_TERMS);
      saveDirect("classes", INITIAL_CLASSES);
      saveDirect("streams", INITIAL_STREAMS);
      saveDirect("subjects", INITIAL_SUBJECTS);
      saveDirect("rooms", INITIAL_ROOMS);
      saveDirect("staff", INITIAL_STAFF);
      saveDirect("parents", INITIAL_PARENTS);
      saveDirect("students", INITIAL_STUDENTS);
      saveDirect("applicants", INITIAL_APPLICANTS);
      saveDirect("teacher_subjects", INITIAL_TEACHER_SUBJECTS);
      
      saveDirect("timetable_periods", INITIAL_PERIODS);
      saveDirect("timetable_days", INITIAL_DAYS);
      saveDirect("timetable_entries", INITIAL_TIMETABLE_ENTRIES);
      saveDirect("teacher_workload", INITIAL_TEACHER_WORKLOAD);
      saveDirect("subject_requirements", INITIAL_SUBJECT_REQUIREMENTS);
      saveDirect("substitute_lessons", INITIAL_SUBSTITUTES);

      saveDirect("staff_attendance", INITIAL_STAFF_ATTENDANCE);
      saveDirect("student_attendance", INITIAL_STUDENT_ATTENDANCE);
      saveDirect("exams", INITIAL_EXAMS);
      saveDirect("grading_scales", INITIAL_GRADING_SCALES);
      saveDirect("exam_marks", INITIAL_EXAM_MARKS);
      saveDirect("fee_categories", INITIAL_FEE_CATEGORIES);
      saveDirect("fee_structures", INITIAL_FEE_STRUCTURES);
      saveDirect("fee_bills", INITIAL_FEE_BILLS);
      saveDirect("fee_receipts", INITIAL_RECEIPTS);
      saveDirect("expenses", INITIAL_EXPENSES);
      saveDirect("announcements", INITIAL_ANNOUNCEMENTS);
      saveDirect("dms", INITIAL_DMS);
      saveDirect("books", INITIAL_BOOKS);
      saveDirect("book_issues", INITIAL_BOOK_ISSUES);
      saveDirect("assets", INITIAL_ASSETS);
      saveDirect("vehicles", INITIAL_VEHICLES);
      saveDirect("routes", INITIAL_ROUTES);
      saveDirect("student_transport", INITIAL_STUDENT_TRANSPORT);
      saveDirect("dorms", INITIAL_DORMS);
      saveDirect("beds", INITIAL_BEDS);
      saveDirect("discipline", INITIAL_DISCIPLINE);
      saveDirect("clinic", INITIAL_CLINIC);
      saveDirect("meals", INITIAL_MEALS);
      saveDirect("meal_subs", INITIAL_MEAL_SUBS);
      saveDirect("files", INITIAL_FILES);
      saveDirect("audit_logs", INITIAL_AUDIT_LOGS);
      saveDirect("assignments", INITIAL_ASSIGNMENTS);
      saveDirect("assignment_submissions", INITIAL_SUBMISSIONS);
      saveDirect("events", INITIAL_EVENTS);
      saveDirect("event_participants", INITIAL_EVENT_PARTICIPANTS);
      saveDirect("principal_todos", INITIAL_PRINCIPAL_TODOS);

      saveDirect("procurement_requisitions", INITIAL_PROCUREMENT_REQUISITIONS);
      saveDirect("procurement_requisition_items", INITIAL_PROCUREMENT_REQUISITION_ITEMS);
      saveDirect("procurement_approvals", INITIAL_PROCUREMENT_APPROVALS);
      saveDirect("supplier_quotations", INITIAL_SUP_QUOTATIONS);
      saveDirect("quotation_items", INITIAL_QUOTATION_ITEMS);
      saveDirect("purchase_orders", INITIAL_PURCHASE_ORDERS);
      saveDirect("purchase_order_items", INITIAL_PURCHASE_ORDER_ITEMS);
      saveDirect("goods_received_notes", INITIAL_GOODS_RECEIVED_NOTES);
      saveDirect("grn_items", INITIAL_GRN_ITEMS);
      saveDirect("supplier_invoices", INITIAL_SUPPLIER_INVOICES);
      saveDirect("supplier_invoice_items", []);
      saveDirect("payment_vouchers", INITIAL_PAYMENT_VOUCHERS);
      saveDirect("contracts", INITIAL_PROCUREMENT_CONTRACTS);
      saveDirect("contract_milestones", []);
      saveDirect("tenders", INITIAL_PROCUREMENT_TENDERS);
      saveDirect("tender_submissions", INITIAL_TENDER_SUBMISSIONS);
      saveDirect("tender_evaluations", INITIAL_TENDER_EVALUATIONS);
      saveDirect("supplier_performance", INITIAL_SUPPLIER_PERFORMANCE);
      saveDirect("procurement_budgets", INITIAL_PROCUREMENT_BUDGETS);
      saveDirect("procurement_budget_lines", INITIAL_PROCUREMENT_BUDGET_LINES);
      saveDirect("procurement_audit_logs", INITIAL_PROCUREMENT_AUDITS);
    }
  }

  public static get<T>(key: string): T {
    const isGlobal = this.GLOBAL_KEYS.includes(key);
    const activeSchoolId = this.getActiveSchoolId();
    const primaryPrefix = isGlobal ? this.STORAGE_PREFIX : `${this.STORAGE_PREFIX}${activeSchoolId}_`;
    const legacyPrefix = isGlobal ? this.LEGACY_STORAGE_PREFIX : `${this.LEGACY_STORAGE_PREFIX}${activeSchoolId}_`;
    const raw = localStorage.getItem(`${primaryPrefix}${key}`) || localStorage.getItem(`${legacyPrefix}${key}`);
    return raw ? JSON.parse(raw) : [] as unknown as T;
  }

  public static save<T>(key: string, data: T): void {
    const isGlobal = this.GLOBAL_KEYS.includes(key);
    const prefix = isGlobal ? this.STORAGE_PREFIX : `${this.STORAGE_PREFIX}${this.getActiveSchoolId()}_`;
    localStorage.setItem(`${prefix}${key}`, JSON.stringify(data));
  }

  public static logAction(action: string, user: string, details: string, module: string): void {
    const logs = this.get<SystemAuditLog[]>("audit_logs") || [];
    const newLog: SystemAuditLog = {
      id: "LOG-" + Math.floor(Math.random() * 1000000),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user: user,
      role: user === "Principal Admin" ? "Admin" : "Teacher",
      action: `${action}: ${details}`,
      module: module,
      ipAddress: "127.0.0.1"
    };
    this.save("audit_logs", [newLog, ...logs]);
  }

  public static recordDeletedUser(userId: string, email?: string): void {
    const deleted = this.get<string[]>("deleted_user_ids") || [];
    const set = new Set(deleted);
    if (userId) set.add(userId);
    if (email) set.add(email);
    this.save("deleted_user_ids", Array.from(set));

    // Remove from user_accounts array in database
    const users = this.get<UserAccount[]>("user_accounts") || [];
    const remaining = users.filter(u => u.id !== userId && u.email !== email);
    this.save("user_accounts", remaining);
  }

  public static getPendingDeletions(): PendingDeletionRequest[] {
    return this.get<PendingDeletionRequest[]>("pending_deletions") || [];
  }

  public static addPendingDeletionRequest(req: Omit<PendingDeletionRequest, "id" | "requestedAt" | "status">): PendingDeletionRequest {
    const current = this.getPendingDeletions();
    const newReq: PendingDeletionRequest = {
      ...req,
      id: "DEL-REQ-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      requestedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      status: "Pending Admin Approval"
    };
    this.save("pending_deletions", [newReq, ...current]);
    this.logAction("Deletion Approval Requested", req.requestedByRole || "User", `Requested deletion for ${req.itemType}: ${req.itemTitle} (${req.itemId})`, "Administration");
    return newReq;
  }

  public static resolvePendingDeletion(requestId: string, approve: boolean, adminRole: string): void {
    const current = this.getPendingDeletions();
    const target = current.find(r => r.id === requestId);
    if (!target) return;

    if (approve) {
      target.status = "Approved";
      if (target.itemType === "User Account") {
        this.recordDeletedUser(target.itemId);
      }
      this.logAction("Deletion Request Approved", adminRole, `Approved deletion of ${target.itemType}: ${target.itemTitle} by Administrator`, "Administration");
    } else {
      target.status = "Rejected";
      this.logAction("Deletion Request Rejected", adminRole, `Declined deletion of ${target.itemType}: ${target.itemTitle}`, "Administration");
    }

    const updated = current.map(r => r.id === requestId ? target : r);
    this.save("pending_deletions", updated);
  }
}

// Export aliases for Dongle Analytics Scholar system
export const DongleScholarDatabase = DTSchoolManagementDatabase;
export const MyShuleDatabase = DTSchoolManagementDatabase;
