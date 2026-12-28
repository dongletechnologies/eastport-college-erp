import {
  AlumniRecord,
  GraduationCohort,
  GraduationListEntry,
  GraduationPosting,
  Staff,
  Student,
  StudentClearanceRecord,
  StudentStatus,
  UserAccount,
  UserRole,
} from "../types";

export const LEGACY_FAKE_ALUMNI_IDS = new Set([
  "ALUM-2024-001",
  "ALUM-2024-002",
  "ALUM-2024-003",
  "ALUM-2023-001",
]);

export const LEGACY_FAKE_COHORT_IDS = new Set([
  "COHORT-2025-DEC",
  "COHORT-2024-DEC",
  "COHORT-2023-NOV",
]);

const PROTECTED_CORE_USER_IDS = new Set([
  "USR-SUPERADMIN",
  "USR-ADMIN-OBIYE",
  "USR-ADMIN-PURITY",
  "USR-DIR-TERER",
  "USR-ADMIN-MUTAI",
]);

const SYNTHETIC_STAFF_IDS = new Set([
  "ST-DEP-PRIN",
  "ST-HLTH-1",
  "ST-HLTH-2",
  "ST-TECH-1",
  "ST-HOSP-1",
  "ST-BEAU-1",
  "ST-LANG-1",
  "ST-CPA-1",
  "ST-SEC-EXEC",
  "ST-CASH",
  "ST-LAB",
  "ST-CAT",
  "ST-CARE",
]);

function normUpper(val?: string | null): string {
  return String(val || "").trim().replace(/\s+/g, " ").toUpperCase();
}

function normLower(val?: string | null): string {
  return String(val || "").trim().toLowerCase();
}

function deduceAwardFromText(courseName: string, classId?: string): AlumniRecord["awardLevel"] {
  const lower = `${courseName} ${classId || ""}`.toLowerCase();
  if (lower.includes("higher diploma") || lower.includes("h.dip")) return "Higher Diploma";
  if (lower.includes("diploma")) return "Diploma";
  if (
    lower.includes("computer package") ||
    lower.includes("short course") ||
    lower.includes("phlebotomy") ||
    lower.includes("/pc/") ||
    lower.includes("cls-pc")
  ) {
    return "Short Course";
  }
  if (
    lower.includes("craft") ||
    lower.includes("certificate") ||
    lower.includes("caregiv") ||
    lower.includes("cna") ||
    lower.includes("nurse assistant")
  ) {
    return "Craft Certificate";
  }
  if (lower.includes("artisan")) return "Artisan";
  if (lower.includes("kasneb") || lower.includes("cpa") || lower.includes("cdacc") || lower.includes("chrp")) {
    return "Professional (KASNEB/CDACC)";
  }
  return "Diploma";
}

function resolveDeptFromCourse(courseName: string, explicitDept?: string): string {
  if (explicitDept && explicitDept.trim()) return explicitDept.trim();
  const c = courseName.toLowerCase();
  if (c.includes("health") || c.includes("nurse") || c.includes("caregiv") || c.includes("perioperative") || c.includes("phlebotomy") || c.includes("cna")) {
    return "School of Health and Social Sciences";
  }
  if (c.includes("computer") || c.includes("ict") || c.includes("software") || c.includes("cyber")) {
    return "School of Information Communication Technology";
  }
  if (c.includes("hospitality") || c.includes("catering") || c.includes("culinary") || c.includes("tourism")) {
    return "School of Hospitality and Institutional Management";
  }
  if (c.includes("hair") || c.includes("beauty") || c.includes("cosmetology") || c.includes("fashion")) {
    return "School of Beauty, Hairdressing and Personal Care";
  }
  if (c.includes("business") || c.includes("account") || c.includes("cpa") || c.includes("human resource") || c.includes("secretarial")) {
    return "School of Business Studies";
  }
  if (c.includes("electrical") || c.includes("plumbing") || c.includes("automotive") || c.includes("mechanical") || c.includes("welding")) {
    return "School of Technical Studies";
  }
  return "Academic Faculty";
}

function mapStaffToUserRole(st: Staff): UserRole {
  const rLower = (st.role || "").toLowerCase();
  const dLower = (st.departmentId || "").toLowerCase();
  if (rLower.includes("director")) return UserRole.DIRECTOR;
  if (rLower.includes("principal") && !rLower.includes("deputy")) return UserRole.PRINCIPAL;
  if (rLower.includes("deputy")) return UserRole.DEPUTY_PRINCIPAL;
  if (rLower.includes("dean")) return UserRole.ACADEMIC_DEAN;
  if (rLower.includes("exam")) return UserRole.ADMIN;
  if (rLower.includes("bursar") || rLower.includes("accountant") || rLower.includes("cashier")) return UserRole.ACCOUNTANT;
  if (rLower.includes("librarian") || dLower.includes("lib")) return UserRole.LIBRARIAN;
  if (rLower.includes("store") || rLower.includes("inventory") || rLower.includes("procurement")) return UserRole.STORE_MANAGER;
  if (rLower.includes("transport") || rLower.includes("fleet") || rLower.includes("driver")) return UserRole.TRANSPORT_MANAGER;
  if (rLower.includes("hostel") || rLower.includes("warden") || rLower.includes("boarding")) return UserRole.HOSTEL_WARDEN;
  if (rLower.includes("nurse") || rLower.includes("clinic") || rLower.includes("health")) return UserRole.NURSE;
  if (rLower.includes("reception") || rLower.includes("front")) return UserRole.RECEPTIONIST;
  if (rLower.includes("security") || rLower.includes("guard")) return UserRole.SECURITY_GUARD;
  if (rLower.includes("marketer") || rLower.includes("marketing")) return UserRole.MARKETER;
  if (rLower.includes("technologist") || rLower.includes("technician") || dLower.includes("lab")) return UserRole.STORE_MANAGER;
  if (rLower.includes("catering") || rLower.includes("dining")) return UserRole.HOSTEL_WARDEN;
  if (rLower.includes("caretaker") || rLower.includes("grounds")) return UserRole.SECURITY_GUARD;
  return UserRole.TEACHER;
}

function makeStudentPlaceholderEmail(admissionNo?: string, fallbackId?: string): string {
  const token = (admissionNo || fallbackId || "student")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return `${token}@eastportinternationalcollege.ac.ke`;
}

function createCleanAlumniId(entry: { id?: string; studentId?: string; admissionNo?: string; fullName: string }, gradYear: number): string {
  const key = (entry.admissionNo || entry.studentId || entry.id || entry.fullName || "GRAD")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 28);
  return `ALUM-${gradYear}-${key}`;
}

export interface ReconcileAlumniInput {
  students: Student[];
  alumniRecords: AlumniRecord[];
  graduationPostings: GraduationPosting[];
  graduationListEntries: GraduationListEntry[];
  clearanceRecords?: StudentClearanceRecord[];
  todayIso?: string;
}

export interface ReconcileAlumniResult {
  students: Student[];
  alumniRecords: AlumniRecord[];
  graduationPostings: GraduationPosting[];
  graduationListEntries: GraduationListEntry[];
  clearanceRecords: StudentClearanceRecord[];
  conferredEntryCount: number;
  graduatedStudentCount: number;
  addedAlumniCount: number;
  changed: boolean;
}

/**
 * Idempotently syncs graduated students & conferred/past-ceremony graduation list entries
 * into canonical Alumni records, removing seeded legacy fake alumni.
 */
export function reconcileGraduatedAlumni(input: ReconcileAlumniInput): ReconcileAlumniResult {
  const todayIso = input.todayIso || new Date().toISOString().split("T")[0];
  const rawAlumni = Array.isArray(input.alumniRecords) ? input.alumniRecords : [];
  const cleanedExistingAlumni = rawAlumni.filter((a) => a && !LEGACY_FAKE_ALUMNI_IDS.has(a.id));

  const students = Array.isArray(input.students) ? [...input.students] : [];
  const postings = Array.isArray(input.graduationPostings) ? [...input.graduationPostings] : [];
  const entries = Array.isArray(input.graduationListEntries) ? [...input.graduationListEntries] : [];
  const clearanceRecords = Array.isArray(input.clearanceRecords) ? [...input.clearanceRecords] : [];

  const studentById = new Map<string, number>();
  const studentByAdm = new Map<string, number>();
  students.forEach((st, idx) => {
    if (!st) return;
    if (st.id) studentById.set(st.id, idx);
    if (st.admissionNo) studentByAdm.set(normUpper(st.admissionNo), idx);
  });

  const postingById = new Map<string, GraduationPosting>();
  postings.forEach((p) => {
    if (p?.id) postingById.set(p.id, p);
  });

  let conferredEntryCount = 0;
  let graduatedStudentCount = 0;
  let addedAlumniCount = 0;

  // 1. Mark approved entries on conferred/past-ceremony postings as Conferred
  const nextEntries = entries.map((entry) => {
    const posting = postingById.get(entry.postingId);
    const ceremonyPassed = Boolean(
      posting &&
      (posting.status === "Conferred" ||
        ((posting.status === "Final List Published" || posting.publishToWebsite) &&
          posting.graduationDate &&
          posting.graduationDate <= todayIso))
    );
    if (ceremonyPassed && entry.listStatus === "Cleared & Approved") {
      conferredEntryCount += 1;
      return {
        ...entry,
        listStatus: "Conferred" as const,
        remarks:
          entry.remarks && !entry.remarks.includes("Pending")
            ? entry.remarks
            : `Conferred at ${posting!.title} on ${posting!.graduationDate}.`,
      };
    }
    return entry;
  });

  const nextPostings = postings.map((p) => {
    const ceremonyPassed = Boolean(
      (p.status === "Final List Published" || p.publishToWebsite) &&
      p.graduationDate &&
      p.graduationDate <= todayIso
    );
    if (ceremonyPassed && p.status !== "Conferred") {
      return { ...p, status: "Conferred" as const, updatedAt: new Date().toISOString() };
    }
    return p;
  });

  // 2. Index existing alumni cleanly to preserve employment/certificate updates
  const alumniByKey = new Map<string, AlumniRecord>();
  const findExistingAlumniKey = (studentId?: string, admissionNo?: string, fullName?: string, gradYear?: number) => {
    const admKey = normUpper(admissionNo);
    const nameKey = normUpper(fullName);
    for (const [k, existing] of alumniByKey.entries()) {
      if (studentId && existing.studentId && existing.studentId === studentId) return k;
      if (admKey && existing.admissionNo && normUpper(existing.admissionNo) === admKey) return k;
      if (!admKey && !normUpper(existing.admissionNo) && nameKey && normUpper(existing.fullName) === nameKey && existing.graduationYear === gradYear) {
        return k;
      }
    }
    return null;
  };

  cleanedExistingAlumni.forEach((a) => {
    const key = a.id || a.admissionNo || `${normUpper(a.fullName)}-${a.graduationYear}`;
    alumniByKey.set(key, a);
  });

  const ensureClearance = (st: Student | null, adm: string, fullName: string, courseName: string, cohort: string): StudentClearanceRecord | undefined => {
    if (!st && !adm) return undefined;
    const existingClr = clearanceRecords.find(
      (c) =>
        (st && c.studentId === st.id) ||
        (adm && c.admissionNo && normUpper(c.admissionNo) === normUpper(adm))
    );
    if (existingClr) return existingClr;
    const feeBal = st && typeof st.balance === "number" ? st.balance : 0;
    const statusOk = feeBal <= 0;
    const gradYearNum = parseInt((cohort.match(/\b(20\d{2})\b/) || [])[1] || "2026", 10) || 2026;
    const deptName = resolveDeptFromCourse(courseName, (st as any)?.department || (st as any)?.schoolDepartment);
    const sid = st?.id || `GRAD-${adm.replace(/[^a-zA-Z0-9]/g, "")}`;
    const created: StudentClearanceRecord = {
      id: `CLR-${(st?.id || adm).replace(/[^a-zA-Z0-9]/g, "")}`,
      studentId: sid,
      admissionNo: adm,
      fullName,
      gender: st?.gender || "Male",
      phone: st?.phone || "",
      email: st?.email || makeStudentPlaceholderEmail(adm, sid),
      courseId: st?.classId || "TVET-PROG",
      courseName,
      departmentId: "DEPT-ACAD",
      departmentName: deptName,
      cohort,
      graduationYear: gradYearNum,
      initiatedAt: todayIso,
      completedAt: statusOk ? todayIso : undefined,
      overallStatus: statusOk ? "Cleared" : "In Progress",
      gownReturned: false,
      certificateReleaseApproved: statusOk,
      finalApprovedBy: statusOk ? "Academic Registrar & Principal" : undefined,
      qrVerificationCode: `EITC-CLR-${gradYearNum}-${(adm || sid).replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase()}`,
      departments: {
        finance: {
          departmentKey: "finance",
          departmentName: "Finance & Accounts",
          status: statusOk ? "Cleared" : "Attention Required",
          clearedBy: statusOk ? "Sharon Bowen (Accountant / Bursar)" : undefined,
          clearedAt: statusOk ? todayIso : undefined,
          remarks: statusOk ? "Zero fee balance." : `Outstanding KES ${feeBal.toLocaleString()}`,
          outstandingAmount: Math.max(0, feeBal),
        },
        library: {
          departmentKey: "library",
          departmentName: "Library & E-Resources",
          status: "Cleared",
          clearedBy: "College Librarian",
          clearedAt: todayIso,
          remarks: "No unreturned library books.",
        },
        academicDept: {
          departmentKey: "academicDept",
          departmentName: "Academic Department & Workshop",
          status: "Cleared",
          clearedBy: "Department HOD",
          clearedAt: todayIso,
          remarks: "Practical requirements satisfied.",
        },
        hostel: {
          departmentKey: "hostel",
          departmentName: "Hostels & Residence Halls",
          status: "Cleared",
          clearedBy: "Hostel Warden",
          clearedAt: todayIso,
          remarks: "Hostel clearance verified.",
        },
        exams: {
          departmentKey: "exams",
          departmentName: "Examinations & Academic Dean",
          status: "Cleared",
          clearedBy: "Jackline Cherotich (Academic Dean)",
          clearedAt: todayIso,
          remarks: "Modular assessments satisfied.",
        },
        registry: {
          departmentKey: "registry",
          departmentName: "Academic Registry & Principal",
          status: statusOk ? "Cleared" : "Pending",
          clearedBy: statusOk ? "Academic Registrar & Principal" : undefined,
          clearedAt: statusOk ? todayIso : undefined,
          remarks: statusOk ? "Approved for graduation." : "Awaiting finance settlement.",
        },
      },
    };
    clearanceRecords.push(created);
    return created;
  };

  // 3. Process conferred graduation list entries -> graduate matching students & upsert Alumni
  const processedStudentIndices = new Set<number>();
  for (const entry of nextEntries) {
    if (entry.listStatus !== "Conferred" && entry.listStatus !== "Cleared & Approved") continue;
    const posting = postingById.get(entry.postingId);
    const shouldGraduate =
      entry.listStatus === "Conferred" ||
      Boolean(posting && posting.graduationDate && posting.graduationDate <= todayIso);
    if (!shouldGraduate) continue;

    const stIdx =
      studentById.get(entry.studentId) ??
      (entry.admissionNo ? studentByAdm.get(normUpper(entry.admissionNo)) : undefined);
    const matchedStudent = typeof stIdx === "number" ? students[stIdx] : null;
    if (typeof stIdx === "number") {
      processedStudentIndices.add(stIdx);
      if (normUpper(matchedStudent!.status) !== "GRADUATED") {
        students[stIdx] = { ...matchedStudent!, status: StudentStatus.GRADUATED };
        graduatedStudentCount += 1;
      }
    }

    const gradYear = posting?.graduationYear || 2026;
    const gradDate = posting?.graduationDate || "2026-12-11";
    const cohort = posting?.title || `Class of ${gradYear}`;
    const resolvedAdm = matchedStudent?.admissionNo || entry.admissionNo || "";
    const resolvedName = matchedStudent?.fullName || entry.fullName;
    const resolvedCourse = entry.courseName || (matchedStudent as any)?.courseName || matchedStudent?.classId || "TVET Program";
    const clr = ensureClearance(matchedStudent, resolvedAdm, resolvedName, resolvedCourse, cohort);

    const existingKey = findExistingAlumniKey(matchedStudent?.id || entry.studentId, resolvedAdm, resolvedName, gradYear);
    const baseRecord: AlumniRecord = {
      id: existingKey || createCleanAlumniId({ id: entry.id, studentId: matchedStudent?.id, admissionNo: resolvedAdm, fullName: resolvedName }, gradYear),
      studentId: matchedStudent?.id || entry.studentId || entry.id,
      admissionNo: resolvedAdm,
      fullName: resolvedName,
      gender: (matchedStudent?.gender as any) || entry.gender || "Male",
      nationalId: matchedStudent?.nationalId || entry.nationalId || "",
      phone: matchedStudent?.phone || entry.phone || "",
      email: matchedStudent?.email || entry.email || makeStudentPlaceholderEmail(resolvedAdm, entry.id),
      photoUrl: matchedStudent?.photoUrl,
      courseId: matchedStudent?.classId || entry.courseId || "TVET-PROG",
      courseName: resolvedCourse,
      departmentId: "DEPT-ACAD",
      departmentName: resolveDeptFromCourse(resolvedCourse, entry.schoolDepartment),
      enrollmentYear: parseInt(matchedStudent?.admissionDate?.split("-")[0] || String(gradYear - 1), 10) || gradYear - 1,
      graduationYear: gradYear,
      graduationDate: gradDate,
      cohort,
      awardLevel: entry.awardLevel || deduceAwardFromText(resolvedCourse, entry.courseId),
      finalGrade: entry.classification || "Pass",
      clearanceId: clr?.id,
      clearanceStatus: entry.feeCleared || (matchedStudent?.balance ?? 0) <= 0 ? "Fully Cleared" : "Pending Clearance",
      certificateStatus: entry.feeCleared || (matchedStudent?.balance ?? 0) <= 0 ? "Ready for Collection" : "Not Issued",
      employmentStatus: "Seeking Employment",
      isRegisteredAlumniMember: true,
    };

    if (existingKey) {
      const prev = alumniByKey.get(existingKey)!;
      alumniByKey.set(existingKey, {
        ...baseRecord,
        ...prev,
        admissionNo: prev.admissionNo || baseRecord.admissionNo,
        fullName: prev.fullName || baseRecord.fullName,
        courseName: prev.courseName || baseRecord.courseName,
        cohort: prev.cohort || baseRecord.cohort,
        clearanceId: prev.clearanceId || baseRecord.clearanceId,
      });
    } else {
      alumniByKey.set(baseRecord.id, baseRecord);
      addedAlumniCount += 1;
    }
  }

  // 4. Also ensure any student explicitly marked StudentStatus.GRADUATED is populated in alumniRecords
  students.forEach((st, idx) => {
    if (!st || processedStudentIndices.has(idx)) return;
    if (normUpper(st.status) !== "GRADUATED") return;
    const courseName = (st as any).courseName || st.classId || "TVET Program";
    const gradYear = 2026;
    const cohort = `Class of ${gradYear}`;
    const existingKey = findExistingAlumniKey(st.id, st.admissionNo, st.fullName, gradYear);
    if (existingKey) return;
    const clr = ensureClearance(st, st.admissionNo, st.fullName, courseName, cohort);
    const rec: AlumniRecord = {
      id: createCleanAlumniId({ id: st.id, studentId: st.id, admissionNo: st.admissionNo, fullName: st.fullName }, gradYear),
      studentId: st.id,
      admissionNo: st.admissionNo,
      fullName: st.fullName,
      gender: st.gender || "Male",
      nationalId: st.nationalId || "",
      phone: st.phone || "",
      email: st.email || makeStudentPlaceholderEmail(st.admissionNo, st.id),
      photoUrl: st.photoUrl,
      courseId: st.classId || "TVET-PROG",
      courseName,
      departmentId: "DEPT-ACAD",
      departmentName: resolveDeptFromCourse(courseName, (st as any).department || (st as any).schoolDepartment),
      enrollmentYear: parseInt(st.admissionDate?.split("-")[0] || String(gradYear - 1), 10) || gradYear - 1,
      graduationYear: gradYear,
      graduationDate: todayIso,
      cohort,
      awardLevel: deduceAwardFromText(courseName, st.classId),
      finalGrade: "Pass",
      clearanceId: clr?.id,
      clearanceStatus: (st.balance ?? 0) <= 0 ? "Fully Cleared" : "Pending Clearance",
      certificateStatus: (st.balance ?? 0) <= 0 ? "Ready for Collection" : "Not Issued",
      employmentStatus: "Seeking Employment",
      isRegisteredAlumniMember: true,
    };
    alumniByKey.set(rec.id, rec);
    addedAlumniCount += 1;
  });

  const nextAlumni = Array.from(alumniByKey.values());
  const fakeStripped = nextAlumni.length !== rawAlumni.length || rawAlumni.some((a) => LEGACY_FAKE_ALUMNI_IDS.has(a?.id));
  const changed =
    conferredEntryCount > 0 ||
    graduatedStudentCount > 0 ||
    addedAlumniCount > 0 ||
    fakeStripped ||
    nextPostings.some((p, i) => p.status !== postings[i]?.status);

  return {
    students,
    alumniRecords: nextAlumni,
    graduationPostings: nextPostings,
    graduationListEntries: nextEntries,
    clearanceRecords,
    conferredEntryCount,
    graduatedStudentCount,
    addedAlumniCount,
    changed,
  };
}

export interface ReconcileUsersInput {
  userAccounts: UserAccount[];
  staff: Staff[];
  students: Student[];
  deletedUserIds?: string[];
}

export interface ReconcileUsersResult {
  userAccounts: UserAccount[];
  stats: {
    staffCount: number;
    studentCount: number;
    orphanStudentAccountsRemoved: number;
    duplicateAccountsRemoved: number;
    newlyCreatedCount: number;
    changed: boolean;
  };
}

/**
 * Reconciles user_accounts strictly against real live Staff and Students:
 * - Preserves core admin/governance users
 * - Deduplicates duplicate usr-stf-* staff records
 * - Purges obsolete/demo Student accounts that have no live Student record
 * - Consolidates duplicate student logins into 1 canonical UserAccount per real Student
 * - Auto-provisions missing UserAccounts for real Staff and Students
 */
export function reconcileUserAccounts(input: ReconcileUsersInput): ReconcileUsersResult {
  const deletedSet = new Set((input.deletedUserIds || []).map((v) => String(v || "").toLowerCase()));
  const rawUsers = Array.isArray(input.userAccounts) ? input.userAccounts : [];
  const rawStaff = Array.isArray(input.staff) ? input.staff : [];
  const rawStudents = Array.isArray(input.students) ? input.students : [];

  const nonStudentUsers: UserAccount[] = [];
  const existingStudentUsers: UserAccount[] = [];

  for (const acc of rawUsers) {
    if (!acc || !acc.fullName) continue;
    const nameUpper = normUpper(acc.fullName);
    if (!nameUpper || nameUpper.includes("VACANT")) continue;
    if (
      !PROTECTED_CORE_USER_IDS.has(acc.id) &&
      (deletedSet.has(normLower(acc.id)) || deletedSet.has(normLower(acc.email)))
    ) {
      continue;
    }
    if (normLower(acc.role) === "student") {
      existingStudentUsers.push(acc);
    } else {
      nonStudentUsers.push(acc);
    }
  }

  let duplicateAccountsRemoved = 0;
  let newlyCreatedCount = 0;

  // 1. Canonicalize & deduplicate Non-Student (Admin/Director/Staff/Parent) accounts
  // Sort so canonical IDs (not starting with usr-stf-) win as primary records before stale usr-stf-* dupes
  const sortedStaffAccounts = [...nonStudentUsers].sort((a, b) => {
    const aCore = PROTECTED_CORE_USER_IDS.has(a.id) ? 0 : /^usr-stf-/i.test(a.id) ? 2 : 1;
    const bCore = PROTECTED_CORE_USER_IDS.has(b.id) ? 0 : /^usr-stf-/i.test(b.id) ? 2 : 1;
    return aCore - bCore;
  });

  const canonicalNonStudentMap = new Map<string, UserAccount>();
  for (const acc of sortedStaffAccounts) {
    const emailKey = normLower(acc.email);
    const empKey = normLower(acc.employeeNo);
    const nameKey = normUpper(acc.fullName);

    let matchKey: string | null = null;
    for (const [k, ex] of canonicalNonStudentMap.entries()) {
      const sameId = acc.id && ex.id && acc.id.toLowerCase() === ex.id.toLowerCase();
      const sameEmp = empKey && normLower(ex.employeeNo) && empKey === normLower(ex.employeeNo);
      const sameEmail = emailKey && normLower(ex.email) && emailKey === normLower(ex.email);
      const sameNameAndNonParent =
        nameKey && normUpper(ex.fullName) === nameKey && normLower(acc.role) !== "parent / guardian" && normLower(ex.role) !== "parent / guardian";
      if (sameId || sameEmp || sameEmail || sameNameAndNonParent) {
        matchKey = k;
        break;
      }
    }

    if (matchKey) {
      duplicateAccountsRemoved += 1;
      const ex = canonicalNonStudentMap.get(matchKey)!;
      const preferNewCreds = !acc.isFirstLogin && ex.isFirstLogin;
      canonicalNonStudentMap.set(matchKey, {
        ...acc,
        ...ex,
        phone: ex.phone || acc.phone,
        employeeNo: ex.employeeNo || acc.employeeNo,
        staffId: ex.staffId || acc.staffId,
        password: preferNewCreds ? acc.password : (ex.password || acc.password),
        passwordHash: preferNewCreds ? acc.passwordHash : (ex.passwordHash || acc.passwordHash),
        rawPasswordHint: preferNewCreds ? acc.rawPasswordHint : (ex.rawPasswordHint || acc.rawPasswordHint),
        isFirstLogin: ex.isFirstLogin === false || acc.isFirstLogin === false ? false : ex.isFirstLogin,
        isPhoneVerified: Boolean(ex.isPhoneVerified || acc.isPhoneVerified),
      });
    } else {
      canonicalNonStudentMap.set(acc.id || emailKey || nameKey, acc);
    }
  }

  // Provision accounts for any real staff members missing a UserAccount
  for (const st of rawStaff) {
    if (!st || !st.id || !st.fullName || st.fullName.includes("Vacant") || SYNTHETIC_STAFF_IDS.has(st.id)) {
      continue;
    }
    const empKey = normLower(st.employeeNo);
    const emailKey = normLower(st.email);
    const nameKey = normUpper(st.fullName);
    const exists = Array.from(canonicalNonStudentMap.values()).some(
      (u) =>
        u.id === st.id ||
        u.staffId === st.id ||
        (empKey && normLower(u.employeeNo) === empKey) ||
        (emailKey && normLower(u.email) === emailKey) ||
        (nameKey && normUpper(u.fullName) === nameKey)
    );
    if (!exists) {
      newlyCreatedCount += 1;
      const newAcc: UserAccount = {
        id: `USR-${st.id}`,
        schoolId: "school-1",
        schoolName: "Eastport International Training College",
        fullName: st.fullName,
        email: st.email || `${st.id.toLowerCase()}@eastportcollege.ac.ke`,
        phone: st.phone || "",
        employeeNo: st.employeeNo || `EMP-${st.id}`,
        role: mapStaffToUserRole(st),
        staffId: st.id,
        isTeachingFaculty: Boolean(st.isTeachingStaff),
        secondaryRoles: (st.secondaryRoles as any) || [],
        password: "1234",
        passwordHash: "1234",
        rawPasswordHint: "1234",
        status: st.status === "Inactive" ? "Inactive" : "Active",
        createdAt: new Date().toISOString().split("T")[0],
        isPhoneVerified: false,
        mustChangePassword: true,
        isFirstLogin: true,
      };
      canonicalNonStudentMap.set(newAcc.id, newAcc);
    }
  }

  // 2. Canonicalize ALL Student accounts strictly against real live `students`
  const usedEmails = new Set<string>(
    Array.from(canonicalNonStudentMap.values())
      .map((u) => normLower(u.email))
      .filter(Boolean)
  );
  const canonicalStudentUsers: UserAccount[] = [];
  const usedExistingStudentAccountIds = new Set<string>();

  for (const st of rawStudents) {
    if (!st || !st.id || !st.fullName) continue;
    const stAdm = normUpper(st.admissionNo);
    const stEmail = normLower(st.email);
    const stName = normUpper(st.fullName);

    const unconsumed = existingStudentUsers.filter((u) => !usedExistingStudentAccountIds.has(u.id));
    const exactIdOrAdmCandidates = unconsumed.filter((u) => {
      const uAdm = normUpper(u.admissionNo || u.employeeNo);
      return (
        u.id === `usr-${st.id}` ||
        u.id === st.id ||
        u.studentId === st.id ||
        (stAdm && uAdm && uAdm === stAdm)
      );
    });
    const candidates =
      exactIdOrAdmCandidates.length > 0
        ? exactIdOrAdmCandidates
        : unconsumed.filter((u) => {
            const uEmail = normLower(u.email);
            return (
              (stEmail && uEmail === stEmail) ||
              (stName && normUpper(u.fullName) === stName)
            );
          });

    candidates.forEach((c) => usedExistingStudentAccountIds.add(c.id));
    if (candidates.length > 1) {
      duplicateAccountsRemoved += candidates.length - 1;
    }

    // Prefer existing account that already completed first-time login / verified phone or has usr-${st.id}
    candidates.sort((a, b) => {
      const aScore =
        (a.isFirstLogin === false ? 4 : 0) +
        (a.isPhoneVerified ? 2 : 0) +
        (a.id === `usr-${st.id}` ? 1 : 0);
      const bScore =
        (b.isFirstLogin === false ? 4 : 0) +
        (b.isPhoneVerified ? 2 : 0) +
        (b.id === `usr-${st.id}` ? 1 : 0);
      return bScore - aScore;
    });

    const best = candidates[0];
    if (!best) newlyCreatedCount += 1;

    const admNo = st.admissionNo || best?.admissionNo || best?.employeeNo || "";
    const candidateEmail =
      (st.email && !st.email.includes("invalid") ? st.email.trim() : "") ||
      (best?.email ? best.email.trim() : "") ||
      makeStudentPlaceholderEmail(admNo, st.id);
    let resolvedEmail = candidateEmail;
    if (usedEmails.has(normLower(resolvedEmail))) {
      resolvedEmail = makeStudentPlaceholderEmail(admNo, st.id);
      if (usedEmails.has(normLower(resolvedEmail))) {
        resolvedEmail = `${normLower(st.id).replace(/[^a-z0-9]/g, "")}@eastportinternationalcollege.ac.ke`;
      }
    }
    usedEmails.add(normLower(resolvedEmail));

    canonicalStudentUsers.push({
      id: `usr-${st.id}`,
      schoolId: best?.schoolId || "school-1",
      schoolName: best?.schoolName || "Eastport International Training College",
      fullName: st.fullName,
      email: resolvedEmail,
      phone: st.phone || best?.phone || "",
      employeeNo: admNo || undefined,
      admissionNo: admNo || undefined,
      studentId: st.id,
      role: UserRole.STUDENT,
      title: st.status === StudentStatus.GRADUATED ? "Graduate / Alumni" : "Student",
      photoUrl: st.photoUrl || best?.photoUrl,
      password: best?.password || "1234",
      passwordHash: best?.passwordHash || best?.password || "1234",
      rawPasswordHint: best?.rawPasswordHint || best?.password || "1234",
      status:
        best?.status === "Suspended" || st.status === StudentStatus.SUSPENDED
          ? "Suspended"
          : "Active",
      createdAt: best?.createdAt || st.admissionDate || "2026-01-01",
      isPhoneVerified: Boolean(best?.isPhoneVerified || (st.phone && st.phone.replace(/\D/g, "").length >= 9)),
      mustChangePassword: best ? Boolean(best.mustChangePassword) : true,
      isFirstLogin: best ? Boolean(best.isFirstLogin) : true,
    });
  }

  const orphanStudentAccountsRemoved = existingStudentUsers.filter(
    (u) => !usedExistingStudentAccountIds.has(u.id)
  ).length;

  const finalStaffUsers = Array.from(canonicalNonStudentMap.values());
  const finalUsers = [...finalStaffUsers, ...canonicalStudentUsers];
  const changed =
    orphanStudentAccountsRemoved > 0 ||
    duplicateAccountsRemoved > 0 ||
    newlyCreatedCount > 0 ||
    finalUsers.length !== rawUsers.length;

  return {
    userAccounts: finalUsers,
    stats: {
      staffCount: finalStaffUsers.length,
      studentCount: canonicalStudentUsers.length,
      orphanStudentAccountsRemoved,
      duplicateAccountsRemoved,
      newlyCreatedCount,
      changed,
    },
  };
}
