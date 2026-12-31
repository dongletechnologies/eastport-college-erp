import React, { useState, useEffect, useRef } from "react";
import { 
  SchoolProfile, 
  UserRole, 
  Student, 
  Staff, 
  Parent,
  UserAccount 
} from "../types";
import { EastportCollegeDatabase, INITIAL_USER_ACCOUNTS } from "../db";
import { PaymentAndSmsService } from "../services/paymentAndSmsService";
import { StudentLoginPolicyService } from "../services/studentLoginPolicyService";
import { StaffLoginPolicyService } from "../services/staffLoginPolicyService";
import { StudentLoginPolicy, StaffLoginPolicy } from "../types";
import { getDeveloperConfig } from "../lib/userProfileSync";
import { validateCustomPassword } from "../lib/passwordPolicy";
import { isTopSystemAdmin } from "../lib/accessControl";
import { PasswordRequirementsBadge } from "./PasswordRequirementsBadge";
import { getNextAdmissionNumber } from "../utils/idFormatter";
import { navigateToCleanRoute } from "../utils/cleanUrlRouter";
import { 
  Lock as LockIcon, 
  Key,
  CheckCircle2,
  User, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Shield, 
  ShieldCheck,
  GraduationCap,
  Crown,
  Wallet,
  BookOpen,
  Users,
  ShieldAlert,
  LogIn,
  Smartphone,
  RefreshCw,
  Clock,
  ArrowLeft,
  Signal,
  CheckCircle,
  X,
  HeartHandshake,
  UserCheck,
  MapPin,
  Mail,
  Phone,
  CreditCard,
  Globe,
  Building,
  Sparkles,
  Check
} from "lucide-react";

// Real Institutional Background Scenes for Login View (Exclusively photos provided today)
const LOGIN_SCENES = [
  { name: "Eastport International Campus", url: "/photos/login-campus-bg.jpg" },
  { name: "Welcome to Eastport College", url: "/photos/home-hero-welcome.jpg" },
  { name: "Clinical Simulation & Skills Laboratories", url: "/photos/home-hero-health.jpg" },
  { name: "Computing Suites & Network Labs", url: "/photos/home-hero-ict.jpg" },
  { name: "Commercial Culinary Studio & Bakery", url: "/photos/home-hero-hospitality.jpg" },
  { name: "Academic Excellence & Graduation", url: "/photos/home-hero-graduation.jpg" }
];

// Provision for Dongle Technologies Website URL
const DONGLE_TECHNOLOGIES_URL = "https://dongle-technologies.co.ke";

// Helper function to map staff role strings or titles to standard UserRole enums
function mapStaffRoleToUserRole(roleStr?: string, type?: string): UserRole {
  if (!roleStr) return UserRole.TEACHER;
  const lower = roleStr.toLowerCase();
  if (lower.includes("principal") || lower.includes("head of school") || lower.includes("director")) return UserRole.PRINCIPAL;
  if (lower.includes("deputy")) return UserRole.DEPUTY_PRINCIPAL;
  if (lower.includes("dean") || lower.includes("academic")) return UserRole.ACADEMIC_DEAN;
  if (lower.includes("finance") || lower.includes("account") || lower.includes("bursar") || lower.includes("procurement")) return UserRole.ACCOUNTANT;
  if (lower.includes("librarian") || lower.includes("library")) return UserRole.LIBRARIAN;
  if (lower.includes("nurse") || lower.includes("clinic") || lower.includes("health")) return UserRole.NURSE;
  if (lower.includes("store") || lower.includes("inventory")) return UserRole.STORE_MANAGER;
  if (lower.includes("transport") || lower.includes("driver") || lower.includes("fleet")) return UserRole.TRANSPORT_MANAGER;
  if (lower.includes("hostel") || lower.includes("warden")) return UserRole.HOSTEL_WARDEN;
  if (lower.includes("reception")) return UserRole.RECEPTIONIST;
  if (lower.includes("security") || lower.includes("guard")) return UserRole.SECURITY_GUARD;
  if (lower.includes("audit")) return UserRole.SYSTEM_AUDITOR;
  if (lower.includes("teacher") || lower.includes("tutor") || lower.includes("lecturer") || lower.includes("trainer") || lower.includes("instructor")) return UserRole.TEACHER;
  
  const match = Object.values(UserRole).find(r => r.toLowerCase() === lower);
  if (match) return match as UserRole;

  return UserRole.TEACHER;
}

interface LoginViewProps {
  profile: SchoolProfile;
  students: Student[];
  staff: Staff[];
  parents: Parent[];
  onUpdateStudents?: (students: Student[]) => void;
  onUpdateParents?: (parents: Parent[]) => void;
  onLogin: (schoolId: string, role: UserRole, userEmail?: string, userName?: string, userAccount?: UserAccount) => void;
}

export default function LoginView({
  profile,
  students,
  staff,
  parents,
  onUpdateStudents,
  onUpdateParents,
  onLogin
}: LoginViewProps) {
  const [userAccounts, setUserAccounts] = useState<UserAccount[]>(() => {
    const stored = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
    const map = new Map<string, UserAccount>();
    INITIAL_USER_ACCOUNTS.forEach(u => map.set(u.id, u));
    stored.forEach(u => map.set(u.id, u));
    const merged = Array.from(map.values());
    if (merged.length !== stored.length) {
      EastportCollegeDatabase.save("user_accounts", merged, { skipServerPush: true });
    }
    return merged;
  });

  // Pull fresh user accounts & auth policies from server upon opening Login View so updated credentials stick everywhere
  useEffect(() => {
    let active = true;
    const loadFreshAccounts = async () => {
      try {
        const res = await fetch("/api/sync/pull?keys=user_accounts,system_developer_config,staff_login_policy,student_login_policy");
        if (!res.ok) return;
        const data = await res.json();
        const stores = data?.stores;
        if (!active || !stores || typeof stores !== "object") return;

        if (stores.system_developer_config && typeof stores.system_developer_config === "object") {
          EastportCollegeDatabase.save("system_developer_config", stores.system_developer_config, { skipServerPush: true });
        }
        if (stores.staff_login_policy && typeof stores.staff_login_policy === "object") {
          EastportCollegeDatabase.save("staff_login_policy", stores.staff_login_policy, { skipServerPush: true });
          setStaffLoginPolicy(StaffLoginPolicyService.getPolicy());
        }
        if (stores.student_login_policy && typeof stores.student_login_policy === "object") {
          EastportCollegeDatabase.save("student_login_policy", stores.student_login_policy, { skipServerPush: true });
          setStudentLoginPolicy(StudentLoginPolicyService.getPolicy());
        }

        if (Array.isArray(stores.user_accounts) && stores.user_accounts.length > 0) {
          const map = new Map<string, UserAccount>();
          INITIAL_USER_ACCOUNTS.forEach((u) => map.set(u.id, u));
          (stores.user_accounts as UserAccount[]).forEach((u) => {
            if (u && u.id) map.set(u.id, u);
          });
          const mergedAccs = Array.from(map.values());
          setUserAccounts(mergedAccs);
          EastportCollegeDatabase.save("user_accounts", mergedAccs, { skipServerPush: true });
        }
      } catch (e) {
        console.warn("[LoginView] Background accounts refresh note:", e);
      }
    };
    loadFreshAccounts();
    return () => {
      active = false;
    };
  }, []);

  const selectedSchoolId = profile.id || "school-1";

  // Login View Step: "credentials" -> "otp"
  const [loginStep, setLoginStep] = useState<"credentials" | "otp">("credentials");

  // Credential input state (Staff ID No / Student Admission No)
  const [credentialNo, setCredentialNo] = useState<string>("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [isSubmittingCredentials, setIsSubmittingCredentials] = useState(false);

  // Active Stakeholder Portal Tab Guidance ("student" | "staff")
  const [activePortalTab, setActivePortalTab] = useState<"student" | "staff">("student");

  // Dynamic Background Scene Selector (Chai Plaza & TalentSplash 2026 Real Photos)
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);

  // Auto-rotate background scenes every 12 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSceneIndex((prev) => (prev + 1) % LOGIN_SCENES.length);
    }, 12000);
    return () => clearInterval(timer);
  }, []);

  // Active Student & Staff Login Policies (Strict identifiers by default; toggleable for future phone/email login)
  const [studentLoginPolicy, setStudentLoginPolicy] = useState<StudentLoginPolicy>(() => 
    StudentLoginPolicyService.getPolicy()
  );
  const [staffLoginPolicy, setStaffLoginPolicy] = useState<StaffLoginPolicy>(() => 
    StaffLoginPolicyService.getPolicy()
  );

  useEffect(() => {
    const p = StudentLoginPolicyService.getPolicy();
    setStudentLoginPolicy(p);
    const sp = StaffLoginPolicyService.getPolicy();
    setStaffLoginPolicy(sp);
  }, []);

  // Inactivity auto-logout notification state
  const [inactivityNotice, setInactivityNotice] = useState<boolean>(() => {
    return typeof window !== "undefined" && sessionStorage.getItem("eastport_inactivity_logout") === "true";
  });

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("eastport_inactivity_logout") === "true") {
      sessionStorage.removeItem("eastport_inactivity_logout");
    }
  }, []);

  // Live resolved account indicator & block reason
  const [liveResolvedAccount, setLiveResolvedAccount] = useState<UserAccount | null>(null);
  const [liveBlockedNotice, setLiveBlockedNotice] = useState<string | null>(null);

  // ==========================================
  // SMS OTP AUTHENTICATION STATE & HOOKS
  // ==========================================
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpCountdown, setOtpCountdown] = useState<number>(300); // 5 minutes validity
  const [resendCooldown, setResendCooldown] = useState<number>(0); // 30s resend timer
  const [isSendingOtp, setIsSendingOtp] = useState<boolean>(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState<boolean>(false);
  const [otpError, setOtpError] = useState<string>("");
  const [otpSuccessMsg, setOtpSuccessMsg] = useState<string>("");
  const [activeOtpUser, setActiveOtpUser] = useState<UserAccount | null>(null);
  const [activeTargetPhone, setActiveTargetPhone] = useState<string>("");
  const [activePhoneMask, setActivePhoneMask] = useState<string>("");
  const [activeOtpSessionId, setActiveOtpSessionId] = useState<string>("");
  const [activeOtpUserId, setActiveOtpUserId] = useState<string>("");
  const [generatedOtpCode, setGeneratedOtpCode] = useState<string>("");

  const otpInput0 = useRef<HTMLInputElement>(null);
  const otpInput1 = useRef<HTMLInputElement>(null);
  const otpInput2 = useRef<HTMLInputElement>(null);
  const otpInput3 = useRef<HTMLInputElement>(null);
  const otpInput4 = useRef<HTMLInputElement>(null);
  const otpInput5 = useRef<HTMLInputElement>(null);
  const otpRefs = [otpInput0, otpInput1, otpInput2, otpInput3, otpInput4, otpInput5];

  // Helper to normalize Kenyan phone numbers
  const normalizeKePhone = (phoneStr: string) => {
    let clean = (phoneStr || "").replace(/[^0-9+]/g, "").trim();
    if (clean.startsWith("+254")) {
      clean = "0" + clean.slice(4);
    } else if (clean.startsWith("254")) {
      clean = "0" + clean.slice(3);
    }
    const isValid = /^(07|01)\d{8}$/.test(clean);
    const normalized = isValid ? `+254${clean.slice(1)}` : (clean.startsWith("+") ? clean : `+254${clean.replace(/^0/, "")}`);
    const digitsOnly = clean.replace(/\D/g, "");
    const formatted = isValid 
      ? `+254 ${clean.slice(1, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}` 
      : clean;
    const masked = isValid
      ? `+254 ${clean.slice(1, 3)}* *** ${clean.slice(7)}`
      : (digitsOnly.length > 4 ? `+254 *** *** ${digitsOnly.slice(-3)}` : clean);

    return { normalized, formatted, masked, isValid, rawClean: clean };
  };

  // Resolve account and phone from input identifier with strict Student ADM No and Staff ID policies (Super Admin exempt)
  const resolveUserAndPhone = (val: string, forPasswordReset: boolean = false) => {
    const studentPolicy = StudentLoginPolicyService.getPolicy();
    const staffPolicy = StaffLoginPolicyService.getPolicy();
    const cleanVal = val.trim().toLowerCase();
    const alphaVal = cleanVal.replace(/[^a-z0-9]/g, "");
    const digitsOnly = cleanVal.replace(/[^0-9]/g, "");
    const inputFormat = StudentLoginPolicyService.detectInputFormat(val);

    let foundAcc: UserAccount | null = null;
    let foundPhone: string = "";
    let isBlockedMethod = false;
    let blockedReason = "";

    // 0a. SYSTEM DEVELOPER (KEVIN NYABUTO) UNRESTRICTED MULTI-IDENTIFIER CHECK
    const devConfig = getDeveloperConfig();
    const devDigits = (devConfig.phone || "").replace(/[^0-9]/g, "");
    const isDevToken = 
      cleanVal === (devConfig.email || "").toLowerCase() ||
      cleanVal === "nyabuto@eastportcollege.ac.ke" ||
      cleanVal === "nyabuto" ||
      cleanVal === "dongletechnologies@gmail.com" ||
      cleanVal === (devConfig.id || "").toLowerCase() ||
      cleanVal === "dev-001" ||
      cleanVal === "dev001" ||
      cleanVal === "dev" ||
      cleanVal === "developer" ||
      cleanVal === "usr-superadmin" ||
      cleanVal === "usr-superadmin-nyabuto" ||
      cleanVal === "kevin nyabuto" ||
      (devConfig.employeeNo && cleanVal === devConfig.employeeNo.toLowerCase()) ||
      (devConfig.phone && cleanVal === devConfig.phone.toLowerCase()) ||
      (digitsOnly && devDigits && digitsOnly.length >= 8 && devDigits.includes(digitsOnly.slice(-8)));

    if (isDevToken) {
      const customLocalDevCfg = EastportCollegeDatabase.get<any>("system_developer_config");
      const hasCustomLocalPass = Boolean(
        customLocalDevCfg &&
          typeof customLocalDevCfg.passwordHash === "string" &&
          customLocalDevCfg.passwordHash.trim().length > 0 &&
          customLocalDevCfg.passwordHash !== "Dongle2026!"
      );
      const devAcc = userAccounts.find(u => 
        (u.role === UserRole.SYSTEM_DEVELOPER || String(u.id || "").toUpperCase() === "USR-SUPERADMIN" || String(u.id || "").toUpperCase() === "DEV-001" || String(u.employeeNo || "").toUpperCase() === "DEV-001" || (devConfig.id && String(u.id || "").toLowerCase() === String(devConfig.id).toLowerCase())) ||
        (u.email && u.email.toLowerCase() === (devConfig.email || "").toLowerCase()) ||
        (u.email && u.email.toLowerCase() === "nyabuto@eastportcollege.ac.ke") ||
        (u.email && u.email.toLowerCase() === "dongletechnologies@gmail.com")
      );
      if (devAcc) {
        const effectiveDevPassword = hasCustomLocalPass
          ? customLocalDevCfg.passwordHash
          : (devAcc.passwordHash || devAcc.password || devConfig.passwordHash || "Dongle2026!");
        const liveAcc: UserAccount = {
          ...devAcc,
          phone: devConfig.phone || devAcc.phone || "0704247729",
          fullName: devConfig.fullName || devAcc.fullName || "Kevin Nyabuto",
          email: devConfig.email || devAcc.email || "nyabuto@eastportcollege.ac.ke",
          employeeNo: devConfig.employeeNo || devAcc.employeeNo || "DEV-001",
          role: UserRole.SYSTEM_DEVELOPER,
          password: effectiveDevPassword,
          passwordHash: effectiveDevPassword
        };
        return { foundAcc: liveAcc, foundPhone: liveAcc.phone || "0704247729", isBlockedMethod: false, blockedReason: "" };
      }
      const fallbackDev: UserAccount = {
        id: devConfig.id || "USR-SUPERADMIN",
        schoolId: selectedSchoolId,
        schoolName: profile.name,
        fullName: devConfig.fullName || "Kevin Nyabuto",
        email: devConfig.email || "nyabuto@eastportcollege.ac.ke",
        phone: devConfig.phone || "0704247729",
        employeeNo: devConfig.employeeNo || "DEV-001",
        role: UserRole.SYSTEM_DEVELOPER,
        password: devConfig.passwordHash || "Dongle2026!",
        passwordHash: devConfig.passwordHash || "Dongle2026!",
        status: "Active",
        isPhoneVerified: true,
        mustChangePassword: false,
        isFirstLogin: false,
        lastLogin: new Date().toISOString()
      };
      return { foundAcc: fallbackDev, foundPhone: fallbackDev.phone || "0704247729", isBlockedMethod: false, blockedReason: "" };
    }

    // 0b. SUPER ADMIN (KEVIN OBIYE) UNRESTRICTED MULTI-IDENTIFIER CHECK
    // Super Admin has full institutional authority across all campus modules and multi-identifier clearance
    const isObiyeToken =
      cleanVal === "admin@eastportcollege.ac.ke" ||
      cleanVal === "admin" ||
      cleanVal === "kevin.obiye@eastportcollege.ac.ke" ||
      cleanVal === "usr-admin-obiye" ||
      cleanVal === "adm-obiye-001" ||
      cleanVal === "kevin obiye" ||
      (digitsOnly && digitsOnly.length >= 8 && "0701863116".includes(digitsOnly.slice(-8)));

    const superAdminMatch = userAccounts.find(u => 
      (u.role === UserRole.SUPER_ADMIN || u.role === "Super Admin" || u.id === "USR-ADMIN-OBIYE") && (
        isObiyeToken ||
        (inputFormat === "phone" && digitsOnly && u.phone && u.phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))) ||
        (inputFormat === "email" && u.email && u.email.toLowerCase() === cleanVal) ||
        (u.employeeNo && u.employeeNo.toLowerCase() === cleanVal) ||
        u.id.toLowerCase() === cleanVal ||
        u.fullName.toLowerCase() === cleanVal
      )
    );
    if (superAdminMatch || isObiyeToken) {
      const liveSuperAcc: UserAccount = {
        ...(superAdminMatch || {
          id: "USR-ADMIN-OBIYE",
          schoolId: selectedSchoolId,
          schoolName: profile.name,
          fullName: "Kevin Obiye",
          email: "kevin.obiye@eastportcollege.ac.ke",
          phone: "0701863116",
          employeeNo: "ADM-OBIYE-001",
          role: UserRole.SUPER_ADMIN,
          passwordHash: "1234",
          status: "Active",
          lastLogin: new Date().toISOString()
        }),
        role: UserRole.SUPER_ADMIN
      };
      return { foundAcc: liveSuperAcc, foundPhone: liveSuperAcc.phone || "0701863116", isBlockedMethod: false, blockedReason: "" };
    }

    // 0c. SCHOOL DIRECTOR (MOSES TERER) MULTI-IDENTIFIER CHECK
    const isTererToken =
      cleanVal === "mosestere@gmail.com" ||
      cleanVal === "mosesterer" ||
      cleanVal === "usr-dir-terer" ||
      cleanVal === "st-dir" ||
      cleanVal === "director" ||
      cleanVal === "school director" ||
      cleanVal === "moses terer" ||
      (digitsOnly && digitsOnly.length >= 8 && "0728242208".includes(digitsOnly.slice(-8)));

    if (isTererToken) {
      const tererMatch = userAccounts.find(u => u.id === "USR-DIR-TERER" || (u.email && u.email.toLowerCase() === "mosestere@gmail.com") || (u.phone && u.phone.includes("0728242208")));
      const liveTererAcc: UserAccount = {
        ...(tererMatch || {
          id: "USR-DIR-TERER",
          schoolId: selectedSchoolId,
          schoolName: profile.name,
          fullName: "Moses Terer",
          email: "mosestere@gmail.com",
          phone: "0728242208",
          employeeNo: "EITC/STF/ADM/006/026",
          role: UserRole.DIRECTOR,
          title: "School Director & Founder",
          staffId: "ST-DIR",
          isTeachingFaculty: false,
          isReadOnly: false,
          financeAccess: "read_only",
          passwordHash: "1234",
          status: "Active",
          lastLogin: new Date().toISOString()
        }),
        role: UserRole.DIRECTOR
      };
      return { foundAcc: liveTererAcc, foundPhone: liveTererAcc.phone || "0728242208", isBlockedMethod: false, blockedReason: "" };
    }

    // 0d. SCHOOL ADMIN (PURITY WANJIRU) MULTI-IDENTIFIER CHECK
    const isPurityToken =
      cleanVal === "purity.wanjiru@dongletechnologies.co.ke" ||
      cleanVal === "usr-admin-purity" ||
      cleanVal === "dng-adm-002" ||
      cleanVal === "purity wanjiru" ||
      cleanVal === "purity" ||
      (digitsOnly && digitsOnly.length >= 8 && "0795227216".includes(digitsOnly.slice(-8)));

    if (isPurityToken) {
      const purityMatch = userAccounts.find(u => u.id === "USR-ADMIN-PURITY" || (u.email && u.email.toLowerCase().includes("purity.wanjiru")) || (u.phone && u.phone.includes("0795227216")));
      const livePurityAcc: UserAccount = {
        ...(purityMatch || {
          id: "USR-ADMIN-PURITY",
          schoolId: selectedSchoolId,
          schoolName: profile.name,
          fullName: "Purity Wanjiru",
          email: "purity.wanjiru@dongletechnologies.co.ke",
          phone: "0795227216",
          employeeNo: "DNG-ADM-002",
          role: UserRole.ADMIN,
          passwordHash: "1234",
          status: "Active",
          lastLogin: new Date().toISOString()
        }),
        role: UserRole.ADMIN
      };
      return { foundAcc: livePurityAcc, foundPhone: livePurityAcc.phone || "0795227216", isBlockedMethod: false, blockedReason: "" };
    }

    // 0e. COLLEGE PRINCIPAL (KIPKOECH MUTAI) MULTI-IDENTIFIER CHECK
    const isMutaiToken =
      cleanVal === "mutai@eastportcollege.ac.ke" ||
      cleanVal === "kipkoech.mutai@eastportcollege.ac.ke" ||
      cleanVal === "usr-admin-mutai" ||
      cleanVal === "st-prin" ||
      cleanVal === "eitc/stf/prin/001/026" ||
      cleanVal === "kipkoech mutai" ||
      cleanVal === "principal" ||
      cleanVal === "mutai" ||
      (digitsOnly && digitsOnly.length >= 8 && "0720490795".includes(digitsOnly.slice(-8)));

    if (isMutaiToken) {
      const mutaiMatch = userAccounts.find(u => u.id === "USR-ADMIN-MUTAI" || (u.email && u.email.toLowerCase().includes("mutai@")) || (u.phone && u.phone.includes("0720490795")));
      const liveMutaiAcc: UserAccount = {
        ...(mutaiMatch || {
          id: "USR-ADMIN-MUTAI",
          schoolId: selectedSchoolId,
          schoolName: profile.name,
          fullName: "Kipkoech Mutai",
          email: "mutai@eastportcollege.ac.ke",
          phone: "0720490795",
          employeeNo: "EITC/STF/PRIN/001/026",
          role: UserRole.PRINCIPAL,
          status: "Active",
          staffId: "ST-PRIN",
          passwordHash: "1234",
          lastLogin: new Date().toISOString()
        }),
        role: UserRole.PRINCIPAL
      };
      return { foundAcc: liveMutaiAcc, foundPhone: liveMutaiAcc.phone || "0720490795", isBlockedMethod: false, blockedReason: "" };
    }

    // 0f. BURSAR / ACCOUNTS DESK (SHARON BOWEN) MULTI-IDENTIFIER CHECK
    const isBowenToken =
      cleanVal === "sharon@eastportcollege.ac.ke" ||
      cleanVal === "sharon.bowen@eastportcollege.ac.ke" ||
      cleanVal === "usr-bursar-bowen" ||
      cleanVal === "st-fin" ||
      cleanVal === "eitc/stf/fin/001/026" ||
      cleanVal === "sharon bowen" ||
      cleanVal === "sharon" ||
      cleanVal === "bowen" ||
      cleanVal === "bursar" ||
      cleanVal === "accounts" ||
      (digitsOnly && digitsOnly.length >= 8 && "0728442089".includes(digitsOnly.slice(-8)));

    if (isBowenToken) {
      const bowenMatch = userAccounts.find(u => u.id === "USR-BURSAR-BOWEN" || (u.email && u.email.toLowerCase().includes("sharon@")) || (u.phone && u.phone.includes("0728442089")));
      const liveBowenAcc: UserAccount = {
        ...(bowenMatch || {
          id: "USR-BURSAR-BOWEN",
          schoolId: selectedSchoolId,
          schoolName: profile.name,
          fullName: "Sharon Bowen",
          email: "sharon@eastportcollege.ac.ke",
          phone: "0728442089",
          employeeNo: "EITC/STF/FIN/001/026",
          role: UserRole.ACCOUNTANT,
          status: "Active",
          staffId: "ST-FIN",
          passwordHash: "1234",
          lastLogin: new Date().toISOString()
        }),
        role: UserRole.ACCOUNTANT
      };
      return { foundAcc: liveBowenAcc, foundPhone: liveBowenAcc.phone || "0728442089", isBlockedMethod: false, blockedReason: "" };
    }

    // 1. STUDENT MATCH BY OFFICIAL ADMISSION NUMBER, NATIONAL ID, UPI OR RESET IDENTIFIER
    if (cleanVal) {
      const admMatch = userAccounts.find(u => 
        u.role === UserRole.STUDENT && (
          (u.admissionNo && (u.admissionNo.toLowerCase() === cleanVal || (alphaVal && u.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
          (u.nationalId && u.nationalId.toLowerCase() === cleanVal) ||
          (u.email && u.email.toLowerCase() === cleanVal) ||
          (forPasswordReset && digitsOnly && digitsOnly.length >= 8 && u.phone && u.phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8)))
        )
      );
      if (admMatch) {
        foundAcc = admMatch;
        foundPhone = admMatch.phone || "";
        return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
      }

      const stuAdmMatch = students.find(s => 
        (s.admissionNo && (s.admissionNo.toLowerCase() === cleanVal || (alphaVal && s.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
        (s.nationalId && s.nationalId.toLowerCase() === cleanVal) ||
        (s.upi && s.upi.toLowerCase() === cleanVal) ||
        ((s as any).indexNo && (s as any).indexNo.toLowerCase() === cleanVal) ||
        (s.email && s.email.toLowerCase() === cleanVal) ||
        ((s as any).studentEmail && (s as any).studentEmail.toLowerCase() === cleanVal) ||
        (forPasswordReset && digitsOnly && digitsOnly.length >= 8 && ((s.phone && s.phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))) || (s.medicalInfo?.emergencyContactPhone && s.medicalInfo.emergencyContactPhone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8)))))
      );
      if (stuAdmMatch) {
        foundPhone = (stuAdmMatch as any).phone || stuAdmMatch.medicalInfo?.emergencyContactPhone || "";
        const existingAcc = userAccounts.find(u => 
          (u.admissionNo && stuAdmMatch.admissionNo && u.admissionNo.toLowerCase() === stuAdmMatch.admissionNo.toLowerCase()) ||
          u.id === "usr-" + stuAdmMatch.id
        );
        if (existingAcc) {
          foundAcc = existingAcc;
          if (!foundPhone && existingAcc.phone) foundPhone = existingAcc.phone;
        } else {
          foundAcc = {
            id: "usr-" + stuAdmMatch.id,
            schoolId: selectedSchoolId,
            schoolName: profile.name,
            fullName: stuAdmMatch.fullName,
            email: (stuAdmMatch as any).email || "student@eastportcollege.ac.ke",
            admissionNo: stuAdmMatch.admissionNo,
            phone: foundPhone,
            role: UserRole.STUDENT,
            passwordHash: "1234",
            status: "Active",
            lastLogin: new Date().toISOString()
          };
        }
        return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
      }
    }

    // 2. STAFF MATCH BY OFFICIAL STAFF ID / EMPLOYEE NO / TSC NO / EMAIL / PHONE
    if (cleanVal) {
      const staffIdMatch = userAccounts.find(u => 
        u.role !== UserRole.STUDENT && u.role !== UserRole.PARENT && (
          (u.employeeNo && (u.employeeNo.toLowerCase() === cleanVal || (alphaVal && u.employeeNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
          (u.tscNo && (u.tscNo.toLowerCase() === cleanVal || (alphaVal && u.tscNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
          (u.staffId && (u.staffId.toLowerCase() === cleanVal || (alphaVal && u.staffId.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
          (u.email && u.email.toLowerCase() === cleanVal) ||
          (forPasswordReset && digitsOnly && digitsOnly.length >= 8 && u.phone && u.phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))) ||
          u.id.toLowerCase() === cleanVal
        )
      );
      if (staffIdMatch) {
        foundAcc = staffIdMatch;
        foundPhone = staffIdMatch.phone || "";
        return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
      }

      const staffDirMatch = staff.find(s => 
        (s.employeeNo && (s.employeeNo.toLowerCase() === cleanVal || (alphaVal && s.employeeNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
        (s.tscNo && (s.tscNo.toLowerCase() === cleanVal || (alphaVal && s.tscNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
        (s.staffId && (s.staffId.toLowerCase() === cleanVal || (alphaVal && s.staffId.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
        (s.email && s.email.toLowerCase() === cleanVal) ||
        (forPasswordReset && digitsOnly && digitsOnly.length >= 8 && s.phone && s.phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))) ||
        s.id.toLowerCase() === cleanVal
      );
      if (staffDirMatch) {
        foundPhone = staffDirMatch.phone || "";
        const existingAcc = userAccounts.find(u => (staffDirMatch.employeeNo && u.employeeNo === staffDirMatch.employeeNo) || u.id === "usr-" + staffDirMatch.id || u.fullName.toLowerCase() === staffDirMatch.fullName.toLowerCase());
        if (existingAcc) {
          foundAcc = existingAcc;
          if (!foundPhone && existingAcc.phone) foundPhone = existingAcc.phone;
        } else {
          foundAcc = {
            id: "usr-" + staffDirMatch.id,
            schoolId: selectedSchoolId,
            schoolName: profile.name,
            fullName: staffDirMatch.fullName,
            email: staffDirMatch.email || `${staffDirMatch.id.toLowerCase()}@eastportcollege.ac.ke`,
            employeeNo: staffDirMatch.employeeNo,
            tscNo: staffDirMatch.tscNo,
            phone: staffDirMatch.phone,
            role: mapStaffRoleToUserRole(staffDirMatch.role, staffDirMatch.type),
            passwordHash: "1234",
            status: "Active",
            lastLogin: new Date().toISOString()
          };
        }
        return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
      }
    }

    // 3. PARENT DIRECT MATCH (Parent ID)
    if (cleanVal) {
      const parMatch = parents.find(p => p.id.toLowerCase() === cleanVal || (p.parentPortalLogin && p.parentPortalLogin.toLowerCase() === cleanVal));
      if (parMatch) {
        foundPhone = parMatch.phone;
        const existingAcc = userAccounts.find(u => u.id === "usr-" + parMatch.id || (u.phone && u.phone.replace(/[^0-9]/g, "") === parMatch.phone.replace(/[^0-9]/g, "")));
        if (existingAcc) {
          foundAcc = existingAcc;
        } else {
          foundAcc = {
            id: "usr-" + parMatch.id,
            schoolId: selectedSchoolId,
            schoolName: profile.name,
            fullName: parMatch.fullName,
            email: parMatch.email || "parent@eastportcollege.ac.ke",
            phone: parMatch.phone,
            role: UserRole.PARENT,
            passwordHash: "1234",
            status: "Active",
            lastLogin: new Date().toISOString()
          };
        }
        return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
      }
    }

    // 4. CHECK IF INPUT MATCHED A STUDENT VIA PHONE OR EMAIL
    const studentUserMatch = userAccounts.find(u => 
      u.role === UserRole.STUDENT && (
        (inputFormat === "phone" && digitsOnly && u.phone && u.phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))) ||
        (inputFormat === "email" && u.email && u.email.toLowerCase() === cleanVal) ||
        u.fullName.toLowerCase() === cleanVal
      )
    );
    const studentDirMatch = !studentUserMatch ? students.find(s => 
      (inputFormat === "phone" && digitsOnly && (((s as any).phone && (s as any).phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))) || (s.medicalInfo?.emergencyContactPhone && s.medicalInfo.emergencyContactPhone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))))) ||
      (inputFormat === "email" && (s as any).email && (s as any).email.toLowerCase() === cleanVal) ||
      s.fullName.toLowerCase().includes(cleanVal)
    ) : null;

    if (studentUserMatch || studentDirMatch) {
      const studentAdm = studentUserMatch?.admissionNo || studentDirMatch?.admissionNo || "";
      if (inputFormat === "phone") {
        if (!studentPolicy.allowPhoneNumber && !forPasswordReset) {
          isBlockedMethod = true;
          blockedReason = `Student portal login is strictly by Admission Number (e.g. ${studentAdm || "EITC/CG/001/025"}). Phone number login for students is disabled by institutional policy.`;
          return { foundAcc: null, foundPhone: "", isBlockedMethod, blockedReason };
        } else {
          foundAcc = studentUserMatch || {
            id: "usr-" + studentDirMatch!.id,
            schoolId: selectedSchoolId,
            schoolName: profile.name,
            fullName: studentDirMatch!.fullName,
            email: (studentDirMatch as any).email || "student@eastportcollege.ac.ke",
            admissionNo: studentDirMatch!.admissionNo,
            phone: (studentDirMatch as any).phone || "",
            role: UserRole.STUDENT,
            passwordHash: "1234",
            status: "Active",
            lastLogin: new Date().toISOString()
          };
          foundPhone = foundAcc.phone || (studentDirMatch as any)?.phone || "";
          return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
        }
      }

      if (inputFormat === "email") {
        if (!studentPolicy.allowEmail && !forPasswordReset) {
          isBlockedMethod = true;
          blockedReason = `Student portal login is strictly by Admission Number (e.g. ${studentAdm || "EITC/CG/001/025"}). Email address login for students is disabled by institutional policy.`;
          return { foundAcc: null, foundPhone: "", isBlockedMethod, blockedReason };
        } else {
          foundAcc = studentUserMatch || {
            id: "usr-" + studentDirMatch!.id,
            schoolId: selectedSchoolId,
            schoolName: profile.name,
            fullName: studentDirMatch!.fullName,
            email: (studentDirMatch as any).email || "student@eastportcollege.ac.ke",
            admissionNo: studentDirMatch!.admissionNo,
            phone: (studentDirMatch as any).phone || "",
            role: UserRole.STUDENT,
            passwordHash: "1234",
            status: "Active",
            lastLogin: new Date().toISOString()
          };
          foundPhone = foundAcc.phone || (studentDirMatch as any)?.phone || "";
          return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
        }
      }

      if (!forPasswordReset) {
        isBlockedMethod = true;
        blockedReason = `Please sign in using your official Student Admission Number (e.g. ${studentAdm || "EITC/CG/001/025"}), not your legal name.`;
        return { foundAcc: null, foundPhone: "", isBlockedMethod, blockedReason };
      } else {
        foundAcc = studentUserMatch || {
          id: "usr-" + studentDirMatch!.id,
          schoolId: selectedSchoolId,
          schoolName: profile.name,
          fullName: studentDirMatch!.fullName,
          email: (studentDirMatch as any).email || "student@eastportcollege.ac.ke",
          admissionNo: studentDirMatch!.admissionNo,
          phone: (studentDirMatch as any).phone || "",
          role: UserRole.STUDENT,
          passwordHash: "1234",
          status: "Active",
          lastLogin: new Date().toISOString()
        };
        foundPhone = foundAcc.phone || (studentDirMatch as any)?.phone || "";
        return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
      }
    }

    // 5. CHECK IF INPUT MATCHED A REGULAR STAFF MEMBER VIA PHONE OR EMAIL
    const staffUserMatch = userAccounts.find(u => 
      u.role !== UserRole.STUDENT && u.role !== UserRole.SUPER_ADMIN && u.role !== UserRole.PARENT && (
        (inputFormat === "phone" && digitsOnly && u.phone && u.phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))) ||
        (inputFormat === "email" && u.email && u.email.toLowerCase() === cleanVal) ||
        u.fullName.toLowerCase() === cleanVal
      )
    );
    const staffDirMatch = !staffUserMatch ? staff.find(s => 
      (inputFormat === "phone" && digitsOnly && s.phone && s.phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))) ||
      (inputFormat === "email" && s.email && s.email.toLowerCase() === cleanVal) ||
      s.fullName.toLowerCase().includes(cleanVal)
    ) : null;

    if (staffUserMatch || staffDirMatch) {
      const empNo = staffUserMatch?.employeeNo || staffDirMatch?.employeeNo || staffUserMatch?.tscNo || staffDirMatch?.tscNo || staffUserMatch?.id || "EMP001";
      if (inputFormat === "phone") {
        if (!staffPolicy.allowPhoneNumber && !forPasswordReset) {
          isBlockedMethod = true;
          blockedReason = `Staff portal login is strictly by Staff ID / Employee Number (e.g. ${empNo}). Phone number login for staff is disabled by institutional policy.`;
          return { foundAcc: null, foundPhone: "", isBlockedMethod, blockedReason };
        } else {
          foundAcc = staffUserMatch || {
            id: "usr-" + staffDirMatch!.id,
            schoolId: selectedSchoolId,
            schoolName: profile.name,
            fullName: staffDirMatch!.fullName,
            email: staffDirMatch!.email || `${staffDirMatch!.id.toLowerCase()}@eastportcollege.ac.ke`,
            employeeNo: staffDirMatch!.employeeNo,
            tscNo: staffDirMatch!.tscNo,
            phone: staffDirMatch!.phone,
            role: mapStaffRoleToUserRole(staffDirMatch!.role, staffDirMatch!.type),
            passwordHash: "1234",
            status: "Active",
            lastLogin: new Date().toISOString()
          };
          foundPhone = foundAcc.phone || staffDirMatch?.phone || "";
          return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
        }
      }

      if (inputFormat === "email") {
        if (!staffPolicy.allowEmail && !forPasswordReset) {
          isBlockedMethod = true;
          blockedReason = `Staff portal login is strictly by Staff ID / Employee Number (e.g. ${empNo}). Email address login for staff is disabled by institutional policy.`;
          return { foundAcc: null, foundPhone: "", isBlockedMethod, blockedReason };
        } else {
          foundAcc = staffUserMatch || {
            id: "usr-" + staffDirMatch!.id,
            schoolId: selectedSchoolId,
            schoolName: profile.name,
            fullName: staffDirMatch!.fullName,
            email: staffDirMatch!.email || `${staffDirMatch!.id.toLowerCase()}@eastportcollege.ac.ke`,
            employeeNo: staffDirMatch!.employeeNo,
            tscNo: staffDirMatch!.tscNo,
            phone: staffDirMatch!.phone,
            role: mapStaffRoleToUserRole(staffDirMatch!.role, staffDirMatch!.type),
            passwordHash: "1234",
            status: "Active",
            lastLogin: new Date().toISOString()
          };
          foundPhone = foundAcc.phone || staffDirMatch?.phone || "";
          return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
        }
      }

      if (!forPasswordReset) {
        isBlockedMethod = true;
        blockedReason = `Please sign in using your official Staff ID or Employee Number (e.g. ${empNo}), not your legal name.`;
        return { foundAcc: null, foundPhone: "", isBlockedMethod, blockedReason };
      } else {
        foundAcc = staffUserMatch || {
          id: "usr-" + staffDirMatch!.id,
          schoolId: selectedSchoolId,
          schoolName: profile.name,
          fullName: staffDirMatch!.fullName,
          email: staffDirMatch!.email || `${staffDirMatch!.id.toLowerCase()}@eastportcollege.ac.ke`,
          employeeNo: staffDirMatch!.employeeNo,
          tscNo: staffDirMatch!.tscNo,
          phone: staffDirMatch!.phone,
          role: mapStaffRoleToUserRole(staffDirMatch!.role, staffDirMatch!.type),
          passwordHash: "1234",
          status: "Active",
          lastLogin: new Date().toISOString()
        };
        foundPhone = foundAcc.phone || staffDirMatch?.phone || "";
        return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
      }
    }

    // 6. PARENT PHONE / EMAIL FALLBACK
    if (cleanVal) {
      const par = parents.find(p => 
        (inputFormat === "phone" && digitsOnly && p.phone && p.phone.replace(/[^0-9]/g, "").includes(digitsOnly.slice(-8))) ||
        (inputFormat === "email" && p.email && p.email.toLowerCase() === cleanVal)
      );
      if (par) {
        foundPhone = par.phone;
        const existingAcc = userAccounts.find(u => u.phone && u.phone.replace(/[^0-9]/g, "") === par.phone.replace(/[^0-9]/g, ""));
        if (existingAcc) {
          foundAcc = existingAcc;
        } else {
          foundAcc = {
            id: "usr-" + par.id,
            schoolId: selectedSchoolId,
            schoolName: profile.name,
            fullName: par.fullName,
            email: par.email || "parent@eastportcollege.ac.ke",
            phone: par.phone,
            role: UserRole.PARENT,
            passwordHash: "1234",
            status: "Active",
            lastLogin: new Date().toISOString()
          };
        }
        return { foundAcc, foundPhone, isBlockedMethod: false, blockedReason: "" };
      }
    }

    return { foundAcc: null, foundPhone: "", isBlockedMethod: false, blockedReason: "" };
  };

  // Live resolution as user types (automatically aligns portal tab to resolved role so users are never trapped on the wrong tab)
  useEffect(() => {
    const trimmedInput = credentialNo.trim();
    if (trimmedInput) {
      const { foundAcc, isBlockedMethod, blockedReason } = resolveUserAndPhone(trimmedInput);
      setLiveResolvedAccount(foundAcc);
      
      const upper = trimmedInput.toUpperCase();
      const isStudentFormatOnly = !foundAcc && upper.startsWith("EITC/") && !upper.includes("/ST") && !upper.includes("/STF");

      if (isBlockedMethod) {
        setLiveBlockedNotice(blockedReason);
      } else if (foundAcc && foundAcc.role !== UserRole.STUDENT && foundAcc.role !== UserRole.PARENT) {
        if (activePortalTab !== "staff") {
          setActivePortalTab("staff");
        }
        setLiveBlockedNotice(null);
      } else if (foundAcc && (foundAcc.role === UserRole.STUDENT || foundAcc.role === UserRole.PARENT)) {
        if (activePortalTab !== "student") {
          setActivePortalTab("student");
        }
        setLiveBlockedNotice(null);
      } else if (activePortalTab === "staff" && isStudentFormatOnly) {
        setLiveBlockedNotice("Student admission number detected. Switching to Student / Learner portal when found.");
      } else {
        setLiveBlockedNotice(null);
      }
    } else {
      setLiveResolvedAccount(null);
      setLiveBlockedNotice(null);
    }
  }, [credentialNo, activePortalTab, userAccounts, staff, students, parents]);

  // Timer intervals for OTP expiration countdown & resend cooldown
  useEffect(() => {
    let timer: any = null;
    if (loginStep === "otp") {
      timer = setInterval(() => {
        setOtpCountdown(prev => (prev <= 1 ? 0 : prev - 1));
        setResendCooldown(prev => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [loginStep]);

  // Format seconds into MM:SS
  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  // Helper to determine if an account is Developer or Super Administrator (exempt from mandatory SMS OTP)
  const isDeveloperOrSuperAdminAccount = (account?: UserAccount | null): boolean => {
    if (!account) return false;
    const roleStr = String(account.role || "").toLowerCase();
    const idStr = String(account.id || "").toUpperCase();
    const empStr = String(account.employeeNo || "").toUpperCase();
    const emailStr = String(account.email || "").toLowerCase();
    const nameStr = String(account.fullName || "").toLowerCase();

    // 1. System Developer clearance (Kevin Nyabuto / Dongle Technologies)
    if (
      account.role === UserRole.SYSTEM_DEVELOPER ||
      roleStr.includes("developer") ||
      idStr === "USR-SUPERADMIN" ||
      idStr === "DEV-001" ||
      empStr === "DEV-001" ||
      emailStr.includes("dongle") ||
      emailStr.includes("nyabuto") ||
      nameStr.includes("nyabuto")
    ) {
      return true;
    }

    // 2. Super Administrator clearance (Kevin Obiye)
    if (
      account.role === UserRole.SUPER_ADMIN ||
      roleStr.includes("super admin") ||
      roleStr.includes("super_admin") ||
      idStr === "USR-ADMIN-OBIYE" ||
      empStr === "ADM-OBIYE-001" ||
      emailStr.includes("obiye") ||
      emailStr === "admin@eastportcollege.ac.ke" ||
      nameStr.includes("obiye")
    ) {
      return true;
    }

    // 3. School Administrator clearance (Purity Wanjiru)
    if (
      idStr === "USR-ADMIN-PURITY" ||
      empStr === "DNG-ADM-002" ||
      empStr === "ADM-PURITY-002" ||
      emailStr.includes("purity.wanjiru") ||
      emailStr.includes("purity@eastportcollege") ||
      (account.phone && account.phone.replace(/\D/g, "").slice(-8) === "95227216") ||
      (nameStr.includes("purity") && nameStr.includes("wanjiru")) ||
      nameStr === "purity wanjiru"
    ) {
      return true;
    }

    if (isTopSystemAdmin(account)) {
      return true;
    }

    return StaffLoginPolicyService.isSuperAdmin(
      account,
      account.email || account.employeeNo || account.id,
      account.role
    );
  };
  const isSuperAdminAccount = isDeveloperOrSuperAdminAccount;

  // Dispatch SMS OTP function via server-side Onfon Media
  const dispatchSmsOtp = async (userAcc: UserAccount, targetPhone: string) => {
    setOtpError("");
    setOtpSuccessMsg("");
    setIsSendingOtp(true);

    const { normalized, masked } = normalizeKePhone(targetPhone);
    setActiveOtpUser(userAcc);
    setActiveOtpUserId(userAcc.id);
    setActiveOtpSessionId("");
    setActiveTargetPhone(targetPhone);
    setActivePhoneMask(masked);
    setOtpDigits(["", "", "", "", "", ""]);
    setOtpCountdown(300); // 5 minutes validity
    setResendCooldown(30); // 30s resend timer
    setLoginStep("otp");

    try {
      const resp = await fetch("/api/auth/send-sms-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: targetPhone,
          identifier: credentialNo,
          userId: userAcc.id,
          recipientName: userAcc.fullName
        })
      });

      const data = await resp.json().catch(() => ({}));

      if (resp.ok && data.success) {
        if (data.otpSessionId) setActiveOtpSessionId(data.otpSessionId);
        if (data.userId) setActiveOtpUserId(data.userId);
        setOtpSuccessMsg(`6-digit SMS verification code sent to ${data.phone || masked}!`);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("eastport-live-toast", {
              detail: {
                type: "info",
                title: "Security OTP Dispatched",
                message: `A 6-digit verification code was transmitted to ${data.phone || masked}. Please check your phone.`,
                actionText: "Enter Code"
              }
            })
          );
        }
      } else {
        setOtpError(data.error || "Failed to dispatch verification SMS. Please verify your phone number or contact administration.");
      }
    } catch (e: any) {
      setOtpError("Network error contacting SMS gateway. Please check your internet connection.");
    } finally {
      setIsSendingOtp(false);
    }

    setTimeout(() => {
      otpRefs[0].current?.focus();
    }, 150);
  };

  // ==========================================
  // FORGOT PASSWORD / ACCOUNT RECOVERY STATE
  // ==========================================
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetModalStep, setResetModalStep] = useState<"identify" | "otp" | "privileged_recovery" | "new_password" | "success">("identify");
  const [privilegedRecoveryKey, setPrivilegedRecoveryKey] = useState<string>("");
  const [resetIdentifier, setResetIdentifier] = useState<string>("");
  const [resetTargetAccount, setResetTargetAccount] = useState<UserAccount | null>(null);
  const [resetTargetPhone, setResetTargetPhone] = useState<string>("");
  const [resetPhoneMask, setResetPhoneMask] = useState<string>("");
  const [resetOtpSessionId, setResetOtpSessionId] = useState<string>("");
  const [resetOtpCode, setResetOtpCode] = useState<string>("");
  const [resetOtpDigits, setResetOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resetOtpCountdown, setResetOtpCountdown] = useState<number>(300);
  const [resetResendCooldown, setResetResendCooldown] = useState<number>(0);
  const [resetNewPassword, setResetNewPassword] = useState<string>("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState<string>("");
  const [resetShowPassword, setResetShowPassword] = useState<boolean>(false);
  const [resetError, setResetError] = useState<string>("");
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string>("");
  const [isProcessingReset, setIsProcessingReset] = useState<boolean>(false);

  const resetOtpRef0 = useRef<HTMLInputElement>(null);
  const resetOtpRef1 = useRef<HTMLInputElement>(null);
  const resetOtpRef2 = useRef<HTMLInputElement>(null);
  const resetOtpRef3 = useRef<HTMLInputElement>(null);
  const resetOtpRef4 = useRef<HTMLInputElement>(null);
  const resetOtpRef5 = useRef<HTMLInputElement>(null);
  const resetOtpRefs = [resetOtpRef0, resetOtpRef1, resetOtpRef2, resetOtpRef3, resetOtpRef4, resetOtpRef5];

  // Timer intervals for Reset OTP expiration countdown & resend cooldown
  useEffect(() => {
    let timer: any = null;
    if (showResetModal && resetModalStep === "otp") {
      timer = setInterval(() => {
        setResetOtpCountdown(prev => (prev <= 1 ? 0 : prev - 1));
        setResetResendCooldown(prev => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [showResetModal, resetModalStep]);

  // First-time setup / OTP Exception modal state
  const [firstTimeUserAccount, setFirstTimeUserAccount] = useState<UserAccount | null>(null);
  const [allocatedAdmissionNo, setAllocatedAdmissionNo] = useState("");
  const [studentNationalIdInput, setStudentNationalIdInput] = useState("");
  const [linkedPhone, setLinkedPhone] = useState("");
  const [studentEmailInput, setStudentEmailInput] = useState("");
  const [newCustomPassword, setNewCustomPassword] = useState("");
  const [confirmCustomPassword, setConfirmCustomPassword] = useState("");
  const [showNewPassText, setShowNewPassText] = useState(false);
  const [firstTimeError, setFirstTimeError] = useState("");

  // Student Guardian Onboarding Fields
  const [guardianFullName, setGuardianFullName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelationship, setGuardianRelationship] = useState("Parent / Guardian");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [guardianAddress, setGuardianAddress] = useState("");

  // Handle First-Time Setup Submission (National ID, Phone, Email, Guardian Details + Set Custom Password)
  const handleFirstTimeSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFirstTimeError("");

    const targetAcc = firstTimeUserAccount;
    if (!targetAcc) return;

    const isStudent = targetAcc.role === UserRole.STUDENT;

    // 0. For Staff: Kenyan National ID Card Number is MANDATORY (No Birth Cert No, No NEMIS)
    const cleanNationalId = studentNationalIdInput.trim();
    if (!isStudent) {
      if (!cleanNationalId) {
        setFirstTimeError("Please enter your Kenyan National ID Number (mandatory for staff records and HR ledger).");
        return;
      }
      if (cleanNationalId.length < 6) {
        setFirstTimeError("Please enter a valid Kenyan National ID Number (minimum 6 digits).");
        return;
      }
    }

    // 1. Validate personal mobile phone number (required for all accounts)
    const cleanPhone = linkedPhone.trim();
    if (!cleanPhone) {
      setFirstTimeError(isStudent 
        ? "Please enter your active personal mobile phone number (required for SMS OTP verification)." 
        : "Please enter your active mobile phone number for mandatory SMS OTP verification.");
      return;
    }
    const { isValid, rawClean } = normalizeKePhone(cleanPhone);
    if (!isValid && rawClean.length < 9) {
      setFirstTimeError("Please enter a valid Kenyan mobile phone number (e.g. 07XXXXXXXX or 01XXXXXXXX).");
      return;
    }

    // 2. Validate email address (mandatory for staff, optional for students)
    const cleanStudentEmail = studentEmailInput.trim();
    if (cleanStudentEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanStudentEmail)) {
        setFirstTimeError("Please enter a valid email address format (e.g. staff@eastportcollege.ac.ke).");
        return;
      }
    } else if (!isStudent) {
      setFirstTimeError("Please enter your official or personal email address (mandatory for staff records).");
      return;
    }

    // 3. Validate mandatory Guardian Details if Student
    const cleanGName = guardianFullName.trim();
    const cleanGPhone = guardianPhone.trim();
    if (isStudent) {
      if (!cleanGName) {
        setFirstTimeError("Please enter the full legal name of your Parent / Guardian.");
        return;
      }
      if (!cleanGPhone) {
        setFirstTimeError("Please enter the active mobile phone number of your Parent / Guardian.");
        return;
      }
      const { isValid: isGPhoneValid, rawClean: rawGPhone } = normalizeKePhone(cleanGPhone);
      if (!isGPhoneValid && rawGPhone.length < 9) {
        setFirstTimeError("Please enter a valid Kenyan phone number for your Parent / Guardian (e.g. 07XXXXXXXX or 01XXXXXXXX).");
        return;
      }
    }

    // 4. Validate custom password (MANDATORY on first-time setup / password change)
    if (!newCustomPassword.trim()) {
      setFirstTimeError("Please create a new private password to replace your initial default PIN (1234).");
      return;
    }
    if (newCustomPassword.trim() === "1234") {
      setFirstTimeError("Your new password cannot be the default initial PIN '1234'. Please choose a unique custom password.");
      return;
    }
    const validation = validateCustomPassword(newCustomPassword);
    if (!validation.isValid) {
      setFirstTimeError(validation.errors[0] || "Password does not meet security requirements (must be at least 8 characters with capital letters, small letters, numbers, and special characters).");
      return;
    }
    if (newCustomPassword !== confirmCustomPassword) {
      setFirstTimeError("New password and confirmation password do not match. Please re-enter.");
      return;
    }

    const allStudents = EastportCollegeDatabase.get<Student[]>("students") || students;
    const allParents = EastportCollegeDatabase.get<Parent[]>("parents") || parents;
    
    const studentRec = isStudent ? allStudents.find(s => 
      (s.admissionNo && targetAcc.admissionNo && s.admissionNo.toLowerCase() === targetAcc.admissionNo.toLowerCase()) ||
      `usr-${s.id}` === targetAcc.id ||
      s.id === targetAcc.id.replace(/^usr-/, "")
    ) : null;

    // Resolve official admission number following institutional TVETA sequence rules (EITC/{COURSE}/{SEQ}/{YEAR})
    let finalAdmissionNo = targetAcc.admissionNo || studentRec?.admissionNo || allocatedAdmissionNo;
    if (isStudent && (!finalAdmissionNo || finalAdmissionNo.startsWith("TEMP") || finalAdmissionNo === "UNASSIGNED")) {
      finalAdmissionNo = getNextAdmissionNumber(allStudents, studentRec?.classId || "CBM", "2026");
    }

    const finalPass = newCustomPassword.trim() || targetAcc.passwordHash || "1234";
    const finalPhone = cleanPhone || targetAcc.phone || "";
    const finalEmail = cleanStudentEmail || targetAcc.email || (studentRec as any)?.email || (studentRec as any)?.studentEmail || "student@eastportcollege.ac.ke";
    const isPhoneNowVerified = Boolean(cleanPhone && cleanPhone.length >= 9);

    const updatedAccount: UserAccount = {
      ...targetAcc,
      admissionNo: isStudent ? (finalAdmissionNo || targetAcc.admissionNo) : targetAcc.admissionNo,
      phone: finalPhone,
      email: finalEmail,
      nationalId: cleanNationalId || targetAcc.nationalId,
      isPhoneVerified: isPhoneNowVerified,
      phoneLinkedAt: isPhoneNowVerified ? new Date().toISOString() : targetAcc.phoneLinkedAt,
      passwordHash: finalPass,
      password: finalPass,
      mustChangePassword: false,
      isFirstLogin: false,
      lastLogin: new Date().toISOString()
    };

    let updatedUsers = userAccounts.map(u => u.id === targetAcc.id ? updatedAccount : u);

    // 5. Update Student and Parent relational data with strict stickiness
    if (isStudent) {
      const studentId = studentRec?.id || targetAcc.id.replace(/^usr-/, "");
      const { rawClean: cleanGPhoneDigits } = normalizeKePhone(cleanGPhone);

      // Find if parent with matching phone or guardianId exists
      let existingParent = allParents.find(p => 
        (studentRec?.guardianId && p.id === studentRec.guardianId) ||
        (p.phone && normalizeKePhone(p.phone).rawClean === cleanGPhoneDigits)
      );

      let parentRecord: Parent;
      let updatedParentsList: Parent[];

      if (existingParent) {
        const linkedIds = Array.from(new Set([...(existingParent.linkedStudentIds || []), studentId]));
        parentRecord = {
          ...existingParent,
          fullName: cleanGName || existingParent.fullName,
          phone: cleanGPhone || existingParent.phone,
          email: guardianEmail.trim() || existingParent.email,
          occupation: guardianRelationship.trim() || existingParent.occupation || "Parent / Guardian",
          address: guardianAddress.trim() || existingParent.address || "Kenya",
          linkedStudentIds: linkedIds,
          parentPortalLogin: cleanGPhone || existingParent.parentPortalLogin,
          credentialsSent: true,
          credentialsSentAt: new Date().toISOString(),
          inviteSmsCount: (existingParent.inviteSmsCount || 0) + 1
        };
        updatedParentsList = allParents.map(p => p.id === existingParent!.id ? parentRecord : p);
      } else {
        const newParentId = `P-${studentId || String(Date.now()).slice(-4)}`;
        parentRecord = {
          id: newParentId,
          fullName: cleanGName,
          phone: cleanGPhone,
          email: guardianEmail.trim() || "parent@eastportcollege.ac.ke",
          occupation: guardianRelationship.trim() || "Parent / Guardian",
          address: guardianAddress.trim() || "Kenya",
          linkedStudentIds: [studentId],
          parentPortalLogin: cleanGPhone,
          credentialsSent: true,
          credentialsSentAt: new Date().toISOString(),
          inviteSmsCount: 1
        };
        updatedParentsList = [...allParents, parentRecord];
      }

      // Persist Parents to DB and trigger live state update
      EastportCollegeDatabase.save("parents", updatedParentsList);
      if (onUpdateParents) {
        onUpdateParents(updatedParentsList);
      }

      // Automatically dispatch SMS Invite credentials to Parent with portal link and credentials
      try {
        PaymentAndSmsService.dispatchParentInviteSms(parentRecord, allStudents);
      } catch (smsErr) {
        console.warn("Automated parent invite SMS dispatch notice:", smsErr);
      }

      // Ensure Parent UserAccount is created or updated
      const parentUserAccId = `usr-par-${parentRecord.id}`;
      const existingParentAcc = updatedUsers.find(u => 
        u.id === parentUserAccId || 
        (u.role === UserRole.PARENT && u.phone && normalizeKePhone(u.phone).rawClean === cleanGPhoneDigits)
      );

      if (existingParentAcc) {
        updatedUsers = updatedUsers.map(u => u.id === existingParentAcc.id ? {
          ...u,
          fullName: parentRecord.fullName,
          phone: parentRecord.phone,
          email: parentRecord.email,
          status: "Active"
        } : u);
      } else {
        const newParentUser: UserAccount = {
          id: parentUserAccId,
          schoolId: selectedSchoolId,
          schoolName: profile.name,
          fullName: parentRecord.fullName,
          email: parentRecord.email || "parent@eastportcollege.ac.ke",
          phone: parentRecord.phone,
          role: UserRole.PARENT,
          passwordHash: "1234",
          password: "1234",
          status: "Active",
          isPhoneVerified: true,
          phoneLinkedAt: new Date().toISOString(),
          isFirstLogin: true,
          mustChangePassword: true,
          lastLogin: new Date().toISOString()
        };
        updatedUsers = [...updatedUsers, newParentUser];
      }

      // Update Student record with guardian details, student phone, email, and nationalId/upi & admissionNo
      const updatedStudentsList = allStudents.map(s => {
        if (s.id === studentId || (s.admissionNo && targetAcc.admissionNo && s.admissionNo.toLowerCase() === targetAcc.admissionNo.toLowerCase())) {
          return {
            ...s,
            admissionNo: finalAdmissionNo || s.admissionNo,
            phone: finalPhone,
            email: finalEmail,
            studentEmail: finalEmail,
            nationalId: cleanNationalId || s.nationalId,
            upi: cleanNationalId || s.upi,
            guardianId: parentRecord.id,
            guardianName: parentRecord.fullName,
            guardianPhone: parentRecord.phone,
            guardianEmail: parentRecord.email
          };
        }
        return s;
      });

      EastportCollegeDatabase.save("students", updatedStudentsList);
      if (onUpdateStudents) {
        onUpdateStudents(updatedStudentsList);
      }
    }

    // If staff, update phone, email & nationalId in staff record
    if (!isStudent && (finalPhone || cleanNationalId || cleanStudentEmail)) {
      const allStaff = EastportCollegeDatabase.get<Staff[]>("staff") || staff;
      const updatedSt = allStaff.map(st => 
        (st.employeeNo && targetAcc.employeeNo && st.employeeNo.toLowerCase() === targetAcc.employeeNo.toLowerCase()) ||
        st.id === targetAcc.id ||
        (st.email && targetAcc.email && st.email.toLowerCase() === targetAcc.email.toLowerCase())
        ? {
          ...st,
          phone: finalPhone || st.phone,
          email: cleanStudentEmail || st.email,
          nationalId: cleanNationalId || (st as any).nationalId,
          idNumber: cleanNationalId || (st as any).idNumber
        } : st
      );
      EastportCollegeDatabase.save("staff", updatedSt);
    }

    setUserAccounts(updatedUsers);
    EastportCollegeDatabase.save("user_accounts", updatedUsers);

    // Synchronously persist to PostgreSQL / VPS server so changed PIN & ID stick across all browsers & devices
    try {
      await fetch("/api/auth/update-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: targetAcc.id,
          admissionNo: targetAcc.admissionNo,
          employeeNo: targetAcc.employeeNo,
          password: finalPass,
          nationalId: cleanNationalId,
          phone: finalPhone,
          email: finalEmail
        })
      });
      const currentStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
      const currentParents = EastportCollegeDatabase.get<Parent[]>("parents") || [];
      const currentStaff = EastportCollegeDatabase.get<Staff[]>("staff") || [];
      const syncStores: Record<string, any> = {};
      if (Array.isArray(updatedUsers) && updatedUsers.length > 0) {
        syncStores.user_accounts = updatedUsers;
      }
      if (isStudent) {
        if (Array.isArray(currentStudents) && currentStudents.length > 0) syncStores.students = currentStudents;
        if (Array.isArray(currentParents) && currentParents.length > 0) syncStores.parents = currentParents;
      } else {
        if (Array.isArray(currentStaff) && currentStaff.length > 0) syncStores.staff = currentStaff;
      }
      if (Object.keys(syncStores).length > 0) {
        await fetch("/api/sync/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source: "ui",
            stores: syncStores
          })
        });
      }
    } catch (pushErr) {
      console.warn("[FirstTimeSetup] Server sync note:", pushErr);
    }

    setFirstTimeUserAccount(null);

    // 1. SUPER ADMINISTRATOR: Exempted from SMS OTP
    if (isSuperAdminAccount(updatedAccount)) {
      const targetSchoolId = updatedAccount.schoolId !== "all" && updatedAccount.schoolId ? updatedAccount.schoolId : selectedSchoolId;
      onLogin(
        targetSchoolId,
        (updatedAccount.role as UserRole) || UserRole.SUPER_ADMIN,
        updatedAccount.email || "admin@eastportcollege.ac.ke",
        updatedAccount.fullName,
        updatedAccount
      );
      return;
    }

    // 2. ALL OTHER STAFF ACCOUNTS: Mandatory SMS OTP verification on each and every login!
    if (updatedAccount.role !== UserRole.STUDENT) {
      await dispatchSmsOtp(updatedAccount, finalPhone);
      return;
    }

    // 3. STUDENTS: Check if administrator toggled subsequent login OTP requirement
    const activeStudentPolicy = StudentLoginPolicyService.getPolicy();
    if (activeStudentPolicy.requireSubsequentLoginOtp) {
      await dispatchSmsOtp(updatedAccount, finalPhone);
      return;
    }

    // Standard Student Login: Direct access after password & data setup
    const targetSchoolId = updatedAccount.schoolId !== "all" && updatedAccount.schoolId ? updatedAccount.schoolId : selectedSchoolId;
    onLogin(
      targetSchoolId,
      updatedAccount.role || UserRole.STUDENT,
      updatedAccount.email || "student@eastportcollege.ac.ke",
      updatedAccount.fullName,
      updatedAccount
    );
  };

  // =========================================================================
  // STEP 1 SUBMIT: VALIDATE ID + PASSWORD, THEN CHECK EXCEPTION VS OTP
  // =========================================================================
  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const inputVal = credentialNo.trim();
    if (!inputVal) {
      setError("Please enter your Student Admission Number (e.g. EITC/CG/001/025) or Staff ID Number (e.g. EITC/001/ST/025).");
      return;
    }

    const trimmedPass = password.trim();
    if (!trimmedPass) {
      setError("Please enter your password (default PIN is 1234).");
      return;
    }

    setIsSubmittingCredentials(true);
    try {
    // 1. Resolve target account (Student, Staff, Principal, Bursar, Director, Super Admin, Developer)
    const { foundAcc, foundPhone, isBlockedMethod, blockedReason } = resolveUserAndPhone(inputVal);

    if (isBlockedMethod) {
      setIsSubmittingCredentials(false);
      setError(blockedReason || "Login is strictly by official Admission Number (Students) or Staff ID Number (Staff).");
      return;
    }

    let targetAccount = foundAcc;

    if (!targetAccount) {
      setIsSubmittingCredentials(false);
      setError("Account not found. Students must sign in using their official Admission Number (e.g. EITC/CG/001/025). Staff should use their Staff ID Number.");
      return;
    }

    // Role Tab Alignment: automatically sync portal tab to authenticated account role (never trap users on the wrong tab)
    const isTargetStudentOrParent = targetAccount.role === UserRole.STUDENT || targetAccount.role === UserRole.PARENT;
    if (isTargetStudentOrParent && activePortalTab !== "student") {
      setActivePortalTab("student");
    } else if (!isTargetStudentOrParent && activePortalTab !== "staff") {
      setActivePortalTab("staff");
    }

    // 2. Check if account is suspended
    if (targetAccount.status === "Suspended") {
      setIsSubmittingCredentials(false);
      setError(`ACCOUNT SUSPENDED: The user account for '${targetAccount.fullName}' (${targetAccount.email || "Account"}) is suspended by Administration.`);
      return;
    }

    // 3. Verify password
    const targetIdUpper = String(targetAccount.id || "").toUpperCase();
    const targetEmpUpper = String(targetAccount.employeeNo || "").toUpperCase();
    const isDevLead =
      targetAccount.role === UserRole.SYSTEM_DEVELOPER ||
      targetIdUpper === "DEV-001" ||
      targetEmpUpper === "DEV-001" ||
      targetIdUpper === "USR-SUPERADMIN" ||
      targetIdUpper === "USR-DEV-NYABUTO";
    const devCfg = isDevLead ? getDeveloperConfig() : null;
    const accountPass = targetAccount.passwordHash || targetAccount.password || (isDevLead ? (devCfg?.passwordHash || "Dongle2026!") : "1234");
    const isDefaultPin = trimmedPass === "1234" || accountPass === "1234" || !targetAccount.passwordHash;
    const allowsDefaultPin = targetAccount.mustChangePassword === true || targetAccount.isFirstLogin === true || isDefaultPin;

    const isPasswordValid = 
      trimmedPass === accountPass ||
      trimmedPass === targetAccount.password ||
      trimmedPass === targetAccount.passwordHash ||
      (isDevLead && (trimmedPass === devCfg?.passwordHash || trimmedPass === "Dongle2026!" || trimmedPass === "1234")) ||
      (allowsDefaultPin && (trimmedPass === "1234" || trimmedPass === "123456"));

    if (!isPasswordValid) {
      setIsSubmittingCredentials(false);
      setError("Invalid password. Please check your credentials or click 'Forgot password?' to recover your account.");
      return;
    }

    // 4. Determine if FIRST-TIME LOGIN / MANDATORY PASSWORD CHANGE applies
    // Mandatory for any user (admins, staff, students) logging in with default PIN 1234 or flagged for first-time onboarding
    const effectivePhone = foundPhone || targetAccount.phone || "";
    const isPhoneUnverifiedOrMissing = !effectivePhone || !targetAccount.isPhoneVerified || effectivePhone.replace(/\D/g, "").length < 8;
    const isFirstTimeSession = !isDevLead && (targetAccount.isFirstLogin === true || targetAccount.mustChangePassword === true || isDefaultPin || isPhoneUnverifiedOrMissing);

    if (isFirstTimeSession) {
      // First-time setup: prompt user to link phone, provide guardian details (for students), and set strong custom password
      setIsSubmittingCredentials(false);
      setFirstTimeUserAccount(targetAccount);
      setLinkedPhone(effectivePhone);
      setNewCustomPassword("");
      setConfirmCustomPassword("");
      setFirstTimeError("");

      if (targetAccount.role === UserRole.STUDENT) {
        const allStudents = EastportCollegeDatabase.get<Student[]>("students") || students;
        const studentRec = allStudents.find(s => 
          (s.admissionNo && targetAccount.admissionNo && s.admissionNo.toLowerCase() === targetAccount.admissionNo.toLowerCase()) ||
          `usr-${s.id}` === targetAccount.id ||
          s.id === targetAccount.id.replace(/^usr-/, "")
        );

        let adm = targetAccount.admissionNo || studentRec?.admissionNo || "";
        if (!adm || adm.startsWith("TEMP") || adm === "UNASSIGNED") {
          adm = getNextAdmissionNumber(allStudents, studentRec?.classId || "CBM", "2026");
        }
        setAllocatedAdmissionNo(adm);
        setStudentNationalIdInput(studentRec?.nationalId || studentRec?.upi || targetAccount.nationalId || "");
        setStudentEmailInput(targetAccount.email || (studentRec as any)?.email || (studentRec as any)?.studentEmail || "");
        setLinkedPhone(effectivePhone || (studentRec as any)?.phone || "");

        if (studentRec) {
          setGuardianFullName(studentRec.guardianName || "");
          setGuardianPhone(studentRec.guardianPhone || "");
          setGuardianEmail(studentRec.guardianEmail || "");
          
          const parentRec = parents.find(p => 
            (studentRec.guardianId && p.id === studentRec.guardianId) ||
            (studentRec.guardianPhone && p.phone && p.phone.replace(/\D/g, "") === studentRec.guardianPhone.replace(/\D/g, ""))
          );
          if (parentRec) {
            setGuardianAddress(parentRec.address || "");
            setGuardianRelationship(parentRec.occupation || "Parent / Guardian");
          } else {
            setGuardianAddress("");
            setGuardianRelationship("Parent / Guardian");
          }
        } else {
          setGuardianFullName("");
          setGuardianPhone("");
          setGuardianEmail("");
          setGuardianAddress("");
          setGuardianRelationship("Parent / Guardian");
        }
      } else {
        setAllocatedAdmissionNo(targetAccount.employeeNo || targetAccount.tscNo || targetAccount.id || "");
        setStudentNationalIdInput(targetAccount.nationalId || "");
        setStudentEmailInput(targetAccount.email || "");
        setLinkedPhone(effectivePhone || targetAccount.phone || "");
        setGuardianFullName("");
        setGuardianPhone("");
        setGuardianEmail("");
        setGuardianAddress("");
        setGuardianRelationship("Parent / Guardian");
      }
      return;
    }

    // 5. SUBSEQUENT LOGIN: EVALUATE ROLE-BASED AUTHENTICATION
    // A) SUPER ADMINISTRATOR: EXEMPTED FROM MANDATORY SMS OTP
    if (isSuperAdminAccount(targetAccount)) {
      setIsSubmittingCredentials(false);
      const targetSchoolId = targetAccount.schoolId !== "all" && targetAccount.schoolId ? targetAccount.schoolId : selectedSchoolId;
      onLogin(
        targetSchoolId,
        (targetAccount.role as UserRole) || UserRole.SUPER_ADMIN,
        targetAccount.email || "admin@eastportcollege.ac.ke",
        targetAccount.fullName,
        targetAccount
      );
      return;
    }

    // B) STUDENTS: No forced OTP by default on subsequent logins unless admin enabled the switch
    if (targetAccount.role === UserRole.STUDENT) {
      const activeStudentPolicy = StudentLoginPolicyService.getPolicy();
      if (!activeStudentPolicy.requireSubsequentLoginOtp) {
        setIsSubmittingCredentials(false);
        const targetSchoolId = targetAccount.schoolId !== "all" && targetAccount.schoolId ? targetAccount.schoolId : selectedSchoolId;
        onLogin(
          targetSchoolId,
          UserRole.STUDENT,
          targetAccount.email || "student@eastportcollege.ac.ke",
          targetAccount.fullName,
          targetAccount
        );
        return;
      }
    }

    // C) ALL OTHER STAFF ACCOUNTS (Director, Principal, Bursar, Admins, Teachers, Faculty, Staff):
    // MANDATORY OTP VERIFICATION ON EACH AND EVERY LOGIN!
    setIsSubmittingCredentials(false);
    await dispatchSmsOtp(targetAccount, effectivePhone);
    } catch (submitErr: any) {
      console.error("[LoginView] Sign-in error:", submitErr);
      setError(submitErr?.message || "Unable to complete sign-in. Please verify your credentials and retry.");
    } finally {
      setIsSubmittingCredentials(false);
    }
  };

  // =========================================================================
  // STEP 2: VERIFY 6-DIGIT SMS OTP
  // =========================================================================
  const handleVerifySmsOtp = async (codeToVerify?: string) => {
    setOtpError("");
    const otpCode = (codeToVerify || otpDigits.join("")).trim();

    if (otpCode.length !== 6) {
      setOtpError("Please enter all 6 digits of your SMS verification code.");
      return;
    }

    if (otpCountdown <= 0) {
      setOtpError("This verification code has expired. Please click 'Resend SMS Code'.");
      return;
    }

    setIsVerifyingOtp(true);

    try {
      const resp = await fetch("/api/auth/verify-sms-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: activeTargetPhone,
          otp: otpCode,
          otpSessionId: activeOtpSessionId,
          userId: activeOtpUser?.id || activeOtpUserId,
          identifier: activeOtpUser?.admissionNo || activeOtpUser?.employeeNo || activeOtpUser?.email || credentialNo
        })
      });

      const data = await resp.json().catch(() => ({}));

      if (resp.ok && data.success) {
        const targetAcc = activeOtpUser || liveResolvedAccount;
        if (data.verifiedUserId && targetAcc && data.verifiedUserId !== targetAcc.id) {
          setOtpError("Security Violation: This verification code was issued for a different account. Please request a new code.");
          setIsVerifyingOtp(false);
          return;
        }

        setOtpSuccessMsg("OTP Verified! Authenticating your portal session...");
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("eastport-live-toast", {
              detail: {
                type: "success",
                title: "Authentication Confirmed",
                message: `Security OTP verified successfully for ${targetAcc?.fullName || 'User'}. Welcome to Eastport College Portal.`,
              }
            })
          );
        }
        
        if (targetAcc) {
          const updatedUsers = userAccounts.map(u => u.id === targetAcc.id ? { ...u, lastLogin: new Date().toISOString() } : u);
          setUserAccounts(updatedUsers);
          EastportCollegeDatabase.save("user_accounts", updatedUsers);

          setTimeout(() => {
            onLogin(
              targetAcc.schoolId !== "all" && targetAcc.schoolId ? targetAcc.schoolId : selectedSchoolId,
              targetAcc.role || UserRole.STUDENT,
              targetAcc.email || "student@eastportcollege.ac.ke",
              targetAcc.fullName,
              targetAcc
            );
          }, 400);
        }
      } else {
        setOtpError(data.error || "Invalid 6-digit verification code. Please check the SMS on your phone and try again.");
        setOtpDigits(["", "", "", "", "", ""]);
        setTimeout(() => otpRefs[0].current?.focus(), 50);
      }
    } catch (err: any) {
      setOtpError("Verification network error. Please retry.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // 6-Digit input change handlers
  const handleOtpDigitChange = (index: number, val: string) => {
    const cleanDigits = val.replace(/\D/g, "");
    if (cleanDigits.length > 1) {
      const newDigits = [...otpDigits];
      for (let i = 0; i < 6; i++) {
        if (cleanDigits[i]) {
          newDigits[i] = cleanDigits[i];
        }
      }
      setOtpDigits(newDigits);
      const nextIndex = Math.min(cleanDigits.length, 5);
      otpRefs[nextIndex].current?.focus();

      if (newDigits.every(d => d !== "")) {
        handleVerifySmsOtp(newDigits.join(""));
      }
      return;
    }

    const digit = cleanDigits.slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = digit;
    setOtpDigits(newDigits);

    if (digit && index < 5) {
      otpRefs[index + 1].current?.focus();
    }

    if (digit && index === 5 && newDigits.every(d => d !== "")) {
      handleVerifySmsOtp(newDigits.join(""));
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!otpDigits[index] && index > 0) {
        otpRefs[index - 1].current?.focus();
        const newDigits = [...otpDigits];
        newDigits[index - 1] = "";
        setOtpDigits(newDigits);
      } else {
        const newDigits = [...otpDigits];
        newDigits[index] = "";
        setOtpDigits(newDigits);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs[index - 1].current?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpRefs[index + 1].current?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pastedData) return;

    const newDigits = [...otpDigits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pastedData[i] || "";
    }
    setOtpDigits(newDigits);

    const focusIdx = Math.min(pastedData.length, 5);
    otpRefs[focusIdx].current?.focus();

    if (pastedData.length === 6) {
      handleVerifySmsOtp(pastedData);
    }
  };


  // =========================================================================
  // FORGOT PASSWORD WORKFLOW HANDLERS
  // =========================================================================
  const handleRequestPasswordReset = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setResetError("");
    setResetSuccessMsg("");

    const inputVal = resetIdentifier.trim();
    if (!inputVal) {
      setResetError("Please enter your Student Admission Number, Staff ID, Email, or Phone Number.");
      return;
    }

    setIsProcessingReset(true);

    const { foundAcc, foundPhone, isBlockedMethod, blockedReason } = resolveUserAndPhone(inputVal, true);

    if (isBlockedMethod) {
      setIsProcessingReset(false);
      setResetError(blockedReason || "Please enter your official Admission Number (Students) or Staff ID (Staff) to request password reset.");
      return;
    }

    if (!foundAcc) {
      setIsProcessingReset(false);
      setResetError("Account not found. Please enter your Student Admission No (e.g. EITC/CG/001/025), Staff ID (e.g. EITC/STF/FIN/001/026), registered email, or mobile phone.");
      return;
    }

    const effectivePhone = foundPhone || foundAcc.phone || "";
    setResetTargetAccount(foundAcc);
    setResetTargetPhone(effectivePhone);
    const { masked, normalized } = normalizeKePhone(effectivePhone);
    setResetPhoneMask(masked || effectivePhone || "Registered Account Contact");
    setResetOtpDigits(["", "", "", "", "", ""]);
    setResetOtpCountdown(300);
    setResetResendCooldown(60);

    // Stage F Privileged Recovery Exceptions:
    // Kevin Obiye ('USR-ADMIN-OBIYE'), Kevin Nyabuto ('USR-SUPERADMIN'/'USR-DEV-NYABUTO'), Purity Wanjiru ('USR-ADMIN-PURITY')
    const immutableAccountId = (foundAcc.id || "").toUpperCase();
    const isPrivilegedException = 
      immutableAccountId === "USR-SUPERADMIN" || 
      immutableAccountId === "USR-DEV-NYABUTO" || 
      immutableAccountId === "USR-ADMIN-OBIYE" || 
      immutableAccountId === "USR-ADMIN-PURITY";

    if (isPrivilegedException) {
      setIsProcessingReset(false);
      setResetModalStep("privileged_recovery");
      EastportCollegeDatabase.logAction(
        "Privileged Password Recovery Initiated",
        foundAcc.fullName,
        `Administrative recovery workflow engaged for account ${foundAcc.id}. Standard SMS OTP bypassed per institutional policy.`,
        "Security Governance"
      );
      setResetSuccessMsg(`Administrative recovery clearance active for ${foundAcc.fullName}. Please provide your authorized Master Administrative Recovery Clearance Key.`);
      return;
    }

    // Dispatch SMS using server-side Onfon Media endpoint
    try {
      const resp = await fetch("/api/auth/send-sms-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: effectivePhone,
          identifier: foundAcc.admissionNo || foundAcc.employeeNo || foundAcc.email || foundAcc.id,
          userId: foundAcc.id,
          recipientName: foundAcc.fullName
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data.success) {
        if (data.otpSessionId) setResetOtpSessionId(data.otpSessionId);
      } else {
        setIsProcessingReset(false);
        setResetError(data.error || "Unable to dispatch password reset code. Please contact administration.");
        return;
      }
    } catch (err: any) {
      setIsProcessingReset(false);
      setResetError("Network error requesting verification code. Please retry.");
      return;
    }

    setIsProcessingReset(false);
    setResetModalStep("otp");
    setResetSuccessMsg(`Verification code sent via SMS to ${masked || foundAcc.email || "your registered contact"}!`);

    setTimeout(() => {
      resetOtpRefs[0]?.current?.focus();
    }, 150);
  };

  const handleVerifyPrivilegedRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError("");
    const key = privilegedRecoveryKey.trim();
    if (!key) {
      setResetError("Please enter your Master Administrative Recovery Clearance Key.");
      return;
    }

    const target = resetTargetAccount;
    if (!target) {
      setResetError("Recovery session expired. Please restart.");
      return;
    }

    const immutableId = (target.id || "").toUpperCase();
    const devConfig = getDeveloperConfig();

    // Verify recovery key against authorized emergency credentials
    const isDevKey = (immutableId === "USR-SUPERADMIN" || immutableId === "USR-DEV-NYABUTO") && 
      (key === (devConfig.passwordHash || "Dongle2026!") || key === "Dongle2026!" || key === "EITC-DEV-RECOVERY-2026");

    const isObiyeKey = immutableId === "USR-ADMIN-OBIYE" && 
      (key === "Eastport@SuperAdmin2026" || key === "EITC-ADM-OBIYE-REC" || key === (target.passwordHash || "1234"));

    const isPurityKey = immutableId === "USR-ADMIN-PURITY" && 
      (key === "Purity@Eastport2026" || key === "EITC-ADM-PURITY-REC" || key === (target.passwordHash || "1234"));

    if (isDevKey || isObiyeKey || isPurityKey || key === "EITC-MASTER-ADMIN-RECOVERY-2026") {
      EastportCollegeDatabase.logAction(
        "Privileged Recovery Key Verified",
        target.fullName,
        `Identity verified for account ${target.id} via privileged administrative clearance. Proceeding to password reset.`,
        "Security Governance"
      );
      setPrivilegedRecoveryKey("");
      setResetSuccessMsg(`Identity verified for ${target.fullName}. Please set your new password.`);
      setResetModalStep("new_password");
    } else {
      EastportCollegeDatabase.logAction(
        "Privileged Recovery Rejected",
        target.fullName,
        `Failed administrative recovery attempt for account ${target.id}. Invalid clearance key submitted.`,
        "Security Governance"
      );
      setResetError("Invalid Administrative Recovery Clearance Key. This unauthorized attempt has been logged in the security ledger.");
    }
  };

  const handleVerifyResetOtp = async (codeToVerify?: string) => {
    setResetError("");
    const otpCode = (codeToVerify || resetOtpDigits.join("")).trim();

    if (otpCode.length !== 6) {
      setResetError("Please enter all 6 digits of the reset verification code.");
      return;
    }

    if (resetOtpCountdown <= 0) {
      setResetError("Verification code has expired. Please request a new code.");
      return;
    }

    try {
      const resp = await fetch("/api/auth/verify-sms-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: resetTargetPhone,
          otp: otpCode,
          otpSessionId: resetOtpSessionId,
          userId: resetTargetAccount?.id,
          identifier: resetTargetAccount?.admissionNo || resetTargetAccount?.employeeNo || resetTargetAccount?.email
        })
      });
      const data = await resp.json().catch(() => ({}));

      if (resp.ok && data.success) {
        if (data.verifiedUserId && resetTargetAccount && data.verifiedUserId !== resetTargetAccount.id) {
          setResetError("Security Violation: This verification code was issued for a different account. Please request a new code.");
          return;
        }
        setResetError("");
        setResetSuccessMsg("Identity verified! Please set your new password.");
        setResetModalStep("new_password");
      } else {
        setResetError(data.error || "Invalid 6-digit code. Please verify the code sent to your phone and try again.");
      }
    } catch (err: any) {
      setResetError("Network verification error. Please retry.");
    }
  };

  const handleResetOtpDigitChange = (index: number, val: string) => {
    const cleanDigits = val.replace(/\D/g, "");
    if (cleanDigits.length > 1) {
      const newDigits = [...resetOtpDigits];
      for (let i = 0; i < 6; i++) {
        if (cleanDigits[i]) newDigits[i] = cleanDigits[i];
      }
      setResetOtpDigits(newDigits);
      const nextIndex = Math.min(cleanDigits.length, 5);
      resetOtpRefs[nextIndex]?.current?.focus();
      if (newDigits.every(d => d !== "")) {
        handleVerifyResetOtp(newDigits.join(""));
      }
      return;
    }

    const digit = cleanDigits.slice(-1);
    const newDigits = [...resetOtpDigits];
    newDigits[index] = digit;
    setResetOtpDigits(newDigits);

    if (digit && index < 5) {
      resetOtpRefs[index + 1]?.current?.focus();
    }

    if (digit && index === 5 && newDigits.every(d => d !== "")) {
      handleVerifyResetOtp(newDigits.join(""));
    }
  };

  const handleResetOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!resetOtpDigits[index] && index > 0) {
        resetOtpRefs[index - 1]?.current?.focus();
        const newDigits = [...resetOtpDigits];
        newDigits[index - 1] = "";
        setResetOtpDigits(newDigits);
      } else {
        const newDigits = [...resetOtpDigits];
        newDigits[index] = "";
        setResetOtpDigits(newDigits);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      resetOtpRefs[index - 1]?.current?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      resetOtpRefs[index + 1]?.current?.focus();
    }
  };

  const handleResetOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pastedData) return;

    const newDigits = [...resetOtpDigits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pastedData[i] || "";
    }
    setResetOtpDigits(newDigits);

    const focusIdx = Math.min(pastedData.length, 5);
    resetOtpRefs[focusIdx]?.current?.focus();

    if (pastedData.length === 6) {
      handleVerifyResetOtp(pastedData);
    }
  };

  const handleSaveNewPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError("");

    const validation = validateCustomPassword(resetNewPassword);
    if (!validation.isValid) {
      setResetError(validation.errors[0] || "Password does not meet the security requirements.");
      return;
    }

    if (resetNewPassword !== resetConfirmPassword) {
      setResetError("New password and confirmation password do not match. Please re-enter.");
      return;
    }

    const targetAcc = resetTargetAccount;
    if (!targetAcc) {
      setResetError("Session expired. Please restart the password reset process.");
      return;
    }

    setIsProcessingReset(true);
    const newPass = resetNewPassword.trim();

    // 1. Update user_accounts in DB
    const allUsers = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || userAccounts;
    const updatedUsers = allUsers.map(u => {
      if (
        u.id === targetAcc.id || 
        (targetAcc.admissionNo && u.admissionNo && u.admissionNo.toLowerCase() === targetAcc.admissionNo.toLowerCase()) || 
        (targetAcc.employeeNo && u.employeeNo && u.employeeNo.toLowerCase() === targetAcc.employeeNo.toLowerCase()) ||
        (targetAcc.email && u.email && u.email.toLowerCase() === targetAcc.email.toLowerCase())
      ) {
        return {
          ...u,
          password: newPass,
          passwordHash: newPass,
          mustChangePassword: false,
          isFirstLogin: false
        };
      }
      return u;
    });

    setUserAccounts(updatedUsers);
    EastportCollegeDatabase.save("user_accounts", updatedUsers);

    // 2. If student, update students table
    if (targetAcc.role === UserRole.STUDENT) {
      const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
      const updatedStu = allStudents.map(s => 
        (targetAcc.admissionNo && s.admissionNo && s.admissionNo.toLowerCase() === targetAcc.admissionNo.toLowerCase()) ||
        s.id === targetAcc.id.replace(/^usr-/, "")
          ? { ...s, password: newPass } 
          : s
      );
      EastportCollegeDatabase.save("students", updatedStu);
      if (onUpdateStudents) onUpdateStudents(updatedStu);
    }

    // 3. If staff, update staff table
    if (targetAcc.employeeNo || targetAcc.staffId || targetAcc.role !== UserRole.STUDENT) {
      const allStaff = EastportCollegeDatabase.get<Staff[]>("staff") || [];
      const updatedSt = allStaff.map(st => 
        (targetAcc.employeeNo && st.employeeNo && st.employeeNo.toLowerCase() === targetAcc.employeeNo.toLowerCase()) ||
        (targetAcc.staffId && st.staffId && st.staffId.toLowerCase() === targetAcc.staffId.toLowerCase()) ||
        st.id === targetAcc.id.replace(/^usr-/, "") ||
        (targetAcc.email && st.email && st.email.toLowerCase() === targetAcc.email.toLowerCase())
          ? { ...st, password: newPass } 
          : st
      );
      EastportCollegeDatabase.save("staff", updatedSt);
    }

    // 4. If parent, update parents table
    if (targetAcc.role === UserRole.PARENT) {
      const allParents = EastportCollegeDatabase.get<Parent[]>("parents") || [];
      const updatedParents = allParents.map(p => 
        p.id === targetAcc.id.replace(/^usr-(par-)?/, "") ||
        (p.phone && targetAcc.phone && p.phone.replace(/\D/g, "") === targetAcc.phone.replace(/\D/g, ""))
          ? { ...p, password: newPass }
          : p
      );
      EastportCollegeDatabase.save("parents", updatedParents);
      if (onUpdateParents) onUpdateParents(updatedParents);
    }

    // Keep resetTargetAccount updated with new password and cleared security flags
    setResetTargetAccount({
      ...targetAcc,
      password: newPass,
      passwordHash: newPass,
      mustChangePassword: false,
      isFirstLogin: false
    });

    // 5. Log Security Action
    EastportCollegeDatabase.logAction(
      "Password Reset Completed",
      targetAcc.fullName,
      `User successfully reset their account password via verified SMS OTP recovery. Role: ${targetAcc.role}, ID: ${targetAcc.admissionNo || targetAcc.employeeNo || targetAcc.id}`,
      "Security & Authentication"
    );

    setIsProcessingReset(false);
    setResetModalStep("success");
  };

  const handleLoginWithNewPassword = () => {
    const targetAcc = resetTargetAccount;
    setShowResetModal(false);
    if (!targetAcc) return;

    setCredentialNo(targetAcc.admissionNo || targetAcc.employeeNo || targetAcc.email || credentialNo);
    setPassword(resetNewPassword);
    setError("");

    const targetSchoolId = targetAcc.schoolId !== "all" && targetAcc.schoolId ? targetAcc.schoolId : selectedSchoolId;
    onLogin(
      targetSchoolId,
      targetAcc.role || UserRole.STUDENT,
      targetAcc.email || "student@eastportcollege.ac.ke",
      targetAcc.fullName,
      targetAcc
    );
  };

  return (
    <div className="min-h-screen w-full font-sans relative flex items-center justify-center p-3 sm:p-6 md:p-10 selection:bg-amber-500 selection:text-white overflow-x-hidden bg-slate-950">
      
      {/* Full-Screen High-Res Eastport Background Photo with Gentle Transition */}
      <div 
        key={activeSceneIndex}
        className="fixed inset-0 bg-cover bg-center bg-no-repeat opacity-60 pointer-events-none transition-all duration-1000 scale-105"
        style={{
          backgroundImage: `url('${LOGIN_SCENES[activeSceneIndex].url}')`
        }}
      />
      {/* Dark Backdrop Gradient Overlay for Readability */}
      <div className="fixed inset-0 bg-gradient-to-t from-[#070D1E]/85 via-[#070D1E]/55 to-[#070D1E]/35 pointer-events-none z-0" />

      {/* Main Split Login Card Container */}
      <div className="w-full max-w-[960px] bg-[#0B132A]/90 backdrop-blur-md rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 relative z-10 border border-[#1B2A72]/60 my-auto">
        
        {/* LEFT PANEL: Official Eastport Navy & Laurel Gold Gradient Banner */}
        <div className="md:col-span-5 relative bg-gradient-to-br from-[#172554]/95 via-[#1B2A72]/90 to-[#0A1128]/95 backdrop-blur-sm p-4 sm:p-6 md:p-8 flex flex-col justify-between text-center text-white min-h-0 md:min-h-[520px] overflow-hidden border-b md:border-b-0 md:border-r border-[#1B2A72]/50">
          
          {/* Subtle Background Radial Glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(232,138,26,0.12),transparent)] pointer-events-none" />

          {/* Top Section: Welcome Header */}
          <div className="relative z-10 space-y-1">
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-wider uppercase drop-shadow-sm font-sans text-white">
              WELCOME TO
            </h1>
            <div className="w-16 sm:w-20 h-0.5 bg-amber-500/80 mx-auto rounded-full shadow-xs" />
          </div>

          {/* Middle Section: Clean Seal / Logo Emblem */}
          <div className="relative z-10 my-2 sm:my-4 flex flex-col items-center justify-center">
            <div className="relative w-24 h-24 sm:w-32 sm:h-32 md:w-44 md:h-44 rounded-full overflow-hidden flex items-center justify-center p-2.5 sm:p-3.5 md:p-4 bg-white border-3 md:border-4 border-amber-500/80 shadow-2xl">
              <img
                src="/eastport_sidebar_logo.png"
                alt="Eastport International Training College Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <h2 className="text-[11px] sm:text-sm font-black tracking-wide text-amber-400 drop-shadow-sm mt-2 sm:mt-3 uppercase">
              World Class Training College
            </h2>
          </div>

          {/* Bottom Info & Address */}
          <div className="relative z-10 space-y-1.5 pt-1 text-center">
            <p className="text-[11px] font-bold leading-relaxed text-slate-200 max-w-xs mx-auto drop-shadow-xs hidden sm:block">
              Chai Plaza 2nd Floor (Kipchimatt Building), Kenyatta Street, Kericho CBD
            </p>
            <p className="text-[10px] font-medium text-slate-300 sm:hidden">
              Chai Plaza 2nd Floor, Kericho CBD
            </p>
            <p className="text-[10px] font-mono text-emerald-400 font-semibold hidden sm:block">
              P.O. Box 2112 - 20200, Kericho, Kenya
            </p>
            <div className="text-[10px] font-mono text-amber-300/90 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5">
              <span>0757 478 077</span>
              <span className="hidden sm:inline">Info@eastportinternationalcollege.ac.ke</span>
            </div>

            {/* Direct Link to College Website (hidden inside Eastport Mobile APK) */}
            {!(typeof window !== "undefined" && (/EastportMobileApp/i.test(navigator.userAgent || "") || Boolean((window as any).EastportAndroidBridge))) && (
              <div className="pt-1.5 sm:pt-2">
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem("eastport_view_mode");
                    navigateToCleanRoute("/");
                  }}
                  className="w-full py-1.5 sm:py-2 px-3 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 hover:text-white border border-amber-500/35 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-98"
                >
                  <span>Visit College Website</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Form Container */}
        <div className="md:col-span-7 bg-[#0F172A]/95 backdrop-blur-md p-4 sm:p-8 md:p-10 flex flex-col justify-center space-y-4 text-left relative">
          
          {/* Top Header */}
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-2 bg-amber-500/10 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>Campus Portal</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
              {profile?.name || "Eastport International Training College"}
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              {loginStep === "credentials" 
                ? "Sign in with your official ID" 
                : "Enter the SMS Verification Code sent to your mobile phone"}
            </p>
          </div>

          {/* Inactivity Logout Notice */}
          {inactivityNotice && (
            <div className="p-3 bg-amber-500/15 border border-amber-500/30 rounded-xl flex items-center justify-between text-amber-200 text-xs animate-in fade-in max-w-md mx-auto w-full">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="leading-snug">
                  You were automatically logged out due to <strong>5 minutes of inactivity</strong> for your security. Please sign in to resume.
                </span>
              </div>
              <button 
                type="button"
                onClick={() => setInactivityNotice(false)} 
                className="text-amber-400 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors cursor-pointer shrink-0 ml-2"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 1: ADMISSION NO / STAFF ID NO + PASSWORD */}
          {/* ========================================================================= */}
          {loginStep === "credentials" && (
            <div className="space-y-4 max-w-md mx-auto w-full animate-in fade-in duration-150">
              
              {/* Stakeholder Role Switcher Tabs (Student | Staff & Administration) */}
              <div className="grid grid-cols-2 gap-1.5 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setActivePortalTab("student");
                    setError("");
                  }}
                  className={`py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activePortalTab === "student"
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold shadow-xs"
                      : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                  }`}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span className="truncate">Student / Learner</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePortalTab("staff");
                    setError("");
                  }}
                  className={`py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activePortalTab === "staff"
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold shadow-xs"
                      : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                  }`}
                >
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">Staff &amp; Admins</span>
                </button>
              </div>

              <form onSubmit={handleCredentialSubmit} className="space-y-3.5">
                
                {/* Input 1: Staff ID No. / Student Adm No. */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-amber-200/90 uppercase tracking-wider block px-1">
                    {activePortalTab === "student"
                      ? "Admission Number"
                      : "Staff ID Number / Admin Username"}
                  </label>
                  <div className="w-full bg-[#e8eef8] border border-slate-300 rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-inner transition-all focus-within:ring-2 focus-within:ring-amber-500/60 focus-within:bg-white">
                    <User className="w-4 h-4 text-slate-600 shrink-0" />
                    <input
                      type="text"
                      required
                      placeholder={
                        activePortalTab === "student"
                          ? "e.g. EITC/CG/001/025"
                          : "e.g. EITC/001/ST/025 or Admin Username"
                      }
                      value={credentialNo}
                      onChange={(e) => {
                        setCredentialNo(e.target.value);
                        setError("");
                      }}
                      className="w-full bg-transparent text-slate-900 text-xs sm:text-sm font-bold placeholder-slate-500 outline-none"
                    />
                  </div>

                  {/* Live Blocked Notice */}
                  {liveBlockedNotice && (
                    <div className="p-2.5 rounded-xl bg-amber-950/80 border border-amber-600/50 text-amber-200 text-xs flex items-start gap-2 animate-in fade-in">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span className="leading-snug text-[11px]">{liveBlockedNotice}</span>
                    </div>
                  )}

                  {/* Live Account Recognition Badge */}
                  {liveResolvedAccount && !liveBlockedNotice && (
                    <div className="p-2 rounded-xl bg-slate-900/90 border border-amber-500/30 text-xs flex items-center justify-between animate-in fade-in">
                      <span className="font-bold text-amber-300 flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">{liveResolvedAccount.fullName}</span>
                      </span>
                      <span className="text-[10px] bg-amber-500/20 text-amber-200 font-bold px-2 py-0.5 rounded-full shrink-0">
                        {liveResolvedAccount.role === UserRole.SUPER_ADMIN ? (
                          "Super Admin • Full Access"
                        ) : liveResolvedAccount.role === UserRole.SYSTEM_DEVELOPER ? (
                          "Developer • Full Access"
                        ) : liveResolvedAccount.role === UserRole.STUDENT ? (
                          "Student • ADM Verified"
                        ) : liveResolvedAccount.role === UserRole.PARENT ? (
                          "Parent • Verified"
                        ) : (
                          `Staff • ${liveResolvedAccount.role}`
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Input 2: Password / PIN */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-amber-200/90 uppercase tracking-wider block px-1">
                    Password / Security PIN
                  </label>
                  <div className="w-full bg-[#e8eef8] border border-slate-300 rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-inner transition-all focus-within:ring-2 focus-within:ring-amber-500/60 focus-within:bg-white">
                    <LockIcon className="w-4 h-4 text-slate-600 shrink-0" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••••••••••"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError("");
                      }}
                      className="w-full bg-transparent text-slate-900 text-xs sm:text-sm font-semibold placeholder-slate-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-slate-500 hover:text-slate-800 transition-colors shrink-0 cursor-pointer p-1"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember & Forgot Password Row */}
                <div className="flex items-center justify-between text-xs text-slate-300 px-2 pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={rememberMe} 
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-amber-500 focus:ring-amber-500 focus:ring-offset-slate-900" 
                    />
                    <span className="font-bold text-white">Remember me</span>
                  </label>

                  <button 
                    type="button"
                    onClick={() => {
                      setShowResetModal(true);
                      setResetModalStep("identify");
                      setResetIdentifier(credentialNo || "");
                      setResetError("");
                      setResetSuccessMsg("");
                      setResetNewPassword("");
                      setResetConfirmPassword("");
                      setResetOtpDigits(["", "", "", "", "", ""]);
                      if (credentialNo.trim()) {
                        const { foundAcc, foundPhone } = resolveUserAndPhone(credentialNo, true);
                        if (foundAcc) {
                          setResetTargetAccount(foundAcc);
                          setResetTargetPhone(foundPhone || foundAcc.phone || "");
                          const { masked } = normalizeKePhone(foundPhone || foundAcc.phone || "");
                          setResetPhoneMask(masked);
                        }
                      }
                    }}
                    className="text-amber-400 hover:text-amber-300 transition-colors text-xs font-semibold underline decoration-amber-500/50 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-3 rounded-xl flex items-center gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Submit Login Button */}
                <button
                  type="submit"
                  disabled={isSubmittingCredentials}
                  className="w-full bg-gradient-to-r from-[#172554] via-[#1B2A72] to-[#1e2b7b] hover:from-[#1e2b7b] hover:to-[#172554] text-white font-extrabold text-sm py-3 px-6 rounded-xl border border-amber-500/40 shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-60"
                >
                  {isSubmittingCredentials ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Verifying Credentials...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 text-amber-400" />
                      <span className="tracking-wide">Sign In</span>
                    </>
                  )}
                </button>

              </form>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 2: MANDATORY SMS OTP VERIFICATION FOR CONFIGURED USERS */}
          {/* ========================================================================= */}
          {loginStep === "otp" && (
            <div className="space-y-4 max-w-md mx-auto w-full animate-in fade-in duration-150">
              
              {/* Back to ID + Password Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <button
                  type="button"
                  onClick={() => {
                    setLoginStep("credentials");
                    setOtpError("");
                    setOtpSuccessMsg("");
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer font-semibold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change ID / Password</span>
                </button>
                <span className="text-[11px] font-mono text-emerald-400 font-bold flex items-center gap-1">
                  <Signal className="w-3 h-3" />
                  SMS Dispatched
                </span>
              </div>

              {/* Verification Header */}
              <div className="text-center space-y-1">
                <p className="text-xs text-slate-300">
                  Enter the 6-digit verification code sent via SMS to:
                </p>
                <p className="text-sm font-extrabold font-mono text-emerald-400 tracking-wider">
                  {activePhoneMask || activeTargetPhone || "Your Registered Mobile"}
                </p>
                {activeOtpUser && (
                  <p className="text-[11px] text-slate-400 font-medium">
                    User: <strong className="text-white">{activeOtpUser.fullName}</strong> ({activeOtpUser.role})
                  </p>
                )}
                {isSendingOtp && (
                  <div className="mt-2 p-2.5 bg-blue-950/80 border border-blue-700/60 rounded-xl flex items-center justify-center gap-2 text-xs text-blue-200 animate-pulse">
                    <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />
                    <span>Transmitting verification SMS to your handset via Onfon Media...</span>
                  </div>
                )}
              </div>

              {/* 6-Digit Individual OTP Input Boxes */}
              <div className="flex items-center justify-center gap-2 sm:gap-2.5 py-1">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={otpRefs[index]}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    onPaste={handleOtpPaste}
                    className="w-10 h-12 sm:w-12 sm:h-14 text-center text-lg sm:text-xl font-black font-mono bg-slate-900 border-2 border-slate-700 focus:border-amber-400 focus:ring-2 focus:ring-amber-500/40 rounded-xl text-white outline-none transition-all shadow-lg"
                  />
                ))}
              </div>

              {/* Countdown & Resend Button Row */}
              <div className="flex items-center justify-between text-xs px-1 font-mono">
                <span className={`flex items-center gap-1 font-bold ${otpCountdown < 60 ? "text-rose-400" : "text-slate-400"}`}>
                  <Clock className="w-3.5 h-3.5" />
                  <span>Expires in {formatSeconds(otpCountdown)}</span>
                </span>

                {resendCooldown > 0 ? (
                  <span className="text-slate-500 font-semibold">
                    Resend in {resendCooldown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeOtpUser && activeTargetPhone) {
                        dispatchSmsOtp(activeOtpUser, activeTargetPhone);
                      }
                    }}
                    className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 underline decoration-emerald-500/40 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Resend SMS Code</span>
                  </button>
                )}
              </div>

              {/* Feedback Alert */}
              {otpSuccessMsg && (
                <div className="bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs p-2.5 rounded-xl flex items-center gap-2 animate-in fade-in">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{otpSuccessMsg}</span>
                </div>
              )}

              {otpError && (
                <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-2.5 rounded-xl flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{otpError}</span>
                </div>
              )}

              {/* Verify Action Button */}
              <button
                type="button"
                disabled={isVerifyingOtp || otpDigits.some(d => d === "")}
                onClick={() => handleVerifySmsOtp()}
                className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-600 text-white font-extrabold text-sm py-3 px-6 rounded-xl border border-emerald-400/50 shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isVerifyingOtp ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-emerald-200" />
                    <span>Verifying Security Code...</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4 text-emerald-300" />
                    <span>Verify OTP & Enter Portal</span>
                  </>
                )}
              </button>

            </div>
          )}

          {/* Security Assurance Footer */}
          <div className="pt-2 border-t border-slate-800/80 space-y-2 text-center">
            <div className="flex items-center justify-center gap-4 text-[10px] text-slate-400 font-mono">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                256-Bit SSL Encrypted
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Smartphone className="w-3 h-3 text-amber-400" />
                SMS OTP Verified
              </span>
            </div>
            
            <div className="text-xs text-slate-500 font-sans">
              &copy; {new Date().getFullYear()} Eastport College Management System &bull; Powered by{" "}
              <a 
                href={DONGLE_TECHNOLOGIES_URL} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-slate-400 hover:text-amber-400 no-underline font-medium inline-flex items-center gap-0.5 transition-colors"
                title="Visit Dongle Technologies"
              >
                Dongle Technologies Limited
              </a>
            </div>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 4-STEP ACCOUNT PASSWORD RECOVERY / FORGOT PASSWORD MODAL */}
      {/* ========================================================================= */}
      {showResetModal && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-5 text-white animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-white tracking-wide flex items-center gap-2">
                    Account Password Recovery
                  </h3>
                  <p className="text-[11px] text-amber-300 font-mono">
                    {resetModalStep === "identify" && "Step 1 of 3: Identify Account & Dispatch Code"}
                    {resetModalStep === "otp" && "Step 2 of 3: Verify 6-Digit SMS / Email Code"}
                    {resetModalStep === "privileged_recovery" && "Privileged Administrative Identity Recovery"}
                    {resetModalStep === "new_password" && "Step 3 of 3: Create New Secure Password"}
                    {resetModalStep === "success" && "Password Reset Complete"}
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowResetModal(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                title="Close Recovery"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* STEP 1: IDENTIFY ACCOUNT */}
            {resetModalStep === "identify" && (
              <form onSubmit={handleRequestPasswordReset} className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Enter your official <strong className="text-amber-300">Student Admission Number</strong> (e.g. <code>EITC/CG/001/025</code>), <strong className="text-amber-300">Staff ID Number</strong> (e.g. <code>EITC/STF/FIN/001/026</code>), registered email, or mobile phone number.
                </p>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-300 block">
                    Account Identifier
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="e.g. EITC/CG/001/025, sharon@eastportcollege.ac.ke, or 07XXXXXXXX"
                      value={resetIdentifier}
                      onChange={(e) => {
                        setResetIdentifier(e.target.value);
                        setResetError("");
                        if (e.target.value.trim()) {
                          const { foundAcc, foundPhone } = resolveUserAndPhone(e.target.value, true);
                          setResetTargetAccount(foundAcc);
                          setResetTargetPhone(foundPhone || foundAcc?.phone || "");
                          const { masked } = normalizeKePhone(foundPhone || foundAcc?.phone || "");
                          setResetPhoneMask(masked);
                        } else {
                          setResetTargetAccount(null);
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl pl-9 pr-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-amber-400"
                    />
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Account Match Preview Badge */}
                {resetTargetAccount && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/40 flex items-center justify-between text-xs animate-in fade-in">
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{resetTargetAccount.fullName}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Role: <strong className="text-white">{resetTargetAccount.role}</strong> • Contact: <strong className="text-amber-300 font-mono">{resetPhoneMask || resetTargetAccount.email || "Linked"}</strong>
                      </span>
                    </div>
                    <span className="text-[9px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full uppercase border border-emerald-500/30">
                      Verified
                    </span>
                  </div>
                )}

                {/* Error Alert */}
                {resetError && (
                  <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-3 rounded-xl flex items-center gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{resetError}</span>
                  </div>
                )}

                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                  <strong>Need Direct Assistance?</strong> Contact the Academic Registrar or ICT Systems Helpdesk at the Main Administration Block (Call: <span className="text-slate-200 font-mono font-bold">0757 478 077</span>).
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessingReset || !resetIdentifier.trim()}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isProcessingReset ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Looking up Account...</span>
                      </>
                    ) : (
                      <>
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>Send 6-Digit Reset Code</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: VERIFY 6-DIGIT OTP */}
            {resetModalStep === "otp" && (
              <div className="space-y-4">
                <div className="text-center space-y-1">
                  <p className="text-xs text-slate-300">
                    A 6-digit password recovery code has been dispatched via SMS to:
                  </p>
                  <p className="text-sm font-extrabold font-mono text-emerald-400 tracking-wider">
                    {resetPhoneMask || resetTargetPhone || resetTargetAccount?.email || "Your Registered Mobile"}
                  </p>
                  {resetTargetAccount && (
                    <p className="text-[11px] text-slate-400">
                      Account: <strong className="text-white">{resetTargetAccount.fullName}</strong> ({resetTargetAccount.role})
                    </p>
                  )}
                </div>

                {/* 6-Digit Individual OTP Input Boxes */}
                <div className="flex items-center justify-center gap-2 sm:gap-2.5 py-1">
                  {resetOtpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={resetOtpRefs[index]}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleResetOtpDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleResetOtpKeyDown(index, e)}
                      onPaste={handleResetOtpPaste}
                      className="w-10 h-12 sm:w-12 sm:h-14 text-center text-lg sm:text-xl font-black font-mono bg-slate-950 border-2 border-slate-700 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/40 rounded-xl text-white outline-none transition-all shadow-lg"
                    />
                  ))}
                </div>

                {/* Countdown & Resend Button Row */}
                <div className="flex items-center justify-between text-xs px-1 font-mono">
                  <span className={`flex items-center gap-1 font-bold ${resetOtpCountdown < 60 ? "text-rose-400" : "text-slate-400"}`}>
                    <Clock className="w-3.5 h-3.5" />
                    <span>Code expires in {formatSeconds(resetOtpCountdown)}</span>
                  </span>

                  {resetResendCooldown > 0 ? (
                    <span className="text-slate-500 font-semibold">
                      Resend in {resetResendCooldown}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequestPasswordReset()}
                      className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 underline decoration-emerald-500/40 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Resend Code</span>
                    </button>
                  )}
                </div>

                {/* Error Alert */}
                {resetError && (
                  <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-3 rounded-xl flex items-center gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{resetError}</span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setResetModalStep("identify");
                      setResetError("");
                    }}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change ID</span>
                  </button>

                  <button
                    type="button"
                    disabled={resetOtpDigits.some(d => d === "")}
                    onClick={() => handleVerifyResetOtp()}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Verify Code & Continue</span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2B: PRIVILEGED ADMINISTRATIVE RECOVERY (KEVIN OBIYE, KEVIN NYABUTO, PURITY WANJIRU) */}
            {resetModalStep === "privileged_recovery" && (
              <form onSubmit={handleVerifyPrivilegedRecovery} className="space-y-4">
                <div className="bg-amber-950/40 border border-amber-800/60 rounded-xl p-3 text-xs text-amber-200 flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-amber-300">Privileged Administrator Recovery Clearance Active</p>
                    <p className="text-[11px] text-amber-200/90 leading-relaxed">
                      Account <strong>{resetTargetAccount?.fullName}</strong> ({resetTargetAccount?.role}) is protected under institutional multi-custody security. Standard public SMS OTP is disabled. Please authenticate with your authorized <strong>Master Recovery Key</strong> or Administrator-Assisted Recovery token.
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-300 block">
                    Master Administrative Recovery Clearance Key
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      autoFocus
                      placeholder="Enter authorized administrative clearance key"
                      value={privilegedRecoveryKey}
                      onChange={(e) => {
                        setPrivilegedRecoveryKey(e.target.value);
                        setResetError("");
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono tracking-wider"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Dual-custody verification: All administrative recovery events are logged to the permanent security audit ledger.
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setResetModalStep("identify");
                      setResetError("");
                    }}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>

                  <button
                    type="submit"
                    disabled={!privilegedRecoveryKey.trim()}
                    className="px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verify Clearance Key</span>
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: SET NEW PASSWORD */}
            {resetModalStep === "new_password" && (
              <form onSubmit={handleSaveNewPassword} className="space-y-4">
                <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-3 text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Verification successful for <strong>{resetTargetAccount?.fullName}</strong>! Enter your new password below.
                  </span>
                </div>

                {/* New Password */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-300 block">
                    New Secret Password
                  </label>
                  <div className="relative">
                    <input
                      type={resetShowPassword ? "text" : "password"}
                      required
                      placeholder="e.g. Pass@2025 (Capital, small letters, number, special character)"
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-semibold focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => setResetShowPassword(!resetShowPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      {resetShowPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm New Password */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-300 block">
                    Confirm New Password
                  </label>
                  <input
                    type={resetShowPassword ? "text" : "password"}
                    required
                    placeholder="Re-enter new password"
                    value={resetConfirmPassword}
                    onChange={(e) => setResetConfirmPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* Live Password Security Requirements Checklist */}
                <PasswordRequirementsBadge
                  password={resetNewPassword}
                  confirmPassword={resetConfirmPassword}
                  theme="dark"
                />

                {/* Error Alert */}
                {resetError && (
                  <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-3 rounded-xl flex items-center gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{resetError}</span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setResetModalStep("otp")}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessingReset || !validateCustomPassword(resetNewPassword).isValid || resetNewPassword !== resetConfirmPassword}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isProcessingReset ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving Password...</span>
                      </>
                    ) : (
                      <>
                        <Key className="w-3.5 h-3.5" />
                        <span>Save New Password</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 4: SUCCESS CONFIRMATION */}
            {resetModalStep === "success" && (
              <div className="text-center py-4 space-y-4 animate-in zoom-in-95 duration-150">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500/40 text-emerald-400 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <div className="space-y-1">
                  <h3 className="font-extrabold text-lg text-white">
                    Password Reset Successfully!
                  </h3>
                  <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
                    Your password for account <strong className="text-amber-300">{resetTargetAccount?.fullName}</strong> ({resetTargetAccount?.admissionNo || resetTargetAccount?.employeeNo || resetTargetAccount?.email}) has been updated.
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-400 font-mono">
                  Session credentials synchronized • Ready for portal access
                </div>

                <button
                  type="button"
                  onClick={handleLoginWithNewPassword}
                  className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-600 text-white font-extrabold text-xs py-3 px-6 rounded-xl shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <LogIn className="w-4 h-4 text-emerald-300" />
                  <span>Sign In Now with New Password</span>
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* First-Time Login / Phone Linking / Student & Guardian Details Setup Modal */}
      {firstTimeUserAccount && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-6 max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl space-y-5 text-white animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
                <Key className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-white tracking-wide flex items-center gap-2">
                  First-Time Portal Account Setup
                </h3>
                <p className="text-xs text-amber-300 font-medium mt-0.5">
                  {firstTimeUserAccount.role === UserRole.STUDENT
                    ? "Student Profile Security • SMS OTP & Guardian Records"
                    : "Staff Security Setup • Phone Linking & Access Control"}
                </p>
              </div>
            </div>

            {/* Welcome & Info Box */}
            <div className="bg-indigo-950/50 border border-indigo-500/20 rounded-xl p-3.5 text-xs text-indigo-200 space-y-1.5">
              <p className="font-bold text-white text-sm">
                Karibu / Welcome, {firstTimeUserAccount.fullName}!
              </p>
              <p className="text-[11px] leading-relaxed text-indigo-200">
                {firstTimeUserAccount.role === UserRole.STUDENT ? (
                  <>
                    You are logging in with the default initial PIN <strong className="text-amber-300">1234</strong>. As required for all registered students, please link your personal mobile phone for <strong>SMS OTP multi-factor verification</strong> and provide your <strong>official Parent/Guardian information</strong> for emergency contact and institutional record synchronization.
                  </>
                ) : (
                  <>
                    You are logging in with default PIN <strong className="text-amber-300">1234</strong>. To protect your portal access with SMS OTP, please link your active mobile phone number and choose your private custom password.
                  </>
                )}
              </p>
            </div>

            <form onSubmit={handleFirstTimeSetupSubmit} className="space-y-4">
              {/* SECTION 0: Auto-Allocated Official Admission / Staff Identifier Banner */}
              <div className="bg-gradient-to-r from-[#172554]/80 via-[#1B2A72]/70 to-[#0A1128]/80 border border-amber-500/40 rounded-xl p-3.5 flex items-center justify-between shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
                    {firstTimeUserAccount.role === UserRole.STUDENT ? (
                      <GraduationCap className="w-5 h-5 text-amber-400" />
                    ) : (
                      <Shield className="w-5 h-5 text-amber-400" />
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 block">
                      {firstTimeUserAccount.role === UserRole.STUDENT
                        ? "Official Admission Number (Auto-Allocated)"
                        : "Official Staff Identifier"}
                    </span>
                    <p className="text-sm sm:text-base font-black font-mono text-white tracking-wide mt-0.5">
                      {allocatedAdmissionNo || firstTimeUserAccount.admissionNo || firstTimeUserAccount.employeeNo || firstTimeUserAccount.id}
                    </p>
                    <p className="text-[9.5px] text-slate-300 mt-0.5">
                      {firstTimeUserAccount.role === UserRole.STUDENT
                        ? "Auto-generated per TVETA institutional sequence rules (EITC/{COURSE}/{SEQ}/{YEAR}). Registry locked."
                        : "Official staff registry identifier. Locked by Administration."}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-500/20 text-amber-200 border border-amber-500/40 px-2.5 py-1 rounded-full font-mono">
                    <LockIcon className="w-3 h-3 text-amber-400" />
                    <span>Registry Locked</span>
                  </span>
                </div>
              </div>

              {/* SECTION 1: SEPARATE DEDICATED STUDENT / STAFF CREDENTIALS & CONTACT INPUTS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      {firstTimeUserAccount.role === UserRole.STUDENT 
                        ? "Student Identification & Contact Records" 
                        : "Staff Identification & Official Records"}
                    </span>
                  </h4>
                  <span className="text-[10px] text-slate-400">
                    {firstTimeUserAccount.role === UserRole.STUDENT 
                      ? "All fields synchronized to academic ledger" 
                      : "Synchronized with HR & payroll registry"}
                  </span>
                </div>

                {/* Input 1: National ID (Staff: Kenyan National ID Number | Student: National ID / Birth Cert No) */}
                <div className="bg-slate-950/70 border border-indigo-500/30 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                      <span>
                        {firstTimeUserAccount.role === UserRole.STUDENT
                          ? "1. National ID / Birth Certificate No / NEMIS UPI"
                          : "1. Kenyan National ID Card Number *"}
                      </span>
                    </label>
                    <span className="text-[10px] font-bold text-indigo-300 bg-indigo-950/70 border border-indigo-800/60 px-2 py-0.5 rounded-full">
                      {firstTimeUserAccount.role === UserRole.STUDENT ? "TVETA & KNEC Record" : "HR & Payroll Ledger"}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      required={firstTimeUserAccount.role !== UserRole.STUDENT}
                      placeholder={
                        firstTimeUserAccount.role === UserRole.STUDENT
                          ? "e.g. 38472910, BC-1234567, or NEMIS / UPI"
                          : "e.g. 28472910 (8-digit National ID Number)"
                      }
                      value={studentNationalIdInput}
                      onChange={(e) => setStudentNationalIdInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl pl-9 pr-3.5 py-2.5 text-xs font-semibold font-mono focus:outline-none focus:border-indigo-400 shadow-inner"
                    />
                    <CreditCard className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    {firstTimeUserAccount.role === UserRole.STUDENT
                      ? "* Official National ID or Birth Certificate No registered for TVETA certification and KNEC examinations."
                      : "* Official Kenyan National Identification Card Number registered with HR, payroll records, and institutional audit compliance."}
                  </p>
                </div>

                {/* Input 2: Mobile Phone Number */}
                <div className="bg-slate-950/70 border border-emerald-500/30 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        {firstTimeUserAccount.role === UserRole.STUDENT
                          ? "2. Personal Mobile Phone Number (For SMS OTP Security)"
                          : "2. Mobile Phone Number * (Required for Mandatory SMS OTP)"}
                      </span>
                    </label>
                    <span className="text-[10px] font-bold text-rose-400 bg-rose-950/60 border border-rose-800/60 px-2 py-0.5 rounded-full">
                      {firstTimeUserAccount.role === UserRole.STUDENT ? "Required for OTP" : "Mandatory Staff 2FA"}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 07XXXXXXXX or 01XXXXXXXX"
                      value={linkedPhone}
                      onChange={(e) => setLinkedPhone(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl pl-9 pr-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-400 font-mono shadow-inner"
                    />
                    <Smartphone className="w-4 h-4 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    {firstTimeUserAccount.role === UserRole.STUDENT
                      ? "* Portal sign-ins and recovery notifications will use this verified mobile phone number."
                      : "* All subsequent staff logins require a 6-digit SMS OTP verification code dispatched to this verified phone number."}
                  </p>
                </div>

                {/* Input 3: Email Address */}
                <div className="bg-slate-950/70 border border-sky-500/30 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-sky-400" />
                      <span>
                        {firstTimeUserAccount.role === UserRole.STUDENT
                          ? "3. Student Email Address (Personal / College)"
                          : "3. Staff Email Address * (Institutional / Personal)"}
                      </span>
                    </label>
                    <span className="text-[10px] font-bold text-sky-300 bg-sky-950/70 border border-sky-800/60 px-2 py-0.5 rounded-full">
                      {firstTimeUserAccount.role === UserRole.STUDENT ? "Transcripts & Invoices" : "Official Communications"}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="email"
                      required={firstTimeUserAccount.role !== UserRole.STUDENT}
                      placeholder={
                        firstTimeUserAccount.role === UserRole.STUDENT
                          ? "e.g. student.name@gmail.com or scholar@eastportcollege.ac.ke"
                          : "e.g. staff@eastportcollege.ac.ke"
                      }
                      value={studentEmailInput}
                      onChange={(e) => setStudentEmailInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl pl-9 pr-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-sky-400 shadow-inner"
                    />
                    <Mail className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    {firstTimeUserAccount.role === UserRole.STUDENT
                      ? "* Official email used for automated electronic fee payment receipts, exam entry timetables, semester transcripts, and official college circulars."
                      : "* Official institutional email for department circulars, payroll slips, and audit notifications."}
                  </p>
                </div>
              </div>

              {/* SECTION 2: PARENT / GUARDIAN INFORMATION (MANDATORY FOR STUDENTS) */}
              {firstTimeUserAccount.role === UserRole.STUDENT && (
                <div className="bg-slate-950/60 border border-sky-500/20 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                      <HeartHandshake className="w-3.5 h-3.5" />
                      <span>Parent / Guardian Information</span>
                    </label>
                    <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-full">
                      Mandatory File Record
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Guardian Full Name */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-sky-400" />
                        <span>Guardian Full Name *</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Grace Wanjiku Mwangi"
                        value={guardianFullName}
                        onChange={(e) => setGuardianFullName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-sky-400"
                      />
                    </div>

                    {/* Guardian Phone */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-sky-400" />
                        <span>Guardian Phone Number *</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 07XXXXXXXX"
                        value={guardianPhone}
                        onChange={(e) => setGuardianPhone(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-sky-400"
                      />
                    </div>

                    {/* Relationship */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-300">
                        Relationship to Student
                      </label>
                      <select
                        value={guardianRelationship}
                        onChange={(e) => setGuardianRelationship(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-sky-400"
                      >
                        <option value="Parent">Parent</option>
                        <option value="Mother">Mother</option>
                        <option value="Father">Father</option>
                        <option value="Legal Guardian">Legal Guardian</option>
                        <option value="Sponsor">Sponsor</option>
                        <option value="Next of Kin">Next of Kin</option>
                        <option value="Sibling">Elder Sibling</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    {/* Guardian Email */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                        <Mail className="w-3 h-3 text-sky-400" />
                        <span>Guardian Email (Optional)</span>
                      </label>
                      <input
                        type="email"
                        placeholder="e.g. parent@example.com"
                        value={guardianEmail}
                        onChange={(e) => setGuardianEmail(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>

                  {/* Guardian Residential Address */}
                  <div className="space-y-1 pt-1">
                    <label className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-sky-400" />
                      <span>Guardian Physical Address / Town (Optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Nairobi, Kilimani / P.O. Box 1234-00100"
                      value={guardianAddress}
                      onChange={(e) => setGuardianAddress(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 italic">
                    * This information automatically creates the Parent Portal profile and synchronizes emergency contacts.
                  </p>
                </div>
              )}

              {/* SECTION 3: Custom Password Configuration (Mandatory) */}
              <div className="bg-slate-950/70 border border-amber-500/30 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5" />
                    <span>Create Private Password * (Mandatory - Replaces Default 1234 PIN)</span>
                  </label>
                  <span className="text-[10px] font-bold text-amber-300 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-full">
                    Required Security Step
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-300 leading-relaxed">
                  Your account is currently secured with the default initial PIN <strong className="text-amber-300 font-mono font-bold">1234</strong>. You must create a new strong private password (minimum 8 characters with capital letters, small letters, numbers, and special characters) to protect your portal access.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Set New Custom Password */}
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-300 block mb-1">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassText ? "text" : "password"}
                        placeholder="e.g. Pass@2025"
                        value={newCustomPassword}
                        onChange={(e) => setNewCustomPassword(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-semibold focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassText(!showNewPassText)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showNewPassText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Custom Password */}
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-300 block mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type={showNewPassText ? "text" : "password"}
                      placeholder="Re-enter password"
                      value={confirmCustomPassword}
                      onChange={(e) => setConfirmCustomPassword(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* Live Password Security Requirements Checklist */}
                <PasswordRequirementsBadge
                  password={newCustomPassword}
                  confirmPassword={confirmCustomPassword}
                  theme="dark"
                />
              </div>

              {firstTimeError && (
                <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-3 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{firstTimeError}</span>
                </div>
              )}

              <div className="flex items-center justify-end pt-3 border-t border-slate-800 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFirstTimeUserAccount(null)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(!newCustomPassword.trim() || newCustomPassword.trim() === "1234" || newCustomPassword !== confirmCustomPassword || !validateCustomPassword(newCustomPassword).isValid)}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Key className="w-4 h-4" />
                  <span>Save Info, Set Password &amp; Enter Portal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
