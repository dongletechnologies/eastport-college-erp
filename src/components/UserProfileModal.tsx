import React, { useState } from "react";
import {
  User,
  Mail,
  Phone,
  Shield,
  MapPin,
  Calendar,
  CheckCircle2,
  X,
  Lock as LockIcon,
  Award,
  BookOpen,
  Briefcase,
  Key,
  Clock,
  Edit3,
  Save,
  Activity,
  Building,
  Sliders,
  ShieldCheck,
  Check,
  RotateCcw,
  AlertTriangle,
  Smartphone,
  Info,
  Eye,
  EyeOff,
  AlertCircle,
  RefreshCw,
  Camera,
  Upload,
  Trash2,
  Sparkles,
  Image as ImageIcon,
  QrCode,
  Download,
  LogOut
} from "lucide-react";
import QRCode from "qrcode";
import { UserRole, Staff, Student, SystemAuditLog, UserAccount, ProfileFieldEditPolicy, StudentLoginPolicy, StaffLoginPolicy } from "../types";
import { EastportCollegeDatabase } from "../db";
import { RoleIcon } from "./RoleIcon";
import { getProfilePhotoUrl } from "../lib/avatarUtils";
import { getUserProfile, persistUserProfileUpdate } from "../lib/userProfileSync";
import { ProfilePolicyService } from "../lib/profilePolicyService";
import { StudentLoginPolicyService } from "../services/studentLoginPolicyService";
import { StaffLoginPolicyService } from "../services/staffLoginPolicyService";
import { validateCustomPassword } from "../lib/passwordPolicy";
import { formatDate } from "../lib/dateUtils";
import { PasswordRequirementsBadge } from "./PasswordRequirementsBadge";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout?: () => void;
  role: UserRole;
  schoolName?: string;
  staffMembers?: Staff[];
  studentsList?: Student[];
  auditLogs?: SystemAuditLog[];
}

const DEVELOPER_AVATAR_PRESETS = [
  { name: "Executive Tech Lead", url: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80" },
  { name: "DevOps Engineer", url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80" },
  { name: "Systems Architect", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80" },
  { name: "Senior Analyst", url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80" },
  { name: "Cybersecurity Specialist", url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80" },
  { name: "Software Director", url: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=400&auto=format&fit=crop&q=80" }
];

export function UserProfileModal({
  isOpen,
  onClose,
  onLogout,
  role,
  schoolName = "Eastport International Training College",
  staffMembers = [],
  studentsList = [],
  auditLogs = []
}: UserProfileModalProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "security" | "activity" | "governance">("overview");
  const [isEditing, setIsEditing] = useState(false);
  const [savedSuccessMessage, setSavedSuccessMessage] = useState("");
  const [policySuccessMessage, setPolicySuccessMessage] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [nationalIdInput, setNationalIdInput] = useState("");
  const [stationInput, setStationInput] = useState("");
  const [fullNameInput, setFullNameInput] = useState("");
  const [bioInput, setBioInput] = useState("");
  const [photoUrlInput, setPhotoUrlInput] = useState<string>("");
  const [policy, setPolicy] = useState<ProfileFieldEditPolicy>(() => ProfilePolicyService.getPolicy());
  const [loginPolicy, setLoginPolicy] = useState<StudentLoginPolicy>(() => 
    StudentLoginPolicyService.getPolicy()
  );
  const [loginPolicyMsg, setLoginPolicyMsg] = useState<string>("");
  const [staffPolicy, setStaffPolicy] = useState<StaffLoginPolicy>(() =>
    StaffLoginPolicyService.getPolicy()
  );
  const [staffPolicyMsg, setStaffPolicyMsg] = useState<string>("");

  // Password Change state for Security tab
  const [showPasswordChangeForm, setShowPasswordChangeForm] = useState(false);
  const [newPasswordVal, setNewPasswordVal] = useState("");
  const [confirmPasswordVal, setConfirmPasswordVal] = useState("");
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // File input ref for avatar
  const avatarFileInputRef = React.useRef<HTMLInputElement>(null);

  // Dynamic user profile resolution with full multi-table fallback
  const user = getUserProfile(role);

  // Digital Verification QR Pass for Students
  const [studentQrDataUrl, setStudentQrDataUrl] = useState<string>("");

  React.useEffect(() => {
    if (role === UserRole.STUDENT && isOpen) {
      const schoolProfile = (EastportCollegeDatabase.get("profile") as any) || {};
      const collegeName = schoolProfile.name || schoolName || "Eastport International Training College";
      const tvetaReg = schoolProfile.moeRegNumber || "TVETA/REG/COLLEGE/00341";
      const campusAddress = schoolProfile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD";

      const qrPayload = `${collegeName.toUpperCase()} - OFFICIAL TVETA STUDENT VERIFICATION PASS
----------------------------------------------------------------------
INSTITUTION: ${collegeName} (${tvetaReg})
STUDENT ADMISSION NO: ${user.idNumber || user.tscNo || "N/A"}
STUDENT FULL NAME: ${user.fullName}
PROGRAM / COURSE: ${user.department || "TVETA Enrolled Program"}
CAMPUS LOCATION: ${campusAddress}
SECURITY TOKEN: EITC-PASS-${user.idNumber || "STUDENT"}-${Date.now()}
STATUS: Active TVETA Student
AUTHORIZED BY: Academic Registrar & Principal Office
POWERED BY: Dongle Technologies Ltd.
----------------------------------------------------------------------
Notice: Physical PVC ID cards are printed and issued exclusively by the Academic Registry.`;

      QRCode.toDataURL(qrPayload, {
        width: 260,
        margin: 1,
        color: { dark: "#0f172a", light: "#ffffff" }
      })
        .then(url => setStudentQrDataUrl(url))
        .catch(err => console.error("QR Code generation error:", err));
    }
  }, [role, isOpen, user, schoolName]);

  // Determine permissions based on active role and policy
  const isAdminRole =
    role === UserRole.SYSTEM_DEVELOPER ||
    role === UserRole.SUPER_ADMIN ||
    role === UserRole.ADMIN ||
    role === UserRole.PRINCIPAL ||
    role === UserRole.DEPUTY_PRINCIPAL;

  const isStudent = role === UserRole.STUDENT;
  const isParent = role === UserRole.PARENT;
  const isStaff = !isAdminRole && !isStudent && !isParent;

  // Field edit permissions
  const isNameEditable = isAdminRole || (isStudent ? policy.allowStudentNameEdit : isStaff ? policy.allowStaffNameEdit : false);
  const isPhoneEditable = isAdminRole || (isStudent ? policy.allowStudentPhoneEdit : isStaff ? policy.allowStaffPhoneEdit : isParent ? policy.allowParentPhoneEdit : false);
  const isEmailEditable = isAdminRole || (isStudent ? policy.allowStudentEmailEdit : isStaff ? policy.allowStaffEmailEdit : isParent ? policy.allowParentEmailEdit : false);
  const isNationalIdEditable = isAdminRole || (isStudent ? policy.allowStudentNationalIdEdit : false);
  const isBioEditable = isAdminRole || (isStudent ? policy.allowStudentBioEdit : isStaff ? policy.allowStaffBioEdit : true);
  const isPhotoEditable = !isStudent; // Super Admin, Developer, Admin & Staff can update their own avatar

  const savePhotoUrl = (newUrl: string) => {
    setPhotoUrlInput(newUrl);

    persistUserProfileUpdate({
      role,
      userId: user.id,
      admissionNo: isStudent ? (user.idNumber || user.tscNo) : undefined,
      employeeNo: !isStudent && !isParent ? (user.idNumber || user.tscNo) : undefined,
      fullName: fullNameInput || user.fullName,
      phone: phoneInput || user.phone,
      email: emailInput || user.email,
      station: stationInput || user.station,
      bio: bioInput || user.bio,
      photoUrl: newUrl
    });

    setSavedSuccessMessage(newUrl ? "Profile photo & avatar updated successfully!" : "Profile photo reset to standard generated avatar.");
    setTimeout(() => setSavedSuccessMessage(""), 3500);
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file (JPEG, PNG, WebP).");
      return;
    }

    if (file.size > 6 * 1024 * 1024) {
      alert("Image is too large. Please select an image under 6MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxDim = 800;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const optimized = canvas.toDataURL("image/jpeg", 0.88);
            savePhotoUrl(optimized);
          } else {
            savePhotoUrl(dataUrl);
          }
        };
        img.src = dataUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  React.useEffect(() => {
    if (isOpen) {
      const u = getUserProfile(role);
      setFullNameInput(u.fullName || "");
      setPhoneInput(u.phone || "");
      setEmailInput(u.email || "");
      setNationalIdInput(u.nationalId || u.upi || "");
      setStationInput(u.station || "");
      setBioInput(u.bio || "");
      setPhotoUrlInput(u.photoUrl || "");
      setIsEditing(false);
      setSavedSuccessMessage("");
      setPolicySuccessMessage("");
      setActiveTab("overview");
      setPolicy(ProfilePolicyService.getPolicy());
      setLoginPolicy(StudentLoginPolicyService.getPolicy());
      setStaffPolicy(StaffLoginPolicyService.getPolicy());
      setLoginPolicyMsg("");
      setStaffPolicyMsg("");
    }
  }, [isOpen, role]);

  if (!isOpen) return null;

  const handleSaveProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsEditing(false);

    persistUserProfileUpdate({
      role,
      userId: user.id,
      admissionNo: isStudent ? (user.idNumber || user.tscNo) : undefined,
      employeeNo: !isStudent && !isParent ? (user.idNumber || user.tscNo) : undefined,
      fullName: (isNameEditable && fullNameInput.trim()) ? fullNameInput.trim() : user.fullName,
      phone: (isPhoneEditable && phoneInput.trim()) ? phoneInput.trim() : user.phone,
      email: (isEmailEditable && emailInput.trim()) ? emailInput.trim() : user.email,
      nationalId: (isNationalIdEditable && nationalIdInput.trim()) ? nationalIdInput.trim() : (user.nationalId || undefined),
      station: stationInput.trim() || user.station,
      bio: (isBioEditable && bioInput.trim()) ? bioInput.trim() : user.bio,
      photoUrl: photoUrlInput !== undefined ? photoUrlInput : user.photoUrl
    });

    setSavedSuccessMessage("Personal profile & contact details updated successfully!");
    setTimeout(() => setSavedSuccessMessage(""), 3500);
  };

  const handleTogglePolicyField = (field: keyof ProfileFieldEditPolicy) => {
    const updated = {
      ...policy,
      [field]: !policy[field],
      lastUpdated: new Date().toISOString(),
      updatedBy: user.fullName || "Administrator"
    };
    setPolicy(updated);
    ProfilePolicyService.savePolicy(updated, user.fullName || "Administrator");
    setPolicySuccessMessage(`Policy updated: '${String(field)}' is now ${updated[field] ? "ALLOWED" : "LOCKED"}.`);
    setTimeout(() => setPolicySuccessMessage(""), 3500);
  };

  const handleToggleLoginPolicyField = (field: keyof StudentLoginPolicy) => {
    if (field === "allowAdmissionNo") return; // Admission number is mandatory
    const updated = {
      ...loginPolicy,
      [field]: !loginPolicy[field],
      lastUpdated: new Date().toISOString(),
      updatedBy: user.fullName || "Administrator"
    };
    setLoginPolicy(updated);
    StudentLoginPolicyService.savePolicy(updated, user.fullName || "Administrator");
    setLoginPolicyMsg(`Student Login Policy updated: '${String(field)}' is now ${updated[field] ? "ENABLED" : "DISABLED"}.`);
    setTimeout(() => setLoginPolicyMsg(""), 3500);
  };

  const handleToggleStaffPolicyField = (field: keyof StaffLoginPolicy) => {
    if (field === "allowStaffId") return; // Staff ID is mandatory
    const updated = {
      ...staffPolicy,
      [field]: !staffPolicy[field],
      lastUpdated: new Date().toISOString(),
      updatedBy: user.fullName || "Administrator"
    };
    setStaffPolicy(updated);
    StaffLoginPolicyService.savePolicy(updated, user.fullName || "Administrator");
    setStaffPolicyMsg(`Staff Login Policy updated: '${String(field)}' is now ${updated[field] ? "ENABLED" : "DISABLED"}.`);
    setTimeout(() => setStaffPolicyMsg(""), 3500);
  };

  const handleResetPolicy = () => {
    const def = ProfilePolicyService.resetToDefaults(user.fullName || "Administrator");
    setPolicy(def);
    const defLogin = StudentLoginPolicyService.resetToDefaults(user.fullName || "Administrator");
    setLoginPolicy(defLogin);
    const defStaff = StaffLoginPolicyService.resetToDefaults(user.fullName || "Administrator");
    setStaffPolicy(defStaff);
    setPolicySuccessMessage("Profile & authentication policies reset to strict institutional defaults (Admission Number & Staff ID strictly enforced; Super Admin unrestricted).");
    setTimeout(() => setPolicySuccessMessage(""), 3500);
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    const validation = validateCustomPassword(newPasswordVal);
    if (!validation.isValid) {
      setPasswordError(validation.errors[0] || "Password does not meet the security requirements.");
      return;
    }

    if (newPasswordVal !== confirmPasswordVal) {
      setPasswordError("New password and confirmation password do not match. Please re-enter.");
      return;
    }

    setIsUpdatingPassword(true);

    try {
      persistUserProfileUpdate({
        role,
        userId: user.id,
        admissionNo: isStudent ? (user.idNumber || user.tscNo) : undefined,
        employeeNo: !isStudent && !isParent ? (user.idNumber || user.tscNo) : undefined,
        fullName: fullNameInput || user.fullName,
        phone: phoneInput || user.phone,
        email: emailInput || user.email,
        password: newPasswordVal.trim(),
        mustChangePassword: false
      });

      setPasswordSuccess("Your secret portal password has been successfully updated!");
      setNewPasswordVal("");
      setConfirmPasswordVal("");
      setTimeout(() => {
        setShowPasswordChangeForm(false);
        setPasswordSuccess("");
      }, 3000);
    } catch (err: any) {
      setPasswordError("Failed to update password. Please try again.");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Filter audit logs for user
  const safeAuditLogs = Array.isArray(auditLogs) ? auditLogs : [];
  const userLogs = safeAuditLogs.length > 0
    ? safeAuditLogs.slice(0, 5)
    : [
        { id: "1", action: "Session Login", user: user?.fullName || "User", details: "Logged into portal workspace", module: "Auth", timestamp: "Today, 08:30 AM" },
        { id: "2", action: "Report View", user: user?.fullName || "User", details: "Viewed term academic records", module: "Academics", timestamp: "Today, 09:15 AM" },
        { id: "3", action: "Audit Ledger", user: user?.fullName || "User", details: "Verified system permissions", module: "System", timestamp: "Yesterday, 04:45 PM" }
      ];

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header Banner */}
        <div className="bg-slate-900 text-white p-5 relative overflow-hidden shrink-0 border-b border-slate-800">
          <div className="absolute right-0 top-0 bottom-0 w-64 bg-gradient-to-l from-slate-800/80 to-transparent pointer-events-none" />
          
          <button
            type="button"
            id="btn-close-user-profile-x"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="absolute top-4 right-4 text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 transition-colors cursor-pointer z-30"
            title="Close User Profile Dossier"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Hidden File Input for Avatar Photo Upload */}
          <input
            ref={avatarFileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleAvatarFileChange}
          />

          <div className="flex items-center gap-4 relative z-10">
            {/* User Avatar Circle */}
            <div className="relative shrink-0 group/avatar">
              <div className="w-16 h-16 rounded-2xl bg-slate-800 border-2 border-slate-700 overflow-hidden shadow-md relative">
                <img
                  src={getProfilePhotoUrl(fullNameInput || user.fullName, undefined, role, photoUrlInput || user.photoUrl)}
                  alt={fullNameInput || user.fullName || "User Dossier"}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {isPhotoEditable && (
                  <button
                    type="button"
                    onClick={() => avatarFileInputRef.current?.click()}
                    title="Upload Custom Profile Photo / Avatar"
                    className="absolute inset-0 bg-slate-950/65 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer"
                  >
                    <Camera className="w-5 h-5 text-emerald-400" />
                    <span className="text-[8px] font-bold mt-0.5">Change</span>
                  </button>
                )}
              </div>
              {isPhotoEditable ? (
                <button
                  type="button"
                  onClick={() => avatarFileInputRef.current?.click()}
                  title="Upload / Change Profile Photo"
                  className="absolute -bottom-1 -right-1 bg-indigo-600 hover:bg-indigo-500 text-white p-1 rounded-full border-2 border-slate-900 shadow-sm flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Camera className="w-2.5 h-2.5" />
                </button>
              ) : (
                <div
                  className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-950 p-1 rounded-full border-2 border-slate-900 shadow-sm flex items-center justify-center"
                  title="Official Biometric Passport Photo • Governed by Academic Registry"
                >
                  <LockIcon className="w-2.5 h-2.5 text-slate-950" />
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white tracking-tight">{fullNameInput || user.fullName}</h3>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Active Session
                </span>
              </div>

              <div className="flex items-center gap-2 mt-1 text-xs text-slate-300 font-medium">
                <RoleIcon role={role} className="w-3.5 h-3.5 text-slate-300" />
                <span className="font-bold text-slate-200">{user.title}</span>
                <span>•</span>
                <span className="text-slate-400">{schoolName}</span>
              </div>

              <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400 font-mono">
                <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700">{user.tscNo}</span>
                <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700">{user.department}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="bg-slate-100/80 px-5 pt-3 pb-0 border-b border-slate-200 flex items-center justify-between shrink-0 overflow-x-auto">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`pb-2.5 px-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 shrink-0 ${
                activeTab === "overview"
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Personal Profile</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("security");
                setIsEditing(false);
              }}
              className={`pb-2.5 px-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 shrink-0 ${
                activeTab === "security"
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Security & Privileges</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("activity");
                setIsEditing(false);
              }}
              className={`pb-2.5 px-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 shrink-0 ${
                activeTab === "activity"
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Activity Log</span>
            </button>

            {isAdminRole && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("governance");
                  setIsEditing(false);
                }}
                className={`pb-2.5 px-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 shrink-0 ${
                  activeTab === "governance"
                    ? "border-indigo-600 text-indigo-700 font-extrabold"
                    : "border-transparent text-indigo-600/80 hover:text-indigo-900"
                }`}
              >
                <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                <span>Admin Field Governance</span>
                <span className="bg-indigo-100 text-indigo-800 text-[9px] font-bold px-1.5 py-0.2 rounded">
                  Admin
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Success Alert Banner */}
        {savedSuccessMessage && (
          <div className="bg-emerald-50 border-b border-emerald-200 p-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2 px-5 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedSuccessMessage}</span>
          </div>
        )}

        {policySuccessMessage && (
          <div className="bg-indigo-50 border-b border-indigo-200 p-2.5 text-xs font-bold text-indigo-800 flex items-center gap-2 px-5 animate-fade-in">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>{policySuccessMessage}</span>
          </div>
        )}

        {/* Tab Body Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* Detail Grid / Form */}
              {isEditing ? (
                <form onSubmit={handleSaveProfile} className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                    <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Edit3 className="w-4 h-4 text-indigo-600" />
                      <span>Edit Personal Profile & Bio</span>
                    </h4>
                    {!isAdminRole && (
                      <span className="text-[10px] text-slate-500 flex items-center gap-1 bg-white border border-slate-200 px-2 py-0.5 rounded-full font-medium">
                        <LockIcon className="w-3 h-3 text-slate-400" />
                        Admin Policy Governed
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Full Name Field */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Full Name
                        </label>
                        {isNameEditable ? (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                            Editable
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" />
                            Registry Locked
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={fullNameInput}
                        disabled={!isNameEditable}
                        onChange={(e) => setFullNameInput(e.target.value)}
                        className={`w-full border rounded-lg p-2 text-xs font-semibold ${
                          isNameEditable
                            ? "bg-white border-slate-300 text-slate-800 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                            : "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed select-none"
                        }`}
                        placeholder="e.g. Kevin Nyabuto"
                      />
                      {!isNameEditable && (
                        <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                          <Info className="w-3 h-3 text-slate-400 shrink-0" />
                          {isStudent
                            ? "Official student name registered with KNEC/TVETA. Locked by Academic Registry."
                            : "Official staff name locked by HR. Contact Administration to update."}
                        </p>
                      )}
                    </div>

                    {/* Admission Number / Registration ID Field */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          {isStudent ? "Admission Number (ADM NO)" : "Registration / Staff ID"}
                        </label>
                        <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                          <LockIcon className="w-2.5 h-2.5" />
                          Registry Locked
                        </span>
                      </div>
                      <input
                        type="text"
                        value={user.idNumber || user.tscNo || "N/A"}
                        disabled
                        className="w-full border rounded-lg p-2 text-xs font-semibold font-mono bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed select-none"
                      />
                      <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                        <Info className="w-3 h-3 text-slate-400 shrink-0" />
                        {isStudent
                          ? "Official institutional Admission Number locked by Academic Registry."
                          : "Official staff registration number locked by HR."}
                      </p>
                    </div>

                    {/* Phone Number Field */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Phone Number (SMS OTP Login)
                        </label>
                        {isPhoneEditable ? (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                            Editable
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" />
                            Registry Locked
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={phoneInput}
                        disabled={!isPhoneEditable}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        className={`w-full border rounded-lg p-2 text-xs font-semibold font-mono ${
                          isPhoneEditable
                            ? "bg-white border-slate-300 text-slate-800 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                            : "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed select-none"
                        }`}
                        placeholder="e.g. 0704247729"
                      />
                      {!isPhoneEditable ? (
                        <p className="text-[10px] text-amber-700/80 mt-1 flex items-center gap-1">
                          <LockIcon className="w-3 h-3 text-amber-600 shrink-0" />
                          {isStudent
                            ? "Official registered student phone for SMS OTP verification. Locked by Academic Registry. Contact Administration to update."
                            : "Phone editing is currently locked by Administrator policy. Contact Admin to update."}
                        </p>
                      ) : (
                        <p className="text-[10px] text-emerald-600 mt-1 font-medium">
                          Active phone number used for SMS OTP fast login and portal alerts.
                        </p>
                      )}
                    </div>

                    {/* Email Field */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Email Address
                        </label>
                        {isEmailEditable ? (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                            Editable
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" />
                            Registry Locked
                          </span>
                        )}
                      </div>
                      <input
                        type="email"
                        value={emailInput}
                        disabled={!isEmailEditable}
                        onChange={(e) => setEmailInput(e.target.value)}
                        className={`w-full border rounded-lg p-2 text-xs font-semibold ${
                          isEmailEditable
                            ? "bg-white border-slate-300 text-slate-800 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                            : "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed select-none"
                        }`}
                        placeholder="e.g. yourname@gmail.com"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">
                        {isStudent 
                          ? "Official student email address locked by Academic Registry. Contact Registrar to update." 
                          : "Personal or institutional email address for notifications and correspondence."}
                      </p>
                    </div>

                    {/* National ID / Student ID / UPI Field */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          {isStudent ? "National ID / Student ID / NEMIS" : "National ID / ID Number"}
                        </label>
                        {isNationalIdEditable ? (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                            Editable
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" />
                            Registry Locked
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={nationalIdInput}
                        disabled={!isNationalIdEditable}
                        onChange={(e) => setNationalIdInput(e.target.value)}
                        className={`w-full border rounded-lg p-2 text-xs font-semibold font-mono ${
                          isNationalIdEditable
                            ? "bg-white border-slate-300 text-slate-800 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                            : "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed select-none"
                        }`}
                        placeholder={isStudent ? "e.g. 38472910, 12345678 or NEMIS/UPI" : "e.g. 29871029"}
                      />
                      <p className="text-[10px] text-slate-400 mt-1">
                        {isStudent 
                          ? "Official National ID / NEMIS / UPI registered with TVETA & KNEC. Locked by Academic Registry." 
                          : "Government National ID Number for institutional HR compliance."}
                      </p>
                    </div>

                    {/* Station / Desk Field */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Station / Office Location
                        </label>
                      </div>
                      <input
                        type="text"
                        value={stationInput}
                        disabled={isStudent}
                        onChange={(e) => setStationInput(e.target.value)}
                        className={`w-full border rounded-lg p-2 text-xs font-semibold ${
                          !isStudent
                            ? "bg-white border-slate-300 text-slate-800 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                            : "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed"
                        }`}
                        placeholder="e.g. Administration Desk"
                      />
                    </div>
                  </div>

                  {/* Bio Field */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        Personal Statement & Responsibilities
                      </label>
                      {isBioEditable && (
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                          Editable
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      value={bioInput}
                      disabled={!isBioEditable}
                      onChange={(e) => setBioInput(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                      placeholder="Write brief personal bio and responsibilities..."
                    />
                  </div>

                  {/* Profile Avatar / Photo Customization Section (Super Admin, Developer, Staff) */}
                  {isPhotoEditable && (
                    <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-3 mt-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
                            <Camera className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-800 block">
                              Profile Photo & Avatar Customization
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              Upload your photo from your device, enter a custom image URL, or choose a preset
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => avatarFileInputRef.current?.click()}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload From Device</span>
                        </button>
                      </div>

                      {/* Custom Image URL Input */}
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                          Direct Image / Avatar URL (Web, GitHub, Unsplash, or CDN)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="url"
                            value={photoUrlInput}
                            onChange={(e) => setPhotoUrlInput(e.target.value)}
                            placeholder="https://images.unsplash.com/... or https://github.com/..."
                            className="flex-1 bg-white border border-slate-300 text-slate-800 rounded-lg px-3 py-2 text-xs font-mono font-medium focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                          />
                          {photoUrlInput && (
                            <button
                              type="button"
                              onClick={() => savePhotoUrl("")}
                              title="Reset to System Default Avatar"
                              className="px-2.5 py-2 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 rounded-lg text-xs font-bold transition-colors border border-slate-200 cursor-pointer flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Reset</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Quick 1-Click Avatar Presets */}
                      <div className="pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-2 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          Quick Presets ({isAdminRole ? "Developer & Executive Portraits" : "Professional Portraits"})
                        </span>
                        <div className="grid grid-cols-6 gap-2">
                          {DEVELOPER_AVATAR_PRESETS.map((preset, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => savePhotoUrl(preset.url)}
                              title={preset.name}
                              className={`relative rounded-xl overflow-hidden border-2 transition-all p-0.5 cursor-pointer aspect-square group ${
                                photoUrlInput === preset.url
                                  ? "border-indigo-600 ring-2 ring-indigo-300"
                                  : "border-slate-200 hover:border-indigo-400"
                              }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.name}
                                className="w-full h-full object-cover rounded-lg"
                              />
                              <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[8px] font-bold text-center px-0.5 leading-tight rounded-lg">
                                {preset.name.split(" ")[0]}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </form>
              ) : (
                <>
                  {/* Bio Summary Card */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                      Role Responsibilities & Bio
                    </h4>
                    <p className="text-xs text-slate-650 leading-relaxed font-sans">{bioInput || user.bio}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Email Address</span>
                        {emailInput || user.email ? (
                          <span className="text-xs font-bold text-slate-800 font-mono mt-0.5 block">{emailInput || user.email}</span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic block mt-0.5">
                            No email registered (Click &quot;Edit Profile&quot; to add your Gmail)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Contact Phone</span>
                          <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-mono">
                            OTP Active
                          </span>
                        </div>
                        <span className="text-xs font-bold text-slate-800 font-mono mt-0.5 block">{phoneInput || user.phone}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <Building className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Department / Course</span>
                        <span className="text-xs font-bold text-slate-800 mt-0.5 block">{user.department}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Workstation / Desk</span>
                        <span className="text-xs font-bold text-slate-800 mt-0.5 block">{stationInput || user.station}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          {isStudent ? "Admission / Student No" : "Registration / Staff ID"}
                        </span>
                        <span className="text-xs font-bold text-slate-800 font-mono mt-0.5 block">
                          {user.idNumber || user.tscNo}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <Shield className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          {isStudent ? "National ID / Student ID" : "National ID / ID Number"}
                        </span>
                        {nationalIdInput || user.nationalId ? (
                          <span className="text-xs font-bold text-slate-800 font-mono mt-0.5 block">
                            {nationalIdInput || user.nationalId}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic block mt-0.5">
                            Not added (Click &quot;Edit Profile&quot; to add)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">System Access Since</span>
                        <span className="text-xs font-bold text-slate-800 mt-0.5 block">{user.joinDate}</span>
                      </div>
                    </div>

                    {/* Official Biometric Photo Governance Card & Digital QR Pass for Students */}
                    {isStudent && (
                      <>
                        <div className="md:col-span-2 p-3.5 bg-amber-50/80 border border-amber-200/90 rounded-xl flex items-start gap-3">
                          <div className="p-2 bg-amber-100 rounded-lg text-amber-800 shrink-0 mt-0.5">
                            <LockIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10.5px] font-black text-amber-900 uppercase tracking-wider block">
                                Official Biometric Passport Photo • Registry Governed
                              </span>
                            </div>
                            <p className="text-[11px] text-amber-800/90 mt-0.5 leading-relaxed font-sans">
                              Your biometric passport photo is locked and governed strictly by the Academic Registrar &amp; Administration for your Student PVC ID Card, Examination Hall Passes, and Official KNEC/TVETA Transcripts. In accordance with college security protocol, students cannot self-modify this photo. Visit the Academic Registry Office for photo recapture.
                            </p>
                          </div>
                        </div>

                        {/* Digital Verification QR Pass (Student Self-Service View) */}
                        <div className="md:col-span-2 p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-150">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                                <QrCode className="w-4 h-4" />
                              </div>
                              <div>
                                <h4 className="font-black text-xs uppercase tracking-wider text-slate-800">
                                  Digital Student Verification QR Pass
                                </h4>
                                <p className="text-[10px] text-slate-500">Official TVETA Campus Security &amp; Access Token • Powered by Dongle Technologies Ltd.</p>
                              </div>
                            </div>
                            <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                              <span>Active Token</span>
                            </span>
                          </div>

                          <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                            <div className="w-28 h-28 rounded-xl bg-white p-2 border border-slate-300 shadow-xs shrink-0 flex items-center justify-center">
                              {studentQrDataUrl ? (
                                <img src={studentQrDataUrl} alt="Student Verification QR" className="w-full h-full object-contain" />
                              ) : (
                                <QrCode className="w-14 h-14 text-slate-400" />
                              )}
                            </div>
                            <div className="space-y-1 min-w-0 text-left w-full">
                              <span className="text-[9px] font-bold uppercase text-slate-400 block">Student Identity</span>
                              <h5 className="font-black text-xs uppercase text-slate-900 truncate">{user.fullName}</h5>
                              <p className="font-mono text-xs text-indigo-700 font-bold">ADM: {user.idNumber || user.tscNo}</p>
                              <p className="text-[10px] text-slate-600 truncate">{user.department}</p>
                              <p className="text-[10px] text-emerald-700 font-bold">Status: Active TVETA Student</p>
                            </div>
                          </div>

                          <div className="p-2.5 bg-slate-100 rounded-lg text-[10px] text-slate-600 leading-snug flex items-start gap-2">
                            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                            <span>
                              <strong>Physical PVC ID Card Notice:</strong> Physical ID cards are printed and issued by the <strong>Academic Registrar &amp; Principal&apos;s Office</strong>. Present this digital QR pass at campus entry gates, library turnstiles, and exam check-in.
                            </span>
                          </div>

                          {studentQrDataUrl && (
                            <div className="text-right pt-1">
                              <a
                                href={studentQrDataUrl}
                                download={`EITC_QR_PASS_${user.idNumber || "STUDENT"}.png`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-all cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Download QR Pass</span>
                              </a>
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-slate-700" />
                  System Permission Tier
                </h4>
                <p className="text-xs text-slate-600 font-medium">{user.accessLevel}</p>
              </div>

              {/* Password Management Card */}
              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
                      <Key className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Portal Access Password</h4>
                      <p className="text-[10px] text-slate-400">
                        {showPasswordChangeForm ? "Create a secure custom password meeting institutional complexity rules." : "Protect your portal with a secret password."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordChangeForm(!showPasswordChangeForm);
                      setPasswordError("");
                      setPasswordSuccess("");
                      setNewPasswordVal("");
                      setConfirmPasswordVal("");
                    }}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-lg transition-colors border border-indigo-200 cursor-pointer flex items-center gap-1"
                  >
                    {showPasswordChangeForm ? (
                      <span>Cancel</span>
                    ) : (
                      <>
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Change Password</span>
                      </>
                    )}
                  </button>
                </div>

                {passwordSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{passwordSuccess}</span>
                  </div>
                )}

                {showPasswordChangeForm && (
                  <form onSubmit={handleUpdatePassword} className="pt-2 border-t border-slate-100 space-y-3.5 animate-in fade-in duration-150">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* New Password */}
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                          New Custom Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPasswordText ? "text" : "password"}
                            required
                            placeholder="e.g. Pass@2025"
                            value={newPasswordVal}
                            onChange={(e) => setNewPasswordVal(e.target.value)}
                            className="w-full bg-white border border-slate-300 text-slate-800 rounded-lg pl-3 pr-9 py-2 text-xs font-semibold focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswordText(!showPasswordText)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Confirm New Password */}
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                          Confirm New Password
                        </label>
                        <input
                          type={showPasswordText ? "text" : "password"}
                          required
                          placeholder="Re-enter new password"
                          value={confirmPasswordVal}
                          onChange={(e) => setConfirmPasswordVal(e.target.value)}
                          className="w-full bg-white border border-slate-300 text-slate-800 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                        />
                      </div>
                    </div>

                    {/* Password Policy Requirements Checklist */}
                    <PasswordRequirementsBadge
                      password={newPasswordVal}
                      confirmPassword={confirmPasswordVal}
                      theme="light"
                    />

                    {/* Real-time Match Indicator */}
                    {newPasswordVal && confirmPasswordVal && (
                      <div className={`text-[11px] font-bold flex items-center gap-1.5 p-2 rounded-lg border ${newPasswordVal === confirmPasswordVal ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-700"}`}>
                        {newPasswordVal === confirmPasswordVal ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Passwords match! Ready to save.</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span>Passwords do not match. Please re-enter.</span>
                          </>
                        )}
                      </div>
                    )}

                    {passwordError && (
                      <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-medium flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>{passwordError}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setShowPasswordChangeForm(false);
                          setPasswordError("");
                        }}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isUpdatingPassword || !validateCustomPassword(newPasswordVal).isValid || newPasswordVal !== confirmPasswordVal}
                        className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isUpdatingPassword ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Updating...</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-3.5 h-3.5" />
                            <span>Save Password</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white overflow-hidden">
                <div className="p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Key className="w-4 h-4 text-slate-500" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">Universal Default PIN Retention</p>
                      <p className="text-[10px] text-slate-400">Default access code configured to 1234 for initial onboarding</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono">
                    ACTIVE
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="w-4 h-4 text-indigo-500" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">SMS OTP Fast Login & Verification</p>
                      <p className="text-[10px] text-slate-400">Bound to registered phone number {phoneInput || user.phone}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-mono">
                    ACTIVE
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <LockIcon className="w-4 h-4 text-slate-500" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">Tenant Isolation Security</p>
                      <p className="text-[10px] text-slate-400">Data restricted exclusively to {schoolName}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                    ENFORCED
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">Session Security Timeout</p>
                      <p className="text-[10px] text-slate-400">Automatic lock after 30 minutes of inactivity</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                    30 MIN
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "activity" && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                Recent User Audit Trail
              </h4>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white overflow-hidden">
                {userLogs.map((log, idx) => (
                  <div key={log.id || idx} className="p-3 text-xs flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-800 block">{log.action}</span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">{log.details}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">{formatDate(log.timestamp)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Admin Governance Tab */}
          {activeTab === "governance" && isAdminRole && (
            <div className="space-y-5 animate-fade-in">
              <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl">
                <div className="flex items-center justify-between mb-1.5">
                  <h4 className="text-xs font-extrabold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                    User & Student Profile Edit Permissions
                  </h4>
                  <button
                    type="button"
                    onClick={handleResetPolicy}
                    className="text-[10px] font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 bg-white border border-indigo-300 px-2 py-0.5 rounded hover:bg-indigo-50 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset to Strict Defaults
                  </button>
                </div>
                <p className="text-xs text-indigo-900/80 leading-relaxed">
                  As an Administrator, control which sections non-admin users (students, teachers, staff, parents) are permitted to edit in their profile vs. keeping them strictly locked by the academic registry.
                </p>
              </div>

              {/* Student Portal Login Methods Governance Matrix */}
              <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-xs">
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 px-4 py-3 border-b border-amber-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-amber-500/10 text-amber-800 rounded-lg border border-amber-300/50">
                      <Key className="w-4 h-4 text-amber-700" />
                    </div>
                    <div>
                      <span className="text-xs font-black text-amber-950 uppercase tracking-wider block">
                        Student Portal Login Methods Governance
                      </span>
                      <span className="text-[10px] text-amber-800/80 block">
                        Enforce strict Admission Number authentication or toggle mobile phone / email login for students
                      </span>
                    </div>
                  </div>
                  <span className="text-[9.5px] font-bold bg-amber-200/70 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full font-mono">
                    REGISTRY GOVERNED
                  </span>
                </div>

                {loginPolicyMsg && (
                  <div className="mx-4 mt-3 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{loginPolicyMsg}</span>
                  </div>
                )}

                <div className="p-4 space-y-4 divide-y divide-slate-100">
                  {/* 1. Admission Number Login (Mandatory) */}
                  <div className="pt-2 first:pt-0 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Student Admission Number Login (ADM No)</span>
                        <span className="text-[9px] font-extrabold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded border border-emerald-300 flex items-center gap-0.5">
                          <Check className="w-2.5 h-2.5" /> Enforced (Mandatory Primary)
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Students sign in using their unique institutional Admission Number (e.g. <code className="text-indigo-600 font-mono font-bold">EITC/CG/001/025</code>) and password PIN.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Always Active</span>
                    </div>
                  </div>

                  {/* 2. Phone Number Login for Students (Toggleable for future enabling) */}
                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Allow Student Login by Mobile Phone Number</span>
                        {loginPolicy.allowPhoneNumber ? (
                          <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded border border-emerald-300">
                            Enabled for Students
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded border border-amber-300 flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" /> Disabled (Current Policy)
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 max-w-xl">
                        When disabled (default), students attempting to sign in with their phone number are rejected and directed to use their official Admission Number. Toggle ON to permit student mobile phone logins.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleLoginPolicyField("allowPhoneNumber")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        loginPolicy.allowPhoneNumber ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          loginPolicy.allowPhoneNumber ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* 3. Email Address Login for Students (Toggleable for future enabling) */}
                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Allow Student Login by Email Address</span>
                        {loginPolicy.allowEmail ? (
                          <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded border border-emerald-300">
                            Enabled for Students
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded border border-amber-300 flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" /> Disabled (Current Policy)
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 max-w-xl">
                        When disabled (default), students attempting to sign in with an email address are rejected and directed to use their official Admission Number. Toggle ON to permit student email logins.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleLoginPolicyField("allowEmail")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        loginPolicy.allowEmail ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          loginPolicy.allowEmail ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* 4. Subsequent Student Login SMS OTP Verification Toggle */}
                  <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Require SMS OTP on Subsequent Student Logins</span>
                        {loginPolicy.requireSubsequentLoginOtp ? (
                          <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded border border-amber-300">
                            Forced OTP (ON)
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded border border-emerald-300 flex items-center gap-0.5">
                            <ShieldCheck className="w-2.5 h-2.5" /> Password Only (Default - OFF)
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 max-w-xl">
                        When OFF (default), returning students log in directly with their Admission Number &amp; password without forced OTP. Toggle ON to mandate SMS OTP verification for all learners on every subsequent login.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleLoginPolicyField("requireSubsequentLoginOtp")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        loginPolicy.requireSubsequentLoginOtp ? "bg-amber-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          loginPolicy.requireSubsequentLoginOtp ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Staff Portal Login Methods Governance Matrix */}
              <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-xs">
                <div className="bg-gradient-to-r from-sky-50 to-blue-50 px-4 py-3 border-b border-sky-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-sky-500/10 text-sky-800 rounded-lg border border-sky-300/50">
                      <Key className="w-4 h-4 text-sky-700" />
                    </div>
                    <div>
                      <span className="text-xs font-black text-sky-950 uppercase tracking-wider block">
                        Staff Portal Login Methods Governance
                      </span>
                      <span className="text-[10px] text-sky-800/80 block">
                        Enforce strict Staff ID Number authentication or toggle mobile phone / email login for regular staff
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-rose-700" />
                      <span>Super Admin Exempt (Full Access)</span>
                    </span>
                    <span className="text-[9.5px] font-bold bg-sky-200/70 text-sky-900 border border-sky-300 px-2 py-0.5 rounded-full font-mono">
                      HR GOVERNED
                    </span>
                  </div>
                </div>

                {staffPolicyMsg && (
                  <div className="mx-4 mt-3 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{staffPolicyMsg}</span>
                  </div>
                )}

                <div className="p-4 space-y-4 divide-y divide-slate-100">
                  {/* 1. Staff ID Login (Mandatory) */}
                  <div className="pt-2 first:pt-0 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Staff ID / Employee Number Login (EMP No / TSC No)</span>
                        <span className="text-[9px] font-extrabold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded border border-emerald-300 flex items-center gap-0.5">
                          <Check className="w-2.5 h-2.5" /> Enforced (Mandatory Primary)
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Regular teaching & support staff sign in using their unique institutional Staff ID (e.g. <code className="text-sky-600 font-mono font-bold">EITC/001/ST/025</code> or <code className="text-sky-600 font-mono font-bold">EMP001</code>) and security password.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Always Active</span>
                    </div>
                  </div>

                  {/* 2. Phone Number Login for Staff (Toggleable for future enabling) */}
                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Allow Regular Staff Login by Mobile Phone Number</span>
                        {staffPolicy.allowPhoneNumber ? (
                          <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded border border-emerald-300">
                            Enabled for Staff
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold bg-sky-100 text-sky-800 px-1.5 py-0.2 rounded border border-sky-300 flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" /> Disabled (Current Policy)
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 max-w-xl">
                        When disabled (default), staff attempting to sign in with their phone number are rejected and directed to use their official Staff ID. Toggle ON to permit staff mobile phone logins.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleStaffPolicyField("allowPhoneNumber")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        staffPolicy.allowPhoneNumber ? "bg-sky-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          staffPolicy.allowPhoneNumber ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* 3. Email Address Login for Staff (Toggleable for future enabling) */}
                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Allow Regular Staff Login by Email Address</span>
                        {staffPolicy.allowEmail ? (
                          <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded border border-emerald-300">
                            Enabled for Staff
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold bg-sky-100 text-sky-800 px-1.5 py-0.2 rounded border border-sky-300 flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" /> Disabled (Current Policy)
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 max-w-xl">
                        When disabled (default), regular staff attempting to sign in with an email address are rejected and directed to use their official Staff ID. Toggle ON to permit staff email logins.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleStaffPolicyField("allowEmail")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        staffPolicy.allowEmail ? "bg-sky-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          staffPolicy.allowEmail ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Student Permissions Section */}
              <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
                <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-600" />
                    Student Profile Permissions
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">Students Portal</span>
                </div>

                <div className="p-4 space-y-3.5 divide-y divide-slate-100">
                  {/* Student Name */}
                  <div className="pt-2 first:pt-0 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Allow Students to Edit Legal Full Name</span>
                        {!policy.allowStudentNameEdit ? (
                          <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" />
                            Locked (Safe)
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                            Editable
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        When locked (recommended), students cannot alter their legal registered name. Only Academic Registry can change names.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePolicyField("allowStudentNameEdit")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        policy.allowStudentNameEdit ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          policy.allowStudentNameEdit ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Student Phone */}
                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Allow Students to Edit Phone Number</span>
                        {policy.allowStudentPhoneEdit ? (
                          <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                            Allowed for SMS OTP
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" />
                            Locked
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Controls whether students can update their registered contact phone used for SMS OTP fast login.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePolicyField("allowStudentPhoneEdit")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        policy.allowStudentPhoneEdit ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          policy.allowStudentPhoneEdit ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Student Email */}
                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Allow Students to Edit Email Address</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Institutional email address assignment is normally managed by IT administration.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePolicyField("allowStudentEmailEdit")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        policy.allowStudentEmailEdit ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          policy.allowStudentEmailEdit ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Student National ID */}
                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>Allow Students to Edit National ID / Student ID</span>
                        {policy.allowStudentNationalIdEdit ? (
                          <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                            Editable
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                            <LockIcon className="w-2.5 h-2.5" />
                            Locked
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Permit students to update their official National ID, NEMIS, or UPI number in their profile.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePolicyField("allowStudentNationalIdEdit")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        policy.allowStudentNationalIdEdit ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          policy.allowStudentNationalIdEdit ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Staff & Faculty Permissions Section */}
              <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
                <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-slate-600" />
                    Staff & Lecturer Permissions
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">Faculty Portal</span>
                </div>

                <div className="p-4 space-y-3.5 divide-y divide-slate-100">
                  {/* Staff Phone */}
                  <div className="pt-2 first:pt-0 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Allow Staff to Edit Contact Phone</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Permit lecturers and staff to update their active phone number for school communications.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePolicyField("allowStaffPhoneEdit")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        policy.allowStaffPhoneEdit ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          policy.allowStaffPhoneEdit ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Staff Name */}
                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Allow Staff to Edit Official Name</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Official staff payroll names are typically locked and managed via HR.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePolicyField("allowStaffNameEdit")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        policy.allowStaffNameEdit ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          policy.allowStaffNameEdit ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Parents Section */}
              <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
                <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-600" />
                    Parent & Guardian Permissions
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">Parent Portal</span>
                </div>

                <div className="p-4 space-y-3.5 divide-y divide-slate-100">
                  <div className="pt-2 first:pt-0 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Allow Parents to Edit Phone Number</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Permit parents to update SMS alert numbers for fee alerts and grade cards.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePolicyField("allowParentPhoneEdit")}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        policy.allowParentPhoneEdit ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          policy.allowParentPhoneEdit ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              id="btn-close-profile-dossier-footer"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>

            {onLogout && (
              <button
                type="button"
                id="btn-logout-profile-modal"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 hover:text-rose-800 border border-rose-200 font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                title="Sign Out / Log Out"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-600" />
                <span>Sign Out / Log Out</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeTab === "overview" && (
              isEditing ? (
                <>
                  <button
                    type="button"
                    id="btn-cancel-profile-edit"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                  <button
                    type="button"
                    id="btn-save-profile-edit"
                    onClick={() => handleSaveProfile()}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Profile Changes</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  id="btn-edit-details-footer"
                  onClick={() => {
                    setActiveTab("overview");
                    setIsEditing(true);
                  }}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Details</span>
                </button>
              )
            )}

            {activeTab === "governance" && (
              <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                Policies Auto-Saved & Active
              </span>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
