/**
 * Institutional Identification & Document Numbering Standard Utility
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Standards:
 * 1. Student Admission Number: EITC/{COURSE_CODE}/{SEQUENCE_4_DIGITS}/{YEAR_SUFFIX}
 *    e.g., EITC/CBM/0001/026, EITC/DICT/0042/026, EITC/CNA/0105/026
 * 
 * 2. Staff Employee / ID Number: EITC/STF/{TYPE_CODE}/{SEQUENCE_3_DIGITS}/{YEAR_SUFFIX}
 *    e.g., EITC/STF/FAC/001/026 (Faculty), EITC/STF/ADM/002/026 (Admin), EITC/STF/FIN/003/026 (Finance)
 * 
 * 3. Official Fee Receipt Number: REC-{YEAR}-{SEQUENCE_5_DIGITS}
 *    e.g., REC-2026-00001, REC-2026-00042, REC-2026-00105
 * 
 * 4. Official Student / Billing Invoice Number: INV-{YEAR}-{SEQUENCE_5_DIGITS}
 *    e.g., INV-2026-00001, INV-2026-00012, INV-2026-00250
 * 
 * 5. Procurement Local Purchase Order (LPO) Number: LPO-{YEAR}-{SEQUENCE_5_DIGITS}
 *    e.g., LPO-2026-00001, LPO-2026-00002, LPO-2026-00015
 */

import { EASTPORT_COURSES_CATALOG, INITIAL_STAFF } from "../db";

export function getCourseCodeAbbreviation(courseOrClass?: string): string {
  if (!courseOrClass) return "CBM";
  const trimmed = courseOrClass.trim();
  const uppercase = trimmed.toUpperCase();

  // 0. Institutional standardized course code overrides (live production conventions)
  if (uppercase === "PC" || uppercase === "COMP-PKG" || uppercase.includes("COMPUTER PACKAGES") || uppercase.startsWith("CLS-PC")) {
    return "PC";
  }

  // 1. Exact match against accredited catalog code or ID
  const directMatch = EASTPORT_COURSES_CATALOG.find(
    c => c.code.toUpperCase() === uppercase || c.id.toUpperCase() === uppercase
  );
  if (directMatch) return directMatch.code.toUpperCase();

  // 2. Exact match on course name
  const exactNameMatch = EASTPORT_COURSES_CATALOG.find(
    c => c.name.toUpperCase() === uppercase
  );
  if (exactNameMatch) return exactNameMatch.code.toUpperCase();

  // 3. Level-aware intelligent match from catalog
  const isDip = uppercase.includes("DIPLOMA") || uppercase.startsWith("D-") || uppercase.startsWith("DIP ");
  const isCert = uppercase.includes("CERTIFICATE") || uppercase.startsWith("C-") || uppercase.startsWith("CERT ");
  const isArtisan = uppercase.includes("ARTISAN") || uppercase.startsWith("A-") || uppercase.startsWith("ART ");

  // Candidate courses matching keywords
  const candidates = EASTPORT_COURSES_CATALOG.filter(c => {
    const cName = c.name.toUpperCase();
    return uppercase.includes(cName) || cName.includes(uppercase);
  });

  if (candidates.length > 0) {
    if (isDip) {
      const dipCourse = candidates.find(c => c.level.toLowerCase().includes("diploma"));
      if (dipCourse) return dipCourse.code.toUpperCase();
    }
    if (isCert) {
      const certCourse = candidates.find(c => c.level.toLowerCase().includes("certificate"));
      if (certCourse) return certCourse.code.toUpperCase();
    }
    if (isArtisan) {
      const artCourse = candidates.find(c => c.level.toLowerCase().includes("artisan"));
      if (artCourse) return artCourse.code.toUpperCase();
    }
    return candidates[0].code.toUpperCase();
  }

  // 4. Domain & Specialization specific mappings with Diploma / Certificate awareness
  if (uppercase.includes("HAIR") || uppercase.includes("BEAUTY") || uppercase.includes("COSMETOLOGY")) {
    return isDip ? "DHBC" : isCert ? "CHBC" : "HAIR";
  }
  if (uppercase.includes("FOOD") && uppercase.includes("BEVERAGE")) {
    return isDip ? "DFB" : isCert ? "CFB" : "DFB";
  }
  if (uppercase.includes("CATERING") || uppercase.includes("ACCOMMODATION")) {
    return isDip ? "DCAT" : isCert ? "CCAT" : "CAT";
  }
  if (uppercase.includes("COMPUTER PACKAGES") || uppercase.includes("PACKAGES") || uppercase === "PC" || uppercase.startsWith("CLS-PC")) {
    return "PC";
  }

  // Health Sciences
  if (uppercase.includes("PHLEBOTOMY")) return "PHLEB";
  if (uppercase.includes("CNA") || uppercase.includes("NURSE") || uppercase.includes("CAREGIVER")) return "CNA";
  if (uppercase.includes("PERIOPERATIVE") || uppercase.includes("THEATRE") || uppercase.includes("PTT")) {
    return isDip ? "DPTT" : isCert ? "CPTT" : "DPTT";
  }
  if (uppercase.includes("HEALTH SERVICES SUPPORT") || uppercase.includes("HSS")) {
    return isDip ? "DHSS" : isCert ? "CHSS" : isArtisan ? "AHSS" : "DHSS";
  }
  if (uppercase.includes("NUTRITION") || uppercase.includes("DIETETICS")) {
    return isDip ? "DND" : isCert ? "CND" : "DND";
  }
  if (uppercase.includes("COUNSELING") || uppercase.includes("COUNSELLING") || uppercase.includes("PSYCHOLOGY")) {
    return isDip ? "DCP" : isCert ? "CCCP" : "DCP";
  }
  if (uppercase.includes("COMMUNITY HEALTH") || uppercase.includes("CHD")) {
    return isDip ? "DCHD" : isCert ? "CCHD" : "DCHD";
  }
  if (uppercase.includes("SOCIAL WORK") || uppercase.includes("SWCD")) {
    return isDip ? "DSWCD" : isCert ? "CSWCD" : "DSWCD";
  }
  if (uppercase.includes("HEALTH RECORDS") || uppercase.includes("HRIT") || uppercase.includes("DHRIT")) {
    return isDip ? "DHRIT" : isCert ? "CHRIT" : "DHRIT";
  }

  // Business & Management
  if (uppercase.includes("SUPPLY CHAIN") || uppercase.includes("PROCUREMENT") || uppercase.includes("SCM")) {
    return isDip ? "DSCM" : isCert ? "CSCM" : "SCM";
  }
  if (uppercase.includes("PROJECT MANAGEMENT") || uppercase.includes("DPM")) {
    return isDip ? "DPM" : isCert ? "CPM" : "DPM";
  }
  if (uppercase.includes("SALES") || uppercase.includes("MARKETING")) {
    return isDip ? "DSM" : isCert ? "CSM" : isArtisan ? "ASM" : "DSM";
  }
  if (uppercase.includes("HUMAN RESOURCE") || uppercase.includes("HRM")) {
    return isDip ? "DHRM" : isCert ? "CHRM" : "HRM";
  }
  if (uppercase.includes("RECORDS") || uppercase.includes("INFORMATION SCIENCE") || uppercase.includes("ISRM")) {
    return isDip ? "DISRM" : isCert ? "CISRM" : "ISRM";
  }
  if (uppercase.includes("SECRETARIAL") || uppercase.includes("DSEC")) {
    return isDip ? "DSEC" : isCert ? "CSEC" : "DSEC";
  }
  if (uppercase.includes("ACCOUNTANCY") || uppercase.includes("ACCOUNTING") || uppercase.includes("ACCT")) {
    return isDip ? "DACCT" : isCert ? "CACCT" : "ACCT";
  }
  if (uppercase.includes("BUSINESS MANAGEMENT") || uppercase.includes("BUSINESS ADMINISTRATION") || uppercase.includes("CBM")) {
    return isDip ? "DBM" : isCert ? "CBM" : "CBM";
  }

  // ICT & Computing
  if (uppercase.includes("DICT") || uppercase.includes("INFORMATION COMMUNICATION") || uppercase.includes("ICT") || uppercase.includes("DIT")) {
    return isDip ? "DICT" : isCert ? "CICT" : isArtisan ? "AICT" : "DICT";
  }
  if (uppercase.includes("SOFTWARE") || uppercase.includes("PROGRAMMING")) {
    return isDip ? "DSE" : isCert ? "CSE" : "SOFT";
  }
  if (uppercase.includes("DIGITAL MARKETING")) return "DMKT";
  if (uppercase.includes("JOURNALISM") || uppercase.includes("MASS COMM") || uppercase.includes("JRN")) {
    return isDip ? "DJMC" : isCert ? "CJMC" : isArtisan ? "AJMC" : "JRN";
  }
  if (uppercase.includes("PUBLIC RELATIONS") || uppercase.includes("PR")) return "DPR";
  if (uppercase.includes("CCTV")) return "CCTV";
  if (uppercase.includes("GRAPHIC")) return "GRAPH";

  // Professional & International
  if (uppercase.includes("CPA")) return "CPA";
  if (uppercase.includes("CPSP")) return "CPSP";
  if (uppercase.includes("CHRP")) return "CHRP";
  if (uppercase.includes("CS")) return "CS";
  if (uppercase.includes("ABMA")) return "ABMA";
  if (uppercase.includes("ABE")) return "ABE";
  if (uppercase.includes("ICM")) return "ICM";
  if (uppercase.includes("GERMAN") || uppercase.includes("GER")) return "GER";
  if (uppercase.includes("FRENCH") || uppercase.includes("FRE")) return "FRE";
  if (uppercase.includes("IELTS")) return "IELTS";

  // Fallback acronym generator
  const words = uppercase.replace(/[^A-Z0-9\s]/g, "").split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    return words.map(w => w[0]).join("").slice(0, 5);
  }
  if (uppercase.replace(/[^A-Z0-9]/g, "").length >= 2) {
    return uppercase.replace(/[^A-Z0-9]/g, "").slice(0, 5);
  }

  return "CBM";
}

/**
 * Generates an official Eastport Student Admission Number
 */
export function generateStudentAdmissionNo(
  sequenceNumber: number,
  courseOrClass?: string,
  year: number | string = 2026
): string {
  const prefix = "EITC";
  const courseCode = getCourseCodeAbbreviation(courseOrClass);
  // Pad with 3 digits for institutional standards (<1000) matching EITC/{COURSE}/001/025 to 308/026
  const studentNum = String(sequenceNumber).padStart(sequenceNumber >= 1000 ? 4 : 3, "0");
  
  const yrStr = String(year);
  const yrSuffix = yrStr.length === 4 ? `0${yrStr.slice(2)}` : yrStr;

  return `${prefix}/${courseCode}/${studentNum}/${yrSuffix}`;
}

/**
 * Calculates the next non-colliding continuous admission number from a list of existing students
 */
export function getNextAdmissionNumber(
  existingStudents: Array<{ admissionNo?: string; id?: string; classId?: string }>,
  courseOrClass?: string,
  year: number | string = 2026
): string {
  let maxSeq = 0;
  const courseCode = getCourseCodeAbbreviation(courseOrClass);
  const yrStr = String(year);
  const yrSuffix = yrStr.length === 4 ? `0${yrStr.slice(2)}` : yrStr;

  const existingAdmissionSet = new Set<string>();

  // Also include students stored in local database if available
  try {
    if (typeof localStorage !== "undefined") {
      const stored = localStorage.getItem("eastport_college_students_v1") || localStorage.getItem("students");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          parsed.forEach((st: any) => {
            if (st?.admissionNo) existingAdmissionSet.add(st.admissionNo.trim().toUpperCase());
          });
        }
      }
    }
  } catch {
    // Ignore storage lookup failure in non-browser environments
  }

  existingStudents.forEach(st => {
    const adm = (st.admissionNo || "").trim();
    if (!adm) return;
    existingAdmissionSet.add(adm.toUpperCase());

    // 1. EITC/COURSE/0001/026 or EPIC/COURSE/0001/026 -> captures 0001
    const matchStandard = adm.match(/^(?:EITC|EPIC)\/[A-Za-z0-9_-]+\/(\d{1,5})\/(?:\d{2,4})$/i);
    // 2. EITC/0001/026 -> captures 0001
    const matchShort = adm.match(/^(?:EITC|EPIC)\/(\d{1,5})\/(?:\d{2,4})$/i);
    // 3. ADM-0001, MS-0001, STU-0001, S-0001 -> captures 0001
    const matchPrefix = adm.match(/^(?:ADM|MS|STU|S|EITC)-(\d{1,5})$/i);
    // 4. Middle segment slash: /0001/
    const matchSlash = adm.match(/\/(\d{1,5})\/(?:0?2[0-9]|202[0-9])$/i);

    let num: number | null = null;
    if (matchStandard && matchStandard[1]) {
      num = parseInt(matchStandard[1], 10);
    } else if (matchShort && matchShort[1]) {
      num = parseInt(matchShort[1], 10);
    } else if (matchPrefix && matchPrefix[1]) {
      num = parseInt(matchPrefix[1], 10);
    } else if (matchSlash && matchSlash[1]) {
      num = parseInt(matchSlash[1], 10);
    } else {
      const digits = adm.match(/\b(\d{1,5})\b/g);
      if (digits) {
        for (const d of digits) {
          const val = parseInt(d, 10);
          if (val !== 2025 && val !== 2026 && val !== 2027 && val !== 25 && val !== 26 && val !== 27) {
            num = val;
            break;
          }
        }
      }
    }

    if (num !== null && !isNaN(num) && num > maxSeq && num < 90000) {
      maxSeq = num;
    }
  });

  let nextSeq = Math.max(maxSeq + 1, 1);
  let candidate = generateStudentAdmissionNo(nextSeq, courseCode, yrSuffix);

  // Guarantee absolute collision freedom (never repeat an existing admission number)
  while (existingAdmissionSet.has(candidate.toUpperCase())) {
    nextSeq++;
    candidate = generateStudentAdmissionNo(nextSeq, courseCode, yrSuffix);
  }

  return candidate;
}

/**
 * Resolves standard 3-letter staff type code based on role and department
 */
export function getStaffTypeCode(staffTypeOrRole?: string, departmentId?: string): string {
  const roleUpper = (staffTypeOrRole || "").toUpperCase().trim();
  const deptUpper = (departmentId || "").toUpperCase().trim();
  const combined = `${roleUpper} ${deptUpper}`;

  // 1. Leadership, Administration & Governance
  if (roleUpper.includes("DEPUTY PRINCIPAL") || roleUpper.includes("DEP-PRIN")) {
    return "DEP";
  }
  if (
    roleUpper.includes("PRINCIPAL") ||
    roleUpper.includes("DIRECTOR") ||
    roleUpper.includes("DEAN") ||
    roleUpper.includes("REGISTRAR") ||
    roleUpper.includes("EXECUTIVE SECRETARY") ||
    roleUpper.includes("ADMINISTRATOR") ||
    roleUpper.includes("ADMINISTRATION") ||
    roleUpper.includes("MARKETING") ||
    deptUpper === "DEPT-ADMIN" ||
    deptUpper.includes("ADMIN") ||
    deptUpper.includes("MARKETING")
  ) {
    if (roleUpper.includes("LECTURER") && !roleUpper.includes("PRINCIPAL") && !roleUpper.includes("REGISTRAR")) {
      return "FAC";
    }
    return "ADM";
  }

  // 2. Finance, Accounting, Cashier & Bursar
  if (
    combined.includes("FIN") ||
    combined.includes("BURSAR") ||
    combined.includes("ACCOUNT") ||
    combined.includes("CASHIER")
  ) {
    return "FIN";
  }

  // 3. Reception & Front Office
  if (
    combined.includes("RECEPTION") ||
    combined.includes("FRONT OFFICE") ||
    combined.includes("SECRETARY")
  ) {
    return "REC";
  }

  // 4. Medical, Clinic, Health & Nursing Officer
  if (
    combined.includes("NURSE") ||
    combined.includes("CLINIC") ||
    combined.includes("SANATORIUM") ||
    combined.includes("HEALTH") ||
    combined.includes("MED")
  ) {
    if (roleUpper.includes("LECTURER") || roleUpper.includes("TEACH") || roleUpper.includes("TUTOR")) {
      return "FAC";
    }
    return "MED";
  }

  // 5. Library & Information Resources
  if (
    combined.includes("LIB") ||
    combined.includes("BOOK") ||
    combined.includes("RESOURCE CENTER")
  ) {
    return "LIB";
  }

  // 6. Boarding, Hostel & Student Welfare
  if (
    combined.includes("HOSTEL") ||
    combined.includes("WARDEN") ||
    combined.includes("BOARDING")
  ) {
    return "HST";
  }

  // 7. Campus Safety, Security & Gate Control
  if (
    combined.includes("SECURITY") ||
    combined.includes("GUARD") ||
    combined.includes("SAFETY") ||
    combined.includes("GATE")
  ) {
    return "SEC";
  }

  // 8. Transport, Fleet & Logistics
  if (
    combined.includes("TRANS") ||
    combined.includes("DRIVER") ||
    combined.includes("FLEET") ||
    combined.includes("LOGISTICS")
  ) {
    return "TRN";
  }

  // 9. Laboratory & Science/Computer Technologists
  if (
    combined.includes("LAB") ||
    combined.includes("TECHNOLOGIST") ||
    combined.includes("LABORATORY")
  ) {
    return "LAB";
  }

  // 10. Catering, Kitchen & Dining
  if (
    combined.includes("CATERING") ||
    combined.includes("CHEF") ||
    combined.includes("COOK") ||
    combined.includes("DINING") ||
    combined.includes("KITCHEN")
  ) {
    return "CAT";
  }

  // 11. Stores, Procurement, Caretaker, Facilities & Operations
  if (
    combined.includes("STORE") ||
    combined.includes("PROCURE") ||
    combined.includes("CARETAKER") ||
    combined.includes("GROUNDS") ||
    combined.includes("FACILITIES") ||
    combined.includes("INVENTORY") ||
    combined.includes("OPS")
  ) {
    return "OPS";
  }

  // 12. Internal Audit & Compliance
  if (
    combined.includes("AUDIT") ||
    combined.includes("COMPLIANCE") ||
    combined.includes("QUALITY ASSURANCE")
  ) {
    return "AUD";
  }

  // 13. Teaching Faculty / Lecturers / HODs / Trainers
  if (
    combined.includes("TEACH") ||
    combined.includes("FACULTY") ||
    combined.includes("LECTURER") ||
    combined.includes("TUTOR") ||
    combined.includes("HOD") ||
    combined.includes("TRAINER") ||
    combined.includes("INSTRUCTOR") ||
    combined.includes("EXAMINATION MASTER") ||
    combined.includes("EXAM MASTER") ||
    deptUpper === "DEPT-ACAD" ||
    deptUpper.includes("ACAD") ||
    deptUpper.includes("SCHOOL OF")
  ) {
    return "FAC";
  }

  return "FAC";
}

/**
 * Generates an official Eastport Staff Employee Number strictly adhering to institutional role/department conventions:
 * EITC/STF/{TYPE_CODE}/{SEQUENCE_3_DIGITS}/{YEAR_SUFFIX}
 * e.g., EITC/STF/FAC/012/026 (Faculty), EITC/STF/FIN/003/026 (Finance), EITC/STF/ADM/006/026 (Admin)
 */
export function generateStaffEmployeeNo(
  sequenceNumber: number,
  staffTypeOrRole?: string,
  year: number | string = 2026,
  departmentId?: string
): string {
  const prefix = "EITC/STF";
  const typeCode = getStaffTypeCode(staffTypeOrRole, departmentId);
  const staffNum = String(sequenceNumber).padStart(3, "0");
  const yrStr = String(year);
  const yrSuffix = yrStr.length === 4 ? `0${yrStr.slice(2)}` : yrStr;

  return `${prefix}/${typeCode}/${staffNum}/${yrSuffix}`;
}

/**
 * Calculates next continuous, non-colliding staff employee number from existing staff records
 * sequentially allocated per role/department type code.
 */
export function getNextStaffEmployeeNo(
  existingStaff: Array<{ employeeNo?: string; id?: string; type?: string; role?: string; departmentId?: string }>,
  staffTypeOrRole?: string,
  year: number | string = 2026,
  departmentId?: string
): string {
  const targetTypeCode = getStaffTypeCode(staffTypeOrRole, departmentId);
  let maxSeqForType = 0;
  const existingSet = new Set<string>();

  // Also include staff stored in local database if available
  try {
    if (typeof localStorage !== "undefined") {
      const stored = localStorage.getItem("eastport_college_staff_v1") || localStorage.getItem("staff");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          parsed.forEach((st: any) => {
            if (st?.employeeNo) existingSet.add(st.employeeNo.trim().toUpperCase());
          });
        }
      }
    }
  } catch {
    // Ignore storage lookup failure in non-browser environments
  }

  const allStaffCandidates = [...existingStaff];
  try {
    if (typeof INITIAL_STAFF !== "undefined" && Array.isArray(INITIAL_STAFF)) {
      INITIAL_STAFF.forEach(s => {
        if (!allStaffCandidates.some(ex => ex.id === s.id || ex.employeeNo === s.employeeNo)) {
          allStaffCandidates.push(s);
        }
      });
    }
  } catch {}

  allStaffCandidates.forEach(st => {
    const emp = (st.employeeNo || "").trim().toUpperCase();
    if (!emp) return;
    existingSet.add(emp);

    // Standard format: EITC/STF/{TYPE_CODE}/{SEQ}/{YEAR}
    const matchStandard = emp.match(/^(?:EITC|EPIC)\/STF\/([A-Za-z0-9_-]+)\/(\d{1,4})\/(?:\d{2,4})$/i);
    if (matchStandard && matchStandard[1] && matchStandard[2]) {
      const empTypeCode = matchStandard[1].toUpperCase();
      const num = parseInt(matchStandard[2], 10);
      if (empTypeCode === targetTypeCode && !isNaN(num) && num > maxSeqForType && num < 9999) {
        maxSeqForType = num;
      }
      return;
    }

    // Legacy format: EITC/{SEQ}/ST/{YEAR} (assigned to teaching faculty)
    const matchLegacy = emp.match(/^(?:EITC|EPIC)\/(\d{1,4})\/ST\/(?:\d{2,4})$/i);
    if (matchLegacy && matchLegacy[1]) {
      const num = parseInt(matchLegacy[1], 10);
      if (targetTypeCode === "FAC" && !isNaN(num) && num > maxSeqForType && num < 9999) {
        maxSeqForType = num;
      }
      return;
    }

    // Role-based matching fallback if employeeNo has prefix like FAC-001, FIN-002, ADM-003
    const matchPrefix = emp.match(/^([A-Za-z]{3,4})-(\d{1,4})$/i);
    if (matchPrefix && matchPrefix[1] && matchPrefix[2]) {
      const pfx = matchPrefix[1].toUpperCase();
      const num = parseInt(matchPrefix[2], 10);
      if (pfx === targetTypeCode && !isNaN(num) && num > maxSeqForType && num < 9999) {
        maxSeqForType = num;
      }
      return;
    }
  });

  let nextSeq = Math.max(maxSeqForType + 1, 1);
  let candidate = generateStaffEmployeeNo(nextSeq, staffTypeOrRole, year, departmentId);

  // Guarantee absolute collision freedom (never repeat an existing employee number across entire registry)
  while (existingSet.has(candidate.toUpperCase())) {
    nextSeq++;
    candidate = generateStaffEmployeeNo(nextSeq, staffTypeOrRole, year, departmentId);
  }

  return candidate;
}

/**
 * Normalizes raw admission numbers into standard EITC format
 */
export function formatAdmissionNo(rawNo?: string): string {
  if (!rawNo || !rawNo.trim()) return "EITC/ADM/0001/026";
  const cleaned = rawNo.trim();
  if (cleaned.startsWith("EITC/") || cleaned.startsWith("EPIC/")) {
    return cleaned.replace(/^EPIC\//, "EITC/");
  }
  if (cleaned.startsWith("ADM-") || cleaned.startsWith("STU-")) {
    const parts = cleaned.split("-");
    const seq = parts[parts.length - 1].padStart(4, "0");
    return `EITC/ADM/${seq}/026`;
  }
  return cleaned;
}

/**
 * Normalizes raw employee numbers into standard EITC/STF or EITC/{SEQ}/ST format
 */
export function formatStaffEmployeeNo(
  rawNo?: string,
  staffTypeOrRole?: string,
  year: number | string = 2026
): string {
  if (!rawNo || !rawNo.trim()) {
    return generateStaffEmployeeNo(1, staffTypeOrRole, year);
  }
  const cleaned = rawNo.trim().toUpperCase().replace(/^EPIC\//i, "EITC/");

  // Already matches standard canonical EITC/STF/{TYPE}/{SEQ}/{YEAR} format
  if (/^EITC\/STF\/[A-Z0-9-]+\/\d{3,4}\/\d{2,4}$/i.test(cleaned)) {
    return cleaned;
  }

  // Matches established institutional format EITC/{SEQ}/ST/{YEAR} (e.g., EITC/001/ST/025)
  if (/^EITC\/\d{3,4}\/ST\/\d{2,4}$/i.test(cleaned)) {
    return cleaned;
  }

  // Matches EITC/{DEPT_CODE}/{SEQ}/{YEAR} or EITC/{DEPT_CODE}/{SEQ}
  if (/^EITC\/[A-Z0-9-]+\/\d{3,4}(\/\d{2,4})?$/i.test(cleaned)) {
    return cleaned;
  }

  // Parse legacy identifiers (EMP-001, STF-001, ST-001, EMP001, pure digits)
  const numMatch = cleaned.match(/(\d{1,4})/);
  if (numMatch && numMatch[1]) {
    const seq = parseInt(numMatch[1], 10);
    return generateStaffEmployeeNo(seq, staffTypeOrRole, year);
  }

  return cleaned;
}

export function validateAdmissionNo(admNo: string): boolean {
  if (!admNo) return false;
  return /^(EITC|EPIC)\/[A-Z0-9-]+\/\d{3,4}\/\d{2,4}$/i.test(admNo.trim()) || admNo.trim().length >= 5;
}

export function validateStaffEmployeeNo(empNo: string): boolean {
  if (!empNo || !empNo.trim()) return false;
  const cleaned = empNo.trim().toUpperCase();
  return (
    /^EITC\/STF\/[A-Z0-9-]+\/\d{3,4}\/\d{2,4}$/i.test(cleaned) ||
    /^EITC\/\d{3,4}\/ST\/\d{2,4}$/i.test(cleaned) ||
    /^EITC\/[A-Z0-9-]+\/\d{3,4}(\/\d{2,4})?$/i.test(cleaned) ||
    /^(EMP|STF|FAC|ADM|FIN|MED|SEC|HST|TRN|LIB|OPS)-?\d{3,4}$/i.test(cleaned) ||
    (cleaned.startsWith("EITC/") && cleaned.length >= 7)
  );
}

// ============================================================================
// OFFICIAL RECEIPT NUMBERING STANDARDS
// ============================================================================

/**
 * Formats standard official shortened receipt number: EITC-{YY}{MM}-{SEQ3+}
 * e.g. EITC-2612-001, EITC-2612-672
 */
export function generateReceiptNumber(
  sequenceNumber: number,
  year: number | string = new Date().getFullYear(),
  month: number | string = new Date().getMonth() + 1
): string {
  const yr = String(year).slice(-2).padStart(2, "0");
  const mm = String(month).padStart(2, "0").slice(-2);
  const seq = String(sequenceNumber).padStart(sequenceNumber >= 1000 ? 4 : 3, "0");
  return `EITC-${yr}${mm}-${seq}`;
}

/**
 * Calculates next continuous, non-colliding shortened receipt number (EITC-YYMM-SEQ) from existing records
 */
export function getNextReceiptNumber(
  existingRecords: Array<{ id?: string; receiptNumber?: string; receipt_number?: string; referenceNo?: string }>,
  year: number | string = new Date().getFullYear(),
  month: number | string = new Date().getMonth() + 1
): string {
  let maxSeq = 0;
  const yr = String(year).slice(-2).padStart(2, "0");
  const mm = String(month).padStart(2, "0").slice(-2);
  const existingSet = new Set<string>();

  existingRecords.forEach(r => {
    const values = [r.id, r.receiptNumber, r.receipt_number, r.referenceNo].filter(Boolean) as string[];
    values.forEach(v => {
      existingSet.add(v.toUpperCase());
      const match =
        v.match(/EITC-\d{4}-(\d{2,6})/i) ||
        v.match(/EITC\/\d{2,4}\/(\d{2,6})/i) ||
        v.match(/REC-\d{4}-(\d{3,6})/i) ||
        v.match(/RCPT?-(\d{3,6})/i) ||
        v.match(/RCP-\w+-(\d{3,6})/i) ||
        v.match(/NFI-RCPT-(\d{3,6})/i);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxSeq && num < 999999) {
          maxSeq = num;
        }
      }
    });
  });

  let nextSeq = Math.max(maxSeq + 1, existingRecords.length + 1, 1);
  let candidate = generateReceiptNumber(nextSeq, yr, mm);

  while (existingSet.has(candidate.toUpperCase())) {
    nextSeq++;
    candidate = generateReceiptNumber(nextSeq, yr, mm);
  }

  return candidate;
}

// ============================================================================
// OFFICIAL INVOICE & BILLING NUMBERING STANDARDS
// ============================================================================

/**
 * Formats standard official invoice number: INV-{YEAR}-{SEQUENCE_5_DIGITS}
 */
export function generateInvoiceNumber(sequenceNumber: number, year: number | string = 2026): string {
  const yr = String(year).slice(0, 4);
  const seq = String(sequenceNumber).padStart(5, "0");
  return `INV-${yr}-${seq}`;
}

/**
 * Calculates next continuous, non-colliding invoice number from existing bills/invoices
 */
export function getNextInvoiceNumber(
  existingBills: Array<{ id?: string; invoiceNumber?: string; invoice_number?: string; billId?: string }>,
  year: number | string = 2026
): string {
  let maxSeq = 0;
  const yr = String(year).slice(0, 4);
  const existingSet = new Set<string>();

  existingBills.forEach(b => {
    const values = [b.id, b.invoiceNumber, b.invoice_number, b.billId].filter(Boolean) as string[];
    values.forEach(v => {
      existingSet.add(v.toUpperCase());
      const match = v.match(/INV-\d{4}-(\d{3,6})/i) || v.match(/BILL-\d{4}-\w+-(\d{3,6})/i) || v.match(/FB-(\d{3,6})/i);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxSeq && num < 999999) {
          maxSeq = num;
        }
      }
    });
  });

  let nextSeq = Math.max(maxSeq + 1, existingBills.length + 1, 1);
  let candidate = generateInvoiceNumber(nextSeq, yr);

  while (existingSet.has(candidate.toUpperCase())) {
    nextSeq++;
    candidate = generateInvoiceNumber(nextSeq, yr);
  }

  return candidate;
}

// ============================================================================
// PROCUREMENT LOCAL PURCHASE ORDER (LPO) NUMBERING STANDARDS
// ============================================================================

/**
 * Formats standard official Local Purchase Order number: LPO-{YEAR}-{SEQUENCE_5_DIGITS}
 */
export function generateLPONumber(sequenceNumber: number, year: number | string = 2026): string {
  const yr = String(year).slice(0, 4);
  const seq = String(sequenceNumber).padStart(5, "0");
  return `LPO-${yr}-${seq}`;
}

/**
 * Calculates next continuous, non-colliding LPO number from existing purchase orders
 */
export function getNextLPONumber(
  existingLpos: Array<{ id?: string; lpoNumber?: string; poNumber?: string; orderNumber?: string }>,
  year: number | string = 2026
): string {
  let maxSeq = 0;
  const yr = String(year).slice(0, 4);
  const existingSet = new Set<string>();

  existingLpos.forEach(l => {
    const values = [l.id, l.lpoNumber, l.poNumber, l.orderNumber].filter(Boolean) as string[];
    values.forEach(v => {
      existingSet.add(v.toUpperCase());
      const match = v.match(/LPO-\d{4}-(\d{3,6})/i) || v.match(/LPO-(\d{3,6})/i) || v.match(/PO-(\d{3,6})/i);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxSeq && num < 999999) {
          maxSeq = num;
        }
      }
    });
  });

  let nextSeq = Math.max(maxSeq + 1, existingLpos.length + 1, 1);
  let candidate = generateLPONumber(nextSeq, yr);

  while (existingSet.has(candidate.toUpperCase())) {
    nextSeq++;
    candidate = generateLPONumber(nextSeq, yr);
  }

  return candidate;
}

// ============================================================================
// INSTITUTIONAL STAFF & USER EMAIL STANDARDS (FIRST-NAME FORMAT)
// ============================================================================

const COMMON_TITLES = new Set([
  "DR", "DR.", "DOCTOR", "ENG", "ENG.", "ENGINEER", "CPA", "CPA.", "CPAK",
  "SISTER", "SR", "SR.", "MR", "MR.", "MRS", "MRS.", "MS", "MS.", "MISS",
  "PROF", "PROF.", "PROFESSOR", "REV", "REV.", "REVEREND", "HON", "HON.",
  "PASTOR", "PST", "BISHOP", "DEAN", "TR", "TR.", "TEACHER", "MADAM", "SIR"
]);

/**
 * Extracts clean first name from full person name, stripping common academic / professional honorifics and titles
 */
export function extractFirstName(fullName?: string): string {
  if (!fullName || !fullName.trim()) return "staff";
  
  // Split tokens by spaces, dots, commas, hyphens
  const tokens = fullName
    .replace(/[,\/\\()_-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  for (const token of tokens) {
    const clean = token.replace(/[^a-zA-Z]/g, "").toUpperCase();
    if (!clean) continue;
    if (COMMON_TITLES.has(clean)) continue;
    if (clean.length === 1) continue; // Skip single initials like "K."
    return clean.toLowerCase();
  }

  // Fallback to first non-empty token
  const fallback = (tokens[0] || "staff").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  return fallback || "staff";
}

/**
 * Generates official institutional first-name email format (e.g. `caroline@eastportcollege.ac.ke`)
 * Handles collisions gracefully by appending surname initial or sequential index if duplicate exists.
 */
export function generateStaffEmail(
  fullName: string,
  existingEmails: string[] = [],
  domain: string = "eastportcollege.ac.ke"
): string {
  const firstName = extractFirstName(fullName);
  const existingSet = new Set(existingEmails.map(e => e.trim().toLowerCase()));

  const primaryCandidate = `${firstName}@${domain}`.toLowerCase();
  if (!existingSet.has(primaryCandidate)) {
    return primaryCandidate;
  }

  // If collided, try extracting surname / second name initial
  const tokens = fullName
    .replace(/[,\/\\()_-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(t => t.replace(/[^a-zA-Z]/g, "").toLowerCase())
    .filter(t => t && !COMMON_TITLES.has(t.toUpperCase()) && t !== firstName);

  if (tokens.length > 0) {
    // Try first initial of second name e.g. geoffreyk@eastportcollege.ac.ke
    const initialCandidate = `${firstName}${tokens[0][0]}@${domain}`.toLowerCase();
    if (!existingSet.has(initialCandidate)) {
      return initialCandidate;
    }
    // Try surname e.g. kemboi@eastportcollege.ac.ke
    const surnameCandidate = `${tokens[tokens.length - 1]}@${domain}`.toLowerCase();
    if (!existingSet.has(surnameCandidate)) {
      return surnameCandidate;
    }
  }

  // Numeric fallback e.g. caroline2@eastportcollege.ac.ke
  let counter = 2;
  while (existingSet.has(`${firstName}${counter}@${domain}`.toLowerCase())) {
    counter++;
  }
  return `${firstName}${counter}@${domain}`.toLowerCase();
}

