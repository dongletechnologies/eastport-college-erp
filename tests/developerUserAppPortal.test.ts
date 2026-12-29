import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { UserRole, UserAccount, Student, Staff, StudentStatus, StaffType, Gender } from "../src/types";
import { isSystemDeveloperOnly, isTopSystemAdmin } from "../src/lib/accessControl";
import {
  buildPortalDirectoryAccounts,
  filterPortalDirectoryAccounts,
  getVisibleModulesForUser,
} from "../src/utils/userPortalDirectory";
import { INITIAL_ROLE_PERMISSIONS } from "../src/db";

test("Top 3 Admins User App Portal — Exclusive access, live account state, and navigation guides", async (t) => {
  await t.test("1. Grants User App Portal exclusively to Top 3 System Admins and keeps Developer Controls System Developer ONLY", () => {
    const kevinNyabuto: UserAccount = {
      id: "USR-SUPERADMIN",
      schoolId: "SCH-001",
      schoolName: "Eastport International Training College",
      fullName: "Kevin Nyabuto",
      employeeNo: "DEV-001",
      email: "nyabuto@eastportcollege.ac.ke",
      role: UserRole.SYSTEM_DEVELOPER,
      status: "Active",
    };
    const kevinObiye: UserAccount = {
      id: "USR-ADMIN-OBIYE",
      schoolId: "SCH-001",
      schoolName: "Eastport International Training College",
      fullName: "Kevin Obiye",
      email: "kevin.obiye@eastportcollege.ac.ke",
      employeeNo: "ADM-OBIYE-001",
      role: UserRole.SUPER_ADMIN,
      status: "Active",
    };
    const purity: UserAccount = {
      id: "USR-ADMIN-PURITY",
      schoolId: "SCH-001",
      schoolName: "Eastport International Training College",
      fullName: "Purity Wanjiru",
      email: "purity@eastportcollege.ac.ke",
      employeeNo: "DNG-ADM-002",
      role: UserRole.ADMIN,
      status: "Active",
    };
    const principalMutai: UserAccount = {
      id: "USR-ADMIN-MUTAI",
      schoolId: "SCH-001",
      schoolName: "Eastport International Training College",
      fullName: "Kipkoech Mutai",
      email: "mutai@eastportcollege.ac.ke",
      employeeNo: "ST-PRIN",
      role: UserRole.PRINCIPAL,
      status: "Active",
    };
    const randomStudentPurity: UserAccount = {
      id: "STU-PURITY-99",
      schoolId: "SCH-001",
      schoolName: "Eastport International Training College",
      fullName: "Purity Chebet",
      email: "puritychebet@eastportcollege.ac.ke",
      role: UserRole.STUDENT,
      status: "Active",
    };

    // Top 3 have User App Portal authority
    assert.equal(isTopSystemAdmin(kevinNyabuto), true);
    assert.equal(isTopSystemAdmin(kevinObiye), true);
    assert.equal(isTopSystemAdmin(purity), true);

    // Principal, standard staff, and students named Purity are DENIED
    assert.equal(isTopSystemAdmin(principalMutai), false);
    assert.equal(isTopSystemAdmin(randomStudentPurity), false);

    // Developer Controls remain strictly System Developer ONLY
    assert.equal(isSystemDeveloperOnly(kevinNyabuto, kevinNyabuto.role), true);
    assert.equal(isSystemDeveloperOnly(kevinObiye, kevinObiye.role), false);
    assert.equal(isSystemDeveloperOnly(purity, purity.role), false);
    assert.equal(isSystemDeveloperOnly({ fullName: "Kevin Nyabuto", role: UserRole.STUDENT }), false);
  });

  await t.test("2. Role permission defaults restrict user_portal_gateway to Top 3 roles and developer_controls to System Developer", () => {
    assert.deepEqual(INITIAL_ROLE_PERMISSIONS.user_portal_gateway, ["System Developer", "Super Admin"]);
    assert.deepEqual(INITIAL_ROLE_PERMISSIONS.developer_controls, ["System Developer"]);
  });

  await t.test("3. Preserves exact live user_accounts state and flags unprovisioned gaps", () => {
    const devAccount: UserAccount = {
      id: "USR-SUPERADMIN",
      schoolId: "SCH-001",
      schoolName: "Eastport International Training College",
      fullName: "Kevin Nyabuto",
      email: "nyabuto@eastportcollege.ac.ke",
      employeeNo: "DEV-001",
      role: UserRole.SYSTEM_DEVELOPER,
      status: "Active",
      isFirstLogin: false,
    };
    const superAdminAccount: UserAccount = {
      id: "USR-ADMIN-OBIYE",
      schoolId: "SCH-001",
      schoolName: "Eastport International Training College",
      fullName: "Kevin Obiye",
      email: "kevin.obiye@eastportcollege.ac.ke",
      employeeNo: "ADM-OBIYE-001",
      role: UserRole.SUPER_ADMIN,
      status: "Active",
      isFirstLogin: false,
      isPhoneVerified: true,
      financeAccess: "full",
    };
    const suspendedBursar: UserAccount = {
      id: "USR-BUR-BOWEN",
      schoolId: "SCH-001",
      schoolName: "Eastport International Training College",
      fullName: "Sharon Bowen",
      email: "sharon@eastportcollege.ac.ke",
      employeeNo: "ST-FIN",
      staffId: "ST-FIN",
      role: UserRole.ACCOUNTANT,
      status: "Suspended",
      isFirstLogin: true,
      isReadOnly: true,
      financeAccess: "full",
    };
    const studentAccount: UserAccount = {
      id: "USR-STU-101",
      studentId: "STU-101",
      schoolId: "SCH-001",
      schoolName: "Eastport International Training College",
      fullName: "Beatrice Chelangat",
      email: "eitccg001026@eastportcollege.ac.ke",
      admissionNo: "EITC/CG/001/026",
      phone: "0712345678",
      role: UserRole.STUDENT,
      status: "Active",
      isFirstLogin: true,
      isPhoneVerified: false,
    };

    const students: Student[] = [
      {
        id: "STU-101",
        admissionNo: "EITC/CG/001/026",
        fullName: "Beatrice Chelangat",
        gender: Gender.FEMALE,
        dateOfBirth: "2003-04-10",
        classId: "Caregiving 2026",
        streamId: "A",
        course: "Caregiving & Patient Care",
        guardianId: "",
        upi: "",
        knecNo: "",
        medicalInfo: { bloodGroup: "", allergies: [], chronicConditions: "", emergencyContactName: "", emergencyContactPhone: "" },
        admissionDate: "2026-01-12",
        status: StudentStatus.ACTIVE,
        phone: "0712345678",
      } as Student,
      {
        id: "STU-102",
        admissionNo: "EITC/CNA/002/026",
        fullName: "Mercy Ngeno",
        gender: Gender.FEMALE,
        dateOfBirth: "2002-07-02",
        classId: "CNA 2026",
        streamId: "A",
        course: "Certified Nurse Assistant",
        guardianId: "",
        upi: "",
        knecNo: "",
        medicalInfo: { bloodGroup: "", allergies: [], chronicConditions: "", emergencyContactName: "", emergencyContactPhone: "" },
        admissionDate: "2026-01-12",
        status: StudentStatus.ACTIVE,
      } as Student,
    ];

    const staff: Staff[] = [
      {
        id: "ST-FIN",
        staffId: "ST-FIN",
        employeeNo: "ST-FIN",
        fullName: "Sharon Bowen",
        email: "sharon@eastportcollege.ac.ke",
        phone: "0722000111",
        gender: Gender.FEMALE,
        type: StaffType.NON_TEACHING,
        role: UserRole.ACCOUNTANT,
        departmentId: "Finance & Accounts",
        subjects: [],
        joiningDate: "2025-01-01",
        status: "Active",
      } as Staff,
    ];

    const entries = buildPortalDirectoryAccounts({
      userAccounts: [devAccount, superAdminAccount, suspendedBursar, studentAccount],
      students,
      staff,
      rolePermissions: INITIAL_ROLE_PERMISSIONS,
    });

    // Root developer self-account is skipped, while Super Admin, Bursar, provisioned Student, and unprovisioned Student appear
    assert.equal(entries.some((e) => e.accountId === "USR-SUPERADMIN"), false);
    assert.equal(entries.length, 4);

    const obiyeEntry = entries.find((e) => e.accountId === "USR-ADMIN-OBIYE")!;
    assert.equal(obiyeEntry.category, "leadership");
    assert.equal(obiyeEntry.isFirstLogin, false);

    const bursarEntry = entries.find((e) => e.accountId === "USR-BUR-BOWEN")!;
    assert.equal(bursarEntry.category, "finance");
    assert.equal(bursarEntry.status, "Suspended");
    assert.equal(bursarEntry.isReadOnly, true);
    assert.equal(bursarEntry.accountProvisioned, true);

    const syncedStudent = entries.find((e) => e.admissionNo === "EITC/CG/001/026")!;
    assert.equal(syncedStudent.accountProvisioned, true);
    assert.equal(syncedStudent.department, "Caregiving & Patient Care");
    assert.ok(syncedStudent.accessibleModules.some((m) => m.id === "finance_ledger"));
    assert.ok(!syncedStudent.accessibleModules.some((m) => m.id === "user_accounts"));

    const missingStudent = entries.find((e) => e.admissionNo === "EITC/CNA/002/026")!;
    assert.equal(missingStudent.accountProvisioned, false);

    // Filter checks
    assert.equal(filterPortalDirectoryAccounts(entries, { statusFilter: "suspended" }).length, 1);
    assert.equal(filterPortalDirectoryAccounts(entries, { statusFilter: "unsynced" }).length, 1);
    assert.equal(filterPortalDirectoryAccounts(entries, { searchQuery: "EITC/CG/001/026" }).length, 1);

    // Visible module calculation never includes user_portal_gateway for non-dev roles
    const studentMenuIds = getVisibleModulesForUser(studentAccount, INITIAL_ROLE_PERMISSIONS).map((m) => m.id);
    assert.equal(studentMenuIds.includes("user_portal_gateway" as any), false);
    assert.equal(studentMenuIds.includes("developer_controls" as any), false);
  });

  await t.test("4. Locks App.tsx, Sidebar.tsx, and ModuleViewsController.tsx User App Portal routing to Top 3 System Admins", () => {
    const appSrc = fs.readFileSync(path.resolve("src/App.tsx"), "utf8");
    const sidebarSrc = fs.readFileSync(path.resolve("src/components/Sidebar.tsx"), "utf8");
    const ctrlSrc = fs.readFileSync(path.resolve("src/components/ModuleViewsController.tsx"), "utf8");
    const gatewaySrc = fs.readFileSync(path.resolve("src/components/UserPortalGatewayView.tsx"), "utf8");
    const modalSrc = fs.readFileSync(path.resolve("src/components/DirectUserPortalAccessModal.tsx"), "utf8");

    assert.match(appSrc, /isTopSystemAdmin\(rootIdentity\)/);
    assert.match(appSrc, /\(activeTab === "user_portal_gateway" \|\| activeTab === "website_cms"\) && !isTopAdminUser/);
    assert.match(sidebarSrc, /isTopAdminForProtected/);
    assert.match(ctrlSrc, /import \{[^}]*INITIAL_ROLE_PERMISSIONS[^}]*\} from "\.\.\/db"/);
    assert.match(ctrlSrc, /\(currentTab === "user_portal_gateway" \|\| currentTab === "website_cms"\) && !isTopAdminUser/);
    assert.match(gatewaySrc, /PaginationBar/);
    assert.match(modalSrc, /PaginationBar/);
  });
});
