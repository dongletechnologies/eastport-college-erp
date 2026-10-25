/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Unified User Profile & Account Synchronization Service for Eastport International College
 */

import { EastportCollegeDatabase } from "../db";
import { UserAccount, UserRole, Staff, Student, Parent, Gender, SystemDeveloperConfig, DEFAULT_DEVELOPER_CONFIG } from "../types";

export interface UserProfileData {
  id?: string;
  fullName: string;
  title: string;
  email: string;
  phone: string;
  idNumber: string;
  tscNo: string;
  department: string;
  joinDate: string;
  station: string;
  accessLevel: string;
  bio: string;
  photoUrl?: string;
  gender?: Gender | string;
  role: UserRole | string;
  nationalId?: string;
  upi?: string;
}

export interface UserProfileUpdateParams {
  role?: UserRole | string;
  userId?: string;
  staffId?: string;
  admissionNo?: string;
  employeeNo?: string;
  fullName?: string;
  phone?: string;
  email?: string;
  nationalId?: string;
  upi?: string;
  station?: string;
  bio?: string;
  photoUrl?: string;
  gender?: Gender | string;
  password?: string;
  mustChangePassword?: boolean;
}

/**
 * Loads the active persistent System Developer / Super Admin configuration
 */
export function getDeveloperConfig(): SystemDeveloperConfig {
  const custom = EastportCollegeDatabase.get<SystemDeveloperConfig>("system_developer_config");
  if (custom && (custom.phone || custom.email || custom.fullName)) {
    return { ...DEFAULT_DEVELOPER_CONFIG, ...custom };
  }
  return { ...DEFAULT_DEVELOPER_CONFIG };
}

/**
 * Persists updated System Developer / Super Admin contact, credentials and phone number
 */
export function saveDeveloperConfig(config: Partial<SystemDeveloperConfig>): SystemDeveloperConfig {
  const current = getDeveloperConfig();
  const updated: SystemDeveloperConfig = {
    ...current,
    ...config,
    lastUpdated: new Date().toISOString()
  };
  EastportCollegeDatabase.save("system_developer_config", updated);
  EastportCollegeDatabase.save("developer_profile", updated);

  // Synchronize Super Admin entries in user_accounts to ensure 100% login compatibility
  const userAccounts = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
  let userAccountModified = false;
  const updatedAccs = userAccounts.map(u => {
    const isDeveloperAccount =
      u.id === "USR-SUPERADMIN" ||
      u.id === "usr-superadmin" ||
      u.id === "usr-superadmin-nyabuto" ||
      (u.employeeNo && u.employeeNo.toLowerCase() === "dev-001") ||
      (u.fullName && u.fullName.toLowerCase().includes("nyabuto")) ||
      u.email.toLowerCase() === "dongletechnologies@gmail.com" ||
      u.email.toLowerCase() === "nyabuto@eastportcollege.ac.ke";

    if (isDeveloperAccount) {
      userAccountModified = true;
      return {
        ...u,
        fullName: updated.fullName || u.fullName,
        phone: updated.phone || u.phone,
        email: updated.email || u.email,
        employeeNo: updated.employeeNo || u.employeeNo,
        password: updated.passwordHash || u.password,
        passwordHash: updated.passwordHash || u.passwordHash,
        photoUrl: updated.photoUrl !== undefined ? updated.photoUrl : u.photoUrl,
        status: (updated.status as any) || u.status || "Active"
      };
    }
    return u;
  });

  if (userAccountModified) {
    EastportCollegeDatabase.save("user_accounts", updatedAccs);
  }

  // Update active localStorage session if logged in as super admin
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = localStorage.getItem("eastport_college_current_user");
      if (raw) {
        const session = JSON.parse(raw);
        if (session.role === UserRole.SUPER_ADMIN || session.id === "USR-SUPERADMIN" || session.id === "usr-superadmin") {
          const newSession = {
            ...session,
            fullName: updated.fullName || session.fullName,
            phone: updated.phone || session.phone,
            email: updated.email || session.email,
            photoUrl: updated.photoUrl !== undefined ? updated.photoUrl : session.photoUrl
          };
          localStorage.setItem("eastport_college_current_user", JSON.stringify(newSession));
          window.dispatchEvent(new CustomEvent("eastport_user_profile_updated", { detail: newSession }));
          window.dispatchEvent(new Event("storage"));
        }
      }
    } catch {}
  }

  return updated;
}

/**
 * Institutional baseline defaults for roles in Eastport International College
 */
function getInstitutionalRoleDefaults(role: UserRole | string): UserProfileData {
  switch (role) {
    case UserRole.SYSTEM_DEVELOPER: {
      const devConfig = getDeveloperConfig();
      return {
        fullName: devConfig.fullName || "Kevin Nyabuto",
        title: "Lead System Administrator",
        email: devConfig.email || "dongletechnologies@gmail.com",
        phone: devConfig.phone || "0704247729",
        idNumber: devConfig.employeeNo || "DEV-001",
        tscNo: "DEV-ROOT-001",
        department: devConfig.organization || "Dongle Technologies Limited",
        joinDate: "Jan 12, 2021",
        station: "Development & Systems Terminal",
        accessLevel: "Level 5 - System Developer Governance",
        bio: devConfig.notes || "Lead System Administrator from Dongle Technologies Limited for Eastport International Training College Management Platform.",
        role: UserRole.SYSTEM_DEVELOPER,
        photoUrl: devConfig.photoUrl
      };
    }
    case UserRole.SUPER_ADMIN: {
      const userAccounts = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
      const obiyeAccount = userAccounts.find(u => u.id === "USR-ADMIN-OBIYE" || u.employeeNo === "ADM-OBIYE-001" || (u.email && u.email.toLowerCase().includes("kevin.obiye")));

      return {
        fullName: obiyeAccount?.fullName || "Kevin Obiye",
        title: "Director / Super Admin",
        email: obiyeAccount?.email || "kevin.obiye@dongletechnologies.co.ke",
        phone: obiyeAccount?.phone || "0701863116",
        idNumber: obiyeAccount?.employeeNo || "ADM-OBIYE-001",
        tscNo: "DIR-OBIYE-001",
        department: "Dongle Technologies Limited",
        joinDate: "Jan 12, 2021",
        station: "Executive Administration Complex",
        accessLevel: "Level 5 - Supreme Institutional Governance",
        bio: "Super Admin from Dongle Technologies Limited for Eastport International Training College.",
        role: UserRole.SUPER_ADMIN,
        photoUrl: obiyeAccount?.photoUrl
      };
    }
    case UserRole.ADMIN: {
      const userAccounts = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
      const purityAccount = userAccounts.find(u => u.id === "USR-ADMIN-PURITY" || (u.fullName && u.fullName.toLowerCase().includes("purity")) || u.phone === "0795227216");
      return {
        fullName: purityAccount?.fullName || "Purity Wanjiru",
        title: "School Administrator",
        email: purityAccount?.email || "purity.wanjiru@dongletechnologies.co.ke",
        phone: purityAccount?.phone || "0795227216",
        idNumber: purityAccount?.employeeNo || "DNG-ADM-002",
        tscNo: "ADM-PURITY-002",
        department: "Dongle Technologies Limited / School Administration",
        joinDate: "Jan 10, 2022",
        station: "School Administration Desk",
        accessLevel: "Level 4 - School Administration Governance",
        bio: "School Administrator from Dongle Technologies Limited overseeing college operations, student registry, and administration.",
        role: UserRole.ADMIN,
        photoUrl: purityAccount?.photoUrl
      };
    }
    case UserRole.DIRECTOR:
      return {
        fullName: "Moses Terer",
        title: "School Director & Founder",
        email: "mosestere@gmail.com",
        phone: "0728242208",
        idNumber: "EITC/STF/ADM/006/026",
        tscNo: "DIR-TERER-001",
        department: "Office of the Director / College Governance",
        joinDate: "Jan 01, 2019",
        station: "Board of Directors Suite - Executive Wing",
        accessLevel: "Executive Oversight & Comprehensive Institutional Audit",
        bio: "School Director, Institutional Sponsor & Founder. Exercising comprehensive oversight over all college operations, capital development, and institutional governance.",
        role: UserRole.DIRECTOR
      };
    case UserRole.PRINCIPAL:
      return {
        fullName: "KIPKOECH MUTAI",
        title: "College Principal • Senior Lecturer",
        email: "kipkoech@eastportcollege.ac.ke",
        phone: "0728723453",
        idNumber: "EITC/STF/ADM/001/026",
        tscNo: "TVET-PRIN-001",
        department: "Office of the Principal / Business Studies",
        joinDate: "Jan 10, 2020",
        station: "Principal's Office - Main Administration Block",
        accessLevel: "Level 4 - College Executive Governance & Academics",
        bio: "College Principal & Senior Lecturer responsible for institutional leadership, TVETA compliance, Business Management lecturing, and college academic oversight.",
        role: UserRole.PRINCIPAL
      };
    case UserRole.DEPUTY_PRINCIPAL:
      return {
        fullName: "[Vacant - Role Undefined]",
        title: "Deputy Principal (Academics & Administration)",
        email: "",
        phone: "",
        idNumber: "",
        tscNo: "",
        department: "Office of the Deputy Principal",
        joinDate: "",
        station: "Unassigned",
        accessLevel: "Level 4 - Operations & Academic Standards",
        bio: "This executive role is currently vacant and has not yet been appointed.",
        role: UserRole.DEPUTY_PRINCIPAL
      };
    case UserRole.ACADEMIC_DEAN:
      return {
        fullName: "[Vacant - Role Undefined]",
        title: "Academic Dean (Dean of Studies)",
        email: "",
        phone: "",
        idNumber: "",
        tscNo: "",
        department: "Academic & Curriculum Standards",
        joinDate: "",
        station: "Unassigned",
        accessLevel: "Level 3 - Academic & Modular Exam Governance",
        bio: "This academic leadership role is currently vacant and has not yet been appointed.",
        role: UserRole.ACADEMIC_DEAN
      };
    case UserRole.ACCOUNTANT:
      return {
        fullName: "SHARON BOWEN",
        title: "Accountant / Bursar",
        email: "sharon@eastportcollege.ac.ke",
        phone: "0722144252",
        idNumber: "EITC/STF/FIN/001/026",
        tscNo: "TVET-FIN-004",
        department: "Finance & Procurement",
        joinDate: "Feb 10, 2022",
        station: "Finance Office - Bursar Desk",
        accessLevel: "Level 3 - Financial Control & Procurement Ledger",
        bio: "Finance Officer managing fee collection, receipts, ledger reconciliations, supply chain logistics, and departmental budgets.",
        role: UserRole.ACCOUNTANT
      };
    case UserRole.TEACHER:
      return {
        fullName: "VINCENT KIPKOECH BETT",
        title: "Journalism Lecturer / Trainer",
        email: "vincent@eastportcollege.ac.ke",
        phone: "0712345602",
        idNumber: "EITC/STF/FAC/004/026",
        tscNo: "TVET-JRN-013",
        department: "Journalism & Mass Communication",
        joinDate: "Jan 08, 2023",
        station: "Faculty Room Desk B-12",
        accessLevel: "Level 2 - Module Marks & Assessment",
        bio: "Dedicated Journalism Lecturer teaching Mass Communication, Broadcast Journalism, and Media Law across Diploma and Certificate levels.",
        role: UserRole.TEACHER
      };
    case UserRole.CLASS_TEACHER:
      return {
        fullName: "WICKLIFF KIGEN",
        title: "Examination Master / Class Trainer",
        email: "wickliff@eastportcollege.ac.ke",
        phone: "0797202099",
        idNumber: "EITC/STF/FAC/001/026",
        tscNo: "TVET-912445",
        department: "Examinations & Assessment",
        joinDate: "May 02, 2022",
        station: "Examination Center Desk 1",
        accessLevel: "Level 3 - Exam Audits & Assessment Control",
        bio: "Examination Master coordinating semester mark entries, candidate registration, exam access card verification, and transcript audits.",
        role: UserRole.CLASS_TEACHER
      };
    case UserRole.PARENT:
      return {
        fullName: "John Kamau Kuria",
        title: "Parent / Guardian",
        email: "kamau.parent@gmail.com",
        phone: "+254 722 300 400",
        idNumber: "P-01",
        tscNo: "PAR-ID: P-9082",
        department: "Parent-Teacher Association (PTA)",
        joinDate: "Jan 05, 2023",
        station: "Family Account",
        accessLevel: "Level 1 - Guardian Portal & Fee Statements",
        bio: "Registered Sponsor / Guardian of Mercy Chebet Kiprop (NA: Certified Nurse Assistant Course / Caregivers (C12-CNA)). Active member of the College Advisory Board.",
        role: UserRole.PARENT
      };
    case UserRole.STUDENT:
      return {
        fullName: "Mercy Chebet Kiprop",
        title: "Student (Mwanafunzi)",
        email: "mercy.chebet@eastportcollege.ac.ke",
        phone: "+254 799 112 233",
        idNumber: "EITC/CG/001/025",
        tscNo: "KUCCPS / TVETA: K390218902",
        department: "NA: Certified Nurse Assistant Course / Caregivers (C12-CNA)",
        joinDate: "Jan 09, 2024",
        station: "Lecture Hall B",
        accessLevel: "Level 1 - Student Portal & E-Learning",
        bio: "Student in Certified Nurse Assistant & Caregivers Course dedicated to healthcare excellence, clinical attachment skills, and compassionate patient care.",
        role: UserRole.STUDENT
      };
    case UserRole.LIBRARIAN:
      return {
        fullName: "Ezekiel Kiprotich",
        title: "Head Librarian & Information Specialist",
        email: "ezekiel.kiprotich@eastportcollege.ac.ke",
        phone: "0721456789",
        idNumber: "EITC/STF/LIB/022/026",
        tscNo: "TVET-LIB-022",
        department: "Library & Information Resources",
        joinDate: "Feb 15, 2021",
        station: "Main Library Circulation Desk",
        accessLevel: "Level 2 - Library Catalog & Book Issues",
        bio: "Head Librarian managing digital cataloging, e-resources, student study hubs, and book loans.",
        role: UserRole.LIBRARIAN
      };
    case UserRole.INVENTORY_OFFICER:
    case UserRole.STORE_MANAGER:
      return {
        fullName: "Titus Kipruto",
        title: "Store & Procurement Manager",
        email: "titus.kipruto@eastportcollege.ac.ke",
        phone: "0723567890",
        idNumber: "EITC/STF/OPS/026/026",
        tscNo: "TVET-STR-026",
        department: "Procurement & Asset Inventory",
        joinDate: "Apr 10, 2021",
        station: "Central Stores Office",
        accessLevel: "Level 2 - Inventory & Asset Management",
        bio: "Store and Procurement Manager coordinating supply requisitions, vendor deliveries, and institutional asset records.",
        role: role
      };
    case UserRole.TRANSPORT_MANAGER:
      return {
        fullName: "Joseph Cheruiyot",
        title: "Fleet & Transport Logistics Manager",
        email: "joseph.cheruiyot@eastportcollege.ac.ke",
        phone: "0724678901",
        idNumber: "EITC/STF/TRN/027/026",
        tscNo: "TVET-TRN-027",
        department: "Logistics & Fleet Operations",
        joinDate: "Mar 01, 2021",
        station: "Transport Workshop",
        accessLevel: "Level 2 - Fleet Management & Bus Routes",
        bio: "Fleet Logistics Officer managing college transit vans, student excursion routes, and vehicle inspection maintenance.",
        role: UserRole.TRANSPORT_MANAGER
      };
    case UserRole.HOSTEL_WARDEN:
      return {
        fullName: "Beatrice Chebet",
        title: "Senior Hostel Warden",
        email: "beatrice.chebet@eastportcollege.ac.ke",
        phone: "0725789012",
        idNumber: "EITC/STF/HST/023/026",
        tscNo: "TVET-HOST-023",
        department: "Boarding & Student Welfare",
        joinDate: "Jun 01, 2021",
        station: "Hostel Block A",
        accessLevel: "Level 2 - Dorm Allocation & Boarding Roll Call",
        bio: "Senior Hostel Warden overseeing dorm sanitation, resident pastoral care, safety protocols, and student boarding welfare.",
        role: UserRole.HOSTEL_WARDEN
      };
    case UserRole.NURSE:
      return {
        fullName: "Sister Mercy Cherono",
        title: "Senior Clinic Officer / Nurse",
        email: "nurse.cherono@eastportcollege.ac.ke",
        phone: "0726890123",
        idNumber: "EITC/STF/MED/024/026",
        tscNo: "TVET-NUR-024",
        department: "School Health & Sanatorium",
        joinDate: "Jan 15, 2021",
        station: "School Sanatorium",
        accessLevel: "Level 2 - Health Records & Clinic Logs",
        bio: "Senior Clinical Nurse providing immediate medical triage, first aid, healthcare education, and pharmacy oversight.",
        role: UserRole.NURSE
      };
    case UserRole.RECEPTIONIST:
      return {
        fullName: "ABIGAEL CHERONO",
        title: "Front Desk & Customer Relations",
        email: "abigael@eastportcollege.ac.ke",
        phone: "0712345606",
        idNumber: "EITC/STF/REC/009/026",
        tscNo: "TVET-REC-009",
        department: "Customer Service & Visitor Registry",
        joinDate: "May 10, 2023",
        station: "Main Gate Reception",
        accessLevel: "Level 2 - Visitor Pass & Call Log",
        bio: "Front Desk Officer greeting school guests, managing phone inquiries, issuing visitor badges, and scheduling appointments.",
        role: UserRole.RECEPTIONIST
      };
    case UserRole.SECURITY_GUARD:
      return {
        fullName: "Gabriel Korir",
        title: "Head of Campus Security",
        email: "gabriel.korir@eastportcollege.ac.ke",
        phone: "0727901234",
        idNumber: "EITC/STF/SEC/025/026",
        tscNo: "TVET-SEC-025",
        department: "Campus Safety & Gate Control",
        joinDate: "May 01, 2020",
        station: "Main Gate Security Post",
        accessLevel: "Level 2 - Gatepass Verification & Gate Logs",
        bio: "Head of Security coordinating perimeter surveillance, campus safety drills, and biometric gate access controls.",
        role: UserRole.SECURITY_GUARD
      };
    case UserRole.SYSTEM_AUDITOR:
      return {
        fullName: "Auditor Smith",
        title: "Senior Systems Compliance Auditor",
        email: "auditor@eastportcollege.ac.ke",
        phone: "+254 722 888 777",
        idNumber: "22190283",
        tscNo: "ICPAK/AUD/880",
        department: "Internal Quality & Audit Governance",
        joinDate: "Oct 12, 2021",
        station: "Audit Office",
        accessLevel: "Level 4 - Read-Only Global Audit Ledger",
        bio: "Systems Compliance Auditor performing real-time verification of financial transactions, exam mark alterations, and access logs.",
        role: UserRole.SYSTEM_AUDITOR
      };
    default:
      return {
        fullName: "Authorized Staff User",
        title: String(role || "Staff"),
        email: `${String(role || "staff").toLowerCase().replace(/[^a-z0-9]/g, ".")}@eastportcollege.ac.ke`,
        phone: "+254 700 000 000",
        idNumber: "29871029",
        tscNo: "STAFF-REG/2023",
        department: "General Operations",
        joinDate: "Jan 10, 2023",
        station: "Main Campus Desk",
        accessLevel: "Level 2 - Authorized User Access",
        bio: "Registered staff member with role-based access permissions to school management modules.",
        role: role
      };
  }
}

/**
 * Dynamically resolves the full, live profile data for any role or active user.
 * Searches localStorage, user_accounts, staff, students, and parents to guarantee
 * that custom-updated phone numbers, photos, emails, bios, and stations always stick.
 */
/**
 * Dynamically resolves the full, live profile data for any role or active user.
 * Searches localStorage, user_accounts, staff, students, and parents to guarantee
 * that custom-updated phone numbers, photos, emails, bios, and stations always stick.
 */
export function getUserProfile(role: UserRole | string, currentUserParam?: UserAccount | null): UserProfileData {
  // 1. Check local session current user
  let activeSessionUser: any = currentUserParam || null;
  if (!activeSessionUser && typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = localStorage.getItem("eastport_college_current_user") || localStorage.getItem("dongle_scholar_current_user");
      if (raw) activeSessionUser = JSON.parse(raw);
    } catch {
      // ignore
    }
  }

  // 2. Fetch all registered user accounts from database
  const userAccounts = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
  
  // Find matching account in user_accounts
  let matchedUserAccount: UserAccount | undefined;
  if (activeSessionUser) {
    const actId = String(activeSessionUser.id || "").toLowerCase();
    const actAdm = String(activeSessionUser.admissionNo || "").toLowerCase();
    const actEmp = String(activeSessionUser.employeeNo || "").toLowerCase();
    const actEmail = String(activeSessionUser.email || "").toLowerCase();
    const actName = String(activeSessionUser.fullName || "").toLowerCase();

    matchedUserAccount = userAccounts.find(u => {
      const uId = String(u.id || "").toLowerCase();
      const uAdm = String(u.admissionNo || "").toLowerCase();
      const uEmp = String(u.employeeNo || "").toLowerCase();
      const uEmail = String(u.email || "").toLowerCase();
      const uName = String(u.fullName || "").toLowerCase();

      return (
        (actId && (uId === actId || uId === `usr-${actId}` || uId === `usr-stf-${actId}` || uId === `usr-std-${actId}` || actId === `usr-${uId}` || actId === `usr-stf-${uId}` || actId.endsWith(uId) || uId.endsWith(actId))) ||
        (actAdm && uAdm && uAdm === actAdm) ||
        (actEmp && uEmp && uEmp === actEmp) ||
        (actEmail && uEmail && uEmail === actEmail) ||
        (actName && uName && uName === actName) ||
        (activeSessionUser.role === role && u.role === role)
      );
    });
  }
  if (!matchedUserAccount) {
    matchedUserAccount = userAccounts.find(u => u.role === role);
  }

  // 3. Fallback baseline for role
  const baseline = getInstitutionalRoleDefaults(role);

  // If System Developer, overlay persistent developer config
  if (role === UserRole.SYSTEM_DEVELOPER) {
    const devCfg = getDeveloperConfig();
    if (devCfg.phone) baseline.phone = devCfg.phone;
    if (devCfg.email) baseline.email = devCfg.email;
    if (devCfg.fullName) baseline.fullName = devCfg.fullName;
    if (devCfg.photoUrl) baseline.photoUrl = devCfg.photoUrl;
    if (devCfg.employeeNo) baseline.idNumber = devCfg.employeeNo;
  } else if (role === UserRole.SUPER_ADMIN) {
    const obiyeAcc = userAccounts.find(u => u.id === "USR-ADMIN-OBIYE" || u.employeeNo === "ADM-OBIYE-001" || (u.email && u.email.toLowerCase().includes("kevin.obiye")));
    if (obiyeAcc) {
      if (obiyeAcc.phone) baseline.phone = obiyeAcc.phone;
      if (obiyeAcc.email) baseline.email = obiyeAcc.email;
      if (obiyeAcc.fullName) baseline.fullName = obiyeAcc.fullName;
      if (obiyeAcc.photoUrl) baseline.photoUrl = obiyeAcc.photoUrl;
      if (obiyeAcc.employeeNo) baseline.idNumber = obiyeAcc.employeeNo;
    }
  }

  // 4. Check domain-specific tables (staff, students, parents)
  let domainStaff: Staff | undefined;
  let domainStudent: Student | undefined;
  let domainParent: Parent | undefined;

  const targetAdm = (activeSessionUser?.admissionNo || matchedUserAccount?.admissionNo || (role === UserRole.STUDENT ? baseline.idNumber : "") || "").trim().toLowerCase();
  const targetEmp = (activeSessionUser?.employeeNo || matchedUserAccount?.employeeNo || (role !== UserRole.STUDENT && role !== UserRole.PARENT ? baseline.idNumber : "") || "").trim().toLowerCase();
  const targetEmail = (activeSessionUser?.email || matchedUserAccount?.email || baseline.email || "").trim().toLowerCase();
  const targetName = (activeSessionUser?.fullName || matchedUserAccount?.fullName || baseline.fullName || "").trim().toLowerCase();
  const targetId = String(activeSessionUser?.id || matchedUserAccount?.id || "").trim().toLowerCase();

  if (role === UserRole.STUDENT) {
    const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
    domainStudent = allStudents.find(s => {
      const sId = String(s.id || "").toLowerCase();
      const sAdm = String(s.admissionNo || "").toLowerCase();
      const sEmail = String(s.email || "").toLowerCase();
      const sName = String(s.fullName || "").toLowerCase();
      return (
        (targetAdm && sAdm && sAdm === targetAdm) ||
        (targetId && (sId === targetId || targetId === `usr-${sId}` || targetId === `usr-std-${sId}` || targetId.endsWith(sId) || sId.endsWith(targetId))) ||
        (targetEmail && sEmail && sEmail === targetEmail) ||
        (targetName && sName && sName === targetName)
      );
    });
  } else if (role === UserRole.PARENT) {
    const allParents = EastportCollegeDatabase.get<Parent[]>("parents") || [];
    domainParent = allParents.find(p => {
      const pId = String(p.id || "").toLowerCase();
      const pEmail = String(p.email || "").toLowerCase();
      const pName = String(p.fullName || "").toLowerCase();
      return (
        (targetId && (pId === targetId || targetId === `usr-${pId}` || targetId === `usr-prt-${pId}` || targetId.endsWith(pId) || pId.endsWith(targetId))) ||
        (targetEmail && pEmail && pEmail === targetEmail) ||
        (targetName && pName && pName === targetName)
      );
    });
  } else {
    // Staff & Admin roles
    const allStaff = EastportCollegeDatabase.get<Staff[]>("staff") || [];
    domainStaff = allStaff.find(s => {
      const sId = String(s.id || "").toLowerCase();
      const sEmp = String(s.employeeNo || "").toLowerCase();
      const sEmail = String(s.email || "").toLowerCase();
      const sName = String(s.fullName || "").toLowerCase();
      return (
        (targetEmp && sEmp && sEmp === targetEmp) ||
        (targetId && (sId === targetId || targetId === `usr-${sId}` || targetId === `usr-stf-${sId}` || targetId.endsWith(sId) || sId.endsWith(targetId))) ||
        (targetEmail && sEmail && sEmail === targetEmail) ||
        (targetName && sName && sName === targetName) ||
        (s.role && s.role.toLowerCase() === String(role).toLowerCase())
      );
    });
  }

  // 5. Merge in order of priority:
  // Session User > Database UserAccount > Domain Table Record > Institutional Baseline
  const resolvedFullName = activeSessionUser?.fullName || matchedUserAccount?.fullName || domainStaff?.fullName || domainStudent?.fullName || domainParent?.fullName || baseline.fullName;
  const resolvedPhone = activeSessionUser?.phone || matchedUserAccount?.phone || domainStaff?.phone || domainStudent?.phone || domainParent?.phone || baseline.phone;
  const resolvedEmail = activeSessionUser?.email || matchedUserAccount?.email || domainStaff?.email || domainStudent?.email || domainParent?.email || baseline.email;
  const resolvedPhotoUrl = activeSessionUser?.photoUrl !== undefined ? (activeSessionUser.photoUrl || undefined) :
    matchedUserAccount?.photoUrl !== undefined ? (matchedUserAccount.photoUrl || undefined) :
    domainStaff?.photoUrl !== undefined ? (domainStaff.photoUrl || undefined) :
    domainStudent?.photoUrl !== undefined ? (domainStudent.photoUrl || undefined) :
    domainParent?.photoUrl !== undefined ? (domainParent.photoUrl || undefined) :
    (baseline.photoUrl || undefined);

  const resolvedIdNumber = activeSessionUser?.admissionNo || activeSessionUser?.employeeNo || matchedUserAccount?.admissionNo || matchedUserAccount?.employeeNo || domainStudent?.admissionNo || domainStaff?.employeeNo || baseline.idNumber;
  const resolvedNationalId = activeSessionUser?.nationalId || matchedUserAccount?.nationalId || domainStudent?.nationalId || domainStudent?.upi || domainStaff?.nationalId || undefined;
  const resolvedUpi = activeSessionUser?.upi || domainStudent?.upi || undefined;
  const resolvedTscNo = domainStaff?.tscNo || baseline.tscNo;
  const resolvedDepartment = (domainStudent ? domainStudent.classId : domainStaff?.departmentId) || baseline.department;
  const resolvedStation = activeSessionUser?.station || baseline.station;
  const resolvedBio = activeSessionUser?.bio || baseline.bio;
  const resolvedGender = activeSessionUser?.gender || domainStaff?.gender || domainStudent?.gender || domainParent?.gender || undefined;

  return {
    id: activeSessionUser?.id || matchedUserAccount?.id || domainStaff?.id || domainStudent?.id || domainParent?.id,
    fullName: resolvedFullName,
    title: baseline.title,
    email: resolvedEmail,
    phone: resolvedPhone,
    idNumber: resolvedIdNumber,
    tscNo: resolvedTscNo,
    department: resolvedDepartment,
    joinDate: domainStaff?.dateOfJoining || domainStudent?.admissionDate || baseline.joinDate,
    station: resolvedStation,
    accessLevel: baseline.accessLevel,
    bio: resolvedBio,
    photoUrl: resolvedPhotoUrl,
    gender: resolvedGender,
    role: role,
    nationalId: resolvedNationalId,
    upi: resolvedUpi
  };
}

/**
 * Atomically updates and persists user profile modifications across ALL database tables and active sessions.
 * Guarantees that photos, phone numbers, and attributes STICK permanently.
 */
export function persistUserProfileUpdate(params: UserProfileUpdateParams): UserAccount {
  const role = params.role || UserRole.SUPER_ADMIN;

  // 1. Load active current user from session
  let currentUser: any = null;
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = localStorage.getItem("eastport_college_current_user") || localStorage.getItem("dongle_scholar_current_user");
      if (raw) currentUser = JSON.parse(raw);
    } catch {}
  }

  // 2. Resolve identifiers
  const targetId = params.userId || params.staffId || currentUser?.id || "";
  const targetAdm = (params.admissionNo || currentUser?.admissionNo || "").trim();
  const targetEmp = (params.employeeNo || currentUser?.employeeNo || "").trim();
  const targetName = (params.fullName || currentUser?.fullName || "").trim();
  const targetEmail = (params.email || currentUser?.email || "").trim();
  const targetPhone = (params.phone !== undefined ? params.phone : (currentUser?.phone || "")).trim();
  const targetNationalId = (params.nationalId !== undefined ? params.nationalId : (currentUser?.nationalId || "")).trim();
  const targetPhoto = params.photoUrl !== undefined ? (params.photoUrl || undefined) : (currentUser?.photoUrl || undefined);

  // If updating System Developer profile, persist into system_developer_config
  if (
    role === UserRole.SYSTEM_DEVELOPER ||
    targetId === "USR-SUPERADMIN" ||
    targetId === "usr-superadmin" ||
    targetId === "usr-superadmin-nyabuto" ||
    targetEmp.toLowerCase() === "dev-001" ||
    targetName.toLowerCase().includes("nyabuto") ||
    targetEmail.toLowerCase() === "dongletechnologies@gmail.com"
  ) {
    saveDeveloperConfig({
      fullName: targetName || undefined,
      phone: targetPhone !== "" ? targetPhone : undefined,
      email: targetEmail || undefined,
      employeeNo: targetEmp || undefined,
      photoUrl: targetPhoto,
      passwordHash: params.password ? params.password.trim() : undefined
    });
  }

  // 3. Update / Upsert into `user_accounts`
  const userAccounts = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
  let userAccountUpdated = false;

  const updatedUserAccounts = userAccounts.map(u => {
    const uId = String(u.id || "").toLowerCase();
    const tId = String(targetId || "").toLowerCase();
    const uAdm = String(u.admissionNo || "").toLowerCase();
    const tAdm = targetAdm.toLowerCase();
    const uEmp = String(u.employeeNo || "").toLowerCase();
    const tEmp = targetEmp.toLowerCase();
    const uEmail = String(u.email || "").toLowerCase();
    const tEmail = targetEmail.toLowerCase();
    const uName = String(u.fullName || "").toLowerCase();
    const tName = targetName.toLowerCase();

    const isMatch =
      (tId && (uId === tId || uId === `usr-${tId}` || uId === `usr-stf-${tId}` || uId === `usr-std-${tId}` || tId === `usr-${uId}` || tId === `usr-stf-${uId}` || tId.endsWith(uId) || uId.endsWith(tId))) ||
      (tAdm && uAdm && uAdm === tAdm) ||
      (tEmp && uEmp && uEmp === tEmp) ||
      (tEmail && uEmail && uEmail === tEmail) ||
      (tName && uName && uName === tName) ||
      (role === UserRole.SUPER_ADMIN && (u.role === UserRole.SUPER_ADMIN || uId.includes("superadmin")));

    if (isMatch) {
      userAccountUpdated = true;
      return {
        ...u,
        fullName: targetName || u.fullName,
        phone: targetPhone !== "" ? targetPhone : u.phone,
        email: targetEmail || u.email,
        nationalId: targetNationalId || u.nationalId,
        photoUrl: targetPhoto,
        admissionNo: targetAdm || u.admissionNo,
        employeeNo: targetEmp || u.employeeNo,
        role: (params.role as UserRole) || u.role,
        password: params.password ? params.password.trim() : u.password,
        passwordHash: params.password ? params.password.trim() : u.passwordHash,
        mustChangePassword: params.mustChangePassword !== undefined ? params.mustChangePassword : u.mustChangePassword,
        status: "Active" as const
      };
    }
    return u;
  });

  let activeAccount: UserAccount;

  if (userAccountUpdated) {
    EastportCollegeDatabase.save("user_accounts", updatedUserAccounts);
    activeAccount = updatedUserAccounts.find(u => {
      const uId = String(u.id || "").toLowerCase();
      const tId = String(targetId || "").toLowerCase();
      const uAdm = String(u.admissionNo || "").toLowerCase();
      const tAdm = targetAdm.toLowerCase();
      const uEmp = String(u.employeeNo || "").toLowerCase();
      const tEmp = targetEmp.toLowerCase();
      const uEmail = String(u.email || "").toLowerCase();
      const tEmail = targetEmail.toLowerCase();
      const uName = String(u.fullName || "").toLowerCase();
      const tName = targetName.toLowerCase();

      return (
        (tId && (uId === tId || uId === `usr-${tId}` || uId === `usr-stf-${tId}` || uId === `usr-std-${tId}` || tId === `usr-${uId}` || tId.endsWith(uId) || uId.endsWith(tId))) ||
        (tAdm && uAdm && uAdm === tAdm) ||
        (tEmp && uEmp && uEmp === tEmp) ||
        (tEmail && uEmail && uEmail === tEmail) ||
        (tName && uName && uName === tName)
      );
    }) || updatedUserAccounts[0];
  } else {
    // Create new account entry to guarantee it STICKS
    activeAccount = {
      id: targetId || `usr-${Date.now()}`,
      schoolId: "school-1",
      schoolName: "Eastport International Training College",
      fullName: targetName || "Authorized User",
      email: targetEmail || "",
      phone: targetPhone || "",
      nationalId: targetNationalId || undefined,
      role: role as UserRole,
      admissionNo: targetAdm || undefined,
      employeeNo: targetEmp || undefined,
      photoUrl: targetPhoto,
      password: params.password ? params.password.trim() : "1234",
      passwordHash: params.password ? params.password.trim() : "1234",
      status: "Active",
      isPhoneVerified: true,
      mustChangePassword: false,
      isFirstLogin: false,
      lastLogin: new Date().toISOString()
    };
    updatedUserAccounts.push(activeAccount);
    EastportCollegeDatabase.save("user_accounts", updatedUserAccounts);
  }

  // 4. Synchronize Staff Table
  if (role !== UserRole.STUDENT && role !== UserRole.PARENT) {
    const allStaff = EastportCollegeDatabase.get<Staff[]>("staff") || [];
    let staffUpdated = false;
    const updatedStaff = allStaff.map(s => {
      const sId = String(s.id || "").toLowerCase();
      const tId = String(targetId || "").toLowerCase();
      const sEmp = String(s.employeeNo || "").toLowerCase();
      const tEmp = targetEmp.toLowerCase();
      const sEmail = String(s.email || "").toLowerCase();
      const tEmail = targetEmail.toLowerCase();
      const sName = String(s.fullName || "").toLowerCase();
      const tName = targetName.toLowerCase();

      const isMatch =
        (tEmp && sEmp && sEmp === tEmp) ||
        (tId && (sId === tId || tId === `usr-${sId}` || tId === `usr-stf-${sId}` || tId.endsWith(sId) || sId.endsWith(tId))) ||
        (tEmail && sEmail && sEmail === tEmail) ||
        (tName && sName && sName === tName);

      if (isMatch) {
        staffUpdated = true;
        return {
          ...s,
          fullName: targetName || s.fullName,
          phone: targetPhone !== "" ? targetPhone : s.phone,
          email: targetEmail || s.email,
          nationalId: targetNationalId || s.nationalId,
          photoUrl: targetPhoto,
          gender: (params.gender as Gender) || s.gender
        };
      }
      return s;
    });
    if (staffUpdated) {
      EastportCollegeDatabase.save("staff", updatedStaff);
    }
  }

  // 5. Synchronize Students Table
  if (role === UserRole.STUDENT || targetAdm) {
    const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
    let studentUpdated = false;
    const updatedStudents = allStudents.map(st => {
      const stId = String(st.id || "").toLowerCase();
      const tId = String(targetId || "").toLowerCase();
      const stAdm = String(st.admissionNo || "").toLowerCase();
      const tAdm = targetAdm.toLowerCase();
      const stEmail = String(st.email || "").toLowerCase();
      const tEmail = targetEmail.toLowerCase();
      const stName = String(st.fullName || "").toLowerCase();
      const tName = targetName.toLowerCase();

      const isMatch =
        (tAdm && stAdm && stAdm === tAdm) ||
        (tId && (stId === tId || tId === `usr-${stId}` || tId === `usr-std-${stId}` || tId.endsWith(stId) || stId.endsWith(tId))) ||
        (tEmail && stEmail && stEmail === tEmail) ||
        (tName && stName && stName === tName);

      if (isMatch) {
        studentUpdated = true;
        return {
          ...st,
          fullName: targetName || st.fullName,
          phone: targetPhone !== "" ? targetPhone : st.phone,
          email: targetEmail || st.email,
          nationalId: targetNationalId || st.nationalId,
          upi: params.upi || targetNationalId || st.upi,
          photoUrl: targetPhoto,
          gender: (params.gender as Gender) || st.gender
        };
      }
      return st;
    });
    if (studentUpdated) {
      EastportCollegeDatabase.save("students", updatedStudents);
    }
  }

  // 6. Synchronize Parents Table
  if (role === UserRole.PARENT) {
    const allParents = EastportCollegeDatabase.get<Parent[]>("parents") || [];
    let parentUpdated = false;
    const updatedParents = allParents.map(p => {
      const pId = String(p.id || "").toLowerCase();
      const tId = String(targetId || "").toLowerCase();
      const pEmail = String(p.email || "").toLowerCase();
      const tEmail = targetEmail.toLowerCase();
      const pName = String(p.fullName || "").toLowerCase();
      const tName = targetName.toLowerCase();

      const isMatch =
        (tId && (pId === tId || tId === `usr-${pId}` || tId === `usr-prt-${pId}` || tId.endsWith(pId) || pId.endsWith(tId))) ||
        (tEmail && pEmail && pEmail === tEmail) ||
        (tName && pName && pName === tName);

      if (isMatch) {
        parentUpdated = true;
        return {
          ...p,
          fullName: targetName || p.fullName,
          phone: targetPhone !== "" ? targetPhone : p.phone,
          email: targetEmail || p.email,
          photoUrl: targetPhoto,
          gender: (params.gender as Gender) || p.gender
        };
      }
      return p;
    });
    if (parentUpdated) {
      EastportCollegeDatabase.save("parents", updatedParents);
    }
  }

  // 7. Synchronize active localStorage session
  const updatedSession = {
    ...(currentUser || {}),
    ...activeAccount,
    fullName: targetName || activeAccount.fullName,
    phone: targetPhone !== "" ? targetPhone : activeAccount.phone,
    email: targetEmail || activeAccount.email,
    nationalId: targetNationalId || activeAccount.nationalId,
    photoUrl: targetPhoto,
    role: role,
    station: params.station !== undefined ? params.station : currentUser?.station,
    bio: params.bio !== undefined ? params.bio : currentUser?.bio
  };

  if (typeof window !== "undefined" && window.localStorage) {
    try {
      localStorage.setItem("eastport_college_current_user", JSON.stringify(updatedSession));
      localStorage.setItem("dongle_scholar_current_user", JSON.stringify(updatedSession));
      window.dispatchEvent(new CustomEvent("eastport_user_profile_updated", { detail: updatedSession }));
      if (role === UserRole.STUDENT || targetAdm) {
        window.dispatchEvent(new CustomEvent("eastport_student_updated", { detail: { id: targetId, admissionNo: targetAdm, fullName: targetName, nationalId: targetNationalId, photoUrl: targetPhoto } }));
      }
      if (role !== UserRole.STUDENT && role !== UserRole.PARENT) {
        window.dispatchEvent(new CustomEvent("eastport_staff_updated", { detail: { id: targetId, employeeNo: targetEmp, fullName: targetName, nationalId: targetNationalId, photoUrl: targetPhoto } }));
      }
      if (role === UserRole.PARENT) {
        window.dispatchEvent(new CustomEvent("eastport_parent_updated", { detail: { id: targetId, fullName: targetName, photoUrl: targetPhoto } }));
      }
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      console.warn("[userProfileSync] Error updating localStorage:", err);
    }
  }

  // 8. Record audit log
  EastportCollegeDatabase.logAction(
    "Profile & Account Synchronized",
    targetName || String(role),
    `Updated profile data (Phone: ${targetPhone || "N/A"}, Photo: ${targetPhoto ? "Custom" : "Default"}, Email: ${targetEmail || "N/A"})`,
    "User Profile"
  );

  return updatedSession;
}
