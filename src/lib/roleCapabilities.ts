/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserRole, Staff, UserAccount, StaffType } from "../types";

/**
 * Checks if a given role is an Administrative / Leadership role
 */
export function isAdminRole(role: UserRole | string): boolean {
  const r = String(role).trim().toLowerCase();
  return (
    r.includes("admin") ||
    r.includes("principal") ||
    r.includes("director") ||
    r.includes("dean") ||
    r.includes("auditor") ||
    r.includes("exam officer") ||
    r.includes("examination master")
  );
}

/**
 * Checks if a given role or staff record is a Teaching / Faculty role
 */
export function isTeachingRole(
  role: UserRole | string,
  staffMember?: Staff | null,
  userAccount?: UserAccount | null
): boolean {
  const r = String(role).trim().toLowerCase();
  
  if (r.includes("teacher") || r.includes("lecturer") || r.includes("tutor") || r.includes("instructor") || r.includes("faculty")) {
    return true;
  }

  if (staffMember) {
    if (staffMember.type === StaffType.TEACHING || staffMember.isTeachingStaff) {
      return true;
    }
    const staffRole = (staffMember.role || "").toLowerCase();
    if (staffRole.includes("lecturer") || staffRole.includes("tutor") || staffRole.includes("teacher") || staffRole.includes("hod") || staffRole.includes("dean")) {
      return true;
    }
  }

  if (userAccount) {
    if (userAccount.isTeachingFaculty) return true;
    if (userAccount.secondaryRoles && userAccount.secondaryRoles.some(sr => String(sr).toLowerCase().includes("teacher") || String(sr).toLowerCase().includes("lecturer"))) {
      return true;
    }
  }

  return false;
}

/**
 * Checks if a staff member or user holds dual roles (Administrator + Tutor / Lecturer)
 */
export function hasDualRole(
  role: UserRole | string,
  staffMember?: Staff | null,
  userAccount?: UserAccount | null
): boolean {
  const admin = isAdminRole(role) || (userAccount && isAdminRole(userAccount.role));
  const teaching = isTeachingRole(role, staffMember, userAccount);
  return Boolean(admin && teaching);
}

/**
 * Resolves the matching Staff record for a given User Account or currentUser object
 */
export function resolveStaffProfile(
  staffList: Staff[],
  currentUser?: { id?: string; email?: string; employeeNo?: string; fullName?: string; tscNo?: string } | null,
  selectedStaffId?: string
): Staff | undefined {
  if (selectedStaffId) {
    const found = staffList.find(s => s.id === selectedStaffId || s.staffId === selectedStaffId);
    if (found) return found;
  }

  if (!currentUser) {
    return staffList.find(s => s.type === StaffType.TEACHING || s.isTeachingStaff) || staffList[0];
  }

  // 1. Match by employeeNo / tscNo
  if (currentUser.employeeNo) {
    const byEmp = staffList.find(s => s.employeeNo?.toLowerCase() === currentUser.employeeNo?.toLowerCase());
    if (byEmp) return byEmp;
  }
  if (currentUser.tscNo) {
    const byTsc = staffList.find(s => s.tscNo?.toLowerCase() === currentUser.tscNo?.toLowerCase());
    if (byTsc) return byTsc;
  }

  // 2. Match by email
  if (currentUser.email) {
    const byEmail = staffList.find(s => s.email?.toLowerCase() === currentUser.email?.toLowerCase());
    if (byEmail) return byEmail;
  }

  // 3. Match by fullName
  if (currentUser.fullName) {
    const byName = staffList.find(s => s.fullName?.toLowerCase() === currentUser.fullName?.toLowerCase());
    if (byName) return byName;
  }

  // 4. Fallback: match by ID
  if (currentUser.id) {
    const byId = staffList.find(s => s.id === currentUser.id || s.staffId === currentUser.id);
    if (byId) return byId;
  }

  // Fallback to first teaching staff
  return staffList.find(s => s.type === StaffType.TEACHING || s.isTeachingStaff) || staffList[0];
}

/**
 * Returns formatted dual role label (e.g. "Academic Dean • Health Sciences Lecturer")
 */
export function formatDualRoleTitle(staffMember?: Staff | null, primaryRole?: string): string {
  if (!staffMember) return primaryRole || "Staff Member";
  
  const roleText = staffMember.role || primaryRole || "Staff Member";
  if (roleText.includes("Dean") && !roleText.includes("Lecturer")) {
    return `${roleText} • Faculty Tutor`;
  }
  if (roleText.includes("Principal") && (staffMember.type === StaffType.TEACHING || staffMember.isTeachingStaff)) {
    return `${roleText} • Senior Lecturer`;
  }
  if (roleText.includes("Master") && !roleText.includes("Lecturer")) {
    return `${roleText} • Lecturer`;
  }
  return roleText;
}
