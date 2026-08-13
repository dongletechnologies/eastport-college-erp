import React, { useState } from "react";
import { 
  SchoolProfile, 
  UserRole, 
  Student, 
  Staff, 
  Parent,
  UserAccount 
} from "../types";
import { DTSchoolManagementDatabase, INITIAL_USER_ACCOUNTS } from "../db";
import { getSchoolBrandOptions } from "../lib/logoPresets";
import { 
  Lock as LockIcon, 
  User, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Shield, 
  GraduationCap,
  Crown,
  Wallet,
  BookOpen,
  Award,
  Users,
  ShieldAlert,
  ArrowRight,
  LogIn,
  Zap,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import DongleLogo from "./DongleLogo";

// Provision for Dongle Technologies Website URL - Update URL below when available
const DONGLE_TECHNOLOGIES_URL = "https://dongletechnologies.com";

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
  onLogin: (schoolId: string, role: UserRole, userEmail?: string, userName?: string) => void;
}

export default function LoginView({
  profile,
  students,
  staff,
  parents,
  onLogin
}: LoginViewProps) {
  // Load saved user accounts from central DB
  const [userAccounts, setUserAccounts] = useState<UserAccount[]>(() => {
    const stored = DTSchoolManagementDatabase.get<UserAccount[]>("user_accounts");
    return stored && stored.length > 0 ? stored : INITIAL_USER_ACCOUNTS;
  });

  const selectedSchool = profile;
  const selectedSchoolId = profile.id || "school-1";

  // Available users for login
  const availableUsers = userAccounts;

  // Selected User Account state
  const [selectedUserId, setSelectedUserId] = useState<string>(() => {
    const defaultUser = availableUsers.find(u => u.role === UserRole.ADMIN) || availableUsers[0];
    return defaultUser?.id || "usr-sch1-admin";
  });

  const selectedUser = userAccounts.find(u => u.id === selectedUserId) || availableUsers[0];

  // Editable Adm No / Staff No field
  const [credentialNo, setCredentialNo] = useState<string>("EIC-2026-0101");

  const [password, setPassword] = useState("1234");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [showQuickAccess, setShowQuickAccess] = useState(false);

  // Forgot password modal state
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetStatusMsg, setResetStatusMsg] = useState("");

  const brandOptions = getSchoolBrandOptions(selectedSchool);

  // Handle Admission No / Staff No Input Change with live account matching
  const handleCredentialInputChange = (val: string) => {
    setCredentialNo(val);
    setError("");
    const cleanVal = val.trim().toLowerCase();
    const alphaVal = cleanVal.replace(/[^a-z0-9]/g, "");
    if (cleanVal) {
      // 1. Try matching userAccounts by admissionNo, employeeNo, id, email, or name
      const match = userAccounts.find(u => 
        (u.admissionNo && (u.admissionNo.toLowerCase() === cleanVal || (alphaVal && u.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
        (u.employeeNo && (u.employeeNo.toLowerCase() === cleanVal || (alphaVal && u.employeeNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
        (u.tscNo && (u.tscNo.toLowerCase() === cleanVal || (alphaVal && u.tscNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
        u.id.toLowerCase() === cleanVal ||
        u.email.toLowerCase() === cleanVal
      );
      if (match) {
        setSelectedUserId(match.id);
      } else {
        // 2. Try matching staff list
        const matchedStaff = staff.find(st =>
          (st.employeeNo && (st.employeeNo.toLowerCase() === cleanVal || (alphaVal && st.employeeNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
          (st.tscNo && (st.tscNo.toLowerCase() === cleanVal || (alphaVal && st.tscNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
          st.id.toLowerCase() === cleanVal ||
          (st.email && st.email.toLowerCase() === cleanVal) ||
          st.fullName.toLowerCase() === cleanVal
        );
        if (matchedStaff) {
          const existingUserAcc = userAccounts.find(u => 
            u.fullName.toLowerCase() === matchedStaff.fullName.toLowerCase() || 
            (u.employeeNo && u.employeeNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal) ||
            u.id === "usr-" + matchedStaff.id
          );
          if (existingUserAcc) {
            setSelectedUserId(existingUserAcc.id);
          }
        } else {
          // 3. Try matching students prop by admissionNo, id, or fullName
          const matchedStudent = students.find(s => 
            (s.admissionNo && (s.admissionNo.toLowerCase() === cleanVal || (alphaVal && s.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaVal))) ||
            s.id.toLowerCase() === cleanVal ||
            s.fullName.toLowerCase() === cleanVal
          );
          if (matchedStudent) {
            const existingUserAcc = userAccounts.find(u => 
              u.fullName.toLowerCase() === matchedStudent.fullName.toLowerCase() || 
              (u.admissionNo && u.admissionNo.toLowerCase() === matchedStudent.admissionNo.toLowerCase()) ||
              u.id === "usr-" + matchedStudent.id
            );
            if (existingUserAcc) {
              setSelectedUserId(existingUserAcc.id);
            }
          }
        }
      }
    }
  };

  // Handle Form Submission
  const handleCredentialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const inputVal = credentialNo.trim();
    if (!inputVal) {
      setError("Please enter your Admission Number, Staff Number, or Email address.");
      return;
    }

    const cleanInput = inputVal.toLowerCase();
    const alphaInput = cleanInput.replace(/[^a-z0-9]/g, "");

    // 1. System Developer / Super Admin check
    const isDevInput = 
      cleanInput === "dongletechnologies@gmail.com" ||
      cleanInput === "dev-001" ||
      cleanInput === "dev" ||
      cleanInput === "developer" ||
      cleanInput === "usr-superadmin";

    if (isDevInput) {
      const trimmedPass = password.trim();
      if (trimmedPass !== "1234" && trimmedPass !== "123456") {
        setError("Invalid credentials for System Developer account.");
        return;
      }
      onLogin(selectedSchoolId, UserRole.SUPER_ADMIN, "dongletechnologies@gmail.com", "Kevin Nyabuto");
      return;
    }

    // 2. Search for matching user account by email, admission number, staff employee number, tscNo, or ID
    let targetAccount = userAccounts.find(u => 
      (u.email && u.email.toLowerCase() === cleanInput) ||
      (u.admissionNo && (u.admissionNo.toLowerCase() === cleanInput || (alphaInput && u.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaInput))) ||
      (u.employeeNo && (u.employeeNo.toLowerCase() === cleanInput || (alphaInput && u.employeeNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaInput))) ||
      (u.tscNo && (u.tscNo.toLowerCase() === cleanInput || (alphaInput && u.tscNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaInput))) ||
      u.id.toLowerCase() === cleanInput
    );

    // 3. Search staff list if not found in userAccounts
    if (!targetAccount) {
      const matchedStaff = staff.find(st => 
        (st.email && st.email.toLowerCase() === cleanInput) ||
        (st.employeeNo && (st.employeeNo.toLowerCase() === cleanInput || (alphaInput && st.employeeNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaInput))) ||
        (st.tscNo && (st.tscNo.toLowerCase() === cleanInput || (alphaInput && st.tscNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaInput))) ||
        st.id.toLowerCase() === cleanInput
      );

      if (matchedStaff) {
        const mappedRole = mapStaffRoleToUserRole(matchedStaff.role, matchedStaff.type);
        targetAccount = {
          id: "usr-" + matchedStaff.id,
          schoolId: selectedSchoolId,
          schoolName: selectedSchool.name,
          fullName: matchedStaff.fullName,
          email: matchedStaff.email || `${matchedStaff.id.toLowerCase()}@eastportcollege.ac.ke`,
          employeeNo: matchedStaff.employeeNo || cleanInput,
          role: mappedRole,
          passwordHash: "1234",
          status: "Active",
          lastLogin: new Date().toISOString()
        };

        const updatedUsers = [targetAccount, ...userAccounts];
        setUserAccounts(updatedUsers);
        DTSchoolManagementDatabase.save("user_accounts", updatedUsers);
      }
    }

    // 4. If not found in userAccounts or staff, search students list
    if (!targetAccount) {
      const matchedStudent = students.find(s => 
        ((s as any).email && (s as any).email.toLowerCase() === cleanInput) ||
        (s.admissionNo && (s.admissionNo.toLowerCase() === cleanInput || (alphaInput && s.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "") === alphaInput))) ||
        s.id.toLowerCase() === cleanInput
      );

      if (matchedStudent) {
        targetAccount = {
          id: "usr-" + matchedStudent.id,
          schoolId: selectedSchoolId,
          schoolName: selectedSchool.name,
          fullName: matchedStudent.fullName,
          email: (matchedStudent as any).email || `${(matchedStudent.admissionNo || matchedStudent.id).toLowerCase()}@eastportcollege.ac.ke`,
          admissionNo: matchedStudent.admissionNo,
          role: UserRole.STUDENT,
          passwordHash: "1234",
          status: "Active",
          lastLogin: new Date().toISOString()
        };

        const updatedUsers = [targetAccount, ...userAccounts];
        setUserAccounts(updatedUsers);
        DTSchoolManagementDatabase.save("user_accounts", updatedUsers);
      }
    }

    // 5. If no matching account found across userAccounts, staff, or students lists, reject login
    if (!targetAccount) {
      setError("No account found matching those credentials. Please check your Admission Number, Staff Number, or Email address.");
      return;
    }

    // Verify password (default 1234 for all accounts)
    const trimmedPass = password.trim();
    if (trimmedPass !== "1234" && trimmedPass !== "123456" && trimmedPass !== targetAccount?.passwordHash) {
      setError("Invalid credentials. Default PIN/Password for Student & Staff accounts is 1234.");
      return;
    }

    // Update lastLogin timestamp in database
    const targetSchoolId = targetAccount?.schoolId !== "all" && targetAccount?.schoolId ? targetAccount.schoolId : selectedSchoolId;
    const finalEmail = targetAccount?.email || "student@eastportcollege.ac.ke";

    const updatedUsers = userAccounts.map(u => {
      if (u.id === targetAccount?.id) {
        return { ...u, lastLogin: new Date().toISOString() };
      }
      return u;
    });
    DTSchoolManagementDatabase.save("user_accounts", updatedUsers);

    // Trigger Login
    const loginRole = targetAccount?.role || UserRole.STUDENT;
    onLogin(targetSchoolId, loginRole, finalEmail, targetAccount?.fullName);
  };

  const handleQuickLogin = (role: UserRole) => {
    if (role === UserRole.SUPER_ADMIN) {
      onLogin(selectedSchoolId, role, "dongletechnologies@gmail.com", "Kevin Nyabuto");
    } else {
      const match = userAccounts.find(u => u.role === role && (u.schoolId === selectedSchoolId || u.schoolId === "all"));
      onLogin(selectedSchoolId, role, match?.email || "student@eastportcollege.ac.ke", match?.fullName);
    }
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes("@")) {
      setResetStatusMsg("Please enter a valid registered email address.");
      return;
    }
    setResetStatusMsg(`✅ Password reset link dispatched to ${resetEmail}. Check your inbox or contact the ICT department.`);
    setTimeout(() => {
      setShowResetModal(false);
      setResetStatusMsg("");
      setResetEmail("");
    }, 3500);
  };

  return (
    <div className="min-h-screen w-full bg-slate-100 font-sans relative flex items-center justify-center p-3 sm:p-6 md:p-10 selection:bg-rose-500 selection:text-white overflow-x-hidden">
      
      {/* Background Watermark Crest Image */}
      <div 
        className="fixed inset-0 bg-contain bg-center bg-no-repeat opacity-[0.08] pointer-events-none transition-all scale-110"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&q=80&w=2000')`
        }}
      />

      {/* Main Split Login Card Container */}
      <div className="w-full max-w-[1000px] bg-[#1e2022] rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 relative z-10 border border-slate-800 my-auto">
        
        {/* LEFT PANEL: Vibrant Gradient Banner & Welcome Seal (5 columns) */}
        <div className="md:col-span-5 relative bg-gradient-to-br from-[#3b52a5] via-[#92285a] to-[#ef3b4a] p-6 sm:p-8 md:p-10 flex flex-col justify-between text-center text-white min-h-[480px] md:min-h-[580px] overflow-hidden">
          
          {/* Subtle Background Radial Glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.15),transparent)] pointer-events-none" />

          {/* Top Section: Welcome Header */}
          <div className="relative z-10 pt-2 space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-wider uppercase drop-shadow-sm font-sans">
              WELCOME TO
            </h1>
            <div className="w-24 h-0.5 bg-white mx-auto rounded-full shadow-xs" />
          </div>

          {/* Middle Section: Circular Seal / Watermark Badge */}
          <div className="relative z-10 my-6 flex flex-col items-center justify-center">
            <div className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-full flex items-center justify-center p-2 bg-black/10 backdrop-blur-xs border border-white/20 shadow-2xl">
              {/* Circular Emblem Container */}
              <div className="w-full h-full rounded-full border-2 border-dashed border-white/30 flex flex-col items-center justify-center p-4 text-center relative overflow-hidden bg-black/20">
                <DongleLogo className="w-16 h-16 sm:w-20 sm:y-20 rounded-full shadow-lg mb-2" />
                <span className="text-[9px] font-black tracking-widest uppercase text-white/90 leading-tight">
                  EASTPORT INTERNATIONAL
                </span>
                <span className="text-[8px] font-bold tracking-widest text-white/75 uppercase">
                  TRAINING COLLEGE
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Info & Address */}
          <div className="relative z-10 space-y-3 pt-2 text-center">
            <p className="text-[11px] sm:text-xs font-bold leading-relaxed text-white/90 max-w-xs mx-auto drop-shadow-xs">
              Chai Plaza 2nd Floor (Kipchimatt Building), Kenyatta Street, Kericho CBD
            </p>
            <p className="text-[10px] font-mono text-emerald-300 font-semibold">
              P.O. Box 2112 - 20200, Kericho, Kenya
            </p>
            <div className="text-[10px] font-mono text-amber-200/90 space-y-0.5">
              <p>📞 +254 757 478 077 / +254 787 185 959</p>
              <p>✉️ eastportinternationalcollege@gmail.com</p>
              <p>🌐 www.eastportinternationalcollege.co.ke</p>
            </div>
            <h2 className="text-xs sm:text-sm font-black tracking-wide text-white drop-shadow-sm pt-1 uppercase">
              Welcome To World Class Training College
            </h2>

            {/* Social Media Button Icons */}
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <a href="#" onClick={(e) => e.preventDefault()} className="w-9 h-9 rounded-md bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-white transition-all shadow-xs">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </a>
              <a href="#" onClick={(e) => e.preventDefault()} className="w-9 h-9 rounded-md bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-white transition-all shadow-xs">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href="#" onClick={(e) => e.preventDefault()} className="w-9 h-9 rounded-md bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-white transition-all shadow-xs">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
              </a>
              <a href="#" onClick={(e) => e.preventDefault()} className="w-9 h-9 rounded-md bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-white transition-all shadow-xs">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </a>
            </div>
          </div>

          {/* Right Chevron Pointer Notch (Connecting Left and Right Panel) */}
          <div className="hidden md:block absolute right-0 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[22px] border-y-transparent border-r-[20px] border-r-[#1e2022] z-20" />
        </div>

        {/* RIGHT PANEL: Dark Form Container (7 columns) */}
        <div className="md:col-span-7 bg-[#1e2022] p-6 sm:p-10 md:p-12 flex flex-col justify-between space-y-6 text-left relative">
          
          {/* Top Logo Emblem */}
          <div className="flex flex-col items-center text-center space-y-3 pt-2">
            <div className="w-14 h-14 rounded-full bg-slate-900 border-2 border-amber-500/80 p-1 shadow-lg flex items-center justify-center">
              <DongleLogo className="w-full h-full rounded-full" />
            </div>
            
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug max-w-sm">
              Eastport International Training College
            </h2>
          </div>

          {/* Login Form */}
          <form onSubmit={handleCredentialSubmit} className="space-y-4 max-w-md mx-auto w-full pt-2">
            
            {/* Input 1: Admission No / Staff No / Email */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block px-1">
                Admission No., Staff No., or Email
              </label>
              <div className="w-full bg-[#e8eef8] border border-slate-300 rounded-full px-4 py-3 flex items-center gap-3 shadow-inner transition-all focus-within:ring-2 focus-within:ring-rose-500 focus-within:bg-white">
                <User className="w-5 h-5 text-slate-600 shrink-0" />
                <input
                  type="text"
                  placeholder="e.g. EIC-2026-0101, DIR-001, or email"
                  value={credentialNo}
                  onChange={(e) => handleCredentialInputChange(e.target.value)}
                  className="w-full bg-transparent text-slate-900 text-xs sm:text-sm font-bold placeholder-slate-500 outline-none"
                />
              </div>
            </div>

            {/* Input 2: Password / PIN */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block px-1">
                Password / Security PIN
              </label>
              <div className="w-full bg-[#e8eef8] border border-slate-300 rounded-full px-4 py-3 flex items-center gap-3 shadow-inner transition-all focus-within:ring-2 focus-within:ring-rose-500 focus-within:bg-white">
                <LockIcon className="w-5 h-5 text-slate-600 shrink-0" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent text-slate-900 text-xs sm:text-sm font-semibold placeholder-slate-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-500 hover:text-slate-800 transition-colors shrink-0"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember & Forgot Password Row */}
            <div className="flex items-center justify-between text-xs text-slate-300 px-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={rememberMe} 
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-rose-500 focus:ring-rose-500 focus:ring-offset-slate-900" 
                />
                <span className="font-bold text-white">Remember me</span>
              </label>

              <button 
                type="button"
                onClick={() => {
                  setShowResetModal(true);
                  setResetStatusMsg("");
                  setResetEmail("");
                }}
                className="text-rose-400 hover:text-rose-300 transition-colors text-xs font-semibold underline decoration-rose-500/50"
              >
                Forgot password?
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-3 rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit Login Button */}
            <button
              type="submit"
              className="w-full bg-[#25282c] hover:bg-[#2e3237] text-white font-extrabold text-sm py-3 px-6 rounded-full border border-slate-600/80 shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] mt-2"
            >
              <LogIn className="w-4 h-4 text-slate-300" />
              <span>Login</span>
            </button>

          </form>

          {/* Collapsible Quick Access Demo Accounts Drawer */}
          <div className="max-w-md mx-auto w-full pt-1">
            <button
              type="button"
              onClick={() => setShowQuickAccess(!showQuickAccess)}
              className="w-full flex items-center justify-between text-[11px] text-slate-400 hover:text-slate-200 bg-slate-900/60 hover:bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-xl transition-all cursor-pointer font-mono"
            >
              <span className="flex items-center gap-1.5 font-bold text-emerald-400">
                <Zap className="w-3.5 h-3.5" />
                Quick Login Portals (Director, Tutors, Support Staff, Students)
              </span>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-slate-500">Default PIN: 1234</span>
                {showQuickAccess ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>

            {showQuickAccess && (
              <div className="mt-2 p-3 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2 animate-in fade-in duration-200">
                <p className="text-[10px] text-slate-400 font-sans">
                  💡 Select any active institutional role below to access the management portal:
                </p>
                <div className="grid grid-cols-2 gap-1.5 text-xs font-sans">
                  {/* Student */}
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(UserRole.STUDENT)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 text-left rounded-lg text-slate-200 flex items-center gap-2 border border-slate-700/60"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <div className="truncate">
                      <span className="block font-bold">Student Portal</span>
                      <span className="text-[9px] text-slate-400">Adm: EIC-2026-0101</span>
                    </div>
                  </button>

                  {/* Principal / Director (School Admin) */}
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(UserRole.ADMIN)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 text-left rounded-lg text-slate-200 flex items-center gap-2 border border-slate-700/60"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <div className="truncate">
                      <span className="block font-bold">Principal / Director</span>
                      <span className="text-[9px] text-slate-400">School Admin (DIR-001)</span>
                    </div>
                  </button>

                  {/* Campus Administrator */}
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(UserRole.DEPUTY_PRINCIPAL)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 text-left rounded-lg text-slate-200 flex items-center gap-2 border border-slate-700/60"
                  >
                    <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <div className="truncate">
                      <span className="block font-bold">Administrator</span>
                      <span className="text-[9px] text-slate-400">Staff No: STF-101</span>
                    </div>
                  </button>

                  {/* Tutor / Lecturer */}
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(UserRole.TEACHER)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 text-left rounded-lg text-slate-200 flex items-center gap-2 border border-slate-700/60"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <div className="truncate">
                      <span className="block font-bold">Tutor / Lecturer</span>
                      <span className="text-[9px] text-slate-400">Staff No: TUT-001</span>
                    </div>
                  </button>

                  {/* Finance / Bursar */}
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(UserRole.ACCOUNTANT)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 text-left rounded-lg text-slate-200 flex items-center gap-2 border border-slate-700/60"
                  >
                    <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <div className="truncate">
                      <span className="block font-bold">Finance / Bursar</span>
                      <span className="text-[9px] text-slate-400">Staff No: FIN-001</span>
                    </div>
                  </button>

                  {/* Librarian */}
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(UserRole.LIBRARIAN)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 text-left rounded-lg text-slate-200 flex items-center gap-2 border border-slate-700/60"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <div className="truncate">
                      <span className="block font-bold">Librarian</span>
                      <span className="text-[9px] text-slate-400">Staff No: LIB-001</span>
                    </div>
                  </button>

                  {/* Receptionist */}
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(UserRole.RECEPTIONIST)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 text-left rounded-lg text-slate-200 flex items-center gap-2 border border-slate-700/60"
                  >
                    <Users className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <div className="truncate">
                      <span className="block font-bold">Receptionist</span>
                      <span className="text-[9px] text-slate-400">Staff No: REC-001</span>
                    </div>
                  </button>

                  {/* Security Guard / Gate Keeper */}
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(UserRole.SECURITY_GUARD)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 text-left rounded-lg text-slate-200 flex items-center gap-2 border border-slate-700/60"
                  >
                    <Shield className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                    <div className="truncate">
                      <span className="block font-bold">Gate Security</span>
                      <span className="text-[9px] text-slate-400">Staff No: SEC-001</span>
                    </div>
                  </button>

                  {/* System Developer (Super Admin) */}
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(UserRole.SUPER_ADMIN)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 text-left rounded-lg text-slate-200 flex items-center gap-2 border border-slate-700/60"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <div className="truncate">
                      <span className="block font-bold">System Developer</span>
                      <span className="text-[9px] text-slate-400">Super Admin</span>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer Copyright */}
          <div className="text-[11px] text-slate-500 text-center pt-4 font-sans border-t border-slate-800/80">
            © {new Date().getFullYear()} Eastport College Management system - Powered by{" "}
            <a 
              href={DONGLE_TECHNOLOGIES_URL} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-slate-400 hover:text-rose-400 underline decoration-slate-600 hover:decoration-rose-400 transition-colors font-medium inline-flex items-center gap-0.5"
              title="Visit Dongle Technologies"
            >
              Dongle Technologies
            </a>.
          </div>

        </div>

      </div>

      {/* Forgot Password Reset Email Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1e2022] border border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 text-white animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-lg text-white flex items-center gap-2">
                <LockIcon className="w-5 h-5 text-rose-500" />
                Reset Account Password
              </h3>
              <button 
                onClick={() => setShowResetModal(false)}
                className="text-slate-400 hover:text-white text-lg font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Please enter your registered <strong className="text-white">Email Address</strong> below. A secure password reset link and verification code will be sent to your inbox.
            </p>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-3">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. user@eastportcollege.ac.ke or your.name@gmail.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-xs font-semibold placeholder-slate-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              {resetStatusMsg && (
                <div className={`text-xs p-3 rounded-xl ${resetStatusMsg.startsWith("✅") ? "bg-emerald-950/80 border border-emerald-800 text-emerald-200" : "bg-rose-950/80 border border-rose-800 text-rose-200"}`}>
                  {resetStatusMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold rounded-xl shadow-md transition-all"
                >
                  Send Reset Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

