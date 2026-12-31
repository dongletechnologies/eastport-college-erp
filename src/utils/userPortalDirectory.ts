import { Staff, Student, UserAccount, UserRole } from "../types";
import { canAccessFinance, isBursar, isSystemDeveloperOnly, isTopSystemAdmin } from "../lib/accessControl";

export type PortalDirectoryCategory =
  | "all"
  | "leadership"
  | "finance"
  | "staff"
  | "students"
  | "parents";

export interface PortalDirectoryAccount {
  key: string;
  category: Exclude<PortalDirectoryCategory, "all">;
  accountId: string;
  fullName: string;
  role: UserRole;
  roleLabel: string;
  identifier: string;
  admissionNo?: string;
  staffId?: string;
  employeeNo?: string;
  email?: string;
  phone?: string;
  department: string;
  status: string;
  isFirstLogin: boolean;
  isPhoneVerified: boolean;
  isReadOnly: boolean;
  financeAccess: "none" | "read_only" | "full";
  lastLoginAt?: string;
  photoUrl?: string;
  accountProvisioned: boolean;
  userAccount?: UserAccount;
  accessibleModules: Array<{ id: string; label: string }>;
}

const MODULE_LABELS: Record<string, string> = {
  dashboard: "Dashboard Overview",
  visitor_gate_book: "Visitor Gate & Attendance",
  reception: "Reception & Inquiries",
  admissions: "Admissions Desk",
  students: "Student Directory",
  parents: "Parent Contacts",
  teachers: "Lecturers & Instructors",
  non_teaching_staff: "Support Staff",
  staff_leave: "Staff Leave",
  admin_attendance: "Staff Attendance",
  academics: "Courses & Departments",
  timetabling: "Timetable",
  assignments: "E-Learning & Assignments",
  attendance: "Class Attendance",
  exams: "Exams & Transcripts",
  exam_access_cards: "Exam Access Cards",
  alumni: "Graduation & Alumni",
  finance_ledger: "Fees & Finance",
  procurement: "Procurement",
  library: "Library & Resources",
  inventory: "Store & Inventory",
  transport: "Transport",
  hostel: "Hostels",
  meals: "Meals & Cafeteria",
  discipline: "Discipline",
  health: "Clinic / Health",
  events: "Events & Calendar",
  communication: "Communication",
  documents: "Documents",
  reports: "Reports & Analytics",
  user_accounts: "User Accounts & Security",
  data_consistency: "Data Consistency Hub",
  data_import: "Excel Data Import",
  administration: "Admin & Access Matrix",
  sms_otp: "SMS OTP & 2FA",
  website_cms: "Website CMS & Live View",
  settings: "College Settings",
  accreditation: "Accreditation & Licensing",
};

/**
 * Resolves the exact list of modules a user actually sees in their sidebar
 * based on their real UserAccount role and overrides, so the System Developer
 * can immediately guide them through their real screen.
 */
export function getVisibleModulesForUser(
  account: Partial<UserAccount>,
  rolePermissions?: Record<string, string[]>,
  disabledModules: string[] = []
): Array<{ id: string; label: string }> {
  const roleStr = String(account.role || UserRole.STUDENT);
  const normalizedRole = roleStr.toLowerCase().trim();
  const isDev = isSystemDeveloperOnly(account, roleStr);
  const isTopAdmin = isTopSystemAdmin(account);
  const canFin = canAccessFinance(account, roleStr);

  let moduleIds: string[] = [];

  if (isDev) {
    moduleIds = Object.keys(MODULE_LABELS);
  } else if (normalizedRole === "student") {
    moduleIds = [
      "dashboard",
      "academics",
      "timetabling",
      "assignments",
      "library",
      "exam_access_cards",
      "exams",
      "finance_ledger",
      "transport",
      "hostel",
      "meals",
      "health",
      "events",
      "communication",
      "alumni",
    ];
  } else if (normalizedRole.includes("parent")) {
    moduleIds = [
      "dashboard",
      "academics",
      "timetabling",
      "assignments",
      "library",
      "exam_access_cards",
      "exams",
      "finance_ledger",
      "transport",
      "hostel",
      "meals",
      "health",
      "events",
      "communication",
    ];
  } else if (normalizedRole.includes("librarian")) {
    moduleIds = ["dashboard", "library", "staff_leave", "events", "communication", "alumni"];
  } else if (normalizedRole.includes("receptionist") || normalizedRole.includes("marketer")) {
    moduleIds = ["dashboard", "reception", "visitor_gate_book", "admissions", "students", "parents", "staff_leave", "events", "communication", "alumni"];
  } else if (normalizedRole.includes("store") || normalizedRole.includes("inventory")) {
    moduleIds = ["dashboard", "inventory", "procurement", "staff_leave", "events", "communication", "alumni"];
  } else if (normalizedRole.includes("security") || normalizedRole.includes("guard")) {
    moduleIds = ["dashboard", "visitor_gate_book", "admin_attendance", "staff_leave", "events", "communication"];
  } else if (normalizedRole.includes("nurse") || normalizedRole.includes("clinic")) {
    moduleIds = ["dashboard", "health", "staff_leave", "events", "communication", "alumni"];
  } else if (normalizedRole.includes("transport")) {
    moduleIds = ["dashboard", "transport", "staff_leave", "events", "communication", "alumni"];
  } else if (normalizedRole.includes("hostel") || normalizedRole.includes("warden")) {
    moduleIds = ["dashboard", "hostel", "meals", "staff_leave", "events", "communication", "alumni"];
  } else if (normalizedRole.includes("accountant") || normalizedRole.includes("bursar") || normalizedRole.includes("finance")) {
    moduleIds = ["dashboard", "finance_ledger", "procurement", "inventory", "students", "parents", "admissions", "staff_leave", "events", "communication", "reports", "alumni"];
  } else if (
    (normalizedRole === "teacher" || normalizedRole === "class teacher" || normalizedRole.includes("teacher") || normalizedRole.includes("lecturer")) &&
    !isTopAdmin
  ) {
    moduleIds = [
      "dashboard",
      "academics",
      "timetabling",
      "assignments",
      "library",
      "attendance",
      "exam_access_cards",
      "exams",
      "students",
      "staff_leave",
      "events",
      "communication",
      "alumni",
      "discipline",
    ];
  } else {
    // Executive / Admin / Principal / Deputy / Dean / Super Admin / Auditor
    moduleIds = Object.keys(MODULE_LABELS).filter((id) => {
      if (id === "website_cms") return isTopAdmin;
      if (id === "data_consistency" && (normalizedRole.includes("principal") || normalizedRole === "school admin")) {
        return false;
      }
      if (rolePermissions && Array.isArray(rolePermissions[id]) && rolePermissions[id].length > 0) {
        if (normalizedRole === "super admin" || isTopAdmin) return true;
        return rolePermissions[id].includes(roleStr);
      }
      return true;
    });
  }

  return moduleIds
    .filter((id) => {
      if (id === "finance_ledger" && !canFin) return false;
      if (!isDev && Array.isArray(disabledModules) && disabledModules.includes(id)) return false;
      return Boolean(MODULE_LABELS[id]);
    })
    .map((id) => ({ id, label: MODULE_LABELS[id] || id }));
}

export function resolveUserPortalCategory(
  role: string,
  financeAccess?: string
): Exclude<PortalDirectoryCategory, "all"> {
  const r = (role || "").toLowerCase().trim();
  if (r === "student" || r.includes("student")) return "students";
  if (r === "parent" || r === "parent / guardian" || r.includes("parent")) return "parents";
  if (
    r === "super admin" ||
    r === "school admin" ||
    r === "school director" ||
    r === "principal" ||
    r === "principal / director" ||
    r === "deputy principal" ||
    r === "academic dean" ||
    r === "system auditor" ||
    r.includes("principal") ||
    r.includes("director") ||
    r.includes("admin") ||
    r.includes("dean")
  ) {
    return "leadership";
  }
  if (r.includes("bursar") || r.includes("accountant") || r.includes("finance") || financeAccess === "full") {
    return "finance";
  }
  return "staff";
}

function resolveFinanceAccessLevel(account: Partial<UserAccount>): "none" | "read_only" | "full" {
  if (account.financeAccess === "full" || account.financeAccess === "read_only" || account.financeAccess === "none") {
    return account.financeAccess;
  }
  if (isTopSystemAdmin(account) || isBursar(account)) return "full";
  if (canAccessFinance(account, String(account.role || ""))) return "read_only";
  return "none";
}

/**
 * Builds the System Developer's live User App Portal directory strictly from real
 * `user_accounts` records (preserving exact role, status, flags, and login identifiers),
 * enriched with linked student/staff profile details. Excludes only the Developer's own root account.
 */
export function buildPortalDirectoryAccounts(params: {
  userAccounts: UserAccount[];
  students: Student[];
  staff: Staff[];
  rolePermissions?: Record<string, string[]>;
  disabledModules?: string[];
  currentUserId?: string;
}): PortalDirectoryAccount[] {
  const { userAccounts, students, staff, rolePermissions, disabledModules = [], currentUserId } = params;

  const studentByAdm = new Map<string, Student>();
  const studentById = new Map<string, Student>();
  for (const s of students || []) {
    if (!s) continue;
    if (s.id) studentById.set(s.id.toLowerCase(), s);
    if (s.admissionNo) studentByAdm.set(s.admissionNo.trim().toLowerCase(), s);
  }

  const staffById = new Map<string, Staff>();
  const staffByEmp = new Map<string, Staff>();
  const staffByEmail = new Map<string, Staff>();
  for (const st of staff || []) {
    if (!st) continue;
    if (st.id) staffById.set(st.id.toLowerCase(), st);
    if (st.staffId) staffByEmp.set(st.staffId.trim().toLowerCase(), st);
    if (st.employeeNo) staffByEmp.set(st.employeeNo.trim().toLowerCase(), st);
    if (st.email) staffByEmail.set(st.email.trim().toLowerCase(), st);
  }

  const results: PortalDirectoryAccount[] = [];
  const seenAccountIds = new Set<string>();
  const coveredStudentIds = new Set<string>();
  const coveredStaffIds = new Set<string>();

  for (const acc of userAccounts || []) {
    if (!acc || !acc.fullName) continue;
    if (isSystemDeveloperOnly(acc, String(acc.role || ""))) continue;
    if (currentUserId && String(acc.id || "").toLowerCase() === currentUserId.toLowerCase()) continue;

    const dedupeKey = String(acc.id || acc.email || acc.admissionNo || acc.employeeNo || "").toLowerCase();
    if (dedupeKey && seenAccountIds.has(dedupeKey)) continue;
    if (dedupeKey) seenAccountIds.add(dedupeKey);

    const admKey = (acc.admissionNo || "").trim().toLowerCase();
    const empKey = (acc.employeeNo || acc.staffId || "").trim().toLowerCase();
    const emailKey = (acc.email || "").trim().toLowerCase();
    const linkedStudent =
      (acc.studentId ? studentById.get(acc.studentId.toLowerCase()) : undefined) ||
      (admKey ? studentByAdm.get(admKey) : undefined) ||
      (acc.id ? studentById.get(acc.id.toLowerCase()) : undefined);
    const linkedStaff =
      (acc.staffId ? staffById.get(acc.staffId.toLowerCase()) || staffByEmp.get(acc.staffId.toLowerCase()) : undefined) ||
      (empKey ? staffByEmp.get(empKey) : undefined) ||
      (emailKey ? staffByEmail.get(emailKey) : undefined) ||
      (acc.id ? staffById.get(acc.id.toLowerCase()) : undefined);

    if (linkedStudent?.id) coveredStudentIds.add(linkedStudent.id.toLowerCase());
    if (linkedStaff?.id) coveredStaffIds.add(linkedStaff.id.toLowerCase());

    const exactRole = (acc.role || UserRole.STUDENT) as UserRole;
    const finAccess = resolveFinanceAccessLevel(acc);
    const category = resolveUserPortalCategory(String(exactRole), finAccess);

    const department =
      category === "students"
        ? (linkedStudent as any)?.course || (linkedStudent as any)?.courseName || linkedStudent?.classId || "TVET Program"
        : (linkedStaff as any)?.department || linkedStaff?.departmentId || acc.title || String(exactRole);

    results.push({
      key: `acc:${acc.id}`,
      category,
      accountId: acc.id,
      fullName: acc.fullName,
      role: exactRole,
      roleLabel: acc.title ? `${exactRole} • ${acc.title}` : String(exactRole),
      identifier: acc.admissionNo || linkedStudent?.admissionNo || acc.employeeNo || acc.staffId || acc.id,
      admissionNo: acc.admissionNo || linkedStudent?.admissionNo,
      staffId: acc.staffId || linkedStaff?.staffId,
      employeeNo: acc.employeeNo || linkedStaff?.employeeNo,
      email: acc.email,
      phone: acc.phone || linkedStudent?.phone || linkedStaff?.phone,
      department,
      status: acc.status || "Active",
      isFirstLogin: acc.isFirstLogin !== false,
      isPhoneVerified: Boolean(acc.isPhoneVerified),
      isReadOnly: Boolean(acc.isReadOnly),
      financeAccess: finAccess,
      lastLoginAt: acc.lastLogin,
      photoUrl: acc.photoUrl || linkedStudent?.photoUrl || (linkedStudent as any)?.passportPhoto || linkedStaff?.photoUrl,
      accountProvisioned: true,
      userAccount: acc,
      accessibleModules: getVisibleModulesForUser(acc, rolePermissions, disabledModules),
    });
  }

  // Also include any live staff or students that do not yet have a synced user_accounts entry
  for (const st of staff || []) {
    if (!st || !st.fullName) continue;
    if (st.id && coveredStaffIds.has(st.id.toLowerCase())) continue;
    if (isSystemDeveloperOnly({ id: st.id, employeeNo: st.employeeNo, email: st.email, phone: st.phone, fullName: st.fullName, role: st.role })) {
      continue;
    }
    const roleVal = (st.role || (String(st.type || "").toLowerCase() === "teaching" ? UserRole.TEACHER : UserRole.RECEPTIONIST)) as UserRole;
    const syntheticAcc: Partial<UserAccount> = {
      id: st.id || st.staffId,
      fullName: st.fullName,
      role: roleVal,
      employeeNo: st.employeeNo,
      staffId: st.staffId,
      email: st.email,
      phone: st.phone,
      financeAccess: st.financeAccess,
      isReadOnly: st.isReadOnly,
    };
    const finAccess = resolveFinanceAccessLevel(syntheticAcc);
    results.push({
      key: `staff-missing:${st.id || st.staffId}`,
      category: resolveUserPortalCategory(String(roleVal), finAccess),
      accountId: st.id || st.staffId || "UNSYNCED",
      fullName: st.fullName,
      role: roleVal,
      roleLabel: `${roleVal} (Account Not Synced)`,
      identifier: st.employeeNo || st.staffId || st.id,
      staffId: st.staffId,
      employeeNo: st.employeeNo,
      email: st.email,
      phone: st.phone,
      department: (st as any).department || st.departmentId || "College Staff",
      status: st.status || "No User Account",
      isFirstLogin: true,
      isPhoneVerified: false,
      isReadOnly: Boolean(st.isReadOnly),
      financeAccess: finAccess,
      photoUrl: st.photoUrl,
      accountProvisioned: false,
      accessibleModules: getVisibleModulesForUser(syntheticAcc, rolePermissions, disabledModules),
    });
  }

  for (const s of students || []) {
    if (!s || !s.admissionNo) continue;
    if (s.id && coveredStudentIds.has(s.id.toLowerCase())) continue;
    const syntheticAcc: Partial<UserAccount> = {
      id: s.id,
      fullName: s.fullName,
      role: UserRole.STUDENT,
      admissionNo: s.admissionNo,
      email: s.email,
      phone: s.phone,
    };
    results.push({
      key: `student-missing:${s.id || s.admissionNo}`,
      category: "students",
      accountId: s.id,
      fullName: s.fullName,
      role: UserRole.STUDENT,
      roleLabel: "Student (Account Not Synced)",
      identifier: s.admissionNo,
      admissionNo: s.admissionNo,
      email: s.email,
      phone: s.phone,
      department: (s as any).course || (s as any).courseName || s.classId || "TVET Program",
      status: s.status || "No User Account",
      isFirstLogin: true,
      isPhoneVerified: false,
      isReadOnly: false,
      financeAccess: "read_only",
      photoUrl: s.photoUrl || (s as any).passportPhoto,
      accountProvisioned: false,
      accessibleModules: getVisibleModulesForUser(syntheticAcc, rolePermissions, disabledModules),
    });
  }

  return results;
}

export function filterPortalDirectoryAccounts(
  entries: readonly PortalDirectoryAccount[],
  filters: {
    category?: PortalDirectoryCategory;
    searchQuery?: string;
    roleFilter?: string;
    departmentFilter?: string;
    statusFilter?: string;
  }
): PortalDirectoryAccount[] {
  const category = filters.category || "all";
  const q = (filters.searchQuery || "").toLowerCase().trim();
  const roleFilter = (filters.roleFilter || "all").toLowerCase();
  const departmentFilter = filters.departmentFilter || "all";
  const statusFilter = filters.statusFilter || "all";

  return entries.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (roleFilter !== "all" && String(item.role).toLowerCase() !== roleFilter) return false;
    if (departmentFilter !== "all" && item.department !== departmentFilter) return false;
    if (statusFilter === "active" && (item.status === "Suspended" || item.status === "Pending Deletion Approval" || !item.accountProvisioned)) {
      return false;
    }
    if (statusFilter === "suspended" && item.status !== "Suspended") return false;
    if (statusFilter === "first_login" && !item.isFirstLogin) return false;
    if (statusFilter === "unsynced" && item.accountProvisioned) return false;

    if (!q) return true;
    return (
      item.fullName.toLowerCase().includes(q) ||
      item.identifier.toLowerCase().includes(q) ||
      (item.admissionNo || "").toLowerCase().includes(q) ||
      (item.employeeNo || "").toLowerCase().includes(q) ||
      (item.staffId || "").toLowerCase().includes(q) ||
      (item.email || "").toLowerCase().includes(q) ||
      (item.phone || "").toLowerCase().includes(q) ||
      item.department.toLowerCase().includes(q) ||
      String(item.role).toLowerCase().includes(q) ||
      item.roleLabel.toLowerCase().includes(q)
    );
  });
}
