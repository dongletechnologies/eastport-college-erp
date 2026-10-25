/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from "react";
import {
  UserCheck,
  Users,
  Phone,
  Search,
  Plus,
  Check,
  X,
  CreditCard,
  FileText,
  Filter,
  Calendar,
  AlertTriangle,
  Building,
  Clock,
  Send,
  Sparkles,
  Info,
  ChevronRight,
  ChevronDown,
  Zap,
  BookOpen,
  ClipboardList,
  CheckCircle,
  QrCode,
  PhoneCall,
  Mail,
  ListTodo,
  Shield,
  ShieldCheck,
  CheckCircle2,
  Key
} from "lucide-react";
import { formatDate } from "../lib/dateUtils";
import {
  Student,
  Parent,
  DirectMessage
} from "../types";
import { EastportCollegeDatabase, EASTPORT_COURSES_CATALOG, EASTPORT_SCHOOLS_DEPARTMENTS } from "../db";

export interface VisitorRecord {
  id: string;
  fullName: string;
  phone: string;
  idNo: string;
  purpose: string;
  visitedStaffId: string;
  visitedStaffName: string;
  dateLog?: string;
  checkInTime: string;
  checkOutTime: string | null;
  status: "In School" | "Checked Out";
}

export function extractVisitorDate(v: VisitorRecord): string {
  if (v.dateLog) return v.dateLog;
  if (v.checkInTime) {
    const match = v.checkInTime.match(/^(\d{4}[-/]\d{1,2}[-/]\d{1,2})/);
    if (match) return match[1].replace(/\//g, "-");
  }
  return new Date().toISOString().split("T")[0];
}

export function extractVisitorTimeOnly(timeStr?: string | null): string {
  if (!timeStr) return "—";
  const trimmed = timeStr.trim();
  const spaceIdx = trimmed.indexOf(" ");
  if (spaceIdx !== -1 && (trimmed.includes("-") || trimmed.includes("/"))) {
    return trimmed.substring(spaceIdx + 1).trim();
  }
  if (trimmed.includes("T")) {
    const parts = trimmed.split("T");
    if (parts[1]) return parts[1].substring(0, 8).trim();
  }
  return trimmed;
}

export interface InquiryRecord {
  id: string;
  parentName: string;
  studentName: string;
  phone: string;
  email: string;
  intendedGrade: string;
  status: "New" | "Follow-up Scheduled" | "Assessment Booked" | "Credentials Review" | "Pending Approval" | "Approved" | "Enrolled" | "Closed";
  source: "Walk-in" | "Website" | "Social Media" | "Referral" | "Self-Service Portal";
  notes: string;
  dateCreated: string;
}

export interface PhoneCallLog {
  id: string;
  callerName: string;
  phone: string;
  subject: string;
  receivedBy: string;
  assignedStaffId: string;
  assignedStaffName: string;
  status: "Pending Callback" | "Resolved" | "Spam";
  date: string;
}

export interface ReceptionTask {
  id: string;
  task: string;
  completed: boolean;
  assignedTo: string;
  dueTime: string;
}

export interface DeliveryLog {
  id: string;
  courierName: string;
  company: string;
  recipientName: string;
  itemDescription: string;
  dateReceived: string;
  status: "At Desk" | "Delivered To Staff";
}

export interface AppointmentRecord {
  id: string;
  visitorName: string;
  phone: string;
  email?: string;
  dateTime: string;
  hostStaffId: string;
  hostStaffName: string;
  purpose: string;
  status: "Scheduled" | "In Progress" | "Completed" | "Cancelled";
  notes?: string;
  dateCreated: string;
}

interface ReceptionVisitorViewProps {
  students: Student[];
  parents: Parent[];
  staff: any[];
  dms: DirectMessage[];
  onUpdateDms: (dms: DirectMessage[]) => void;
  role: string;
  logAction: (action: string, details: string) => void;
  viewMode?: "full" | "gate_only" | "reception_only" | "crm_only";
  inquiries?: InquiryRecord[];
  onUpdateInquiries?: (inquiries: InquiryRecord[]) => void;
}

interface SearchableStaffSelectProps {
  staffList: any[];
  selectedStaffId: string;
  onSelectStaff: (staffId: string) => void;
  placeholder?: string;
  required?: boolean;
  accentColor?: "teal" | "blue" | "emerald";
}

function SearchableStaffSelect({
  staffList,
  selectedStaffId,
  onSelectStaff,
  placeholder = "Search host staff member by name or role...",
  required = false,
  accentColor = "teal"
}: SearchableStaffSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedStaff = staffList.find(st => String(st.id) === String(selectedStaffId));

  const filteredStaff = staffList.filter(st => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    const name = (st.fullName || st.name || "").toLowerCase();
    const role = (st.role || "").toLowerCase();
    const dept = (st.department || "").toLowerCase();
    const id = (st.id || "").toLowerCase();
    return name.includes(q) || role.includes(q) || dept.includes(q) || id.includes(q);
  });

  const focusRing = accentColor === "emerald" 
    ? "focus:ring-emerald-500 focus:border-emerald-500" 
    : accentColor === "blue" 
    ? "focus:ring-blue-500 focus:border-blue-500" 
    : "focus:ring-teal-500 focus:border-teal-500";

  return (
    <div className="relative w-full">
      <input
        type="text"
        tabIndex={-1}
        className="sr-only"
        value={selectedStaffId}
        onChange={() => {}}
      />

      {selectedStaff && !isOpen ? (
        <div className="flex items-center justify-between bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-semibold text-xs text-slate-800 shadow-2xs">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
              accentColor === "emerald" ? "bg-emerald-100 text-emerald-800" :
              accentColor === "blue" ? "bg-blue-100 text-blue-800" :
              "bg-teal-100 text-teal-800"
            }`}>
              {(selectedStaff.fullName || selectedStaff.name || "S").charAt(0)}
            </div>
            <div className="truncate">
              <span className="font-bold text-slate-900 block truncate text-xs">{selectedStaff.fullName || selectedStaff.name}</span>
              <span className="text-[10px] text-slate-500 block truncate">
                {selectedStaff.role || "Staff Member"} {selectedStaff.department ? `• ${selectedStaff.department}` : ""}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              setQuery("");
            }}
            className="text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 border border-slate-200 px-2 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-colors"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={placeholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!isOpen) setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            className={`w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-8 py-2.5 text-xs font-medium text-slate-900 focus:bg-white focus:outline-hidden transition-all ${focusRing}`}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-md"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-20" 
            onClick={() => setIsOpen(false)} 
          />
          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-2xl z-30 max-h-56 overflow-y-auto divide-y divide-slate-100">
            {filteredStaff.length > 0 ? (
              filteredStaff.map((st) => {
                const isSelected = String(st.id) === String(selectedStaffId);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      onSelectStaff(String(st.id));
                      setIsOpen(false);
                      setQuery("");
                    }}
                    className={`w-full text-left p-2.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-xs ${
                      isSelected ? "bg-teal-50/80 font-bold" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-[10px] shrink-0">
                        {(st.fullName || st.name || "S").charAt(0)}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">{st.fullName || st.name}</span>
                        <span className="text-[10px] text-slate-500 block">
                          {st.role || "Staff"} {st.department ? `• ${st.department}` : ""}
                        </span>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-teal-600 shrink-0" />}
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-center text-slate-400 text-xs">
                No staff member found matching "{query}"
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function ReceptionVisitorView({
  students,
  parents,
  staff,
  dms,
  onUpdateDms,
  role,
  logAction,
  viewMode = "full",
  inquiries: inquiriesProp,
  onUpdateInquiries
}: ReceptionVisitorViewProps) {
  const schoolName = EastportCollegeDatabase.get<any>("profile")?.name || "Eastport International Training College";

  // Sub-tabs for Reception: 1. Appointment Scheduling, 2. CRM Admission Inquiries, 3. Call Log, 4. Office Tasks & Deliveries
  const [activeTab, setActiveTab] = useState<"gate" | "crm" | "calls" | "tasks" | "appointments">(
    viewMode === "gate_only" ? "gate" : viewMode === "crm_only" ? "crm" : "appointments"
  );

  const todayStr = new Date().toISOString().split("T")[0];
  const [selectedLogDate, setSelectedLogDate] = useState<"today" | "custom" | "all">("today");
  const [customLogDate, setCustomLogDate] = useState<string>("");

  // State arrays persisted in localStorage
  const [visitors, setVisitors] = useState<VisitorRecord[]>(() => {
    const saved = localStorage.getItem("reception_visitors_log");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((v: VisitorRecord) => ({
            ...v,
            purpose: v.purpose === "Fee Payment Discussion" ? "Fee Payment" : v.purpose
          }));
        }
      } catch (e) {
        console.error(e);
      }
    }

    const today = new Date().toISOString().split("T")[0];
    return [
      {
        id: "V-101",
        fullName: "Erick Otieno",
        phone: "+254 711 222 333",
        idNo: "29883441",
        purpose: "Admission Inquiry",
        visitedStaffId: "ST-T-01",
        visitedStaffName: "Madam Florence Kiprop",
        dateLog: today,
        checkInTime: "08:30 AM",
        checkOutTime: null,
        status: "In School"
      },
      {
        id: "V-102",
        fullName: "Grace Muthoni",
        phone: "+254 722 555 888",
        idNo: "22334455",
        purpose: "Fee Payment",
        visitedStaffId: "ST-NT-02",
        visitedStaffName: "Mr. David Langat (Bursar)",
        dateLog: today,
        checkInTime: "09:15 AM",
        checkOutTime: "10:10 AM",
        status: "Checked Out"
      },
      {
        id: "V-103",
        fullName: "Samuel Wakoli",
        phone: "+254 705 999 000",
        idNo: "31224556",
        purpose: "Supplier Delivery",
        visitedStaffId: "ST-NT-04",
        visitedStaffName: "Stores Officer",
        dateLog: today,
        checkInTime: "10:45 AM",
        checkOutTime: null,
        status: "In School"
      },
      {
        id: "V-100",
        fullName: "John Mwangi",
        phone: "+254 733 111 222",
        idNo: "18920192",
        purpose: "General Inquiry",
        visitedStaffId: "ST-T-01",
        visitedStaffName: "Madam Florence Kiprop",
        dateLog: "2026-08-07",
        checkInTime: "02:15 PM",
        checkOutTime: "03:00 PM",
        status: "Checked Out"
      }
    ];
  });

  const [localInquiries, setLocalInquiries] = useState<InquiryRecord[]>(() => {
    const saved = localStorage.getItem("reception_admission_inquiries");
    if (saved) return JSON.parse(saved);

    const today = new Date().toISOString().split("T")[0];
    return [
      {
        id: "INQ-201",
        parentName: "Phyllis Kerubo",
        studentName: "Dancan Nyaribo",
        phone: "+254 712 345 678",
        email: "kerubo.phyllis@gmail.com",
        intendedGrade: "NA: Certified Nurse Assistant Course / Caregivers (C12-CNA)",
        status: "New",
        source: "Website",
        notes: "Interested in college ICT diploma program and campus accommodation.",
        dateCreated: today
      },
      {
        id: "INQ-202",
        parentName: "David Kipkorir",
        studentName: "Naomi Kipkorir",
        phone: "+254 722 888 999",
        email: "david.kip@yahoo.com",
        intendedGrade: "NA: Certified Nurse Assistant Course / Caregivers (C12-CNA)",
        status: "Follow-up Scheduled",
        source: "Walk-in",
        notes: "Discussed fee structure and semester schedules. Candidate submitted KCSE result slip.",
        dateCreated: today
      },
      {
        id: "INQ-203",
        parentName: "Mary Wambua",
        studentName: "Alex Wambua",
        phone: "+254 701 444 555",
        email: "mary.w@outlook.com",
        intendedGrade: "Certificate in Electrical & Electronics Engineering",
        status: "Pending Approval",
        source: "Referral",
        notes: "Direct application submitted. Verified KCSE mean grade C- requirement.",
        dateCreated: today
      }
    ];
  });

  const inquiries = inquiriesProp !== undefined ? inquiriesProp : localInquiries;
  const setInquiries = (updated: InquiryRecord[]) => {
    if (onUpdateInquiries) {
      onUpdateInquiries(updated);
    } else {
      setLocalInquiries(updated);
    }
  };

  const [phoneCalls, setPhoneCalls] = useState<PhoneCallLog[]>(() => {
    const saved = localStorage.getItem("reception_phone_calls");
    if (saved) return JSON.parse(saved);

    const today = new Date().toISOString().split("T")[0];
    return [
      {
        id: "CALL-301",
        callerName: "Peter Kamau",
        phone: "+254 715 666 777",
        subject: "Inquiry about TVETA / KNEC diploma registration requirements",
        receivedBy: "Receptionist",
        assignedStaffId: "ST-T-02",
        assignedStaffName: "Mr. Erick Otieno",
        status: "Pending Callback",
        date: today
      },
      {
        id: "CALL-302",
        callerName: "Mama Chelsea",
        phone: "+254 733 999 111",
        subject: "Forgot to report whether transport route extends to Thika Road",
        receivedBy: "Receptionist",
        assignedStaffId: "ST-NT-05",
        assignedStaffName: "Transport Manager",
        status: "Resolved",
        date: today
      }
    ];
  });

  const [tasks, setTasks] = useState<ReceptionTask[]>(() => {
    const saved = localStorage.getItem("reception_daily_tasks");
    if (saved) return JSON.parse(saved);

    return [
      { id: "T-01", task: "Verify visitor Gate Badge stock levels", completed: true, assignedTo: "Receptionist", dueTime: "08:30 AM" },
      { id: "T-02", task: "Match and file incoming admission forms", completed: false, assignedTo: "Receptionist", dueTime: "11:00 AM" },
      { id: "T-03", task: "Distribute registered post mail to principal's office", completed: false, assignedTo: "Receptionist", dueTime: "02:00 PM" },
      { id: "T-04", task: "Generate end-of-day visitor count ledger for security lead", completed: false, assignedTo: "Receptionist", dueTime: "04:30 PM" }
    ];
  });

  const [deliveries, setDeliveries] = useState<DeliveryLog[]>(() => {
    const saved = localStorage.getItem("reception_deliveries");
    if (saved) return JSON.parse(saved);

    const today = new Date().toISOString().split("T")[0];
    return [
      { id: "DL-101", courierName: "John Wells", company: "G4S Courier", recipientName: "Principal", itemDescription: "Envelopes - Exam Materials Box", dateReceived: today, status: "At Desk" },
      { id: "DL-102", courierName: "Ann Njeri", company: "Kariuki Distributors", recipientName: "Head of Science", itemDescription: "Diploma Engineering Workshop Lab Chemicals", dateReceived: today, status: "Delivered To Staff" }
    ];
  });

  // Effects for local persistence
  useEffect(() => {
    localStorage.setItem("reception_visitors_log", JSON.stringify(visitors));
  }, [visitors]);

  useEffect(() => {
    if (inquiriesProp === undefined) {
      localStorage.setItem("reception_admission_inquiries", JSON.stringify(localInquiries));
    }
  }, [localInquiries, inquiriesProp]);

  useEffect(() => {
    localStorage.setItem("reception_phone_calls", JSON.stringify(phoneCalls));
  }, [phoneCalls]);

  useEffect(() => {
    localStorage.setItem("reception_daily_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("reception_deliveries", JSON.stringify(deliveries));
  }, [deliveries]);

  const [appointments, setAppointments] = useState<AppointmentRecord[]>(() => {
    const saved = localStorage.getItem("reception_appointments");
    if (saved) return JSON.parse(saved);

    const today = new Date().toISOString().split("T")[0];
    return [
      {
        id: "APT-401",
        visitorName: "Phyllis Kerubo",
        phone: "+254 712 345 678",
        email: "kerubo.phyllis@gmail.com",
        dateTime: `${today}T10:00`,
        hostStaffId: "ST-T-01",
        hostStaffName: "Madam Florence Kiprop",
        purpose: "Admission Consultation",
        status: "Scheduled",
        notes: "Wants to check classroom facilities and boarding house.",
        dateCreated: today
      },
      {
        id: "APT-402",
        visitorName: "David Kipkorir",
        phone: "+254 722 888 999",
        email: "david.kip@yahoo.com",
        dateTime: `${today}T11:30`,
        hostStaffId: "ST-NT-02",
        hostStaffName: "Mr. David Langat (Bursar)",
        purpose: "Fee Structure Review",
        status: "In Progress",
        notes: "College semester fee clearance guidelines discussion.",
        dateCreated: today
      },
      {
        id: "APT-403",
        visitorName: "Arch. Silas Mwenda",
        phone: "+254 788 333 444",
        dateTime: `${today}T14:30`,
        hostStaffId: "ST-T-03",
        hostStaffName: "Dr. Arthur Mwangi (Principal)",
        purpose: "Project Progress Review",
        status: "Completed",
        notes: "Presented the Junior School building construction masterplan drawings.",
        dateCreated: today
      }
    ];
  });

  useEffect(() => {
    localStorage.setItem("reception_appointments", JSON.stringify(appointments));
  }, [appointments]);

  // Integrated Reception Actions Menu state
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  // Search filter terms
  const [visitorSearch, setVisitorSearch] = useState("");
  const [inquirySearch, setInquirySearch] = useState("");
  const [callSearch, setCallSearch] = useState("");
  const [appointmentSearch, setAppointmentSearch] = useState("");

  // Add appointment state
  const [showAddAppointment, setShowAddAppointment] = useState(false);
  const [newAptVisitorName, setNewAptVisitorName] = useState("");
  const [newAptPhone, setNewAptPhone] = useState("");
  const [newAptEmail, setNewAptEmail] = useState("");
  const [newAptDateTime, setNewAptDateTime] = useState("");
  const [newAptStaffId, setNewAptStaffId] = useState("");
  const [newAptPurpose, setNewAptPurpose] = useState("Fee Payment");
  const [newAptNotes, setNewAptNotes] = useState("");

  // Purpose of Visit dynamic options
  const [purposeOptions, setPurposeOptions] = useState<string[]>(() => {
    const saved = localStorage.getItem("reception_purpose_options");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const cleaned = parsed.map((p: string) => p === "Fee Payment Discussion" ? "Fee Payment" : p);
          return Array.from(new Set(cleaned));
        }
      } catch (e) {
        console.error(e);
      }
    }
    return ["Fee Payment", "General Inquiry", "Admission Inquiry", "Supplier Delivery", "General Visit"];
  });

  useEffect(() => {
    localStorage.setItem("reception_purpose_options", JSON.stringify(purposeOptions));
  }, [purposeOptions]);

  const [showAddCustomPurpose, setShowAddCustomPurpose] = useState(false);
  const [customPurposeInput, setCustomPurposeInput] = useState("");

  const handleAddCustomPurpose = () => {
    const trimmed = customPurposeInput.trim();
    if (!trimmed) return;
    if (!purposeOptions.includes(trimmed)) {
      setPurposeOptions(prev => [...prev, trimmed]);
    }
    setNewVisPurpose(trimmed);
    setCustomPurposeInput("");
    setShowAddCustomPurpose(false);
  };

  // Add visitor state
  const [showAddVisitor, setShowAddVisitor] = useState(false);
  const [newVisName, setNewVisName] = useState("");
  const [newVisPhone, setNewVisPhone] = useState("");
  const [newVisIdNo, setNewVisIdNo] = useState("");
  const [newVisPurpose, setNewVisPurpose] = useState<string>("Fee Payment");
  const [newVisStaffId, setNewVisStaffId] = useState("");

  // Add inquiry state
  const [showAddInquiry, setShowAddInquiry] = useState(false);
  const [newInqParent, setNewInqParent] = useState("");
  const [newInqStudent, setNewInqStudent] = useState("");
  const [newInqPhone, setNewInqPhone] = useState("");
  const [newInqEmail, setNewInqEmail] = useState("");
  const [newInqGrade, setNewInqGrade] = useState("Diploma Program");
  const [newInqSource, setNewInqSource] = useState<InquiryRecord["source"]>("Walk-in");
  const [newInqNotes, setNewInqNotes] = useState("");

  // Add call state
  const [showAddCall, setShowAddCall] = useState(false);
  const [newCallName, setNewCallName] = useState("");
  const [newCallPhone, setNewCallPhone] = useState("");
  const [newCallSubject, setNewCallSubject] = useState("");
  const [newCallStaffId, setNewCallStaffId] = useState("");

  // Add delivery state
  const [showAddDelivery, setShowAddDelivery] = useState(false);
  const [newDelCourier, setNewDelCourier] = useState("");
  const [newDelCompany, setNewDelCompany] = useState("");
  const [newDelRecipient, setNewDelRecipient] = useState("");
  const [newDelDesc, setNewDelDesc] = useState("");

  // Active gate pass details
  const [selectedGatePass, setSelectedGatePass] = useState<VisitorRecord | null>(null);

  // Sub-module permissions
  const roleLower = (role || "").toLowerCase();
  const canEditGate = !role || ["security guard", "security", "receptionist", "reception", "front office", "front desk", "school admin", "super admin", "principal", "admin", "system auditor"].some(r => roleLower.includes(r));
  const canEditCRM = !role || ["receptionist", "reception", "front office", "front desk", "school admin", "super admin", "principal", "admin", "class teacher", "teacher"].some(r => roleLower.includes(r));
  const canEditCalls = !role || ["receptionist", "reception", "front office", "front desk", "school admin", "super admin", "principal", "admin"].some(r => roleLower.includes(r));
  const canEditAppointments = !role || ["receptionist", "reception", "front office", "front desk", "school admin", "super admin", "principal", "admin", "deputy principal", "academic dean"].some(r => roleLower.includes(r));
  const canEditTasks = !role || ["receptionist", "reception", "front office", "front desk", "school admin", "super admin", "principal", "admin", "store manager"].some(r => roleLower.includes(r));

  // Visitors operations
  const handleRegisterVisitor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditGate) {
      alert("Registration failed: Your active role does not have authorization to register visitors.");
      return;
    }
    if (!newVisName.trim() || !newVisPhone.trim() || !newVisIdNo.trim()) {
      alert("Please fill in visitor full name, telephone contact, and National ID/Passport number.");
      return;
    }

    const effectiveStaffId = newVisStaffId || (staff && staff.length > 0 ? String(staff[0].id) : "ST-GENERAL");
    const targetStaff = staff.find(st => String(st.id) === String(effectiveStaffId));
    const staffName = targetStaff ? (targetStaff.fullName || targetStaff.name || "School Front Desk") : "School Personnel Desk";
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const dateStr = now.toISOString().split("T")[0];

    const newVis: VisitorRecord = {
      id: "V-" + Date.now(),
      fullName: newVisName.trim(),
      phone: newVisPhone.trim(),
      idNo: newVisIdNo.trim(),
      purpose: newVisPurpose || "General Visit",
      visitedStaffId: effectiveStaffId,
      visitedStaffName: staffName,
      dateLog: dateStr,
      checkInTime: timeStr,
      checkOutTime: null,
      status: "In School"
    };

    const updatedVisitors = [newVis, ...visitors];
    setVisitors(updatedVisitors);
    try {
      localStorage.setItem("reception_visitors_log", JSON.stringify(updatedVisitors));
    } catch (err) {
      console.error(err);
    }

    logAction("Gate Visitor Logged", `Registered entry of visitor ${newVisName} (ID: ${newVisIdNo}) to see ${staffName}`);

    // Send instant alert SMS to Staff (via direct message model update)
    const staffDM: DirectMessage = {
      id: "RECEPTION-SMS-" + Date.now(),
      senderId: "FRONT_DESK",
      senderName: "Reception & Security Desk",
      recipientId: "STAFF_MSG",
      recipientName: staffName,
      subject: "Security Clearance: Visitor Arrived",
      content: `RECEPTION ALERT: Your scheduled visitor, ${newVisName} (ID: ${newVisIdNo}), has cleared security screening at the Main Gate and is on their way to your department/classroom. Reason: ${newVisPurpose}.`,
      date: dateStr,
      isRead: false
    };
    onUpdateDms([staffDM, ...dms]);

    // Reset Form & show slip
    setNewVisName("");
    setNewVisPhone("");
    setNewVisIdNo("");
    setNewVisPurpose("Fee Payment");
    setNewVisStaffId("");
    setShowAddVisitor(false);
    setSelectedGatePass(newVis);
  };

  const handleCheckOutVisitor = (visId: string) => {
    if (!canEditGate) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const dateStr = now.toISOString().split("T")[0];

    const updated = visitors.map(v => {
      if (v.id === visId) {
        logAction("Gate Visitor Checked Out", `Visitor ${v.fullName} checked out of school grounds.`);
        return {
          ...v,
          checkOutTime: timeStr,
          status: "Checked Out" as const
        };
      }
      return v;
    });

    setVisitors(updated);
    alert("Visitor departure registered. Gate exit timestamp logged.");
  };

  // Inquiry CRM operations
  const handleRegisterInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditCRM) return;
    if (!newInqParent || !newInqStudent || !newInqPhone) {
      alert("Please fill in Parent Name, Student Name, and Telephone contact.");
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    const newInq: InquiryRecord = {
      id: "INQ-" + Date.now(),
      parentName: newInqParent,
      studentName: newInqStudent,
      phone: newInqPhone,
      email: newInqEmail || "not_provided@scholarly.co.ke",
      intendedGrade: newInqGrade,
      status: "New",
      source: newInqSource,
      notes: newInqNotes,
      dateCreated: today
    };

    setInquiries([newInq, ...inquiries]);
    logAction("Inquiry Registered", `Logged pre-admission prospective lead from parent ${newInqParent} for candidate ${newInqStudent}`);

    // SMS auto confirmation
    const inquirySms: DirectMessage = {
      id: "INQ-CONF-" + Date.now(),
      senderId: "REGISTRAR",
      senderName: "Office of Admissions",
      recipientId: "P-SMS",
      recipientName: newInqParent,
      subject: "Admissions Inquiry Confirmed",
      content: `Hello ${newInqParent}, thank you for visiting ${schoolName} today. We have successfully logged your admission inquiry for ${newInqStudent} (${newInqGrade}). Your unique Inquiry Lead ID is ${newInq.id}. Our Admissions Dean will reach out shortly for interview scheduling.`,
      date: today,
      isRead: false
    };
    onUpdateDms([inquirySms, ...dms]);

    setNewInqParent("");
    setNewInqStudent("");
    setNewInqPhone("");
    setNewInqEmail("");
    setNewInqNotes("");
    setShowAddInquiry(false);
    alert(`Pre-admission lead registered successfully! Inquiry ticket SMS dispatched to parent.`);
  };

  const handleUpdateInquiryStatus = (inqId: string, nextStatus: InquiryRecord["status"]) => {
    if (!canEditCRM) return;
    const updated = inquiries.map(inq => {
      if (inq.id === inqId) {
        logAction("Inquiry Status Changed", `Inquiry lead ${inq.id} shifted from ${inq.status} to ${nextStatus}`);
        return {
          ...inq,
          status: nextStatus
        };
      }
      return inq;
    });
    setInquiries(updated);
  };

  // Phone calls operations
  const handleRegisterCall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditCalls) return;
    if (!newCallName || !newCallPhone || !newCallSubject || !newCallStaffId) {
      alert("Please enter caller details and assign a recipient staff member.");
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    const targetStaff = staff.find(st => st.id === newCallStaffId);
    const staffName = targetStaff ? targetStaff.fullName : "School Office";

    const newCall: PhoneCallLog = {
      id: "CALL-" + Date.now(),
      callerName: newCallName,
      phone: newCallPhone,
      subject: newCallSubject,
      receivedBy: "Receptionist",
      assignedStaffId: newCallStaffId,
      assignedStaffName: staffName,
      status: "Pending Callback",
      date: today
    };

    setPhoneCalls([newCall, ...phoneCalls]);
    logAction("Phone Call Logged", `Logged incoming call from ${newCallName} assigned to ${staffName}`);

    // Direct Message notification
    const callNotice: DirectMessage = {
      id: "CALL-NOTIFY-" + Date.now(),
      senderId: "RECEPTIONIST",
      senderName: "Front Office Desk",
      recipientId: "STAFF_CALL",
      recipientName: staffName,
      subject: "Telephone Call Alert",
      content: `You received an incoming telephone query from ${newCallName} (${newCallPhone}) at the front desk. Topic: ${newCallSubject}. Please call them back to resolve their query.`,
      date: today,
      isRead: false
    };
    onUpdateDms([callNotice, ...dms]);

    setNewCallName("");
    setNewCallPhone("");
    setNewCallSubject("");
    setNewCallStaffId("");
    setShowAddCall(false);
    alert("Phone call query logged. Notification routed to assigned staff member's communication portal.");
  };

  const handleUpdateCallStatus = (callId: string, nextStatus: PhoneCallLog["status"]) => {
    if (!canEditCalls) return;
    const updated = phoneCalls.map(c => {
      if (c.id === callId) {
        logAction("Call Status Updated", `Call log ${c.id} updated to ${nextStatus}`);
        return {
          ...c,
          status: nextStatus
        };
      }
      return c;
    });
    setPhoneCalls(updated);
  };

  const handleRegisterAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditAppointments) return;
    if (!newAptVisitorName || !newAptPhone || !newAptDateTime || !newAptStaffId) {
      alert("Please fill in visitor name, phone, date/time, and host staff member.");
      return;
    }

    const targetStaff = staff.find(st => st.id === newAptStaffId);
    const staffName = targetStaff ? targetStaff.fullName : "School Office";

    const newApt: AppointmentRecord = {
      id: `APT-${Math.floor(100 + Math.random() * 900)}`,
      visitorName: newAptVisitorName,
      phone: newAptPhone,
      email: newAptEmail || undefined,
      dateTime: newAptDateTime,
      hostStaffId: newAptStaffId,
      hostStaffName: staffName,
      purpose: newAptPurpose,
      status: "Scheduled",
      notes: newAptNotes || undefined,
      dateCreated: new Date().toISOString().split("T")[0]
    };

    setAppointments([newApt, ...appointments]);
    logAction("Appointment Scheduled", `Booked appointment for ${newAptVisitorName} to meet ${staffName} on ${newAptDateTime}`);

    // Route a notification DM to the host staff member
    const todayStr = new Date().toISOString().split("T")[0];
    const aptDM: DirectMessage = {
      id: `DM-${Date.now()}`,
      senderId: "RECEPTION",
      senderName: "School Reception Desk",
      recipientId: newAptStaffId,
      recipientName: staffName,
      subject: "New Host Appointment Scheduled",
      content: `New Appointment Scheduled: ${newAptVisitorName} has booked a session to meet with you on ${newAptDateTime.replace("T", " ")} for "${newAptPurpose}".`,
      date: todayStr,
      isRead: false
    };
    onUpdateDms([aptDM, ...dms]);

    // Reset fields
    setNewAptVisitorName("");
    setNewAptPhone("");
    setNewAptEmail("");
    setNewAptDateTime("");
    setNewAptStaffId("");
    setNewAptPurpose("Fee Payment");
    setNewAptNotes("");
    setShowAddAppointment(false);

    alert("Appointment successfully scheduled! Host staff member has been notified.");
  };

  const handleUpdateAppointmentStatus = (aptId: string, nextStatus: AppointmentRecord["status"]) => {
    if (!canEditAppointments) return;
    const updated = appointments.map(a => {
      if (a.id === aptId) {
        logAction("Appointment Status Updated", `Appointment ${a.id} status changed to ${nextStatus}`);
        return {
          ...a,
          status: nextStatus
        };
      }
      return a;
    });
    setAppointments(updated);
  };

  // Receptionist daily checklist
  const handleToggleTask = (taskId: string) => {
    if (!canEditTasks) return;
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        return {
          ...t,
          completed: !t.completed
        };
      }
      return t;
    });
    setTasks(updated);
  };

  // Deliveries operations
  const handleRegisterDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditTasks) return;
    if (!newDelCourier || !newDelCompany || !newDelRecipient || !newDelDesc) {
      alert("Please complete courier, dispatch company, and package details.");
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    const newDel: DeliveryLog = {
      id: "DL-" + Date.now(),
      courierName: newDelCourier,
      company: newDelCompany,
      recipientName: newDelRecipient,
      itemDescription: newDelDesc,
      dateReceived: today,
      status: "At Desk"
    };

    setDeliveries([newDel, ...deliveries]);
    logAction("Package Delivery Logged", `Received package from ${newDelCompany} via ${newDelCourier} destined for ${newDelRecipient}`);

    // Reset delivery form
    setNewDelCourier("");
    setNewDelCompany("");
    setNewDelRecipient("");
    setNewDelDesc("");
    setShowAddDelivery(false);
    alert("Delivery logged! Placed on reception holding rack.");
  };

  const handleDispatchDelivery = (delId: string) => {
    if (!canEditTasks) return;
    const updated = deliveries.map(d => {
      if (d.id === delId) {
        logAction("Delivery Dispatched", `Handed over parcel ${d.id} to recipient ${d.recipientName}`);
        return {
          ...d,
          status: "Delivered To Staff" as const
        };
      }
      return d;
    });
    setDeliveries(updated);
  };

  return (
    <div className="space-y-6 font-sans text-xs">
      
      {/* HEADER HERO AREA */}
      <div className="hidden bg-gradient-to-r from-teal-800 to-slate-900 text-white rounded-2xl p-6 border border-teal-700 shadow-md relative overflow-hidden">
        <div className="absolute right-0 -bottom-10 opacity-10 flex items-center justify-center pointer-events-none">
          <Shield className="w-64 h-64 text-teal-200 animate-pulse" />
        </div>
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-teal-400 text-slate-900 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider">
              {viewMode === "gate_only" ? "Campus Security Control" : viewMode === "crm_only" ? "Admission Leads & CRM" : "Front Office & Desk CRM"}
            </span>
            <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider">
              {viewMode === "gate_only" ? "Gate Access Log" : viewMode === "crm_only" ? "CRM Pipeline" : viewMode === "reception_only" ? "Desk CRM & Comms" : "Gate Book & Desk CRM"}
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl text-teal-300 font-sans">
            {viewMode === "gate_only" 
              ? `${schoolName} Visitor Gate` 
              : viewMode === "crm_only"
                ? "Admission Leads (CRM)"
                : viewMode === "reception_only" 
                  ? `${schoolName} Reception & Front Office` 
                  : `${schoolName} Reception & Gate Management`}
          </h2>
          <p className="text-slate-300 max-w-3xl text-xs leading-relaxed font-medium">
            {viewMode === "gate_only" 
              ? "Maintain a secure environment by managing digital campus visitor logs, authorizing physical gate passes, and recording check-out timestamps at the school perimeter gate."
              : viewMode === "crm_only"
                ? "Track and manage candidate admissions pipelines, pre-registration inquiries, and new parent consultations dynamically."
                : viewMode === "reception_only" 
                  ? "Welcome to the front office administration desk. Track incoming phone inquiries, log courier deliveries, and manage administrative office tasks."
                  : "Welcome to the front office administration desk. Maintain a secure environment by managing digital campus visitor logs, authorizing physical gate passes, capturing admissions pre-registration inquiries, tracking incoming phone inquiries, and verifying courier parcel deliveries."}
          </p>
        </div>
      </div>

      {/* RECEPTION TABS & INTEGRATED ACTIONS ICON */}
      {viewMode !== "gate_only" && viewMode !== "crm_only" && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white p-1 rounded-xl shadow-xs">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            <button
              type="button"
              id="reception-tab-appointments"
              onClick={() => setActiveTab("appointments")}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 tracking-wide cursor-pointer ${
                activeTab === "appointments"
                  ? "border-emerald-600 text-emerald-700 bg-emerald-50/40"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>Host Appointment Scheduling</span>
            </button>

            <button
              type="button"
              id="reception-tab-crm"
              onClick={() => setActiveTab("crm")}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 tracking-wide cursor-pointer ${
                activeTab === "crm"
                  ? "border-teal-600 text-teal-700 bg-teal-50/40"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              <ClipboardList className="w-4 h-4 text-teal-600" />
              <span>Admission Leads (CRM)</span>
            </button>

            <button
              type="button"
              id="reception-tab-calls"
              onClick={() => setActiveTab("calls")}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 tracking-wide cursor-pointer ${
                activeTab === "calls"
                  ? "border-teal-600 text-teal-700 bg-teal-50/40"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              <PhoneCall className="w-4 h-4 text-blue-500" />
              <span>Telephone Logs</span>
            </button>

            <button
              type="button"
              id="reception-tab-tasks"
              onClick={() => setActiveTab("tasks")}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 tracking-wide cursor-pointer ${
                activeTab === "tasks"
                  ? "border-teal-600 text-teal-700 bg-teal-50/40"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              <ListTodo className="w-4 h-4 text-orange-500" />
              <span>Office Tasks & Courier</span>
            </button>
          </div>
        </div>
      )}


      {/* TAB 1: VISITOR GATE BOOK */}
      {activeTab === "gate" && (
        <div className="space-y-4 animate-fadeIn font-sans">
          {!canEditGate && (
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-teal-900 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-teal-100 rounded-lg text-teal-800 font-bold">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold block text-teal-950">Active Gate Clearance Log — Read-Only Mode</span>
                  <span className="text-[11px] text-teal-800/90 font-medium">
                    Active role (&ldquo;{role}&rdquo;) can inspect perimeter logs and guest entries. Registering new entries or checking out guests is restricted to Security Guards, Receptionists, and School Administrators.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-teal-200/80 text-teal-900 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
                Read Only
              </span>
            </div>
          )}
          
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-teal-600" />
                Active Gate Clearance Log
              </h3>
              <p className="text-slate-400 text-[11px] font-medium">Maintain rigorous perimeter access logs by authorizing entry, assigning gate passes, and recording check-out timestamps.</p>
            </div>
            
            {canEditGate && (
              <button
                type="button"
                id="btn-add-visitor"
                onClick={() => setShowAddVisitor(!showAddVisitor)}
                className="bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Register Gate Entry</span>
              </button>
            )}
          </div>

          {/* Full Screen Balanced Modal for Perimeter Access Clearance */}
          {showAddVisitor && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
              <form 
                onSubmit={handleRegisterVisitor} 
                className="bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 w-full max-w-4xl relative animate-in fade-in zoom-in-95 my-auto"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl border border-teal-200">
                      <Shield className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-base sm:text-lg uppercase tracking-wide">
                        Perimeter Access clearance
                      </h4>
                      <p className="text-slate-500 text-xs font-medium mt-0.5">
                        Security Clearance & Authorized Gate Entry Registration
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddVisitor(false)}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  <div>
                    <label id="visitor-name-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs uppercase tracking-wider">
                      Visitor Full Name *
                    </label>
                    <input
                      aria-labelledby="visitor-name-lbl"
                      type="text"
                      required
                      placeholder="e.g. Samuel Wakoli"
                      value={newVisName}
                      onChange={(e) => setNewVisName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-semibold text-slate-900 focus:bg-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500 focus:outline-hidden transition-all"
                    />
                  </div>

                  <div>
                    <label id="visitor-phone-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs uppercase tracking-wider">
                      Telephone Contact *
                    </label>
                    <input
                      aria-labelledby="visitor-phone-lbl"
                      type="text"
                      required
                      placeholder="e.g. +254 705 999 000"
                      value={newVisPhone}
                      onChange={(e) => setNewVisPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-mono text-xs font-semibold text-slate-900 focus:bg-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500 focus:outline-hidden transition-all"
                    />
                  </div>

                  <div>
                    <label id="visitor-id-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs uppercase tracking-wider">
                      National ID / Passport No *
                    </label>
                    <input
                      aria-labelledby="visitor-id-lbl"
                      type="text"
                      required
                      placeholder="e.g. 31224556"
                      value={newVisIdNo}
                      onChange={(e) => setNewVisIdNo(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-mono text-xs font-semibold text-slate-900 focus:bg-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500 focus:outline-hidden transition-all"
                    />
                  </div>

                  <div className="lg:col-span-1">
                    <div className="flex items-center justify-between mb-1.5">
                      <label id="visitor-purpose-lbl" className="block text-slate-700 font-bold text-xs uppercase tracking-wider">
                        Purpose of Visit *
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAddCustomPurpose(!showAddCustomPurpose)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2 py-0.5 rounded-md transition-colors"
                        title="Quickly add a custom purpose of visit"
                      >
                        <Plus className="w-3 h-3" />
                        <span>+ Quick Add</span>
                      </button>
                    </div>

                    {showAddCustomPurpose ? (
                      <div className="flex gap-1.5 items-center">
                        <input
                          type="text"
                          placeholder="Enter purpose (e.g. Audit, Fee Payment)..."
                          value={customPurposeInput}
                          onChange={(e) => setCustomPurposeInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddCustomPurpose();
                            }
                          }}
                          className="flex-1 bg-white border border-teal-400 rounded-xl p-2 font-semibold text-slate-800 text-xs focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomPurpose}
                          className="bg-teal-600 text-white font-bold px-3 py-2 text-xs rounded-xl hover:bg-teal-700 shrink-0"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowAddCustomPurpose(false); setCustomPurposeInput(""); }}
                          className="bg-slate-200 text-slate-700 font-semibold px-2 py-2 text-xs rounded-xl hover:bg-slate-300 shrink-0"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <select
                        aria-labelledby="visitor-purpose-lbl"
                        value={newVisPurpose}
                        onChange={(e) => setNewVisPurpose(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-semibold text-slate-900 focus:bg-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500 focus:outline-hidden transition-all"
                      >
                        {purposeOptions.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label id="visitor-staff-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs uppercase tracking-wider">
                      Visited Staff Personnel *
                    </label>
                    <SearchableStaffSelect
                      staffList={staff}
                      selectedStaffId={newVisStaffId}
                      onSelectStaff={(id) => setNewVisStaffId(id)}
                      required
                      accentColor="teal"
                      placeholder="Type name, role or department to search staff..."
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 justify-end border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => setShowAddVisitor(false)}
                    className="bg-slate-100 text-slate-700 font-bold text-xs px-5 py-2.5 rounded-xl hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl transition-colors shadow-sm flex items-center gap-2"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Authorize Gate Pass & Issue Slip</span>
                  </button>
                </div>
              </form>
            </div>
          )}



          {/* Date Log View Period Filter */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center text-xs font-bold text-slate-800 mr-1">
                <Calendar className="w-4 h-4 text-teal-600" />
              </div>
              <button
                type="button"
                onClick={() => setSelectedLogDate("today")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedLogDate === "today"
                    ? "bg-teal-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Today ({formatDate(todayStr)})
              </button>
              <button
                type="button"
                onClick={() => setSelectedLogDate("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedLogDate === "all"
                    ? "bg-teal-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Historical Logs
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLogDate("custom");
                    if (!customLogDate) setCustomLogDate(todayStr);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedLogDate === "custom"
                      ? "bg-teal-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Pick Date
                </button>
                {selectedLogDate === "custom" && (
                  <input
                    type="date"
                    value={customLogDate || todayStr}
                    onChange={(e) => setCustomLogDate(e.target.value)}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-teal-500"
                  />
                )}
              </div>
            </div>


          </div>

          {/* Search */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-2 shadow-2xs">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search visitor records by name, phone, or ID..."
              value={visitorSearch}
              onChange={(e) => setVisitorSearch(e.target.value)}
              className="bg-transparent border-none w-full focus:outline-hidden font-medium text-slate-800 text-xs"
            />
          </div>

          {/* Records list */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3 text-left w-24 min-w-[85px] whitespace-nowrap">Date Log</th>
                    <th className="py-2.5 px-3 text-left w-44 min-w-[140px]">Visitor Name</th>
                    <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Credentials</th>
                    <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Purpose</th>
                    <th className="py-2.5 px-3 text-left min-w-[140px]">Staff Host</th>
                    <th className="py-2.5 px-3 text-center w-20 min-w-[70px] whitespace-nowrap">Time In</th>
                    <th className="py-2.5 px-3 text-center w-20 min-w-[70px] whitespace-nowrap">Time Out</th>
                    <th className="py-2.5 px-3 text-center w-28 min-w-[95px] whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-3 text-center w-24 min-w-[80px] whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans font-medium text-slate-800 text-xs">
                  {visitors
                    .filter(v => {
                      const vDate = extractVisitorDate(v);
                      if (selectedLogDate === "today") {
                        if (vDate !== todayStr) return false;
                      } else if (selectedLogDate === "custom") {
                        if (customLogDate && vDate !== customLogDate) return false;
                      }

                      const q = visitorSearch.toLowerCase().trim();
                      if (!q) return true;
                      return (
                        v.fullName.toLowerCase().includes(q) ||
                        v.phone.includes(q) ||
                        v.idNo.includes(q) ||
                        v.purpose.toLowerCase().includes(q) ||
                        v.visitedStaffName.toLowerCase().includes(q)
                      );
                    })
                    .map(v => (
                      <tr key={v.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 whitespace-nowrap font-mono font-semibold text-slate-700 text-xs">
                          {formatDate(extractVisitorDate(v))}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-950 block text-xs">{v.fullName}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedGatePass(v)}
                            className="text-[10px] text-teal-600 hover:text-teal-700 font-semibold flex items-center gap-0.5 mt-0.5 cursor-pointer"
                          >
                            <QrCode className="w-3 h-3" /> View Gate Slip
                          </button>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="block font-mono font-semibold text-slate-600 text-xs">{v.phone}</span>
                          <span className="block text-[10px] text-slate-400 font-mono">ID: {v.idNo}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap border ${
                            v.purpose === "Admission Inquiry" ? "bg-blue-50 text-blue-700 border-blue-200" :
                            v.purpose.includes("Fee") ? "bg-amber-50 text-amber-700 border-amber-200" :
                            v.purpose === "Supplier Delivery" ? "bg-orange-50 text-orange-700 border-orange-200" : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}>
                            {v.purpose}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <strong className="text-slate-800 font-semibold text-xs block">{v.visitedStaffName}</strong>
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-800 font-mono text-xs whitespace-nowrap font-bold">
                          {extractVisitorTimeOnly(v.checkInTime)}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-800 font-mono text-xs whitespace-nowrap font-bold">
                          {v.checkOutTime ? extractVisitorTimeOnly(v.checkOutTime) : "—"}
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            v.status === "In School" ? "bg-rose-50 text-rose-700 border-rose-200 animate-pulse" : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${v.status === "In School" ? "bg-rose-500" : "bg-slate-400"}`}></span>
                            {v.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          {canEditGate && v.status === "In School" ? (
                            <button
                              type="button"
                              onClick={() => handleCheckOutVisitor(v.id)}
                              className="text-rose-600 hover:text-rose-700 font-bold hover:underline bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-md text-[11px] transition-colors cursor-pointer"
                            >
                              Check Out
                            </button>
                          ) : (
                            <span className="text-slate-400 text-xs font-medium">{v.status === "In School" ? "Active" : "Archived"}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* GATE PASS SLIP MODAL */}
          {selectedGatePass && (
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 max-w-sm w-full font-mono text-xs text-slate-800 space-y-4 relative">
                <button
                  type="button"
                  onClick={() => setSelectedGatePass(null)}
                  className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
                
                <div className="text-center space-y-1 border-b pb-3">
                  <Building className="w-8 h-8 text-teal-600 mx-auto" />
                  <h4 className="font-bold text-slate-900 text-sm uppercase">SCHOLARLY ACADEMY</h4>
                  <p className="text-[10px] text-slate-500">Main Gate Entry Slip</p>
                </div>

                <div className="space-y-2 py-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">PASS NO:</span>
                    <span className="font-bold text-slate-950">{selectedGatePass.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">DATE LOG:</span>
                    <span className="font-bold text-slate-950 font-mono">{formatDate(extractVisitorDate(selectedGatePass))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">VISITOR:</span>
                    <span className="font-bold text-slate-950 uppercase">{selectedGatePass.fullName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">ID NUMBER:</span>
                    <span className="font-bold text-slate-950 font-mono">{selectedGatePass.idNo}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">PHONE:</span>
                    <span className="font-bold text-slate-950">{selectedGatePass.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">PURPOSE:</span>
                    <span className="font-bold text-slate-950">{selectedGatePass.purpose}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">HOST STAFF:</span>
                    <span className="font-bold text-slate-950 text-right">{selectedGatePass.visitedStaffName}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 mt-2">
                    <span className="text-slate-500">CHECK-IN TIME:</span>
                    <span className="font-bold text-teal-600">{extractVisitorTimeOnly(selectedGatePass.checkInTime)}</span>
                  </div>
                  {selectedGatePass.checkOutTime && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">CHECK-OUT TIME:</span>
                      <span className="font-bold text-rose-600">{extractVisitorTimeOnly(selectedGatePass.checkOutTime)}</span>
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center space-y-1">
                  <QrCode className="w-20 h-20 text-slate-800 mx-auto" />
                  <p className="text-[9px] text-slate-400">Scan at Security Checkpoint when exiting the school premises.</p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      alert("Printing Gate Pass Slip...");
                      setSelectedGatePass(null);
                    }}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 rounded-lg transition-colors"
                  >
                    Print Slip
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      )}


      {/* TAB 2: ADMISSION CRM LEADS */}
      {activeTab === "crm" && (
        <div className="space-y-4 animate-fadeIn font-sans">
          {!canEditCRM && (
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-teal-900 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-teal-100 rounded-lg text-teal-800 font-bold">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold block text-teal-950">Admission Inquiry CRM — Read-Only Mode</span>
                  <span className="text-[11px] text-teal-800/90 font-medium">
                    Active role (&ldquo;{role}&rdquo;) can view prospective parent leads and admission inquiry pipelines. Managing inquiry status or logging new leads is restricted to Admissions Desk & Academic Deans.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-teal-200/80 text-teal-900 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
                Read Only
              </span>
            </div>
          )}
          
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-teal-600" />
                Admission Inquiry Lead Pipeline
              </h3>
              <p className="text-slate-400 text-[11px] font-medium">Record prospective walk-in or phone-in admissions. Track candidates from initial query through interviews to official enrollments.</p>
            </div>
            
            {canEditCRM && (
              <button
                type="button"
                id="btn-add-inquiry"
                onClick={() => setShowAddInquiry(!showAddInquiry)}
                className="bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Record New Inquiry</span>
              </button>
            )}
          </div>

          <div className="bg-teal-50/80 border border-teal-200/80 p-3.5 rounded-xl flex items-center gap-2.5 text-xs text-teal-950 shadow-2xs text-left">
            <span className="p-1.5 bg-teal-100 rounded-md text-teal-800 font-extrabold text-[10px] select-none uppercase font-mono">Auto-Synced</span>
            <div className="flex-1">
              <strong>Admissions Workflow Sync:</strong> Receptionists record new walk-in or telephone leads here. New leads automatically transfer to the <strong>Admissions Module (Total Incoming Applications)</strong> where Administrators verify documents, schedule follow-ups, issue offers, or enroll candidates. Pipeline Progress updates dynamically below as actions are taken by Administrators.
            </div>
          </div>

          {/* Form */}
          {showAddInquiry && (
            <form onSubmit={handleRegisterInquiry} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4 max-w-2xl">
              <h4 className="font-bold text-slate-800 uppercase text-xs flex items-center gap-2 border-b pb-2">
                <Users className="w-4 h-4 text-teal-600" />
                Prospect Pre-Admission Details
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label id="inq-parent-name-lbl" className="block text-slate-600 font-bold mb-1">Parent/Guardian Name *</label>
                  <input
                    aria-labelledby="inq-parent-name-lbl"
                    type="text"
                    required
                    placeholder="e.g. Mary Wambua"
                    value={newInqParent}
                    onChange={(e) => setNewInqParent(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label id="inq-student-name-lbl" className="block text-slate-600 font-bold mb-1">Applicant Name *</label>
                  <input
                    aria-labelledby="inq-student-name-lbl"
                    type="text"
                    required
                    placeholder="e.g. Alex Wambua"
                    value={newInqStudent}
                    onChange={(e) => setNewInqStudent(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label id="inq-phone-num-lbl" className="block text-slate-600 font-bold mb-1">Parent/Sponsor Telephone *</label>
                  <input
                    aria-labelledby="inq-phone-num-lbl"
                    type="text"
                    required
                    placeholder="e.g. +254 701 444 555"
                    value={newInqPhone}
                    onChange={(e) => setNewInqPhone(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono font-medium focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label id="inq-email-addr-lbl" className="block text-slate-600 font-bold mb-1">Parent/Sponsor Email</label>
                  <input
                    aria-labelledby="inq-email-addr-lbl"
                    type="email"
                    placeholder="e.g. mary.w@outlook.com"
                    value={newInqEmail}
                    onChange={(e) => setNewInqEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label id="inq-grade-lvl-lbl" className="block text-slate-600 font-bold mb-1">Intended Program / Course</label>
                  <select
                    aria-labelledby="inq-grade-lvl-lbl"
                    value={newInqGrade}
                    onChange={(e) => setNewInqGrade(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-semibold text-slate-800 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                  >
                    {EASTPORT_SCHOOLS_DEPARTMENTS.map((sch) => {
                      const schoolCourses = EASTPORT_COURSES_CATALOG.filter((c) => c.school === sch);
                      if (schoolCourses.length === 0) return null;
                      return (
                        <optgroup key={sch} label={sch}>
                          {schoolCourses.map((crs) => (
                            <option key={crs.id} value={crs.name}>
                              {crs.name} ({crs.duration})
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label id="inq-lead-src-lbl" className="block text-slate-600 font-bold mb-1">Lead Traffic Source</label>
                  <select
                    aria-labelledby="inq-lead-src-lbl"
                    value={newInqSource}
                    onChange={(e) => setNewInqSource(e.target.value as InquiryRecord["source"])}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-semibold text-slate-800 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                  >
                    <option value="Walk-in">Walk-in Visit</option>
                    <option value="Website">Website Portal</option>
                    <option value="Social Media">Social Media Channels</option>
                    <option value="Referral">Word of Mouth Referral</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label id="inq-notes-lbl" className="block text-slate-600 font-bold mb-1">Inquiry Discussion & Requirements Notes</label>
                  <textarea
                    aria-labelledby="inq-notes-lbl"
                    rows={2}
                    placeholder="Describe specific parent questions, boarding needs, clubs interest, or syllabus queries..."
                    value={newInqNotes}
                    onChange={(e) => setNewInqNotes(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end border-t pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddInquiry(false)}
                  className="bg-slate-200 text-slate-700 font-bold px-4 py-2 rounded-lg hover:bg-slate-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-5 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  Register Inquiry Lead
                </button>
              </div>
            </form>
          )}

          {/* Search bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-2 shadow-2xs">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Filter prospective lead records by parent name, child name, phone number..."
              value={inquirySearch}
              onChange={(e) => setInquirySearch(e.target.value)}
              className="bg-transparent border-none w-full focus:outline-hidden font-medium text-slate-800"
            />
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3 text-left w-32 min-w-[110px]">Inquiry ID &amp; Date</th>
                    <th className="py-2.5 px-3 text-left w-44 min-w-[140px]">Parent / Sponsor</th>
                    <th className="py-2.5 px-3 text-left w-44 min-w-[140px]">Program / Course</th>
                    <th className="py-2.5 px-3 text-left w-28 min-w-[95px]">Source</th>
                    <th className="py-2.5 px-3 text-left min-w-[150px]">Observations / Notes</th>
                    <th className="py-2.5 px-3 text-center w-32 min-w-[110px]">Lead Status</th>
                    <th className="py-2.5 px-3 text-center w-36 min-w-[120px]">Pipeline Progress Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans font-medium text-slate-800">
                  {inquiries
                    .filter(inq => 
                      inq.parentName.toLowerCase().includes(inquirySearch.toLowerCase()) ||
                      inq.studentName.toLowerCase().includes(inquirySearch.toLowerCase()) ||
                      inq.phone.includes(inquirySearch)
                    )
                    .map(inq => (
                      <tr key={inq.id} className="hover:bg-slate-50/50 text-[11px]">
                        <td className="py-2.5 px-3 font-mono">
                          <span className="font-mono font-bold text-slate-900 block">{inq.id}</span>
                          <span className="text-[10px] text-slate-400 block">{formatDate(inq.dateCreated)}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <strong className="text-slate-900 text-xs block">{inq.parentName}</strong>
                          <span className="block font-mono text-slate-600">{inq.phone}</span>
                          <span className="block text-[10px] text-slate-400">{inq.email}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <strong className="text-slate-950 block">{inq.studentName}</strong>
                          <span className="text-slate-900 font-semibold text-xs mt-0.5 block">{inq.intendedGrade}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="text-slate-600 font-medium text-xs">{inq.source}</span>
                        </td>
                        <td className="py-2.5 px-3 max-w-sm">
                          <p className="text-slate-500 leading-tight font-medium line-clamp-2">{inq.notes || "No extra comments provided."}</p>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`text-xs font-semibold ${
    inq.status === "New" ? "text-blue-700 font-bold" :
    inq.status === "Follow-up Scheduled" ? "text-amber-700" :
    inq.status === "Assessment Booked" || inq.status === "Credentials Review" ? "text-indigo-700" :
    inq.status === "Pending Approval" ? "text-purple-700 font-bold" :
    inq.status === "Approved" ? "text-teal-700 font-bold" :
    inq.status === "Enrolled" ? "text-emerald-700 font-bold" :
    "text-rose-700"
  }`}>
    {inq.status === "Assessment Booked" ? "Credentials Review" : inq.status}
  </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex flex-col items-center justify-center">
                            {inq.status === "New" && (
                              <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-2xs">
                                <Clock className="w-3 h-3 text-blue-500 shrink-0" />
                                <span>New Lead (Pending Admin)</span>
                              </span>
                            )}
                            {inq.status === "Follow-up Scheduled" && (
                              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-2xs">
                                <PhoneCall className="w-3 h-3 text-amber-600 shrink-0" />
                                <span>Follow-up Action Taken</span>
                              </span>
                            )}
                            {(inq.status === "Assessment Booked" || inq.status === "Credentials Review") && (
                              <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-2xs">
                                <FileText className="w-3 h-3 text-indigo-600 shrink-0" />
                                <span>Credentials Verified</span>
                              </span>
                            )}
                            {inq.status === "Pending Approval" && (
                              <span className="px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-2xs">
                                <ShieldCheck className="w-3 h-3 text-purple-600 shrink-0" />
                                <span>Pending Admin Approval</span>
                              </span>
                            )}
                            {inq.status === "Approved" && (
                              <span className="px-2.5 py-1 bg-teal-50 text-teal-700 border border-teal-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-2xs">
                                <CheckCircle2 className="w-3 h-3 text-teal-600 shrink-0" />
                                <span>Offer Letter Approved</span>
                              </span>
                            )}
                            {inq.status === "Enrolled" && (
                              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-2xs">
                                <UserCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span>Student Enrolled</span>
                              </span>
                            )}
                            {inq.status === "Closed" && (
                              <span className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-2xs">
                                <X className="w-3 h-3 text-rose-500 shrink-0" />
                                <span>Lead Closed</span>
                              </span>
                            )}
                            <span className="text-[9px] text-slate-400 font-semibold block mt-1 tracking-tight">
                              Updated by Admissions Admin
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}


      {/* TAB 3: PHONE CALL LOGS */}
      {activeTab === "calls" && (
        <div className="space-y-4 animate-fadeIn font-sans">
          {!canEditCalls && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-blue-900 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-100 rounded-lg text-blue-800 font-bold">
                  <PhoneCall className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold block text-blue-950">Inbound Phone Call Logs — Read-Only Mode</span>
                  <span className="text-[11px] text-blue-800/90 font-medium">
                    Active role (&ldquo;{role}&rdquo;) can review phone logs and callback assignments. Logging calls or resolving call status is restricted to Receptionists and Front Office Administrators.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-blue-200/80 text-blue-900 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
                Read Only
              </span>
            </div>
          )}
          
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                <PhoneCall className="w-4 h-4 text-blue-600" />
                Front Desk Telephone Call Book
              </h3>
              <p className="text-slate-400 text-[11px] font-medium">Log incoming telephone inquiries from parents, suppliers, or other parties. Route call alerts to the correct school staff members instantly.</p>
            </div>
            
            {canEditCalls && (
              <button
                type="button"
                id="btn-add-call"
                onClick={() => setShowAddCall(!showAddCall)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Log Telephone Call</span>
              </button>
            )}
          </div>

          {/* Form */}
          {showAddCall && (
            <form onSubmit={handleRegisterCall} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4 max-w-2xl">
              <h4 className="font-bold text-slate-800 uppercase text-xs flex items-center gap-2 border-b pb-2">
                <Phone className="w-4 h-4 text-blue-500" />
                Record Call Enquiry Details
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label id="call-caller-name-lbl" className="block text-slate-600 font-bold mb-1">Caller Name *</label>
                  <input
                    aria-labelledby="call-caller-name-lbl"
                    type="text"
                    required
                    placeholder="e.g. Peter Kamau"
                    value={newCallName}
                    onChange={(e) => setNewCallName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label id="call-caller-phone-lbl" className="block text-slate-600 font-bold mb-1">Caller Phone Number *</label>
                  <input
                    aria-labelledby="call-caller-phone-lbl"
                    type="text"
                    required
                    placeholder="e.g. +254 715 666 777"
                    value={newCallPhone}
                    onChange={(e) => setNewCallPhone(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono font-medium focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="md:col-span-2">
                  <label id="call-subject-lbl" className="block text-slate-600 font-bold mb-1">Call Query Topic / Message *</label>
                  <input
                    aria-labelledby="call-subject-lbl"
                    type="text"
                    required
                    placeholder="e.g. Inquiry about TVETA diploma module syllabus requirements for Year 1"
                    value={newCallSubject}
                    onChange={(e) => setNewCallSubject(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="md:col-span-2">
                  <label id="call-staff-lbl" className="block text-slate-600 font-bold mb-1">Route Callback To (Staff Member) *</label>
                  <SearchableStaffSelect
                    staffList={staff}
                    selectedStaffId={newCallStaffId}
                    onSelectStaff={(id) => setNewCallStaffId(id)}
                    required
                    accentColor="blue"
                    placeholder="Search staff member for callback..."
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end border-t pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddCall(false)}
                  className="bg-slate-200 text-slate-700 font-bold px-4 py-2 rounded-lg hover:bg-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2 rounded-lg transition-colors"
                >
                  Log Call & Dispatch Alert
                </button>
              </div>
            </form>
          )}

          {/* Search bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-2 shadow-2xs">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search phone logs by caller name, number, or routed staff..."
              value={callSearch}
              onChange={(e) => setCallSearch(e.target.value)}
              className="bg-transparent border-none w-full focus:outline-hidden font-medium text-slate-800"
            />
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3 text-left w-44 min-w-[140px]">Caller Info</th>
                    <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Telephone</th>
                    <th className="py-2.5 px-3 text-left min-w-[160px]">Query Subject / Content</th>
                    <th className="py-2.5 px-3 text-left w-44 min-w-[140px]">Assigned Callback Staff</th>
                    <th className="py-2.5 px-3 text-center w-32 min-w-[105px]">Callback Status</th>
                    <th className="py-2.5 px-3 text-center w-28 min-w-[95px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans font-medium text-slate-800">
                  {phoneCalls
                    .filter(c => 
                      c.callerName.toLowerCase().includes(callSearch.toLowerCase()) ||
                      c.phone.includes(callSearch) ||
                      c.assignedStaffName.toLowerCase().includes(callSearch.toLowerCase())
                    )
                    .map(c => (
                      <tr key={c.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-950 block">{c.callerName}</span>
                          <span className="text-[10px] text-slate-400 font-mono block">Logged: {formatDate(c.date)}</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-600">{c.phone}</td>
                        <td className="py-2.5 px-3 max-w-sm">
                          <p className="text-slate-650 leading-tight font-medium">{c.subject}</p>
                        </td>
                        <td className="py-2.5 px-3">
                          <strong className="text-slate-800 font-semibold block">{c.assignedStaffName}</strong>
                          <span className="text-[10px] text-slate-400 block">Via: {c.receivedBy}</span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            c.status === "Pending Callback" ? "bg-orange-50 text-orange-600 animate-pulse border border-orange-100" :
                            c.status === "Resolved" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
                            "bg-slate-100 text-slate-500 border border-slate-200"
                          }`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex gap-2 justify-center">
                            {canEditCalls && c.status === "Pending Callback" ? (
                              <button
                                type="button"
                                onClick={() => handleUpdateCallStatus(c.id, "Resolved")}
                                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2 py-1 rounded text-[10px] border border-emerald-200 transition-colors"
                              >
                                Mark Resolved
                              </button>
                            ) : (
                              <span className="text-slate-400 font-semibold text-[10px]">{c.status === "Pending Callback" ? "Pending" : "Resolved"}</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}


      {/* TAB 5: APPOINTMENT SCHEDULING */}
      {activeTab === "appointments" && (
        <div className="space-y-4 animate-fadeIn font-sans">
          {!canEditAppointments && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-emerald-900 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-100 rounded-lg text-emerald-800 font-bold">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold block text-emerald-950">Appointment Scheduling — Read-Only Mode</span>
                  <span className="text-[11px] text-emerald-800/90 font-medium">
                    Active role (&ldquo;{role}&rdquo;) can view scheduled staff meetings and visitor calendars. Booking or canceling appointments requires Front Office or Executive authorization.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-emerald-200/80 text-emerald-900 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
                Read Only
              </span>
            </div>
          )}
          
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" />
                Host Appointment Scheduling Panel
              </h3>
              <p className="text-slate-400 text-[11px] font-medium">Book, organize, and monitor official appointments with school personnel, department heads, and teachers.</p>
            </div>
            
            {canEditAppointments && (
              <button
                type="button"
                id="btn-add-appointment"
                onClick={() => setShowAddAppointment(!showAddAppointment)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors text-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Schedule New Appointment</span>
              </button>
            )}
          </div>

          {/* Full Screen Modal for Host Appointment Scheduling */}
          {showAddAppointment && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
              <form 
                onSubmit={handleRegisterAppointment} 
                className="bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 w-full max-w-4xl relative animate-in fade-in zoom-in-95 my-auto"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
                      <Calendar className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-base sm:text-lg uppercase tracking-wide">
                        Host Appointment Scheduling
                      </h4>
                      <p className="text-slate-500 text-xs font-medium mt-0.5">
                        Book & Schedule Official Appointments with School Personnel & Department Heads
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddAppointment(false)}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Select from Checked-In Gate Visitors (Optional) */}
                  <div className="md:col-span-3 bg-emerald-50/80 border border-emerald-200/80 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                      <div>
                        <span className="text-xs font-bold text-emerald-950 block">Quick Autofill from Security Gate Book</span>
                        <span className="text-[11px] text-emerald-800 font-medium">Select a visitor already checked in at the gate to schedule their meeting</span>
                      </div>
                    </div>
                    <select
                      onChange={(e) => {
                        const selId = e.target.value;
                        if (selId) {
                          const vis = visitors.find((v) => v.id === selId);
                          if (vis) {
                            setNewAptVisitorName(vis.fullName || (vis as any).name || "");
                            setNewAptPhone(vis.phone || "");
                            setNewAptPurpose(vis.purpose || "General Inquiry");
                            if (vis.visitedStaffId) {
                              setNewAptStaffId(vis.visitedStaffId);
                            }
                            setNewAptNotes(`Gate Pass #${vis.id}${vis.idNo ? ` (ID: ${vis.idNo})` : ''} - Purpose: ${vis.purpose || 'General Visit'}`);
                          }
                        }
                      }}
                      defaultValue=""
                      className="bg-white border border-emerald-300 text-slate-800 text-xs font-semibold rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden w-full sm:w-auto cursor-pointer"
                    >
                      <option value="">-- Choose Logged Visitor at Gate --</option>
                      {visitors.filter((v) => v.status === "In School").map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.fullName} ({v.phone}) — Pass #{v.id}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label id="apt-visitor-name-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs">
                      Visitor Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      aria-labelledby="apt-visitor-name-lbl"
                      type="text"
                      required
                      placeholder="e.g. Phyllis Kerubo"
                      value={newAptVisitorName}
                      onChange={(e) => setNewAptVisitorName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-medium text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition-all"
                    />
                  </div>

                  <div>
                    <label id="apt-phone-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs">
                      Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      aria-labelledby="apt-phone-lbl"
                      type="text"
                      required
                      placeholder="e.g. +254 712 345 678"
                      value={newAptPhone}
                      onChange={(e) => setNewAptPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-mono font-medium text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition-all"
                    />
                  </div>

                  <div>
                    <label id="apt-email-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs">
                      Email Address (Optional)
                    </label>
                    <input
                      aria-labelledby="apt-email-lbl"
                      type="email"
                      placeholder="e.g. parent@gmail.com"
                      value={newAptEmail}
                      onChange={(e) => setNewAptEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-medium text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition-all"
                    />
                  </div>

                  <div>
                    <label id="apt-datetime-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs">
                      Date & Time <span className="text-rose-500">*</span>
                    </label>
                    <input
                      aria-labelledby="apt-datetime-lbl"
                      type="datetime-local"
                      required
                      value={newAptDateTime}
                      onChange={(e) => setNewAptDateTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-medium text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition-all"
                    />
                  </div>

                  <div>
                    <label id="apt-staff-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs">
                      Host Staff Member <span className="text-rose-500">*</span>
                    </label>
                    <SearchableStaffSelect
                      staffList={staff}
                      selectedStaffId={newAptStaffId}
                      onSelectStaff={(id) => setNewAptStaffId(id)}
                      required
                      accentColor="emerald"
                      placeholder="Search host staff member..."
                    />
                  </div>

                  <div>
                    <label id="apt-purpose-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs">
                      Appointment Purpose <span className="text-rose-500">*</span>
                    </label>
                    <select
                      aria-labelledby="apt-purpose-lbl"
                      required
                      value={newAptPurpose}
                      onChange={(e) => setNewAptPurpose(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-semibold text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition-all"
                    >
                      <option value="Fee Payment">Fee Payment</option>
                      <option value="Fee Structure Review">Fee Structure Review</option>
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Admission Consultation">Admission Consultation</option>
                      <option value="Supplier Discussion">Supplier Discussion</option>
                      <option value="Discipline Committee Meeting">Discipline Committee Meeting</option>
                      <option value="General Administration Meet">General Administration Meet</option>
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <label id="apt-notes-lbl" className="block text-slate-700 font-bold mb-1.5 text-xs">
                      Pre-visit Agenda / Discussion Notes
                    </label>
                    <textarea
                      aria-labelledby="apt-notes-lbl"
                      rows={3}
                      placeholder="Describe specific questions, syllabus requests, documents to bring, or meeting agendas..."
                      value={newAptNotes}
                      onChange={(e) => setNewAptNotes(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-medium text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition-all"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddAppointment(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center gap-2"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Schedule Appointment</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Search bar & Actions Dropdown */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="bg-white border border-slate-200 rounded-lg px-3 h-9 flex items-center gap-2 shadow-2xs flex-1 w-full">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Search appointments by visitor name, contact details, or host staff member..."
                value={appointmentSearch}
                onChange={(e) => setAppointmentSearch(e.target.value)}
                className="bg-transparent border-none w-full focus:outline-hidden font-medium text-slate-800 text-xs h-full"
              />
            </div>

            {/* INTEGRATED RECEPTION DESK ACTIONS BUTTON */}
            <div className="relative shrink-0 w-full sm:w-auto">
              <button
                type="button"
                id="btn-reception-unified-actions-icon"
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                title="Click to select a Reception Action"
                className="w-full sm:w-auto bg-teal-600 hover:bg-teal-700 text-white font-bold px-3.5 h-9 rounded-lg text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <span className="font-bold tracking-wide">Actions</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showActionsMenu ? "rotate-180" : ""}`} />
              </button>

              {showActionsMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowActionsMenu(false)} 
                  />
                  
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 p-2 font-sans animate-fadeIn">
                    <div className="px-3.5 py-2.5 border-b border-slate-100 bg-gradient-to-r from-teal-50 to-slate-50 rounded-t-xl mb-1 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-black uppercase text-teal-800 tracking-wider block">Front Office Console</span>
                        <span className="text-xs font-bold text-slate-800">Select Reception Action</span>
                      </div>
                      <span className="px-2 py-0.5 bg-teal-100 text-teal-800 rounded-full text-[9px] font-mono font-bold">3 Desk Actions</span>
                    </div>

                    <div className="space-y-1">
                      <button
                        type="button"
                        id="action-select-crm"
                        onClick={() => {
                          setActiveTab("crm");
                          setShowAddInquiry(true);
                          setShowActionsMenu(false);
                        }}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-purple-50/80 text-slate-800 flex items-center gap-3 transition-colors group cursor-pointer"
                      >
                        <div className="p-2 bg-purple-100 text-purple-700 rounded-lg group-hover:bg-purple-600 group-hover:text-white transition-colors">
                          <ClipboardList className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="block font-bold text-xs text-slate-900 group-hover:text-purple-950">1. New Admission Inquiry</span>
                          <span className="text-[10px] text-slate-500 font-medium block">Register student walk-in/phone lead</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        id="action-select-call"
                        onClick={() => {
                          setActiveTab("calls");
                          setShowAddCall(true);
                          setShowActionsMenu(false);
                        }}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-blue-50/80 text-slate-800 flex items-center gap-3 transition-colors group cursor-pointer"
                      >
                        <div className="p-2 bg-blue-100 text-blue-700 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          <PhoneCall className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="block font-bold text-xs text-slate-900 group-hover:text-blue-950">2. Log Telephone Call</span>
                          <span className="text-[10px] text-slate-500 font-medium block">Record incoming parent phone inquiry</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        id="action-select-courier"
                        onClick={() => {
                          setActiveTab("tasks");
                          setShowAddDelivery(true);
                          setShowActionsMenu(false);
                        }}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-amber-50/80 text-slate-800 flex items-center gap-3 transition-colors group cursor-pointer"
                      >
                        <div className="p-2 bg-amber-100 text-amber-700 rounded-lg group-hover:bg-amber-600 group-hover:text-white transition-colors">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="block font-bold text-xs text-slate-900 group-hover:text-amber-950">3. Log Courier Parcel / Mail</span>
                          <span className="text-[10px] text-slate-500 font-medium block">Log incoming delivery package</span>
                        </div>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* List / Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 px-3 text-left w-44 min-w-[140px]">Visitor Info</th>
                    <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Meeting Schedule</th>
                    <th className="py-2.5 px-3 text-left w-44 min-w-[140px]">Host Staff</th>
                    <th className="py-2.5 px-3 text-left min-w-[160px]">Purpose &amp; Details</th>
                    <th className="py-2.5 px-3 text-center w-28 min-w-[95px]">Status</th>
                    <th className="py-2.5 px-3 text-center w-36 min-w-[120px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans font-medium text-slate-800">
                  {appointments
                    .filter(a => 
                      a.visitorName.toLowerCase().includes(appointmentSearch.toLowerCase()) ||
                      (a.email && a.email.toLowerCase().includes(appointmentSearch.toLowerCase())) ||
                      a.phone.includes(appointmentSearch) ||
                      a.hostStaffName.toLowerCase().includes(appointmentSearch.toLowerCase())
                    )
                    .map(a => (
                      <tr key={a.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-950 block">{a.visitorName}</span>
                          <span className="text-[10px] text-slate-500 font-mono block">{a.phone}</span>
                          {a.email && <span className="text-[10px] text-slate-400 block">{a.email}</span>}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-teal-700 block">{formatDate(a.dateTime)}</span>
                          <span className="text-[10px] text-slate-400 block">Created: {formatDate(a.dateCreated)}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <strong className="text-slate-800 font-semibold block">{a.hostStaffName}</strong>
                          <span className="text-[10px] text-slate-400 font-mono block">ID: {a.hostStaffId}</span>
                        </td>
                        <td className="py-2.5 px-3 max-w-sm">
                          <span className="bg-slate-100 text-slate-700 font-bold px-1.5 py-0.5 rounded text-[10px] inline-block mb-1">
                            {a.purpose}
                          </span>
                          {a.notes && <p className="text-slate-500 leading-tight text-[11px] font-medium">{a.notes}</p>}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            a.status === "Scheduled" ? "bg-blue-50 text-blue-600 border border-blue-100" :
                            a.status === "In Progress" ? "bg-amber-50 text-amber-600 border border-amber-100 animate-pulse" :
                            a.status === "Completed" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
                            "bg-rose-50 text-rose-600 border border-rose-100"
                          }`}>
                            {a.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex flex-wrap gap-1 justify-center">
                            {a.status === "Scheduled" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateAppointmentStatus(a.id, "In Progress")}
                                  className="bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold px-2 py-1 rounded text-[10px] border border-amber-200 transition-colors"
                                >
                                  In Progress
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateAppointmentStatus(a.id, "Cancelled")}
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-2 py-1 rounded text-[10px] border border-rose-200 transition-colors"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {a.status === "In Progress" && (
                              <button
                                type="button"
                                onClick={() => handleUpdateAppointmentStatus(a.id, "Completed")}
                                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2 py-1 rounded text-[10px] border border-emerald-200 transition-colors"
                              >
                                Mark Completed
                              </button>
                            )}
                            {a.status === "Completed" && (
                              <span className="text-emerald-600 font-bold text-[10px]">Completed</span>
                            )}
                            {a.status === "Cancelled" && (
                              <span className="text-rose-500 font-bold text-[10px]">Cancelled</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  {appointments.filter(a => 
                    a.visitorName.toLowerCase().includes(appointmentSearch.toLowerCase()) ||
                    (a.email && a.email.toLowerCase().includes(appointmentSearch.toLowerCase())) ||
                    a.phone.includes(appointmentSearch) ||
                    a.hostStaffName.toLowerCase().includes(appointmentSearch.toLowerCase())
                  ).length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center p-8 text-slate-400 font-medium">
                        No appointments found matching your search term.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* TAB 4: OFFICE TASKS & COURIER REGISTER */}
      {activeTab === "tasks" && (
        <div className="space-y-6 animate-fadeIn font-sans">
          {!canEditTasks && (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-orange-900 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-orange-100 rounded-lg text-orange-800 font-bold">
                  <ListTodo className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold block text-orange-950">Reception Tasks & Deliveries — Read-Only Mode</span>
                  <span className="text-[11px] text-orange-800/90 font-medium">
                    Active role (&ldquo;{role}&rdquo;) can track courier parcel arrivals and daily front desk duties. Updating task statuses or registering incoming deliveries is restricted to Reception & Store Officers.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-orange-200/80 text-orange-900 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
                Read Only
              </span>
            </div>
          )}
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* FRONT OFFICE OPERATIONS CHECKLIST */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                  <ListTodo className="w-4 h-4 text-orange-500" />
                  Reception Daily Operations Checklist
                </h3>
                <span className="bg-slate-100 text-slate-600 font-bold px-2.5 py-0.5 rounded-full text-[10px]">
                  {tasks.filter(t => t.completed).length} / {tasks.length} Done
                </span>
              </div>

              <div className="space-y-2.5">
                {tasks.map(t => (
                  <div key={t.id} className="flex items-start gap-3 p-2.5 border border-slate-100 rounded-lg hover:bg-slate-50/50 transition-colors">
                    <input
                      type="checkbox"
                      id={`task-check-${t.id}`}
                      checked={t.completed}
                      disabled={!canEditTasks}
                      onChange={() => handleToggleTask(t.id)}
                      className="mt-1 h-3.5 w-3.5 text-teal-600 border-slate-300 rounded-sm focus:ring-teal-500 disabled:opacity-50"
                    />
                    <div className="flex-1">
                      <label htmlFor={`task-check-${t.id}`} className={`font-bold block ${t.completed ? "line-through text-slate-400 font-medium" : "text-slate-800"}`}>
                        {t.task}
                      </label>
                      <div className="flex gap-3 text-[10px] text-slate-400 font-semibold mt-1">
                        <span>Due: {t.dueTime}</span>
                        <span>•</span>
                        <span>Role: {t.assignedTo}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* COURIER & MAIL LOGS */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                  <Mail className="w-4 h-4 text-teal-600" />
                  Courier Mail & Deliveries Log
                </h3>
                {canEditTasks && (
                  <button
                    type="button"
                    onClick={() => setShowAddDelivery(!showAddDelivery)}
                    className="text-teal-600 hover:text-teal-700 font-bold flex items-center gap-0.5 text-[10px]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Log Delivery
                  </button>
                )}
              </div>

              {showAddDelivery && (
                <form onSubmit={handleRegisterDelivery} className="bg-slate-50 border border-slate-200 p-4 rounded-lg space-y-3">
                  <h4 className="font-bold text-slate-700 text-[10px] uppercase">Incoming Parcel Form</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label id="del-courier-lbl" className="block text-slate-500 font-semibold mb-0.5 text-[9px]">Courier Courier Name *</label>
                      <input
                        aria-labelledby="del-courier-lbl"
                        type="text"
                        required
                        placeholder="e.g. John Wells"
                        value={newDelCourier}
                        onChange={(e) => setNewDelCourier(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-1.5 font-medium"
                      />
                    </div>
                    <div>
                      <label id="del-company-lbl" className="block text-slate-500 font-semibold mb-0.5 text-[9px]">Company *</label>
                      <input
                        aria-labelledby="del-company-lbl"
                        type="text"
                        required
                        placeholder="e.g. G4S Courier"
                        value={newDelCompany}
                        onChange={(e) => setNewDelCompany(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-1.5 font-medium"
                      />
                    </div>
                    <div>
                      <label id="del-recipient-lbl" className="block text-slate-500 font-semibold mb-0.5 text-[9px]">Recipient Staff Name *</label>
                      <input
                        aria-labelledby="del-recipient-lbl"
                        type="text"
                        required
                        placeholder="e.g. Principal's Office"
                        value={newDelRecipient}
                        onChange={(e) => setNewDelRecipient(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-1.5 font-medium"
                      />
                    </div>
                    <div>
                      <label id="del-desc-lbl" className="block text-slate-500 font-semibold mb-0.5 text-[9px]">Item Description *</label>
                      <input
                        aria-labelledby="del-desc-lbl"
                        type="text"
                        required
                        placeholder="e.g. Exam envelopes box"
                        value={newDelDesc}
                        onChange={(e) => setNewDelDesc(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-1.5 font-medium"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddDelivery(false)}
                      className="bg-slate-200 text-slate-700 font-bold px-3 py-1 rounded text-[10px]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-teal-600 text-white font-bold px-4 py-1 rounded text-[10px]"
                    >
                      Log Receipt
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {deliveries.map(d => (
                  <div key={d.id} className="flex justify-between items-center p-3 border border-slate-100 rounded-lg bg-slate-50/50">
                    <div>
                      <strong className="text-slate-850 block font-bold">{d.itemDescription}</strong>
                      <span className="block text-[10px] text-slate-400 mt-0.5 font-semibold">
                        By: {d.courierName} ({d.company}) • For: {d.recipientName}
                      </span>
                      <span className="text-[9px] text-slate-300 block font-mono">ID: {d.id} • {formatDate(d.dateReceived)}</span>
                    </div>

                    <div>
                      {canEditTasks && d.status === "At Desk" ? (
                        <button
                          type="button"
                          onClick={() => handleDispatchDelivery(d.id)}
                          className="bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold px-2.5 py-1 rounded text-[9px] border border-teal-200 transition-colors"
                        >
                          Handover
                        </button>
                      ) : (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold px-2 py-0.5 rounded text-[9px] inline-block">
                          {d.status === "At Desk" ? "At Desk" : "Delivered"}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
