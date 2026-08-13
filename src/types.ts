/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// ==========================================
// COMMON ENUMS & CORE METADATA
// ==========================================

export enum UserRole {
  SUPER_ADMIN = "Super Admin",
  ADMIN = "School Admin",
  PRINCIPAL = "Principal / Director",
  DEPUTY_PRINCIPAL = "Deputy Principal",
  ACADEMIC_DEAN = "Academic Dean",
  ACCOUNTANT = "Accountant / Bursar",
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
  role: UserRole;
  password?: string;
  passwordHash?: string; // default "1234"
  status?: "Active" | "Inactive" | "Suspended" | "Pending Deletion Approval";
  createdAt?: string;
  lastLogin?: string;
  tscNo?: string;
  admissionNo?: string;
  employeeNo?: string;
  phone?: string;
  photoUrl?: string;
  gender?: Gender | string;
  deletionRequestedBy?: string;
  deletionReason?: string;
  deletionRequestedAt?: string;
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
  upi?: string; // KUCCPS / TVETA Student ID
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
  employeeNo: string;
  fullName: string;
  email: string;
  phone: string;
  gender: Gender;
  type: StaffType;
  departmentId: string;
  role: string; // e.g., Head Teacher, Maths Teacher, Librarian, Driver
  dateOfJoining: string;
  status: "Active" | "On Leave" | "Resigned" | "Terminated";
  leaveBalance: number; // days
  salary: number; // base salary
  photoUrl?: string;
  tscNo?: string; // TVETA Trainer / Faculty Registration number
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
  name: string; // e.g., "North", "West", "East"
}

export interface Subject {
  id: string;
  name: string; // e.g., "Software Engineering", "Financial Accounting", "Supply Chain"
  code: string; // e.g., "DICT-101", "DBM-201"
  curriculumType: "TVET" | "KNEC" | "CDACC" | "Tertiary" | "College" | "CBC" | "8-4-4" | "Cambridge" | "IGCSE";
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
  capacity: number;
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
  dayId: string;
  periodId: string; // Available slots
  isAvailable: boolean;
}

export interface TeacherWorkload {
  id: string;
  staffId: string;
  maxLessonsPerWeek: number;
  currentAppliedLessons: number;
}

export interface RoomAllocation {
  id: string;
  roomId: string;
  dayId: string;
  periodId: string;
  timetableEntryId: string;
}

export interface SubjectLessonRequirement {
  id: string;
  classId: string;
  subjectId: string;
  lessonsPerWeek: number; // standard
  isDoubleLesson?: boolean; // double lesson flag
}

export interface TimetableConflict {
  id: string;
  type: "Teacher_Double_Booking" | "Room_Double_Booking" | "Class_Double_Booking" | "Workload_Exceeded";
  message: string;
  affectedEntries: string[]; // Array of TimetableEntry IDs involved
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
  status: "Present" | "Absent" | "Late" | "Sick";
  lessonId?: string; // Optional if tracking per lesson or general daily
  timeIn?: string;
  timeOut?: string;
  remarks?: string;
  smsSent: boolean;
  isSaved?: boolean; // Indicates if attendance register has been saved/locked and cannot be edited
  savedAt?: string;
  savedBy?: string;
}

// ==========================================
// 8. EXAMS & RESULTS
// ==========================================
export interface Exam {
  id: string; // e.g., "Term1-Mid"
  name: string; // "Term 1 Mid Term"
  termId: string;
  academicYearId: string;
  examDate: string;
  gradingType: "TVET" | "KNEC" | "CDACC" | "Tertiary" | "College" | "CBC" | "8-4-4" | "Cambridge" | "IGCSE";
}

export interface ExamMark {
  id: string;
  examId: string;
  studentId: string;
  subjectId: string;
  marksObtained: number; // 0-100 for 8-4-4, or 1-4 for CBC
  rubricValue?: "Exceeding Expectation" | "Meeting Expectation" | "Approaching Expectation" | "Emerging Expectation"; // CBC
  remarks?: string;
  approvalStatus?: "Approved" | "Pending Dean Approval" | "Rejected";
  submittedByRole?: string;
  submittedByTeacherId?: string;
  submittedByTeacherName?: string;
  pendingMarksObtained?: number;
  pendingRubricValue?: "Exceeding Expectation" | "Meeting Expectation" | "Approaching Expectation" | "Emerging Expectation";
  deanApprovalNote?: string;
}

export interface GradeScale {
  id: string;
  grade: string; // A, B, C, D, E, etc.
  minMark: number;
  maxMark: number;
  points: number;
  remarks: string;
}

export interface ExamTimetableEntry {
  id: string;
  examName: string; // e.g. "Term 2 Mid-Term Exams"
  term: string; // e.g. "Term 2 2026"
  date: string; // "YYYY-MM-DD"
  startTime: string; // "08:30"
  endTime: string; // "10:30"
  sessionName: string; // "Morning Session" | "Mid-Day Session" | "Afternoon Session"
  subjectId: string;
  paperCode?: string; // e.g. "121/1 - Paper 1"
  classId: string;
  streamId?: string; // "All Streams" or stream ID
  roomId: string; // Exam Venue
  invigilatorId: string; // Primary Invigilator
  assistantInvigilatorId?: string; // Assistant Invigilator
  maxMarks?: number; // e.g. 100
  instructions?: string; // e.g. "Geometrical set & non-programmable calculators required"
  status: "Scheduled" | "In Progress" | "Completed" | "Postponed";
}

// ==========================================
// 9. FEES & FINANCE
// ==========================================
export interface FeeCategory {
  id: string; // e.g., "Tuition", "Transport", "Boarding", "Uniform"
  name: string;
  defaultAmount: number;
}

export interface FeeStructure {
  id: string;
  classId: string;
  termId: string;
  categoryAmounts: { categoryId: string; amount: number }[];
  totalAmount: number;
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
}

export interface FeeReceipt {
  id: string;
  studentId: string;
  billId: string;
  amountPaid: number;
  paymentMethod: "Cash" | "Bank Transfer" | "M-Pesa" | "Cheque";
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
  primaryColor?: string;
  secondaryColor?: string;
  educationSystem?: string;
  cambridgeCentreNumber?: string;
  schoolCategory?: string;
  nemisCode?: string;
  moeRegNumber?: string;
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
  isOnboarded?: boolean;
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
  category: "Academic" | "Sports" | "Holiday" | "Meeting" | "Exam" | "Co-curricular";
  audience: "All" | "Students" | "Teachers" | "Parents";
  organizer: string;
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
  level: "Diploma" | "Certificate" | "Artisan" | "Professional" | "Short Course";
  duration: string;
  examBody: string;
  kcsePrerequisite: string;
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


