import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";
import {
  Student,
  StudentStatus,
  AlumniRecord,
  StudentClearanceRecord,
  DepartmentClearanceStatus,
  ClearanceDepartmentKey,
  GraduationCohort,
  GraduationPosting,
  GraduationListEntry,
  GraduationListEntryStatus,
  BookIssue
} from "../types";
import { EastportCollegeDatabase } from "../db";
import { addEastportCollegeFooterToPdf } from "../lib/logoPresets";
import { getInstitutionProfile, renderOfficialPdfLetterhead } from "../utils/officialLetterhead";

// Helper to deduce award level from class/course ID
export function deduceAwardLevel(courseName: string, classId?: string): AlumniRecord["awardLevel"] {
  const lower = `${courseName} ${classId || ""}`.toLowerCase();
  if (lower.includes("higher diploma") || lower.includes("h.dip")) return "Higher Diploma";
  if (lower.includes("diploma")) return "Diploma";
  if (lower.includes("computer package") || lower.includes("short course") || lower.includes("phlebotomy") || lower.includes("/pc/") || lower.includes("cls-pc")) return "Short Course";
  if (lower.includes("craft") || lower.includes("certificate") || lower.includes("caregiv") || lower.includes("cna") || lower.includes("nurse assistant")) return "Craft Certificate";
  if (lower.includes("artisan")) return "Artisan";
  if (lower.includes("kasneb") || lower.includes("cpa") || lower.includes("cdacc") || lower.includes("chrp")) return "Professional (KASNEB/CDACC)";
  return "Diploma";
}

export function resolveStudentCourseName(student: Student): string {
  const s = student as any;
  return String(s.courseName || s.course || s.program || s.className || student.classId || "TVET Program").trim();
}

export function resolveStudentDepartment(student: Student): string {
  const s = student as any;
  if (s.department || s.schoolDepartment) return String(s.department || s.schoolDepartment);
  const course = resolveStudentCourseName(student).toLowerCase();
  if (course.includes("health") || course.includes("nurse") || course.includes("caregiv") || course.includes("perioperative") || course.includes("phlebotomy") || course.includes("nutrition") || course.includes("cna")) {
    return "School of Health and Social Sciences";
  }
  if (course.includes("computer") || course.includes("ict") || course.includes("software") || course.includes("cyber")) {
    return "School of Information Communication Technology";
  }
  if (course.includes("hospitality") || course.includes("catering") || course.includes("culinary") || course.includes("tourism")) {
    return "School of Hospitality and Institutional Management";
  }
  if (course.includes("hair") || course.includes("beauty") || course.includes("cosmetology") || course.includes("fashion")) {
    return "School of Beauty, Hairdressing and Personal Care";
  }
  if (course.includes("business") || course.includes("account") || course.includes("cpa") || course.includes("human resource") || course.includes("supply")) {
    return "School of Business Studies";
  }
  if (course.includes("electrical") || course.includes("plumbing") || course.includes("automotive") || course.includes("mechanical") || course.includes("welding")) {
    return "School of Technical Studies";
  }
  return "Academic Faculty";
}

// Initial seed alumni for realistic records
export const INITIAL_ALUMNI_RECORDS: AlumniRecord[] = [
  {
    id: "ALUM-2024-001",
    studentId: "S-LEGACY-001",
    admissionNo: "EITC/DIP/NUR/2021/045",
    fullName: "BEATRICE JEPKEMBOI ROTICH",
    gender: "Female",
    nationalId: "36829104",
    phone: "0724890123",
    email: "beatrice.rotich@gmail.com",
    courseId: "HLTH-NUR",
    courseName: "Diploma in Community Health & Nursing",
    departmentId: "DEPT-HEALTH",
    departmentName: "School of Health and Social Sciences",
    enrollmentYear: 2021,
    graduationYear: 2024,
    graduationDate: "2024-12-06",
    cohort: "Class of 2024",
    awardLevel: "Diploma",
    finalGrade: "Distinction",
    gpa: 3.85,
    clearanceStatus: "Fully Cleared",
    certificateStatus: "Collected / Dispatched",
    certificateSerialNo: "EITC-CERT-2024-0891",
    certificateCollectedAt: "2024-12-10",
    collectedBy: "Self (ID: 36829104)",
    employmentStatus: "Employed",
    currentEmployer: "Tenwek Mission Hospital",
    jobTitle: "Staff Nurse - Maternal Ward",
    industry: "Healthcare & Clinical Services",
    linkedInUrl: "https://linkedin.com/in/beatrice-rotich",
    isRegisteredAlumniMember: true
  },
  {
    id: "ALUM-2024-002",
    studentId: "S-LEGACY-002",
    admissionNo: "EITC/DIP/ICT/2021/018",
    fullName: "COLLINS KIPCHIRCHIR KORIR",
    gender: "Male",
    nationalId: "37190284",
    phone: "0711902834",
    email: "collins.korir.dev@gmail.com",
    courseId: "ICT-SWE",
    courseName: "Diploma in Software Engineering & Cloud",
    departmentId: "DEPT-ICT",
    departmentName: "School of Information Communication Technology",
    enrollmentYear: 2021,
    graduationYear: 2024,
    graduationDate: "2024-12-06",
    cohort: "Class of 2024",
    awardLevel: "Diploma",
    finalGrade: "Distinction",
    gpa: 3.92,
    clearanceStatus: "Fully Cleared",
    certificateStatus: "Collected / Dispatched",
    certificateSerialNo: "EITC-CERT-2024-0892",
    certificateCollectedAt: "2024-12-12",
    collectedBy: "Self (ID: 37190284)",
    employmentStatus: "Employed",
    currentEmployer: "Safaricom PLC",
    jobTitle: "Junior Cloud Infrastructure Engineer",
    industry: "Telecommunications & Fintech",
    linkedInUrl: "https://linkedin.com/in/collins-korir",
    isRegisteredAlumniMember: true
  },
  {
    id: "ALUM-2024-003",
    studentId: "S-LEGACY-003",
    admissionNo: "EITC/CERT/CUL/2022/032",
    fullName: "SHARON CHEPKEMOI NGETICH",
    gender: "Female",
    nationalId: "38910293",
    phone: "0723019284",
    email: "sharon.ngetich.bakes@gmail.com",
    courseId: "HOSP-CUL",
    courseName: "Craft Certificate in Culinary Arts & Food Production",
    departmentId: "DEPT-HOSP",
    departmentName: "School of Hospitality & Institutional Management",
    enrollmentYear: 2022,
    graduationYear: 2024,
    graduationDate: "2024-12-06",
    cohort: "Class of 2024",
    awardLevel: "Craft Certificate",
    finalGrade: "Credit",
    gpa: 3.45,
    clearanceStatus: "Fully Cleared",
    certificateStatus: "Collected / Dispatched",
    certificateSerialNo: "EITC-CERT-2024-0893",
    certificateCollectedAt: "2024-12-15",
    collectedBy: "Self (ID: 38910293)",
    employmentStatus: "Self-Employed / Entrepreneur",
    currentEmployer: "Chep Pastry & Gourmet Bakes",
    jobTitle: "Founder & Lead Pastry Chef",
    industry: "Hospitality & Catering",
    isRegisteredAlumniMember: true
  },
  {
    id: "ALUM-2023-001",
    studentId: "S-LEGACY-004",
    admissionNo: "EITC/DIP/BA/2020/009",
    fullName: "EMMANUEL KIPROTICH BETT",
    gender: "Male",
    nationalId: "35918204",
    phone: "0701239845",
    email: "emmanuel.bett@eastportalumni.ke",
    courseId: "BUS-BA",
    courseName: "Diploma in Business Management & Logistics",
    departmentId: "DEPT-BUS",
    departmentName: "School of Business Studies",
    enrollmentYear: 2020,
    graduationYear: 2023,
    graduationDate: "2023-11-24",
    cohort: "Class of 2023",
    awardLevel: "Diploma",
    finalGrade: "Credit",
    gpa: 3.50,
    clearanceStatus: "Fully Cleared",
    certificateStatus: "Collected / Dispatched",
    certificateSerialNo: "EITC-CERT-2023-0412",
    certificateCollectedAt: "2023-11-28",
    collectedBy: "Self (ID: 35918204)",
    employmentStatus: "Employed",
    currentEmployer: "Kenya Tea Development Agency (KTDA)",
    jobTitle: "Logistics & Procurement Associate",
    industry: "Supply Chain & Agribusiness",
    isRegisteredAlumniMember: true
  }
];

export const INITIAL_GRADUATION_COHORTS: GraduationCohort[] = [
  {
    id: "COHORT-2025-DEC",
    cohortName: "Class of 2025 - 5th Annual TVETA Congregation",
    graduationYear: 2025,
    graduationDate: "2025-12-05",
    venue: "Eastport International Training College Main Pavilion",
    theme: "TVET Skills for Industrialization & Digital Transformation",
    chiefGuest: "Cabinet Secretary, Ministry of Education, State Department for TVET",
    totalGraduands: 142,
    fullyClearedCount: 118,
    status: "Active Clearance"
  },
  {
    id: "COHORT-2024-DEC",
    cohortName: "Class of 2024 - 4th Annual TVETA Congregation",
    graduationYear: 2024,
    graduationDate: "2024-12-06",
    venue: "Eastport International Training College Main Pavilion",
    theme: "Youth Empowerment Through Technical Competencies",
    chiefGuest: "Director General, TVETA Kenya",
    totalGraduands: 126,
    fullyClearedCount: 126,
    status: "Completed"
  },
  {
    id: "COHORT-2023-NOV",
    cohortName: "Class of 2023 - 3rd Annual TVETA Congregation",
    graduationYear: 2023,
    graduationDate: "2023-11-24",
    venue: "Kericho Green Stadium Amphitheatre",
    theme: "Bridging the Vocational Skills Gap in East Africa",
    chiefGuest: "County Executive Committee Member for Education & TVET",
    totalGraduands: 98,
    fullyClearedCount: 98,
    status: "Completed"
  }
];

export class AlumniService {
  /**
   * Fetch all alumni records from database
   */
  static getAlumni(): AlumniRecord[] {
    return EastportCollegeDatabase.get<AlumniRecord[]>("alumni_records") || INITIAL_ALUMNI_RECORDS;
  }

  /**
   * Save or update an alumni record
   */
  static saveAlumni(record: AlumniRecord): AlumniRecord[] {
    const existing = this.getAlumni();
    const idx = existing.findIndex(a => a.id === record.id || (a.admissionNo && a.admissionNo.toLowerCase() === record.admissionNo.toLowerCase()));
    let updated: AlumniRecord[];
    if (idx >= 0) {
      updated = [...existing];
      updated[idx] = { ...updated[idx], ...record };
    } else {
      updated = [record, ...existing];
    }
    EastportCollegeDatabase.save("alumni_records", updated);
    return updated;
  }

  /**
   * Fetch all graduation clearance records
   */
  static getClearanceRecords(): StudentClearanceRecord[] {
    return EastportCollegeDatabase.get<StudentClearanceRecord[]>("student_clearance_records") || [];
  }

  /**
   * Save clearance records
   */
  static saveClearanceRecords(records: StudentClearanceRecord[]): void {
    EastportCollegeDatabase.save("student_clearance_records", records);
  }

  /**
   * Fetch graduation cohorts
   */
  static getCohorts(): GraduationCohort[] {
    return EastportCollegeDatabase.get<GraduationCohort[]>("graduation_cohorts") || INITIAL_GRADUATION_COHORTS;
  }

  /**
   * Initiate a 6-department institutional e-clearance record for a student
   */
  static initiateClearance(student: Student, cohort = "Class of 2025"): StudentClearanceRecord {
    const existingRecords = this.getClearanceRecords();
    const found = existingRecords.find(c => c.studentId === student.id || c.admissionNo.toLowerCase() === student.admissionNo.toLowerCase());
    if (found) return found;

    // 1. Finance Check: real balance from student object
    const feeBal = typeof student.balance === "number" ? student.balance : 0;
    const financeStatus: DepartmentClearanceStatus = {
      departmentKey: "finance",
      departmentName: "Finance & Accounts",
      status: feeBal <= 0 ? "Cleared" : "Attention Required",
      clearedBy: feeBal <= 0 ? "Sharon Bowen (Accountant / Bursar)" : undefined,
      clearedAt: feeBal <= 0 ? new Date().toISOString().split("T")[0] : undefined,
      remarks: feeBal <= 0 ? "Zero fee balance. All term tuition and lab fees fully settled." : `Outstanding fee balance of KES ${feeBal.toLocaleString()} must be cleared before transcript issuance.`,
      outstandingAmount: Math.max(0, feeBal)
    };

    // 2. Library Check: check book issues
    const bookIssues = EastportCollegeDatabase.get<BookIssue[]>("book_issues") || [];
    const studentUnreturned = bookIssues.filter(b => (b.borrowerId === student.id || (b as any).studentId === student.id || (b as any).studentId === student.admissionNo) && b.status === "Issued");
    const libraryStatus: DepartmentClearanceStatus = {
      departmentKey: "library",
      departmentName: "Library & E-Resources",
      status: studentUnreturned.length === 0 ? "Cleared" : "Attention Required",
      clearedBy: studentUnreturned.length === 0 ? "College Librarian" : undefined,
      clearedAt: studentUnreturned.length === 0 ? new Date().toISOString().split("T")[0] : undefined,
      remarks: studentUnreturned.length === 0 ? "No overdue or unreturned library books." : `${studentUnreturned.length} library item(s) pending return.`,
      unreturnedItems: studentUnreturned.map(b => `Book #${b.bookId} (Issued: ${b.issueDate})`)
    };

    // 3. Academic Dept & Practical Lab
    const academicDeptStatus: DepartmentClearanceStatus = {
      departmentKey: "academicDept",
      departmentName: "Academic Department & Workshop",
      status: "Cleared",
      clearedBy: "Department HOD",
      clearedAt: new Date().toISOString().split("T")[0],
      remarks: "Workshop practical tools, medical kits, and lab lockers handed over in good order."
    };

    // 4. Hostels & Residence
    const hostelStatus: DepartmentClearanceStatus = {
      departmentKey: "hostel",
      departmentName: "Hostels & Residence Halls",
      status: "Cleared",
      clearedBy: "Hostel Warden",
      clearedAt: new Date().toISOString().split("T")[0],
      remarks: "Room key surrendered and room inventory inspection completed."
    };

    // 5. Exams & Academic Dean
    const examsStatus: DepartmentClearanceStatus = {
      departmentKey: "exams",
      departmentName: "Examinations & Academic Dean",
      status: "Cleared",
      clearedBy: "Jackline Cherotich (Academic Dean)",
      clearedAt: new Date().toISOString().split("T")[0],
      remarks: "All modular course units, CAT 1 & 2, and TVETA practical projects satisfied."
    };

    // 6. Registry & Principal
    const allPriorCleared = 
      financeStatus.status === "Cleared" && 
      libraryStatus.status === "Cleared" && 
      academicDeptStatus.status === "Cleared" && 
      hostelStatus.status === "Cleared" && 
      examsStatus.status === "Cleared";

    const registryStatus: DepartmentClearanceStatus = {
      departmentKey: "registry",
      departmentName: "Academic Registry & Director",
      status: allPriorCleared ? "Cleared" : "Pending",
      clearedBy: allPriorCleared ? "Kipkoech Mutai (Principal / Director)" : undefined,
      clearedAt: allPriorCleared ? new Date().toISOString().split("T")[0] : undefined,
      remarks: allPriorCleared ? "Approved for certificate release and final graduation honors." : "Awaiting clearance from all departments."
    };

    const overallStatus = (allPriorCleared && registryStatus.status === "Cleared") ? "Cleared" : "In Progress";

    const clearanceRecord: StudentClearanceRecord = {
      id: `CLR-${Date.now()}-${student.id}`,
      studentId: student.id,
      admissionNo: student.admissionNo,
      fullName: student.fullName,
      gender: student.gender || "Male",
      phone: student.phone || student.medicalInfo?.emergencyContactPhone || "07XXXXXXXX",
      email: student.email || `${student.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "")}@eastportcollege.ac.ke`,
      courseId: student.classId || "TVET-DIP",
      courseName: student.classId || "TVET Diploma Program",
      departmentId: "DEPT-ACAD",
      departmentName: "Eastport International Training College",
      cohort: cohort,
      graduationYear: 2025,
      overallStatus: overallStatus,
      initiatedAt: new Date().toISOString().split("T")[0],
      completedAt: overallStatus === "Cleared" ? new Date().toISOString().split("T")[0] : undefined,
      departments: {
        finance: financeStatus,
        library: libraryStatus,
        academicDept: academicDeptStatus,
        hostel: hostelStatus,
        exams: examsStatus,
        registry: registryStatus
      },
      gownReturned: true,
      certificateReleaseApproved: overallStatus === "Cleared",
      finalApprovedBy: overallStatus === "Cleared" ? "Kipkoech Mutai (Principal)" : undefined,
      qrVerificationCode: `EITC-CLR-${student.admissionNo.replace(/[^a-zA-Z0-9]/g, "")}-VERIFIED`
    };

    const updated = [clearanceRecord, ...existingRecords];
    this.saveClearanceRecords(updated);
    return clearanceRecord;
  }

  /**
   * Update department clearance status
   */
  static signOffDepartment(
    clearanceId: string,
    departmentKey: ClearanceDepartmentKey,
    status: "Cleared" | "Pending" | "Attention Required" | "Waived",
    officerName: string,
    remarks?: string,
    unreturnedItems?: string[],
    outstandingAmount?: number
  ): StudentClearanceRecord | null {
    const existing = this.getClearanceRecords();
    const idx = existing.findIndex(c => c.id === clearanceId);
    if (idx === -1) return null;

    const record = { ...existing[idx] };
    const dept = { ...record.departments[departmentKey] };
    dept.status = status;
    dept.clearedBy = officerName;
    dept.clearedAt = new Date().toISOString().split("T")[0];
    if (remarks) dept.remarks = remarks;
    if (unreturnedItems !== undefined) dept.unreturnedItems = unreturnedItems;
    if (outstandingAmount !== undefined) dept.outstandingAmount = outstandingAmount;

    record.departments[departmentKey] = dept;

    // Recalculate overall status
    const allDepts = Object.values(record.departments);
    const allCleared = allDepts.every(d => d.status === "Cleared" || d.status === "Waived");
    const anyBlocked = allDepts.some(d => d.status === "Attention Required");

    if (allCleared) {
      record.overallStatus = "Cleared";
      record.completedAt = new Date().toISOString().split("T")[0];
      record.certificateReleaseApproved = true;
      record.finalApprovedBy = record.finalApprovedBy || officerName;
    } else if (anyBlocked) {
      record.overallStatus = "Blocked";
      record.certificateReleaseApproved = false;
    } else {
      record.overallStatus = "In Progress";
      record.certificateReleaseApproved = false;
    }

    existing[idx] = record;
    this.saveClearanceRecords(existing);

    // Also update associated Alumni Record clearance status if present
    const alumniList = this.getAlumni();
    const aIdx = alumniList.findIndex(a => a.studentId === record.studentId || a.admissionNo.toLowerCase() === record.admissionNo.toLowerCase());
    if (aIdx >= 0) {
      alumniList[aIdx].clearanceStatus = record.overallStatus === "Cleared" ? "Fully Cleared" : "Pending Clearance";
      if (record.overallStatus === "Cleared" && alumniList[aIdx].certificateStatus === "Not Issued") {
        alumniList[aIdx].certificateStatus = "Ready for Collection";
      }
      EastportCollegeDatabase.save("alumni_records", alumniList);
    }

    return record;
  }

  /**
   * Automatically graduate a student, initiate clearance, and generate alumni archive
   */
  static graduateStudent(student: Student, overrideDetails?: Partial<AlumniRecord>): { alumni: AlumniRecord; clearance: StudentClearanceRecord } {
    // 1. Update Student status in DB to GRADUATED
    const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
    const updatedStudents = allStudents.map(s => {
      if (s.id === student.id || s.admissionNo.toLowerCase() === student.admissionNo.toLowerCase()) {
        return {
          ...s,
          status: StudentStatus.GRADUATED
        };
      }
      return s;
    });
    EastportCollegeDatabase.save("students", updatedStudents);

    // 2. Initiate or fetch Clearance Record
    const clearance = this.initiateClearance(student, overrideDetails?.cohort || "Class of 2025");

    // 3. Create or update Alumni Record
    const award = overrideDetails?.awardLevel || deduceAwardLevel(student.classId || "Diploma", student.classId);
    const gradYear = overrideDetails?.graduationYear || 2025;
    const cohort = overrideDetails?.cohort || `Class of ${gradYear}`;

    const alumniRecord: AlumniRecord = {
      id: `ALUM-${gradYear}-${student.id.replace(/[^a-zA-Z0-9]/g, "")}`,
      studentId: student.id,
      admissionNo: student.admissionNo,
      fullName: student.fullName,
      gender: student.gender || "Male",
      nationalId: student.nationalId || (student as any).idNumber || "3XXXXXXX",
      phone: student.phone || student.medicalInfo?.emergencyContactPhone || "07XXXXXXXX",
      email: student.email || `${student.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "")}@eastportcollege.ac.ke`,
      photoUrl: student.photoUrl,
      courseId: student.classId || "TVET-PROG",
      courseName: student.classId || "TVET Academic Program",
      departmentId: "DEPT-ACAD",
      departmentName: "Eastport International Training College Academic Department",
      enrollmentYear: parseInt(student.admissionDate?.split("-")[0] || "2023", 10),
      graduationYear: gradYear,
      graduationDate: overrideDetails?.graduationDate || new Date().toISOString().split("T")[0],
      cohort: cohort,
      awardLevel: award,
      finalGrade: overrideDetails?.finalGrade || "Credit",
      gpa: overrideDetails?.gpa || 3.65,
      clearanceId: clearance.id,
      clearanceStatus: clearance.overallStatus === "Cleared" ? "Fully Cleared" : "Pending Clearance",
      certificateStatus: clearance.overallStatus === "Cleared" ? "Ready for Collection" : "Not Issued",
      employmentStatus: overrideDetails?.employmentStatus || "Seeking Employment",
      currentEmployer: overrideDetails?.currentEmployer || "",
      jobTitle: overrideDetails?.jobTitle || "",
      industry: overrideDetails?.industry || "Vocational & Technical Industry",
      linkedInUrl: overrideDetails?.linkedInUrl || "",
      isRegisteredAlumniMember: true,
      ...overrideDetails
    };

    this.saveAlumni(alumniRecord);

    // 4. Log Action
    EastportCollegeDatabase.logAction(
      "Student Graduated & Transitioned to Alumni",
      "Registry & Examinations",
      `Student ${student.fullName} (${student.admissionNo}) promoted to Alumni (${alumniRecord.cohort}). Clearance: ${alumniRecord.clearanceStatus}.`,
      "alumni"
    );

    return { alumni: alumniRecord, clearance };
  }

  /**
   * Batch graduate a whole cohort or selected students
   */
  static batchGraduateStudents(
    studentsToGraduate: Student[],
    cohortName: string,
    graduationYear: number,
    awardLevel?: AlumniRecord["awardLevel"]
  ): { count: number; alumni: AlumniRecord[] } {
    const createdAlumni: AlumniRecord[] = [];
    for (const student of studentsToGraduate) {
      const { alumni } = this.graduateStudent(student, {
        cohort: cohortName,
        graduationYear: graduationYear,
        awardLevel: awardLevel || deduceAwardLevel(student.classId || "Diploma", student.classId),
        graduationDate: new Date().toISOString().split("T")[0]
      });
      createdAlumni.push(alumni);
    }
    return { count: createdAlumni.length, alumni: createdAlumni };
  }

  /**
   * Update Certificate Collection details
   */
  static updateCertificateCollection(
    alumniId: string,
    serialNo: string,
    collectedBy: string,
    status: AlumniRecord["certificateStatus"] = "Collected / Dispatched"
  ): AlumniRecord | null {
    const allAlumni = this.getAlumni();
    const idx = allAlumni.findIndex(a => a.id === alumniId);
    if (idx === -1) return null;

    allAlumni[idx] = {
      ...allAlumni[idx],
      certificateStatus: status,
      certificateSerialNo: serialNo,
      collectedBy: collectedBy,
      certificateCollectedAt: new Date().toISOString().split("T")[0]
    };

    EastportCollegeDatabase.save("alumni_records", allAlumni);
    return allAlumni[idx];
  }

  /**
   * Generate an official, print-ready Digital Clearance Certificate PDF
   */
  static generateClearanceCertificatePdf(clearance: StudentClearanceRecord, alumni?: AlumniRecord): void {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const pageHeight = doc.internal.pageSize.getHeight();
    const primaryColor = [15, 23, 42]; // Slate-900 / Navy
    const slateDark = [30, 41, 59]; // Slate-800

    const dateStr = clearance.completedAt || new Date().toLocaleDateString("en-GB");
    const startY = renderOfficialPdfLetterhead(
      doc,
      "CLEARANCE CERTIFICATE",
      "TVETA Academic & Operational Liability Release",
      `REF: ${clearance.qrVerificationCode || clearance.id}`,
      dateStr
    );

    // Student Identification Box
    const bioY = startY + 1.5;
    const bioH = 30;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.roundedRect(12, bioY, 186, bioH, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);

    // Row 1
    let curBioRowY = bioY + 5.5;
    doc.text("Full Student Name:", 16, curBioRowY);
    doc.setTextColor(15, 23, 42);
    doc.text(clearance.fullName.toUpperCase(), 48, curBioRowY, { maxWidth: 65 });

    doc.setTextColor(71, 85, 105);
    doc.text("Cohort Year:", 118, curBioRowY);
    doc.setTextColor(15, 23, 42);
    doc.text(`${clearance.cohort} (${clearance.graduationYear})`, 144, curBioRowY);

    // Row 2
    curBioRowY += 6.0;
    doc.setTextColor(71, 85, 105);
    doc.text("Admission Number:", 16, curBioRowY);
    doc.setTextColor(30, 58, 138);
    doc.text(clearance.admissionNo, 48, curBioRowY);

    doc.setTextColor(71, 85, 105);
    doc.text("Award Level:", 118, curBioRowY);
    doc.setTextColor(15, 23, 42);
    doc.text(alumni?.awardLevel || "Technical Diploma", 144, curBioRowY);

    // Row 3
    curBioRowY += 6.0;
    doc.setTextColor(71, 85, 105);
    doc.text("Course / Program:", 16, curBioRowY);
    doc.setTextColor(15, 23, 42);
    doc.text(clearance.courseName, 48, curBioRowY, { maxWidth: 65 });

    doc.setTextColor(71, 85, 105);
    doc.text("Clearance Ref:", 118, curBioRowY);
    doc.setTextColor(15, 23, 42);
    doc.text(clearance.id, 144, curBioRowY);

    // Row 4
    curBioRowY += 6.0;
    doc.setTextColor(71, 85, 105);
    doc.text("Gender & Contact:", 16, curBioRowY);
    doc.setTextColor(15, 23, 42);
    doc.text(`${clearance.gender} • ${clearance.phone}`, 48, curBioRowY);

    doc.setTextColor(71, 85, 105);
    doc.text("Clearance Date:", 118, curBioRowY);
    doc.setTextColor(15, 23, 42);
    doc.text(dateStr, 144, curBioRowY);

    // 6-Department Sign-off Table
    const tableStartY = bioY + bioH + 3.0;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(30, 58, 138);
    doc.text("DEPARTMENTAL CLEARANCE BREAKDOWN & AUDIT MATRIX", 12, tableStartY + 3.5);

    // Table Header
    const thY = tableStartY + 5.5;
    doc.setFillColor(15, 23, 42);
    doc.rect(12, thY, 186, 6, "F");
    doc.setFontSize(6.8);
    doc.setTextColor(255, 255, 255);
    doc.text("DEPARTMENT / SECTION", 15, thY + 4.2);
    doc.text("STATUS", 88, thY + 4.2, { align: "center" });
    doc.text("AUTHORIZED OFFICER", 120, thY + 4.2);
    doc.text("DATE & REMARKS", 155, thY + 4.2);

    const deptsList = [
      { key: "finance", title: "1. Finance & Accounts (Tuition & Lab Dues)", data: clearance.departments.finance },
      { key: "library", title: "2. Library & E-Resources (Books & Media)", data: clearance.departments.library },
      { key: "academicDept", title: "3. Academic Dept & Workshop (Tools / Kits)", data: clearance.departments.academicDept },
      { key: "hostel", title: "4. Hostels & Residence Halls (Key & Inventory)", data: clearance.departments.hostel },
      { key: "exams", title: "5. Examinations Directorate (CAT & TVETA Projects)", data: clearance.departments.exams },
      { key: "registry", title: "6. Academic Registry (Gown & Final Authorization)", data: clearance.departments.registry }
    ];

    let rowY = thY + 6;
    const rowH = 12.0;

    deptsList.forEach((deptItem, idx) => {
      const isEven = idx % 2 === 0;
      doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
      doc.rect(12, rowY, 186, rowH, "F");
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.rect(12, rowY, 186, rowH, "S");

      // Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.8);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text(deptItem.title, 15, rowY + 4.5, { maxWidth: 62 });

      // Status Badge
      const isCleared = deptItem.data.status === "Cleared" || deptItem.data.status === "Waived";
      if (isCleared) {
        doc.setFillColor(209, 250, 229); // emerald-100
        doc.setDrawColor(16, 185, 129);
        doc.roundedRect(77, rowY + 1.8, 22, 4.5, 1, 1, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6);
        doc.setTextColor(6, 95, 70); // emerald-800
        doc.text("CLEARED", 88, rowY + 5.0, { align: "center" });
      } else {
        doc.setFillColor(254, 226, 226); // rose-100
        doc.setDrawColor(239, 68, 68);
        doc.roundedRect(77, rowY + 1.8, 22, 4.5, 1, 1, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6);
        doc.setTextColor(153, 27, 27); // rose-800
        doc.text("PENDING", 88, rowY + 5.0, { align: "center" });
      }

      // Officer
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text(deptItem.data.clearedBy || "Pending Review", 120, rowY + 4.5, { maxWidth: 30 });

      // Date & Remarks
      doc.text(deptItem.data.clearedAt || "---", 155, rowY + 4.5);

      doc.setFont("helvetica", "italic");
      doc.setFontSize(5.8);
      doc.setTextColor(100, 116, 139);
      const remarkText = deptItem.data.remarks || (isCleared ? "No liabilities recorded." : "Pending clearance action.");
      doc.text(remarkText, 15, rowY + 9.5, { maxWidth: 178 });

      rowY += rowH;
    });

    // Verification & Institutional Declaration Box
    const decY = rowY + 3.0;
    const decH = 21;
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.3);
    doc.roundedRect(12, decY, 186, decH, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(6, 95, 70);
    doc.text("FINAL INSTITUTIONAL CLEARANCE DECLARATION", 16, decY + 4.8);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.2);
    doc.setTextColor(51, 65, 85);
    doc.text(
      "This certifies that the above-named candidate has fully satisfied all departmental, financial, academic, and hostel obligations at Eastport International Training College and is duly cleared to receive their official academic transcripts, TVETA certificate, and participate in graduation ceremonies.",
      16,
      decY + 9.5,
      { maxWidth: 178 }
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.2);
    doc.setTextColor(30, 58, 138);
    doc.text(`Digital Verification Code: ${clearance.qrVerificationCode}`, 16, decY + 17.5);

    // Signatures
    const sigY = pageHeight - 34;
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);

    // Signature 1: Academic Dean
    doc.line(16, sigY + 6, 62, sigY + 6);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
    doc.text("JACKLINE CHEROTICH", 39, sigY + 9.5, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text("Academic Dean / Registrar", 39, sigY + 13, { align: "center" });

    // Signature 2: Bursar
    doc.line(76, sigY + 6, 122, sigY + 6);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
    doc.text("SHARON BOWEN", 99, sigY + 9.5, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text("Finance Officer / Bursar", 99, sigY + 13, { align: "center" });

    // Signature 3: Principal
    doc.line(136, sigY + 6, 182, sigY + 6);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
    doc.text("KIPKOECH MUTAI", 159, sigY + 9.5, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text("Principal / Director (Seal)", 159, sigY + 13, { align: "center" });

    // Official Unified Footer
    addEastportCollegeFooterToPdf(doc);

    // Save/Download PDF
    const filename = `EITC_Clearance_${clearance.admissionNo.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
    doc.save(filename);
  }

  // =========================================================================
  // GRADUATION POSTING & OFFICIAL GRADUATION LIST ENGINE
  // =========================================================================

  /**
   * Retrieve all official graduation postings from persistence (read-only; never auto-seeds live DB)
   */
  static getGraduationPostings(): GraduationPosting[] {
    const stored = EastportCollegeDatabase.get<GraduationPosting[]>("graduation_postings");
    return Array.isArray(stored) ? stored : [];
  }

  /**
   * Create or update a graduation congregation posting (explicit UI action)
   */
  static saveGraduationPosting(posting: GraduationPosting): GraduationPosting[] {
    const existing = this.getGraduationPostings();
    const nowIso = new Date().toISOString();
    const record: GraduationPosting = {
      ...posting,
      updatedAt: nowIso,
      createdAt: posting.createdAt || nowIso,
      publishedAt:
        posting.status === "Provisional List Open" || posting.status === "Final List Published"
          ? posting.publishedAt || nowIso
          : posting.publishedAt
    };

    const idx = existing.findIndex(p => p.id === record.id);
    const updated = idx >= 0
      ? existing.map(p => (p.id === record.id ? record : p))
      : [record, ...existing];

    EastportCollegeDatabase.save("graduation_postings", updated);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("eastport_graduation_synced"));
    }
    return updated;
  }

  /**
   * Delete a draft graduation posting (and optionally clean its provisional list entries)
   */
  static deleteGraduationPosting(postingId: string): GraduationPosting[] {
    const updated = this.getGraduationPostings().filter(p => p.id !== postingId);
    EastportCollegeDatabase.save("graduation_postings", updated);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("eastport_graduation_synced"));
    }
    return updated;
  }

  /**
   * Retrieve official graduation list entries (all or filtered by postingId)
   */
  static getGraduationListEntries(postingId?: string): GraduationListEntry[] {
    const stored = EastportCollegeDatabase.get<GraduationListEntry[]>("graduation_list_entries");
    const list = Array.isArray(stored) ? stored : [];
    if (!postingId || postingId === "ALL") return list;
    return list.filter(e => e.postingId === postingId);
  }

  /**
   * Post selected students onto a Graduation List (deduplicated per posting)
   */
  static postStudentsToGraduationList(
    postingId: string,
    selectedStudents: Student[],
    options: {
      defaultClassification?: string;
      overrideAwardLevel?: AlumniRecord["awardLevel"] | "AUTO";
      defaultListStatus?: GraduationListEntryStatus;
      defaultGownSize?: GraduationListEntry["gownSize"];
      postedBy: string;
    }
  ): { added: number; skipped: number; entries: GraduationListEntry[] } {
    const allEntries = this.getGraduationListEntries();
    const existingForPosting = allEntries.filter(e => e.postingId === postingId);
    const existingStudentIds = new Set(existingForPosting.map(e => e.studentId));
    const existingAdmNos = new Set(existingForPosting.map(e => (e.admissionNo || "").toLowerCase()));

    const nowDate = new Date().toISOString().split("T")[0];
    const newEntries: GraduationListEntry[] = [];
    let skipped = 0;

    for (const st of selectedStudents) {
      if (!st || !st.id) continue;
      const admLower = (st.admissionNo || "").toLowerCase();
      if (existingStudentIds.has(st.id) || (admLower && existingAdmNos.has(admLower))) {
        skipped++;
        continue;
      }

      const courseName = resolveStudentCourseName(st);
      const deptName = resolveStudentDepartment(st);
      const bal = typeof st.balance === "number" ? st.balance : 0;
      const feeCleared = bal <= 0;
      const award =
        options.overrideAwardLevel && options.overrideAwardLevel !== "AUTO"
          ? options.overrideAwardLevel
          : deduceAwardLevel(courseName, st.classId);

      const listStatus: GraduationListEntryStatus =
        options.defaultListStatus === "Cleared & Approved" && !feeCleared
          ? "Provisional"
          : (options.defaultListStatus || (feeCleared ? "Cleared & Approved" : "Provisional"));

      newEntries.push({
        id: `GRAD-${postingId}-${st.id.replace(/[^a-zA-Z0-9]/g, "")}`,
        postingId,
        studentId: st.id,
        admissionNo: st.admissionNo,
        fullName: st.fullName,
        gender: st.gender || "Male",
        phone: st.phone || "",
        email: st.email || "",
        nationalId: st.nationalId || "",
        courseId: st.classId || "",
        courseName,
        schoolDepartment: deptName,
        awardLevel: award,
        classification: options.defaultClassification || "Credit",
        feeBalanceSnapshot: bal,
        feeCleared,
        listStatus,
        gownSize: options.defaultGownSize || "M",
        remarks: feeCleared ? "Fee cleared — eligible for conferment." : `Pending fee balance of KES ${bal.toLocaleString()}.`,
        postedBy: options.postedBy,
        postedAt: nowDate,
        approvedBy: listStatus === "Cleared & Approved" ? options.postedBy : undefined,
        approvedAt: listStatus === "Cleared & Approved" ? nowDate : undefined
      });
    }

    const combined = [...newEntries, ...allEntries];
    if (newEntries.length > 0) {
      EastportCollegeDatabase.save("graduation_list_entries", combined);
      EastportCollegeDatabase.logAction(
        "Graduation List Posting",
        options.postedBy,
        `Posted ${newEntries.length} candidate(s) to Graduation List (${postingId}).`,
        "alumni"
      );
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("eastport_graduation_synced"));
      }
    }

    return { added: newEntries.length, skipped, entries: combined };
  }

  /**
   * Update a single graduand's entry on the Graduation List
   */
  static updateGraduationListEntry(
    entryId: string,
    updates: Partial<GraduationListEntry>
  ): GraduationListEntry[] {
    const all = this.getGraduationListEntries();
    const updated = all.map(e => (e.id === entryId ? { ...e, ...updates } : e));
    EastportCollegeDatabase.save("graduation_list_entries", updated);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("eastport_graduation_synced"));
    }
    return updated;
  }

  /**
   * Remove a single graduand entry from a provisional/draft Graduation List
   */
  static removeGraduationListEntry(entryId: string): GraduationListEntry[] {
    const all = this.getGraduationListEntries();
    const updated = all.filter(e => e.id !== entryId);
    EastportCollegeDatabase.save("graduation_list_entries", updated);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("eastport_graduation_synced"));
    }
    return updated;
  }

  /**
   * Bulk-approve all Provisional candidates in a posting whose live fee balance is <= 0
   */
  static bulkApproveClearedCandidates(
    postingId: string,
    liveStudents: Student[],
    approverName: string
  ): { approvedCount: number; entries: GraduationListEntry[] } {
    const studentMap = new Map<string, Student>();
    liveStudents.forEach(s => {
      studentMap.set(s.id, s);
      if (s.admissionNo) studentMap.set(s.admissionNo.toLowerCase(), s);
    });

    const today = new Date().toISOString().split("T")[0];
    let approvedCount = 0;
    const all = this.getGraduationListEntries();
    const updated = all.map(entry => {
      if (entry.postingId !== postingId || entry.listStatus !== "Provisional") return entry;
      const liveSt = studentMap.get(entry.studentId) || studentMap.get((entry.admissionNo || "").toLowerCase());
      const liveBal = liveSt && typeof liveSt.balance === "number" ? liveSt.balance : entry.feeBalanceSnapshot;
      if (liveBal <= 0) {
        approvedCount++;
        return {
          ...entry,
          feeBalanceSnapshot: liveBal,
          feeCleared: true,
          listStatus: "Cleared & Approved" as GraduationListEntryStatus,
          approvedBy: approverName,
          approvedAt: today,
          remarks: "Fee balance verified KES 0 — Approved for official graduation list."
        };
      }
      return entry;
    });

    if (approvedCount > 0) {
      EastportCollegeDatabase.save("graduation_list_entries", updated);
      EastportCollegeDatabase.logAction(
        "Graduation List Bulk Approval",
        approverName,
        `Bulk-approved ${approvedCount} fee-cleared candidate(s) for posting ${postingId}.`,
        "alumni"
      );
    }

    return { approvedCount, entries: updated };
  }

  /**
   * Confer & graduate all Cleared & Approved graduands on a posting into the Alumni Archive
   */
  static conferGraduationPostingList(
    posting: GraduationPosting,
    liveStudents: Student[],
    officerName: string
  ): { conferredCount: number; alumni: AlumniRecord[]; entries: GraduationListEntry[]; updatedStudents: Student[] } {
    const studentMap = new Map<string, Student>();
    liveStudents.forEach(s => {
      studentMap.set(s.id, s);
      if (s.admissionNo) studentMap.set(s.admissionNo.toLowerCase(), s);
    });

    const allEntries = this.getGraduationListEntries();
    const targetEntries = allEntries.filter(
      e => e.postingId === posting.id && e.listStatus === "Cleared & Approved"
    );

    const createdAlumni: AlumniRecord[] = [];
    const conferredIds = new Set<string>();

    for (const entry of targetEntries) {
      const st = studentMap.get(entry.studentId) || studentMap.get((entry.admissionNo || "").toLowerCase());
      if (st) {
        const { alumni } = this.graduateStudent(st, {
          cohort: posting.title,
          graduationYear: posting.graduationYear,
          graduationDate: posting.graduationDate,
          courseName: entry.courseName,
          departmentName: entry.schoolDepartment || resolveStudentDepartment(st),
          awardLevel: entry.awardLevel,
          finalGrade: entry.classification
        });
        createdAlumni.push(alumni);
        conferredIds.add(entry.id);
      }
    }

    const updatedEntries = allEntries.map(e =>
      conferredIds.has(e.id)
        ? {
            ...e,
            listStatus: "Conferred" as GraduationListEntryStatus,
            remarks: `Conferred at ${posting.title} on ${posting.graduationDate}.`
          }
        : e
    );

    if (conferredIds.size > 0) {
      EastportCollegeDatabase.save("graduation_list_entries", updatedEntries);
      this.saveGraduationPosting({ ...posting, status: "Conferred" });
      EastportCollegeDatabase.logAction(
        "Graduation Conferment Executed",
        officerName,
        `Officially conferred ${conferredIds.size} graduand(s) under ${posting.title} and transitioned them to Alumni Archive.`,
        "alumni"
      );
    }

    const updatedStudents = EastportCollegeDatabase.get<Student[]>("students") || liveStudents;
    return {
      conferredCount: conferredIds.size,
      alumni: createdAlumni,
      entries: updatedEntries,
      updatedStudents
    };
  }

  /**
   * Generate Official Print-Ready Graduation List PDF (Course-Grouped Booklet Format)
   */
  static generateGraduationListPdf(
    posting: GraduationPosting,
    entries: GraduationListEntry[],
    liveStudents: Student[]
  ): void {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const studentMap = new Map<string, Student>();
    liveStudents.forEach(s => {
      studentMap.set(s.id, s);
      if (s.admissionNo) studentMap.set(s.admissionNo.toLowerCase(), s);
    });

    const dateStr = posting.graduationDate || new Date().toLocaleDateString("en-GB");
    const statusLabel =
      posting.status === "Final List Published" || posting.status === "Conferred"
        ? "OFFICIAL GRADUATION LIST"
        : "PROVISIONAL GRADUATION LIST";

    let curY = renderOfficialPdfLetterhead(
      doc,
      statusLabel,
      posting.title,
      `CONGREGATION ${posting.graduationYear} • ${posting.status.toUpperCase()}`,
      dateStr
    );

    // Ceremony metadata summary banner
    curY += 2;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.roundedRect(12, curY, 186, 17, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Ceremony Date: ${posting.graduationDate}`, 16, curY + 5.5);
    doc.text(`Venue: ${posting.venue}`, 76, curY + 5.5, { maxWidth: 118 });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    const clearedCount = entries.filter(e => e.listStatus === "Cleared & Approved" || e.listStatus === "Conferred").length;
    const provisionalCount = entries.filter(e => e.listStatus === "Provisional").length;
    doc.text(
      `Total Listed Graduands: ${entries.length}   |   Cleared & Approved: ${clearedCount}   |   Provisional: ${provisionalCount}${posting.clearanceDeadline ? `   |   Clearance Deadline: ${posting.clearanceDeadline}` : ""}`,
      16,
      curY + 12.5
    );

    curY += 22;

    // Group graduands by Course / Program
    const grouped = new Map<string, GraduationListEntry[]>();
    entries.forEach(entry => {
      const courseKey = entry.courseName || "General Program";
      if (!grouped.has(courseKey)) grouped.set(courseKey, []);
      grouped.get(courseKey)!.push(entry);
    });

    const sortedGroups = Array.from(grouped.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    const drawTableHeader = (y: number): number => {
      doc.setFillColor(15, 23, 42);
      doc.rect(12, y, 186, 6.2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.6);
      doc.setTextColor(255, 255, 255);
      doc.text("#", 14.5, y + 4.2);
      doc.text("ADMISSION NUMBER", 22, y + 4.2);
      doc.text("GRADUAND FULL NAME", 56, y + 4.2);
      doc.text("AWARD", 118, y + 4.2);
      doc.text("CLASSIFICATION", 145, y + 4.2);
      doc.text("STATUS", 174, y + 4.2);
      return y + 6.2;
    };

    const ensureSpace = (neededMm: number) => {
      if (curY + neededMm > 274) {
        addEastportCollegeFooterToPdf(doc);
        doc.addPage();
        curY = 16;
      }
    };

    let globalIdx = 1;
    for (const [courseName, groupEntries] of sortedGroups) {
      ensureSpace(18);
      // Course Group Heading
      doc.setFillColor(238, 242, 255);
      doc.setDrawColor(199, 210, 254);
      doc.rect(12, curY, 186, 6.5, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(30, 58, 138);
      doc.text(`${courseName.toUpperCase()} (${groupEntries.length} Graduand${groupEntries.length === 1 ? "" : "s"})`, 15, curY + 4.5, { maxWidth: 180 });
      curY += 6.5;

      curY = drawTableHeader(curY);

      const sortedStudents = [...groupEntries].sort((a, b) => a.fullName.localeCompare(b.fullName));
      for (let i = 0; i < sortedStudents.length; i++) {
        ensureSpace(7.5);
        if (curY === 16) {
          curY = drawTableHeader(curY);
        }
        const item = sortedStudents[i];
        const liveSt = studentMap.get(item.studentId) || studentMap.get((item.admissionNo || "").toLowerCase());
        const liveBal = liveSt && typeof liveSt.balance === "number" ? liveSt.balance : item.feeBalanceSnapshot;

        doc.setFillColor(i % 2 === 0 ? 255 : 248, i % 2 === 0 ? 255 : 250, i % 2 === 0 ? 255 : 252);
        doc.rect(12, curY, 186, 6.2, "F");
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.15);
        doc.rect(12, curY, 186, 6.2, "S");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.6);
        doc.setTextColor(71, 85, 105);
        doc.text(String(globalIdx++), 14.5, curY + 4.2);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 58, 138);
        doc.text(item.admissionNo || "-", 22, curY + 4.2, { maxWidth: 32 });

        doc.setTextColor(15, 23, 42);
        doc.text((item.fullName || "").toUpperCase(), 56, curY + 4.2, { maxWidth: 60 });

        doc.setFont("helvetica", "normal");
        doc.setTextColor(51, 65, 85);
        doc.text(item.awardLevel === "Craft Certificate" ? "Certificate" : (item.awardLevel || "Diploma"), 118, curY + 4.2, { maxWidth: 25 });
        doc.text(item.classification || "Credit", 145, curY + 4.2, { maxWidth: 27 });

        doc.setFont("helvetica", "bold");
        if (item.listStatus === "Cleared & Approved" || item.listStatus === "Conferred") {
          doc.setTextColor(5, 150, 105);
        } else if (item.listStatus === "Deferred") {
          doc.setTextColor(225, 29, 72);
        } else {
          doc.setTextColor(180, 83, 9);
        }
        const statusText = item.listStatus === "Cleared & Approved" ? "APPROVED" : item.listStatus.toUpperCase();
        doc.text(liveBal > 0 && item.listStatus === "Provisional" ? "PROVISIONAL (BAL)" : statusText, 174, curY + 4.2, { maxWidth: 23 });

        curY += 6.2;
      }
      curY += 3.5;
    }

    // Official Sign-Off Block
    ensureSpace(24);
    curY += 4;
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);

    doc.line(16, curY + 8, 62, curY + 8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(30, 41, 59);
    doc.text("ACADEMIC REGISTRAR / DEAN", 39, curY + 12, { align: "center" });

    doc.line(76, curY + 8, 122, curY + 8);
    doc.text("FINANCE OFFICER / BURSAR", 99, curY + 12, { align: "center" });

    doc.line(136, curY + 8, 182, curY + 8);
    doc.text("PRINCIPAL / DIRECTOR (SEAL)", 159, curY + 12, { align: "center" });

    addEastportCollegeFooterToPdf(doc);

    const safeTitle = posting.title.replace(/[^a-zA-Z0-9]+/g, "_").slice(0, 40);
    doc.save(`EITC_Graduation_List_${posting.graduationYear}_${safeTitle}.pdf`);
  }

  /**
   * Export Official Graduation List to Excel (.xlsx)
   */
  static exportGraduationListExcel(
    posting: GraduationPosting,
    entries: GraduationListEntry[],
    liveStudents: Student[]
  ): void {
    const studentMap = new Map<string, Student>();
    liveStudents.forEach(s => {
      studentMap.set(s.id, s);
      if (s.admissionNo) studentMap.set(s.admissionNo.toLowerCase(), s);
    });

    const sorted = [...entries].sort((a, b) =>
      (a.courseName || "").localeCompare(b.courseName || "") || a.fullName.localeCompare(b.fullName)
    );

    const rows = sorted.map((e, idx) => {
      const liveSt = studentMap.get(e.studentId) || studentMap.get((e.admissionNo || "").toLowerCase());
      const liveBal = liveSt && typeof liveSt.balance === "number" ? liveSt.balance : e.feeBalanceSnapshot;
      return {
        "#": idx + 1,
        "Admission Number": e.admissionNo,
        "Full Name": e.fullName.toUpperCase(),
        "Gender": e.gender,
        "Phone": e.phone || liveSt?.phone || "",
        "Course / Program": e.courseName,
        "School / Department": e.schoolDepartment || "",
        "Award Level": e.awardLevel === "Craft Certificate" ? "Certificate" : e.awardLevel,
        "Classification": e.classification,
        "Live Fee Balance (KES)": liveBal,
        "Fee Clearance": liveBal <= 0 ? "Cleared" : "Has Balance",
        "Graduation List Status": e.listStatus,
        "Gown Size": e.gownSize || "M",
        "Approved By": e.approvedBy || "",
        "Remarks": e.remarks || ""
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `GradList_${posting.graduationYear}`);
    const safeTitle = posting.title.replace(/[^a-zA-Z0-9]+/g, "_").slice(0, 36);
    XLSX.writeFile(workbook, `EITC_Graduation_List_${posting.graduationYear}_${safeTitle}.xlsx`);
  }
}
