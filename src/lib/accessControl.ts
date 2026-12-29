/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Eastport International College - Access Control & Governance Engine
 * Implements granular RBAC, top-tier system administrative authority,
 * Director read-only governance, and finance module access controls.
 */

import { UserRole, UserAccount, Staff } from "../types";

export interface UserIdentity {
  id?: string;
  email?: string;
  phone?: string;
  role?: string | UserRole;
  fullName?: string;
  isTeachingStaff?: boolean;
  isTeachingFaculty?: boolean;
  isReadOnly?: boolean;
  financeAccess?: "none" | "read_only" | "full";
  employeeNo?: string;
  staffId?: string;
}

/**
 * Strict System Developer ONLY authority check.
 * Used for sensitive engineering & live user-assistance capabilities such as
 * the User App Portal ("view user account as they are to help navigate")
 * and Developer Controls. Explicitly returns FALSE for Super Admin (Kevin Obiye),
 * Purity Wanjiru, Principal, School Admin, Finance, and all standard roles.
 */
export function isSystemDeveloperOnly(user?: UserIdentity | null, roleString?: string): boolean {
  const email = (user?.email || "").toLowerCase().trim();
  const phone = (user?.phone || "").replace(/[^0-9]/g, "");
  const name = (user?.fullName || "").toLowerCase().trim();
  const id = (user?.id || "").toUpperCase().trim();
  const empNo = (user?.employeeNo || "").toUpperCase().trim();
  const role = (roleString || user?.role || "").toLowerCase().trim();

  if (
    role === "system developer" ||
    role === UserRole.SYSTEM_DEVELOPER.toLowerCase()
  ) {
    return true;
  }

  // If a role is explicitly set (either via roleString or user.role) and is NOT System Developer,
  // respect that active/target role rather than leaking System Developer privileges.
  if (role !== "") {
    return false;
  }

  if (
    id === "USR-SUPERADMIN" ||
    id === "DEV-001" ||
    empNo === "DEV-001" ||
    email.includes("dongletechnologies@gmail.com") ||
    email.includes("nyabuto@eastportcollege") ||
    (phone.length >= 8 && "0704247729".includes(phone.slice(-8))) ||
    name.includes("nyabuto")
  ) {
    return true;
  }

  return false;
}

/**
 * Top 3 System Administrators with sovereign system authority:
 * 1. Kevin Nyabuto (System Developer / Lead System Administrator)
 * 2. Kevin Obiye (Super Admin)
 * 3. Purity Wanjiru (School Admin)
 */
export function isTopSystemAdmin(user?: UserIdentity | null): boolean {
  if (!user) return false;
  const email = (user.email || "").toLowerCase().trim();
  const phone = (user.phone || "").replace(/[^0-9]/g, "");
  const name = (user.fullName || "").toLowerCase().trim();
  const id = (user.id || "").toUpperCase().trim();
  const empNo = (user.employeeNo || "").toUpperCase().trim();
  const role = (user.role || "").toLowerCase().trim();

  // Never grant Top 3 authority while operating as a Student, Parent, or non-executive target role
  if (role.includes("student") || role.includes("parent")) {
    return false;
  }

  // 1. Kevin Nyabuto (System Developer)
  if (
    id === "USR-SUPERADMIN" ||
    id === "DEV-001" ||
    empNo === "DEV-001" ||
    email.includes("dongletechnologies@gmail.com") ||
    email.includes("nyabuto@eastportcollege") ||
    (phone.length >= 8 && "0704247729".includes(phone.slice(-8))) ||
    name.includes("nyabuto") ||
    role === "system developer" ||
    role === UserRole.SYSTEM_DEVELOPER.toLowerCase()
  ) {
    return true;
  }

  // 2. Kevin Obiye (Super Admin)
  if (
    id === "USR-ADMIN-OBIYE" ||
    empNo === "ADM-OBIYE-001" ||
    email.includes("kevin.obiye") ||
    email.includes("obiye@eastportcollege") ||
    email.includes("admin@eastportcollege") ||
    (phone.length >= 8 && "0701863116".includes(phone.slice(-8))) ||
    name.includes("obiye") ||
    role === "super admin" ||
    role === UserRole.SUPER_ADMIN.toLowerCase()
  ) {
    return true;
  }

  // 3. Purity Wanjiru (School Admin)
  if (
    id === "USR-ADMIN-PURITY" ||
    empNo === "DNG-ADM-002" ||
    email.includes("purity.wanjiru") ||
    email.includes("purity@eastportcollege") ||
    (phone.length >= 8 && "0795227216".includes(phone.slice(-8))) ||
    name.includes("purity")
  ) {
    return true;
  }

  return false;
}

/**
 * Checks if the user is a member of the Finance department (Bursar Sharon Bowen,
 * accountants, cashiers, accounts clerks, or any personnel added to Finance).
 */
export function isFinanceStaff(user?: UserIdentity | null, roleString?: string): boolean {
  if (!user && !roleString) return false;
  const role = (roleString || user?.role || "").toLowerCase().trim();
  const name = (user?.fullName || "").toLowerCase().trim();
  const email = (user?.email || "").toLowerCase().trim();
  const id = (user?.id || "").toUpperCase().trim();
  const empNo = (user?.employeeNo || "").toUpperCase().trim();

  // Explicitly deny students, parents, and support staff
  if (
    role.includes("student") ||
    role.includes("parent") ||
    role.includes("receptionist") ||
    role.includes("marketer") ||
    role.includes("guard") ||
    role.includes("nurse") ||
    role.includes("driver")
  ) {
    return false;
  }

  // Bursar Sharon Bowen
  if (isBursar(user)) return true;

  // Explicit full finance access grant
  if (user?.financeAccess === "full") return true;

  // Roles in finance department: accountant, bursar, finance officer, cashier, accounts clerk, etc.
  if (
    role === "accountant" ||
    role === "bursar" ||
    role === "finance" ||
    role === "cashier" ||
    role === "accounts clerk" ||
    role === "finance officer" ||
    role === "finance clerk" ||
    role.includes("accountant") ||
    role.includes("bursar") ||
    role.includes("finance") ||
    role.includes("cashier")
  ) {
    return true;
  }

  // Staff assigned to Finance department by ID or employee number
  if (
    empNo.includes("/FIN/") ||
    empNo.includes("/ACC/") ||
    id.includes("-FIN") ||
    id.includes("-ACC") ||
    id.includes("BURSAR")
  ) {
    return true;
  }

  return false;
}

/**
 * Checks if the user is the Bursar / Head Accountant (Sharon Bowen)
 */
export function isBursar(user?: UserIdentity | null): boolean {
  if (!user) return false;
  const role = (user.role || "").toLowerCase().trim();
  const name = (user.fullName || "").toLowerCase().trim();
  const email = (user.email || "").toLowerCase().trim();
  const empNo = (user.employeeNo || "").toUpperCase().trim();
  const id = (user.id || "").toUpperCase().trim();

  // Explicitly deny students, parents, and support staff
  if (
    role.includes("student") ||
    role.includes("parent") ||
    role.includes("receptionist") ||
    role.includes("marketer") ||
    role.includes("guard")
  ) {
    return false;
  }

  return (
    id === "USR-ST-FIN" ||
    id === "USR-BURSAR-BOWEN" ||
    empNo === "EITC/STF/FIN/001/026" ||
    role === UserRole.ACCOUNTANT.toLowerCase() ||
    role.includes("accountant") ||
    role.includes("bursar") ||
    (name.includes("sharon bowen") && (email.includes("eastportcollege") || role.includes("accountant") || role.includes("bursar"))) ||
    email.includes("sharon@eastportcollege")
  );
}

/**
 * Checks if the user is School Director Moses Terer
 */
export function isSchoolDirector(user?: UserIdentity | null): boolean {
  if (!user) return false;
  const role = (user.role || "").toLowerCase();
  const name = (user.fullName || "").toLowerCase();
  const email = (user.email || "").toLowerCase().trim();
  const phone = (user.phone || "").replace(/[^0-9]/g, "");
  const empNo = (user.employeeNo || "").toUpperCase();
  const id = (user.id || "").toUpperCase();

  return (
    id === "USR-DIR-TERER" ||
    empNo === "EITC/STF/ADM/006/026" ||
    role === "school director" ||
    role === "director" ||
    name.includes("moses terer") ||
    name.includes("terer") ||
    email === "mosestere@gmail.com" ||
    (phone.length >= 8 && "0728242208".includes(phone.slice(-8)))
  );
}

/**
 * Determines whether a user can access (view/read) the Finance module.
 * 
 * Rules:
 * - Top 3 System Admins (Kevin Obiye, Kevin Nyabuto, Purity): YES
 * - Bursar (Sharon Bowen): YES
 * - School Director (Moses Terer): YES
 * - Principal, Deputy Principal, Dean, Registrar, System Auditor: YES
 * - Teachers / Instructors: NO ACCESS by default (unless explicitly granted)
 * - Explicit override: financeAccess = "full" | "read_only" -> YES, "none" -> NO
 */
export function canAccessFinance(user?: UserIdentity | null, roleString?: string): boolean {
  // Explicit grant/revocation override takes highest priority
  if (user?.financeAccess === "full" || user?.financeAccess === "read_only") return true;
  if (user?.financeAccess === "none") return false;

  if (isTopSystemAdmin(user)) return true;
  if (isBursar(user)) return true;
  if (isSchoolDirector(user)) return true;

  const r = (roleString || user?.role || "").toLowerCase().trim();

  // Teachers / Instructors have NO access to finance module
  if (
    r === "teacher" ||
    r === "class teacher" ||
    r.includes("lecturer") ||
    r.includes("trainer") ||
    (user?.isTeachingFaculty && !r.includes("principal") && !r.includes("deputy") && !r.includes("admin") && !r.includes("dean"))
  ) {
    return false;
  }

  // Executive administration & operations who retain read-only finance audit
  if (
    r.includes("principal") ||
    r.includes("deputy") ||
    r.includes("dean") ||
    r.includes("director") ||
    r.includes("developer") ||
    r.includes("registrar") ||
    r.includes("admin") ||
    r.includes("auditor") ||
    r.includes("accountant") ||
    r.includes("bursar") ||
    r.includes("parent") ||
    r.includes("student")
  ) {
    return true;
  }

  return false;
}

/**
 * Determines whether a user can EDIT, post transactions, bill fees, record expenses,
 * reverse receipts, or modify fee structures in the Finance module.
 * 
 * Rules:
 * - Top 3 System Admins (Kevin Obiye, Kevin Nyabuto, Purity Wanjiru): YES (Full sovereign access across entire system)
 * - Finance Department Staff (Bursar Sharon Bowen, accountants, cashiers, accounts clerks, and anyone added to Finance): YES (Full Editing)
 * - Principal (Mr. Mutai), Deputy Principal, Registrar, Director (Moses Terer), etc.: NO (Cannot edit finance - Read-Only Audit Mode)
 */
export function canEditFinance(user?: UserIdentity | null, roleString?: string): boolean {
  // 1. Sovereign authority: Top 3 System Admins ALWAYS have full access to entire system
  if (isTopSystemAdmin(user)) return true;

  // 2. Explicit revocation override
  if (user?.financeAccess === "read_only" || user?.financeAccess === "none") return false;

  // 3. Finance department staff retains full operational editing rights
  if (isFinanceStaff(user, roleString)) return true;

  // All other roles (Principal Mutai, Deputy Kibet, Registrar Kiprono, Director Terer) cannot edit finance!
  return false;
}

/**
 * Determines if the user is in global view-only / read-only mode across the entire system.
 * 
 * Rules:
 * - Top 3 system administrators are NEVER read-only.
 * - Moses Terer (Director) has executive governance and is NOT forced into read-only.
 * - Other users evaluate based on isReadOnly flag.
 */
export function isUserSystemReadOnly(user?: UserIdentity | null): boolean {
  if (!user) return false;
  if (isTopSystemAdmin(user)) return false;

  // Director Moses Terer should not have global read-only forced on him
  if (isSchoolDirector(user)) {
    return user.isReadOnly === true;
  }

  return Boolean(user.isReadOnly);
}

/**
 * Checks if the user is the Principal (Kipkoech Mutai) or Deputy Principal (Dr. Emmanuel Kibet)
 */
export function isPrincipalOrDeputy(user?: UserIdentity | null, roleString?: string): boolean {
  if (!user && !roleString) return false;
  const role = (roleString || user?.role || "").toLowerCase().trim();
  const name = (user?.fullName || "").toLowerCase().trim();
  const email = (user?.email || "").toLowerCase().trim();
  const id = (user?.id || "").toUpperCase().trim();
  const empNo = (user?.employeeNo || "").toUpperCase().trim();

  // Deny students, parents, and support staff immediately
  if (
    role.includes("student") ||
    role.includes("parent") ||
    role.includes("receptionist") ||
    role.includes("marketer") ||
    role.includes("guard") ||
    role.includes("nurse") ||
    role.includes("driver") ||
    role.includes("store") ||
    role.includes("librarian") ||
    role.includes("warden")
  ) {
    return false;
  }

  return (
    id === "USR-ADMIN-MUTAI" ||
    id === "ST-PRIN" ||
    id === "USR-DEP-PRIN" ||
    empNo === "EITC/STF/ADM/001/026" ||
    empNo === "EITC/STF/PRIN/001/026" ||
    empNo === "EITC/STF/DEP/001/026" ||
    role === "principal" ||
    role === "deputy principal" ||
    role === "principal / director" ||
    role === UserRole.PRINCIPAL.toLowerCase() ||
    role === UserRole.DEPUTY_PRINCIPAL.toLowerCase() ||
    name.includes("kipkoech mutai") ||
    name === "mutai" ||
    name.includes("mutai") ||
    email.includes("mutai@") ||
    email.includes("kipkoech@eastportcollege") ||
    (role.includes("deputy") && email.includes("eastportcollege"))
  );
}

/**
 * Checks if the user is the Academic Dean (Jackline Cherotich)
 */
export function isAcademicDean(user?: UserIdentity | null, roleString?: string): boolean {
  if (!user && !roleString) return false;
  const role = (roleString || user?.role || "").toLowerCase().trim();
  const name = (user?.fullName || "").toLowerCase().trim();
  const email = (user?.email || "").toLowerCase().trim();
  const id = (user?.id || "").toUpperCase().trim();
  const empNo = (user?.employeeNo || "").toUpperCase().trim();

  // Deny students, parents, and support staff immediately
  if (
    role.includes("student") ||
    role.includes("parent") ||
    role.includes("receptionist") ||
    role.includes("marketer") ||
    role.includes("guard") ||
    role.includes("nurse") ||
    role.includes("driver") ||
    role.includes("store") ||
    role.includes("librarian") ||
    role.includes("warden") ||
    role === "teacher" ||
    role === "class teacher"
  ) {
    return false;
  }

  return (
    id === "USR-DEAN-CHEROTICH" ||
    empNo === "EITC/STF/ADM/002/026" ||
    role === "academic dean" ||
    role === UserRole.ACADEMIC_DEAN.toLowerCase() ||
    (role.includes("dean") && email.includes("eastportcollege"))
  );
}

/**
 * Determines whether a user can EDIT fee structures, vote-heads, line items, and termly tariffs.
 * 
 * Strict Governance Enforced:
 * Authorized to Edit:
 * 1. Top 3 System Administrators (Kevin Nyabuto, Kevin Obiye, Purity Wanjiru)
 * 2. Finance Department Staff (Bursar Sharon Bowen, accountants, finance clerks)
 * 
 * Strictly Restricted:
 * - Principal (Mr. Mutai), Deputy Principal, Academic Dean, Registrar have Read-Only audit access
 * - Director Moses Terer
 * - General Support Staff, Students, Parents, Teachers
 */
export function canEditFeeVoteheads(user?: UserIdentity | null, roleString?: string): boolean {
  const r = (roleString || user?.role || "").toLowerCase().trim();

  // EXPLICIT HARD DENIAL: Any Student, Parent, Support Staff, or Regular Teacher is NEVER allowed to edit fee voteheads
  if (
    r.includes("student") ||
    r.includes("parent") ||
    r.includes("receptionist") ||
    r.includes("marketer") ||
    r.includes("guard") ||
    r.includes("security") ||
    r.includes("driver") ||
    r.includes("nurse") ||
    r.includes("store") ||
    r.includes("inventory") ||
    r.includes("librarian") ||
    r.includes("warden") ||
    r === "teacher" ||
    r === "class teacher"
  ) {
    return false;
  }

  // If user is system-wide read-only (e.g. Director Moses Terer), deny editing privileges
  if (isUserSystemReadOnly(user)) {
    return false;
  }

  // 1. Top 3 System Administrators always have sovereign operational authority
  if (isTopSystemAdmin(user)) return true;

  // 2. Finance Department staff (Bursar Sharon Bowen & accountants) have authority over fees & vote-heads
  if (isFinanceStaff(user, roleString)) return true;

  // 3. Explicit full finance access grant
  if (user?.financeAccess === "full") return true;

  return false;
}

