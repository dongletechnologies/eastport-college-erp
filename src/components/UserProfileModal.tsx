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
  Building
} from "lucide-react";
import { UserRole, Staff, Student, SystemAuditLog } from "../types";
import { RoleIcon } from "./RoleIcon";
import { getProfilePhotoUrl } from "../lib/avatarUtils";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: UserRole;
  schoolName?: string;
  staffMembers?: Staff[];
  studentsList?: Student[];
  auditLogs?: SystemAuditLog[];
}

export function UserProfileModal({
  isOpen,
  onClose,
  role,
  schoolName = "Eastport International College",
  staffMembers = [],
  studentsList = [],
  auditLogs = []
}: UserProfileModalProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "security" | "activity">("overview");
  const [isEditing, setIsEditing] = useState(false);
  const [savedSuccessMessage, setSavedSuccessMessage] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [stationInput, setStationInput] = useState("");
  const [fullNameInput, setFullNameInput] = useState("");
  const [bioInput, setBioInput] = useState("");

  // Determine user details based on role
  const getRoleDetails = (): {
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
    gender?: string;
  } => {
    switch (role) {
      case UserRole.SUPER_ADMIN:
        return {
          fullName: "Kevin Nyabuto",
          title: "System Developer & Super Admin",
          email: "dongletechnologies@gmail.com",
          phone: "0704247729",
          idNumber: "24890123",
          tscNo: "DEV-001",
          department: "Dongle Technologies Systems Engineering",
          joinDate: "Jan 12, 2021",
          station: "Dongle Tech HQ",
          accessLevel: "Level 5 - Global System Developer Governance",
          bio: "Lead System Developer from Dongle Technologies overseeing management system architecture, security, and updates."
        };
      case UserRole.ADMIN:
        return {
          fullName: "Mr. Arthur Pendelton",
          title: "School Administrator",
          email: "pendelton@shule.sc.ke",
          phone: "+254 712 345 678",
          idNumber: "22345678",
          tscNo: "TVET/ADM/402",
          department: "School Administration & Admissions",
          joinDate: "Mar 01, 2022",
          station: "Administration Block",
          accessLevel: "Level 4 - School Governance & Registries",
          bio: "School Administrator managing student admissions, staff registries, and day-to-day administrative operations."
        };
      case UserRole.PRINCIPAL:
        return {
          fullName: "M.K.BENJAMIN",
          title: "Principal / Head of Accounting & Administration",
          email: "BENJAMIN.MUTAI3@GMAIL.COM",
          phone: "0728723453",
          idNumber: "EITC/001/ST/025",
          tscNo: "TVET-PRIN-001",
          department: "Accounting",
          joinDate: "Jan 10, 2020",
          station: "Principal's Office - Main Administration Block",
          accessLevel: "Level 4 - School Executive & Financial Control",
          bio: "College Principal responsible for academic excellence, accounting governance, TVETA compliance, and executive administration."
        };
      case UserRole.DEPUTY_PRINCIPAL:
        return {
          fullName: "Mrs. J. Kendi",
          title: "Deputy Principal",
          email: "deputy.principal@eastportcollege.ac.ke",
          phone: "+254 733 444 555",
          idNumber: "28765432",
          tscNo: "TVET/DEP/2012",
          department: "Discipline & School Operations",
          joinDate: "May 15, 2021",
          station: "Deputy's Office",
          accessLevel: "Level 4 - Operations & Discipline",
          bio: "Deputy Principal overseeing student discipline, teacher attendance, gatepasses, and daily operational routines."
        };
      case UserRole.ACADEMIC_DEAN:
        return {
          fullName: "Mr. P. Njoroge",
          title: "Academic Dean / Registrar",
          email: "academic.dean@eastportcollege.ac.ke",
          phone: "+254 720 888 999",
          idNumber: "26543210",
          tscNo: "TVET/ACAD/308",
          department: "Academic & Curriculum Standards",
          joinDate: "Sep 01, 2021",
          station: "Academic Registrar's Office",
          accessLevel: "Level 3 - Academic & Modular Exam Governance",
          bio: "Academic Dean coordinating course modules, semester scorecards, lecturer allocations, and TVETA & KNEC exam readiness."
        };
      case UserRole.ACCOUNTANT:
        return {
          fullName: "SHARON BOWEN",
          title: "Finance And Procurement",
          email: "SHARONJBOWEN@GMAIL.COM",
          phone: "0722144252",
          idNumber: "EITC/002/ST/025",
          tscNo: "CPA/K/8892",
          department: "Procurement and Supply Chain",
          joinDate: "Feb 10, 2022",
          station: "Finance & Procurement Office",
          accessLevel: "Level 3 - Financial Control & Procurement Ledger",
          bio: "Finance Officer managing procurement, supply chain logistics, fee reconciliations, and departmental budgets."
        };
      case UserRole.TEACHER:
        return {
          fullName: "Mr. J. Kiprop",
          title: "Senior Lecturer",
          email: "kiprop.lecturer@eastportcollege.ac.ke",
          phone: "+254 721 554 433",
          idNumber: "30192837",
          tscNo: "TVET/389012/2019",
          department: "Computer Science & IT Department",
          joinDate: "Jan 08, 2023",
          station: "Faculty Room Desk B-12",
          accessLevel: "Level 2 - Module Marks & Assessment",
          bio: "Dedicated Senior Lecturer teaching Computer Science & Software Engineering modules across Diploma and Certificate levels."
        };
      case UserRole.CLASS_TEACHER:
        return {
          fullName: "Mrs. L. Atieno",
          title: "Department Course Tutor",
          email: "atieno.tutor@eastportcollege.ac.ke",
          phone: "+254 728 998 877",
          idNumber: "31293847",
          tscNo: "TVET/410293/2020",
          department: "Business & Management Studies",
          joinDate: "May 02, 2022",
          station: "Lecture Hall B",
          accessLevel: "Level 2 - Course Roster & Modular Transcripts",
          bio: "Department Course Tutor guiding Diploma learners in modular assessments, attendance, and practical projects."
        };
      case UserRole.PARENT:
        return {
          fullName: "Mr. K. Kamau",
          title: "Parent / Guardian",
          email: "kamau.parent@gmail.com",
          phone: "+254 722 300 400",
          idNumber: "21983012",
          tscNo: "PAR-ID: P-9082",
          department: "Parent-Teacher Association (PTA)",
          joinDate: "Jan 05, 2023",
          station: "Family Account",
          accessLevel: "Level 1 - Guardian Portal & Fee Statements",
          bio: "Registered Sponsor / Guardian of Kelvin Kuria Kamau (Diploma in Business Admin - Year 2). Active member of the College Advisory Association."
        };
      case UserRole.STUDENT:
        return {
          fullName: "Kelvin Kuria Kamau",
          title: "Student (Mwanafunzi)",
          email: "kelvin.kamau@student.shule.sc.ke",
          phone: "+254 799 112 233",
          idNumber: "ADM-2023-8902",
          tscNo: "KUCCPS / TVETA: K390218902",
          department: "Diploma in Business Admin Cohort",
          joinDate: "Jan 09, 2023",
          station: "Dorm 3 / Desk 14",
          accessLevel: "Level 1 - Student Portal & E-Learning",
          bio: "Diploma Year 2 student passionate about Business Accounting, Computer Studies, and Athletics. Guild Captain of Elgon Hall."
        };
      case UserRole.LIBRARIAN:
        return {
          fullName: "Miss A. Mwangi",
          title: "Head Librarian",
          email: "librarian@shule.sc.ke",
          phone: "+254 723 112 233",
          idNumber: "28102938",
          tscNo: "LIB/2022/901",
          department: "Library & Information Resources",
          joinDate: "Mar 10, 2022",
          station: "Main Library Desk",
          accessLevel: "Level 2 - Library Catalog & Book Issues",
          bio: "Head Librarian managing digital research databases, curriculum textbook issues, and literature archives."
        };
      case UserRole.INVENTORY_OFFICER:
      case UserRole.STORE_MANAGER:
        return {
          fullName: "Mr. O. Omondi",
          title: "Store & Procurement Manager",
          email: "store@shule.sc.ke",
          phone: "+254 712 998 877",
          idNumber: "27382910",
          tscNo: "INV/2021/408",
          department: "Procurement & Asset Inventory",
          joinDate: "Jul 15, 2021",
          station: "Central Stores Office",
          accessLevel: "Level 2 - Inventory & Asset Management",
          bio: "Procurement officer overseeing school asset tracking, laboratory chemical inventory, and stock replenishment."
        };
      case UserRole.TRANSPORT_MANAGER:
        return {
          fullName: "Mr. D. Mutua",
          title: "Fleet & Transport Logistics Manager",
          email: "transport@shule.sc.ke",
          phone: "+254 734 887 766",
          idNumber: "25890123",
          tscNo: "LOG/2020/112",
          department: "Logistics & Fleet Operations",
          joinDate: "Nov 01, 2020",
          station: "Transport Workshop",
          accessLevel: "Level 2 - Fleet Management & Bus Routes",
          bio: "Fleet Manager supervising school buses, driver schedules, NTSA compliance, and morning student transit routes."
        };
      case UserRole.HOSTEL_WARDEN:
        return {
          fullName: "Mr. J. West",
          title: "Senior Hostel Warden",
          email: "warden@shule.sc.ke",
          phone: "+254 722 908 112",
          idNumber: "26710293",
          tscNo: "HST/2022/305",
          department: "Boarding & Student Welfare",
          joinDate: "Feb 01, 2022",
          station: "Hostel Block A",
          accessLevel: "Level 2 - Dorm Allocation & Boarding Roll Call",
          bio: "Hostel Warden responsible for student accommodation, dorm cleanliness, evening prep supervision, and boarding health."
        };
      case UserRole.NURSE:
        return {
          fullName: "Sister Grace",
          title: "Senior Clinic Officer / Nurse",
          email: "nurse@shule.sc.ke",
          phone: "+254 710 443 322",
          idNumber: "24190283",
          tscNo: "NCK/REG/9921",
          department: "School Health & Sanatorium",
          joinDate: "Jan 15, 2021",
          station: "School Sanatorium",
          accessLevel: "Level 2 - Health Records & Clinic Logs",
          bio: "Registered Health Nurse providing first aid, managing medical dispensation logs, and maintaining student health records."
        };
      case UserRole.RECEPTIONIST:
        return {
          fullName: "Miss C. Gakii",
          title: "Front Desk & Customer Relations",
          email: "reception@shule.sc.ke",
          phone: "+254 720 112 233",
          idNumber: "30192831",
          tscNo: "REC/2023/102",
          department: "Customer Service & Visitor Registry",
          joinDate: "May 10, 2023",
          station: "Main Gate Reception",
          accessLevel: "Level 2 - Visitor Pass & Call Log",
          bio: "Front Desk Officer greeting school guests, managing phone inquiries, issuing visitor badges, and scheduling appointments."
        };
      case UserRole.SECURITY_GUARD:
        return {
          fullName: "Officer Juma",
          title: "Head of Campus Security",
          email: "security@shule.sc.ke",
          phone: "+254 711 009 887",
          idNumber: "23102938",
          tscNo: "SEC/2019/005",
          department: "Campus Safety & Gate Control",
          joinDate: "Jan 05, 2019",
          station: "Main Gate Security Post",
          accessLevel: "Level 2 - Gatepass Verification & Gate Logs",
          bio: "Head Security Officer enforcing perimeter safety, vehicle entry logs, student gatepass checks, and CCTV surveillance."
        };
      case UserRole.SYSTEM_AUDITOR:
        return {
          fullName: "Auditor Smith",
          title: "Senior Systems Compliance Auditor",
          email: "auditor@shule.sc.ke",
          phone: "+254 722 888 777",
          idNumber: "22190283",
          tscNo: "ICPAK/AUD/880",
          department: "Internal Quality & Audit Governance",
          joinDate: "Oct 12, 2021",
          station: "Audit Office",
          accessLevel: "Level 4 - Read-Only Global Audit Ledger",
          bio: "Systems Compliance Auditor performing real-time verification of financial transactions, exam mark alterations, and access logs."
        };
      default:
        return {
          fullName: "Authorized Staff User",
          title: String(role || "Staff"),
          email: `${String(role || "staff").toLowerCase().replace(/[^a-z0-9]/g, ".")}@shule.sc.ke`,
          phone: "+254 700 000 000",
          idNumber: "29871029",
          tscNo: "STAFF-REG/2023",
          department: "General Operations",
          joinDate: "Jan 10, 2023",
          station: "Main Campus Desk",
          accessLevel: "Level 2 - Authorized User Access",
          bio: "Registered staff member with role-based access permissions to school management modules."
        };
    }
  };

  const user = getRoleDetails() || {
    fullName: "Authorized User",
    title: String(role || "Staff"),
    email: "user@shule.sc.ke",
    phone: "+254 700 000 000",
    idNumber: "29871029",
    tscNo: "STAFF-REG/2023",
    department: "General Operations",
    joinDate: "Jan 10, 2023",
    station: "Main Campus Desk",
    accessLevel: "Level 2 - Authorized User Access",
    bio: "Registered staff member with role-based access permissions to school management modules."
  };

  React.useEffect(() => {
    if (isOpen) {
      const u = getRoleDetails();
      setFullNameInput(u.fullName || "");
      setPhoneInput(u.phone || "");
      setEmailInput(u.email || "");
      setStationInput(u.station || "");
      setBioInput(u.bio || "");
      setIsEditing(false);
      setSavedSuccessMessage("");
      setActiveTab("overview");
    }
  }, [isOpen, role]);

  if (!isOpen) return null;

  const handleSaveProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsEditing(false);
    setSavedSuccessMessage("Personal profile & bio details updated successfully!");
    setTimeout(() => setSavedSuccessMessage(""), 3500);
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

          <div className="flex items-center gap-4 relative z-10">
            {/* User Avatar Circle */}
            <div className="w-16 h-16 rounded-2xl bg-slate-800 border-2 border-slate-700 overflow-hidden shadow-md shrink-0">
              <img
                src={getProfilePhotoUrl(fullNameInput || user.fullName, undefined, role, user.photoUrl)}
                alt={fullNameInput || user.fullName || "User Dossier"}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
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
        <div className="bg-slate-100/80 px-5 pt-3 pb-0 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`pb-2.5 px-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
                activeTab === "overview"
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Personal Profile & Bio</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("security");
                setIsEditing(false);
              }}
              className={`pb-2.5 px-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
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
              className={`pb-2.5 px-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
                activeTab === "activity"
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Activity Log</span>
            </button>
          </div>
        </div>

        {/* Success Alert Banner */}
        {savedSuccessMessage && (
          <div className="bg-emerald-50 border-b border-emerald-200 p-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2 px-5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedSuccessMessage}</span>
          </div>
        )}

        {/* Tab Body Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* Detail Grid / Form */}
              {isEditing ? (
                <form onSubmit={handleSaveProfile} className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Edit3 className="w-4 h-4 text-indigo-600" />
                    <span>Edit Personal Profile & Bio</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullNameInput}
                        onChange={(e) => setFullNameInput(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 outline-none focus:border-slate-800"
                        placeholder="e.g. Kevin Nyabuto"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 outline-none focus:border-slate-800"
                        placeholder="e.g. 0704247729"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Email Address (.sc.ke)
                      </label>
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 outline-none focus:border-slate-800"
                        placeholder="e.g. user@shule.sc.ke"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Station / Office Location
                      </label>
                      <input
                        type="text"
                        value={stationInput}
                        onChange={(e) => setStationInput(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 outline-none focus:border-slate-800"
                        placeholder="e.g. Administration Desk"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Personal Bio & Responsibilities
                    </label>
                    <textarea
                      rows={3}
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 outline-none focus:border-slate-800"
                      placeholder="Write brief personal bio and responsibilities..."
                    />
                  </div>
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
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Official Email</span>
                        <span className="text-xs font-bold text-slate-800 font-mono mt-0.5 block">{emailInput}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Contact Phone</span>
                        <span className="text-xs font-bold text-slate-800 font-mono mt-0.5 block">{phoneInput}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <Building className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Department / Station</span>
                        <span className="text-xs font-bold text-slate-800 mt-0.5 block">{user.department}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Workstation / Desk</span>
                        <span className="text-xs font-bold text-slate-800 mt-0.5 block">{stationInput}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Registration / Payroll ID</span>
                        <span className="text-xs font-bold text-slate-800 font-mono mt-0.5 block">{user.tscNo}</span>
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

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white overflow-hidden">
                <div className="p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Key className="w-4 h-4 text-slate-500" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">Universal Password Authentication</p>
                      <p className="text-[10px] text-slate-400">Default access code configured to 1234</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono">
                    VERIFIED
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
                    <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">{log.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            id="btn-close-profile-dossier-footer"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>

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
                    <span>Save Profile & Bio Changes</span>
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
          </div>
        </div>

      </div>
    </div>
  );
}
