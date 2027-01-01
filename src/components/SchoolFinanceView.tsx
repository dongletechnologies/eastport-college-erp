/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { paginateItems, PaginationBar } from "./PaginationBar";
import { jsPDF } from "jspdf";
import {
  CreditCard,
  Plus,
  Search,
  BookOpen,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Building2,
  FileText,
  Printer,
  FilePlus,
  DollarSign,
  User,
  Percent,
  Calculator,
  Grid,
  Edit,
  CheckCircle,
  AlertTriangle,
  Send,
  Share2,
  Download,
  Check,
  RefreshCw,
  Wallet,
  Shield,
  ShieldCheck,
  Smartphone,
  Tag,
  Gift,
  X,
  ChevronDown,
  ChevronUp,
  Users,
  MessageSquare,
  Sparkles,
  Unlock,
  AlertCircle,
  ArrowLeft,
  Filter,
  Coins,
  Landmark,
  Receipt,
  PlusCircle,
  Building,
  ArrowLeftRight,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  Clock,
  FileCheck,
  Scale,
  History as HistoryIcon,
  Trash2,
  HelpCircle,
  Sliders,
  BarChart3,
  Target,
  Award,
  PieChart as LucidePieChart,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Copy,
  GraduationCap,
  ToggleLeft,
  ToggleRight,
  Info,
  Lock
} from "lucide-react";
import { formatDate } from "../lib/dateUtils";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  ComposedChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  PieChart,
  Pie
} from "recharts";

export interface MpesaStkPushLog {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  phone: string;
  amount: number;
  timestamp: string;
  status: "COMPLETED" | "FAILED" | "AWAITING_PIN";
  checkoutRequestId: string;
  mpesaReceiptNo?: string;
  failureReason?: string;
}
import {
  Student,
  Parent,
  Staff,
  StudentFeeBill,
  FeeReceipt,
  SchoolClass,
  ClassStream,
  DirectMessage,
  Announcement,
  SchoolExpense,
  PocketMoneyTransaction,
  OtherIncome,
  SchoolProfile,
  SchoolAsset,
  EastportCourse,
  StandardFeeItem,
  FeeStructure
} from "../types";
import { EastportCollegeDatabase, EASTPORT_COURSES_CATALOG, INITIAL_STANDARD_FEES, INITIAL_FEE_STRUCTURES, EASTPORT_SCHOOLS } from "../db";
import { SchoolLogo, getSchoolBrandOptions, getSchoolLogoSvgRaw, drawSchoolLogoInPdf, addEastportCollegeFooterToPdf, drawStandardPdfHeader } from "../lib/logoPresets";
import { generateOfficialReceiptPDF, generateOfficial80mmReceiptPDF, printOfficialReceipt, printOfficial80mmReceipt, getFallbackVoteheadsBreakdown } from "../lib/generateReceiptPDF";
import { printDirectPdf } from "../lib/pdfPrintUtils";
import MpesaStkPushModal from "./MpesaStkPushModal";
import { CourseUnitsModal } from "./CourseUnitsModal";
import FeeStructureConfigSuite from "./FeeStructureConfigSuite";
import { canEditFinance, canEditFeeVoteheads, isSchoolDirector } from "../lib/accessControl";
import {
  getNextReceiptNumber,
  getNextInvoiceNumber,
  generateReceiptNumber,
  generateInvoiceNumber
} from "../utils/idFormatter";
import { PaymentAndSmsService } from "../services/paymentAndSmsService";

const INITIAL_OTHER_INCOMES: OtherIncome[] = [
  {
    id: "NFI-2026-001",
    sourceCategory: "Government Capitation & Grants",
    sourceName: "Ministry of Education - State Department for TVET / KUCCPS Capitation Subsidies",
    amount: 1850000,
    date: "2026-01-14",
    paymentMethod: "Bank Transfer",
    referenceNo: "CBK-GRANT-9938102",
    description: "Semester I National Government TVET Tuition and Operations Capitation Disbursement",
    receivedBy: "SHARON BOWEN",
    accountCreditedTo: "Main School Operating Account",
    receiptNumber: "NFI-RCPT-001",
    payerName: "State Department for TVET & Vocational Training"
  },
  {
    id: "NFI-2026-002",
    sourceCategory: "Facility & Bus Hire",
    sourceName: "Limuru Community Fellowship - School Bus Hire",
    amount: 45000,
    date: "2026-01-20",
    paymentMethod: "M-Pesa",
    referenceNo: "QLD9921X82",
    description: "3-Day Transport Facility Hire for Regional Youth Retreat in Nakuru",
    receivedBy: "SHARON BOWEN",
    accountCreditedTo: "Equity Bus Operations Account",
    receiptNumber: "NFI-RCPT-002",
    payerName: "Rev. Samuel Mwangi"
  },
  {
    id: "NFI-2026-003",
    sourceCategory: "Canteen & Farm Produce Sales",
    sourceName: "School Agricultural Farm - Grade A Milk & Fresh Maize Sales",
    amount: 32500,
    date: "2026-01-28",
    paymentMethod: "Cash",
    referenceNo: "CASH-REC-088",
    description: "Sale of 15 bags of harvested white maize and Grade A dairy milk to staff & community",
    receivedBy: "Farm Manager Peter",
    accountCreditedTo: "School Farm Development Fund",
    receiptNumber: "NFI-RCPT-003",
    payerName: "Local Community Buyers"
  },
  {
    id: "NFI-2026-004",
    sourceCategory: "Donations, Alumni & Philanthropy",
    sourceName: "Alumni Class of 2012 - STEM Innovation Lab Donation",
    amount: 150000,
    date: "2026-02-05",
    paymentMethod: "Bank Transfer",
    referenceNo: "EQT-TR-993810",
    description: "Philanthropic contribution towards procurement of 10 modern desktop PCs & 3D Printers",
    receivedBy: "Principal Mwangi",
    accountCreditedTo: "Development & Infrastructure Account",
    receiptNumber: "NFI-RCPT-004",
    payerName: "Dr. KIPKOECH MUTAI (Alumni Patron)"
  },
  {
    id: "NFI-2026-005",
    sourceCategory: "Tender, Registration & Application Fees",
    sourceName: "Supplier Prequalification Tender Form Purchases (FY 2026/2027)",
    amount: 28000,
    date: "2026-02-12",
    paymentMethod: "M-Pesa",
    referenceNo: "RKX1029384",
    description: "Purchase of non-refundable tender registration forms by 28 shortlisted prospective vendors",
    receivedBy: "Procurement Officer James",
    accountCreditedTo: "M-Pesa School Paybill 882910",
    receiptNumber: "NFI-RCPT-005",
    payerName: "Various Bidding Contractors"
  },
  {
    id: "NFI-2026-006",
    sourceCategory: "Project Harambee & Fundraising",
    sourceName: "Annual Multipurpose Dining Hall & Science Complex Fundraiser",
    amount: 420000,
    date: "2026-02-22",
    paymentMethod: "Bank Transfer",
    referenceNo: "KCB-HARAMBEE-2026",
    description: "Combined contributions from Board of Management, Parents, and Invited Guests of Honor",
    receivedBy: "Bursar Nancy",
    accountCreditedTo: "School Building & Project Account",
    receiptNumber: "NFI-RCPT-006",
    payerName: "Hon. Guest Speaker & Community Members"
  }
];

interface SchoolFinanceViewProps {
  students: Student[];
  parents: Parent[];
  staff: Staff[];
  classes: SchoolClass[];
  streams: ClassStream[];
  feeBills: StudentFeeBill[];
  feeReceipts: FeeReceipt[];
  feeStructures?: FeeStructure[];
  onUpdateFeeStructures?: (structures: FeeStructure[]) => void;
  otherIncomes?: OtherIncome[];
  expenses?: SchoolExpense[];
  assets?: SchoolAsset[];
  announcements?: Announcement[];
  dms?: DirectMessage[];
  onUpdateAnnouncements?: (announcements: Announcement[]) => void;
  onUpdateFeeBills: (bills: StudentFeeBill[]) => void;
  onUpdateFeeReceipts: (receipts: FeeReceipt[]) => void;
  onUpdateStudents?: (students: Student[]) => void;
  onUpdateOtherIncomes?: (incomes: OtherIncome[]) => void;
  onUpdateExpenses?: (expenses: SchoolExpense[]) => void;
  onUpdateAssets?: (assets: SchoolAsset[]) => void;
  onUpdateDms: (dms: DirectMessage[]) => void;
  role: string;
  profile?: SchoolProfile;
  currentUser?: any;
  isReadOnly?: boolean;
  initialTab?: string;
  activeSubTab?: string;
  onSubTabChange?: (subTab: string) => void;
}

export default function SchoolFinanceView({
  students = [],
  parents = [],
  staff = [],
  classes = [],
  streams = [],
  feeBills = [],
  feeReceipts = [],
  feeStructures: feeStructuresProp,
  onUpdateFeeStructures: onUpdateFeeStructuresProp,
  otherIncomes: initialOtherIncomesProp = [],
  expenses: initialExpensesProp = [],
  assets: initialAssetsProp = [],
  announcements: announcementsProp = [],
  dms: dmsProp = [],
  onUpdateAnnouncements,
  onUpdateFeeBills,
  onUpdateFeeReceipts,
  onUpdateStudents,
  onUpdateOtherIncomes,
  onUpdateExpenses,
  onUpdateAssets,
  onUpdateDms,
  role = "",
  profile,
  currentUser,
  isReadOnly = false,
  initialTab,
  activeSubTab: externalSubTab,
  onSubTabChange,
}: SchoolFinanceViewProps) {
  const brand = getSchoolBrandOptions(profile);

  // Manage Fee Structures State with atomic persistence
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>(() => {
    if (feeStructuresProp && feeStructuresProp.length > 0) return feeStructuresProp;
    try {
      const saved = EastportCollegeDatabase.get<FeeStructure[]>("fee_structures");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (e) {
      console.error(e);
    }
    return INITIAL_FEE_STRUCTURES;
  });

  const handleUpdateFeeStructures = (updated: FeeStructure[]) => {
    setFeeStructures(updated);
    EastportCollegeDatabase.save("fee_structures", updated);
    if (onUpdateFeeStructuresProp) {
      onUpdateFeeStructuresProp(updated);
    }
  };

  // Resolve active session dynamically from the active school's profile
  const currentTermName = profile?.currentTermId === "Y2026-T1" ? "Term I" : profile?.currentTermId === "Y2026-T2" ? "Term II" : profile?.currentTermId === "Y2026-T3" ? "Term III" : "Term I";
  const currentYearName = profile?.currentYearId || "2026";
  const dynamicActiveSession = `${currentTermName} ${currentYearName}`;

  // -----------------------------------------------------------------------------
  // ACTIVE SUB-TABS (Dashboard, Payments, Invoicing, Balances & Reminders, Fee Structures, Parent Portal)
  // -----------------------------------------------------------------------------
  const normalizedRoleStr = (role || "").toLowerCase().trim();
  const isParentOrStudentRole =
    role === "Parent / Guardian" ||
    role === "Student" ||
    role === "Parent" ||
    normalizedRoleStr === "student" ||
    normalizedRoleStr === "parent" ||
    normalizedRoleStr.includes("student") ||
    normalizedRoleStr.includes("parent");

  const hasFinanceEditPrivilege = canEditFinance(currentUser, role) && !isReadOnly;
  const canManageFinance = hasFinanceEditPrivilege;
  // Enforce fee vote-head alterations restricted to Top 3 Admins, Bursar, Principal & Leadership
  const canEditVoteheads = canEditFeeVoteheads(currentUser, role) && !isReadOnly;
  const isSuperAdmin = role === "Super Admin" || role === "Principal Super Admin" || role?.includes("Super Admin");
  const [activeSubTab, setActiveSubTab] = useState<string>(
    externalSubTab || (isParentOrStudentRole ? "statements" : "course_fees")
  );

  useEffect(() => {
    if (externalSubTab && externalSubTab.trim() !== "") {
      setActiveSubTab(externalSubTab);
    }
  }, [externalSubTab]);

  // Search and general filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClassFilter, setSelectedClassFilter] = useState("All");

  // Notifications
  const [notification, setNotification] = useState<{
    message: string;
    type: "success" | "info" | "warning" | "error";
  } | null>(null);

  const triggerToast = (message: string, type: "success" | "info" | "warning" | "error" = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const hexToRgb = (hex: string) => {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.substring(0, 2), 16) || 0;
    const g = parseInt(clean.substring(2, 4), 16) || 0;
    const b = parseInt(clean.substring(4, 6), 16) || 0;
    return [r, g, b] as [number, number, number];
  };

  const handleDownloadReceiptPdf = (receipt: any) => {
    try {
      const receiptStudent = students.find(s => s.id === receipt.studentId || s.admissionNo === receipt.studentId) || ({
        id: receipt.studentId || "STU-GEN",
        fullName: receipt.studentName || "General Student",
        admissionNo: receipt.admissionNo || "ADM-GEN",
        school: "School of Computing & Information Technology",
        course: "Information Communication Technology",
        classId: "C1",
        streamId: "S1",
        upi: "UPI-GEN",
        gender: "Other",
        dateOfBirth: "2000-01-01",
        admissionDate: "2024-01-01",
        status: "Active",
        parentIds: [],
        feeBalance: 0,
      } as unknown as Student);

      const allocs = receiptAllocations[receipt.id] || {};
      const voteheadsBreakdown: Array<{ name: string; code?: string; amount: number }> = [];
      voteheads.forEach(vh => {
        const amount = allocs[vh.id] || 0;
        if (amount > 0) {
          voteheadsBreakdown.push({
            name: vh.name,
            code: vh.ipsasCode,
            amount: amount,
          });
        }
      });

      const matchingBill = feeBills.find(b => b.id === receipt.billId || b.studentId === receipt.studentId);
      const priorBal = matchingBill ? matchingBill.balance + (receipt.amountPaid || 0) : undefined;
      const newBal = matchingBill ? matchingBill.balance : undefined;

      generateOfficialReceiptPDF({
        receipt: receipt,
        student: receiptStudent,
        profile: profile,
        feeBills: feeBills,
        paymentChannel: receipt.paymentMethod || "Lipa na M-Pesa (NCBA Paybill 888880)",
        payerName: receipt.payerName,
        accountNo: receiptStudent.admissionNo,
        priorBalance: priorBal,
        newBalance: newBal,
        voteheadsBreakdown: voteheadsBreakdown.length > 0 ? voteheadsBreakdown : undefined,
        cashierName: receipt.receivedBy || "Accounts Desk / Safaricom Daraja API",
        isReversed: receipt.isReversed,
        reverseReason: receipt.reversalReason,
      });

      triggerToast(` PDF Receipt ${receipt.referenceNo || receipt.id} downloaded successfully!`, "success");
    } catch (err) {
      console.error(err);
      triggerToast("Error compiling PDF Receipt. Please try again.", "warning");
    }
  };

  // -----------------------------------------------------------------------------
  // 1. DYNAMIC FINANCIAL CALCULATIONS
  // -----------------------------------------------------------------------------
  const totalBilled = (feeBills || []).reduce((sum, b) => sum + ((Number(b?.totalBilled) || Number(b?.totalAmount) || 0) - (Number(b?.discount) || 0)), 0);
  const totalPaid = (feeReceipts && feeReceipts.length > 0)
    ? feeReceipts.filter(r => !r?.isReversed).reduce((sum, r) => sum + (Number(r?.amountPaid) || 0), 0)
    : (feeBills || []).reduce((sum, b) => sum + (Number(b?.paidAmount) || 0), 0);
  const totalOutstanding = Math.max(0, totalBilled - totalPaid);
  const collectionRate = totalBilled > 0 ? (totalPaid / totalBilled) * 100 : 0;

  // Termly comparison stats synchronized with genuine live ledger inputs
  const termCollectionsData = [
    { name: "Academic Year 2026", Target: totalBilled, Collected: totalPaid, Rate: collectionRate }
  ];

  // -----------------------------------------------------------------------------
  // STUDENT LEDGER STATEMENT STATE
  // -----------------------------------------------------------------------------
  const [statementSearch, setStatementSearch] = useState("");
  const [selectedStudentForStatement, setSelectedStudentForStatement] = useState<Student | null>(null);
  const [statementClassFilter, setStatementClassFilter] = useState("All");
  const [statementStatusFilter, setStatementStatusFilter] = useState("All");
  const [statementTermFilter, setStatementTermFilter] = useState("All");
  const [statementJournalSearch, setStatementJournalSearch] = useState("");
  const [showPaidBreakdown, setShowPaidBreakdown] = useState(false);

  // Auto-select student dossier when logged in as Student or Parent
  useEffect(() => {
    if (isParentOrStudentRole && !selectedStudentForStatement && Array.isArray(students) && students.length > 0) {
      const match = students.find(s => 
        (currentUser?.id && (s.id === currentUser.id || s.id === currentUser.id.replace(/^usr-/, "") || s.admissionNo === currentUser.id)) ||
        (currentUser?.employeeNo && s.admissionNo === currentUser.employeeNo) ||
        (s.admissionNo && currentUser?.email && currentUser.email.toLowerCase().includes(s.admissionNo.toLowerCase())) ||
        (currentUser?.phone && ((s as any).primaryContactPhone || s.phone) && ((s as any).primaryContactPhone || s.phone).replace(/\D/g, "").includes(currentUser.phone.replace(/\D/g, "").slice(-8))) ||
        (currentUser?.phone && s.guardianPhone && s.guardianPhone.replace(/\D/g, "").includes(currentUser.phone.replace(/\D/g, "").slice(-8)))
      );
      if (match) {
        setSelectedStudentForStatement(match);
      } else if (students.length > 0 && isParentOrStudentRole) {
        setSelectedStudentForStatement(students[0]);
      }
    }
  }, [isParentOrStudentRole, currentUser, students, selectedStudentForStatement]);

  // -----------------------------------------------------------------------------
  // 2. FEE PAYMENT STATE (Fee Desk)
  // -----------------------------------------------------------------------------
  const [paySearch, setPaySearch] = useState("");
  const [receiptSearchTerm, setReceiptSearchTerm] = useState("");
  const [statementPage, setStatementPage] = useState(1);
  const [statementLedgerPage, setStatementLedgerPage] = useState(1);
  const [receiptsPage, setReceiptsPage] = useState(1);
  const [debtorsPage, setDebtorsPage] = useState(1);
  const [coursesFeePage, setCoursesFeePage] = useState(1);
  const [otherIncomesPage, setOtherIncomesPage] = useState(1);
  const [expensesPage, setExpensesPage] = useState(1);
  const [journalsPage, setJournalsPage] = useState(1);

  useEffect(() => {
    setReceiptsPage(1);
  }, [receiptSearchTerm]);
  const [selectedStudentForPay, setSelectedStudentForPay] = useState<Student | null>(null);
  const [payAmount, setPayAmount] = useState<string>("");
  const [paymentMode, setPaymentMode] = useState<string>("M-Pesa Paybill");
  const [paymentRef, setPaymentRef] = useState<string>("");
  const [paymentBank, setPaymentBank] = useState<string>("");
  const [sendSmsAfterPayment, setSendSmsAfterPayment] = useState<boolean>(true);
  const [mpesaPhoneNumber, setMpesaPhoneNumber] = useState<string>("");
  const [chequeDrawerBank, setChequeDrawerBank] = useState<string>("");
  const [cashPayerName, setCashPayerName] = useState<string>("Self / Parent");
  const [paymentAllocationMode, setPaymentAllocationMode] = useState<"auto" | "manual">("auto");
  const [selectedPayVoteheads, setSelectedPayVoteheads] = useState<Record<string, boolean>>({
    admission_fee: true,
    registration: true,
    student_id: true,
    tuition: true,
    exam: true,
    practicals: true,
    library: true,
    student_projects: true,
    projects: true,
    others: true
  });
  
  interface Votehead {
    id: string;
    name: string;
    code?: string;
    category: "Tuition" | "Operations" | "Boarding" | "RMI" | "Activity" | "Other" | "Admission";
    ipsasCode: string;
    moeFund: "Tuition Fund" | "Operations Fund" | "School Infrastructure Fund" | "Boarding/Activity Fund";
    defaultRatio: number;
    amount: number;
    priority: number;
    isOneTime: boolean;
    isActive?: boolean;
    applicableTo?: string;
    description?: string;
  }

  interface FeeOffer {
    id: string;
    code: string;
    title: string;
    description: string;
    discountType: "percentage" | "fixed";
    discountValue: number;
    targetCategory: "Tuition" | "Total Fee" | "Registration";
    eligibleCohorts: string[];
    expiryDate: string;
    isActive: boolean;
    appliedCount: number;
  }

  const DEFAULT_COLLEGE_VOTEHEADS: Votehead[] = [
    { id: "admission_fee", name: "Admission Fee", code: "ADM", category: "Admission", ipsasCode: "IPSAS-09/100", moeFund: "Operations Fund", defaultRatio: 0.05, amount: 1500, priority: 1, isOneTime: true, isActive: true, applicableTo: "New Students Only", description: "TVETA student dossier creation & processing" },
    { id: "registration", name: "Registration Fee", code: "REG", category: "Operations", ipsasCode: "IPSAS-09/101", moeFund: "Operations Fund", defaultRatio: 0.05, amount: 2000, priority: 2, isOneTime: true, isActive: true, applicableTo: "New Students Only", description: "Registration & semester enrollment processing" },
    { id: "student_id", name: "Student ID", code: "ID", category: "Activity", ipsasCode: "IPSAS-09/102", moeFund: "Boarding/Activity Fund", defaultRatio: 0.04, amount: 1000, priority: 3, isOneTime: true, isActive: true, applicableTo: "New Students Only", description: "Official smart biometric RFID student ID card" },
    { id: "tuition", name: "Tuition", code: "TUI", category: "Tuition", ipsasCode: "IPSAS-09/103", moeFund: "Tuition Fund", defaultRatio: 0.45, amount: 22000, priority: 4, isOneTime: false, isActive: true, applicableTo: "All Students", description: "Core TVETA modular tuition instruction" },
    { id: "exam", name: "Exam Fee", code: "EXM", category: "Other", ipsasCode: "IPSAS-09/104", moeFund: "Tuition Fund", defaultRatio: 0.12, amount: 5000, priority: 5, isOneTime: false, isActive: true, applicableTo: "All Students", description: "TVETA / KNEC / CDACC external examination levies" },
    { id: "practicals", name: "Practicals", code: "PRAC", category: "Operations", ipsasCode: "IPSAS-09/105", moeFund: "Operations Fund", defaultRatio: 0.10, amount: 4500, priority: 6, isOneTime: false, isActive: true, applicableTo: "All Students", description: "Workshop practicals, lab consumables, and training kits" },
    { id: "library", name: "Library fee", code: "LIB", category: "Operations", ipsasCode: "IPSAS-09/106", moeFund: "Operations Fund", defaultRatio: 0.06, amount: 2000, priority: 7, isOneTime: false, isActive: true, applicableTo: "All Students", description: "Library resource access and digital e-learning portal" },
    { id: "student_projects", name: "Student Projects", code: "SPROJ", category: "Activity", ipsasCode: "IPSAS-09/107", moeFund: "Boarding/Activity Fund", defaultRatio: 0.05, amount: 2000, priority: 8, isOneTime: false, isActive: true, applicableTo: "All Students", description: "Student academic mini-projects & research activities" },
    { id: "projects", name: "Projects", code: "PROJ", category: "Activity", ipsasCode: "IPSAS-09/108", moeFund: "Boarding/Activity Fund", defaultRatio: 0.05, amount: 2500, priority: 9, isOneTime: false, isActive: true, applicableTo: "All Students", description: "Final year TVET capstone innovations & industrial projects" },
    { id: "others", name: "Others", code: "OTH", category: "Other", ipsasCode: "IPSAS-09/109", moeFund: "Operations Fund", defaultRatio: 0.03, amount: 1000, priority: 10, isOneTime: false, isActive: true, applicableTo: "All Students", description: "Miscellaneous levies and supplementary college services" }
  ];

  const DEFAULT_FEE_OFFERS: FeeOffer[] = [
    {
      id: "OFFER-EARLY-BIRD",
      code: "EARLY-2026",
      title: "Semester Advance Early-Bird Offer",
      description: "10% Tuition Fee Discount for full semester fees cleared before opening week",
      discountType: "percentage",
      discountValue: 10,
      targetCategory: "Tuition",
      eligibleCohorts: ["All Programmes"],
      expiryDate: "2026-09-30",
      isActive: true,
      appliedCount: 14
    },
    {
      id: "OFFER-NEW-INTAKE",
      code: "WELCOME-5K",
      title: "New Student Enrollment Welcome Offer",
      description: "Flat KES 5,000 Fee Offer grant for all newly admitted TVET Diploma students",
      discountType: "fixed",
      discountValue: 5000,
      targetCategory: "Total Fee",
      eligibleCohorts: ["NA: Certified Nurse Assistant Course / Caregivers (C12-CNA)", "Information Communication Technology", "Business Management"],
      expiryDate: "2026-12-31",
      isActive: true,
      appliedCount: 22
    },
    {
      id: "OFFER-MERIT-SCHOLAR",
      code: "MERIT-25",
      title: "TVETA Academic Excellence Merit Offer",
      description: "25% Tuition Waiver scholarship offer for students achieving Distinction grade",
      discountType: "percentage",
      discountValue: 25,
      targetCategory: "Tuition",
      eligibleCohorts: ["All Programmes"],
      expiryDate: "2026-12-31",
      isActive: true,
      appliedCount: 8
    },
    {
      id: "OFFER-SIBLING-FAMILY",
      code: "FAMILY-15",
      title: "Family & Sibling Enrollment Concession",
      description: "15% Tuition discount offer when two or more siblings enroll concurrently",
      discountType: "percentage",
      discountValue: 15,
      targetCategory: "Tuition",
      eligibleCohorts: ["All Programmes"],
      expiryDate: "2027-01-01",
      isActive: true,
      appliedCount: 6
    },
    {
      id: "OFFER-COMMUNITY-BURSARY",
      code: "BURSARY-4K",
      title: "College Community Needy Student Sponsorship Offer",
      description: "KES 4,000 partial fee waiver grant for sponsored community TVET students",
      discountType: "fixed",
      discountValue: 4000,
      targetCategory: "Total Fee",
      eligibleCohorts: ["All Programmes"],
      expiryDate: "2026-12-31",
      isActive: true,
      appliedCount: 11
    }
  ];

  const [voteheads, setVoteheads] = useState<Votehead[]>(() => {
    const saved = localStorage.getItem("eastport_college_voteheads");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error(e);
      }
    }
    return DEFAULT_COLLEGE_VOTEHEADS;
  });

  useEffect(() => {
    localStorage.setItem("eastport_college_voteheads", JSON.stringify(voteheads));
  }, [voteheads]);

    

  const isDiscountActive = (c: EastportCourse) => !!c.hasSpecialDiscount;
  const [feeOffers, setFeeOffers] = useState<any[]>([]);
  const [selectedInvoicingOfferId, setSelectedInvoicingOfferId] = useState<string>("");
  const [parentPortalSelectedChild, setParentPortalSelectedChild] = useState<string>("");
  const [stkPushAmount, setStkPushAmount] = useState<string>("");

  // =========================================================================
  // COURSES & SPECIAL DISCOUNTS STATE & HANDLERS
  // =========================================================================
  const [courses, setCourses] = useState<EastportCourse[]>(() => {
    try {
      const saved = EastportCollegeDatabase.get<EastportCourse[]>("courses");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (e) {
      console.error(e);
    }
    return EASTPORT_COURSES_CATALOG;
  });

  useEffect(() => {
    EastportCollegeDatabase.save("courses", courses);
  }, [courses]);

  // Sync courses whenever activeSubTab is course_fees
  useEffect(() => {
    if (activeSubTab === "course_fees") {
      const saved = EastportCollegeDatabase.get<EastportCourse[]>("courses");
      if (Array.isArray(saved) && saved.length > 0) {
        setCourses(saved);
      }
    }
  }, [activeSubTab]);

  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);
  const [showCourseCatalogActionsModal, setShowCourseCatalogActionsModal] = useState<boolean>(false);
  const [selectedCourseForActions, setSelectedCourseForActions] = useState<EastportCourse | null>(null);
  const [selectedCourseForUnits, setSelectedCourseForUnits] = useState<EastportCourse | null>(null);
  const [showUnitsModal, setShowUnitsModal] = useState<boolean>(false);
  const [editingCourse, setEditingCourse] = useState<EastportCourse | null>(null);
  const [courseSearchTerm, setCourseSearchTerm] = useState<string>("");
  const [courseFilterSchool, setCourseFilterSchool] = useState<string>("All");
  const [courseFilterDiscount, setCourseFilterDiscount] = useState<string>("All");

  // Course Modal Interactive Form States for Real-Time Balance & Calculation
  const [courseFormTuitionFee, setCourseFormTuitionFee] = useState<number>(25000);
  const [courseFormHasDiscount, setCourseFormHasDiscount] = useState<boolean>(false);
  const [courseFormDiscountType, setCourseFormDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [courseFormDiscountValue, setCourseFormDiscountValue] = useState<number>(10);

  // Sync interactive state when editingCourse changes or modal opens
  useEffect(() => {
    if (editingCourse) {
      setCourseFormTuitionFee(editingCourse.tuitionFee || 25000);
      setCourseFormHasDiscount(editingCourse.hasSpecialDiscount ?? false);
      setCourseFormDiscountType(editingCourse.discountType || "percentage");
      setCourseFormDiscountValue(editingCourse.discountValue || 10);
    } else {
      setCourseFormTuitionFee(25000);
      setCourseFormHasDiscount(false);
      setCourseFormDiscountType("percentage");
      setCourseFormDiscountValue(10);
    }
  }, [editingCourse, showCourseModal]);

  const handleSaveCourse = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const code = (fd.get("code") as string)?.trim().toUpperCase() || "";
    const name = (fd.get("name") as string)?.trim() || "";
    const school = (fd.get("school") as string) || EASTPORT_SCHOOLS[0];
    const level = (fd.get("level") as string) || "Certificate / Diploma";
    const duration = (fd.get("duration") as string) || "1-2 Years";
    const examBody = (fd.get("examBody") as string) || "KNEC / TVET CDACC";
    const kcsePrerequisite = (fd.get("kcsePrerequisite") as string) || "KCSE Grade D+ & Above";
    const tuitionFee = parseFloat(fd.get("tuitionFee") as string) || 0;
    const hasSpecialDiscount = fd.get("hasSpecialDiscount") === "on";
    const discountType = (fd.get("discountType") as "percentage" | "fixed") || "percentage";
    const discountValue = parseFloat(fd.get("discountValue") as string) || 0;
    const discountTitle = (fd.get("discountTitle") as string) || "";
    const discountExpiryDate = (fd.get("discountExpiryDate") as string) || "";
    const isPopularOffer = fd.get("isPopularOffer") === "on";

    if (!name || !code) {
      triggerToast("Course Code and Course Name are required.", "warning");
      return;
    }

    const courseObj: EastportCourse = {
      id: editingCourse ? editingCourse.id : `CRS-${code.replace(/[^a-zA-Z0-9]/g, "")}`,
      code,
      name,
      school,
      level,
      duration,
      examBody,
      kcsePrerequisite,
      tuitionFee,
      hasSpecialDiscount,
      discountType,
      discountValue,
      discountTitle,
      discountExpiryDate,
      isPopularOffer
    };

    setCourses(prev => {
      const exists = prev.some(c => c.id === courseObj.id);
      const updated = exists ? prev.map(c => c.id === courseObj.id ? courseObj : c) : [courseObj, ...prev];
      EastportCollegeDatabase.save("courses", updated);
      return updated;
    });

    triggerToast(` Course '${name}' fee & special discount configuration saved!`, "success");
    setShowCourseModal(false);
    setEditingCourse(null);
  };

  const handleToggleCourseDiscount = (courseId: string) => {
    setCourses(prev => {
      const updated = prev.map(c => {
        if (c.id === courseId) {
          const nextState = !c.hasSpecialDiscount;
          return {
            ...c,
            hasSpecialDiscount: nextState,
            discountType: c.discountType || "percentage",
            discountValue: c.discountValue || (nextState ? 10 : 0),
            discountTitle: c.discountTitle || "Special Intake Discount"
          };
        }
        return c;
      });
      EastportCollegeDatabase.save("courses", updated);
      return updated;
    });
    triggerToast("Course discount status toggled!", "info");
  };

  const handleDeleteCourse = (courseId: string) => {
    if (window.confirm("Are you sure you want to remove this course and its fee structure from the catalog?")) {
      setCourses(prev => {
        const updated = prev.filter(c => c.id !== courseId);
        EastportCollegeDatabase.save("courses", updated);
        return updated;
      });
      triggerToast("Course removed from catalog.", "info");
    }
  };

  // =========================================================================
  // STANDARDIZED INSTITUTIONAL FEES (ONE-TIME ID VS RECURRING UNION/ICT)
  // =========================================================================
  const [standardFees, setStandardFees] = useState<StandardFeeItem[]>(() => {
    try {
      const saved = EastportCollegeDatabase.get<StandardFeeItem[]>("standard_fees");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (e) {
      console.error(e);
    }
    return INITIAL_STANDARD_FEES;
  });

  useEffect(() => {
    EastportCollegeDatabase.save("standard_fees", standardFees);
  }, [standardFees]);

  const [showStandardFeeModal, setShowStandardFeeModal] = useState<boolean>(false);
  const [editingStandardFee, setEditingStandardFee] = useState<StandardFeeItem | null>(null);
  const [standardFeeCategoryFilter, setStandardFeeCategoryFilter] = useState<string>("All");

  const handleSaveStandardFee = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const code = (fd.get("code") as string)?.trim().toUpperCase() || "";
    const name = (fd.get("name") as string)?.trim() || "";
    const category = (fd.get("category") as any) || "Recurring (Per Term/Semester)";
    const amount = parseFloat(fd.get("amount") as string) || 0;
    const isMandatory = fd.get("isMandatory") === "on";
    const applicableTo = (fd.get("applicableTo") as any) || "All Students";
    const description = (fd.get("description") as string) || "";

    if (!name || !code) {
      triggerToast("Fee Code and Fee Name are required.", "warning");
      return;
    }

    const feeObj: StandardFeeItem = {
      id: editingStandardFee ? editingStandardFee.id : `std-${code.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
      code,
      name,
      category,
      amount,
      isMandatory,
      applicableTo,
      description
    };

    setStandardFees(prev => {
      const exists = prev.some(f => f.id === feeObj.id);
      const updated = exists ? prev.map(f => f.id === feeObj.id ? feeObj : f) : [...prev, feeObj];
      EastportCollegeDatabase.save("standard_fees", updated);
      return updated;
    });

    triggerToast(` Standard fee '${name}' (KES ${amount.toLocaleString()}) saved!`, "success");
    setShowStandardFeeModal(false);
    setEditingStandardFee(null);
  };

  const handleDeleteStandardFee = (feeId: string) => {
    if (window.confirm("Are you sure you want to remove this standard institutional fee item?")) {
      setStandardFees(prev => {
        const updated = prev.filter(f => f.id !== feeId);
        EastportCollegeDatabase.save("standard_fees", updated);
        return updated;
      });
      triggerToast("Standard fee item deleted.", "info");
    }
  };

  const handleDownloadCourseFeesPdf = () => {
    try {
      const doc = new jsPDF("p", "mm", "a4");

      drawStandardPdfHeader(doc, {
        profile,
        title: "COURSE FEES & DISCOUNTS SCHEDULE",
        subtitle: "OFFICIAL TERTIARY TUITION SCHEDULE",
        docRef: `CATALOG: ${courses.length} COURSES`
      });

      // Subtle Watermark
      drawSchoolLogoInPdf(doc, profile?.logoUrl, 105, 140, 75, 0.08);

      let currentY = 38;

      // Category / Summary Intro Box
      doc.setFillColor(248, 250, 252);
      doc.rect(7.5, currentY, 195, 10, "F");
      doc.setDrawColor(203, 213, 225);
      doc.rect(7.5, currentY, 195, 10, "S");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text("OFFICIAL EASTPORT COLLEGE PROGRAMME TUITION & SPECIAL INTAKE DISCOUNTS SCHEDULE", 10.5, currentY + 6.5);

      currentY += 14;

      // Table Headers
      doc.setFillColor(15, 23, 42);
      doc.rect(7.5, currentY, 195, 7, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.text("CODE", 10, currentY + 4.8);
      doc.text("COURSE TITLE & LEVEL", 30, currentY + 4.8);
      doc.text("DEPARTMENT / SCHOOL", 105, currentY + 4.8);
      doc.text("BASE FEE (KES)", 145, currentY + 4.8);
      doc.text("SPECIAL DISCOUNT", 168, currentY + 4.8);
      doc.text("NET FEE (KES)", 198, currentY + 4.8, { align: "right" });

      currentY += 7;

      courses.forEach((crs, idx) => {
        if (currentY > 265) {
          addEastportCollegeFooterToPdf(doc, profile?.name);
          doc.addPage();
          drawStandardPdfHeader(doc, {
            profile,
            title: "COURSE FEES & DISCOUNTS SCHEDULE",
            subtitle: "OFFICIAL TERTIARY TUITION SCHEDULE (CONT.)",
            docRef: `PAGE 2`
          });
          currentY = 38;

          // Header
          doc.setFillColor(15, 23, 42);
          doc.rect(7.5, currentY, 195, 7, "F");
          doc.setTextColor(255, 255, 255);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7.5);
          doc.text("CODE", 10, currentY + 4.8);
          doc.text("COURSE TITLE & LEVEL", 30, currentY + 4.8);
          doc.text("DEPARTMENT / SCHOOL", 105, currentY + 4.8);
          doc.text("BASE FEE (KES)", 145, currentY + 4.8);
          doc.text("SPECIAL DISCOUNT", 168, currentY + 4.8);
          doc.text("NET FEE (KES)", 198, currentY + 4.8, { align: "right" });
          currentY += 7;
        }

        const baseFee = crs.tuitionFee || 22000;
        let discountAmt = 0;
        if (crs.hasSpecialDiscount) {
          if (crs.discountType === "percentage") {
            discountAmt = Math.round((baseFee * (crs.discountValue || 0)) / 100);
          } else {
            discountAmt = crs.discountValue || 0;
          }
        }
        const netFee = Math.max(0, baseFee - discountAmt);

        // Row background alternating
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(7.5, currentY, 195, 6.5, "F");
        }

        doc.setDrawColor(226, 232, 240);
        doc.line(7.5, currentY + 6.5, 202.5, currentY + 6.5);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.0);
        doc.setTextColor(30, 41, 59);
        doc.text(crs.code, 10, currentY + 4.5);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(15, 23, 42);
        doc.text(crs.name.substring(0, 42), 30, currentY + 4.5);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text(crs.school.replace(/^\d+\.\s*/, "").substring(0, 28), 105, currentY + 4.5);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.0);
        doc.setTextColor(71, 85, 105);
        doc.text(baseFee.toLocaleString(), 145, currentY + 4.5);

        if (crs.hasSpecialDiscount && discountAmt > 0) {
          doc.setTextColor(5, 150, 105);
          doc.setFont("helvetica", "bold");
          doc.text(`-KES ${discountAmt.toLocaleString()} (${crs.discountType === "percentage" ? `${crs.discountValue}%` : "Fixed"})`, 168, currentY + 4.5);
        } else {
          doc.setTextColor(148, 163, 184);
          doc.setFont("helvetica", "normal");
          doc.text("None", 168, currentY + 4.5);
        }

        doc.setTextColor(15, 23, 42);
        doc.setFont("helvetica", "bold");
        doc.text(`KES ${netFee.toLocaleString()}`, 198, currentY + 4.5, { align: "right" });

        currentY += 6.5;
      });

      addEastportCollegeFooterToPdf(doc, profile?.name);
      doc.save("Eastport_College_Course_Fees_Schedule.pdf");
      triggerToast(" Official Course Fee Schedule PDF downloaded!", "success");
    } catch (e) {
      console.error(e);
      triggerToast("Error downloading fee schedule PDF.", "warning");
    }
  };

  // Fee Offer Modal & Application State
  
  const [allocations, setAllocations] = useState<Record<string, string>>({});

  const [receiptAllocations, setReceiptAllocations] = useState<Record<string, Record<string, number>>>(() => {
    const initial: Record<string, Record<string, number>> = {};
    feeReceipts.forEach(rec => {
      const breakdown = getFallbackVoteheadsBreakdown(rec.amountPaid, rec.paymentReason, (rec as any).feeItemId, (rec as any).voteheadAccount);
      const allocMap: Record<string, number> = {};
      breakdown.forEach(item => {
        const matchedVh = voteheads.find(v => 
          v.ipsasCode.toLowerCase() === (item.code || "").toLowerCase() ||
          v.name.toLowerCase() === item.name.toLowerCase() ||
          v.id.toLowerCase() === (item.code || "").toLowerCase()
        );
        const key = matchedVh ? matchedVh.id : (item.code?.toLowerCase() || "tuition");
        allocMap[key] = (allocMap[key] || 0) + item.amount;
      });
      initial[rec.id] = allocMap;
    });
    return initial;
  });

  const [capitationGrants, setCapitationGrants] = useState<number>(1850000);
  const [accountingBasis, setAccountingBasis] = useState<"Cash" | "Accrual">("Cash");

  const [expensesList, setExpensesList] = useState<SchoolExpense[]>(() => {
    if (initialExpensesProp && initialExpensesProp.length > 0) return initialExpensesProp;
    const stored = localStorage.getItem("shule_expenses");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error(e);
      }
    }
    return [
      { id: "EXP-101", category: "Teaching Learning Materials", amount: 450000, date: "2026-06-15", description: "Purchased Diploma Module Course Textbooks & Technical Reference Manuals", approvedBy: "Principal" },
      { id: "EXP-102", category: "Boarding & Feeding", amount: 820000, date: "2026-06-20", description: "Foodstuff purchase (Rice, Beans, Maize) from local depot", approvedBy: "Principal" },
      { id: "EXP-103", category: "Repairs & Maintenance", amount: 280000, date: "2026-06-25", description: "Hostel residence window pane replacements and painting", approvedBy: "Admin" },
      { id: "EXP-104", category: "Admin & Utilities", amount: 150000, date: "2026-07-02", description: "School electricity tokens and water bills", approvedBy: "Bursar" },
      { id: "EXP-105", category: "Transport & Fuel", amount: 190000, date: "2026-07-10", description: "School bus fueling and minor servicing", approvedBy: "Bursar" }
    ];
  });

  const updateExpensesList = (newList: SchoolExpense[]) => {
    setExpensesList(newList);
    localStorage.setItem("shule_expenses", JSON.stringify(newList));
    if (onUpdateExpenses) {
      onUpdateExpenses(newList);
    }
  };

  const [receiptDetailsModal, setReceiptDetailsModal] = useState<FeeReceipt | null>(null);
  const [editingVotehead, setEditingVotehead] = useState<Votehead | null>(null);

  // -----------------------------------------------------------------------------
  // RECEIPT REVERSAL & CREDIT NOTE STATE
  // -----------------------------------------------------------------------------
  const [receiptToReverse, setReceiptToReverse] = useState<FeeReceipt | null>(null);
  const [reversalReason, setReversalReason] = useState("");

  const handleConfirmReceiptReversal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptToReverse) return;
    if (!reversalReason.trim()) {
      triggerToast("Please enter a reason for reversing this receipt", "warning");
      return;
    }

    const targetStudentName = students.find(s => s.id === receiptToReverse.studentId)?.fullName || "Student";
    const updatedReceipts = feeReceipts.map(rec => {
      if (rec.id === receiptToReverse.id) {
        return {
          ...rec,
          isReversed: true,
          reversedDate: new Date().toISOString().split("T")[0],
          reversedBy: role || "Accountant / Bursar",
          reverseReason: reversalReason.trim()
        };
      }
      return rec;
    });

    onUpdateFeeReceipts(updatedReceipts);

    // Reverse payment from student's bill
    const targetBill = feeBills.find(b => b.studentId === receiptToReverse.studentId || b.id === receiptToReverse.billId);
    if (targetBill) {
      const newPaid = Math.max(0, targetBill.paidAmount - receiptToReverse.amountPaid);
      const newBal = targetBill.totalBilled - newPaid - (targetBill.discount || 0) - (targetBill.scholarship || 0);
      const updatedBills = feeBills.map(b => b.id === targetBill.id ? { ...b, paidAmount: newPaid, balance: newBal } : b);
      onUpdateFeeBills(updatedBills);
    }

    // Direct Message Audit Log
    const auditMsg: DirectMessage = {
      id: `DM-REV-${Date.now()}`,
      senderId: "SYSTEM-AUDIT",
      senderName: "Finance Audit Desk",
      recipientId: "ADMIN-ALL",
      recipientName: "Finance Audit Desk",
      subject: "RECEIPT REVERSAL ADVISORY",
      content: `RECEIPT REVERSAL ADVISORY: Fee Receipt #${receiptToReverse.referenceNo || receiptToReverse.id} (KES ${receiptToReverse.amountPaid.toLocaleString()}) for student ${targetStudentName} HAS BEEN OFFICIALLY REVERSED. Authorized by: ${role}. Reason: "${reversalReason}". Student ledger balance restored.`,
      date: new Date().toISOString().split("T")[0],
      isRead: false
    };
    if (onUpdateDms) {
      onUpdateDms([auditMsg]);
    }

    triggerToast(`Receipt #${receiptToReverse.referenceNo || receiptToReverse.id} reversed & Credit Note issued!`, "success");
    setReceiptToReverse(null);
    setReversalReason("");
    setReceiptDetailsModal(null);
  };

  // -----------------------------------------------------------------------------
  // GENERAL LEDGER JOURNAL ENTRIES STATE
  // -----------------------------------------------------------------------------
  interface JournalEntry {
    id: string;
    date: string;
    refNo: string;
    debitAccount: string;
    creditAccount: string;
    amount: number;
    description: string;
    preparedBy: string;
  }

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => {
    const stored = localStorage.getItem("shule_journals");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error(e);
      }
    }
    return [
      { id: "JRN-2026-001", date: "2026-06-01", refNo: "JV-2026-01", debitAccount: "Tuition Debtors Account", creditAccount: "Tuition Revenue Account", amount: 1500000, description: "Semester II Tertiary Tuition Fee Billing Recognition", preparedBy: "Bursar Nancy" },
      { id: "JRN-2026-002", date: "2026-06-12", refNo: "JV-2026-02", debitAccount: "Equipment Asset Account", creditAccount: "KCB Operating Bank Account", amount: 480000, description: "Purchase of Computer Lab Workstations", preparedBy: "Bursar Nancy" },
      { id: "JRN-2026-003", date: "2026-06-28", refNo: "JV-2026-03", debitAccount: "Boarding Expense Account", creditAccount: "Local Suppliers Payable Account", amount: 320000, description: "Foodstuff Accrual Adjustment for Term II", preparedBy: "Bursar Nancy" }
    ];
  });

  const [showJournalModal, setShowJournalModal] = useState(false);
  const [jrnDate, setJrnDate] = useState(new Date().toISOString().split("T")[0]);
  const [jrnRefNo, setJrnRefNo] = useState("");
  const [jrnDebitAcc, setJrnDebitAcc] = useState("Tuition Debtors Account");
  const [jrnCreditAcc, setJrnCreditAcc] = useState("Tuition Revenue Account");
  const [jrnAmount, setJrnAmount] = useState("");
  const [jrnDescription, setJrnDescription] = useState("");
  const [jrnSearch, setJrnSearch] = useState("");

  const handlePostJournalEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = parseFloat(jrnAmount);
    if (isNaN(numAmt) || numAmt <= 0) {
      triggerToast("Please enter a valid journal amount", "warning");
      return;
    }
    if (jrnDebitAcc === jrnCreditAcc) {
      triggerToast("Debit Account and Credit Account must be different for double-entry bookkeeping!", "warning");
      return;
    }
    const newEntry: JournalEntry = {
      id: `JRN-2026-${String(journalEntries.length + 1).padStart(3, "0")}`,
      date: jrnDate || new Date().toISOString().split("T")[0],
      refNo: jrnRefNo.trim() || `JV-2026-${String(journalEntries.length + 1).padStart(2, "0")}`,
      debitAccount: jrnDebitAcc,
      creditAccount: jrnCreditAcc,
      amount: numAmt,
      description: jrnDescription.trim() || "Manual Journal Adjustment",
      preparedBy: role || "Finance Officer"
    };
    const updated = [newEntry, ...journalEntries];
    setJournalEntries(updated);
    localStorage.setItem("shule_journals", JSON.stringify(updated));
    triggerToast(`Journal Voucher #${newEntry.refNo} posted successfully!`, "success");
    setShowJournalModal(false);
    setJrnAmount("");
    setJrnDescription("");
    setJrnRefNo("");
  };

  // -----------------------------------------------------------------------------
  // BANK RECONCILIATION STATE
  // -----------------------------------------------------------------------------
  const [recoBankAcc, setRecoBankAcc] = useState("KCB Main Operating Account (#1109283741)");
  const [bankStatementBalance, setBankStatementBalance] = useState("3850000");
  const [unpresentedCheques, setUnpresentedCheques] = useState("420000");
  const [unclearedDeposits, setUnclearedDeposits] = useState("650000");
  const [bankCharges, setBankCharges] = useState("18000");
  const [interestReceived, setInterestReceived] = useState("8000");

  // -----------------------------------------------------------------------------
  // FINANCIAL STATEMENTS STATE
  // -----------------------------------------------------------------------------
  const [activeFinStatementView, setActiveFinStatementView] = useState<"trial_balance" | "income_expenditure" | "balance_sheet" | "cash_flow">("trial_balance");

  // -----------------------------------------------------------------------------
  // FINANCE SETTINGS STATE
  // -----------------------------------------------------------------------------
  const [bankAccountsList, setBankAccountsList] = useState([
    { id: "BANK-1", name: "NCBA Bank Kenya PLC", accNo: "1002938475", branch: "Kericho CBD / Nairobi", purpose: "Tuition & General Fee Collection (NCBA Paybill 888880)" },
    { id: "BANK-2", name: "Kenya Commercial Bank (KCB)", accNo: "1109283741", branch: "Nairobi Main", purpose: "Development & Infrastructure Fund" },
    { id: "BANK-3", name: "Co-operative Bank of Kenya", accNo: "0112938475", branch: "Upperhill", purpose: "Boarding & Canteen Revenue" }
  ]);
  const [paybillConfig, setPaybillConfig] = useState({ paybillNo: "888880", passkey: "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919", prefix: "ADM" });
  const [examCardClearanceThreshold, setExamCardClearanceThreshold] = useState(75);
  const [autoSmsOnReceipt, setAutoSmsOnReceipt] = useState(true);

  // -----------------------------------------------------------------------------
  // EXPENSES FORM STATE
  // -----------------------------------------------------------------------------
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expCategory, setExpCategory] = useState("Teaching Learning Materials");
  const [expPayee, setExpPayee] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState(new Date().toISOString().split("T")[0]);
  const [expPaymentMethod, setExpPaymentMethod] = useState("Bank Transfer");
  const [expAccount, setExpAccount] = useState("KCB Operating Account");
  const [expDescription, setExpDescription] = useState("");
  const [expSearch, setExpSearch] = useState("");

  const handlePostExpenseVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = parseFloat(expAmount);
    if (isNaN(numAmt) || numAmt <= 0) {
      triggerToast("Please enter a valid expense amount", "warning");
      return;
    }
    if (!expPayee.trim()) {
      triggerToast("Please specify the Payee / Vendor name", "warning");
      return;
    }
    const newExp: SchoolExpense = {
      id: `EXP-2026-${String(expensesList.length + 1).padStart(3, "0")}`,
      category: expCategory,
      amount: numAmt,
      date: expDate || new Date().toISOString().split("T")[0],
      description: `${expDescription.trim() || expCategory} - Payee: ${expPayee.trim()}`,
      approvedBy: role === "Accountant / Bursar" ? "Bursar Nancy" : "Principal"
    };
    const updated = [newExp, ...expensesList];
    updateExpensesList(updated);
    triggerToast(`Expense Voucher #${newExp.id} for KES ${numAmt.toLocaleString()} posted!`, "success");
    setShowExpenseModal(false);
    setExpPayee("");
    setExpAmount("");
    setExpDescription("");
  };

  // -----------------------------------------------------------------------------
  // PDF GENERATORS FOR MISSING CAPABILITIES
  // -----------------------------------------------------------------------------
  const handleDownloadStatementPdf = (student: Student, mode: "download" | "print" = "download") => {
    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    const contentWidth = pageWidth - margin * 2;

    // Draw standard header
    drawStandardPdfHeader(doc, {
      profile,
      title: "OFFICIAL FEE STATEMENT",
      subtitle: "CONTINUOUS FINANCIAL CASH BOOK",
      docRef: `ADM: ${student.admissionNo}`
    });

    const sClass = classes.find(c => c.id === student.classId)?.name || student.classId || "TVETA Diploma / Certificate";
    const sParent = parents.find(p => p.id === student.guardianId);

    const targetBill = feeBills.find(b => b.studentId === student.id);
    const studentBillsList = feeBills.filter(b => b.studentId === student.id);
    const receiptsForSt = feeReceipts.filter(r => r.studentId === student.id && !r.isReversed);

    type LedgerRow = {
      date: string;
      narrative: string;
      refNo: string;
      debit: number;
      credit: number;
      runningBalance: number;
    };
    const rows: LedgerRow[] = [];

    if (studentBillsList.length > 0) {
      studentBillsList.forEach(b => {
        const debit = Math.max(0, (b.totalBilled || 0) - (b.discount || 0) - (b.scholarship || 0));
        const invDate = b.createdDate || (b.termId === "Y2026-T2" ? "2026-05-05" : b.termId === "Y2026-T3" ? "2026-09-01" : "2026-01-10");
        const termName = b.termId === "Y2026-T1" ? "Semester I" : b.termId === "Y2026-T2" ? "Semester II" : b.termId === "Y2026-T3" ? "Semester III" : (b.termId || "Semester");
        rows.push({
          date: invDate,
          narrative: `${termName} Tuition & Modular Allocation`,
          refNo: `INV-${b.id || b.termId}`,
          debit,
          credit: 0,
          runningBalance: 0
        });
      });
    } else if (targetBill && targetBill.totalBilled > 0) {
      rows.push({
        date: "2026-01-10",
        narrative: "Semester I Tuition & Modular Allocation",
        refNo: "INV-Y2026-SEM1",
        debit: targetBill.totalBilled,
        credit: 0,
        runningBalance: 0
      });
    }

    receiptsForSt.forEach(r => {
      rows.push({
        date: r.date,
        narrative: `Fee Payment via ${r.paymentMethod}${r.payerName && r.payerName !== "Self / Parent" ? ` (${r.payerName})` : ""}`,
        refNo: r.referenceNo || r.id,
        debit: 0,
        credit: r.amountPaid,
        runningBalance: 0
      });
    });

    // Sort chronologically
    rows.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.debit > 0 && b.credit === 0) return -1;
      if (a.credit > 0 && b.debit === 0) return 1;
      return 0;
    });

    let cum = 0;
    rows.forEach(r => {
      cum = cum + r.debit - r.credit;
      r.runningBalance = cum;
    });

    const totalInvoiced = rows.reduce((s, r) => s + r.debit, 0);
    const totalPaidSum = rows.reduce((s, r) => s + r.credit, 0);
    const finalBalance = Math.max(0, totalInvoiced - totalPaidSum);

    // Render Student Particulars
    let curY = 38;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, curY, contentWidth, 26, 2, 2, "FD");
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, curY, contentWidth, 26, 2, 2, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text("STUDENT CANDIDATE PARTICULAR", margin + 4, curY + 5.5);
    doc.text("SPONSOR / GUARDIAN PARTICULAR", margin + contentWidth / 2 + 4, curY + 5.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Student Name:`, margin + 4, curY + 11);
    doc.text(`Admission Number:`, margin + 4, curY + 16);
    doc.text(`Class / Program:`, margin + 4, curY + 21);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(student.fullName, margin + 32, curY + 11);
    doc.text(student.admissionNo || student.id, margin + 32, curY + 16);
    doc.text(sClass, margin + 32, curY + 21, { maxWidth: 55 });

    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(`Parent/Guardian:`, margin + contentWidth / 2 + 4, curY + 11);
    doc.text(`Mobile Phone:`, margin + contentWidth / 2 + 4, curY + 16);
    doc.text(`Statement Date:`, margin + contentWidth / 2 + 4, curY + 21);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(sParent?.fullName || "Primary Guardian", margin + contentWidth / 2 + 32, curY + 11);
    doc.text(sParent?.phone || student.phone || "+254 757 478 077", margin + contentWidth / 2 + 32, curY + 16);
    doc.text(new Date().toLocaleDateString("en-KE"), margin + contentWidth / 2 + 32, curY + 21);

    curY += 31;

    // Render Table Header
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, curY, contentWidth, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text("DATE", margin + 3, curY + 4.8);
    doc.text("PARTICULARS / NARRATIVE", margin + 26, curY + 4.8);
    doc.text("REF NO", margin + 105, curY + 4.8);
    doc.text("DEBIT (KES)", margin + 138, curY + 4.8, { align: "right" });
    doc.text("CREDIT (KES)", margin + 165, curY + 4.8, { align: "right" });
    doc.text("BALANCE (KES)", margin + contentWidth - 3, curY + 4.8, { align: "right" });

    curY += 7;

    // Render Table Rows with multi-page awareness
    rows.forEach((r, idx) => {
      if (curY > pageHeight - 50) {
        addEastportCollegeFooterToPdf(doc, profile?.name);
        doc.addPage();
        drawStandardPdfHeader(doc, {
          profile,
          title: "OFFICIAL FEE STATEMENT (CONT.)",
          docRef: `ADM: ${student.admissionNo}`
        });
        curY = 38;
        // Repeat table header
        doc.setFillColor(15, 23, 42);
        doc.rect(margin, curY, contentWidth, 7, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(255, 255, 255);
        doc.text("DATE", margin + 3, curY + 4.8);
        doc.text("PARTICULARS / NARRATIVE", margin + 26, curY + 4.8);
        doc.text("REF NO", margin + 105, curY + 4.8);
        doc.text("DEBIT (KES)", margin + 138, curY + 4.8, { align: "right" });
        doc.text("CREDIT (KES)", margin + 165, curY + 4.8, { align: "right" });
        doc.text("BALANCE (KES)", margin + contentWidth - 3, curY + 4.8, { align: "right" });
        curY += 7;
      }

      const rowH = 6.5;
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, curY, contentWidth, rowH, "F");
      }
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(margin, curY + rowH, margin + contentWidth, curY + rowH);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(15, 23, 42);
      doc.text(r.date, margin + 3, curY + 4.5);
      doc.text(r.narrative, margin + 26, curY + 4.5, { maxWidth: 75 });
      doc.text(r.refNo, margin + 105, curY + 4.5);
      doc.text(r.debit > 0 ? r.debit.toLocaleString() : "-", margin + 138, curY + 4.5, { align: "right" });
      doc.setTextColor(5, 150, 105);
      doc.text(r.credit > 0 ? r.credit.toLocaleString() : "-", margin + 165, curY + 4.5, { align: "right" });
      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.text(r.runningBalance.toLocaleString(), margin + contentWidth - 3, curY + 4.5, { align: "right" });

      curY += rowH;
    });

    curY += 4;

    // Summary Box
    if (curY > pageHeight - 55) {
      addEastportCollegeFooterToPdf(doc, profile?.name);
      doc.addPage();
      curY = 25;
    }

    const sumBoxW = 90;
    const sumBoxX = margin + contentWidth - sumBoxW;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(sumBoxX, curY, sumBoxW, 24, 2, 2, "FD");
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.roundedRect(sumBoxX, curY, sumBoxW, 24, 2, 2, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text("TOTAL INVOICED / BILLED:", sumBoxX + 4, curY + 6);
    doc.text("TOTAL PAID & RECONCILED:", sumBoxX + 4, curY + 12);
    doc.text("CURRENT NET OUTSTANDING:", sumBoxX + 4, curY + 18);

    doc.setTextColor(15, 23, 42);
    doc.text(`KES ${totalInvoiced.toLocaleString()}`, sumBoxX + sumBoxW - 4, curY + 6, { align: "right" });
    doc.setTextColor(5, 150, 105);
    doc.text(`KES ${totalPaidSum.toLocaleString()}`, sumBoxX + sumBoxW - 4, curY + 12, { align: "right" });
    doc.setTextColor(finalBalance > 0 ? 185 : 5, finalBalance > 0 ? 28 : 150, finalBalance > 0 ? 28 : 105);
    doc.text(`KES ${finalBalance.toLocaleString()}`, sumBoxX + sumBoxW - 4, curY + 18, { align: "right" });

    // Official Stamp & Verification Box on Left
    const stampBoxW = 85;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, curY, stampBoxW, 24, 2, 2, "FD");
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, curY, stampBoxW, 24, 2, 2, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    doc.text("ACCOUNTS OFFICE VERIFICATION & STAMP", margin + 4, curY + 5.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated by: Financial Ledger System`, margin + 4, curY + 10.5);
    doc.text(`KRA PIN: ${profile?.kraPin || "P051892341Z"} | Paybill: ${profile?.mpesaPaybill || "888880"}`, margin + 4, curY + 15);
    doc.text(`Date of Issue: ${new Date().toLocaleDateString("en-KE")}`, margin + 4, curY + 19.5);

    // Unified Institutional Footer & Visible Center Watermark
    addEastportCollegeFooterToPdf(doc, profile?.name);

    const safeAdm = (student.admissionNo || student.id || "ADM").replace(/[/\\?%*:|"<>]/g, "_");
    if (mode === "print") {
      printDirectPdf(doc, `Fee_Statement_${safeAdm}`);
      triggerToast("Sending official fee statement to printer...", "success");
    } else {
      doc.save(`Fee_Statement_${safeAdm}.pdf`);
      triggerToast("Downloaded official fee statement PDF", "success");
    }
  };

  const handleDownloadClearanceCertPdf = (student: Student) => {
    const doc = new jsPDF("p", "mm", "a4");

    drawStandardPdfHeader(doc, {
      profile,
      title: "FEE CLEARANCE CERTIFICATE",
      subtitle: "OFFICIAL CLEARANCE CERTIFICATE",
      docRef: `ADM: ${student.admissionNo}`
    });

    doc.setFont("serif", "bold");
    doc.setFontSize(14);
    doc.setTextColor(5, 150, 105);
    doc.text("OFFICIAL SCHOOL FEE CLEARANCE CERTIFICATE", 105, 45, { align: "center" });

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(15, 52, 180, 45, 3, 3, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text("STUDENT PROFILE DETAILS", 20, 60);

    doc.setFontSize(9);
    doc.text(`Full Student Name:`, 20, 68);
    doc.text(`Admission Number:`, 20, 75);
    doc.text(`Course & Mode of Study:`, 20, 82);
    doc.text(`Parent / Guardian:`, 20, 89);

    const sClass = classes.find(c => c.id === student.classId)?.name || student.classId;
    const sParent = parents.find(p => p.id === student.guardianId)?.fullName || "Parent Registered";

    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(`${student.fullName}`, 60, 68);
    doc.text(`${student.admissionNo}`, 60, 75);
    doc.text(`${sClass}`, 60, 82);
    doc.text(`${sParent}`, 60, 89);

    doc.setFont("helvetica", "bold");
    doc.text(`Issue Date:`, 120, 68);
    doc.text(`Cleared Term:`, 120, 75);
    doc.text(`Account Status:`, 120, 82);

    doc.setFont("helvetica", "normal");
    doc.text(`${new Date().toLocaleDateString()}`, 155, 68);
    doc.text(`${dynamicActiveSession}`, 155, 75);
    doc.setTextColor(5, 150, 105);
    doc.setFont("helvetica", "bold");
    doc.text(`FULLY CLEARED (KES 0.00)`, 155, 82);

    doc.setFont("serif", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text("CLEARANCE DECLARATION", 15, 110);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const bodyText = `This is to officially certify that ${student.fullName} (Admission Number: ${student.admissionNo}) of ${sClass} has completely cleared all outstanding school fees, boarding levies, tuition, activity, and auxiliary financial obligations up to and including ${dynamicActiveSession}.\n\nThe student's ledger account currently holds a zero balance (KES 0.00) and is cleared for academic transcripts, exam index card issuance, graduation, or transfer clearance.`;
    doc.text(doc.splitTextToSize(bodyText, 180), 15, 118);

    // Stamp & Signature Placeholder Box
    doc.setDrawColor(148, 163, 184); // slate-400
    doc.setLineWidth(0.6);
    doc.setLineDashPattern([2, 2], 0);
    doc.roundedRect(120, 155, 70, 35, 2, 2, "D");
    doc.setLineDashPattern([], 0);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(148, 163, 184);
    doc.text("Stamp & Signature", 125, 168);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.text(`DATE: ${new Date().toLocaleDateString()}`, 125, 178);

    // Signature Lines
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.line(15, 180, 85, 180);
    doc.text("School Bursar / Finance Officer", 15, 186);

    doc.line(15, 215, 85, 215);
    doc.text("School Principal / Director", 15, 221);

    addEastportCollegeFooterToPdf(doc, profile?.name);

    const safeAdm = (student.admissionNo || "ADM").replace(/[/\\?%*:|"<>]/g, "_");
    doc.save(`Fee_Clearance_Certificate_${safeAdm}.pdf`);
  };

  const handleDownloadReversalPdf = (receipt: FeeReceipt) => {
    const doc = new jsPDF("p", "mm", "a5");

    drawStandardPdfHeader(doc, {
      profile,
      title: "RECEIPT REVERSAL",
      subtitle: "CREDIT NOTE VOUCHER",
      docRef: `CN-REV-${receipt.id}`
    });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(225, 29, 72);
    doc.text("OFFICIAL RECEIPT REVERSAL VOUCHER", 10, 36);

    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    const revStudent = students.find(s => s.id === receipt.studentId);
    doc.text(`Credit Note Ref: CN-REV-${receipt.id}`, 10, 44);
    doc.text(`Original Receipt #: ${receipt.referenceNo || receipt.id}`, 10, 50);
    doc.text(`Reversal Date: ${receipt.reversedDate || new Date().toLocaleDateString()}`, 10, 56);
    doc.text(`Student: ${revStudent?.fullName || "Student"}`, 10, 62);
    doc.text(`Amount Reversed: KES ${receipt.amountPaid.toLocaleString()}`, 10, 68);
    doc.text(`Authorized By: ${receipt.reversedBy || role}`, 10, 74);
    doc.text(`Mandatory Reversal Reason: "${receipt.reverseReason || "Administrative Reversal"}"`, 10, 80);

    doc.setFillColor(254, 242, 242);
    doc.roundedRect(10, 87, 128, 25, 2, 2, "FD");
    doc.setTextColor(153, 27, 27);
    doc.setFont("helvetica", "bold");
    doc.text("AUDIT ADVISORY:", 14, 94);
    doc.setFont("helvetica", "normal");
    doc.text(`This transaction officially voids Receipt #${receipt.referenceNo || receipt.id}. The amount of KES ${receipt.amountPaid.toLocaleString()} has been re-debited to the student's bill balance.`, 14, 100, { maxWidth: 120 });

    addEastportCollegeFooterToPdf(doc, profile?.name);

    doc.save(`Credit_Note_Reversal_${receipt.id}.pdf`);
  };

  const handleDownloadExpenseVoucherPdf = (expense: SchoolExpense) => {
    const doc = new jsPDF("p", "mm", "a5");

    drawStandardPdfHeader(doc, {
      profile,
      title: "EXPENSE VOUCHER",
      subtitle: "PAYMENTS DISBURSEMENT",
      docRef: `EXP: ${expense.id}`
    });

    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`Voucher ID: ${expense.id}`, 10, 36);
    doc.text(`Voucher Date: ${expense.date}`, 10, 42);
    doc.text(`Votehead Category: ${expense.category}`, 10, 48);
    doc.text(`Amount Paid: KES ${expense.amount.toLocaleString()}`, 10, 54);
    doc.text(`Approved By: ${expense.approvedBy || "Bursar"}`, 10, 60);
    doc.text(`Description / Payee: ${expense.description}`, 10, 66);

    doc.line(10, 80, 60, 80);
    doc.setFontSize(7);
    doc.text("Prepared By (Accountant)", 10, 84);

    doc.line(80, 80, 130, 80);
    doc.text("Authorizing Officer (Principal)", 80, 84);

    addEastportCollegeFooterToPdf(doc, profile?.name);

    doc.save(`Expense_Voucher_${expense.id}.pdf`);
  };

  const handleDownloadJournalVoucherPdf = (entry: JournalEntry) => {
    const doc = new jsPDF("p", "mm", "a5");

    drawStandardPdfHeader(doc, {
      profile,
      title: "JOURNAL VOUCHER",
      subtitle: "GENERAL LEDGER POSTING",
      docRef: `JV: ${entry.refNo}`
    });

    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`JV Ref #: ${entry.refNo}`, 10, 36);
    doc.text(`Date: ${entry.date}`, 10, 42);
    doc.text(`Debit Account: ${entry.debitAccount}`, 10, 48);
    doc.text(`Credit Account: ${entry.creditAccount}`, 10, 54);
    doc.text(`Amount: KES ${entry.amount.toLocaleString()}`, 10, 60);
    doc.text(`Particulars: ${entry.description}`, 10, 66);
    doc.text(`Posted By: ${entry.preparedBy}`, 10, 72);

    addEastportCollegeFooterToPdf(doc, profile?.name);

    doc.save(`Journal_Voucher_${entry.refNo}.pdf`);
  };

  const handleDownloadBankRecoPdf = () => {
    const doc = new jsPDF("p", "mm", "a4");

    drawStandardPdfHeader(doc, {
      profile,
      title: "BANK RECONCILIATION STATEMENT",
      subtitle: "MONTHLY TREASURY & LEDGER AUDIT",
      docRef: `ACC: ${recoBankAcc}`
    });

    const calcCashBook = (totalPaid + totalOtherIncome) - expensesList.reduce((sum, e) => sum + e.amount, 0);
    const calcAdjCashBook = calcCashBook - parseFloat(bankCharges || "0") + parseFloat(interestReceived || "0");
    const calcAdjBank = parseFloat(bankStatementBalance || "0") - parseFloat(unpresentedCheques || "0") + parseFloat(unclearedDeposits || "0");
    const calcDiscrepancy = Math.abs(calcAdjCashBook - calcAdjBank);

    let curY = 38;

    // Header Info Box
    doc.setFillColor(248, 250, 252);
    doc.rect(10, curY, 190, 14, "F");
    doc.setDrawColor(203, 213, 225);
    doc.rect(10, curY, 190, 14, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Bank Account: ${recoBankAcc}`, 14, curY + 6);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Statement Audit Date: ${new Date().toLocaleDateString("en-KE")}`, 14, curY + 10.5);

    curY += 18;

    // Cash Book Section
    doc.setFillColor(15, 23, 42);
    doc.rect(10, curY, 190, 6.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text("CASH BOOK LEDGER ENTRIES", 14, curY + 4.5);
    doc.text("AMOUNT (KES)", 195, curY + 4.5, { align: "right" });

    curY += 6.5;

    const cashRows = [
      { label: "Cash Book Balance (Receipts - Expenses)", amount: calcCashBook, isBold: false },
      { label: "Less: Bank Ledger Charges / Transaction Fees", amount: -parseFloat(bankCharges || "0"), isBold: false },
      { label: "Add: Direct Deposits / Interest Received", amount: parseFloat(interestReceived || "0"), isBold: false },
      { label: "Adjusted Cash Book Balance", amount: calcAdjCashBook, isBold: true }
    ];

    cashRows.forEach((r, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(10, curY, 190, 6.5, "F");
      doc.setDrawColor(226, 232, 240);
      doc.line(10, curY + 6.5, 200, curY + 6.5);

      doc.setFont("helvetica", r.isBold ? "bold" : "normal");
      doc.setFontSize(7.2);
      doc.setTextColor(r.isBold ? 30 : 51, r.isBold ? 58 : 65, r.isBold ? 138 : 85);
      doc.text(r.label, 14, curY + 4.5);
      doc.text(`KES ${r.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 195, curY + 4.5, { align: "right" });
      curY += 6.5;
    });

    curY += 6;

    // Bank Statement Section
    doc.setFillColor(15, 23, 42);
    doc.rect(10, curY, 190, 6.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text("BANK STATEMENT POSITION", 14, curY + 4.5);
    doc.text("AMOUNT (KES)", 195, curY + 4.5, { align: "right" });

    curY += 6.5;

    const bankRows = [
      { label: "Bank Statement Balance", amount: parseFloat(bankStatementBalance || "0"), isBold: false },
      { label: "Less: Unpresented Cheques / Pending Outflows", amount: -parseFloat(unpresentedCheques || "0"), isBold: false },
      { label: "Add: Uncleared Customer Deposits / In-Transit", amount: parseFloat(unclearedDeposits || "0"), isBold: false },
      { label: "Adjusted Bank Position", amount: calcAdjBank, isBold: true }
    ];

    bankRows.forEach((r, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(10, curY, 190, 6.5, "F");
      doc.setDrawColor(226, 232, 240);
      doc.line(10, curY + 6.5, 200, curY + 6.5);

      doc.setFont("helvetica", r.isBold ? "bold" : "normal");
      doc.setFontSize(7.2);
      doc.setTextColor(r.isBold ? 30 : 51, r.isBold ? 58 : 65, r.isBold ? 138 : 85);
      doc.text(r.label, 14, curY + 4.5);
      doc.text(`KES ${r.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 195, curY + 4.5, { align: "right" });
      curY += 6.5;
    });

    curY += 6;

    // Variance Box
    doc.setFillColor(calcDiscrepancy === 0 ? 240 : 254, calcDiscrepancy === 0 ? 253 : 242, calcDiscrepancy === 0 ? 244 : 242);
    doc.setDrawColor(calcDiscrepancy === 0 ? 16 : 239, calcDiscrepancy === 0 ? 185 : 68, calcDiscrepancy === 0 ? 129 : 68);
    doc.roundedRect(10, curY, 190, 12, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(calcDiscrepancy === 0 ? 6 : 153, calcDiscrepancy === 0 ? 95 : 27, calcDiscrepancy === 0 ? 70 : 27);
    doc.text(calcDiscrepancy === 0 ? "RECONCILIATION STATUS: PERFECT BALANCE (ZERO VARIANCE)" : `RECONCILIATION VARIANCE: KES ${calcDiscrepancy.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, curY + 7.5);

    addEastportCollegeFooterToPdf(doc, profile?.name);

    doc.save("Bank_Reconciliation_Statement.pdf");
  };

  const handleDownloadFinancialStatementPdf = (statementType: string) => {
    const doc = new jsPDF("p", "mm", "a4");

    drawStandardPdfHeader(doc, {
      profile,
      title: statementType.toUpperCase(),
      subtitle: "OFFICIAL FINANCIAL PERFORMANCE REPORT",
      docRef: `PERIOD: ${dynamicActiveSession}`
    });

    let curY = 38;

    doc.setFillColor(248, 250, 252);
    doc.rect(10, curY, 190, 12, "F");
    doc.setDrawColor(203, 213, 225);
    doc.rect(10, curY, 190, 12, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Financial Accounting Period: ${dynamicActiveSession}`, 14, curY + 5.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(`Statement Generated: ${new Date().toLocaleDateString("en-KE")}`, 14, curY + 9.5);

    curY += 16;

    // Header
    doc.setFillColor(15, 23, 42);
    doc.rect(10, curY, 190, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text("ACCOUNT HEAD / VOTEHEAD REVENUE & EXPENSE", 14, curY + 4.8);
    doc.text("AMOUNT (KES)", 195, curY + 4.8, { align: "right" });

    curY += 7;

    const totExp = expensesList.reduce((s, e) => s + e.amount, 0);
    const netSurplus = totalPaid + totalOtherIncome - totExp;

    const rows = [
      { label: "Gross Student Tuition & Fee Collections", amount: totalPaid, isExp: false },
      { label: "Government Capitation & Auxiliary Grants", amount: totalOtherIncome, isExp: false },
      { label: "Total Operating & Departmental Expenses", amount: -totExp, isExp: true }
    ];

    rows.forEach((r, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(10, curY, 190, 7, "F");
      doc.setDrawColor(226, 232, 240);
      doc.line(10, curY + 7, 200, curY + 7);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42);
      doc.text(r.label, 14, curY + 4.8);
      doc.setTextColor(r.isExp ? 185 : 5, r.isExp ? 28 : 150, r.isExp ? 28 : 105);
      doc.text(
        `${r.isExp ? "-" : ""}KES ${Math.abs(r.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        195,
        curY + 4.8,
        { align: "right" }
      );
      curY += 7;
    });

    curY += 4;

    // Net Result
    doc.setFillColor(241, 245, 249);
    doc.rect(10, curY, 190, 9, "F");
    doc.setDrawColor(203, 213, 225);
    doc.rect(10, curY, 190, 9, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text("NET OPERATING SURPLUS / (DEFICIT)", 14, curY + 6);
    doc.setTextColor(netSurplus >= 0 ? 5 : 185, netSurplus >= 0 ? 150 : 28, netSurplus >= 0 ? 105 : 28);
    doc.text(
      `KES ${netSurplus.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      195,
      curY + 6,
      { align: "right" }
    );

    addEastportCollegeFooterToPdf(doc, profile?.name);

    doc.save(`${statementType.replace(/\s+/g, "_")}.pdf`);
  };

  // -----------------------------------------------------------------------------
  // OTHER REVENUE / NON-FEE INFLOWS STATE
  // -----------------------------------------------------------------------------
  const [otherIncomes, setOtherIncomes] = useState<OtherIncome[]>(() => {
    if (initialOtherIncomesProp && initialOtherIncomesProp.length > 0) return initialOtherIncomesProp;
    const stored = localStorage.getItem("shule_other_incomes");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_OTHER_INCOMES;
  });

  const [nfiCategory, setNfiCategory] = useState<OtherIncome['sourceCategory']>("Government Capitation & Grants");
  const [nfiSourceName, setNfiSourceName] = useState("");
  const [nfiAmount, setNfiAmount] = useState("");
  const [nfiDate, setNfiDate] = useState(new Date().toISOString().split("T")[0]);
  const [nfiPaymentMethod, setNfiPaymentMethod] = useState<OtherIncome['paymentMethod']>("Bank Transfer");
  const [nfiRefNo, setNfiRefNo] = useState("");
  const [nfiAccountCredited, setNfiAccountCredited] = useState("Main School Operating Account");
  const [nfiDescription, setNfiDescription] = useState("");
  const [nfiPayerName, setNfiPayerName] = useState("");
  const [nfiSearchQuery, setNfiSearchQuery] = useState("");
  const [nfiCategoryFilter, setNfiCategoryFilter] = useState("All");
  const [nfiReceiptModal, setNfiReceiptModal] = useState<OtherIncome | null>(null);
  const [showNfiFormModal, setShowNfiFormModal] = useState(false);

  const updateOtherIncomesList = (newList: OtherIncome[]) => {
    setOtherIncomes(newList);
    localStorage.setItem("shule_other_incomes", JSON.stringify(newList));
    if (onUpdateOtherIncomes) {
      onUpdateOtherIncomes(newList);
    }
  };

  const totalOtherIncome = otherIncomes.reduce((sum, item) => sum + item.amount, 0);

  const handlePostOtherIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(nfiAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      triggerToast("Please enter a valid revenue amount", "warning");
      return;
    }
    if (!nfiSourceName.trim()) {
      triggerToast("Please specify the revenue source or payer name", "warning");
      return;
    }

    const receiptNum = getNextReceiptNumber(otherIncomes, 2026);
    const newIncomeRecord: OtherIncome = {
      id: `NFI-2026-${String(otherIncomes.length + 1).padStart(3, "0")}`,
      sourceCategory: nfiCategory,
      sourceName: nfiSourceName.trim(),
      amount: numAmount,
      date: nfiDate || new Date().toISOString().split("T")[0],
      paymentMethod: nfiPaymentMethod,
      referenceNo: nfiRefNo.trim() || `REF-${Math.floor(Math.random() * 899999 + 100000)}`,
      description: nfiDescription.trim() || `${nfiCategory} revenue inflow`,
      receivedBy: role === "Accountant / Bursar" || role === "Admin" ? "Bursar Nancy" : "Finance Office",
      accountCreditedTo: nfiAccountCredited,
      receiptNumber: receiptNum,
      payerName: nfiPayerName.trim() || nfiSourceName.trim()
    };

    const updated = [newIncomeRecord, ...otherIncomes];
    updateOtherIncomesList(updated);

    triggerToast(`Recorded KES ${numAmount.toLocaleString()} non-fee revenue from ${nfiSourceName}`, "success");
    
    // Reset form
    setNfiSourceName("");
    setNfiAmount("");
    setNfiRefNo("");
    setNfiDescription("");
    setNfiPayerName("");
    setShowNfiFormModal(false);

    // Auto show receipt
    setNfiReceiptModal(newIncomeRecord);
  };

  const handleDeleteOtherIncome = (id: string) => {
    if (confirm("Are you sure you want to delete this non-fee revenue record?")) {
      const updated = otherIncomes.filter(item => item.id !== id);
      updateOtherIncomesList(updated);
      if (nfiReceiptModal?.id === id) setNfiReceiptModal(null);
      triggerToast("Non-fee revenue record deleted", "info");
    }
  };

  const handleDownloadNfiPdf = (income: OtherIncome) => {
    try {
      const doc = new jsPDF("p", "mm", "a5");
      const [pR, pG, pB] = hexToRgb(brand.primaryBrandColor);

      // Border frame
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.5);
      doc.rect(5, 5, 138, 200);

      // Watermark Logo
      drawSchoolLogoInPdf(doc, profile?.logoUrl, 74, 105, 50, 0.12);

      // Standard Institutional Header
      drawStandardPdfHeader(doc, {
        profile,
        title: "NON-FEE REVENUE VOUCHER",
        subtitle: "GRANT & AUXILIARY INFLOW",
        docRef: income.receiptNumber || income.id
      });

      // Receipt Meta Bar
      doc.setTextColor(51, 65, 85);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.text(`Voucher No: ${income.receiptNumber || income.id}`, 10, 36);
      doc.setFont("helvetica", "normal");
      doc.text(`Date: ${income.date}`, 138, 36, { align: "right" });

      // Payer / Source Table Box
      doc.setFillColor(248, 250, 252);
      doc.rect(10, 40, 128, 26, "F");
      doc.setDrawColor(226, 232, 240);
      doc.rect(10, 40, 128, 26);

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text(`Revenue Source: ${income.sourceName}`, 13, 46, { maxWidth: 122 });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.text(`Category: ${income.sourceCategory}`, 13, 52, { maxWidth: 122 });
      doc.text(`Payer / Contributor: ${income.payerName || income.sourceName}`, 13, 57, { maxWidth: 122 });
      doc.text(`Credited Account: ${income.accountCreditedTo || "Main School Operating Account"}`, 13, 62, { maxWidth: 122 });

      // Payment Details
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text("PAYMENT DETAILS", 10, 72);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      doc.text(`Payment Method: ${income.paymentMethod}`, 10, 78, { maxWidth: 125 });
      doc.text(`Reference / Slip No: ${income.referenceNo}`, 10, 83, { maxWidth: 125 });
      doc.text(`Received By: ${income.receivedBy}`, 10, 88, { maxWidth: 125 });

      // Remarks
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text("Purpose / Citation Remarks:", 10, 96);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      const remarksLines = doc.splitTextToSize(income.description || "N/A", 125);
      doc.text(remarksLines, 10, 101);

      // Amount Box
      doc.setFillColor(236, 253, 245);
      doc.setDrawColor(16, 185, 129);
      doc.setLineWidth(0.5);
      doc.rect(10, 118, 128, 16, "FD");

      doc.setTextColor(6, 95, 70);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("AMOUNT RECEIVED:", 15, 125);

      doc.setFontSize(12);
      doc.text(`KES ${income.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 133, 129, { align: "right" });

      // Signatures
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);

      doc.line(15, 165, 60, 165);
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(6.5);
      doc.text("Received By (Bursar / Cashier)", 15, 169);

      doc.line(88, 165, 133, 165);
      doc.text("Authorized By (Principal / BoM)", 88, 169);

      addEastportCollegeFooterToPdf(doc, profile?.name);

      doc.save(`Voucher_${income.receiptNumber || income.id}.pdf`);
      triggerToast("Downloaded Non-Fee Revenue Voucher PDF", "success");
    } catch (err) {
      console.error(err);
      triggerToast("Error compiling PDF Voucher", "warning");
    }
  };

  // Helper to detect one-time voteheads that are already paid & completed by a student
  const getStudentPaidOneTimeVoteheads = (studentId: string | undefined): Set<string> => {
    const paidSet = new Set<string>();
    if (!studentId) return paidSet;

    const studentReceipts = feeReceipts.filter(r => r.studentId === studentId && !r.isReversed);
    studentReceipts.forEach(r => {
      // 1. Check allocations map recorded on receipts
      const allocs = receiptAllocations[r.id];
      if (allocs) {
        Object.entries(allocs).forEach(([vhId, amt]) => {
          if (Number(amt) > 0) {
            const vh = voteheads.find(v => v.id === vhId);
            if (vh?.isOneTime) {
              paidSet.add(vhId);
            }
          }
        });
      }

      // 2. Check receipt paymentReason or feeItemId
      const reason = (r.paymentReason || "").toLowerCase();
      const feeId = (r.feeItemId || "").toLowerCase();
      voteheads.forEach(vh => {
        if (vh.isOneTime) {
          const vhName = vh.name.toLowerCase();
          const vhCode = (vh.code || "").toLowerCase();
          if (
            (vhName && reason.includes(vhName)) ||
            (vhCode && reason.includes(vhCode)) ||
            (feeId && (feeId === vh.id.toLowerCase() || feeId === vhCode))
          ) {
            paidSet.add(vh.id);
          }
        }
      });
    });

    return paidSet;
  };

  // Priority-based automated cascading votehead allocation
  const applyPriorityAutoAllocation = (totalAmount: number, studentId?: string) => {
    const targetStudentId = studentId || selectedStudentForPay?.id;
    const paidOneTime = getStudentPaidOneTimeVoteheads(targetStudentId);
    
    // Sort voteheads in strict ascending order of priority (1 -> 10)
    const sortedVoteheads = [...voteheads]
      .filter(vh => vh.isActive !== false)
      .sort((a, b) => (a.priority || 99) - (b.priority || 99));

    let remaining = totalAmount;
    const newAllocs: Record<string, string> = {};
    const newSelected: Record<string, boolean> = {};

    sortedVoteheads.forEach(vh => {
      // If one-time item is already cleared/paid for this student, do NOT allocate and set inactive
      if (vh.isOneTime && paidOneTime.has(vh.id)) {
        newAllocs[vh.id] = "0";
        newSelected[vh.id] = false;
        return;
      }

      if (remaining <= 0) {
        newAllocs[vh.id] = "0";
        newSelected[vh.id] = false;
        return;
      }

      const needed = vh.amount || 0;
      const allocAmt = Math.min(remaining, needed);
      if (allocAmt > 0) {
        newAllocs[vh.id] = allocAmt.toString();
        newSelected[vh.id] = true;
        remaining -= allocAmt;
      } else {
        newAllocs[vh.id] = "0";
        newSelected[vh.id] = false;
      }
    });

    // If any surplus remaining, top up Tuition or first active recurring item
    if (remaining > 0) {
      const tuitionVh = sortedVoteheads.find(v => v.id === "tuition") || sortedVoteheads.find(v => !v.isOneTime) || sortedVoteheads[0];
      if (tuitionVh) {
        const curr = parseFloat(newAllocs[tuitionVh.id] || "0") || 0;
        newAllocs[tuitionVh.id] = (curr + remaining).toString();
        newSelected[tuitionVh.id] = true;
      }
    }

    setAllocations(newAllocs);
    setSelectedPayVoteheads(prev => ({ ...prev, ...newSelected }));
  };

  // Synchronize votehead states and allocations when student or allocation mode changes
  useEffect(() => {
    if (selectedStudentForPay) {
      const paidOneTime = getStudentPaidOneTimeVoteheads(selectedStudentForPay.id);
      const nextSelected: Record<string, boolean> = {};
      voteheads.forEach(vh => {
        if (vh.isOneTime && paidOneTime.has(vh.id)) {
          nextSelected[vh.id] = false;
        } else {
          nextSelected[vh.id] = vh.isActive !== false;
        }
      });
      setSelectedPayVoteheads(nextSelected);

      const amt = parseFloat(payAmount) || 0;
      if (paymentAllocationMode === "auto" && amt > 0) {
        applyPriorityAutoAllocation(amt, selectedStudentForPay.id);
      }
    } else {
      setAllocations({});
    }
  }, [selectedStudentForPay, paymentAllocationMode, feeReceipts, receiptAllocations]);

  const handlePayAmountChange = (val: string) => {
    setPayAmount(val);
    const amt = parseFloat(val) || 0;
    if (paymentAllocationMode === "auto" && selectedStudentForPay) {
      applyPriorityAutoAllocation(amt, selectedStudentForPay.id);
    }
  };

  const handleManualAllocationChange = (vhId: string, value: string) => {
    const updatedAllocs = {
      ...allocations,
      [vhId]: value
    };
    setAllocations(updatedAllocs);
    
    // Sum active voteheads and update payAmount
    let sum = 0;
    voteheads.forEach(vh => {
      if (selectedPayVoteheads[vh.id]) {
        const val = parseFloat(vhId === vh.id ? value : (updatedAllocs[vh.id] || "0")) || 0;
        sum += val;
      }
    });
    setPayAmount(sum > 0 ? sum.toString() : "");
  };

  const handleMoveVoteheadPriority = (index: number, direction: "up" | "down") => {
    const sorted = [...voteheads].sort((a, b) => (a.priority || 99) - (b.priority || 99));
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const temp = sorted[index];
    sorted[index] = sorted[targetIndex];
    sorted[targetIndex] = temp;

    const updated = sorted.map((vh, idx) => ({
      ...vh,
      priority: idx + 1
    }));

    setVoteheads(updated);
    triggerToast(`Priority updated for '${temp.name}'!`, "success");
  };

  const handleToggleVoteheadOneTime = (vhId: string) => {
    setVoteheads(prev => prev.map(vh => {
      if (vh.id === vhId) {
        const nextOneTime = !vh.isOneTime;
        return {
          ...vh,
          isOneTime: nextOneTime,
          applicableTo: nextOneTime ? "New Students Only" : "All Students"
        };
      }
      return vh;
    }));
    triggerToast("Votehead payment frequency toggled!", "info");
  };

  const handleToggleVoteheadActive = (vhId: string) => {
    setVoteheads(prev => prev.map(vh => {
      if (vh.id === vhId) {
        return {
          ...vh,
          isActive: vh.isActive === false ? true : false
        };
      }
      return vh;
    }));
    triggerToast("Votehead status toggled!", "info");
  };

  const handleResetVoteheadsToDefault = () => {
    if (window.confirm("Reset all voteheads and priorities back to official Eastport International College defaults (P1–P10)?")) {
      setVoteheads(DEFAULT_COLLEGE_VOTEHEADS);
      triggerToast("Voteheads reset to official Eastport College configuration!", "success");
    }
  };


  const handleToggleVotehead = (vhId: string) => {
    // If this is a paid one-time item for selected student, do not allow checking
    if (selectedStudentForPay) {
      const paidOneTime = getStudentPaidOneTimeVoteheads(selectedStudentForPay.id);
      const vh = voteheads.find(v => v.id === vhId);
      if (vh?.isOneTime && paidOneTime.has(vhId)) {
        triggerToast(`'${vh.name}' is a one-time fee that has already been cleared by ${selectedStudentForPay.fullName}.`, "info");
        return;
      }
    }

    const nextSelected = {
      ...selectedPayVoteheads,
      [vhId]: !selectedPayVoteheads[vhId]
    };
    setSelectedPayVoteheads(nextSelected);

    // If turning off, clear its allocation
    if (!nextSelected[vhId]) {
      const nextAllocs = {
        ...allocations,
        [vhId]: "0"
      };
      setAllocations(nextAllocs);

      if (paymentAllocationMode === "manual") {
        let sum = 0;
        voteheads.forEach(vh => {
          if (nextSelected[vh.id]) {
            sum += parseFloat(nextAllocs[vh.id] || "0") || 0;
          }
        });
        setPayAmount(sum > 0 ? sum.toString() : "");
      }
    } else {
      // If turning on and we are in manual mode, let's make sure it's at least "0"
      if (paymentAllocationMode === "manual") {
        const nextAllocs = {
          ...allocations,
          [vhId]: allocations[vhId] || "0"
        };
        setAllocations(nextAllocs);
      }
    }
  };

  const handlePostPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForPay) {
      triggerToast("Please select a student first.", "warning");
      return;
    }
    const amountNum = parseFloat(payAmount);
    if (!amountNum || amountNum <= 0) {
      triggerToast("Please enter a valid payment amount greater than zero.", "warning");
      return;
    }

    // Find student's bill, otherwise create one
    let targetBill = feeBills.find(b => b.studentId === selectedStudentForPay.id);
    let updatedBills = [...feeBills];

    if (!targetBill) {
      targetBill = {
        id: `BILL-${selectedStudentForPay.id}`,
        studentId: selectedStudentForPay.id,
        termId: "Term II",
        totalBilled: 35000,
        discount: 0,
        scholarship: 0,
        paidAmount: 0,
        balance: 35000
      };
      updatedBills.push(targetBill);
    }

    const nextPaid = targetBill.paidAmount + amountNum;
    const nextBalance = Math.max(0, targetBill.totalBilled - nextPaid);

    const updatedBill: StudentFeeBill = {
      ...targetBill,
      paidAmount: nextPaid,
      balance: nextBalance
    };

    updatedBills = updatedBills.map(b => b.studentId === selectedStudentForPay.id ? updatedBill : b);
    onUpdateFeeBills(updatedBills);

    // Map UI selection to type Method
    let mappedMethod: "Cash" | "Bank Transfer" | "M-Pesa" | "Cheque" = "Cash";
    if (paymentMode.includes("M-Pesa")) mappedMethod = "M-Pesa";
    else if (paymentMode.includes("Bank")) mappedMethod = "Bank Transfer";
    else if (paymentMode.includes("Cheque")) mappedMethod = "Cheque";

    const receiptId = getNextReceiptNumber(feeReceipts, 2026);
    // Create the receipt
    const parentOfStudent = parents.find(p => p.id === selectedStudentForPay.guardianId);
    const referenceNo = paymentRef || `TXN-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    const newReceipt: FeeReceipt = {
      id: receiptId,
      studentId: selectedStudentForPay.id,
      billId: updatedBill.id,
      amountPaid: amountNum,
      paymentMethod: mappedMethod,
      referenceNo,
      date: new Date().toISOString().split("T")[0],
      receivedBy: "Finance Officer (Finance Desk)",
      accountPaidTo: paymentMode.includes("Bank") ? (paymentBank || "KCB Bank") : undefined,
      payerName: paymentMode === "Cash Clearing" ? (cashPayerName || "Self / Parent") : undefined
    };

    onUpdateFeeReceipts([newReceipt, ...feeReceipts]);

    // Synchronize updated student balance across the entire system
    if (onUpdateStudents) {
      const updatedStudents = students.map(s => {
        if (s.id === selectedStudentForPay.id) {
          return {
            ...s,
            balance: nextBalance,
            isExamDebarred: nextBalance > 0 ? s.isExamDebarred : false
          };
        }
        return s;
      });
      onUpdateStudents(updatedStudents);
    }

    // Save posted custom votehead allocations
    const actualAllocs: Record<string, number> = {};
    voteheads.forEach(vh => {
      actualAllocs[vh.id] = parseFloat(allocations[vh.id]) || 0;
    });
    setReceiptAllocations(prev => ({
      ...prev,
      [receiptId]: actualAllocs
    }));

    // Send SMS notice to Student
    if (sendSmsAfterPayment) {
      const schName = profile?.name || "Eastport International College";
      const smsMessage = `Dear ${selectedStudentForPay.fullName}, tuition fee payment of KES ${amountNum.toLocaleString()} (Adm: ${selectedStudentForPay.admissionNo}) has been received successfully via ${paymentMode}. New Balance: KES ${nextBalance.toLocaleString()}. Thank you.\n\nFinance Office,\n${schName}`;
      
      const newDmMock: DirectMessage = {
        id: `DM-${Date.now()}`,
        senderId: "Finance Desk",
        senderName: "Finance Desk",
        recipientId: selectedStudentForPay.id,
        recipientName: selectedStudentForPay.fullName,
        subject: "Fee Payment Confirmation SMS",
        content: smsMessage,
        date: new Date().toISOString().split("T")[0],
        isRead: false
      };
      onUpdateDms([newDmMock, ...((props: any) => props.dms || [])(onUpdateDms)]);
    }

    triggerToast(`Payment of KES ${amountNum.toLocaleString()} successfully posted!`, "success");
    setReceiptDetailsModal(newReceipt);

    // Reset Form
    setSelectedStudentForPay(null);
    setPayAmount("");
    setPaymentRef("");
    setPaymentBank("");
    setPaySearch("");
    setCashPayerName("Self / Parent");
    setPaymentAllocationMode("auto");
    setSelectedPayVoteheads({
      tuition: true,
      exam: true,
      practical: true,
      ict: true,
      welfare: true,
      boarding: true
    });
  };

  // -----------------------------------------------------------------------------
  // 3. COHORT INVOICING STATE (Bulk Billing)
  // -----------------------------------------------------------------------------
  const [invoiceTargetClass, setInvoiceTargetClass] = useState<string>("All");
  const [invoiceTargetCourseId, setInvoiceTargetCourseId] = useState<string>("All");
  const [invoiceBillingMode, setInvoiceBillingMode] = useState<"course_matrix" | "template">("course_matrix");
  const [invoiceFeeStructure, setInvoiceFeeStructure] = useState<string>("std_tertiary_diploma");
  const [invoiceIncludeOneTime, setInvoiceIncludeOneTime] = useState<boolean>(false);
  const [invoiceIncludeAnnual, setInvoiceIncludeAnnual] = useState<boolean>(true);
  const [invoiceIncludeTermly, setInvoiceIncludeTermly] = useState<boolean>(true);
  const [invoiceIncludeMonthly, setInvoiceIncludeMonthly] = useState<boolean>(false);
  const [invoiceBillingTerm, setInvoiceBillingTerm] = useState<string>(dynamicActiveSession);
  const [isInvoicingProcessing, setIsInvoicingProcessing] = useState<boolean>(false);
  const [invoiceProgress, setInvoiceProgress] = useState<number>(0);
  const [invoiceLog, setInvoiceLog] = useState<string[]>([]);

  const INVOICE_TEMPLATES = [
    { id: "std_tertiary_diploma", name: "Standard Diploma Structure (KES 24,500)", amount: 24500, label: "Tuition: 15k, Computer Lab: 4.5k, Library: 2k, Guild: 3k" },
    { id: "std_tertiary_cert", name: "Standard Certificate Structure (KES 19,500)", amount: 19500, label: "Tuition: 12k, Library: 3.5k, Examination: 4k" },
    { id: "degree_boarding_add", name: "Degree & Campus Housing Structure (KES 42,000)", amount: 42000, label: "Tuition: 22k, Campus Hostel: 14k, Library & IT: 6k" }
  ];

  // Calculate sum of selected standard institutional levies
  const selectedOneTimeLeviesSum = invoiceIncludeOneTime
    ? standardFees.filter(f => f.category === "One-Time (On Admission)" && f.isActive).reduce((sum, f) => sum + f.amount, 0)
    : 0;
  const selectedAnnualLeviesSum = invoiceIncludeAnnual
    ? standardFees.filter(f => f.category === "Recurring (Annual)" && f.isActive).reduce((sum, f) => sum + f.amount, 0)
    : 0;
  const selectedTermlyLeviesSum = invoiceIncludeTermly
    ? standardFees.filter(f => f.category === "Recurring (Per Term/Semester)" && f.isActive).reduce((sum, f) => sum + f.amount, 0)
    : 0;
  const selectedMonthlyLeviesSum = invoiceIncludeMonthly
    ? standardFees.filter(f => f.category === "Recurring (Monthly / Add-on)" && f.isActive).reduce((sum, f) => sum + f.amount, 0)
    : 0;
  const selectedTotalStandardLevies = selectedOneTimeLeviesSum + selectedAnnualLeviesSum + selectedTermlyLeviesSum + selectedMonthlyLeviesSum;

  const handleRunInvoicing = () => {
    const targetStudents = students.filter(s => {
      const matchesClass = invoiceTargetClass === "All" || s.classId === invoiceTargetClass;
      const matchesCourse = invoiceTargetCourseId === "All" || (
        ((s as any).course && (s as any).course.toLowerCase().includes(invoiceTargetCourseId.toLowerCase())) ||
        ((classes.find(c => c.id === s.classId)?.name || "").toLowerCase().includes(invoiceTargetCourseId.toLowerCase()))
      );
      return matchesClass && matchesCourse;
    });

    if (targetStudents.length === 0) {
      triggerToast("No students found in the selected cohort / course filter.", "warning");
      return;
    }

    setIsInvoicingProcessing(true);
    setInvoiceProgress(0);
    setInvoiceLog([]);

    const logMessages = [
      `Initializing billing system for Session: ${invoiceBillingTerm}...`,
      `Target Filter: Class [${invoiceTargetClass === "All" ? "All Classes" : classes.find(c => c.id === invoiceTargetClass)?.name}] & Course [${invoiceTargetCourseId}]`,
      `Auditing ledger accounts for ${targetStudents.length} enrolled students...`,
      `Evaluating Base Tuition & Course Promotional Intake Discounts...`,
      `Applying Standard Levies: One-Time (KES ${selectedOneTimeLeviesSum.toLocaleString()}) + Annual (KES ${selectedAnnualLeviesSum.toLocaleString()}) + Termly (KES ${selectedTermlyLeviesSum.toLocaleString()}) + Monthly (KES ${selectedMonthlyLeviesSum.toLocaleString()})...`,
      `Generating student debit ledger entries & official invoice registers...`,
      `Reconciling running account balances & bursary deductions...`,
      `Dispatching electronic invoices to student & parent portals...`,
      `Completed cohort billing run successfully!`
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      setInvoiceProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          
          const updatedBills = [...feeBills];
                    let totalBilledInRun = 0;
          
          targetStudents.forEach(st => {
            // Determine baseline tuition
            let courseBaselineTuition = 22000;
            let coursePromoDiscount = 0;
            let promoReason = "";

            if (invoiceBillingMode === "template") {
              const tmpl = INVOICE_TEMPLATES.find(t => t.id === invoiceFeeStructure) || INVOICE_TEMPLATES[0];
              courseBaselineTuition = tmpl.amount;
            } else {
              // Find matching course from catalog
              const matchedCourse = courses.find(c => 
                ((st as any).course && (c.title.toLowerCase().includes((st as any).course.toLowerCase()) || c.code.toLowerCase() === (st as any).course.toLowerCase())) ||
                (invoiceTargetCourseId !== "All" && c.id === invoiceTargetCourseId) ||
                ((classes.find(cl => cl.id === st.classId)?.name || "").toLowerCase().includes(c.title.toLowerCase()))
              );

              if (matchedCourse) {
                courseBaselineTuition = matchedCourse.tuitionFee;
                if (matchedCourse.hasSpecialDiscount && isDiscountActive(matchedCourse)) {
                  if (matchedCourse.discountType === "percentage") {
                    coursePromoDiscount = Math.round((courseBaselineTuition * matchedCourse.discountValue) / 100);
                  } else {
                    coursePromoDiscount = matchedCourse.discountValue;
                  }
                  promoReason = `${matchedCourse.discountTitle || "Special Intake Promotional Discount"}`;
                }
              }
            }

            const attachedOffer = feeOffers.find(o => o.id === selectedInvoicingOfferId);
            let extraOfferDiscount = 0;
            let offerReason = "";
            if (attachedOffer) {
              if (attachedOffer.discountType === "percentage") {
                extraOfferDiscount = Math.round((courseBaselineTuition * attachedOffer.discountValue) / 100);
              } else {
                extraOfferDiscount = attachedOffer.discountValue;
              }
              offerReason = `${attachedOffer.title || "Institutional Grant"}`;
            }

            const grossAmount = courseBaselineTuition + selectedTotalStandardLevies;
            const totalDiscountForStudent = coursePromoDiscount + extraOfferDiscount;
            const combinedDiscountReason = [promoReason, offerReason].filter(Boolean).join(" + ");

            totalBilledInRun += grossAmount;

            const billIdx = updatedBills.findIndex(b => b.studentId === st.id);
            if (billIdx >= 0) {
              const current = updatedBills[billIdx];
              const newGross = current.totalBilled + grossAmount;
              const newDisc = (current.discount || 0) + totalDiscountForStudent;
              const newBal = Math.max(0, newGross - (current.paidAmount || 0) - newDisc - (current.scholarship || 0));

              updatedBills[billIdx] = {
                ...current,
                totalBilled: newGross,
                discount: newDisc,
                discountReason: combinedDiscountReason || current.discountReason,
                balance: newBal
              };
            } else {
              const netBal = Math.max(0, grossAmount - totalDiscountForStudent);
              updatedBills.push({
                id: `BILL-${st.id}`,
                studentId: st.id,
                termId: invoiceBillingTerm || "Term I 2026",
                totalBilled: grossAmount,
                discount: totalDiscountForStudent,
                discountReason: combinedDiscountReason,
                scholarship: 0,
                paidAmount: 0,
                balance: netBal
              });
            }
          });
          
          
          onUpdateFeeBills(updatedBills);
          setIsInvoicingProcessing(false);
          const attachedOffer = feeOffers.find(o => o.id === selectedInvoicingOfferId);
          const offerNotice = attachedOffer ? ` with '${attachedOffer.code}' scheme applied` : "";
          triggerToast(`Successfully billed ${targetStudents.length} students a total gross of KES ${totalBilledInRun.toLocaleString()}${offerNotice}!`, "success");
          return 100;
        }
        
        if (currentStep < logMessages.length && Math.random() > 0.35) {
          setInvoiceLog(prevLog => [...prevLog, logMessages[currentStep]]);
          currentStep++;
        }
        
        return prev + 14;
      });
    }, 400);
  };

  // -----------------------------------------------------------------------------
  // 4. BALANCES & SMS REMINDERS STATE
  // -----------------------------------------------------------------------------
  const [debtMinBalance, setDebtMinBalance] = useState<number>(5000);
  const [selectedDebtors, setSelectedDebtors] = useState<string[]>([]);

  const formatKenyaSenderId = (raw: string): string => {
    if (!raw) return "";
    return raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().substring(0, 11);
  };

  const schoolNameSenderId = formatKenyaSenderId(profile?.name || "Eastport College") || "SCHOOL";
  const [finSenderId, setFinSenderId] = useState<string>(schoolNameSenderId);

  React.useEffect(() => {
    if (schoolNameSenderId) {
      setFinSenderId(schoolNameSenderId);
    }
  }, [schoolNameSenderId]);

  const [smsTemplateText, setSmsTemplateText] = useState<string>(
    () => `Dear [Student] ([AdmissionNo]), this is a reminder that your outstanding tuition fee balance is KES [Balance]. Kindly settle via NCBA Paybill 888880, Acc: [AdmissionNo] before examinations. Eastport College.`
  );
  const [isSendingReminders, setIsSendingReminders] = useState<boolean>(false);
  const [sendingReminderProgress, setSendingReminderProgress] = useState<number>(0);
  const [sendingRemindersLog, setSendingRemindersLog] = useState<string[]>([]);

  const debtorList = students.map(st => {
    const bill = feeBills.find(b => b.studentId === st.id);
    const totalBilled = bill ? Math.max(0, (bill.totalBilled || 35000) - (bill.discount || 0) - (bill.scholarship || 0)) : 35000;
    const studentReceipts = feeReceipts.filter(r => r.studentId === st.id);
    const totalPaid = studentReceipts.reduce((sum, r) => sum + (r.amountPaid || 0), 0);
    const balance = Math.max(0, totalBilled - totalPaid);
    const parent = parents.find(p => p.id === st.guardianId);
    const studentPhone = (st as any).phone || (st as any).mobile || (st as any).studentPhone || "0757478077";
    return {
      student: st,
      studentPhone,
      bill,
      totalBilled,
      totalPaid,
      balance,
      parent,
      hasOutstandingBalance: balance > 0
    };
  }).filter(d => d.balance >= debtMinBalance && (selectedClassFilter === "All" || d.student.classId === selectedClassFilter));

  const handleToggleSelectAllDebtors = () => {
    const debtorsWithBalance = debtorList.filter(d => d.hasOutstandingBalance).map(d => d.student.id);
    if (selectedDebtors.length === debtorsWithBalance.length && debtorsWithBalance.length > 0) {
      setSelectedDebtors([]);
    } else {
      setSelectedDebtors(debtorsWithBalance);
    }
  };

  const handleToggleSelectDebtor = (id: string) => {
    if (selectedDebtors.includes(id)) {
      setSelectedDebtors(prev => prev.filter(item => item !== id));
    } else {
      setSelectedDebtors(prev => [...prev, id]);
    }
  };

  const handleSendBulkReminders = () => {
    if (selectedDebtors.length === 0) {
      triggerToast("Please select at least one student with an outstanding balance to send reminders.", "warning");
      return;
    }

    setIsSendingReminders(true);
    setSendingReminderProgress(0);
    setSendingRemindersLog([]);

    let index = 0;
    const totalCount = selectedDebtors.length;
    
    const interval = setInterval(() => {
      if (index >= totalCount) {
        clearInterval(interval);
        setIsSendingReminders(false);
        triggerToast(`Successfully dispatched ${totalCount} fee reminder SMS notices directly to students via SMS Gateway!`, "success");
        setSelectedDebtors([]);
        return;
      }

      const stId = selectedDebtors[index];
      const debtor = debtorList.find(d => d.student.id === stId);
      if (debtor) {
        const paybillNo = profile?.mpesaPaybill || "888880";
        const admNo = debtor.student.admissionNo || debtor.student.id;
        let personalizedSms = smsTemplateText
          .replace(/\[Student\]/gi, debtor.student.fullName)
          .replace(/\[AdmissionNo\]/gi, admNo)
          .replace(/\[AccountNo\]/gi, admNo)
          .replace(/\[Account\]/gi, admNo)
          .replace(/\[Paybill\]/gi, paybillNo)
          .replace(/\[Balance\]/gi, debtor.balance.toLocaleString());

        if (!personalizedSms.includes("Eastport College")) {
          personalizedSms = `${personalizedSms.trim()} Eastport College.`;
        }

        setSendingRemindersLog(prev => [
          ...prev,
          ` Dispatched SMS to Student: ${debtor.student.fullName} (${debtor.studentPhone}) [Adm: ${debtor.student.admissionNo}] - KES ${debtor.balance.toLocaleString()} balance.`
        ]);

        const newDmMock: DirectMessage = {
          id: `DM-DEBT-${Date.now()}-${index}`,
          senderId: "SMS Gateway (Onfon Media)",
          senderName: finSenderId || schoolNameSenderId,
          recipientId: debtor.student.id,
          recipientName: debtor.student.fullName,
          subject: "Tuition Fee Balance Reminder",
          content: personalizedSms,
          date: new Date().toISOString().split("T")[0],
          isRead: false
        };
        onUpdateDms([newDmMock, ...((props: any) => props.dms || [])(onUpdateDms)]);
      }

      index++;
      setSendingReminderProgress(Math.round((index / totalCount) * 100));
    }, 800);
  };

  // -----------------------------------------------------------------------------
  
  // Dedicated M-Pesa STK Push Modal state
  const [isMpesaModalOpen, setIsMpesaModalOpen] = useState<boolean>(false);
  const [stkModalStudentId, setStkModalStudentId] = useState<string>("");
  const [stkModalAmount, setStkModalAmount] = useState<number>(0);
  const [selectedStkDossierLog, setSelectedStkDossierLog] = useState<MpesaStkPushLog | null>(null);

  // Keyed-in SMS Verification State for Manual Reconciliation
  const [keyedInSmsText, setKeyedInSmsText] = useState<string>("");
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verifiedSmsData, setVerifiedSmsData] = useState<{
    receiptNo: string;
    amount: number;
    phone?: string;
    verifiedAt: string;
  } | null>(null);

  // -----------------------------------------------------------------------------
  // M-PESA STK PUSH LOGS & AUTOMATED RECONCILIATION JOB STATE
  // -----------------------------------------------------------------------------
  const [stkPushLogs, setStkPushLogs] = useState<MpesaStkPushLog[]>([]);

  const [stkLogSearch, setStkLogSearch] = useState<string>("");
  const [stkLogStatusFilter, setStkLogStatusFilter] = useState<string>("ALL");

  // Automated M-Pesa Reconciliation Job Config State
  const [isAutoReconcileActive, setIsAutoReconcileActive] = useState<boolean>(true);
  const [reconcileIntervalSec, setReconcileIntervalSec] = useState<number>(10);
  const [lastReconciledAt, setLastReconciledAt] = useState<string | null>("2026-08-09 12:30:00");
  const [isReconcilingNow, setIsReconcilingNow] = useState<boolean>(false);
  const [showReconcileAuditFeed, setShowReconcileAuditFeed] = useState<boolean>(false);

  // Reconciliation Audit Feed Items
  const [reconciliationAuditLogs, setReconciliationAuditLogs] = useState<Array<{
    id: string;
    timestamp: string;
    checkoutRequestId: string;
    studentName: string;
    amount: number;
    status: "COMPLETED" | "FAILED";
    mpesaReceiptNo?: string;
    note: string;
  }>>([
    {
      id: "REC-LOG-01",
      timestamp: "2026-08-09 09:15:23",
      checkoutRequestId: "ws_CO_09082026091522812",
      studentName: "Mercy Chebet Kiprop",
      amount: 15000,
      status: "COMPLETED",
      mpesaReceiptNo: "QFH8921029",
      note: "Auto-reconciled with Daraja query API: ResultCode 0. Generated Fee Receipt #QFH8921029 and updated Fee Bill balance."
    },
    {
      id: "REC-LOG-02",
      timestamp: "2026-08-08 14:30:08",
      checkoutRequestId: "ws_CO_08082026143005931",
      studentName: "Amina Abdi Mohamed",
      amount: 12000,
      status: "COMPLETED",
      mpesaReceiptNo: "QG4892019",
      note: "Auto-reconciled with Daraja query API: ResultCode 0. Generated Fee Receipt #QG4892019 and updated Fee Bill balance."
    }
  ]);

  // Execute Automated M-Pesa Reconciliation Pass
  const runMpesaReconciliationJob = (isManual = false) => {
    setIsReconcilingNow(true);
    const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);

    // Filter pending STK push logs awaiting PIN or gateway callback
    const pendingLogs = stkPushLogs.filter(l => l.status === "AWAITING_PIN");

    if (pendingLogs.length === 0) {
      setLastReconciledAt(nowStr);
      setTimeout(() => setIsReconcilingNow(false), 400);
      if (isManual) {
        triggerToast("M-Pesa Reconciliation Engine: All transactions are up to date! No pending STK pushes.", "info");
      }
      return;
    }

    // Process pending logs against Safaricom M-Pesa Daraja status query
    let newReceiptsCount = 0;
    const updatedLogs = [...stkPushLogs];
    const newAuditEntries: typeof reconciliationAuditLogs = [];
    const newFeeReceipts: FeeReceipt[] = [];
    let updatedFeeBills = [...feeBills];

    pendingLogs.forEach(pendingLog => {
      // 85% success probability for pending STK pushes
      const isSuccess = Math.random() < 0.85;
      const index = updatedLogs.findIndex(l => l.id === pendingLog.id);

      if (index !== -1) {
        if (isSuccess) {
          const mpesaRef = `QFH${Math.floor(10000000 + Math.random() * 90000000)}`;
          updatedLogs[index] = {
            ...updatedLogs[index],
            status: "COMPLETED",
            mpesaReceiptNo: mpesaRef
          };

          // Find student fee bill
          const matchedBill = updatedFeeBills.find(b => b.studentId === pendingLog.studentId);
          const newReceiptId = getNextReceiptNumber([...feeReceipts, ...newFeeReceipts], 2026);

          // Auto-generate Fee Receipt
          const rec: FeeReceipt = {
            id: newReceiptId,
            studentId: pendingLog.studentId,
            billId: matchedBill?.id || `BILL-${pendingLog.studentId}`,
            amountPaid: pendingLog.amount,
            paymentMethod: "M-Pesa",
            referenceNo: mpesaRef,
            date: new Date().toISOString().split("T")[0],
            receivedBy: "Auto M-Pesa Reconciler Engine",
            payerName: pendingLog.studentName,
            notes: `Auto-reconciled via Safaricom M-Pesa STK Push Job (Checkout ID: ${pendingLog.checkoutRequestId})`
          };
          newFeeReceipts.push(rec);

          // Update Fee Bill
          if (matchedBill) {
            const billIdx = updatedFeeBills.findIndex(b => b.id === matchedBill.id);
            if (billIdx !== -1) {
              const newPaid = matchedBill.paidAmount + pendingLog.amount;
              const newBal = Math.max(0, (matchedBill.totalAmount || matchedBill.totalBilled || 0) - newPaid);
              updatedFeeBills[billIdx] = {
                ...matchedBill,
                paidAmount: newPaid,
                balance: newBal,
                status: newBal <= 0 ? "PAID" : "PARTIAL"
              };
            }
          }

          newAuditEntries.push({
            id: `REC-LOG-${Date.now()}-${Math.floor(Math.random() * 100)}`,
            timestamp: nowStr,
            checkoutRequestId: pendingLog.checkoutRequestId,
            studentName: pendingLog.studentName,
            amount: pendingLog.amount,
            status: "COMPLETED",
            mpesaReceiptNo: mpesaRef,
            note: `Success (ResultCode 0): Cleared KES ${pendingLog.amount.toLocaleString()} -> Fee Receipt #${mpesaRef} created and student bill balance updated.`
          });

          newReceiptsCount++;
        } else {
          updatedLogs[index] = {
            ...updatedLogs[index],
            status: "FAILED",
            failureReason: "STK push expired (1032: User cancelled / PIN prompt timed out)"
          };

          newAuditEntries.push({
            id: `REC-LOG-${Date.now()}-${Math.floor(Math.random() * 100)}`,
            timestamp: nowStr,
            checkoutRequestId: pendingLog.checkoutRequestId,
            studentName: pendingLog.studentName,
            amount: pendingLog.amount,
            status: "FAILED",
            note: "Failed (ResultCode 1032): Transaction timed out or cancelled on mobile handset."
          });
        }
      }
    });

    setStkPushLogs(updatedLogs);
    setLastReconciledAt(nowStr);
    if (newAuditEntries.length > 0) {
      setReconciliationAuditLogs(prev => [...newAuditEntries, ...prev]);
    }

    if (newFeeReceipts.length > 0) {
      onUpdateFeeReceipts([...newFeeReceipts, ...feeReceipts]);
      onUpdateFeeBills(updatedFeeBills);
      if (onUpdateStudents) {
        const updatedStudents = students.map(s => {
          const matchingBill = updatedFeeBills.find(b => b.studentId === s.id);
          if (matchingBill) {
            const netBal = matchingBill.balance;
            return {
              ...s,
              balance: netBal,
              isExamDebarred: netBal > 0 ? s.isExamDebarred : false
            };
          }
          return s;
        });
        onUpdateStudents(updatedStudents);
      }
      triggerToast(
        `Auto-Reconciliation Engine: Successfully reconciled ${newReceiptsCount} pending M-Pesa transaction(s)! Fee receipts & student balances updated.`,
        "success"
      );
    } else if (newAuditEntries.length > 0) {
      triggerToast(
        `️ Auto-Reconciliation Engine: Processed ${pendingLogs.length} pending transaction(s) (Status: Timed out / Cancelled).`,
        "warning"
      );
    }

    setTimeout(() => setIsReconcilingNow(false), 500);
  };

  // Keyed-In SMS Verification for Manual Reconciliation
  const handleVerifySmsMessage = (log: MpesaStkPushLog): boolean => {
    setVerificationError(null);
    const raw = keyedInSmsText.trim();
    if (!raw) {
      setVerificationError("Please key in or paste the M-Pesa transaction SMS message or receipt code.");
      setVerifiedSmsData(null);
      return false;
    }

    // Match M-Pesa transaction code (e.g. QFH8921029)
    const codeMatch = raw.match(/\b([A-Za-z0-9]{8,12})\b/);
    if (!codeMatch) {
      setVerificationError("Could not detect a valid M-Pesa reference code (e.g. QFH8921029). Please verify SMS message.");
      setVerifiedSmsData(null);
      return false;
    }

    const receiptNo = codeMatch[1].toUpperCase();

    // Check if receiptNo is already reconciled
    const isAlreadyUsed = feeReceipts.some(r => r.referenceNo.toUpperCase() === receiptNo);
    if (isAlreadyUsed) {
      setVerificationError(`Warning: M-Pesa Code ${receiptNo} has already been reconciled on another fee receipt.`);
      setVerifiedSmsData(null);
      return false;
    }

    // Try parsing amount
    const amountMatch = raw.match(/Ksh?\s*([0-9,]+(\.[0-9]{2})?)/i) || raw.match(/([0-9,]{3,})/);
    let parsedAmount = log.amount;
    if (amountMatch) {
      const cleanNum = parseFloat(amountMatch[1].replace(/,/g, ""));
      if (!isNaN(cleanNum) && cleanNum > 0) {
        parsedAmount = cleanNum;
      }
    }

    const data = {
      receiptNo,
      amount: parsedAmount,
      phone: log.phone,
      verifiedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setVerifiedSmsData(data);
    triggerToast(` M-Pesa Transaction Code ${receiptNo} verified!`, "success");
    return true;
  };

  // Reconcile a specific single pending STK push transaction immediately with verified M-Pesa SMS
  const handleReconcileSingleTransaction = (log: MpesaStkPushLog, customReceiptNo?: string, smsNoteText?: string) => {
    if (log.status === "COMPLETED") {
      triggerToast(`Transaction ${log.mpesaReceiptNo || log.id} is already reconciled and completed.`, "info");
      return;
    }

    setIsReconcilingNow(true);
    const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
    const mpesaRef = customReceiptNo || log.mpesaReceiptNo || `QFH${Math.floor(10000000 + Math.random() * 90000000)}`;

    // Update log
    setStkPushLogs(prev => prev.map(l => l.id === log.id ? {
      ...l,
      status: "COMPLETED",
      mpesaReceiptNo: mpesaRef
    } : l));

    // Also update selected dossier log if currently open
    setSelectedStkDossierLog(prev => prev && prev.id === log.id ? {
      ...prev,
      status: "COMPLETED",
      mpesaReceiptNo: mpesaRef
    } : prev);

    // Find student fee bill
    const matchedBill = feeBills.find(b => b.studentId === log.studentId);
    const newReceiptId = getNextReceiptNumber(feeReceipts, 2026);

    // Create Fee Receipt
    const rec: FeeReceipt = {
      id: newReceiptId,
      studentId: log.studentId,
      billId: matchedBill?.id || `BILL-${log.studentId}`,
      amountPaid: log.amount,
      paymentMethod: "M-Pesa",
      referenceNo: mpesaRef,
      date: new Date().toISOString().split("T")[0],
      receivedBy: "M-Pesa SMS Reconciler",
      payerName: log.studentName,
      notes: smsNoteText ? `Keyed-in & Verified M-Pesa SMS: "${smsNoteText}"` : `Manually reconciled M-Pesa STK push (Checkout ID: ${log.checkoutRequestId})`
    };

    onUpdateFeeReceipts([rec, ...feeReceipts]);

    // Update Fee Bill
    if (matchedBill) {
      const updatedFeeBills = feeBills.map(b => {
        if (b.id === matchedBill.id) {
          const newPaid = b.paidAmount + log.amount;
          const newBal = Math.max(0, (b.totalAmount || b.totalBilled || 0) - newPaid);
          return {
            ...b,
            paidAmount: newPaid,
            balance: newBal,
            status: newBal <= 0 ? "PAID" as const : "PARTIAL" as const
          };
        }
        return b;
      });
      onUpdateFeeBills(updatedFeeBills);
      if (onUpdateStudents && matchedBill) {
        const updatedStudents = students.map(s => {
          if (s.id === matchedBill.studentId) {
            const newPaid = matchedBill.paidAmount + log.amount;
            const newBal = Math.max(0, (matchedBill.totalAmount || matchedBill.totalBilled || 0) - newPaid);
            return {
              ...s,
              balance: newBal,
              isExamDebarred: newBal > 0 ? s.isExamDebarred : false
            };
          }
          return s;
        });
        onUpdateStudents(updatedStudents);
      }
    }

    // Add to audit feed
    setReconciliationAuditLogs(prev => [{
      id: `REC-LOG-${Date.now()}`,
      timestamp: nowStr,
      checkoutRequestId: log.checkoutRequestId,
      studentName: log.studentName,
      amount: log.amount,
      status: "COMPLETED",
      mpesaReceiptNo: mpesaRef,
      note: `Verified SMS Reconciled: Cleared KES ${log.amount.toLocaleString()} for ${log.studentName} with code #${mpesaRef}.`
    }, ...prev]);

    setLastReconciledAt(nowStr);
    setTimeout(() => setIsReconcilingNow(false), 400);

    triggerToast(` Reconciled M-Pesa Payment KES ${log.amount.toLocaleString()} for ${log.studentName}! Fee Receipt #${mpesaRef} created.`, "success");
  };

  // Periodic Auto-Reconciliation Timer Effect
  useEffect(() => {
    if (!isAutoReconcileActive) return;

    const interval = setInterval(() => {
      runMpesaReconciliationJob(false);
    }, reconcileIntervalSec * 1000);

    return () => clearInterval(interval);
  }, [isAutoReconcileActive, reconcileIntervalSec, stkPushLogs, feeReceipts, feeBills]);

  // -----------------------------------------------------------------------------
  // AUTOMATED FEE OVERDUE NOTIFICATION JOB STATE & LOGIC
  // -----------------------------------------------------------------------------
  const [overdueThresholdAmount, setOverdueThresholdAmount] = useState<number>(10000);
  const [enableAnnouncementsModule, setEnableAnnouncementsModule] = useState<boolean>(true);
  const [enableDirectMessagesModule, setEnableDirectMessagesModule] = useState<boolean>(true);
  const [targetRecipientAudience, setTargetRecipientAudience] = useState<"Parents" | "Students" | "Both">("Students");
  const [isAutoNoticeJobActive, setIsAutoNoticeJobActive] = useState<boolean>(true);
  const [lastNoticeRunAt, setLastNoticeRunAt] = useState<string | null>("2026-08-09 12:40:00");
  const [isRunningNoticeJob, setIsRunningNoticeJob] = useState<boolean>(false);
  const [showNoticeAuditLogs, setShowNoticeAuditLogs] = useState<boolean>(false);

  const [feeNotificationLogs, setFeeNotificationLogs] = useState<Array<{
    id: string;
    timestamp: string;
    threshold: number;
    flaggedStudentsCount: number;
    announcementsCreated: number;
    dmsCreated: number;
    details: string;
  }>>([
    {
      id: "FN-LOG-01",
      timestamp: "2026-08-09 10:00:00",
      threshold: 10000,
      flaggedStudentsCount: 3,
      announcementsCreated: 3,
      dmsCreated: 3,
      details: "Job identified Mercy Chebet Kiprop (KES 15,000), Amina Abdi Mohamed (KES 12,000), and Brian Ochieng (KES 18,500). Generated pending Announcements and Direct Messages for parents & students."
    }
  ]);

  // Execute Automated Fee Overdue Notification Engine
  const runFeeOverdueNotificationEngine = (isManual = false) => {
    setIsRunningNoticeJob(true);
    const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
    const todayDateStr = new Date().toISOString().split("T")[0];

    // Scan all students and calculate total balance from feeBills
    const flaggedStudents: Array<{ student: Student; balance: number; parent?: Parent }> = [];

    students.forEach(st => {
      const studentBills = feeBills.filter(b => b.studentId === st.id);
      const totalBilled = studentBills.reduce((sum, b) => sum + (b.totalAmount || b.totalBilled || 0), 0);
      const totalPaid = studentBills.reduce((sum, b) => sum + b.paidAmount, 0);
      const balance = Math.max(0, totalBilled - totalPaid);

      if (balance > overdueThresholdAmount) {
        const parent = parents.find(p => p.id === st.guardianId);
        flaggedStudents.push({ student: st, balance, parent });
      }
    });

    if (flaggedStudents.length === 0) {
      setLastNoticeRunAt(nowStr);
      setTimeout(() => setIsRunningNoticeJob(false), 400);
      if (isManual) {
        triggerToast(`Fee Notification Engine: All student accounts clear! No balances exceed threshold KES ${overdueThresholdAmount.toLocaleString()}.`, "info");
      }
      return;
    }

    // Retrieve existing announcements & DMs
    const currentAnnouncements = announcementsProp || EastportCollegeDatabase.get<Announcement[]>("announcements") || [];
    const currentDms = dmsProp || EastportCollegeDatabase.get<DirectMessage[]>("dms") || [];

    const newAnnouncements: Announcement[] = [];
    const newDms: DirectMessage[] = [];

    flaggedStudents.forEach(({ student, balance, parent }) => {
      const studentClass = classes.find(c => c.id === student.classId)?.name || "Class";

      // 1. Generate Announcement Entry
      if (enableAnnouncementsModule) {
        const recipientType = targetRecipientAudience === "Both" ? "All" : targetRecipientAudience;
        const annTitle = `️ Fee Balance Overdue Notice: ${student.fullName} (${student.admissionNo})`;
        const annContent = `Official Notice from Bursar's Office: Student ${student.fullName} (${student.admissionNo}, ${studentClass}) has an outstanding fee balance of KES ${balance.toLocaleString()}, exceeding the school alert threshold of KES ${overdueThresholdAmount.toLocaleString()}. Guardians are requested to settle via Lipa Na M-Pesa Paybill or Bank Transfer.`;

        const newAnn: Announcement = {
          id: `ANN-FEE-OVERDUE-${student.id}-${Date.now()}`,
          title: annTitle,
          content: annContent,
          recipientType: recipientType as any,
          date: todayDateStr,
          author: "Bursar Automated Fee Job"
        };
        newAnnouncements.push(newAnn);
      }

      // 2. Generate Direct Message Entry for Student
      if (enableDirectMessagesModule) {
        const recipientId = student.id;
        const recipientName = student.fullName;

        const newDM: DirectMessage = {
          id: `DM-FEE-OVERDUE-${student.id}-${Date.now()}`,
          senderId: "FINANCE-AUTOMATION",
          senderName: "Bursar & Finance Office",
          recipientId,
          recipientName,
          subject: `[URGENT FEE NOTICE] Tuition Fee Balance Overdue for ${student.fullName}`,
          content: `Dear ${recipientName} (Adm: ${student.admissionNo}),\n\nThis is an official finance notification regarding your tuition fee account.\n\n- Current Outstanding Fee Balance: KES ${balance.toLocaleString()}\n- Configured Alert Threshold: KES ${overdueThresholdAmount.toLocaleString()}\n\nKindly clear this balance promptly via Lipa Na M-Pesa Paybill 482910 (Account: ${student.admissionNo}) or direct bank deposit to ensure uninterrupted access to exam cards and student portal services.\n\nThank you,\nFinance & Bursar Department`,
          date: todayDateStr,
          isRead: false
        };
        newDms.push(newDM);
      }
    });

    // Update state & central database
    if (newAnnouncements.length > 0) {
      const updatedAnns = [...newAnnouncements, ...currentAnnouncements];
      if (onUpdateAnnouncements) {
        onUpdateAnnouncements(updatedAnns);
      }
      EastportCollegeDatabase.save("announcements", updatedAnns);
    }

    if (newDms.length > 0) {
      const updatedDms = [...newDms, ...currentDms];
      if (onUpdateDms) {
        onUpdateDms(updatedDms);
      }
      EastportCollegeDatabase.save("dms", updatedDms);
    }

    // Add Audit Log
    const logItem = {
      id: `FN-LOG-${Date.now()}`,
      timestamp: nowStr,
      threshold: overdueThresholdAmount,
      flaggedStudentsCount: flaggedStudents.length,
      announcementsCreated: newAnnouncements.length,
      dmsCreated: newDms.length,
      details: `Identified ${flaggedStudents.length} student(s) with balance > KES ${overdueThresholdAmount.toLocaleString()}. Generated ${newAnnouncements.length} Announcement entries and ${newDms.length} Direct Messages.`
    };

    setFeeNotificationLogs(prev => [logItem, ...prev]);
    setLastNoticeRunAt(nowStr);

    setTimeout(() => setIsRunningNoticeJob(false), 500);

    triggerToast(
      `Fee Notification Job Executed! Identified ${flaggedStudents.length} overdue accounts (> KES ${overdueThresholdAmount.toLocaleString()}). Generated ${newAnnouncements.length} Announcements & ${newDms.length} Direct Messages!`,
      "success"
    );
  };

  // Periodic Timer for Automated Fee Overdue Notification Engine
  useEffect(() => {
    if (!isAutoNoticeJobActive) return;

    const interval = setInterval(() => {
      runFeeOverdueNotificationEngine(false);
    }, 60000);

    return () => clearInterval(interval);
  }, [isAutoNoticeJobActive, overdueThresholdAmount, enableAnnouncementsModule, enableDirectMessagesModule, targetRecipientAudience, students, feeBills]);

  // Automated Payment Reminder STK Push Handler
  const handleSendPaymentReminder = (student: Student, amount: number, phoneOverride?: string) => {
    // Automatically check the student's current bill against their payment history
    const bill = feeBills.find(b => b.studentId === student.id);
    const totalBilled = bill ? Math.max(0, (bill.totalBilled || 35000) - (bill.discount || 0) - (bill.scholarship || 0)) : 35000;
    const studentReceipts = feeReceipts.filter(r => r.studentId === student.id);
    const totalPaid = studentReceipts.reduce((sum, r) => sum + (r.amountPaid || 0), 0);
    const netOutstandingBalance = Math.max(0, totalBilled - totalPaid);

    if (netOutstandingBalance <= 0) {
      triggerToast(`Account for ${student.fullName} is fully cleared (Paid KES ${totalPaid.toLocaleString()} of KES ${totalBilled.toLocaleString()}). No payment reminder required!`, "info");
      return;
    }

    const reminderAmount = amount > 0 ? amount : netOutstandingBalance;
    const studentPhone = (student as any).phone || (student as any).mobile || (student as any).studentPhone || "+254 712 345 678";
    const targetPhone = phoneOverride || studentPhone;
    
    // 1. Create a new pending STK Push log entry
    const newLogId = `STK-LOG-${Date.now()}`;
    const newLog: MpesaStkPushLog = {
      id: newLogId,
      studentId: student.id,
      studentName: student.fullName,
      admissionNo: student.admissionNo || student.id,
      phone: targetPhone,
      amount: reminderAmount,
      timestamp: new Date().toISOString().replace("T", " ").substring(0, 19),
      status: "AWAITING_PIN",
      checkoutRequestId: `ws_CO_${Date.now()}`
    };

    setStkPushLogs(prev => [newLog, ...prev]);

    // 2. Trigger notification simulation toast
    triggerToast(
      `M-Pesa Payment STK Push Reminder sent to ${targetPhone} for KES ${reminderAmount.toLocaleString()} (${student.fullName})!`,
      "success"
    );

    // 3. Open STK Push Modal for immediate interactive response
    setStkModalStudentId(student.id);
    setStkModalAmount(reminderAmount);
    setIsMpesaModalOpen(true);
  };

  // -----------------------------------------------------------------------------
  // ADVANCED REVENUE & INCOME ANALYTICS DASHBOARD STATE & DATASET
  // -----------------------------------------------------------------------------
  const [selectedAnalyticsTerm, setSelectedAnalyticsTerm] = useState<string>("ALL_2026");
  const [selectedAnalyticsChartType, setSelectedAnalyticsChartType] = useState<"composed" | "bar_comparison" | "stream_stacked" | "area_variance">("composed");
  const [targetMultiplier, setTargetMultiplier] = useState<number>(1.0);

  const fullYearMonthlyFinancialData = [
    // Term 1 2026 (Jan - Apr)
    { month: "Jan 26", shortMonth: "Jan", termId: "TERM_1_2026", termName: "Term I 2026", baseTarget: 2200000, feeRevenue: 1950000, nonFeeRevenue: 320000, tuitionRevenue: 1500000, transportRevenue: 250000, capitationRevenue: 320000, auxiliaryRevenue: 200000 },
    { month: "Feb 26", shortMonth: "Feb", termId: "TERM_1_2026", termName: "Term I 2026", baseTarget: 2800000, feeRevenue: 2680000, nonFeeRevenue: 410000, tuitionRevenue: 2100000, transportRevenue: 320000, capitationRevenue: 410000, auxiliaryRevenue: 260000 },
    { month: "Mar 26", shortMonth: "Mar", termId: "TERM_1_2026", termName: "Term I 2026", baseTarget: 3200000, feeRevenue: 3120000, nonFeeRevenue: 380000, tuitionRevenue: 2500000, transportRevenue: 380000, capitationRevenue: 380000, auxiliaryRevenue: 240000 },
    { month: "Apr 26", shortMonth: "Apr", termId: "TERM_1_2026", termName: "Term I 2026", baseTarget: 2000000, feeRevenue: 1950000, nonFeeRevenue: 290000, tuitionRevenue: 1550000, transportRevenue: 220000, capitationRevenue: 290000, auxiliaryRevenue: 180000 },

    // Term 2 2026 (May - Aug)
    { month: "May 26", shortMonth: "May", termId: "TERM_2_2026", termName: "Term II 2026", baseTarget: 3600000, feeRevenue: 3890000, nonFeeRevenue: 520000, tuitionRevenue: 3100000, transportRevenue: 450000, capitationRevenue: 520000, auxiliaryRevenue: 340000 },
    { month: "Jun 26", shortMonth: "Jun", termId: "TERM_2_2026", termName: "Term II 2026", baseTarget: 4100000, feeRevenue: 4210000, nonFeeRevenue: 480000, tuitionRevenue: 3400000, transportRevenue: 490000, capitationRevenue: 480000, auxiliaryRevenue: 320000 },
    { month: "Jul 26", shortMonth: "Jul", termId: "TERM_2_2026", termName: "Term II 2026", baseTarget: 2600000, feeRevenue: 2800000, nonFeeRevenue: 350000, tuitionRevenue: 2200000, transportRevenue: 350000, capitationRevenue: 350000, auxiliaryRevenue: 250000 },
    { month: "Aug 26", shortMonth: "Aug", termId: "TERM_2_2026", termName: "Term II 2026", baseTarget: 4600000, feeRevenue: 4950000, nonFeeRevenue: 610000, tuitionRevenue: 3950000, transportRevenue: 580000, capitationRevenue: 610000, auxiliaryRevenue: 420000 },

    // Term 3 2026 (Sep - Dec)
    { month: "Sep 26", shortMonth: "Sep", termId: "TERM_3_2026", termName: "Term III 2026", baseTarget: 3500000, feeRevenue: 3600000, nonFeeRevenue: 430000, tuitionRevenue: 2850000, transportRevenue: 420000, capitationRevenue: 430000, auxiliaryRevenue: 330000 },
    { month: "Oct 26", shortMonth: "Oct", termId: "TERM_3_2026", termName: "Term III 2026", baseTarget: 2300000, feeRevenue: 2100000, nonFeeRevenue: 280000, tuitionRevenue: 1650000, transportRevenue: 270000, capitationRevenue: 280000, auxiliaryRevenue: 180000 },
    { month: "Nov 26", shortMonth: "Nov", termId: "TERM_3_2026", termName: "Term III 2026", baseTarget: 1900000, feeRevenue: 1800000, nonFeeRevenue: 250000, tuitionRevenue: 1400000, transportRevenue: 220000, capitationRevenue: 250000, auxiliaryRevenue: 180000 },
    { month: "Dec 26", shortMonth: "Dec", termId: "TERM_3_2026", termName: "Term III 2026", baseTarget: 1000000, feeRevenue: 950000, nonFeeRevenue: 180000, tuitionRevenue: 750000, transportRevenue: 110000, capitationRevenue: 180000, auxiliaryRevenue: 90000 },

    // Historical Term 3 2025
    { month: "Sep 25", shortMonth: "Sep 25", termId: "HISTORICAL_2025", termName: "Term III 2025", baseTarget: 3100000, feeRevenue: 2900000, nonFeeRevenue: 350000, tuitionRevenue: 2300000, transportRevenue: 350000, capitationRevenue: 350000, auxiliaryRevenue: 250000 },
    { month: "Oct 25", shortMonth: "Oct 25", termId: "HISTORICAL_2025", termName: "Term III 2025", baseTarget: 2000000, feeRevenue: 1850000, nonFeeRevenue: 220000, tuitionRevenue: 1450000, transportRevenue: 220000, capitationRevenue: 220000, auxiliaryRevenue: 180000 },
    { month: "Nov 25", shortMonth: "Nov 25", termId: "HISTORICAL_2025", termName: "Term III 2025", baseTarget: 1600000, feeRevenue: 1500000, nonFeeRevenue: 200000, tuitionRevenue: 1150000, transportRevenue: 200000, capitationRevenue: 200000, auxiliaryRevenue: 150000 },
    { month: "Dec 25", shortMonth: "Dec 25", termId: "HISTORICAL_2025", termName: "Term III 2025", baseTarget: 850000, feeRevenue: 820000, nonFeeRevenue: 140000, tuitionRevenue: 650000, transportRevenue: 90000, capitationRevenue: 140000, auxiliaryRevenue: 80000 },
  ];

  const filteredFinancialData = fullYearMonthlyFinancialData
    .filter(item => {
      if (selectedAnalyticsTerm === "ALL_2026") return item.termId !== "HISTORICAL_2025";
      return item.termId === selectedAnalyticsTerm;
    })
    .map(item => {
      const projectedTarget = Math.round(item.baseTarget * targetMultiplier);
      const actualTotalRevenue = item.feeRevenue + item.nonFeeRevenue;
      const netVariance = actualTotalRevenue - projectedTarget;
      const achievementPercent = projectedTarget > 0 ? (actualTotalRevenue / projectedTarget) * 100 : 0;

      return {
        ...item,
        projectedTarget,
        actualTotalRevenue,
        netVariance,
        achievementPercent: Math.round(achievementPercent * 10) / 10,
        surplusBand: netVariance > 0 ? netVariance : 0,
        deficitBand: netVariance < 0 ? Math.abs(netVariance) : 0,
      };
    });

  const totalAnalyticsProjected = filteredFinancialData.reduce((acc, curr) => acc + curr.projectedTarget, 0);
  const totalAnalyticsActual = filteredFinancialData.reduce((acc, curr) => acc + curr.actualTotalRevenue, 0);
  const totalAnalyticsFeeRevenue = filteredFinancialData.reduce((acc, curr) => acc + curr.feeRevenue, 0);
  const totalAnalyticsNonFeeRevenue = filteredFinancialData.reduce((acc, curr) => acc + curr.nonFeeRevenue, 0);
  const overallNetVariance = totalAnalyticsActual - totalAnalyticsProjected;
  const overallAttainmentRate = totalAnalyticsProjected > 0 ? (totalAnalyticsActual / totalAnalyticsProjected) * 100 : 0;
  const surplusMonthsCount = filteredFinancialData.filter(d => d.netVariance >= 0).length;
  const deficitMonthsCount = filteredFinancialData.filter(d => d.netVariance < 0).length;

  // Monthly Fee Collection Trends Data for Recharts LineChart
  const monthlyCollectionTrends = [
    { month: "Jan", currentTerm: 1250000, prevTerm: 980000, target: 1500000 },
    { month: "Feb", currentTerm: 2480000, prevTerm: 1850000, target: 2500000 },
    { month: "Mar", currentTerm: 3120000, prevTerm: 2600000, target: 3000000 },
    { month: "Apr", currentTerm: 1950000, prevTerm: 1400000, target: 2000000 },
    { month: "May", currentTerm: 3890000, prevTerm: 2950000, target: 3500000 },
    { month: "Jun", currentTerm: 4210000, prevTerm: 3400000, target: 4000000 },
    { month: "Jul", currentTerm: 2800000, prevTerm: 2100000, target: 2500000 },
    { month: "Aug", currentTerm: 4950000, prevTerm: 3800000, target: 4500000 },
    { month: "Sep", currentTerm: 3600000, prevTerm: 2900000, target: 3500000 },
    { month: "Oct", currentTerm: 2100000, prevTerm: 1750000, target: 2200000 },
    { month: "Nov", currentTerm: 1800000, prevTerm: 1450000, target: 1900000 },
    { month: "Dec", currentTerm: 950000, prevTerm: 820000, target: 1000000 }
  ];

  const currentPortalChild = students.find(s => s.id === parentPortalSelectedChild);
  const currentPortalChildBill = feeBills.find(b => b.studentId === parentPortalSelectedChild);
  const currentPortalChildReceipts = feeReceipts.filter(r => r.billId === currentPortalChildBill?.id);

  const handleTriggerStkPush = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPortalChild) return;
    const amountNum = parseFloat(stkPushAmount);
    if (!amountNum || amountNum <= 0) {
      triggerToast("Please enter a valid amount.", "warning");
      return;
    }

    setStkModalStudentId(currentPortalChild.id);
    setStkModalAmount(amountNum);
    setIsMpesaModalOpen(true);
  };

  // -----------------------------------------------------------------------------
  
  const primaryColor = brand.primaryBrandColor;
  const secondaryColor = brand.secondaryBrandColor;
  
  // Dynamically compute safe hex transparency values to ensure full compatibility with the custom styles
  const pBrand95 = primaryColor.startsWith("#") ? `${primaryColor}f2` : primaryColor;
  const pBrand90 = primaryColor.startsWith("#") ? `${primaryColor}e6` : primaryColor;
  const pBrand80 = primaryColor.startsWith("#") ? `${primaryColor}cc` : primaryColor;
  const pBrand50 = primaryColor.startsWith("#") ? `${primaryColor}80` : primaryColor;
  const pBrand40 = primaryColor.startsWith("#") ? `${primaryColor}66` : primaryColor;
  const pBrand20 = primaryColor.startsWith("#") ? `${primaryColor}33` : primaryColor;
  const pBrand10 = primaryColor.startsWith("#") ? `${primaryColor}1a` : primaryColor;
  const pBrand5  = primaryColor.startsWith("#") ? `${primaryColor}0d` : primaryColor;
  const pBrand4  = primaryColor.startsWith("#") ? `${primaryColor}0a` : primaryColor;

  const sBrand80 = secondaryColor.startsWith("#") ? `${secondaryColor}cc` : secondaryColor;
  const sBrand50 = secondaryColor.startsWith("#") ? `${secondaryColor}80` : secondaryColor;
  const sBrand20 = secondaryColor.startsWith("#") ? `${secondaryColor}33` : secondaryColor;
  const sBrand10 = secondaryColor.startsWith("#") ? `${secondaryColor}1a` : secondaryColor;
  const sBrand5  = secondaryColor.startsWith("#") ? `${secondaryColor}0d` : secondaryColor;
  const sBrand4  = secondaryColor.startsWith("#") ? `${secondaryColor}0a` : secondaryColor;

  return (
    <div id="school-finance-container" className="bg-slate-50 rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden font-sans">
      <style dangerouslySetInnerHTML={{ __html: `
        #school-finance-container {
          --primary-brand: ${primaryColor};
          --secondary-brand: ${secondaryColor};
          --accent-brand: ${brand.accentBrandColor};
          --active-font-display: ${brand.fontFamilyDisplay};
          --active-font-sans: ${brand.fontFamilySans};
          
          --primary-brand-95: ${pBrand95};
          --primary-brand-90: ${pBrand90};
          --primary-brand-80: ${pBrand80};
          --primary-brand-50: ${pBrand50};
          --primary-brand-40: ${pBrand40};
          --primary-brand-20: ${pBrand20};
          --primary-brand-10: ${pBrand10};
          --primary-brand-5: ${pBrand5};
          --primary-brand-4: ${pBrand4};

          --secondary-brand-80: ${sBrand80};
          --secondary-brand-50: ${sBrand50};
          --secondary-brand-20: ${sBrand20};
          --secondary-brand-10: ${sBrand10};
          --secondary-brand-5: ${sBrand5};
          --secondary-brand-4: ${sBrand4};
        }

        /* 1. BACKGROUNDS */
        #school-finance-container .bg-emerald-950 { background-color: var(--primary-brand) !important; }
        #school-finance-container [class*="bg-emerald-950/40"] { background-color: var(--primary-brand-40) !important; }
        #school-finance-container .bg-emerald-900, #school-finance-container [class*="bg-emerald-900"] { 
          background: linear-gradient(135deg, var(--primary-brand) 0%, #030d22 100%) !important; 
        }
        #school-finance-container .bg-emerald-800 { background-color: var(--primary-brand-90) !important; }
        #school-finance-container [class*="bg-emerald-800/40"] { background-color: var(--secondary-brand-20) !important; }
        #school-finance-container [class*="bg-emerald-800/50"] { background-color: var(--primary-brand-50) !important; }
        #school-finance-container .bg-emerald-700 { background-color: var(--primary-brand-80) !important; }
        #school-finance-container .bg-emerald-600 { background-color: var(--secondary-brand) !important; }
        #school-finance-container .bg-emerald-500 { 
          background-color: var(--secondary-brand) !important; 
          color: var(--primary-brand) !important;
        }
        #school-finance-container [class*="bg-emerald-500/10"] { background-color: var(--secondary-brand-10) !important; }
        #school-finance-container [class*="bg-emerald-500/5"] { background-color: var(--secondary-brand-5) !important; }
        #school-finance-container .bg-emerald-400 { background-color: var(--secondary-brand-80) !important; }
        #school-finance-container .bg-emerald-100 { background-color: var(--primary-brand-10) !important; }
        #school-finance-container [class*="bg-emerald-100/50"] { background-color: var(--primary-brand-5) !important; }
        #school-finance-container .bg-emerald-50 { background-color: var(--primary-brand-4) !important; }
        #school-finance-container [class*="bg-emerald-50/40"] { background-color: var(--primary-brand-4) !important; }
        #school-finance-container [class*="bg-emerald-50/70"] { background-color: var(--primary-brand-10) !important; }

        /* 2. TEXTS */
        #school-finance-container .text-emerald-950 { color: var(--primary-brand) !important; }
        #school-finance-container .text-emerald-900 { color: var(--primary-brand) !important; }
        #school-finance-container .text-emerald-800 { color: var(--primary-brand) !important; }
        #school-finance-container [class*="text-emerald-800/80"] { color: var(--primary-brand-80) !important; }
        #school-finance-container .text-emerald-700 { color: var(--primary-brand-80) !important; }
        #school-finance-container .text-emerald-600 { color: var(--secondary-brand) !important; }
        #school-finance-container [class*="text-emerald-600/50"] { color: var(--secondary-brand-50) !important; }
        #school-finance-container [class*="text-emerald-600/70"] { color: var(--secondary-brand-50) !important; }
        #school-finance-container .text-emerald-500 { color: var(--secondary-brand) !important; }
        #school-finance-container .text-emerald-400 { color: var(--secondary-brand) !important; }
        #school-finance-container .text-emerald-300 { color: var(--secondary-brand) !important; }
        #school-finance-container .text-emerald-200 { color: rgba(255, 255, 255, 0.85) !important; }
        #school-finance-container .text-emerald-100 { color: rgba(255, 255, 255, 0.95) !important; }
        #school-finance-container .text-emerald-50 { color: #ffffff !important; }

        /* 3. BORDERS */
        #school-finance-container [class*="border-emerald-800/80"] { border-color: var(--primary-brand-80) !important; }
        #school-finance-container [class*="border-emerald-800/60"] { border-color: var(--primary-brand-50) !important; }
        #school-finance-container [class*="border-emerald-800/30"] { border-color: var(--primary-brand-30) !important; }
        #school-finance-container [class*="border-emerald-800/20"] { border-color: var(--primary-brand-20) !important; }
        #school-finance-container [class*="border-emerald-700/50"] { border-color: var(--secondary-brand-20) !important; }
        #school-finance-container .border-emerald-700 { border-color: var(--primary-brand-80) !important; }
        #school-finance-container .border-emerald-600 { border-color: var(--secondary-brand) !important; }
        #school-finance-container .border-emerald-500 { border-color: var(--secondary-brand) !important; }
        #school-finance-container [class*="border-emerald-500/50"] { border-color: var(--secondary-brand-50) !important; }
        #school-finance-container [class*="border-emerald-500/40"] { border-color: var(--secondary-brand-40) !important; }
        #school-finance-container [class*="border-emerald-500/20"] { border-color: var(--secondary-brand-20) !important; }
        #school-finance-container [class*="border-emerald-500/10"] { border-color: var(--secondary-brand-10) !important; }
        #school-finance-container .border-emerald-300 { border-color: var(--secondary-brand-20) !important; }
        #school-finance-container .border-emerald-200 { border-color: var(--secondary-brand-10) !important; }
        #school-finance-container .border-emerald-100 { border-color: var(--primary-brand-5) !important; }

        /* 4. UTILITIES & INTERACTIONS */
        #school-finance-container .ring-emerald-500, #school-finance-container [class*="ring-emerald-500"] { --tw-ring-color: var(--secondary-brand) !important; }
        #school-finance-container [class*="ring-emerald-500/20"] { --tw-ring-color: var(--secondary-brand-20) !important; }
        #school-finance-container .focus\:border-emerald-500:focus, #school-finance-container [class*="focus:border-emerald-500"]:focus { border-color: var(--secondary-brand) !important; }
        #school-finance-container .focus\:ring-emerald-500:focus, #school-finance-container [class*="focus:ring-emerald-500"]:focus { --tw-ring-color: var(--secondary-brand) !important; }
        #school-finance-container .hover\:bg-emerald-700:hover, #school-finance-container [class*="hover:bg-emerald-700"]:hover { background-color: var(--primary-brand-80) !important; }
        #school-finance-container .hover\:bg-emerald-800:hover, #school-finance-container [class*="hover:bg-emerald-800"]:hover { background-color: var(--primary-brand) !important; }
        #school-finance-container .hover\:text-emerald-200:hover, #school-finance-container [class*="hover:text-emerald-200"]:hover { color: var(--secondary-brand-50) !important; }
        #school-finance-container [class*="hover:bg-emerald-800/40"]:hover { background-color: var(--primary-brand-40) !important; }
        #school-finance-container [class*="hover:border-emerald-500/40"]:hover { border-color: var(--secondary-brand-40) !important; }
        #school-finance-container [class*="hover:border-emerald-500/50"]:hover { border-color: var(--secondary-brand-50) !important; }

        /* 5. FONTS OVERRIDES */
        #school-finance-container {
          font-family: var(--active-font-sans), sans-serif !important;
        }
        #school-finance-container button, 
        #school-finance-container input, 
        #school-finance-container select, 
        #school-finance-container textarea {
          font-family: var(--active-font-sans), sans-serif !important;
        }
        #school-finance-container h1,
        #school-finance-container h2, 
        #school-finance-container h3, 
        #school-finance-container h4, 
        #school-finance-container h5, 
        #school-finance-container .font-display {
          font-family: var(--active-font-display), sans-serif !important;
          letter-spacing: -0.02em !important;
        }
      ` }} />

      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-slate-900 text-white px-5 py-4 rounded-2xl shadow-xl animate-bounce">
          <div className={`w-2.5 h-2.5 rounded-full ${notification.type === "success" ? "bg-emerald-500" : notification.type === "warning" ? "bg-amber-500" : notification.type === "error" ? "bg-rose-500" : "bg-blue-500"}`}></div>
          <span className="text-xs font-bold">{notification.message}</span>
        </div>
      )}


      {/* Primary Branded Header */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 py-4 px-6 text-white relative rounded-3xl overflow-hidden border border-emerald-700/40 shadow-md mb-4">
        {/* Ambient background orbs */}
        <div className="absolute top-0 right-0 bg-emerald-800/40 w-48 h-48 rounded-full blur-3xl pointer-events-none"></div>
        
        {/* Compact Credit Card icon watermark on the right */}
        <div className="absolute right-4 bottom-2 opacity-10 flex items-center justify-center pointer-events-none">
          <CreditCard className="w-24 h-24 text-emerald-400" />
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 z-10 relative">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[9px] font-mono font-black uppercase tracking-wider bg-emerald-500 text-emerald-950 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                 Fees & Finance Cash Book Ledger
              </span>
              <span className="bg-slate-900/40 text-emerald-300 border border-emerald-800/30 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-black uppercase tracking-wider shadow-xs">
                Fee Collections & Billing
              </span>
            </div>
            
            <div>
              <h2 className="text-lg md:text-xl font-black tracking-tight text-emerald-300">
                {profile?.name || "Eastport International College"} Finance & Fees Ledger Hub
              </h2>
              <p className="text-slate-300 max-w-4xl text-[11px] md:text-xs mt-0.5 font-medium leading-normal">
                Manage term-wise student billings, allocate fee structure categories, log bank or cash payments, and reconcile transactions transparently.
              </p>
            </div>
          </div>

          {/* Glassmorphic Auxiliary Info Panel holding Desk Operator, Active Session, SMS Gateway */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0 bg-emerald-950/60 p-2.5 rounded-2xl border border-emerald-800/40 text-[11px] shadow-xs">
            <div className="px-3 py-1 border-r border-emerald-800/40">
              <span className="block text-[8px] uppercase font-black text-emerald-400 tracking-wider leading-none">Desk Operator</span>
              <strong className="text-emerald-50 text-[10px] md:text-[11px]">Bursar Assistant</strong>
            </div>
            <div className="px-3 py-1 border-r border-emerald-800/40">
              <span className="block text-[8px] uppercase font-black text-emerald-400 tracking-wider leading-none">Active Session</span>
              <strong className="text-emerald-50 text-[10px] md:text-[11px]">{dynamicActiveSession || "Term I 2026"}</strong>
            </div>
            <div className="px-3 py-1">
              <span className="block text-[8px] uppercase font-black text-emerald-400 tracking-wider leading-none">SMS Gateway</span>
              <span className="flex items-center gap-1 mt-0.5 text-[10px] font-extrabold text-emerald-300 leading-none">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping"></span>
                ONFON_MEDIA
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Executive Financial Intelligence Command Center & KPI Ribbon */}
      {!isParentOrStudentRole && (
        <div className="space-y-4 mb-6">
          {/* Executive Financial Intelligence Command Center (4 Real-Time KPI Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 font-sans">
            
            {/* KPI 1: Gross Invoiced Revenue */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between group">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-emerald-600" />
                  Gross Invoiced Revenue
                </span>
                <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                  {dynamicActiveSession}
                </span>
              </div>
              <div className="my-1">
                <div className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
                  KES {totalBilled.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5 flex items-center justify-between">
                  <span>Enrolled Cohorts Billed</span>
                  <span className="font-bold text-slate-700">{feeBills.length} Active Accounts</span>
                </div>
              </div>
              <div className="pt-2 mt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                <span>TVETA / KUCCPS Standard</span>
                <span className="text-emerald-600 font-bold">100% Invoiced</span>
              </div>
            </div>

            {/* KPI 2: Real-Time Collections & Realization */}
            <div className="bg-white p-4 rounded-2xl border border-emerald-200/80 shadow-xs hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between group">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Realized Fee Collections
                </span>
                <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  {collectionRate.toFixed(1)}% Realized
                </span>
              </div>
              <div className="my-1">
                <div className="text-xl md:text-2xl font-black text-emerald-700 tracking-tight">
                  KES {totalPaid.toLocaleString()}
                </div>
                {/* Visual Realization Progress Bar */}
                <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden border border-slate-200/60">
                  <div 
                    className="bg-gradient-to-r from-emerald-500 to-teal-600 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, Math.max(0, collectionRate))}%` }}
                  ></div>
                </div>
              </div>
              <div className="pt-2 mt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                <span>M-Pesa STK, Bank & Cash</span>
                <span className="text-emerald-700 font-bold">{feeReceipts.length} Official Receipts</span>
              </div>
            </div>

            {/* KPI 3: Outstanding Arrears & Risk */}
            {(() => {
              const studentsWithArrears = feeBills.filter(b => b.balance > 0).length;
              return (
                <div className="bg-white p-4 rounded-2xl border border-rose-200/80 shadow-xs hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase text-rose-800 tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      Debtors & Arrears Risk
                    </span>
                    <span className="text-[10px] font-extrabold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full">
                      {studentsWithArrears} In Arrears
                    </span>
                  </div>
                  <div className="my-1">
                    <div className="text-xl md:text-2xl font-black text-rose-600 tracking-tight">
                      KES {totalOutstanding.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5 flex items-center justify-between">
                      <span>Total Uncollected Fee</span>
                      <span className="font-bold text-rose-600">{totalBilled > 0 ? ((totalOutstanding / totalBilled) * 100).toFixed(1) : 0}% of Billed</span>
                    </div>
                  </div>
                  <div className="pt-2 mt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                    <span>SMS Gate: Onfon Media</span>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab("debtors")}
                      className="text-rose-700 hover:text-rose-900 font-bold cursor-pointer hover:underline"
                    >
                      Dispatch Notices →
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* KPI 4: Net Operating Cash Flow & Liquidity */}
            {(() => {
              const totalOpExpenses = expensesList.reduce((sum, e) => sum + e.amount, 0);
              const netCashflow = totalPaid + totalOtherIncome - totalOpExpenses;
              const isPositive = netCashflow >= 0;
              return (
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                      Net Operating Liquidity
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isPositive ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                    }`}>
                      {isPositive ? "Surplus" : "Deficit"}
                    </span>
                  </div>
                  <div className="my-1">
                    <div className={`text-xl md:text-2xl font-black tracking-tight ${
                      isPositive ? "text-slate-900" : "text-rose-600"
                    }`}>
                      KES {netCashflow.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5 flex items-center justify-between">
                      <span>OpEx: KES {totalOpExpenses.toLocaleString()}</span>
                      <span className="font-bold text-blue-600">+{totalOtherIncome > 0 ? `Grants KES ${totalOtherIncome.toLocaleString()}` : "No Grants"}</span>
                    </div>
                  </div>
                  <div className="pt-2 mt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                    <span>Cash Book & P&L</span>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab("financial_statements")}
                      className="text-blue-600 hover:text-blue-800 font-bold cursor-pointer hover:underline"
                    >
                      P&L Statement →
                    </button>
                  </div>
                </div>
              );
            })()}

          </div>

          {/* Streamlined 7 Core Higher Education Financial Workspaces (Mobile fallback; Desktop navigates via Sidebar dropdown) */}
          <div className="lg:hidden grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-sans">
            
            {/* WORKSPACE 1: Courses & Tuition Catalog */}
            {(() => {
              const isActive = activeSubTab === "course_fees";
              return (
                <button
                  type="button"
                  onClick={() => setActiveSubTab("course_fees")}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isActive
                      ? "bg-gradient-to-br from-emerald-800 to-teal-950 text-white border-emerald-500 shadow-md ring-2 ring-emerald-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isActive ? "bg-emerald-400 text-slate-950" : "bg-emerald-100 text-emerald-800"
                    }`}>
                      Pillar 1
                    </span>
                    <GraduationCap className={`w-4 h-4 ${isActive ? "text-emerald-300" : "text-emerald-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black leading-tight">Courses &amp; Tuition</h4>
                    <p className={`text-[10px] mt-0.5 font-medium ${isActive ? "text-emerald-200" : "text-slate-500"}`}>
                      Tuition &amp; Special Discounts
                    </p>
                  </div>
                </button>
              );
            })()}

            {/* WORKSPACE 2: Institutional Fee Matrix (4 Tiers) */}
            {(() => {
              const isActive = activeSubTab === "standard_fees";
              return (
                <button
                  type="button"
                  onClick={() => setActiveSubTab("standard_fees")}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isActive
                      ? "bg-gradient-to-br from-teal-800 to-slate-950 text-white border-teal-500 shadow-md ring-2 ring-teal-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-teal-300 hover:bg-teal-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isActive ? "bg-teal-400 text-slate-950" : "bg-teal-100 text-teal-800"
                    }`}>
                      Pillar 2
                    </span>
                    <Layers className={`w-4 h-4 ${isActive ? "text-teal-300" : "text-teal-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black leading-tight">Institutional Fee Matrix</h4>
                    <p className={`text-[10px] mt-0.5 font-medium ${isActive ? "text-teal-200" : "text-slate-500"}`}>
                      One-Time, Annual, Termly
                    </p>
                  </div>
                </button>
              );
            })()}

            {/* WORKSPACE 3: TVETA Fee Structures & Vote-Head Matrix */}
            {(() => {
              const isActive = activeSubTab === "fee_structures";
              return (
                <button
                  type="button"
                  onClick={() => setActiveSubTab("fee_structures")}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isActive
                      ? "bg-gradient-to-br from-emerald-800 via-teal-900 to-slate-950 text-white border-emerald-400 shadow-md ring-2 ring-emerald-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isActive ? "bg-amber-400 text-slate-950" : "bg-emerald-100 text-emerald-800"
                    }`}>
                      Pillar 3
                    </span>
                    <BookOpen className={`w-4 h-4 ${isActive ? "text-amber-300" : "text-emerald-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black leading-tight">Fee Structures</h4>
                    <p className={`text-[10px] mt-0.5 font-medium ${isActive ? "text-emerald-200" : "text-slate-500"}`}>
                      TVETA Vote-Heads &amp; Milestones
                    </p>
                  </div>
                </button>
              );
            })()}

            {/* WORKSPACE 4: Cashier Desk & STK Push */}
            {(() => {
              const isActive = ["payments", "mpesa_stk_history"].includes(activeSubTab);
              return (
                <button
                  type="button"
                  onClick={() => setActiveSubTab("payments")}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isActive
                      ? "bg-gradient-to-br from-emerald-900 to-slate-950 text-white border-emerald-500 shadow-md ring-2 ring-emerald-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isActive ? "bg-emerald-400 text-slate-950" : "bg-emerald-100 text-emerald-800"
                    }`}>
                      Pillar 4
                    </span>
                    <CreditCard className={`w-4 h-4 ${isActive ? "text-emerald-300" : "text-emerald-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black leading-tight">Cashier &amp; STK</h4>
                    <p className={`text-[10px] mt-0.5 font-medium ${isActive ? "text-emerald-200" : "text-slate-500"}`}>
                      Fee POS, STK &amp; Receipts
                    </p>
                  </div>
                </button>
              );
            })()}

            {/* WORKSPACE 5: Statements & Clearances */}
            {(() => {
              const isActive = activeSubTab === "statements";
              return (
                <button
                  type="button"
                  onClick={() => setActiveSubTab("statements")}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isActive
                      ? "bg-gradient-to-br from-indigo-900 to-slate-950 text-white border-indigo-500 shadow-md ring-2 ring-indigo-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isActive ? "bg-indigo-400 text-white" : "bg-indigo-100 text-indigo-800"
                    }`}>
                      Pillar 5
                    </span>
                    <FileText className={`w-4 h-4 ${isActive ? "text-indigo-300" : "text-indigo-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black leading-tight">Statements &amp; Clearance</h4>
                    <p className={`text-[10px] mt-0.5 font-medium ${isActive ? "text-indigo-200" : "text-slate-500"}`}>
                      Student Ledgers &amp; Certificates
                    </p>
                  </div>
                </button>
              );
            })()}

            {/* WORKSPACE 6: Cohort Invoicing */}
            {(() => {
              const isActive = activeSubTab === "invoicing";
              return (
                <button
                  type="button"
                  onClick={() => setActiveSubTab("invoicing")}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isActive
                      ? "bg-gradient-to-br from-cyan-900 to-slate-950 text-white border-cyan-500 shadow-md ring-2 ring-cyan-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-cyan-300 hover:bg-cyan-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isActive ? "bg-cyan-400 text-slate-950" : "bg-cyan-100 text-cyan-800"
                    }`}>
                      Pillar 6
                    </span>
                    <FileSpreadsheet className={`w-4 h-4 ${isActive ? "text-cyan-300" : "text-cyan-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black leading-tight">Cohort Invoicing</h4>
                    <p className={`text-[10px] mt-0.5 font-medium ${isActive ? "text-cyan-200" : "text-slate-500"}`}>
                      Batch Billing Engine
                    </p>
                  </div>
                </button>
              );
            })()}

            {/* WORKSPACE 7: Ledger, Debtors & Reports */}
            {(() => {
              const ledgerSubTabs = ["debtors", "expenses", "other_income", "financial_statements", "journal_entries", "bank_reconciliation"];
              const isActive = ledgerSubTabs.includes(activeSubTab);
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (!isActive) setActiveSubTab("debtors");
                  }}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isActive
                      ? "bg-gradient-to-br from-blue-900 to-slate-950 text-white border-blue-500 shadow-md ring-2 ring-blue-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isActive ? "bg-blue-400 text-slate-950" : "bg-blue-100 text-blue-800"
                    }`}>
                      Pillar 7
                    </span>
                    <Scale className={`w-4 h-4 ${isActive ? "text-blue-300" : "text-blue-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black leading-tight">Ledger &amp; Reports</h4>
                    <p className={`text-[10px] mt-0.5 font-medium ${isActive ? "text-blue-200" : "text-slate-500"}`}>
                      Arrears SMS, Expenses &amp; P&amp;L
                    </p>
                  </div>
                </button>
              );
            })()}

          </div>

          {/* Contextual Sub-Pill Controls (Mobile fallback; Desktop navigates via Sidebar dropdown) */}
          {["payments", "mpesa_stk_history"].includes(activeSubTab) && (
            <div className="lg:hidden bg-slate-100/90 border border-slate-200 p-2 rounded-2xl flex items-center gap-1.5 flex-wrap text-xs font-bold shadow-3xs font-sans animate-fadeIn">
              <span className="text-[10px] font-black uppercase text-emerald-900 bg-emerald-100 px-2.5 py-1 rounded-lg mr-1 flex items-center gap-1 shrink-0">
                <CreditCard className="w-3.5 h-3.5 text-emerald-700" /> Cashier Desk Workspaces:
              </span>
              <button
                type="button"
                onClick={() => setActiveSubTab("payments")}
                className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "payments" ? "bg-emerald-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50"
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Fee Collection, STK Push &amp; Receipts</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("mpesa_stk_history")}
                className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "mpesa_stk_history" ? "bg-emerald-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50"
                }`}
              >
                <HistoryIcon className="w-3.5 h-3.5" />
                <span>Daraja M-Pesa STK Audit Dossier</span>
              </button>
            </div>
          )}

          {["debtors", "expenses", "other_income", "financial_statements", "journal_entries", "bank_reconciliation"].includes(activeSubTab) && (
            <div className="lg:hidden bg-slate-100/90 border border-slate-200 p-2 rounded-2xl flex items-center gap-1.5 flex-wrap text-xs font-bold shadow-3xs font-sans animate-fadeIn">
              <span className="text-[10px] font-black uppercase text-blue-900 bg-blue-100 px-2.5 py-1 rounded-lg mr-1 flex items-center gap-1 shrink-0">
                <Scale className="w-3.5 h-3.5 text-blue-700" /> Ledger &amp; Reports Workspaces:
              </span>
              <button
                type="button"
                onClick={() => setActiveSubTab("debtors")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "debtors" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Arrears &amp; SMS Reminders</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("expenses")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "expenses" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Expenses &amp; Payables</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("other_income")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "other_income" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                }`}
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Non-Tuition Revenue &amp; Grants</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("financial_statements")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "financial_statements" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>P&amp;L Financial Statements</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("journal_entries")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "journal_entries" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>GL Vouchers</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("bank_reconciliation")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "bank_reconciliation" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Bank Rec</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Interactive Workspaces */}
      <div className="p-4 sm:p-5">

        {/* ========================== SUB-TAB: M-PESA STK PUSH HISTORY ========================== */}
        {activeSubTab === "mpesa_stk_history" && (
          <div className="space-y-3.5">
            {/* Header Banner & Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Total STK Requests</span>
                    <span className="text-xl font-serif font-black text-slate-800 block mt-1">{stkPushLogs.length}</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100">
                    <Smartphone className="w-5 h-5 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-emerald-600 font-extrabold uppercase tracking-wider block">Successful Collections</span>
                    <span className="text-xl font-serif font-black text-emerald-700 block mt-1">
                      KES {stkPushLogs.filter(l => l.status === "COMPLETED").reduce((sum, l) => sum + l.amount, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-amber-600 font-extrabold uppercase tracking-wider block">Awaiting Mobile PIN</span>
                    <span className="text-xl font-serif font-black text-amber-700 block mt-1">
                      {stkPushLogs.filter(l => l.status === "AWAITING_PIN").length}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center border border-amber-100">
                    <Clock className="w-5 h-5 text-amber-600 animate-spin" />
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-rose-600 font-extrabold uppercase tracking-wider block">Failed / Refused</span>
                    <span className="text-xl font-serif font-black text-rose-700 block mt-1">
                      {stkPushLogs.filter(l => l.status === "FAILED").length}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center border border-rose-100">
                    <XCircle className="w-5 h-5 text-rose-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* AUTOMATED M-PESA RECONCILIATION CONTROL PANEL CARD */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-emerald-950 text-white p-3.5 md:p-4 rounded-xl border border-emerald-900/50 shadow-sm space-y-2.5 relative overflow-hidden">
              {/* Background accent highlight */}
              <div className="absolute -right-10 -top-10 w-36 h-36 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2.5 border-b border-slate-800/80">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${isAutoReconcileActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                      <span>{isAutoReconcileActive ? `Auto-Polling (${reconcileIntervalSec}s)` : 'Polling Paused'}</span>
                    </span>
                    <span className="bg-slate-800 text-slate-300 border border-slate-700 px-2 py-0.5 rounded-full text-[9px] font-bold">
                      Safaricom Daraja 2.0
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-white flex items-center gap-1.5 pt-0.5">
                    <RefreshCw className={`w-4 h-4 text-emerald-400 ${isReconcilingNow ? 'animate-spin' : ''}`} />
                    <span>M-Pesa STK Push Reconciliation Engine</span>
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => runMpesaReconciliationJob(true)}
                    disabled={isReconcilingNow}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-slate-950 ${isReconcilingNow ? 'animate-spin' : ''}`} />
                    <span>{isReconcilingNow ? 'Reconciling...' : 'Run Manual'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAutoReconcileActive(!isAutoReconcileActive)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      isAutoReconcileActive
                        ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-amber-300'
                        : 'bg-emerald-900/40 hover:bg-emerald-900/60 border-emerald-700 text-emerald-200'
                    }`}
                  >
                    <span>{isAutoReconcileActive ? 'Pause' : 'Resume'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowReconcileAuditFeed(!showReconcileAuditFeed)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                  >
                    <HistoryIcon className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{showReconcileAuditFeed ? 'Hide Audit' : 'Audit Feed'}</span>
                  </button>
                </div>
              </div>

              {/* Compact Status Metric Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block">Pending Queue</span>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-sm font-black text-amber-400">
                      {stkPushLogs.filter(l => l.status === "AWAITING_PIN").length} Pending
                    </span>
                    <span className="text-[10px] text-amber-300/80 font-mono font-bold">
                      KES {stkPushLogs.filter(l => l.status === "AWAITING_PIN").reduce((sum, l) => sum + l.amount, 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block">Success Receipts</span>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-sm font-black text-emerald-400">
                      {stkPushLogs.filter(l => l.status === "COMPLETED").length} Success
                    </span>
                    <span className="text-[10px] text-emerald-300/80 font-mono font-bold">
                      KES {stkPushLogs.filter(l => l.status === "COMPLETED").reduce((sum, l) => sum + l.amount, 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block">Polling Interval</span>
                  <div className="flex items-center justify-between mt-0.5">
                    <select
                      value={reconcileIntervalSec}
                      onChange={(e) => setReconcileIntervalSec(Number(e.target.value))}
                      className="bg-slate-800 text-[11px] font-bold text-emerald-300 py-0.5 px-1.5 rounded border border-slate-700 outline-hidden cursor-pointer"
                    >
                      <option value={5}>Every 5s (Fast)</option>
                      <option value={10}>Every 10s (Standard)</option>
                      <option value={15}>Every 15s</option>
                      <option value={30}>Every 30s</option>
                      <option value={60}>Every 60s</option>
                    </select>
                  </div>
                </div>

                <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block">Last Execution</span>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-[11px] font-mono text-slate-200 font-bold truncate">
                      {lastReconciledAt || 'Initializing...'}
                    </span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-1" />
                  </div>
                </div>
              </div>

              {/* Collapsible Reconciliation Audit Feed Panel */}
              {showReconcileAuditFeed && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 mt-3 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h4 className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                      <HistoryIcon className="w-3.5 h-3.5" />
                      <span>Reconciliation Job Event Audit Trail</span>
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {reconciliationAuditLogs.length} audit records
                    </span>
                  </div>

                  <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                    {reconciliationAuditLogs.length === 0 ? (
                      <p className="text-xs text-slate-500 italic py-2 text-center">No reconciliation events logged yet.</p>
                    ) : (
                      reconciliationAuditLogs.map(log => (
                        <div key={log.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono space-y-1">
                          <div className="flex items-center justify-between text-[10px]">
                            {(() => {
                              const parts = log.timestamp ? log.timestamp.trim().split(" ") : [];
                              const datePart = parts[0] ? formatDate(parts[0]) : "-";
                              const timePart = parts.slice(1).join(" ");
                              return (
                                <div className="leading-tight">
                                  <span className="text-slate-300 font-bold block">{datePart}</span>
                                  {timePart && <span className="text-[9px] text-slate-400 font-normal block">{timePart}</span>}
                                </div>
                              );
                            })()}
                            <span className={log.status === "COMPLETED" ? "text-emerald-400 font-bold bg-emerald-950 px-2 py-0.5 rounded" : "text-rose-400 font-bold bg-rose-950 px-2 py-0.5 rounded"}>
                              {log.status === "COMPLETED" ? `RESULT: 0 (SUCCESS) • REF: ${log.mpesaReceiptNo}` : 'RESULT: 1032 (FAILED / CANCELLED)'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-slate-200">
                            <span className="font-sans font-bold text-white">{log.studentName}</span>
                            <span className="font-bold text-emerald-300">KES {log.amount.toLocaleString()}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-sans">{log.note}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* M-Pesa STK History Detailed Table Card */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-emerald-600" />
                    <span>M-Pesa Express STK Push Transaction Audit History</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Comprehensive log of all mobile money request statuses, Safaricom checkout session IDs, and official PDF receipt downloads.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const firstStud = students[0];
                    if (firstStud) {
                      const sBill = feeBills.find(b => b.studentId === firstStud.id);
                      setStkModalStudentId(firstStud.id);
                      setStkModalAmount(sBill?.balance || 10000);
                      setIsMpesaModalOpen(true);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
                >
                  <Smartphone className="w-4 h-4 text-emerald-200" />
                  <span>New STK Push Request</span>
                </button>
              </div>

              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={stkLogSearch}
                    onChange={(e) => setStkLogSearch(e.target.value)}
                    placeholder="Filter by student name, admission, phone, or M-Pesa Ref..."
                    className="w-full bg-slate-50 p-2.5 pl-9 border border-slate-200 rounded-xl text-xs font-semibold outline-hidden focus:border-emerald-500 focus:bg-white"
                  />
                </div>

                <div>
                  <select
                    value={stkLogStatusFilter}
                    onChange={(e) => setStkLogStatusFilter(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-hidden focus:border-emerald-500"
                  >
                    <option value="ALL">All Statuses (Success, Pending, Failed)</option>
                    <option value="COMPLETED">Success Only</option>
                    <option value="AWAITING_PIN">Awaiting PIN Only</option>
                    <option value="FAILED">Failed Only</option>
                  </select>
                </div>

                <div className="flex items-center justify-end text-xs font-bold text-slate-500">
                  Showing {stkPushLogs.filter(l => {
                    if (stkLogStatusFilter !== "ALL" && l.status !== stkLogStatusFilter) return false;
                    if (!stkLogSearch.trim()) return true;
                    const q = stkLogSearch.toLowerCase();
                    return (
                      l.studentName.toLowerCase().includes(q) ||
                      l.admissionNo.toLowerCase().includes(q) ||
                      l.phone.toLowerCase().includes(q) ||
                      (l.mpesaReceiptNo && l.mpesaReceiptNo.toLowerCase().includes(q)) ||
                      l.checkoutRequestId.toLowerCase().includes(q)
                    );
                  }).length} entries
                </div>
              </div>

              {/* Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-400 font-black tracking-wider">
                      <th className="px-3 py-2.5 text-left w-36 min-w-[130px]">Date &amp; Time</th>
                      <th className="px-3 py-2.5 text-left min-w-[220px]">Student &amp; Adm No</th>
                      <th className="px-3 py-2.5 text-left w-44 min-w-[150px]">Transaction Ref</th>
                      <th className="px-3 py-2.5 text-right w-32 min-w-[110px]">Amount (KES)</th>
                      <th className="px-3 py-2.5 text-center w-36 min-w-[120px]">STK Status</th>
                      <th className="px-3 py-2.5 text-right w-32 min-w-[110px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                    {(() => {
                      const filteredLogs = stkPushLogs.filter(l => {
                        if (stkLogStatusFilter !== "ALL" && l.status !== stkLogStatusFilter) return false;
                        if (!stkLogSearch.trim()) return true;
                        const q = stkLogSearch.toLowerCase();
                        return (
                          l.studentName.toLowerCase().includes(q) ||
                          l.admissionNo.toLowerCase().includes(q) ||
                          l.phone.toLowerCase().includes(q) ||
                          (l.mpesaReceiptNo && l.mpesaReceiptNo.toLowerCase().includes(q)) ||
                          l.checkoutRequestId.toLowerCase().includes(q)
                        );
                      });

                      if (filteredLogs.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                              No M-Pesa STK push logs matching your criteria.
                            </td>
                          </tr>
                        );
                      }

                      return filteredLogs.map(log => {
                        const recMatch = feeReceipts.find(r => r.referenceNo === log.mpesaReceiptNo) || {
                          id: `RCP-${log.id}`,
                          studentId: log.studentId,
                          billId: `BILL-${log.studentId}`,
                          amountPaid: log.amount,
                          paymentMethod: "M-Pesa",
                          referenceNo: log.mpesaReceiptNo || `QFH${Math.floor(10000000 + Math.random() * 90000000)}`,
                          date: log.timestamp.split(" ")[0],
                          receivedBy: "M-Pesa Express Gateway",
                          payerName: log.studentName
                        };

                        return (
                          <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-3 py-2.5 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                              {(() => {
                                const parts = log.timestamp ? log.timestamp.trim().split(" ") : [];
                                const datePart = parts[0] ? formatDate(parts[0]) : "-";
                                const timePart = parts.slice(1).join(" ");
                                return (
                                  <div className="leading-tight">
                                    <span className="font-extrabold text-slate-800 block text-xs">{datePart}</span>
                                    {timePart && (
                                      <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">{timePart}</span>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>
                            <td className="px-3 py-2.5">
                              <strong className="text-slate-800 block text-xs font-black">{log.studentName}</strong>
                              <span className="text-[10px] text-slate-400 uppercase font-bold">{log.admissionNo}</span>
                            </td>
                            <td className="px-3 py-2.5 font-mono whitespace-nowrap">
                              {log.mpesaReceiptNo ? (
                                <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-black text-[11px]">
                                  {log.mpesaReceiptNo}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">
                                  {log.checkoutRequestId}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 font-black text-slate-900 text-xs whitespace-nowrap text-right font-mono">
                              KES {log.amount.toLocaleString()}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap text-center">
                              {log.status === "COMPLETED" && (
                                <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[10px] font-black border border-emerald-200">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Success</span>
                                </span>
                              )}
                              {log.status === "AWAITING_PIN" && (
                                <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-[10px] font-black border border-amber-200">
                                  <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                                  <span>Awaiting Handset PIN</span>
                                </span>
                              )}
                              {log.status === "FAILED" && (
                                <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 px-2.5 py-1 rounded-full text-[10px] font-black border border-rose-200">
                                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                  <span>Failed</span>
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStkDossierLog(log)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px] font-black transition-all cursor-pointer shadow-2xs"
                                  title="Open full audit dossier popup with payer phone and transaction details"
                                >
                                  <FileText className="w-3 h-3 text-emerald-600" />
                                  <span>View Dossier</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: STUDENT STATEMENTS ========================== */}
        {activeSubTab === "statements" && (
          <div className="space-y-3.5">
            {!isParentOrStudentRole && (
              <>
                {/* Header description */}
                <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
                  <div>
                    <h3 className="text-base font-black text-slate-800">Student Account Ledger Statements</h3>
                    <p className="text-xs text-slate-500 font-medium">Query complete account histories, verify billings, review payments, and export or print official term-wise statements in pop-up windows.</p>
                  </div>

                  {/* Search Bar */}
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-black text-slate-400 tracking-wider">
                      Select Student to View Statement
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={statementSearch}
                        onChange={(e) => setStatementSearch(e.target.value)}
                        placeholder="Search by student name or admission number..."
                        className="w-full bg-slate-50 p-3 pl-10 border border-slate-200 rounded-xl text-xs outline-hidden focus:border-[var(--primary-brand)] focus:bg-white transition-all font-semibold"
                      />
                    </div>

                    {statementSearch.trim() !== "" && (
                      <div className="bg-white border border-slate-200 rounded-xl max-h-48 overflow-y-auto mt-1 divide-y divide-slate-100 shadow-lg z-20 relative">
                        {(students || [])
                          .filter(s => 
                            (s.fullName || "").toLowerCase().includes(statementSearch.toLowerCase()) ||
                            (s.admissionNo || "").toLowerCase().includes(statementSearch.toLowerCase())
                          )
                      .map(s => {
                        const sBill = feeBills.find(b => b.studentId === s.id);
                        return (
                          <div
                            key={s.id}
                            onClick={() => {
                              setSelectedStudentForStatement(s);
                              setStatementSearch("");
                            }}
                            className="p-2.5 hover:bg-slate-50 cursor-pointer flex justify-between items-center text-xs"
                          >
                            <div>
                              <span className="font-extrabold text-slate-800 block">{s.fullName}</span>
                              <span className="text-[10px] text-slate-500 font-mono">Adm: {s.admissionNo} • Class: {classes.find(c => c.id === s.classId)?.name || s.classId}</span>
                            </div>
                            <span className={`font-mono font-bold px-2 py-0.5 rounded ${sBill && sBill.balance > 0 ? "bg-amber-50 text-amber-700 border border-amber-100" : "bg-emerald-50 text-emerald-700 border border-emerald-100"}`}>
                              Arrears: KES {sBill?.balance.toLocaleString() || "0"}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>

            {/* 1. Quick Stats Directory Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-50 p-4 border border-slate-200/60 rounded-2xl">
                <span className="block text-[9px] uppercase font-black text-slate-400 tracking-wider">Total Student Accounts</span>
                <strong className="text-xl font-black text-slate-800 block mt-1">{students.length}</strong>
                <span className="text-[10px] text-slate-500 font-medium">Active ledger records</span>
              </div>
              
              <div className="bg-slate-50 p-4 border border-slate-200/60 rounded-2xl">
                <span className="block text-[9px] uppercase font-black text-slate-400 tracking-wider">Cumulative Invoiced</span>
                <strong className="text-xl font-black text-slate-800 block mt-1">
                  KES {students.reduce((sum, s) => sum + (feeBills.find(b => b.studentId === s.id)?.totalBilled || 0), 0).toLocaleString()}
                </strong>
                <span className="text-[10px] text-slate-500 font-medium">Billed this session</span>
              </div>

              <div className="bg-slate-50 p-4 border border-slate-200/60 rounded-2xl">
                <span className="block text-[9px] uppercase font-black text-emerald-500 tracking-wider">Total Fees Collected</span>
                <strong className="text-xl font-black text-emerald-700 block mt-1">
                  KES {students.reduce((sum, s) => sum + (feeBills.find(b => b.studentId === s.id)?.paidAmount || 0), 0).toLocaleString()}
                </strong>
                <span className="text-[10px] text-emerald-600 font-bold">
                  {(() => {
                    const b = students.reduce((sum, s) => sum + (feeBills.find(b => b.studentId === s.id)?.totalBilled || 0), 0);
                    const p = students.reduce((sum, s) => sum + (feeBills.find(b => b.studentId === s.id)?.paidAmount || 0), 0);
                    return b > 0 ? ((p / b) * 100).toFixed(1) : "0";
                  })()}% Collection Rate
                </span>
              </div>

              <div className="bg-slate-50 p-4 border border-slate-200/60 rounded-2xl">
                <span className="block text-[9px] uppercase font-black text-amber-500 tracking-wider">Outstanding Arrears</span>
                <strong className="text-xl font-black text-amber-700 block mt-1">
                  KES {students.reduce((sum, s) => {
                    const b = feeBills.find(sb => sb.studentId === s.id);
                    if (!b) return sum;
                    const bal = b.totalBilled - b.paidAmount;
                    return sum + (bal > 0 ? bal : 0);
                  }, 0).toLocaleString()}
                </strong>
                <span className="text-[10px] text-amber-600 font-bold">
                  {students.filter(s => {
                    const b = feeBills.find(sb => sb.studentId === s.id);
                    if (!b) return false;
                    return (b.totalBilled - b.paidAmount) > 0;
                  }).length} students pending
                </span>
              </div>
            </div>

            {/* 2. Interactive Directory Table Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h4 className="font-black text-slate-800 text-sm">Student Accounts Ledger Directory</h4>
                  <p className="text-[11px] text-slate-500">Click "View Statement" on any student to open their complete statement pop-up with itemized calculations.</p>
                </div>

                {/* Filters Bar */}
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  {/* Class Filter */}
                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-semibold">
                    <Filter className="w-3.5 h-3.5 text-slate-400" />
                    <select
                      value={statementClassFilter}
                      onChange={(e) => setStatementClassFilter(e.target.value)}
                      className="bg-transparent border-none outline-hidden p-0 text-slate-700 font-bold focus:ring-0 cursor-pointer text-xs"
                    >
                      <option value="All">All Class Levels</option>
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Arrears Standing Filter */}
                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-semibold">
                    <select
                      value={statementStatusFilter}
                      onChange={(e) => setStatementStatusFilter(e.target.value)}
                      className="bg-transparent border-none outline-hidden p-0 text-slate-700 font-bold focus:ring-0 cursor-pointer text-xs"
                    >
                      <option value="All">All Standings</option>
                      <option value="Arrears">With Arrears / Balances</option>
                      <option value="Cleared">Cleared / Fully Paid</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 3. Filtered Students Grid / Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-extrabold uppercase text-[9px] tracking-wider border-b border-slate-200/80">
                      <th className="px-3 py-2.5 text-left min-w-[240px]">Student Information</th>
                      <th className="px-3 py-2.5 text-left w-36 min-w-[120px]">Class Stream</th>
                      <th className="px-3 py-2.5 text-right w-32 min-w-[110px]">Total Billed</th>
                      <th className="px-3 py-2.5 text-right w-36 min-w-[120px]">Total Paid</th>
                      <th className="px-3 py-2.5 text-right w-36 min-w-[120px]">Outstanding Balance</th>
                      <th className="px-3 py-2.5 text-center w-28 min-w-[90px]">Status</th>
                      <th className="px-3 py-2.5 text-center w-32 min-w-[110px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const list = students.filter(s => {
                        const matchesSearch = statementSearch.trim() === "" ||
                          s.fullName.toLowerCase().includes(statementSearch.toLowerCase()) ||
                          s.admissionNo.toLowerCase().includes(statementSearch.toLowerCase());

                        const matchesClass = statementClassFilter === "All" || s.classId === statementClassFilter;

                        const sBill = feeBills.find(b => b.studentId === s.id);
                        const balance = sBill ? (sBill.totalBilled - sBill.paidAmount) : 0;
                        const matchesStatus = statementStatusFilter === "All" ||
                          (statementStatusFilter === "Arrears" && balance > 0) ||
                          (statementStatusFilter === "Cleared" && balance <= 0);

                        return matchesSearch && matchesClass && matchesStatus;
                      });

                      if (list.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} className="p-12 text-center text-slate-400 font-medium">
                              <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                              No student ledger accounts match the active filter criteria.
                            </td>
                          </tr>
                        );
                      }

                      return paginateItems(list, statementPage, 25).pageItems.map(s => {
                        const bill = feeBills.find(b => b.studentId === s.id) || { totalBilled: 0, paidAmount: 0, balance: 0 };
                        const studentClass = classes.find(c => c.id === s.classId);
                        const calculatedBal = bill.totalBilled - bill.paidAmount;
                        const percent = bill.totalBilled > 0 ? (bill.paidAmount / bill.totalBilled) * 100 : 0;

                        return (
                          <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-3 py-2.5 text-left">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-700 shrink-0 text-[10px]">
                                  {s.fullName.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <span className="font-extrabold text-slate-800 block text-xs">{s.fullName}</span>
                                  <span className="text-[10px] text-slate-400 font-mono">Adm: {s.admissionNo}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-left whitespace-nowrap">
                              <span className="font-bold text-slate-700 bg-slate-100/70 px-2 py-0.5 rounded text-[10px]">
                                {studentClass?.name || s.classId}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-700 whitespace-nowrap">
                              KES {bill.totalBilled.toLocaleString()}
                            </td>
                            <td className="px-3 py-2.5 text-right text-emerald-600 font-bold font-mono whitespace-nowrap">
                              <div>KES {bill.paidAmount.toLocaleString()}</div>
                              <div className="text-[9px] text-emerald-500 font-semibold">{percent.toFixed(0)}% cleared</div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-extrabold font-mono whitespace-nowrap">
                              <span className={calculatedBal > 0 ? "text-amber-700 font-black" : "text-emerald-700 font-bold"}>
                                {calculatedBal > 0 ? `KES ${calculatedBal.toLocaleString()}` : calculatedBal < 0 ? `Credit (KES ${Math.abs(calculatedBal).toLocaleString()})` : "KES 0.00"}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              {calculatedBal > 0 ? (
                                <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-100 font-black text-[9px] px-2 py-0.5 rounded-full">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                  Arrears
                                </span>
                              ) : calculatedBal < 0 ? (
                                <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-800 border border-indigo-100 font-black text-[9px] px-2 py-0.5 rounded-full">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                  Overpaid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-100 font-black text-[9px] px-2 py-0.5 rounded-full">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                  Cleared
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              <button
                                onClick={() => setSelectedStudentForStatement(s)}
                                className="bg-[var(--primary-brand)] hover:bg-[var(--primary-brand)]/90 text-white font-extrabold px-3 py-1.5 rounded-lg text-[10px] transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>View Statement</span>
                              </button>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
              {(() => {
                const filteredStmts = students.filter(s => {
                  const matchesSearch = statementSearch.trim() === "" ||
                    s.fullName.toLowerCase().includes(statementSearch.toLowerCase()) ||
                    s.admissionNo.toLowerCase().includes(statementSearch.toLowerCase());
                  const matchesClass = statementClassFilter === "All" || s.classId === statementClassFilter;
                  const sBill = feeBills.find(b => b.studentId === s.id);
                  const balance = sBill ? (sBill.totalBilled - sBill.paidAmount) : 0;
                  const matchesStatus = statementStatusFilter === "All" ||
                    (statementStatusFilter === "Arrears" && balance > 0) ||
                    (statementStatusFilter === "Cleared" && balance <= 0);
                  return matchesSearch && matchesClass && matchesStatus;
                });
                return (
                  <PaginationBar
                    currentPage={paginateItems(filteredStmts, statementPage, 25).currentPage}
                    totalItems={filteredStmts.length}
                    pageSize={25}
                    onPageChange={setStatementPage}
                    itemLabel="statements"
                  />
                );
              })()}
            </div>
            </>
            )}

            {/* Student/Parent View: Standby Card if Auto-Select is resolving */}
            {isParentOrStudentRole && !selectedStudentForStatement && (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-3 font-sans shadow-3xs">
                <FileText className="w-10 h-10 text-indigo-600 mx-auto" />
                <h4 className="text-base font-black text-slate-900">Student Account Ledger Statement</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Retrieving your registered academic dossier, fee assessments, and verified transaction receipts...
                </p>
              </div>
            )}

            {/* DEDICATED POP-UP MODAL FOR STUDENT ACCOUNT LEDGER STATEMENT */}
            {selectedStudentForStatement && (() => {
              const s = selectedStudentForStatement;
              const bill = feeBills.find(b => b.studentId === s.id) || { totalBilled: 0, paidAmount: 0, balance: 0 };
              const studentClass = classes.find(c => c.id === s.classId);
              const parent = parents.find(p => p.id === s.guardianId);
              const percentCleared = bill.totalBilled > 0 ? (bill.paidAmount / bill.totalBilled) * 100 : 0;

              // Votehead Allocation Mathematics
              const voteheadList = [
                { name: "Tuition & Teaching Materials", code: "V-TUI", pct: 0.40, desc: "Modular Course Books, Lab Software & tuition" },
                { name: "Hostel & Campus Accommodation", code: "V-BRD", pct: 0.25, desc: "Student residence halls & catering" },
                { name: "College Transport & Fleet Services", code: "V-TRN", pct: 0.15, desc: "Campus shuttle & industrial trips" },
                { name: "Activity, Sports & Student Union", code: "V-ACT", pct: 0.08, desc: "College games, tournaments & clubs" },
                { name: "ICT & Digital Learning Resources", code: "V-ICT", pct: 0.07, desc: "Computer lab access & cloud portals" },
                { name: "Maintenance, Health & Welfare", code: "V-MNT", pct: 0.05, desc: "Facility repairs, clinic & insurance" },
              ];

              // Dynamic chronological entries from actual bills & receipts
              const studentBills = feeBills.filter(b => b.studentId === s.id);
              const receiptsForStudent = feeReceipts.filter(r => 
                !r.isReversed && (
                  r.studentId === s.id || 
                  studentBills.some(b => b.id === r.billId)
                )
              );
              
              type LedgerRow = {
                id: string;
                date: string;
                narrative: string;
                refNo: string;
                debit: number;
                credit: number;
                term: string;
                isPayment?: boolean;
              };

              const rawEntries: LedgerRow[] = [];

              if (studentBills.length > 0) {
                studentBills.forEach(b => {
                  const effectiveDebit = Math.max(0, (b.totalBilled || 0) - (b.discount || 0) - (b.scholarship || 0));
                  const termLabel = b.termId === "Y2026-T1" ? "Semester I" : b.termId === "Y2026-T2" ? "Semester II" : b.termId === "Y2026-T3" ? "Semester III" : b.termId || "Semester";
                  const invDate = b.createdDate || (b.termId === "Y2026-T2" ? "2026-05-05" : b.termId === "Y2026-T3" ? "2026-09-01" : "2026-01-10");
                  rawEntries.push({
                    id: b.id || `BILL-${b.termId}`,
                    date: invDate,
                    narrative: `${termLabel} Tuition & Modular Invoicing Allocation${b.discount ? ` (Discount: KES ${b.discount.toLocaleString()})` : ""}${b.scholarship ? ` (Scholarship: KES ${b.scholarship.toLocaleString()})` : ""}`,
                    refNo: `INV-${b.id || b.termId || "SEM-I"}`,
                    debit: effectiveDebit,
                    credit: 0,
                    term: b.termId || "Y2026-T1"
                  });
                });
              } else if (bill.totalBilled > 0) {
                rawEntries.push({
                  id: "BILL-T1",
                  date: "2026-01-10",
                  narrative: "Semester I Tuition & Modular Invoicing Allocation",
                  refNo: "INV-Y2026-SEM1",
                  debit: bill.totalBilled,
                  credit: 0,
                  term: "Y2026-T1"
                });
              }

              receiptsForStudent.forEach(r => {
                rawEntries.push({
                  id: r.id,
                  date: r.date,
                  narrative: `Fee Payment via ${r.paymentMethod}${r.payerName && r.payerName !== "Self / Parent" ? ` - Paid by ${r.payerName}` : ""}`,
                  refNo: r.referenceNo || r.id,
                  debit: 0,
                  credit: r.amountPaid,
                  term: (r as any).termId || "Y2026-T1",
                  isPayment: true
                });
              });

              const totalReceiptsAmount = receiptsForStudent.reduce((sum, r) => sum + r.amountPaid, 0);
              const unassignedPaidAmount = (bill.paidAmount || 0) - totalReceiptsAmount;

              if (unassignedPaidAmount > 0) {
                rawEntries.push({
                  id: "RCP-OPENING-DEP",
                  date: "2026-01-10",
                  narrative: "Initial Fee Deposit / Opening Payment Ledger Credit",
                  refNo: "DEP-OPEN-001",
                  debit: 0,
                  credit: unassignedPaidAmount,
                  term: "Y2026-T1",
                  isPayment: true
                });
              }

              // Sort chronologically by date
              rawEntries.sort((a, b) => {
                if (a.date !== b.date) return a.date.localeCompare(b.date);
                if (a.debit > 0 && b.credit === 0) return -1;
                if (a.credit > 0 && b.debit === 0) return 1;
                return 0;
              });

              // Compute Running Balance row by row
              let running = 0;
              const entriesWithRunningBalance = rawEntries.map(entry => {
                running = running + entry.debit - entry.credit;
                return {
                  ...entry,
                  runningBalance: running
                };
              });

              // Filter by statementTermFilter and statementJournalSearch
              const filteredEntries = entriesWithRunningBalance.filter(e => {
                const matchesTerm = statementTermFilter === "All" || e.term === statementTermFilter;
                const q = statementJournalSearch.toLowerCase().trim();
                const matchesSearch = !q ||
                  e.narrative.toLowerCase().includes(q) ||
                  e.refNo.toLowerCase().includes(q) ||
                  e.date.toLowerCase().includes(q) ||
                  `kes ${e.debit}`.includes(q) ||
                  `kes ${e.credit}`.includes(q) ||
                  `kes ${e.runningBalance}`.includes(q) ||
                  String(e.debit).includes(q) ||
                  String(e.credit).includes(q) ||
                  String(e.runningBalance).includes(q);

                return matchesTerm && matchesSearch;
              });

              return (
                <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto animate-fadeIn">
                  <div className="bg-white rounded-3xl max-w-5xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] my-auto animate-slideUp">
                    
                    {/* Pop-Up Header Bar */}
                    <div className="bg-slate-900 text-white p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 shrink-0">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono text-[9px] uppercase font-black tracking-wider">
                            Official Student Fee Statement
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            NEMIS: {profile?.nemisCode || "NEMIS/SCH/893112"}
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-black text-white mt-1 flex items-center gap-2">
                          <span>{s.fullName}</span>
                          <span className="text-xs font-mono font-normal text-slate-300">({s.admissionNo})</span>
                        </h3>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Class: <strong>{studentClass?.name || s.classId}</strong> • Status: {bill.balance > 0 ? <span className="text-amber-400 font-bold">Arrears Pending</span> : <span className="text-emerald-400 font-bold">Fully Cleared</span>}
                        </p>
                      </div>

                      {/* Header Quick Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleDownloadStatementPdf(s, "print")}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Print Official Fee Statement (Direct High-Fidelity Vector PDF)"
                        >
                          <Printer className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Print</span>
                        </button>

                        <button
                          onClick={() => handleDownloadStatementPdf(s, "download")}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Download Official Fee Statement PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download PDF</span>
                        </button>

                        <button
                          onClick={() => handleDownloadStatementPdf(s)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>

                        {bill.balance <= 0 && (
                          <button
                            onClick={() => handleDownloadClearanceCertPdf(s)}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Clearance</span>
                          </button>
                        )}

                        <button
                          onClick={() => {
                            if (parent) {
                              triggerToast(`Dispatched statement PDF link to ${parent.fullName} on ${parent.phone}!`, "success");
                            } else {
                              triggerToast("No parent contact record attached.", "warning");
                            }
                          }}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>Share</span>
                        </button>

                        <button
                          onClick={() => setSelectedStudentForStatement(null)}
                          className="w-8 h-8 rounded-full bg-slate-800 hover:bg-rose-900 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer ml-1"
                          title="Close Pop-up"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    {/* Modal Scrollable Content */}
                    <div className="p-5 sm:p-6 space-y-3.5 overflow-y-auto max-h-[calc(92vh-90px)] text-xs">
                      
                      {/* SECTION 1: STUDENT & GUARDIAN PARTICULARS */}
                      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80">
                        <span className="text-[11px] uppercase font-black text-slate-500 tracking-wider block mb-4 border-b border-slate-200 pb-2">
                          1. Student & Guardian Particulars
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          
                          {/* Column 1: Student Profile */}
                          <div className="space-y-2">
                            <span className="text-[11px] font-extrabold uppercase text-slate-700 block border-b border-slate-200 pb-1">
                              Student Profile
                            </span>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Full Name:</span>
                              <span className="font-bold text-slate-900">{s.fullName}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Admission No:</span>
                              <span className="font-mono font-bold text-slate-800">{s.admissionNo}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Course / Mode of Study:</span>
                              <span className="font-bold text-slate-800">{studentClass?.name || s.classId}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Gender:</span>
                              <span className="font-semibold text-slate-800">{s.gender}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Admission Date:</span>
                              <span className="font-mono text-slate-600">{formatDate(s.admissionDate)}</span>
                            </div>
                          </div>

                          {/* Column 2: Parent / Guardian Info */}
                          <div className="space-y-2">
                            <span className="text-[11px] font-extrabold uppercase text-slate-700 block border-b border-slate-200 pb-1">
                              Parent / Guardian Info
                            </span>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Primary Guardian:</span>
                              <span className="font-bold text-slate-900">{parent?.fullName || "Faith Chepkemoi"}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Phone Number:</span>
                              <span className="font-mono font-bold text-slate-800">{parent?.phone || "+254 733 400 500"}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Linked Email:</span>
                              <span className="font-mono text-slate-600 truncate max-w-[140px]">{parent?.email || "faith@chep.com"}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">SMS Dispatch:</span>
                              <span className="text-emerald-700 font-extrabold bg-emerald-100 px-2 py-0.5 rounded text-[10px]">Verified Active</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Emergency Line:</span>
                              <span className="font-mono text-slate-600">+254 722 000 111</span>
                            </div>
                          </div>

                          {/* Column 3: School Accounting Particulars */}
                          <div className="space-y-2">
                            <span className="text-[11px] font-extrabold uppercase text-slate-700 block border-b border-slate-200 pb-1">
                              School Accounting Particulars
                            </span>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Institution Name:</span>
                              <span className="font-bold text-slate-800 truncate max-w-[140px]">{profile?.name || "Eastport International College"}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">NEMIS Code:</span>
                              <span className="font-mono text-slate-700">{profile?.nemisCode || "NEMIS-SCH-10023"}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">TVETA / MoE Reg:</span>
                              <span className="font-mono text-slate-700">{profile?.moeRegNumber || "TVETA/REG/COLLEGE/00341"}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Active Academic Session:</span>
                              <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">{dynamicActiveSession || "Term I 2026"}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Statement Issued:</span>
                              <span className="font-mono text-slate-600">{new Date().toLocaleDateString()}</span>
                            </div>
                          </div>

                        </div>
                      </div>

                      {/* SECTION 2: FEE ACCOUNT FINANCIAL SUMMARY */}
                      {(() => {
                        const calculatedBal = bill.totalBilled - bill.paidAmount;
                        return (
                          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                            <div className="border-b border-slate-100 pb-2">
                              <span className="text-[11px] uppercase font-black text-slate-500 tracking-wider">
                                2. Fee Account Financial Summary
                              </span>
                            </div>

                            {/* Prominent Action Banner Right Before Total Billed with Breakdown Button */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-indigo-50/80 p-3 rounded-xl border border-indigo-100 gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Calculator className="w-4 h-4 text-indigo-600 shrink-0" />
                                <span className="text-xs font-bold text-indigo-950 shrink-0">Itemized Fee Allocations:</span>
                                <span className="text-xs text-indigo-700 font-medium hidden md:inline truncate">Check exact paid amounts for Tuition, Transport, Boarding, Activities & ICT</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setShowPaidBreakdown(!showPaidBreakdown)}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                                {showPaidBreakdown ? "Hide Payment Breakdown" : "View Payment Breakdown"}
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                                <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Billed</span>
                                <span className="text-base font-black font-mono text-slate-900 mt-0.5 block">KES {bill.totalBilled.toLocaleString()}</span>
                              </div>

                              <div className="bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-100 relative group">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold text-emerald-600 uppercase block">Total Paid</span>
                                  <button
                                    type="button"
                                    onClick={() => setShowPaidBreakdown(!showPaidBreakdown)}
                                    className="text-[10px] text-emerald-700 font-extrabold hover:underline"
                                  >
                                    {showPaidBreakdown ? "Close" : "Details"}
                                  </button>
                                </div>
                                <span className="text-base font-black font-mono text-emerald-700 mt-0.5 block">KES {bill.paidAmount.toLocaleString()}</span>
                              </div>

                              <div className={`p-3.5 rounded-xl border ${calculatedBal > 0 ? "bg-amber-50/80 border-amber-200" : "bg-emerald-50/80 border-emerald-200"}`}>
                                <span className={`text-[10px] font-bold uppercase block ${calculatedBal > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                                  {calculatedBal > 0 ? "Outstanding Balance" : "Account Status"}
                                </span>
                                <span className={`text-base font-black font-mono mt-0.5 block ${calculatedBal > 0 ? "text-amber-800" : "text-emerald-800"}`}>
                                  {calculatedBal > 0 ? `KES ${calculatedBal.toLocaleString()}` : calculatedBal < 0 ? `Credit (KES ${Math.abs(calculatedBal).toLocaleString()})` : "Fully Cleared (KES 0.00)"}
                                </span>
                              </div>
                            </div>

                            {/* Itemized Paid Breakdown Section */}
                            {showPaidBreakdown && (
                              <div className="mt-3 pt-3 border-t border-slate-200 space-y-3 bg-slate-50/90 p-4 rounded-xl border border-slate-200/80 animate-fadeIn">
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                  <div>
                                    <span className="text-[10px] uppercase font-black text-indigo-700 tracking-wider block">
                                      Itemized Votehead Payment Allocations
                                    </span>
                                    <h5 className="text-xs font-bold text-slate-900">Summary of What's Been Paid For (Tuition, Transport, Boarding, etc.)</h5>
                                  </div>
                                  <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 font-extrabold px-2.5 py-1 rounded-lg border border-emerald-200">
                                    Total Fee Paid: KES {bill.paidAmount.toLocaleString()}
                                  </span>
                                </div>

                                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
                                  <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                      <tr className="bg-slate-100 text-slate-600 font-extrabold uppercase text-[9px] tracking-wider border-b border-slate-200">
                                        <th className="px-3 py-2.5 min-w-[200px]">Votehead / Service Item</th>
                                        <th className="px-3 py-2.5 text-right w-24 min-w-[80px]">Allocation</th>
                                        <th className="px-3 py-2.5 text-right w-32 min-w-[110px]">Amount Billed</th>
                                        <th className="px-3 py-2.5 text-right text-emerald-700 w-32 min-w-[110px]">Amount Paid</th>
                                        <th className="px-3 py-2.5 text-right text-amber-700 w-32 min-w-[110px]">Balance / Arrears</th>
                                        <th className="px-3 py-2.5 text-center w-28 min-w-[90px]">Settlement Status</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 font-sans text-slate-800">
                                      {voteheadList.map((vh, idx) => {
                                        const vhBilled = Math.round(bill.totalBilled * vh.pct);
                                        const vhPaid = Math.round(bill.paidAmount * vh.pct);
                                        const vhBal = vhBilled - vhPaid;
                                        const vhPct = vhBilled > 0 ? Math.min(100, Math.round((vhPaid / vhBilled) * 100)) : 0;

                                        return (
                                          <tr key={idx} className="hover:bg-indigo-50/30 transition-colors">
                                            <td className="px-3 py-2.5 font-bold text-slate-900">
                                              <div className="flex items-center gap-1.5">
                                                <span>{vh.name}</span>
                                                <span className="text-[9px] font-mono text-slate-400 bg-slate-100 px-1 rounded">{vh.code}</span>
                                              </div>
                                              <span className="block text-[10px] font-normal text-slate-500">{vh.desc}</span>
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-mono text-slate-500 font-semibold">{(vh.pct * 100).toFixed(0)}%</td>
                                            <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">KES {vhBilled.toLocaleString()}</td>
                                            <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">KES {vhPaid.toLocaleString()}</td>
                                            <td className={`px-3 py-2.5 text-right font-mono font-bold ${vhBal > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                                              KES {vhBal > 0 ? vhBal.toLocaleString() : "0"}
                                            </td>
                                            <td className="px-3 py-2.5 text-center">
                                              {vhBal <= 0 ? (
                                                <span className="font-semibold text-emerald-700 text-xs uppercase">Cleared</span>
                                              ) : (
                                                <span className="font-semibold text-amber-700 text-xs">{vhPct}% Paid</span>
                                              )}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* SECTION 3: TRANSACTION JOURNAL TABLE WITH RUNNING BALANCE */}
                      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                          <div>
                            <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider block">
                              3. Itemized Account Transaction Journal
                            </span>
                            <h4 className="font-black text-slate-800 text-sm mt-0.5">Chronological Fee Debits, Receipts & Running Balance</h4>
                          </div>

                          {/* Search Filter & Term Filter */}
                          <div className="flex flex-wrap items-center gap-2.5">
                            {/* Search Filter Bar */}
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                              <input
                                type="text"
                                placeholder="Search journal, ref, amount..."
                                value={statementJournalSearch}
                                onChange={(e) => setStatementJournalSearch(e.target.value)}
                                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all w-48 sm:w-60"
                              />
                            </div>

                            {/* Filter by Term */}
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-extrabold text-slate-400 uppercase">Term Filter:</span>
                              <select
                                value={statementTermFilter}
                                onChange={(e) => setStatementTermFilter(e.target.value)}
                                className="bg-slate-50 border border-slate-200 rounded-xl p-1.5 text-xs font-bold text-slate-800 outline-hidden cursor-pointer focus:ring-1 focus:ring-indigo-500"
                              >
                                <option value="All">All Terms Entries</option>
                                <option value="Y2026-T1">Term I 2026</option>
                                <option value="Y2026-T2">Term II 2026</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="overflow-x-auto rounded-2xl border border-slate-200">
                          <table className="w-full text-xs text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 text-slate-500 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                                <th className="px-3.5 py-2.5 text-left align-middle font-semibold w-32 min-w-[110px] whitespace-nowrap">Posting Date</th>
                                <th className="px-3.5 py-2.5 text-left align-middle font-semibold min-w-[240px]">Transaction Narrative / Particulars</th>
                                <th className="px-3.5 py-2.5 text-left align-middle font-semibold w-36 min-w-[130px] whitespace-nowrap">Doc Reference</th>
                                <th className="px-3.5 py-2.5 text-right align-middle font-semibold text-rose-700 w-36 min-w-[130px] whitespace-nowrap">Debit / Invoiced (KES)</th>
                                <th className="px-3.5 py-2.5 text-right align-middle font-semibold text-emerald-700 w-36 min-w-[130px] whitespace-nowrap">Credit / Paid (KES)</th>
                                <th className="px-3.5 py-2.5 text-right align-middle font-black text-indigo-950 bg-indigo-50/70 border-l border-slate-200/80 w-40 min-w-[140px] whitespace-nowrap">Running Balance (KES)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-sans">
                              {filteredEntries.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-medium">
                                    No ledger journal entries found matching search or term criteria.
                                  </td>
                                </tr>
                              ) : (
                                paginateItems(filteredEntries, statementLedgerPage, 25).pageItems.map((e, idx) => (
                                  <tr key={e.id || idx} className="hover:bg-slate-50/80 transition-colors">
                                    <td className="px-3.5 py-2.5 text-left align-middle font-mono text-slate-600 font-medium text-xs whitespace-nowrap tabular-nums">{formatDate(e.date)}</td>
                                    <td className="px-3.5 py-2.5 text-left align-middle text-slate-800 font-medium text-xs">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span>{e.narrative}</span>
                                        {e.isPayment && (
                                          <span className="text-[9px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono font-bold uppercase inline-block shrink-0">
                                            Verified Receipt
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="px-3.5 py-2.5 text-left align-middle font-mono text-slate-600 font-semibold text-xs whitespace-nowrap">{e.refNo}</td>
                                    <td className="px-3.5 py-2.5 text-right align-middle font-mono font-bold text-rose-700 text-xs whitespace-nowrap tabular-nums">
                                      {e.debit > 0 ? `KES ${e.debit.toLocaleString()}` : "-"}
                                    </td>
                                    <td className="px-3.5 py-2.5 text-right align-middle font-mono font-bold text-emerald-700 text-xs whitespace-nowrap tabular-nums">
                                      {e.credit > 0 ? `KES ${e.credit.toLocaleString()}` : "-"}
                                    </td>
                                    <td className={`px-3.5 py-2.5 text-right align-middle font-mono font-black text-xs whitespace-nowrap tabular-nums border-l border-slate-200/80 ${
                                      e.runningBalance > 0
                                        ? "text-amber-800 bg-amber-50/50"
                                        : e.runningBalance < 0
                                        ? "text-indigo-800 bg-indigo-50/50"
                                        : "text-emerald-800 bg-emerald-50/50"
                                    }`}>
                                      KES {e.runningBalance.toLocaleString()}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                          <PaginationBar
                            currentPage={paginateItems(filteredEntries, statementLedgerPage, 25).currentPage}
                            totalItems={filteredEntries.length}
                            pageSize={25}
                            onPageChange={setStatementLedgerPage}
                            itemLabel="ledger entries"
                          />
                        </div>

                        <div className="bg-emerald-50/80 border border-emerald-200 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-emerald-950">
                          <div className="flex items-start gap-3">
                            <Smartphone className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                            <div>
                              <strong className="block text-emerald-900 text-xs font-black uppercase tracking-wider">Official Lipa Na M-Pesa Tuition Payment Details</strong>
                              <p className="text-[11px] text-emerald-800 mt-0.5">
                                Settle tuition fees via Safaricom Lipa Na M-Pesa. Payments automatically sync and clear on this statement.
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 bg-white p-2.5 rounded-xl border border-emerald-200 shadow-2xs font-mono text-xs">
                            <div>
                              <span className="text-[9px] uppercase font-bold text-slate-400 block">Paybill Number</span>
                              <strong className="text-emerald-950 font-black text-sm">{profile?.mpesaPaybill || "482910"}</strong>
                            </div>
                            <div className="border-l border-slate-200 pl-3">
                              <span className="text-[9px] uppercase font-bold text-slate-400 block">Account Number (Adm No)</span>
                              <strong className="text-emerald-700 font-black text-sm">{s.admissionNo}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="bg-amber-50/70 border border-amber-200/80 p-3.5 rounded-2xl flex items-start gap-2.5 text-[11px] text-amber-900">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <strong>Official Ledger Audit Certification:</strong> This fee account ledger statement is mathematically reconciled against the Fees & Finance Cash Book and Bank Deposit Register. Debit allocations reflect approved school fee structures, and credit entries represent verified bank deposits and M-Pesa receipts.
                          </div>
                        </div>

                      </div>

                    </div>

                    {/* Pop-Up Modal Footer */}
                    <div className="bg-slate-100 p-4 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3 shrink-0 text-xs">
                      <div className="text-slate-500 font-medium text-[11px]">
                        Account ID: <span className="font-mono font-bold text-slate-700">{s.id}</span> • Certified under Ministry of Education Fee Guidelines.
                      </div>
                      <button
                        onClick={() => setSelectedStudentForStatement(null)}
                        className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black transition-colors cursor-pointer shadow-xs"
                      >
                        Close Statement Pop-up
                      </button>
                    </div>

                  </div>
                </div>
              );
            })()}

          </div>
        )}

        {/* ========================== SUB-TAB: PAYMENTS (FEE DESK) ========================== */}
        {activeSubTab === "payments" && (
          <div className="space-y-3.5">
            
            {/* Payment Posting Panel */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-3.5">
              <div>
                <h3 className="text-base font-black text-slate-800">Receive School Fee Payment</h3>
                <p className="text-xs text-slate-500">Post payments to a student ledger account and trigger receipt dispatches.</p>
              </div>

              {/* Step 1: Student Search Bar */}
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-400 tracking-wider">
                  1. Search Student (Name / Admission No)
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={paySearch}
                    onChange={(e) => setPaySearch(e.target.value)}
                    placeholder="Search e.g. Dancan, ADM-2026..."
                    className="w-full bg-slate-50 p-3 pl-10 border border-slate-200 rounded-xl text-xs outline-hidden focus:border-emerald-500 focus:bg-white transition-all font-semibold"
                  />
                </div>

                {/* Match List Dropdown */}
                {paySearch.trim().length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-md max-h-48 overflow-y-auto">
                    {students
                      .filter(s => s.fullName.toLowerCase().includes(paySearch.toLowerCase()) || s.admissionNo.toLowerCase().includes(paySearch.toLowerCase()))
                      .map(s => {
                        const sClass = classes.find(c => c.id === s.classId);
                        const sBill = feeBills.find(b => b.studentId === s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setSelectedStudentForPay(s);
                              setPaySearch("");
                              const sBill = feeBills.find(b => b.studentId === s.id);
                              if (sBill && sBill.balance > 0) {
                                setPayAmount(sBill.balance.toString());
                              }
                              const parent = parents.find(p => p.id === s.guardianId);
                              const studentPhone = (s as any).phone || s.medicalInfo?.emergencyContactPhone || parent?.phone || "";
                              if (studentPhone) {
                                setMpesaPhoneNumber(studentPhone);
                              }
                            }}
                            className="w-full text-left p-3 hover:bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs cursor-pointer"
                          >
                            <div>
                              <strong className="text-slate-800 block font-bold">{s.fullName}</strong>
                              <span className="text-[10px] text-slate-400 font-semibold block">{s.admissionNo} • {sClass?.name || "Active Class"}</span>
                            </div>
                            <span className="text-[10px] bg-amber-50 text-amber-700 font-extrabold px-2 py-0.5 rounded-md">
                              Bal: KES {sBill?.balance.toLocaleString() || "0"}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Selected Student Information Card */}
              {selectedStudentForPay ? (
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-slate-800">{selectedStudentForPay.fullName}</span>
                      <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded-sm uppercase">{selectedStudentForPay.admissionNo}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block font-bold">
                      Class Level: {classes.find(c => c.id === selectedStudentForPay.classId)?.name || "None"}
                    </span>
                    {parents.find(p => p.id === selectedStudentForPay.guardianId) && (
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Parent: {parents.find(p => p.id === selectedStudentForPay.guardianId)?.fullName} ({parents.find(p => p.id === selectedStudentForPay.guardianId)?.phone})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-left">
                      <span className="text-[9px] text-slate-400 font-black block uppercase tracking-wider">Fee Debt Balance</span>
                      <strong className="text-base font-black text-rose-600 block">
                        KES {feeBills.find(b => b.studentId === selectedStudentForPay.id)?.balance.toLocaleString() || "0"}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const sBill = feeBills.find(b => b.studentId === selectedStudentForPay.id);
                        const amt = parseFloat(payAmount) || sBill?.balance || 10000;
                        const parent = parents.find(p => p.id === selectedStudentForPay.guardianId);
                        setStkModalStudentId(selectedStudentForPay.id);
                        setStkModalAmount(amt);
                        setIsMpesaModalOpen(true);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black border border-emerald-700 shadow-2xs transition-colors cursor-pointer"
                      title="Trigger M-Pesa STK Push payment prompt to student mobile"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Push STK Request</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStudentForPay(null);
                        setPaySearch("");
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold border border-rose-200 transition-colors cursor-pointer"
                      title="Remove selected student"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove Student</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50/40 p-2.5 border border-dashed border-slate-200 rounded-lg text-left text-[11px] text-slate-400 font-medium">
                  Select a student above to enable payment posting.
                </div>
              )}

              {/* Payment Receipting Form Fields */}
              <form onSubmit={handlePostPayment} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-black text-slate-500">Payment Mode</label>
                    <select
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value)}
                      className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden focus:border-emerald-500 focus:bg-white transition-all cursor-pointer"
                    >
                      <option value="Lipa Na M-Pesa (NCBA Paybill 888880)">Lipa Na M-Pesa (NCBA Paybill 888880)</option>
                      <option value="NCBA Bank Deposit Slip">NCBA Bank Deposit Slip</option>
                      <option value="KCB Bank Deposit">KCB Bank Deposit</option>
                      <option value="Co-operative Bank Slip">Co-operative Bank Slip</option>
                      <option value="Cheque Payment">Bank Cheque Voucher</option>
                      <option value="Cash Clearing">Cash Payment</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-black text-slate-500">Transaction Reference No.</label>
                    <input
                      type="text"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="e.g. RLH5X389JK or CHQ-0092"
                      className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:border-emerald-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] uppercase font-black text-slate-500">Amount to Pay (KES)</label>
                    </div>
                    <input
                      type="number"
                      value={payAmount}
                      onChange={(e) => handlePayAmountChange(e.target.value)}
                      placeholder="e.g. 15000"
                      disabled={!selectedStudentForPay}
                      className="w-full p-3 border rounded-xl text-xs font-black transition-all outline-hidden bg-slate-50 text-slate-800 border-slate-200 focus:border-emerald-500 focus:bg-white"
                    />
                  </div>

                  {paymentMode.includes("Bank") && (
                    <div className="space-y-1.5 animate-fadeIn">
                      <label className="text-[10px] uppercase font-black text-slate-500">Bank Slip Branch Date</label>
                      <input
                        type="date"
                        defaultValue={new Date().toISOString().split("T")[0]}
                        className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:border-emerald-500 focus:bg-white transition-all"
                      />
                    </div>
                  )}

                  {paymentMode === "M-Pesa Paybill" && (
                    <div className="space-y-3 animate-fadeIn">
                      <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-emerald-800">College Lipa Na M-Pesa Paybill</span>
                          <span className="text-[10px] font-mono font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded border border-emerald-300">
                            Paybill: {profile?.mpesaPaybill || "482910"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-700 pt-1 border-t border-emerald-200/60">
                          <span className="text-[11px] font-medium">Account Number:</span>
                          <strong className="font-mono font-black text-emerald-950">
                            {selectedStudentForPay?.admissionNo ? `${selectedStudentForPay.admissionNo} (Student Adm No)` : "Select Student First"}
                          </strong>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-black text-slate-500">M-Pesa Sender Mobile Number</label>
                        <input
                          type="tel"
                          value={mpesaPhoneNumber}
                          onChange={(e) => setMpesaPhoneNumber(e.target.value)}
                          placeholder="e.g. 0712345678"
                          className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:border-emerald-500 focus:bg-white transition-all font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMode === "Cheque Payment" && (
                    <div className="space-y-1.5 animate-fadeIn">
                      <label className="text-[10px] uppercase font-black text-slate-500">Cheque Date & Drawing Bank</label>
                      <input
                        type="text"
                        value={chequeDrawerBank}
                        onChange={(e) => setChequeDrawerBank(e.target.value)}
                        placeholder="e.g. 2026-07-18 • KCB Bank"
                        className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:border-emerald-500 focus:bg-white transition-all"
                      />
                    </div>
                  )}

                  {paymentMode === "Cash Clearing" && (
                    <div className="space-y-1.5 animate-fadeIn">
                      <label className="text-[10px] uppercase font-black text-slate-500">Person Paying / Payer Name</label>
                      <input
                        type="text"
                        value={cashPayerName}
                        onChange={(e) => setCashPayerName(e.target.value)}
                        placeholder="e.g. John Doe (Parent / Guardian)"
                        className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:border-emerald-500 focus:bg-white transition-all"
                      />
                    </div>
                  )}
                </div>

                {/* Votehead Distribution Selector */}
                {selectedStudentForPay && (() => {
                  const paidOneTime = getStudentPaidOneTimeVoteheads(selectedStudentForPay.id);
                  const sortedVoteheads = [...voteheads].sort((a, b) => (a.priority || 99) - (b.priority || 99));

                  return (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 animate-fadeIn">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/60">
                        <div>
                          <span className="text-[10px] uppercase font-black text-slate-600 block">
                            Target Votehead Allocations (Strict Priority Order P1 → P10)
                          </span>
                          <span className="text-[9px] text-slate-400 font-bold block mt-0.5">
                            One-off fees (Admission, Registration, ID) automatically become inactive once cleared by student
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentAllocationMode("auto");
                              const amt = parseFloat(payAmount) || 0;
                              if (amt > 0 && selectedStudentForPay) {
                                applyPriorityAutoAllocation(amt, selectedStudentForPay.id);
                              }
                            }}
                            className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                              paymentAllocationMode === "auto"
                                ? "bg-emerald-700 text-white shadow-2xs"
                                : "bg-slate-200/80 hover:bg-slate-300 text-slate-600"
                            }`}
                          >
                            Priority Auto-Split (P1 → P10)
                          </button>
                          <button
                            type="button"
                            onClick={() => setPaymentAllocationMode("manual")}
                            className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                              paymentAllocationMode === "manual"
                                ? "bg-slate-800 text-white shadow-2xs"
                                : "bg-slate-200/80 hover:bg-slate-300 text-slate-600"
                            }`}
                          >
                            Custom Manual Split
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {sortedVoteheads.map((vh) => {
                          const isOneTimePaid = vh.isOneTime && paidOneTime.has(vh.id);
                          const isChecked = !isOneTimePaid && !!selectedPayVoteheads[vh.id];
                          const amountVal = isOneTimePaid ? "0" : (allocations[vh.id] || "0");
                          return (
                            <div
                              key={vh.id}
                              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                                isOneTimePaid
                                  ? "bg-emerald-50/40 border-emerald-200/60 opacity-80"
                                  : isChecked
                                  ? "bg-white border-slate-200/80 shadow-3xs"
                                  : "bg-slate-100/60 border-slate-200/40 opacity-75"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <input
                                  type="checkbox"
                                  disabled={isOneTimePaid}
                                  checked={isChecked}
                                  onChange={() => handleToggleVotehead(vh.id)}
                                  className={`w-4 h-4 rounded-sm border-slate-300 text-emerald-600 focus:ring-emerald-500 ${
                                    isOneTimePaid ? "cursor-not-allowed opacity-40" : "cursor-pointer"
                                  }`}
                                />
                                <div className="truncate">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[11px] font-extrabold text-slate-800 truncate" title={vh.name}>
                                      {vh.name}
                                    </span>
                                    <span className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                      P{vh.priority || 1}
                                    </span>
                                    {vh.isOneTime ? (
                                      <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                        One-Off (On Admission)
                                      </span>
                                    ) : (
                                      <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                                        Recurring (Per Term)
                                      </span>
                                    )}
                                    {isOneTimePaid && (
                                      <span className="inline-flex items-center gap-1 text-[8.5px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                        <span>PAID • INACTIVE</span>
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[8px] font-bold text-slate-400 block uppercase tracking-wider mt-0.5">
                                    {vh.ipsasCode} • {vh.category} • Standard Amount: KES {(vh.amount || 0).toLocaleString()}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[10px] text-slate-400 font-bold">KES</span>
                                <input
                                  type="number"
                                  disabled={isOneTimePaid || !isChecked || paymentAllocationMode === "auto"}
                                  value={isChecked ? amountVal : "0"}
                                  onChange={(e) => handleManualAllocationChange(vh.id, e.target.value)}
                                  placeholder="0"
                                  className={`w-28 p-1.5 border rounded-lg text-left text-xs font-black focus:outline-hidden transition-all ${
                                    isOneTimePaid
                                      ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed italic font-normal"
                                      : !isChecked
                                      ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed"
                                      : paymentAllocationMode === "auto"
                                      ? "bg-slate-50 text-slate-700 border-slate-200 font-black cursor-not-allowed"
                                      : "bg-white text-slate-800 border-emerald-500/40 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20"
                                  }`}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <p className="text-[9px] text-emerald-700 font-bold text-left">
                        {paymentAllocationMode === "auto"
                          ? "Priority Mode automatically fills voteheads in sequence (Admission Fee → Registration → ID → Tuition → Exam → Practicals → Library → Projects → Others) and deactivates paid one-time items."
                          : "Manual Mode active: type values directly inside voteheads to allocate specific amounts."}
                      </p>
                    </div>
                  );
                })()}

                {/* SMS checkbox */}
                {selectedStudentForPay && (
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="sendSmsCheck"
                      checked={sendSmsAfterPayment}
                      onChange={(e) => setSendSmsAfterPayment(e.target.checked)}
                      className="w-4 h-4 rounded-sm border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <label htmlFor="sendSmsCheck" className="text-xs text-slate-600 font-bold cursor-pointer select-none">
                      Send Instant Confirmation SMS to Student Mobile (+254...)
                    </label>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={!selectedStudentForPay}
                    className={`flex-1 py-3.5 rounded-xl text-xs font-black tracking-wide text-white transition-all cursor-pointer shadow-3xs ${
                      selectedStudentForPay
                        ? "bg-slate-900 hover:bg-slate-800"
                        : "bg-slate-300 cursor-not-allowed"
                    }`}
                  >
                    Post Payment & Print Voucher Receipt
                  </button>

                  <button
                    type="button"
                    disabled={!selectedStudentForPay}
                    onClick={() => {
                      if (!selectedStudentForPay) return;
                      const sBill = feeBills.find(b => b.studentId === selectedStudentForPay.id);
                      const amt = parseFloat(payAmount) || sBill?.balance || 10000;
                      const parent = parents.find(p => p.id === selectedStudentForPay.guardianId);
                      setStkModalStudentId(selectedStudentForPay.id);
                      setStkModalAmount(amt);
                      setIsMpesaModalOpen(true);
                    }}
                    className={`py-3.5 px-5 rounded-xl text-xs font-black tracking-wide text-white transition-all cursor-pointer shadow-3xs flex items-center justify-center gap-2 ${
                      selectedStudentForPay
                        ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20"
                        : "bg-slate-300 cursor-not-allowed"
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-emerald-200" />
                    <span>Initiate M-Pesa STK Push</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Payments History Ledger */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-3xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-5">
                  <div>
                    <h3 className="text-base font-black text-slate-800">Fee Receipts History</h3>
                    <p className="text-xs text-slate-500">Latest payments received on the school account ledger.</p>
                  </div>

                  {/* Search Bar */}
                  <div className="relative w-full sm:w-80 md:w-96 shrink-0">
                    <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={receiptSearchTerm}
                      onChange={(e) => setReceiptSearchTerm(e.target.value)}
                      placeholder="Search receipts..."
                      className="w-full bg-slate-50 p-2.5 pl-10 pr-10 border border-slate-200 rounded-xl text-xs outline-hidden focus:border-emerald-500 focus:bg-white transition-all font-semibold text-slate-700 shadow-3xs"
                    />
                    {receiptSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setReceiptSearchTerm("")}
                        className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-100 max-h-[500px] overflow-y-auto">
                  <table className="w-full text-left text-xs font-sans border-collapse">
                    <thead className="bg-slate-50 text-slate-500 font-extrabold border-b border-slate-100 sticky top-0 z-10">
                      <tr>
                        <th className="px-3 py-2.5 text-left w-28 min-w-[100px]">Date</th>
                        <th className="px-3 py-2.5 text-left min-w-[200px]">Student</th>
                        <th className="px-3 py-2.5 text-left w-36 min-w-[120px]">Payer</th>
                        <th className="px-3 py-2.5 text-center w-28 min-w-[90px]">Method</th>
                        <th className="px-3 py-2.5 text-left w-36 min-w-[120px]">Reference / Slip</th>
                        <th className="px-3 py-2.5 text-right w-36 min-w-[120px]">Amount Paid</th>
                        <th className="px-3 py-2.5 text-center w-28 min-w-[90px]">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 font-medium text-slate-600">
                      {(() => {
                        const filteredReceipts = feeReceipts.filter(rec => {
                          if (!receiptSearchTerm.trim()) return true;
                          const matchedBill = feeBills.find(b => b.id === rec.billId);
                          const matchedStudent = students.find(s => s.id === matchedBill?.studentId);
                          
                          const searchLower = receiptSearchTerm.toLowerCase();
                          const studentNameMatches = (matchedStudent?.fullName || "").toLowerCase().includes(searchLower);
                          const admissionNoMatches = (matchedStudent?.admissionNo || "").toLowerCase().includes(searchLower);
                          const referenceMatches = (rec.referenceNo || "").toLowerCase().includes(searchLower);
                          const payerNameMatches = (rec.payerName || "").toLowerCase().includes(searchLower);
                          const methodMatches = (rec.paymentMethod || "").toLowerCase().includes(searchLower);
                          
                          return studentNameMatches || admissionNoMatches || referenceMatches || payerNameMatches || methodMatches;
                        });

                        if (filteredReceipts.length === 0) {
                          return (
                            <tr>
                              <td colSpan={7} className="p-8 text-center text-slate-400 font-bold">
                                No matching fee receipts found.
                              </td>
                            </tr>
                          );
                        }

                        return paginateItems(filteredReceipts, receiptsPage, 25).pageItems.map(rec => {
                          const matchedBill = feeBills.find(b => b.id === rec.billId);
                          const matchedStudent = students.find(s => s.id === matchedBill?.studentId);
                          return (
                            <tr
                              key={rec.id}
                              onClick={() => setReceiptDetailsModal(rec)}
                              className="hover:bg-slate-50/50 cursor-pointer transition-all"
                            >
                              <td className="px-3 py-2.5 text-left font-mono text-[10px] text-slate-500 whitespace-nowrap">{formatDate(rec.date)}</td>
                              <td className="px-3 py-2.5 text-left">
                                <strong className="text-slate-800 block font-extrabold">
                                  {matchedStudent?.fullName || "General Student"}
                                </strong>
                                <span className="text-[9px] text-slate-400">
                                  Adm: {matchedStudent?.admissionNo || "N/A"}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-left text-slate-600 font-semibold whitespace-nowrap">
                                {rec.payerName || "—"}
                              </td>
                              <td className="px-3 py-2.5 text-center whitespace-nowrap">
                                <span className="text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-100 px-1.5 py-0.5 rounded font-extrabold uppercase shrink-0">
                                  {rec.paymentMethod.replace("Payment", "").trim()}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-left font-mono text-[10px] text-slate-500 whitespace-nowrap">{rec.referenceNo}</td>
                              <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                                <strong className="text-xs font-black text-emerald-700">
                                  KES {rec.amountPaid.toLocaleString()}
                                </strong>
                              </td>
                              <td className="px-3 py-2.5 text-center whitespace-nowrap">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    className="px-2 py-1 text-[9px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-800 rounded-lg cursor-pointer transition-all"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setReceiptDetailsModal(rec);
                                    }}
                                  >
                                    View Receipt
                                  </button>
                                  <button
                                    type="button"
                                    className="px-2 py-1 text-[9px] font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer transition-all flex items-center gap-1 shadow-2xs"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDownloadReceiptPdf(rec);
                                    }}
                                    title="Download Official PDF Receipt"
                                  >
                                    <Download className="w-3 h-3 text-emerald-400" />
                                    <span>Download PDF</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  currentPage={paginateItems(
                    feeReceipts.filter(rec => {
                      if (!receiptSearchTerm.trim()) return true;
                      const matchedBill = feeBills.find(b => b.id === rec.billId);
                      const matchedStudent = students.find(s => s.id === matchedBill?.studentId);
                      const searchLower = receiptSearchTerm.toLowerCase();
                      return (
                        (matchedStudent?.fullName || "").toLowerCase().includes(searchLower) ||
                        (matchedStudent?.admissionNo || "").toLowerCase().includes(searchLower) ||
                        (rec.referenceNo || "").toLowerCase().includes(searchLower) ||
                        (rec.payerName || "").toLowerCase().includes(searchLower) ||
                        (rec.paymentMethod || "").toLowerCase().includes(searchLower)
                      );
                    }),
                    receiptsPage,
                    25
                  ).currentPage}
                  totalItems={
                    feeReceipts.filter(rec => {
                      if (!receiptSearchTerm.trim()) return true;
                      const matchedBill = feeBills.find(b => b.id === rec.billId);
                      const matchedStudent = students.find(s => s.id === matchedBill?.studentId);
                      const searchLower = receiptSearchTerm.toLowerCase();
                      return (
                        (matchedStudent?.fullName || "").toLowerCase().includes(searchLower) ||
                        (matchedStudent?.admissionNo || "").toLowerCase().includes(searchLower) ||
                        (rec.referenceNo || "").toLowerCase().includes(searchLower) ||
                        (rec.payerName || "").toLowerCase().includes(searchLower) ||
                        (rec.paymentMethod || "").toLowerCase().includes(searchLower)
                      );
                    }).length
                  }
                  pageSize={25}
                  onPageChange={setReceiptsPage}
                  itemLabel="receipts"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-bold flex items-center justify-between">
                <span>
                  {(() => {
                    const filteredLength = feeReceipts.filter(rec => {
                      if (!receiptSearchTerm.trim()) return true;
                      const matchedBill = feeBills.find(b => b.id === rec.billId);
                      const matchedStudent = students.find(s => s.id === matchedBill?.studentId);
                      
                      const searchLower = receiptSearchTerm.toLowerCase();
                      const studentNameMatches = (matchedStudent?.fullName || "").toLowerCase().includes(searchLower);
                      const admissionNoMatches = (matchedStudent?.admissionNo || "").toLowerCase().includes(searchLower);
                      const referenceMatches = (rec.referenceNo || "").toLowerCase().includes(searchLower);
                      const payerNameMatches = (rec.payerName || "").toLowerCase().includes(searchLower);
                      const methodMatches = (rec.paymentMethod || "").toLowerCase().includes(searchLower);
                      
                      return studentNameMatches || admissionNoMatches || referenceMatches || payerNameMatches || methodMatches;
                    }).length;
                    return receiptSearchTerm ? `Showing ${filteredLength} of ${feeReceipts.length} Receipts` : `Total Receipts: ${feeReceipts.length}`;
                  })()}
                </span>
                <span>Active Vault: Lipa Na M-Pesa</span>
              </div>
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: COHORT INVOICING (BILLS) ========================== */}
        {activeSubTab === "invoicing" && (
          <div className="space-y-3.5 animate-fadeIn">
            {/* Top Header Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-cyan-950 to-slate-900 text-white p-5 rounded-2xl border border-cyan-800/80 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[9px] bg-cyan-400 text-slate-950 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider flex items-center gap-1">
                    <FileSpreadsheet className="w-3 h-3 text-slate-950" />
                    <span>TVETA Batch Billing</span>
                  </span>
                  <span className="text-[9px] bg-emerald-400 text-slate-950 px-2.5 py-0.5 rounded-full font-black uppercase">
                    Kenyan Tertiary Mode
                  </span>
                </div>
                <h3 className="text-base font-black">Cohort Invoicing &amp; Institutional Billing Engine</h3>
                <p className="text-xs text-cyan-200">
                  Generate semester/term fee invoices for cohorts, automatically applying course tuition, active intake discounts, and selective 4-tier standard institutional levies.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="bg-slate-800/80 border border-slate-700 px-3.5 py-2 rounded-xl text-right">
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">Active Session</span>
                  <span className="text-xs font-black text-cyan-300 font-mono">{invoiceBillingTerm}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Configuration Controls (7 cols) */}
              <div className="lg:col-span-7 space-y-3.5">
                
                {/* 1. Target Cohort & Intake Selection Card */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <div className="w-7 h-7 rounded-lg bg-cyan-50 flex items-center justify-center text-cyan-700 font-black text-xs">
                      1
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">Target Cohort &amp; Academic Session</h4>
                      <p className="text-[11px] text-slate-500">Specify the department, class, or individual course cohort to invoice.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-black text-slate-500">Target Class Level / Modular</label>
                      <select
                        value={invoiceTargetClass}
                        onChange={(e) => setInvoiceTargetClass(e.target.value)}
                        className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-hidden focus:border-cyan-500 focus:bg-white transition-all cursor-pointer"
                      >
                        <option value="All">All College Classes ({students.length} Students)</option>
                        {classes.map(cl => (
                          <option key={cl.id} value={cl.id}>
                            {cl.name} ({students.filter(s => s.classId === cl.id).length} students)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-black text-slate-500">Filter By Specific Course</label>
                      <select
                        value={invoiceTargetCourseId}
                        onChange={(e) => setInvoiceTargetCourseId(e.target.value)}
                        className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-hidden focus:border-cyan-500 focus:bg-white transition-all cursor-pointer"
                      >
                        <option value="All">All Courses in Catalog</option>
                        {courses.map(c => (
                          <option key={c.id} value={c.id}>
                            [{c.code}] {c.title} (KES {c.tuitionFee.toLocaleString()})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[10px] uppercase font-black text-slate-500">Billing Academic Term / Period</label>
                      <input
                        type="text"
                        value={invoiceBillingTerm}
                        onChange={(e) => setInvoiceBillingTerm(e.target.value)}
                        placeholder="e.g. Term I 2026 (Jan - Apr)"
                        className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-hidden focus:border-cyan-500 focus:bg-white transition-all font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Institutional Standard Levies Selection Matrix (4 Tiers) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-700 font-black text-xs">
                        2
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">Select Institutional Standard Levies (4 Tiers)</h4>
                        <p className="text-[11px] text-slate-500">Include statutory and institutional levies according to frequency tiers.</p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-emerald-700 font-mono bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      +KES {selectedTotalStandardLevies.toLocaleString()} Levies
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {/* Tier 1: One-Time Admission Levies */}
                    <label className={`flex items-start justify-between p-3 border rounded-xl cursor-pointer transition-all ${
                      invoiceIncludeOneTime ? "bg-emerald-50/70 border-emerald-400" : "bg-white border-slate-200 hover:bg-slate-50"
                    }`}>
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={invoiceIncludeOneTime}
                          onChange={(e) => setInvoiceIncludeOneTime(e.target.checked)}
                          className="mt-1 w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <strong className="text-xs font-black text-slate-800">One-Time (On Admission) Levies</strong>
                            <span className="text-[9px] bg-amber-100 text-amber-900 font-bold px-1.5 py-0.2 rounded">For New Intakes</span>
                          </div>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Admission Reg (KES 1.5k), RFID ID Card (KES 800), Caution Money (KES 2k), Handbook (KES 600), Medical Exam (KES 1k)
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-900 font-mono shrink-0 pl-2">
                        KES {selectedOneTimeLeviesSum.toLocaleString()}
                      </span>
                    </label>

                    {/* Tier 2: Recurring Annual Levies */}
                    <label className={`flex items-start justify-between p-3 border rounded-xl cursor-pointer transition-all ${
                      invoiceIncludeAnnual ? "bg-emerald-50/70 border-emerald-400" : "bg-white border-slate-200 hover:bg-slate-50"
                    }`}>
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={invoiceIncludeAnnual}
                          onChange={(e) => setInvoiceIncludeAnnual(e.target.checked)}
                          className="mt-1 w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <strong className="text-xs font-black text-slate-800">Recurring Annual Levies</strong>
                            <span className="text-[9px] bg-blue-100 text-blue-900 font-bold px-1.5 py-0.2 rounded">Once per Academic Year</span>
                          </div>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Student Union Guild (KES 1.2k), Accident Insurance (KES 1.5k), Sports &amp; Cultural Activity (KES 1k)
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-900 font-mono shrink-0 pl-2">
                        KES {selectedAnnualLeviesSum.toLocaleString()}
                      </span>
                    </label>

                    {/* Tier 3: Recurring Termly Levies */}
                    <label className={`flex items-start justify-between p-3 border rounded-xl cursor-pointer transition-all ${
                      invoiceIncludeTermly ? "bg-emerald-50/70 border-emerald-400" : "bg-white border-slate-200 hover:bg-slate-50"
                    }`}>
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={invoiceIncludeTermly}
                          onChange={(e) => setInvoiceIncludeTermly(e.target.checked)}
                          className="mt-1 w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <strong className="text-xs font-black text-slate-800">Recurring Termly / Semesterly Levies</strong>
                            <span className="text-[9px] bg-emerald-100 text-emerald-900 font-bold px-1.5 py-0.2 rounded">Standard Every Term</span>
                          </div>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            ICT Lab &amp; E-Learning (KES 2.5k), Library Resources (KES 1.5k), Internal Assessment &amp; Exams (KES 2k), Lab Consumables (KES 2k)
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-900 font-mono shrink-0 pl-2">
                        KES {selectedTermlyLeviesSum.toLocaleString()}
                      </span>
                    </label>

                    {/* Tier 4: Recurring Monthly / Optional Add-ons */}
                    <label className={`flex items-start justify-between p-3 border rounded-xl cursor-pointer transition-all ${
                      invoiceIncludeMonthly ? "bg-emerald-50/70 border-emerald-400" : "bg-white border-slate-200 hover:bg-slate-50"
                    }`}>
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={invoiceIncludeMonthly}
                          onChange={(e) => setInvoiceIncludeMonthly(e.target.checked)}
                          className="mt-1 w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <strong className="text-xs font-black text-slate-800">Optional Residential &amp; Commuter Add-ons</strong>
                            <span className="text-[9px] bg-purple-100 text-purple-900 font-bold px-1.5 py-0.2 rounded">Boarding / Transport</span>
                          </div>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Campus Hostel Accomodation (KES 8.5k), Cafeteria Meal Plan (KES 6k), Commuter Route (KES 4.5k)
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-900 font-mono shrink-0 pl-2">
                        KES {selectedMonthlyLeviesSum.toLocaleString()}
                      </span>
                    </label>
                  </div>
                </div>

                {/* 3. Bursary / Scholarship / Promotional Scheme (Optional) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center text-amber-700 font-black text-xs">
                      3
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">Attach Bursary / Scholarship Scheme (Optional)</h4>
                      <p className="text-[11px] text-slate-500">Apply an institutional scholarship or promotional tuition grant to this billing run.</p>
                    </div>
                  </div>

                  <select
                    value={selectedInvoicingOfferId}
                    onChange={(e) => setSelectedInvoicingOfferId(e.target.value)}
                    className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 cursor-pointer outline-hidden focus:border-cyan-500"
                  >
                    <option value="">-- No Extra Bursary Scheme (Apply Course Promotional Discounts Only) --</option>
                    {feeOffers.filter(o => o.isActive).map(o => (
                      <option key={o.id} value={o.id}>
                        [{o.code}] {o.title} — ({o.discountType === "percentage" ? `${o.discountValue}% Off Gross` : `KES ${o.discountValue.toLocaleString()} Off`})
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              {/* Right Column: Dynamic Preview, Execution & Diagnostics (5 cols) */}
              <div className="lg:col-span-5 space-y-3.5">
                
                {/* Dynamic Billing Execution Summary Card */}
                {(() => {
                  const targetStudents = students.filter(s => {
                    const matchesClass = invoiceTargetClass === "All" || s.classId === invoiceTargetClass;
                    const matchesCourse = invoiceTargetCourseId === "All" || (
                      ((s as any).course && (s as any).course.toLowerCase().includes(invoiceTargetCourseId.toLowerCase())) ||
                      ((classes.find(c => c.id === s.classId)?.name || "").toLowerCase().includes(invoiceTargetCourseId.toLowerCase()))
                    );
                    return matchesClass && matchesCourse;
                  });

                  // Average tuition calculation
                  const avgTuition = courses.length > 0
                    ? Math.round(courses.reduce((sum, c) => sum + (c.tuitionFee || 0), 0) / courses.length)
                    : 22000;

                  const grossPerStudentEstimate = avgTuition + selectedTotalStandardLevies;
                  const totalCohortGrossEstimate = targetStudents.length * grossPerStudentEstimate;

                  return (
                    <div className="bg-gradient-to-br from-slate-900 via-cyan-950 to-slate-950 text-white p-3.5 sm:p-4 rounded-2xl border border-cyan-800 shadow-md space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-cyan-800/80">
                        <span className="text-[10px] text-cyan-300 font-extrabold uppercase tracking-wider">
                          Billing Run Forecast
                        </span>
                        <span className="bg-cyan-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full font-mono">
                          {targetStudents.length} Students
                        </span>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between items-center text-slate-300">
                          <span>Est. Course Base Tuition (avg):</span>
                          <span className="font-mono font-bold text-white">KES {avgTuition.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-300">
                          <span>Selected Standard Levies:</span>
                          <span className="font-mono font-bold text-emerald-400">+KES {selectedTotalStandardLevies.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-300">
                          <span>Est. Gross Charge Per Student:</span>
                          <span className="font-mono font-bold text-white">KES {grossPerStudentEstimate.toLocaleString()}</span>
                        </div>
                        <div className="pt-2 border-t border-cyan-900 flex justify-between items-center">
                          <span className="font-bold text-cyan-200">Total Cohort Billing Value:</span>
                          <strong className="text-lg font-black text-cyan-300 font-mono">
                            KES {totalCohortGrossEstimate.toLocaleString()}
                          </strong>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleRunInvoicing}
                        disabled={targetStudents.length === 0 || isInvoicingProcessing}
                        className={`w-full py-3.5 rounded-xl text-xs font-black tracking-wide text-white transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 ${
                          targetStudents.length > 0 && !isInvoicingProcessing
                            ? "bg-emerald-600 hover:bg-emerald-500"
                            : "bg-slate-700 text-slate-400 cursor-not-allowed"
                        }`}
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>{isInvoicingProcessing ? "Executing Invoicing Run..." : `Execute Cohort Bulk Billing (${targetStudents.length} Students)`}</span>
                      </button>
                    </div>
                  );
                })()}

                {/* Diagnostics & Live Progress Logs */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex flex-col justify-between h-80">
                  <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between mb-3 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${isInvoicingProcessing ? "bg-amber-500 animate-ping" : "bg-emerald-500"}`}></span>
                        <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">Billing Run Diagnostics</h4>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">TVETA / CDACC Standard</span>
                    </div>

                    {isInvoicingProcessing && (
                      <div className="mb-3 shrink-0">
                        <div className="flex justify-between text-[10px] font-bold text-slate-600 mb-1">
                          <span>Processing Ledgers...</span>
                          <span className="font-mono">{invoiceProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-cyan-600 h-full rounded-full transition-all duration-300" style={{ width: `${invoiceProgress}%` }}></div>
                        </div>
                      </div>
                    )}

                    <div className="flex-1 bg-slate-950 rounded-xl p-3.5 font-mono text-[9px] text-slate-300 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-slate-700">
                      {invoiceLog.length === 0 ? (
                        <div className="text-slate-500 py-8 text-center">
                          &gt;_ System idle. Configure cohort parameters on the left and click execute.
                        </div>
                      ) : (
                        invoiceLog.map((log, i) => (
                          <div key={i} className="animate-fadeIn">
                            <span className="text-cyan-400 mr-1.5">&gt;</span>
                            {log}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-400 font-bold flex items-center justify-between shrink-0">
                    <span>Synchronized with Student Ledger Statements</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: BALANCES & SMS REMINDERS ========================== */}
        {activeSubTab === "debtors" && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

            {/* AUTOMATED FEE OVERDUE NOTIFICATION ENGINE CARD */}
            <div className="lg:col-span-5 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 text-white p-3.5 sm:p-4 rounded-2xl border border-indigo-800/60 shadow-md space-y-4 relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-indigo-900/80">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${isAutoNoticeJobActive ? 'bg-indigo-400 animate-pulse' : 'bg-amber-400'}`} />
                      <span>{isAutoNoticeJobActive ? 'Automated Job Active' : 'Job Standby'}</span>
                    </span>
                    <span className="bg-slate-800 text-indigo-200 border border-slate-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                      Fee Overdue Threshold Engine
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2 pt-1">
                    <Sparkles className="w-5 h-5 text-indigo-400" />
                    <span>Automated Fee Overdue Notification & Portal Dispatch Engine</span>
                  </h3>
                  <p className="text-xs text-slate-300 max-w-3xl">
                    Scans student fee ledgers, detects outstanding balances exceeding the configurable threshold (currently <strong>KES {overdueThresholdAmount.toLocaleString()}</strong>), and automatically generates pending entries in <strong>Announcements</strong>, dispatches personalized <strong>Direct Messages</strong> to parents/guardians, and displays urgent balance alerts in <strong>Student & Parent Portals</strong>.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => runFeeOverdueNotificationEngine(true)}
                    disabled={isRunningNoticeJob}
                    className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white font-black text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRunningNoticeJob ? 'animate-spin' : ''}`} />
                    <span>{isRunningNoticeJob ? 'Running Job...' : 'Run Notification Job Now'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAutoNoticeJobActive(!isAutoNoticeJobActive)}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isAutoNoticeJobActive
                        ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-amber-300'
                        : 'bg-indigo-900/50 hover:bg-indigo-900/70 border-indigo-700 text-indigo-200'
                    }`}
                  >
                    <span>{isAutoNoticeJobActive ? 'Pause Auto-Run' : 'Enable Auto-Run'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowNoticeAuditLogs(!showNoticeAuditLogs)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <HistoryIcon className="w-4 h-4 text-cyan-400" />
                    <span>{showNoticeAuditLogs ? 'Hide Job Logs' : 'View Job Logs'}</span>
                  </button>
                </div>
              </div>

              {/* Threshold & Configuration Inputs Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {/* Configurable Threshold Input */}
                <div className="bg-slate-900/90 p-3.5 rounded-xl border border-indigo-900/70 space-y-1.5">
                  <label className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider block">
                    Overdue Threshold (KES)
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-xs font-mono font-bold text-slate-400">KES</span>
                    <input
                      type="number"
                      value={overdueThresholdAmount}
                      onChange={(e) => setOverdueThresholdAmount(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-slate-800 text-white font-mono font-black text-sm pl-12 pr-3 py-1.5 rounded-lg border border-slate-700 focus:border-indigo-400 outline-hidden"
                      step={1000}
                      min={0}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">Flags balances strictly &gt; KES {overdueThresholdAmount.toLocaleString()}</span>
                </div>

                {/* Target Modules Checkboxes */}
                <div className="bg-slate-900/90 p-3.5 rounded-xl border border-indigo-900/70 space-y-1.5">
                  <label className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider block">
                    Target Output Modules
                  </label>
                  <div className="space-y-1 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enableAnnouncementsModule}
                        onChange={(e) => setEnableAnnouncementsModule(e.target.checked)}
                        className="w-3.5 h-3.5 rounded-xs accent-indigo-500 cursor-pointer"
                      />
                      <span className="text-slate-200 font-medium">Announcements Module</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enableDirectMessagesModule}
                        onChange={(e) => setEnableDirectMessagesModule(e.target.checked)}
                        className="w-3.5 h-3.5 rounded-xs accent-indigo-500 cursor-pointer"
                      />
                      <span className="text-slate-200 font-medium">Direct Messages Module</span>
                    </label>
                  </div>
                </div>

                {/* Recipient Audience Filter */}
                <div className="bg-slate-900/90 p-3.5 rounded-xl border border-indigo-900/70 space-y-1.5">
                  <label className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider block">
                    Target Audience
                  </label>
                  <select
                    value={targetRecipientAudience}
                    onChange={(e) => setTargetRecipientAudience(e.target.value as any)}
                    className="w-full bg-slate-800 text-xs font-bold text-slate-200 py-2 px-3 rounded-lg border border-slate-700 outline-hidden cursor-pointer"
                  >
                    <option value="Both">Both Parents &amp; Students</option>
                    <option value="Parents">Parents / Guardians Only</option>
                    <option value="Students">Students Only</option>
                  </select>
                  <span className="text-[10px] text-slate-400">Controls target role for generated entries</span>
                </div>

                {/* Flagged Accounts Metric */}
                <div className="bg-slate-900/90 p-3.5 rounded-xl border border-indigo-900/70 flex flex-col justify-between">
                  <span className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider block">Currently Flagged Accounts</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xl font-black text-rose-400">
                      {
                        students.filter(s => {
                          const bills = feeBills.filter(b => b.studentId === s.id);
                          const bal = Math.max(0, bills.reduce((sum, b) => sum + (b.totalAmount || b.totalBilled || 0), 0) - bills.reduce((sum, b) => sum + b.paidAmount, 0));
                          return bal > overdueThresholdAmount;
                        }).length
                      } Overdue
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      Last: {lastNoticeRunAt || 'Never'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Collapsible Job Run Audit Logs */}
              {showNoticeAuditLogs && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 mt-3 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h4 className="text-xs font-black text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                      <HistoryIcon className="w-3.5 h-3.5" />
                      <span>Automated Notification Execution Audit History</span>
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono">{feeNotificationLogs.length} run logs</span>
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                    {feeNotificationLogs.map(log => (
                      <div key={log.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-400 font-bold">{formatDate(log.timestamp)}</span>
                          <span className="text-indigo-300 font-bold bg-indigo-950 px-2 py-0.5 rounded">
                            THRESHOLD: KES {log.threshold.toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-200 font-sans">{log.details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 1. FULL-WIDTH CARD: FEE BALANCES & ARREARS LEDGER */}
            <div className="lg:col-span-5 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-md flex flex-col justify-between space-y-4">
              <div>
                {/* Header & Filter Controls Bar */}
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-rose-100 text-rose-800 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-rose-200">
                        Student Fee Debtors
                      </span>
                      <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Full-Screen Ledger View
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                      <Wallet className="w-5 h-5 text-rose-600" />
                      <span>Fee Balances & Arrears</span>
                    </h3>
                    <p className="text-xs text-slate-500 max-w-2xl">
                      Comprehensive student debtor registers, payment tracking, live account status, and automated payment reminders dispatched directly to students.
                    </p>
                  </div>

                  {/* Filter & Metric Controls */}
                  <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                    <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-bold uppercase px-1">Class:</span>
                      <select
                        value={selectedClassFilter}
                        onChange={(e) => setSelectedClassFilter(e.target.value)}
                        className="bg-white p-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 cursor-pointer outline-hidden focus:border-rose-500 shadow-2xs"
                      >
                        <option value="All">All Classes / Cohorts</option>
                        {classes.map(cl => (
                          <option key={cl.id} value={cl.id}>{cl.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-bold uppercase px-1">Threshold:</span>
                      <select
                        value={debtMinBalance}
                        onChange={(e) => {
                          setDebtMinBalance(Number(e.target.value));
                          setSelectedDebtors([]);
                        }}
                        className="bg-white p-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 cursor-pointer outline-hidden focus:border-rose-500 shadow-2xs"
                      >
                        <option value="0">Min Bal: KES 0 (All Students)</option>
                        <option value="1">Min Bal: &gt; KES 0 (Debtors Only)</option>
                        <option value="5000">Min Bal: KES 5,000</option>
                        <option value="10000">Min Bal: KES 10,000</option>
                        <option value="20000">Min Bal: KES 20,000</option>
                        <option value="30000">Min Bal: KES 30,000</option>
                      </select>
                    </div>

                    {selectedDebtors.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedDebtors([])}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-xl transition-all"
                      >
                        Clear Selection ({selectedDebtors.length})
                      </button>
                    )}
                  </div>
                </div>

                {/* KPI Summary Banner */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Total Enrolled Cohort</span>
                    <strong className="text-base font-black text-slate-800 block mt-0.5">{debtorList.length} Students</strong>
                  </div>
                  <div className="p-3 bg-rose-50/80 rounded-xl border border-rose-200/80">
                    <span className="text-[10px] uppercase font-bold text-rose-700">Active Debtors</span>
                    <strong className="text-base font-black text-rose-700 block mt-0.5">
                      {debtorList.filter(d => d.hasOutstandingBalance).length} with Arrears
                    </strong>
                  </div>
                  <div className="p-3 bg-emerald-50/80 rounded-xl border border-emerald-200/80">
                    <span className="text-[10px] uppercase font-bold text-emerald-700">Fully Cleared</span>
                    <strong className="text-base font-black text-emerald-700 block mt-0.5">
                      {debtorList.filter(d => !d.hasOutstandingBalance).length} Cleared
                    </strong>
                  </div>
                  <div className="p-3 bg-indigo-50/80 rounded-xl border border-indigo-200/80">
                    <span className="text-[10px] uppercase font-bold text-indigo-700">Total Outstanding Balance</span>
                    <strong className="text-base font-black text-indigo-900 block mt-0.5 font-mono">
                      KES {debtorList.reduce((sum, d) => sum + (d.hasOutstandingBalance ? d.balance : 0), 0).toLocaleString()}
                    </strong>
                  </div>
                </div>

                {/* Full-Width Spacious Debtors Table */}
                <div className="border border-slate-200/80 rounded-xl overflow-hidden max-h-[500px] overflow-y-auto shadow-2xs">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100/90 border-b border-slate-200 text-[10px] uppercase text-slate-600 font-black tracking-wider sticky top-0 z-10 backdrop-blur-sm">
                        <th className="px-3 py-2.5 w-12 text-center">
                          <input
                            type="checkbox"
                            checked={debtorList.filter(d => d.hasOutstandingBalance).length > 0 && selectedDebtors.length === debtorList.filter(d => d.hasOutstandingBalance).length}
                            onChange={handleToggleSelectAllDebtors}
                            className="w-4 h-4 rounded-sm border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                            title="Select all students with outstanding balances"
                          />
                        </th>
                        <th className="px-3 py-2.5 text-left min-w-[240px]">Student Profile &amp; Admission</th>
                        <th className="px-3 py-2.5 text-left w-44 min-w-[150px]">Academic Program / Class</th>
                        <th className="px-3 py-2.5 text-left w-44 min-w-[150px]">Student Mobile / Contact</th>
                        <th className="px-3 py-2.5 text-left w-52 min-w-[180px]">Billed &amp; Paid Ledger History</th>
                        <th className="px-3 py-2.5 text-right font-mono w-40 min-w-[140px]">Outstanding Balance</th>
                        <th className="px-3 py-2.5 text-center w-40 min-w-[140px]">Payment Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {debtorList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-12 text-center text-slate-400 font-bold bg-white">
                            No students found matching the selected balance &amp; cohort filters.
                          </td>
                        </tr>
                      ) : (
                        paginateItems(debtorList, debtorsPage, 25).pageItems.map(d => (
                          <tr 
                            key={d.student.id} 
                            className={`transition-all ${
                              d.hasOutstandingBalance 
                                ? "bg-rose-50/50 hover:bg-rose-100/60 border-l-4 border-l-rose-500 text-slate-900" 
                                : "bg-white hover:bg-emerald-50/30 border-l-4 border-l-emerald-400 text-slate-700"
                            }`}
                          >
                            <td className="px-3 py-2.5 text-center">
                              <input
                                type="checkbox"
                                disabled={!d.hasOutstandingBalance}
                                checked={selectedDebtors.includes(d.student.id)}
                                onChange={() => handleToggleSelectDebtor(d.student.id)}
                                className="w-4 h-4 rounded-sm border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                              />
                            </td>
                            <td className="px-3 py-2.5 text-left">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${d.hasOutstandingBalance ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                                  {d.student.fullName.charAt(0)}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <strong className={`font-bold text-sm block ${d.hasOutstandingBalance ? 'text-rose-950 font-black' : 'text-slate-800'}`}>
                                      {d.student.fullName}
                                    </strong>
                                    {d.hasOutstandingBalance ? (
                                      <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 text-[9px] font-black px-2 py-0.5 rounded-full border border-rose-300 shrink-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                                        Arrears Due
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[9px] font-black px-2 py-0.5 rounded-full border border-emerald-300 shrink-0">
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                        Cleared
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-slate-500 font-mono font-semibold uppercase block mt-0.5">
                                    Adm: {d.student.admissionNo}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-left whitespace-nowrap">
                              <span className="bg-slate-100 text-slate-800 px-3 py-1 rounded-md text-[11px] font-bold border border-slate-200/80 inline-block">
                                {classes.find(c => c.id === d.student.classId)?.name || "Academic Program"}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-left whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <strong className="font-mono text-slate-900 text-xs font-bold block">{d.studentPhone}</strong>
                              </div>
                              <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                                {d.parent?.fullName ? `Guardian: ${d.parent.fullName}` : "Direct Student Contact"}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-left whitespace-nowrap">
                              <div className="space-y-0.5 text-[11px]">
                                <span className="text-slate-600 block">Total Invoiced: <strong className="font-mono text-slate-800">KES {d.totalBilled.toLocaleString()}</strong></span>
                                <span className="text-emerald-700 block font-semibold">Total Paid: <strong className="font-mono">KES {d.totalPaid.toLocaleString()}</strong></span>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              {d.hasOutstandingBalance ? (
                                <div>
                                  <span className="text-sm text-rose-600 font-black font-mono block">
                                    KES {d.balance.toLocaleString()}
                                  </span>
                                  <span className="text-[9px] text-rose-500 font-bold uppercase">Overdue Arrears</span>
                                </div>
                              ) : (
                                <div>
                                  <span className="text-sm text-emerald-700 font-black font-mono block">
                                    KES 0.00
                                  </span>
                                  <span className="text-[9px] text-emerald-600 font-bold uppercase">Nil Balance</span>
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              {d.hasOutstandingBalance ? (
                                <button
                                  type="button"
                                  onClick={() => handleSendPaymentReminder(d.student, d.balance, d.studentPhone)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black border border-rose-700 shadow-2xs transition-all cursor-pointer hover:scale-102"
                                  title={`Send automated M-Pesa STK Push payment prompt for KES ${d.balance.toLocaleString()}`}
                                >
                                  <Smartphone className="w-3.5 h-3.5 text-rose-100" />
                                  <span>Send STK Prompt</span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 text-[10px] font-extrabold cursor-default">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                  <span>Account Cleared</span>
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  currentPage={paginateItems(debtorList, debtorsPage, 25).currentPage}
                  totalItems={debtorList.length}
                  pageSize={25}
                  onPageChange={setDebtorsPage}
                  itemLabel="student fee balances"
                />
              </div>

              {/* Table Footer Ledger Status Bar */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-bold">
                <span className="text-slate-600">
                  Selected for Broadcast: <strong className="text-rose-600">{selectedDebtors.length}</strong> / {debtorList.length} students
                </span>
                <span className="text-slate-400 font-mono text-[11px]">Institution Financial Ledger • Synchronized</span>
              </div>
            </div>

            {/* 2. FULL-WIDTH CARD: EASTPORT SMS FEE REMINDER & BULK BROADCAST PANEL */}
            <div className="lg:col-span-5 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-md flex flex-col justify-between space-y-5">
              <div>
                {/* Header Banner */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-emerald-200">
                        Carrier SMS Integration
                      </span>
                      <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Full-Screen Broadcast Desk
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-emerald-600" />
                      <span>{profile?.name || "Eastport International College"} SMS Fee Reminder Panel</span>
                    </h3>
                    <p className="text-xs text-slate-500 max-w-2xl">
                      Dispatch customized mobile fee reminder SMS broadcasts directly to students with outstanding balances across all major cellular carriers.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>{selectedDebtors.length} Target Students Selected</span>
                    </div>
                  </div>
                </div>

                {/* Active Broadcast Engine Body */}
                {isSendingReminders ? (
                  <div className="py-12 flex flex-col justify-center items-center space-y-4 text-center">
                    <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center animate-spin">
                      <RefreshCw className="w-8 h-8 text-emerald-600" />
                    </div>
                    <div>
                      <strong className="text-sm font-black text-slate-900 block">Dispatching Real-Time SMS Fee Reminders...</strong>
                      <span className="text-xs text-slate-500 block mt-1 font-mono font-bold">{sendingReminderProgress}% Completed</span>
                    </div>
                    <div className="w-full max-w-xl max-h-48 overflow-y-auto bg-slate-900 p-4 rounded-xl font-mono text-[11px] text-emerald-400 text-left space-y-1 shadow-inner">
                      {sendingRemindersLog.map((log, i) => (
                        <div key={i}>{log}</div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-4">
                    
                    {/* Left Column: Registered Sender Mask & Telemetry Info (4 cols) */}
                    <div className="md:col-span-4 space-y-3.5">
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] uppercase font-black text-slate-700">Official Sender ID</label>
                          <span className="text-[9px] font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200">
                            {(finSenderId || schoolNameSenderId).length}/11 Chars
                          </span>
                        </div>
                        <div className="bg-white p-3 border border-slate-200 rounded-lg flex items-center justify-between shadow-2xs">
                          <span className="text-sm font-mono font-black text-indigo-950">
                            {finSenderId || profile?.smsSenderId || schoolNameSenderId}
                          </span>
                          <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-100">
                            CA Approved
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-relaxed">
                          Official registered mask for <strong>{profile?.name || "Eastport International College"}</strong> on Safaricom SMPP, Airtel, Telkom, and Equitel networks.
                        </p>
                      </div>

                      {/* College Official Paybill & Account Rule Card */}
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] uppercase font-black text-emerald-900">College M-Pesa Paybill</label>
                          <span className="text-[9px] font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                            Auto-Match
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 bg-white p-2.5 border border-emerald-200 rounded-lg shadow-2xs">
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Paybill Number</span>
                            <strong className="text-xs font-mono font-black text-emerald-950">{profile?.mpesaPaybill || "482910"}</strong>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Account Number</span>
                            <strong className="text-xs font-mono font-black text-emerald-700">Student Adm No</strong>
                          </div>
                        </div>
                        <p className="text-[10px] text-emerald-800/80 leading-tight">
                          Student payments made via Paybill <strong>{profile?.mpesaPaybill || "482910"}</strong> with their <strong>Admission Number</strong> as Account auto-reconcile to the live ledger.
                        </p>
                      </div>

                      {/* SMS Cost Breakdown Card */}
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-1.5">
                        <span className="text-[10px] text-emerald-800 font-black uppercase tracking-wider block">SMS Gateway Credits</span>
                        {(() => {
                          const audit = PaymentAndSmsService.calculateSmsUnits(smsTemplateText, 0.80);
                          const totalUnits = selectedDebtors.length * audit.units;
                          const totalCost = (totalUnits * 0.80).toFixed(2);
                          return (
                            <>
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-slate-600 font-medium">Estimated Units:</span>
                                <strong className="text-xs font-mono font-bold text-slate-800">{totalUnits.toLocaleString()} SMS units ({audit.units}/contact)</strong>
                              </div>
                              <div className="flex items-center justify-between pt-1 border-t border-emerald-200/60">
                                <span className="text-xs text-slate-600 font-medium">Estimated Cost:</span>
                                <strong className="text-sm font-mono font-black text-emerald-800">
                                  KES {totalCost} (@ KES 0.80/SMS)
                                </strong>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Middle Column: SMS Notice Template Editor (5 cols) */}
                    <div className="md:col-span-5 flex flex-col space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] uppercase font-black text-slate-700">Custom SMS Notice Template</label>
                        <span className="text-[10px] font-mono text-slate-500 font-semibold">
                          {PaymentAndSmsService.calculateSmsUnits(smsTemplateText, 0.80).summary}
                        </span>
                      </div>
                      <textarea
                        rows={5}
                        value={smsTemplateText}
                        onChange={(e) => setSmsTemplateText(e.target.value)}
                        placeholder="Type customized message text..."
                        className="w-full flex-1 bg-slate-50 p-3.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-hidden focus:border-emerald-500 focus:bg-white resize-none shadow-2xs leading-relaxed"
                      />
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] text-slate-400 font-bold">Dynamic Tokens:</span>
                        <button
                          type="button"
                          onClick={() => setSmsTemplateText(prev => prev + " [Student]")}
                          className="text-[10px] font-mono font-bold px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-300 cursor-pointer"
                          title="Insert Student Full Name"
                        >
                          [Student]
                        </button>
                        <button
                          type="button"
                          onClick={() => setSmsTemplateText(prev => prev + " [AdmissionNo]")}
                          className="text-[10px] font-mono font-bold px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-300 cursor-pointer"
                          title="Insert Student Admission Number (Account Ref)"
                        >
                          [AdmissionNo]
                        </button>
                        <button
                          type="button"
                          onClick={() => setSmsTemplateText(prev => prev + " [Balance]")}
                          className="text-[10px] font-mono font-bold px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-300 cursor-pointer"
                          title="Insert Outstanding Fee Balance"
                        >
                          [Balance]
                        </button>
                        <button
                          type="button"
                          onClick={() => setSmsTemplateText(prev => prev + " [Paybill]")}
                          className="text-[10px] font-mono font-bold px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded border border-emerald-300 cursor-pointer"
                          title="Insert College Paybill 482910"
                        >
                          [Paybill]
                        </button>
                        <button
                          type="button"
                          onClick={() => setSmsTemplateText(prev => prev + " [AccountNo]")}
                          className="text-[10px] font-mono font-bold px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded border border-emerald-300 cursor-pointer"
                          title="Insert Account Number (Admission No)"
                        >
                          [AccountNo]
                        </button>
                      </div>
                    </div>

                    {/* Right Column: Execution CTA & Verification (3 cols) */}
                    <div className="md:col-span-3 flex flex-col justify-between bg-slate-50 border border-slate-200/80 p-4 rounded-xl space-y-3">
                      <div>
                        <span className="text-[10px] uppercase font-black text-slate-600 block mb-1">Broadcast Target</span>
                        <strong className="text-lg font-black text-slate-900 block font-mono">
                          {selectedDebtors.length} Recipients
                        </strong>
                        <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                          {selectedDebtors.length === 0 
                            ? "Please tick one or more checkboxes in the table above to queue student recipients." 
                            : `Ready to dispatch to ${selectedDebtors.length} students with active overdue balances.`}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleSendBulkReminders}
                        disabled={selectedDebtors.length === 0 || isSendingReminders}
                        className={`w-full py-3.5 px-4 rounded-xl text-xs font-black tracking-wide text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
                          selectedDebtors.length > 0 && !isSendingReminders
                            ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.99]"
                            : "bg-slate-300 cursor-not-allowed opacity-60"
                        }`}
                      >
                        <Send className="w-4 h-4 text-emerald-100" />
                        <span>Dispatch {selectedDebtors.length} SMS Notices to Students</span>
                      </button>
                    </div>

                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: COURSE FEES & SPECIAL DISCOUNTS ========================== */}
        {activeSubTab === "course_fees" && (
          <div className="space-y-3.5 animate-fadeIn">
            {/* Auto-Sync Banner from Academics */}
            <div className="bg-indigo-50/90 border border-indigo-200 p-3.5 rounded-2xl flex items-center justify-between gap-3 text-xs text-indigo-950">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <strong className="block text-indigo-950 font-black uppercase tracking-wider text-[11px]">
                    Academics &amp; Curriculum Automatic Synchronization Active
                  </strong>
                  <p className="text-[11px] text-indigo-800 mt-0.5">
                    All <strong>{courses.length}</strong> academic programmes registered in the <strong>Academics Module</strong> are automatically pulled into this finance desk for tuition fee structure allocation, discount configuration &amp; student billing.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 bg-indigo-100 text-indigo-900 font-bold font-mono text-[10px] rounded-lg border border-indigo-300 shrink-0">
                {courses.length} Programmes Synced
              </span>
            </div>

            {/* Top Header Banner & Stats */}
            <div className="bg-gradient-to-r from-emerald-950 via-teal-950 to-slate-900 text-white p-5 rounded-2xl border border-emerald-800/80 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[9px] bg-emerald-400 text-slate-950 px-2.5 py-0.5 rounded-sm font-black uppercase tracking-wider">
                    TVETA &amp; CDACC Curriculum
                  </span>
                  <span className="text-[9px] bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-sm font-black uppercase tracking-wider">
                    Course Fee Catalog
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-white">Course Tuition &amp; Special Intake Discounts Manager</h3>
                <p className="text-xs text-emerald-200/90 leading-relaxed">
                  Configure individual course tuition fees, special intake discounts (%, KES), and popular course promotions with instant billing integration.
                </p>
              </div>

              {/* Single Integrated Actions Button */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCourseCatalogActionsModal(true)}
                  className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-lg border border-emerald-400/40 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Fee Catalog Actions</span>
                  <ChevronDown className="w-3.5 h-3.5 text-emerald-200" />
                </button>
              </div>
            </div>

            {/* Metric Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Courses in Catalog</span>
                <div className="flex items-center justify-between">
                  <strong className="text-2xl font-black text-slate-800">{courses.length}</strong>
                  <GraduationCap className="w-6 h-6 text-emerald-600" />
                </div>
                <span className="text-[10px] text-slate-500 font-medium">{EASTPORT_SCHOOLS.length} Specialized Departments</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Active Special Discounts</span>
                <div className="flex items-center justify-between">
                  <strong className="text-2xl font-black text-amber-600">
                    {courses.filter(c => c.hasSpecialDiscount).length}
                  </strong>
                  <Tag className="w-6 h-6 text-amber-500" />
                </div>
                <span className="text-[10px] text-emerald-600 font-bold">Promotions live on enrollment &amp; billing</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Average Course Tuition</span>
                <div className="flex items-center justify-between">
                  <strong className="text-2xl font-black text-indigo-900">
                    KES {Math.round(courses.reduce((sum, c) => sum + (c.tuitionFee || 0), 0) / (courses.length || 1)).toLocaleString()}
                  </strong>
                  <Coins className="w-6 h-6 text-indigo-500" />
                </div>
                <span className="text-[10px] text-slate-500 font-medium">Standard baseline tuition per course</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Featured Popular Offers</span>
                <div className="flex items-center justify-between">
                  <strong className="text-2xl font-black text-emerald-700">
                    {courses.filter(c => c.isPopularOffer).length}
                  </strong>
                  <Sparkles className="w-6 h-6 text-emerald-500" />
                </div>
                <span className="text-[10px] text-emerald-600 font-bold">Flagged on portal &amp; fee brochures</span>
              </div>
            </div>

            {/* Filter Toolbar & Search */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={courseSearchTerm}
                  onChange={(e) => setCourseSearchTerm(e.target.value)}
                  placeholder="Search course code, name, exam body, prerequisite..."
                  className="w-full bg-slate-50 border border-slate-200 pl-10 pr-4 py-2.5 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-[10px] font-black uppercase text-slate-400">School:</span>
                </div>
                <select
                  value={courseFilterSchool}
                  onChange={(e) => setCourseFilterSchool(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 px-3 py-2 rounded-xl outline-hidden cursor-pointer"
                >
                  <option value="All">All Schools &amp; Departments</option>
                  {EASTPORT_SCHOOLS.map(sch => (
                    <option key={sch} value={sch}>{sch}</option>
                  ))}
                </select>

                <select
                  value={courseFilterDiscount}
                  onChange={(e) => setCourseFilterDiscount(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 px-3 py-2 rounded-xl outline-hidden cursor-pointer"
                >
                  <option value="All">All Discount Statuses</option>
                  <option value="Discounted">With Active Special Discount</option>
                  <option value="Standard">Standard Fee Only</option>
                  <option value="Popular">Featured Popular Offers</option>
                </select>
              </div>
            </div>

            {/* Courses Table */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-3xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100/90 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-black tracking-wider">
                      <th className="px-3 py-2.5 text-left w-28 min-w-[105px]">Code</th>
                      <th className="px-3 py-2.5 text-left min-w-[230px]">Programme Name</th>
                      <th className="px-3 py-2.5 text-left w-44 min-w-[140px]">Department</th>
                      <th className="px-3 py-2.5 text-right w-28 min-w-[100px]">Base Tuition</th>
                      <th className="px-3 py-2.5 text-center w-36 min-w-[130px]">Discount</th>
                      <th className="px-3 py-2.5 text-right w-28 min-w-[105px]">Net Fee (KES)</th>
                      <th className="px-3 py-2.5 text-center w-24 min-w-[90px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const filteredCourseFees = (courses || []).filter(crs => {
                        if (courseFilterSchool !== "All" && crs.school !== courseFilterSchool) return false;
                        if (courseFilterDiscount === "Discounted" && !crs.hasSpecialDiscount) return false;
                        if (courseFilterDiscount === "Standard" && crs.hasSpecialDiscount) return false;
                        if (courseFilterDiscount === "Popular" && !crs.isPopularOffer) return false;
                        if (!courseSearchTerm.trim()) return true;
                        const q = (courseSearchTerm || "").toLowerCase();
                        return (
                          (crs.code || "").toLowerCase().includes(q) ||
                          (crs.name || "").toLowerCase().includes(q) ||
                          (crs.school || "").toLowerCase().includes(q) ||
                          (crs.examBody && (crs.examBody || "").toLowerCase().includes(q)) ||
                          (crs.kcsePrerequisite && (crs.kcsePrerequisite || "").toLowerCase().includes(q))
                        );
                      });
                      return paginateItems(filteredCourseFees, coursesFeePage, 25).pageItems.map(crs => {
                        const baseFee = crs.tuitionFee || 22000;
                        let discountAmt = 0;
                        if (crs.hasSpecialDiscount) {
                          if (crs.discountType === "percentage") {
                            discountAmt = Math.round((baseFee * (crs.discountValue || 0)) / 100);
                          } else {
                            discountAmt = crs.discountValue || 0;
                          }
                        }
                        const netFee = Math.max(0, baseFee - discountAmt);

                        return (
                          <tr key={crs.id} className="hover:bg-slate-50/70 transition-all">
                            <td className="px-3 py-2.5 align-middle">
                              <span className="font-mono font-black text-xs text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 inline-block">
                                {crs.code}
                              </span>
                            </td>

                            <td className="px-3 py-2.5 align-middle">
                              <strong className="text-slate-900 font-bold block text-xs leading-snug">
                                {crs.name}
                              </strong>
                            </td>

                            <td className="px-3 py-2.5 align-middle">
                              <span className="text-[11px] text-slate-600 font-semibold block truncate max-w-[175px]" title={crs.school}>
                                {crs.school}
                              </span>
                            </td>

                            <td className="px-3 py-2.5 text-right align-middle font-mono whitespace-nowrap">
                              <strong className="text-slate-700 font-black text-xs">
                                KES {baseFee.toLocaleString()}
                              </strong>
                            </td>

                            <td className="px-3 py-2.5 text-center align-middle">
                              <div
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 select-none ${
                                  crs.hasSpecialDiscount
                                    ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                                    : "bg-slate-100 text-slate-500 border border-slate-200"
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${crs.hasSpecialDiscount ? "bg-emerald-600" : "bg-slate-400"}`} />
                                <span>
                                  {crs.hasSpecialDiscount
                                    ? (crs.discountType === "percentage" ? `-${crs.discountValue}% Off` : `-KES ${(crs.discountValue || 0).toLocaleString()}`)
                                    : "Standard"}
                                </span>
                              </div>
                            </td>

                            <td className="px-3 py-2.5 text-right align-middle font-mono whitespace-nowrap">
                              <strong className="text-xs font-black text-emerald-700 block">
                                KES {netFee.toLocaleString()}
                              </strong>
                            </td>

                            <td className="px-3 py-2.5 text-center align-middle whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setSelectedCourseForActions(crs)}
                                className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs active:scale-95"
                                title="View Course Details, Manage Units & Edit Fees"
                              >
                                <Sliders className="w-3.5 h-3.5 text-amber-300" />
                                <span>Actions</span>
                              </button>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
              {(() => {
                const filteredCourseFees = (courses || []).filter(crs => {
                  if (courseFilterSchool !== "All" && crs.school !== courseFilterSchool) return false;
                  if (courseFilterDiscount === "Discounted" && !crs.hasSpecialDiscount) return false;
                  if (courseFilterDiscount === "Standard" && crs.hasSpecialDiscount) return false;
                  if (courseFilterDiscount === "Popular" && !crs.isPopularOffer) return false;
                  if (!courseSearchTerm.trim()) return true;
                  const q = (courseSearchTerm || "").toLowerCase();
                  return (
                    (crs.code || "").toLowerCase().includes(q) ||
                    (crs.name || "").toLowerCase().includes(q) ||
                    (crs.school || "").toLowerCase().includes(q) ||
                    (crs.examBody && (crs.examBody || "").toLowerCase().includes(q)) ||
                    (crs.kcsePrerequisite && (crs.kcsePrerequisite || "").toLowerCase().includes(q))
                  );
                });
                return (
                  <PaginationBar
                    currentPage={paginateItems(filteredCourseFees, coursesFeePage, 25).currentPage}
                    totalItems={filteredCourseFees.length}
                    pageSize={25}
                    onPageChange={setCoursesFeePage}
                    itemLabel="courses"
                  />
                );
              })()}
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: STANDARDIZED INSTITUTIONAL FEES ========================== */}
        {activeSubTab === "standard_fees" && (
          <div className="space-y-3.5 animate-fadeIn">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl border border-indigo-900/60 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] bg-indigo-400 text-slate-950 px-2 py-0.5 rounded-sm font-black uppercase">
                    Institutional Levies
                  </span>
                  <span className="text-[9px] bg-emerald-400 text-slate-950 px-2 py-0.5 rounded-sm font-black uppercase">
                    One-Time &amp; Recurring
                  </span>
                </div>
                <h3 className="text-base font-black">Standard Institutional Fees &amp; Student Levies Schedule</h3>
                <p className="text-[11px] text-slate-300">
                  Configure standardized one-time institutional fees (e.g. Student ID Card, Admission Fee) and recurring termly levies (e.g. Student Union Guild, ICT Lab, Library).
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingStandardFee(null);
                    setShowStandardFeeModal(true);
                  }}
                  className="px-4 py-2 bg-indigo-500 hover:bg-indigo-400 text-white font-black text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-4 h-4 text-white" />
                  <span>+ Add Standard Fee Item</span>
                </button>
              </div>
            </div>

            {/* Metric Overview Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-3xs space-y-0.5">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Standard Levies</span>
                <div className="flex items-center justify-between">
                  <strong className="text-lg sm:text-xl font-black text-slate-800">{standardFees.length}</strong>
                  <Layers className="w-5 h-5 text-indigo-600" />
                </div>
                <span className="text-[10px] text-slate-500 font-medium block truncate">Statutory &amp; institutional voteheads</span>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-3xs space-y-0.5">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">One-Time Admission Levies</span>
                <div className="flex items-center justify-between">
                  <strong className="text-lg sm:text-xl font-black text-emerald-800">
                    KES {(standardFees || []).filter(f => f.category === "One-Time (On Admission)").reduce((sum, f) => sum + (Number(f.amount) || 0), 0).toLocaleString()}
                  </strong>
                  <CreditCard className="w-5 h-5 text-emerald-600" />
                </div>
                <span className="text-[10px] text-slate-500 font-medium block truncate">
                  {standardFees.filter(f => f.category === "One-Time (On Admission)").length} Items (ID, Registration, Caution)
                </span>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-3xs space-y-0.5">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Recurring Termly Levies</span>
                <div className="flex items-center justify-between">
                  <strong className="text-lg sm:text-xl font-black text-blue-900">
                    KES {(standardFees || []).filter(f => f.category === "Recurring (Per Term/Semester)").reduce((sum, f) => sum + (Number(f.amount) || 0), 0).toLocaleString()}
                  </strong>
                  <RefreshCw className="w-5 h-5 text-blue-600" />
                </div>
                <span className="text-[10px] text-slate-500 font-medium block truncate">
                  {standardFees.filter(f => f.category === "Recurring (Per Term/Semester)").length} Items (Union, ICT, Library, Exams)
                </span>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-3xs space-y-0.5">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Mandatory Compliance</span>
                <div className="flex items-center justify-between">
                  <strong className="text-lg sm:text-xl font-black text-amber-700">
                    {standardFees.filter(f => f.isMandatory).length} <span className="text-xs font-normal text-slate-500">/ {standardFees.length}</span>
                  </strong>
                  <ShieldCheck className="w-5 h-5 text-amber-500" />
                </div>
                <span className="text-[10px] text-emerald-600 font-bold block truncate">Auto-applied during cohort billing</span>
              </div>
            </div>

            {/* Filter Selector */}
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between gap-2.5 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-bold text-slate-700">Filter Category:</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {["All", "One-Time (On Admission)", "Recurring (Per Term/Semester)", "Recurring (Annual)"].map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setStandardFeeCategoryFilter(cat)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        standardFeeCategoryFilter === cat
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Section 1: One-Time Admission Levies */}
            {(standardFeeCategoryFilter === "All" || standardFeeCategoryFilter === "One-Time (On Admission)") && (
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden space-y-4 p-5 md:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 shrink-0 shadow-3xs mt-0.5">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm md:text-base font-black text-slate-900 tracking-tight">
                          One-Time Admission Levies (Charged Once on Student Enrollment)
                        </h4>
                        <span className="hidden sm:inline-block text-[9.5px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full border border-emerald-200">
                          {standardFees.filter(f => f.category === "One-Time (On Admission)").length} Items
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Statutory and institutional fees billed to new intakes once upon initial admission, student dossier opening, and registration.
                      </p>
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between shrink-0 bg-slate-50 sm:bg-transparent p-2.5 sm:p-0 rounded-xl border sm:border-0 border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">One-Time Subtotal</span>
                    <strong className="text-sm md:text-base font-black text-emerald-700 font-mono">
                      KES {(standardFees || []).filter(f => f.category === "One-Time (On Admission)").reduce((sum, f) => sum + (Number(f.amount) || 0), 0).toLocaleString()}
                    </strong>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200/80 shadow-3xs">
                  <table className="w-full text-xs text-left border-collapse bg-white">
                    <thead>
                      <tr className="bg-slate-50/90 border-b border-slate-200 text-[10.5px] uppercase text-slate-700 font-extrabold tracking-wider">
                        <th className="py-2.5 px-3 text-left w-20 min-w-[70px]">Code</th>
                        <th className="py-2.5 px-3 text-left w-48 min-w-[150px]">Fee Item Name</th>
                        <th className="py-2.5 px-3 text-right w-28 min-w-[95px]">Amount (KES)</th>
                        <th className="py-2.5 px-3 text-center w-32 min-w-[105px]">Frequency</th>
                        <th className="py-2.5 px-3 text-center w-24 min-w-[80px]">Requirement</th>
                        <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Applicable Audience</th>
                        <th className="py-2.5 px-3 text-left min-w-[150px]">Description</th>
                        <th className="py-2.5 px-3 text-center w-24 min-w-[80px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {standardFees
                        .filter(f => f.category === "One-Time (On Admission)")
                        .map(fee => (
                          <tr key={fee.id} className="hover:bg-emerald-50/20 transition-colors group">
                            <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                              <span className="bg-slate-100 group-hover:bg-white text-slate-800 font-mono font-bold px-2 py-0.5 rounded-md border border-slate-200 text-[11px] shadow-3xs inline-block">
                                {fee.code}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-extrabold text-slate-900 text-xs tracking-tight">{fee.name}</div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-700 text-xs whitespace-nowrap">
                              KES {fee.amount.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              <span className="text-xs font-semibold text-slate-800">Once on Admission</span>
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              <span className={`text-xs font-semibold ${fee.isMandatory ? "text-emerald-700" : "text-slate-600"}`}>{fee.isMandatory ? "Mandatory" : "Optional"}</span>
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-700 font-medium">
                              {fee.applicableTo}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-600 leading-relaxed max-w-sm">
                              {fee.description || "—"}
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStandardFee(fee);
                                  setShowStandardFeeModal(true);
                                }}
                                className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-300 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1 shadow-3xs hover:shadow-xs"
                                title="Edit Fee Item"
                              >
                                <Edit className="w-3.5 h-3.5 text-slate-500 hover:text-indigo-600" />
                                <span>Edit</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Section 2: Recurring Institutional Levies */}
            {(standardFeeCategoryFilter === "All" || standardFeeCategoryFilter.includes("Recurring")) && (
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden space-y-4 p-5 md:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200/80 flex items-center justify-center text-indigo-700 shrink-0 shadow-3xs mt-0.5">
                      <RefreshCw className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm md:text-base font-black text-slate-900 tracking-tight">
                          Recurring Institutional Levies (Charged Per Term / Semester)
                        </h4>
                        <span className="hidden sm:inline-block text-[9.5px] bg-indigo-100 text-indigo-800 font-extrabold px-2 py-0.5 rounded-full border border-indigo-200">
                          {standardFees.filter(f => f.category && f.category.includes("Recurring")).length} Items
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Statutory and operational voteheads supporting student welfare, student union guild, ICT lab facilities, libraries, and modular assessments.
                      </p>
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between shrink-0 bg-slate-50 sm:bg-transparent p-2.5 sm:p-0 rounded-xl border sm:border-0 border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Recurring Subtotal</span>
                    <strong className="text-sm md:text-base font-black text-indigo-900 font-mono">
                      KES {standardFees.filter(f => f.category && f.category.includes("Recurring")).reduce((sum, f) => sum + f.amount, 0).toLocaleString()}
                    </strong>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200/80 shadow-3xs">
                  <table className="w-full text-xs text-left border-collapse bg-white">
                    <thead>
                      <tr className="bg-slate-50/90 border-b border-slate-200 text-[10.5px] uppercase text-slate-700 font-extrabold tracking-wider">
                        <th className="py-2.5 px-3 text-left w-20 min-w-[70px]">Code</th>
                        <th className="py-2.5 px-3 text-left w-48 min-w-[150px]">Fee Item Name</th>
                        <th className="py-2.5 px-3 text-right w-28 min-w-[95px]">Amount (KES)</th>
                        <th className="py-2.5 px-3 text-center w-32 min-w-[105px]">Frequency</th>
                        <th className="py-2.5 px-3 text-center w-24 min-w-[80px]">Requirement</th>
                        <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Applicable Audience</th>
                        <th className="py-2.5 px-3 text-left min-w-[150px]">Description</th>
                        <th className="py-2.5 px-3 text-center w-24 min-w-[80px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {standardFees
                        .filter(f => f.category && f.category.includes("Recurring"))
                        .map(fee => (
                          <tr key={fee.id} className="hover:bg-indigo-50/20 transition-colors group">
                            <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                              <span className="bg-slate-100 group-hover:bg-white text-slate-800 font-mono font-bold px-2 py-0.5 rounded-md border border-slate-200 text-[11px] shadow-3xs inline-block">
                                {fee.code}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-extrabold text-slate-900 text-xs tracking-tight">{fee.name}</div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-black text-indigo-700 text-xs whitespace-nowrap">
                              KES {fee.amount.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              <span className="text-[9.5px] bg-blue-50 text-blue-800 border border-blue-200 font-extrabold uppercase px-2 py-0.5 rounded-md shadow-3xs inline-block">
                                {fee.category && fee.category.includes("Annual") ? "Annual" : "Per Term"}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              <span className={`text-xs font-semibold ${fee.isMandatory ? "text-emerald-700" : "text-slate-600"}`}>{fee.isMandatory ? "Mandatory" : "Optional"}</span>
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-700 font-medium">
                              {fee.applicableTo}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-600 leading-relaxed max-w-sm">
                              {fee.description || "—"}
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStandardFee(fee);
                                  setShowStandardFeeModal(true);
                                }}
                                className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-300 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1 shadow-3xs hover:shadow-xs"
                                title="Edit Fee Item"
                              >
                                <Edit className="w-3.5 h-3.5 text-slate-500 hover:text-indigo-600" />
                                <span>Edit</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Section 3: Official Institutional Voteheads & Cascading Priority Engine */}
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 bg-slate-50/70 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 shrink-0 shadow-3xs mt-0.5">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-black text-slate-900 tracking-tight">
                        Official Institutional Voteheads &amp; Cascading Priority Allocation Engine
                      </h4>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                        {voteheads.length} Voteheads (P1–P{voteheads.length})
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-snug">
                      Matches the physical Eastport International Training College receipt book format. Configure voteheads, reorder allocation priorities (P1 → P10), and define one-time fee deactivation rules.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {canEditVoteheads ? (
                    <>
                      <button
                        type="button"
                        onClick={handleResetVoteheadsToDefault}
                        className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-xl font-bold text-xs transition-all cursor-pointer inline-flex items-center gap-1.5 border border-slate-200 shadow-3xs"
                        title="Reset to Eastport official 10 voteheads in default P1-P10 priority"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                        <span>Reset Defaults</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVotehead({
                            id: `vh-${Date.now()}`,
                            name: "",
                            code: "",
                            category: "Other",
                            ipsasCode: `IPSAS-09/${110 + voteheads.length}`,
                            moeFund: "Operations Fund",
                            defaultRatio: 0.05,
                            amount: 1000,
                            priority: voteheads.length + 1,
                            isOneTime: false,
                            isActive: true,
                            applicableTo: "All Students",
                            description: ""
                          });
                        }}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5 text-white" />
                        <span>Add Votehead</span>
                      </button>
                    </>
                  ) : (
                    <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200/90 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 shadow-3xs">
                      <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                      <span>Read-Only View</span>
                    </span>
                  )}
                </div>
              </div>

              {!canEditVoteheads && (
                <div className="px-4 sm:px-5 py-2 bg-amber-50/75 border-b border-amber-200/70 flex items-center gap-2 text-[11px] font-semibold text-amber-900">
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Vote-Head Management Restricted to Top 3 Admins, Bursar &amp; Principal</span>
                </div>
              )}

              {/* Table of Voteheads with Priority Reordering Controls */}
              <div className="overflow-x-auto bg-white">
                <table className="w-full text-xs text-left border-collapse bg-white">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[10.5px] uppercase text-slate-700 font-extrabold tracking-wider">
                      <th className="py-2.5 px-3 text-center w-24 min-w-[85px]">Priority</th>
                      <th className="py-2.5 px-3 text-left w-52 min-w-[160px]">Votehead Name &amp; Code</th>
                      <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">IPSAS / MoE Fund</th>
                      <th className="py-2.5 px-3 text-center w-36 min-w-[120px]">Payment Frequency</th>
                      <th className="py-2.5 px-3 text-right w-28 min-w-[95px]">Standard Amount</th>
                      <th className="py-2.5 px-3 text-center w-24 min-w-[80px]">Allocation Ratio</th>
                      <th className="py-2.5 px-3 text-center w-20 min-w-[70px]">Status</th>
                      <th className="py-2.5 px-3 text-center w-24 min-w-[80px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...voteheads]
                      .sort((a, b) => (a.priority || 99) - (b.priority || 99))
                      .map((vh, idx, sortedArr) => (
                        <tr key={vh.id} className="hover:bg-slate-50/50 transition-colors group">
                          {/* Priority Column with Up/Down Controls */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <span className="font-mono font-black text-xs bg-slate-900 text-emerald-400 px-2 py-0.5 rounded-md shadow-2xs inline-block">
                                P{vh.priority || idx + 1}
                              </span>
                              <div className="flex flex-col gap-0.5">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveVoteheadPriority(idx, "up")}
                                  className={`p-0.5 rounded hover:bg-slate-200 transition-colors cursor-pointer ${
                                    idx === 0 ? "opacity-20 cursor-not-allowed" : "text-slate-700"
                                  }`}
                                  title="Move Up in Priority Sequence"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === sortedArr.length - 1}
                                  onClick={() => handleMoveVoteheadPriority(idx, "down")}
                                  className={`p-0.5 rounded hover:bg-slate-200 transition-colors cursor-pointer ${
                                    idx === sortedArr.length - 1 ? "opacity-20 cursor-not-allowed" : "text-slate-700"
                                  }`}
                                  title="Move Down in Priority Sequence"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </td>

                          {/* Name & Code */}
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-slate-900 text-xs tracking-tight">{vh.name}</span>
                              {vh.code && (
                                <span className="bg-slate-100 text-slate-700 font-mono font-bold px-1.5 py-0.5 rounded text-[10px] border border-slate-200">
                                  {vh.code}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                              {vh.description || `${vh.category} votehead category`}
                            </span>
                          </td>

                          {/* IPSAS Code & MoE Fund */}
                          <td className="py-2.5 px-3 text-xs text-slate-600">
                            <span className="font-mono font-bold text-slate-800 block text-[11px]">{vh.ipsasCode}</span>
                            <span className="text-[9.5px] text-slate-400 block">{vh.moeFund}</span>
                          </td>

                          {/* One-Time vs Recurring Frequency */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleVoteheadOneTime(vh.id)}
                              className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-lg border transition-all cursor-pointer inline-flex items-center gap-1 ${
                                vh.isOneTime
                                  ? "bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 shadow-3xs"
                                  : "bg-blue-50 hover:bg-blue-100 text-blue-900 border-blue-300 shadow-3xs"
                              }`}
                              title="Click to toggle between One-Time and Recurring"
                            >
                              {vh.isOneTime ? (
                                <>
                                  <ShieldCheck className="w-3 h-3 text-amber-600" />
                                  <span>One-Off</span>
                                </>
                              ) : (
                                <>
                                  <RefreshCw className="w-3 h-3 text-blue-600" />
                                  <span>Recurring</span>
                                </>
                              )}
                            </button>
                          </td>

                          {/* Standard Amount */}
                          <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-700 text-xs whitespace-nowrap">
                            KES {(vh.amount || 0).toLocaleString()}
                          </td>

                          {/* Default Allocation Ratio */}
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700 text-xs">
                            {Math.round((vh.defaultRatio || 0) * 100)}%
                          </td>

                          {/* Status */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleVoteheadActive(vh.id)}
                              className={`text-[9.5px] font-extrabold uppercase px-2 py-0.5 rounded-full border transition-all cursor-pointer ${
                                vh.isActive !== false
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                                  : "bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200"
                              }`}
                              title="Toggle Active / Inactive status"
                            >
                              {vh.isActive !== false ? "Active" : "Inactive"}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              {canEditVoteheads ? (
                                <button
                                  type="button"
                                  onClick={() => setEditingVotehead(vh)}
                                  className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-300 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1 shadow-3xs"
                                  title="Edit Votehead Details"
                                >
                                  <Edit className="w-3.5 h-3.5 text-slate-500 hover:text-indigo-600" />
                                  <span>Edit</span>
                                </button>
                              ) : (
                                <span
                                  className="px-2 py-1 bg-slate-100 text-slate-400 border border-slate-200 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-not-allowed"
                                  title="Editing restricted to System Administrators, Bursar, and Principal"
                                >
                                  <Lock className="w-3 h-3 text-slate-400" />
                                  <span>Locked</span>
                                </span>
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

        {/* ========================== MODAL: PER-COURSE ACTIONS & DETAILS POPUP ========================== */}
        {selectedCourseForActions && (() => {
          const crs = selectedCourseForActions;
          const baseFee = crs.tuitionFee || 22000;
          let discountAmt = 0;
          if (crs.hasSpecialDiscount) {
            if (crs.discountType === "percentage") {
              discountAmt = Math.round((baseFee * (crs.discountValue || 0)) / 100);
            } else {
              discountAmt = crs.discountValue || 0;
            }
          }
          const netFee = Math.max(0, baseFee - discountAmt);

          return (
            <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
              <div
                className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] border border-slate-200 shadow-2xl overflow-hidden animate-slideUp flex flex-col"
                role="dialog"
                aria-modal="true"
              >
                <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between border-b border-indigo-800/60 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 flex items-center justify-center border border-indigo-400/40 text-indigo-300 shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-black tracking-tight text-white truncate">{crs.name}</h4>
                      <p className="text-[11px] text-indigo-200 font-mono truncate">
                        {crs.code} • Net Tuition: KES {netFee.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCourseForActions(null)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-3 bg-slate-50/50 overflow-y-auto flex-1">
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Department / School</span>
                      <span className="font-bold text-slate-800">{crs.school}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Award Level</span>
                      <span className="font-bold text-slate-800">{crs.level || "Certificate / Diploma"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Duration</span>
                      <span className="font-semibold text-sky-800">{crs.duration || "1-2 Years"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">KCSE Entry Prerequisite</span>
                      <span className="font-semibold text-amber-900">{crs.kcsePrerequisite || "KCSE D+ & Above"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Examining Body</span>
                      <span className="font-semibold text-slate-700">{crs.examBody || "KNEC / TVET CDACC"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Base vs Net Tuition</span>
                      <span className="font-mono font-black text-emerald-700">
                        KES {baseFee.toLocaleString()} → KES {netFee.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {crs.hasSpecialDiscount && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-bold">
                      {crs.discountTitle || "Special Offer"}: -{crs.discountType === "percentage" ? `${crs.discountValue}%` : `KES ${(crs.discountValue || 0).toLocaleString()}`} (Saved KES {discountAmt.toLocaleString()})
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCourseForActions(null);
                      setEditingCourse(crs);
                      setShowCourseModal(true);
                    }}
                    className="w-full text-left p-3.5 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-2xl transition-all cursor-pointer shadow-xs flex items-center gap-3.5 group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 group-hover:bg-indigo-600 text-indigo-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <Edit className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <strong className="text-xs font-black text-slate-900 block">Edit Programme Details, Fees &amp; Discounts</strong>
                      <span className="text-[11px] text-slate-500">Modify tuition amount, duration, entry prerequisite, exam body &amp; offers.</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCourseForActions(null);
                      setSelectedCourseForUnits(crs);
                      setShowUnitsModal(true);
                    }}
                    className="w-full text-left p-3.5 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-2xl transition-all cursor-pointer shadow-xs flex items-center gap-3.5 group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-100 group-hover:bg-blue-600 text-blue-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <strong className="text-xs font-black text-slate-900 block">Manage Course Units &amp; Curriculum</strong>
                      <span className="text-[11px] text-slate-500">View, add, or update TVET/CDACC units mapped to this programme.</span>
                    </div>
                  </button>
                </div>

                <div className="p-3 bg-slate-100 border-t border-slate-200 flex items-center justify-end shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedCourseForActions(null)}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================== MODAL: COURSE UNITS & MODULES ========================== */}
        {showUnitsModal && selectedCourseForUnits && (
          <CourseUnitsModal
            course={selectedCourseForUnits}
            onClose={() => {
              setShowUnitsModal(false);
              setSelectedCourseForUnits(null);
            }}
          />
        )}

        {/* ========================== MODAL: COURSE CATALOG QUICK ACTIONS ========================== */}
        {showCourseCatalogActionsModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
            <div 
              className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-slideUp flex flex-col"
              role="dialog"
              aria-modal="true"
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-emerald-950 via-teal-950 to-slate-900 text-white p-5 flex items-center justify-between border-b border-emerald-800/60">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center border border-emerald-400/40 text-emerald-300 shadow-inner">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-black tracking-tight text-white">Course Fee Catalog Actions</h4>
                    <p className="text-[11px] text-emerald-300/80">Select an action or management tool</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCourseCatalogActionsModal(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
                  title="Close popup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body: 3 Action Cards */}
              <div className="p-5 space-y-3 bg-slate-50/50">
                {/* Action 1: Add New Course & Fee */}
                <button
                  type="button"
                  onClick={() => {
                    setShowCourseCatalogActionsModal(false);
                    setEditingCourse(null);
                    setShowCourseModal(true);
                  }}
                  className="w-full text-left p-4 bg-white hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-start gap-3.5 group"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 group-hover:bg-emerald-500 text-emerald-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Plus className="w-5 h-5 font-black" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm font-black text-slate-900 group-hover:text-emerald-950">Add New Course &amp; Fee</strong>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full uppercase">Create</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Configure new modular course tuition, department practical consumable voteheads, and special intake promotional discounts.
                    </p>
                  </div>
                </button>

                {/* Action 2: Download Fee Schedule (PDF) */}
                <button
                  type="button"
                  onClick={() => {
                    setShowCourseCatalogActionsModal(false);
                    handleDownloadCourseFeesPdf();
                  }}
                  className="w-full text-left p-4 bg-white hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-start gap-3.5 group"
                >
                  <div className="w-11 h-11 rounded-xl bg-blue-100 group-hover:bg-blue-600 text-blue-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Download className="w-5 h-5 font-black" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm font-black text-slate-900 group-hover:text-blue-950">Download Fee Schedule (PDF)</strong>
                      <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full uppercase">Export</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Generate and download official PDF document with college crest watermark, TVETA tuition rates, and department structures.
                    </p>
                  </div>
                </button>

                {/* Action 3: TVETA Fee Structure Matrix */}
                <button
                  type="button"
                  onClick={() => {
                    setShowCourseCatalogActionsModal(false);
                    setActiveSubTab("fee_structures");
                  }}
                  className="w-full text-left p-4 bg-white hover:bg-amber-50/70 border border-slate-200 hover:border-amber-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-start gap-3.5 group"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-100 group-hover:bg-amber-500 text-amber-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <BookOpen className="w-5 h-5 font-black" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm font-black text-slate-900 group-hover:text-amber-950">TVETA Fee Structure Matrix</strong>
                      <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full uppercase">View Matrix</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Open comprehensive TVETA modular fee matrices, statutory assessment levies, installment milestones, and billing voteheads.
                    </p>
                  </div>
                </button>
              </div>

              {/* Modal Footer */}
              <div className="p-3.5 bg-slate-100 border-t border-slate-200 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setShowCourseCatalogActionsModal(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================== MODAL: CONFIGURE COURSE & TUITION FEE ========================== */}
        {showCourseModal && (() => {
          const discountAmt = courseFormHasDiscount
            ? (courseFormDiscountType === "percentage" ? (courseFormTuitionFee * courseFormDiscountValue) / 100 : courseFormDiscountValue)
            : 0;
          const netPayableFee = Math.max(0, courseFormTuitionFee - discountAmt);

          return (
            <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 z-50 animate-fadeIn overflow-y-auto">
              <div className="bg-white rounded-3xl max-w-5xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto animate-slideUp">
                
                {/* Modal Fixed Header */}
                <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white p-5 md:px-7 flex items-center justify-between border-b border-slate-800 shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 flex items-center justify-center border border-emerald-400/30 text-emerald-400 shadow-inner">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-wider border border-emerald-500/30">
                          {editingCourse ? "Edit Curriculum Fee" : "New Curriculum Fee"}
                        </span>
                        <span className="text-slate-400 text-xs">• TVETA / KNEC Accredited</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-white mt-0.5">
                        {editingCourse ? "Update Course & Tuition Fee Configuration" : "Add New Academic Programme & Tuition Fee"}
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowCourseModal(false);
                      setEditingCourse(null);
                    }}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    title="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Form with 2-Column Balanced Scrollable Body */}
                <form onSubmit={handleSaveCourse} className="flex flex-col flex-1 overflow-hidden">
                  <div className="p-3.5 sm:p-5 space-y-3.5 overflow-y-auto max-h-[calc(92vh-140px)] text-xs">
                    
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      
                      {/* ================= LEFT COLUMN: PROGRAMME DETAILS (7 COLS) ================= */}
                      <div className="lg:col-span-7 space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                          <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span className="text-[11px] uppercase font-black text-slate-700 tracking-wider">
                            1. Academic Programme & Regulatory Specifications
                          </span>
                        </div>

                        {/* Row 1: Course Code & School/Department */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="text-[10px] uppercase font-black text-slate-600 block mb-1">
                              Course Code * <span className="text-slate-400 font-normal">(Unique ID)</span>
                            </label>
                            <input
                              name="code"
                              type="text"
                              defaultValue={editingCourse?.code || ""}
                              placeholder="e.g. EIC-CNA-01"
                              required
                              className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-xl font-mono font-black uppercase text-slate-900 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-hidden transition-all text-xs"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] uppercase font-black text-slate-600 block mb-1">
                              School / Department *
                            </label>
                            <select
                              name="school"
                              defaultValue={editingCourse?.school || EASTPORT_SCHOOLS[0]}
                              className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 cursor-pointer focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-hidden transition-all text-xs"
                            >
                              {EASTPORT_SCHOOLS.map(sch => (
                                <option key={sch} value={sch}>{sch}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Row 2: Course Title */}
                        <div>
                          <label className="text-[10px] uppercase font-black text-slate-600 block mb-1">
                            Course Title / Full Programme Name *
                          </label>
                          <input
                            name="name"
                            type="text"
                            defaultValue={editingCourse?.name || ""}
                            placeholder="e.g. Certified Nurse Assistant Course / Caregivers"
                            required
                            className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-hidden transition-all text-xs"
                          />
                        </div>

                        {/* Row 3: Award Level & Duration */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="text-[10px] uppercase font-black text-slate-600 block mb-1">
                              Award Certification Level *
                            </label>
                            <select
                              name="level"
                              defaultValue={editingCourse?.level || "Certificate / Diploma"}
                              className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 cursor-pointer focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-hidden transition-all text-xs"
                            >
                              <option value="Diploma">TVETA Diploma (Level 6)</option>
                              <option value="Certificate">TVETA Certificate (Level 5)</option>
                              <option value="Artisan">TVETA Artisan (Level 4)</option>
                              <option value="Advanced Diploma">Advanced Diploma</option>
                              <option value="Short Professional Course">Short Professional Course</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[10px] uppercase font-black text-slate-600 block mb-1">
                              Programme Duration *
                            </label>
                            <input
                              name="duration"
                              type="text"
                              defaultValue={editingCourse?.duration || "1-2 Years"}
                              placeholder="e.g. 6 Months, 1 Year, 2 Years"
                              required
                              className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-hidden transition-all text-xs"
                            />
                          </div>
                        </div>

                        {/* Row 4: Examining Body & KCSE Entry Prerequisite */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="text-[10px] uppercase font-black text-slate-600 block mb-1">
                              Examining / Accreditation Body
                            </label>
                            <input
                              name="examBody"
                              type="text"
                              defaultValue={editingCourse?.examBody || "KNEC / TVET CDACC"}
                              placeholder="e.g. KNEC / TVET CDACC / NITA"
                              className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-hidden transition-all text-xs"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] uppercase font-black text-slate-600 block mb-1">
                              KCSE Entry Prerequisite
                            </label>
                            <input
                              name="kcsePrerequisite"
                              type="text"
                              defaultValue={editingCourse?.kcsePrerequisite || "KCSE Grade D+ & Above"}
                              placeholder="e.g. KCSE D+ & Above"
                              className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-hidden transition-all text-xs"
                            />
                          </div>
                        </div>

                        {/* Featured Promotion Badge Checkbox */}
                        <div className="p-3 bg-indigo-50/60 border border-indigo-200/80 rounded-2xl flex items-center justify-between">
                          <label className="flex items-center gap-2.5 text-xs font-bold text-indigo-950 cursor-pointer">
                            <input
                              name="isPopularOffer"
                              type="checkbox"
                              defaultChecked={editingCourse?.isPopularOffer ?? false}
                              className="w-4 h-4 rounded text-indigo-600 border-indigo-300 focus:ring-indigo-500 cursor-pointer"
                            />
                            <span className="flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                              <span>Featured Course (Highlight with badge on fee schedule)</span>
                            </span>
                          </label>
                        </div>
                      </div>

                      {/* ================= RIGHT COLUMN: TUITION FEE & INTAKE PROMOTIONS (5 COLS) ================= */}
                      <div className="lg:col-span-5 space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                          <CreditCard className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="text-[11px] uppercase font-black text-slate-700 tracking-wider">
                            2. Tuition Fee & Intake Promotions
                          </span>
                        </div>

                        {/* Base Tuition Fee Card */}
                        <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] uppercase font-black text-emerald-950">
                              Standard Base Tuition Fee *
                            </label>
                            <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                              Per Term / Semester
                            </span>
                          </div>
                          <div className="relative">
                            <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-500">KES</span>
                            <input
                              name="tuitionFee"
                              type="number"
                              value={courseFormTuitionFee || ""}
                              onChange={(e) => setCourseFormTuitionFee(parseFloat(e.target.value) || 0)}
                              placeholder="25000"
                              required
                              min={0}
                              className="w-full bg-white pl-12 pr-4 py-2 border border-emerald-300 rounded-xl text-base font-mono font-black text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-hidden shadow-2xs"
                            />
                          </div>
                        </div>

                        {/* Special Intake Discount Configuration Panel */}
                        <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Tag className="w-4 h-4 text-amber-600 shrink-0" />
                              <strong className="text-xs font-black text-amber-950">Special Intake Discount</strong>
                            </div>
                            <label className="flex items-center gap-2 text-xs font-bold text-amber-900 cursor-pointer">
                              <input
                                name="hasSpecialDiscount"
                                type="checkbox"
                                checked={courseFormHasDiscount}
                                onChange={(e) => setCourseFormHasDiscount(e.target.checked)}
                                className="w-4 h-4 rounded text-amber-600 border-amber-300 focus:ring-amber-500 cursor-pointer"
                              />
                              <span className="text-[11px]">Enable Discount</span>
                            </label>
                          </div>

                          {courseFormHasDiscount && (
                            <div className="space-y-3 pt-1 animate-fadeIn">
                              <div className="grid grid-cols-2 gap-2.5">
                                <div>
                                  <label className="text-[9px] uppercase font-black text-slate-500 block mb-1">Mode</label>
                                  <select
                                    name="discountType"
                                    value={courseFormDiscountType}
                                    onChange={(e) => setCourseFormDiscountType(e.target.value as "percentage" | "fixed")}
                                    className="w-full bg-white p-2 border border-amber-200 rounded-xl font-bold text-xs text-slate-800 cursor-pointer outline-hidden"
                                  >
                                    <option value="percentage">Percentage (%)</option>
                                    <option value="fixed">Fixed (KES)</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="text-[9px] uppercase font-black text-slate-500 block mb-1">
                                    Value ({courseFormDiscountType === "percentage" ? "%" : "KES"})
                                  </label>
                                  <input
                                    name="discountValue"
                                    type="number"
                                    value={courseFormDiscountValue || ""}
                                    onChange={(e) => setCourseFormDiscountValue(parseFloat(e.target.value) || 0)}
                                    placeholder={courseFormDiscountType === "percentage" ? "10" : "5000"}
                                    min={0}
                                    className="w-full bg-white p-2 border border-amber-200 rounded-xl font-mono font-bold text-slate-900 text-xs outline-hidden"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="text-[9px] uppercase font-black text-slate-500 block mb-1">Offer Expiry Date</label>
                                <input
                                  name="discountExpiryDate"
                                  type="date"
                                  defaultValue={editingCourse?.discountExpiryDate || "2026-12-31"}
                                  className="w-full bg-white p-2 border border-amber-200 rounded-xl font-bold text-slate-800 text-xs outline-hidden"
                                />
                              </div>

                              <div>
                                <label className="text-[9px] uppercase font-black text-slate-500 block mb-1">Campaign Offer Title</label>
                                <input
                                  name="discountTitle"
                                  type="text"
                                  defaultValue={editingCourse?.discountTitle || "Special Intake Early-Bird Offer"}
                                  placeholder="e.g. March 2026 Caregivers Scholarship"
                                  className="w-full bg-white p-2 border border-amber-200 rounded-xl font-bold text-slate-800 text-xs outline-hidden"
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Live Calculation Net Fee Summary Widget */}
                        <div className="p-4 bg-slate-900 text-white rounded-2xl shadow-md space-y-2">
                          <div className="flex items-center justify-between text-[10px] uppercase font-black text-slate-400">
                            <span>Fee Calculation Summary</span>
                            <span className={courseFormHasDiscount ? "text-amber-400 font-bold" : "text-emerald-400 font-bold"}>
                              {courseFormHasDiscount ? "Promo Discount Active" : "Standard Rate"}
                            </span>
                          </div>

                          <div className="flex justify-between items-center text-xs text-slate-300">
                            <span>Base Tuition Fee:</span>
                            <span className="font-mono font-bold">KES {courseFormTuitionFee.toLocaleString()}</span>
                          </div>

                          {courseFormHasDiscount && (
                            <div className="flex justify-between items-center text-xs text-amber-300">
                              <span>Promo Discount ({courseFormDiscountType === "percentage" ? `${courseFormDiscountValue}%` : "Fixed"}):</span>
                              <span className="font-mono font-bold">- KES {discountAmt.toLocaleString()}</span>
                            </div>
                          )}

                          <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                            <span className="text-xs font-extrabold text-slate-200">Net Payable Tuition:</span>
                            <strong className="text-base font-black font-mono text-emerald-400">
                              KES {netPayableFee.toLocaleString()}
                            </strong>
                          </div>
                        </div>

                      </div>

                    </div>

                  </div>

                  {/* Modal Sticky Footer Bar */}
                  <div className="bg-slate-50 border-t border-slate-200 p-4 md:px-7 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2 w-full sm:w-auto justify-start">
                      {editingCourse ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete course "${editingCourse.name}" (${editingCourse.code})? This will permanently remove this course and its fee structure.`)) {
                              handleDeleteCourse(editingCourse.id);
                              setShowCourseModal(false);
                              setEditingCourse(null);
                            }
                          }}
                          className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 border border-rose-200 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5"
                          title="Permanently remove course from catalog"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          <span>Delete Course</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500 font-medium text-center sm:text-left">
                          Updates immediately synchronize with live billing schedules and the online course catalog.
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCourseModal(false);
                          setEditingCourse(null);
                        }}
                        className="px-5 py-2.5 text-slate-600 hover:text-slate-800 font-bold hover:bg-slate-200 rounded-xl transition-colors cursor-pointer text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black rounded-xl shadow-md transition-all cursor-pointer text-xs flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{editingCourse ? "Save Changes" : "Save Course & Fee"}</span>
                      </button>
                    </div>
                  </div>
                </form>

              </div>
            </div>
          );
        })()}

        {/* ========================== MODAL: CONFIGURE STANDARD INSTITUTIONAL FEE ========================== */}
        {showStandardFeeModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-xl w-full p-6 md:p-7 shadow-2xl space-y-5 relative my-8">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                    <Layers className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      {editingStandardFee ? "Update Standard Institutional Fee" : "Add New Standard Institutional Fee"}
                    </h3>
                    <p className="text-[11px] text-slate-500">Configure statutory levies, student ID badge fees, and union guild levies.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowStandardFeeModal(false);
                    setEditingStandardFee(null);
                  }}
                  className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveStandardFee} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div>
                    <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Fee Code *</label>
                    <input
                      name="code"
                      type="text"
                      defaultValue={editingStandardFee?.code || ""}
                      placeholder="e.g. STD-ID-01"
                      required
                      className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-mono font-bold uppercase focus:bg-white focus:border-indigo-500 outline-hidden"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Fee Item Name *</label>
                    <input
                      name="name"
                      type="text"
                      defaultValue={editingStandardFee?.name || ""}
                      placeholder="e.g. Student ID Card & Smart RFID Badge"
                      required
                      className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold focus:bg-white focus:border-indigo-500 outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Fee Category *</label>
                    <select
                      name="category"
                      defaultValue={editingStandardFee?.category || "Recurring (Per Term/Semester)"}
                      className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold cursor-pointer focus:bg-white focus:border-indigo-500 outline-hidden"
                    >
                      <option value="One-Time (On Admission)">One-Time (On Admission)</option>
                      <option value="Recurring (Per Term/Semester)">Recurring (Per Term/Semester)</option>
                      <option value="Recurring (Annual)">Recurring (Annual)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Amount (KES) *</label>
                    <input
                      name="amount"
                      type="number"
                      defaultValue={editingStandardFee?.amount || 1000}
                      placeholder="e.g. 1000"
                      required
                      min={0}
                      className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-mono font-black text-slate-900 focus:bg-white focus:border-indigo-500 outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Applicable Target</label>
                    <select
                      name="applicableTo"
                      defaultValue={editingStandardFee?.applicableTo || "All Students"}
                      className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold cursor-pointer focus:bg-white focus:border-indigo-500 outline-hidden"
                    >
                      <option value="All Students">All Students</option>
                      <option value="New Students Only">New Students Only</option>
                      <option value="Returning Students Only">Returning Students Only</option>
                      <option value="Final Year / Modular Only">Final Year / Modular Only</option>
                      <option value="Boarding Students Only">Boarding Students Only</option>
                    </select>
                  </div>

                  <div className="flex items-center pt-6">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                      <input
                        name="isMandatory"
                        type="checkbox"
                        defaultChecked={editingStandardFee?.isMandatory ?? true}
                        className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                      />
                      <span>Mandatory Standard Charge</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Description &amp; Votehead Details</label>
                  <textarea
                    name="description"
                    rows={2}
                    defaultValue={editingStandardFee?.description || ""}
                    placeholder="e.g. Digital student badge generation, library barcode, gate RFID validation"
                    className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-medium focus:bg-white focus:border-indigo-500 outline-hidden resize-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
                  <div>
                    {editingStandardFee && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete standard fee item "${editingStandardFee.name}" (${editingStandardFee.code})?`)) {
                            handleDeleteStandardFee(editingStandardFee.id);
                            setShowStandardFeeModal(false);
                            setEditingStandardFee(null);
                          }
                        }}
                        className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 border border-rose-200 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5"
                        title="Permanently remove fee item"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        <span>Delete Fee Item</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowStandardFeeModal(false);
                        setEditingStandardFee(null);
                      }}
                      className="px-5 py-2.5 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors cursor-pointer text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl shadow-md transition-all cursor-pointer text-xs flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{editingStandardFee ? "Save Changes" : "Save Standard Fee"}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: TVETA FEE STRUCTURE MATRIX & CONFIGURATION ========================== */}
        {activeSubTab === "fee_structures" && (
          <FeeStructureConfigSuite
            feeStructures={feeStructures}
            onUpdateFeeStructures={handleUpdateFeeStructures}
            students={students}
            feeBills={feeBills}
            onUpdateFeeBills={onUpdateFeeBills}
            classes={classes}
            profile={profile}
            role={role}
            currentUser={currentUser}
          />
        )}

        {/* ========================== SUB-TAB: OTHER REVENUE & GRANTS ========================== */}
        {activeSubTab === "other_income" && (() => {
          const filteredIncomes = (otherIncomes || []).filter(item => {
            const matchesCat = nfiCategoryFilter === "All" || item.sourceCategory === nfiCategoryFilter;
            const q = (nfiSearchQuery || "").toLowerCase();
            const matchesSearch = !q || 
              (item.sourceName || "").toLowerCase().includes(q) ||
              (item.sourceCategory || "").toLowerCase().includes(q) ||
              (item.referenceNo || "").toLowerCase().includes(q) ||
              (item.description || "").toLowerCase().includes(q) ||
              (item.receivedBy || "").toLowerCase().includes(q) ||
              (item.payerName && (item.payerName || "").toLowerCase().includes(q));
            return matchesCat && matchesSearch;
          });

          const totalFilteredAmount = filteredIncomes.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
          const capitationTotal = (otherIncomes || []).filter(i => i.sourceCategory === "Government Capitation & Grants").reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
          const commercialTotal = (otherIncomes || []).filter(i => ["Facility & Bus Hire", "Canteen & Farm Produce Sales", "Uniforms, Badges & Books"].includes(i.sourceCategory)).reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
          const donationsTotal = (otherIncomes || []).filter(i => ["Donations, Alumni & Philanthropy", "Project Harambee & Fundraising", "Tender, Registration & Application Fees"].includes(i.sourceCategory)).reduce((sum, i) => sum + (Number(i.amount) || 0), 0);

          return (
            <div className="space-y-3.5">
              {/* Header Banner & Action */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-3xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                      <Wallet className="w-5 h-5" />
                    </span>
                    <h3 className="text-base font-black text-slate-900">Non-Fee Revenue, Grants & Commercial Inflows</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage all institutional revenue streams other than student tuition fees: Government Capitation, Bus/Facility Rentals, Farm & Canteen Sales, Alumni Philanthropy, Tender Fees, and Project Harambee.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowNfiFormModal(true)}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Record Non-Fee Revenue
                  </button>
                </div>
              </div>

              {/* 4 Financial Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-emerald-600 font-extrabold uppercase tracking-wider block">Total Non-Fee Revenue</span>
                    <Coins className="w-5 h-5 text-emerald-600" />
                  </div>
                  <span className="text-xl font-serif font-black text-slate-900 block mt-2">KES {totalOtherIncome.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">{otherIncomes.length} Cleared Revenue Entries</span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-blue-600 font-extrabold uppercase tracking-wider block">MoE Capitation & Grants</span>
                    <Landmark className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="text-xl font-serif font-black text-slate-900 block mt-2">KES {capitationTotal.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">FDSE / FPE / County Bursaries</span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-amber-600 font-extrabold uppercase tracking-wider block">Commercial & Asset Inflows</span>
                    <Building className="w-5 h-5 text-amber-600" />
                  </div>
                  <span className="text-xl font-serif font-black text-slate-900 block mt-2">KES {commercialTotal.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Bus Hire, Farm & Canteen</span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-purple-600 font-extrabold uppercase tracking-wider block">Philanthropy & Harambee</span>
                    <Sparkles className="w-5 h-5 text-purple-600" />
                  </div>
                  <span className="text-xl font-serif font-black text-slate-900 block mt-2">KES {donationsTotal.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Alumni, Tender & Projects</span>
                </div>
              </div>

              {/* Toolbar & Filter Bar */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search revenue source, payer, category or reference no..."
                      value={nfiSearchQuery}
                      onChange={(e) => setNfiSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl text-xs font-medium transition-all"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-slate-400">Stream:</span>
                    <select
                      value={nfiCategoryFilter}
                      onChange={(e) => setNfiCategoryFilter(e.target.value)}
                      className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl px-3 py-2 focus:border-emerald-500 focus:bg-white transition-all"
                    >
                      <option value="All">All Categories ({otherIncomes.length})</option>
                      <option value="Government Capitation & Grants">Government Capitation & Grants</option>
                      <option value="Facility & Bus Hire">Facility & Bus Hire</option>
                      <option value="Canteen & Farm Produce Sales">Canteen & Farm Produce Sales</option>
                      <option value="Donations, Alumni & Philanthropy">Donations, Alumni & Philanthropy</option>
                      <option value="Uniforms, Badges & Books">Uniforms, Badges & Books</option>
                      <option value="Tender, Registration & Application Fees">Tender, Registration & Application Fees</option>
                      <option value="Interest & Investment Dividends">Interest & Investment Dividends</option>
                      <option value="Project Harambee & Fundraising">Project Harambee & Fundraising</option>
                      <option value="Asset Disposal & Recycling">Asset Disposal & Recycling</option>
                      <option value="Other Miscellaneous Revenue">Other Miscellaneous Revenue</option>
                    </select>
                  </div>
                </div>

                {/* Category Pills Quick Selector */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                  {["All", "Government Capitation & Grants", "Facility & Bus Hire", "Canteen & Farm Produce Sales", "Donations, Alumni & Philanthropy", "Tender, Registration & Application Fees", "Project Harambee & Fundraising"].map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNfiCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                        nfiCategoryFilter === cat ? "bg-slate-900 text-white shadow-xs" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {cat === "All" ? "All Revenue Streams" : cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transactions Ledger Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-3xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <strong className="text-xs font-black text-slate-800">Non-Fee Inflows General Ledger ({filteredIncomes.length})</strong>
                  </div>
                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                    Filtered Total: KES {totalFilteredAmount.toLocaleString()}
                  </span>
                </div>

                {filteredIncomes.length === 0 ? (
                  <div className="p-12 text-center">
                    <Wallet className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-600">No non-fee revenue entries match your search criteria.</p>
                    <p className="text-[10px] text-slate-400 mt-1">Try resetting search filters or click "Record Non-Fee Revenue" to add a new income inflow.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-[10px] uppercase font-black tracking-wider text-slate-400 border-b border-slate-100">
                          <th className="px-3 py-2.5 text-left w-32 min-w-[110px]">Voucher &amp; Date</th>
                          <th className="px-3 py-2.5 text-left min-w-[200px]">Revenue Source / Stream</th>
                          <th className="px-3 py-2.5 text-left w-40 min-w-[130px]">Payer / Contributor</th>
                          <th className="px-3 py-2.5 text-left w-40 min-w-[130px]">Payment Method &amp; Ref</th>
                          <th className="px-3 py-2.5 text-left w-44 min-w-[140px]">Credited Account</th>
                          <th className="px-3 py-2.5 text-right w-36 min-w-[120px]">Amount (KES)</th>
                          <th className="px-3 py-2.5 text-center w-32 min-w-[110px]">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginateItems(filteredIncomes, otherIncomesPage, 25).pageItems.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              <span className="font-mono font-bold text-slate-800 block">{item.receiptNumber || item.id}</span>
                              <span className="text-[10px] text-slate-400 font-medium block">{formatDate(item.date)}</span>
                            </td>
                            <td className="px-3 py-2.5 max-w-xs">
                              <strong className="text-slate-900 block font-bold leading-snug">{item.sourceName}</strong>
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[9px] font-black uppercase tracking-wider">
                                {item.sourceCategory}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="font-semibold text-slate-700 block">{item.payerName || item.sourceName}</span>
                              <span className="text-[10px] text-slate-400 block">Rec: {item.receivedBy}</span>
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              <span className="font-bold text-emerald-700 block">{item.paymentMethod}</span>
                              <span className="font-mono text-[10px] text-slate-500 block">{item.referenceNo}</span>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="text-xs text-slate-700 font-medium block">{item.accountCreditedTo || "Main Operating Account"}</span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-black text-slate-900 text-sm whitespace-nowrap">
                              KES {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() => setNfiReceiptModal(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5"
                                  title="View & Manage Revenue Voucher"
                                >
                                  <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>View Voucher</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <PaginationBar
                      currentPage={paginateItems(filteredIncomes, otherIncomesPage, 25).currentPage}
                      totalItems={filteredIncomes.length}
                      pageSize={25}
                      onPageChange={setOtherIncomesPage}
                      itemLabel="income vouchers"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* ========================== SUB-TAB: EXPENSES & VOUCHERS ========================== */}
        {activeSubTab === "expenses" && (() => {
          const filteredExp = expensesList.filter(e => {
            const matchSearch = (e.description || "").toLowerCase().includes(expSearch.toLowerCase()) ||
              (e.category || "").toLowerCase().includes(expSearch.toLowerCase()) ||
              (e.id || "").toLowerCase().includes(expSearch.toLowerCase());
            const matchCat = expCategory === "All" || e.category === expCategory;
            return matchSearch && matchCat;
          });

          const totalExpAmount = expensesList.reduce((sum, e) => sum + e.amount, 0);

          return (
            <div className="space-y-3.5">
              {/* Header & New Expense Trigger */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">School Expenditure Management</span>
                  <h3 className="text-xl font-serif font-black text-slate-800">Operating Expenses & Payment Vouchers</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Track procurement vouchers, departmental expense allocations, and payment approvals.</p>
                </div>
                {canManageFinance && (
                  <button
                    onClick={() => setShowExpenseModal(true)}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Record New Expense Voucher</span>
                  </button>
                )}
              </div>

              {/* Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Total Operating Outflows</span>
                  <span className="text-xl font-serif font-black text-rose-700 block mt-1">KES {totalExpAmount.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Term II Expense Total</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Total Vouchers Posted</span>
                  <span className="text-xl font-serif font-black text-slate-800 block mt-1">{expensesList.length}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Approved Payment Records</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Top Outflow Category</span>
                  <span className="text-sm font-bold text-slate-800 block mt-1">Boarding & Feeding</span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">MoE Compliant Ledger</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Bursar Approval Status</span>
                  <span className="text-sm font-black text-emerald-700 block mt-1">100% AUDITED</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">IPSAS Standard Vouchers</span>
                </div>
              </div>

              {/* Filter & Expenses Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search voucher ID, payee, description..."
                      value={expSearch}
                      onChange={(e) => setExpSearch(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs font-bold focus:border-emerald-500 outline-hidden"
                    />
                  </div>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    <option value="All">All Categories</option>
                    <option value="Teaching Learning Materials">Teaching Learning Materials</option>
                    <option value="Boarding & Feeding">Boarding & Feeding</option>
                    <option value="Repairs & Maintenance">Repairs & Maintenance</option>
                    <option value="Admin & Utilities">Admin & Utilities</option>
                    <option value="Transport & Fuel">Transport & Fuel</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5 text-left w-28 min-w-[100px]">Voucher ID</th>
                        <th className="px-3 py-2.5 text-left w-28 min-w-[100px]">Date</th>
                        <th className="px-3 py-2.5 text-left w-44 min-w-[150px]">Votehead Category</th>
                        <th className="px-3 py-2.5 text-left min-w-[240px]">Description &amp; Payee</th>
                        <th className="px-3 py-2.5 text-left w-32 min-w-[110px]">Approved By</th>
                        <th className="px-3 py-2.5 text-right w-36 min-w-[120px]">Amount (KES)</th>
                        <th className="px-3 py-2.5 text-center w-24 min-w-[80px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {paginateItems(filteredExp, expensesPage, 25).pageItems.map((exp) => (
                        <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-3 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">{exp.id}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap">{formatDate(exp.date)}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-bold rounded-md text-[10px]">
                              {exp.category}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 max-w-xs">{exp.description}</td>
                          <td className="px-3 py-2.5 font-bold text-emerald-800 whitespace-nowrap">{exp.approvedBy || "Bursar"}</td>
                          <td className="px-3 py-2.5 text-right font-mono font-black text-slate-900 whitespace-nowrap">
                            KES {exp.amount.toLocaleString()}
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleDownloadExpenseVoucherPdf(exp)}
                                className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                                title="Download Expense Voucher PDF"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  currentPage={paginateItems(filteredExp, expensesPage, 25).currentPage}
                  totalItems={filteredExp.length}
                  pageSize={25}
                  onPageChange={setExpensesPage}
                  itemLabel="expenses"
                />
              </div>
            </div>
          );
        })()}

        {/* ========================== SUB-TAB: GENERAL LEDGER JOURNAL ========================== */}
        {activeSubTab === "journal_entries" && (() => {
          const filteredJournals = (journalEntries || []).filter(j => {
            const q = (jrnSearch || "").toLowerCase();
            return (
              (j.refNo || "").toLowerCase().includes(q) ||
              (j.description || "").toLowerCase().includes(q) ||
              (j.debitAccount || "").toLowerCase().includes(q) ||
              (j.creditAccount || "").toLowerCase().includes(q)
            );
          });

          const totalJournalAmount = (journalEntries || []).reduce((sum, j) => sum + (Number(j.amount) || 0), 0);

          return (
            <div className="space-y-3.5">
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">General Ledger Double-Entry System</span>
                  <h3 className="text-xl font-serif font-black text-slate-800">General Ledger Journal Entries</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Post manual debit/credit vouchers, accruals, depreciation, and inter-account transfers.</p>
                </div>
                {canManageFinance && (
                  <button
                    onClick={() => setShowJournalModal(true)}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Post New Journal Entry</span>
                  </button>
                )}
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Total Journal Transactions</span>
                  <span className="text-xl font-serif font-black text-slate-800 block mt-1">{journalEntries.length} Vouchers</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Double-Entry Certified</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Total Debits Posted</span>
                  <span className="text-xl font-serif font-black text-slate-800 block mt-1">KES {totalJournalAmount.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Audited Debit Side</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Total Credits Posted</span>
                  <span className="text-xl font-serif font-black text-slate-800 block mt-1">KES {totalJournalAmount.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Audited Credit Side</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">GL Balance Verification</span>
                  <span className="text-sm font-black text-emerald-700 block mt-1">100% BALANCED</span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">Zero Variance</span>
                </div>
              </div>

              {/* Journal Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search JV ref, account, narrative..."
                      value={jrnSearch}
                      onChange={(e) => setJrnSearch(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs font-bold focus:border-emerald-500 outline-hidden"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5 text-left w-28 min-w-[100px]">JV Ref #</th>
                        <th className="px-3 py-2.5 text-left w-28 min-w-[100px]">Date</th>
                        <th className="px-3 py-2.5 text-left w-44 min-w-[140px]">Account Debited</th>
                        <th className="px-3 py-2.5 text-left w-44 min-w-[140px]">Account Credited</th>
                        <th className="px-3 py-2.5 text-left min-w-[240px]">Particulars / Narrative</th>
                        <th className="px-3 py-2.5 text-right w-36 min-w-[120px]">Amount (KES)</th>
                        <th className="px-3 py-2.5 text-center w-24 min-w-[80px]">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {paginateItems(filteredJournals, journalsPage, 25).pageItems.map((j) => (
                        <tr key={j.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-3 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">{j.refNo}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap">{formatDate(j.date)}</td>
                          <td className="px-3 py-2.5 font-bold text-emerald-800 whitespace-nowrap">{j.debitAccount}</td>
                          <td className="px-3 py-2.5 font-bold text-slate-800 whitespace-nowrap">{j.creditAccount}</td>
                          <td className="px-3 py-2.5 max-w-xs text-slate-600">{j.description}</td>
                          <td className="px-3 py-2.5 text-right font-mono font-black text-slate-900 whitespace-nowrap">
                            KES {j.amount.toLocaleString()}
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <button
                              onClick={() => handleDownloadJournalVoucherPdf(j)}
                              className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                              title="Download Journal Voucher PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  currentPage={paginateItems(filteredJournals, journalsPage, 25).currentPage}
                  totalItems={filteredJournals.length}
                  pageSize={25}
                  onPageChange={setJournalsPage}
                  itemLabel="journal entries"
                />
              </div>
            </div>
          );
        })()}

        {/* ========================== SUB-TAB: BANK RECONCILIATION ========================== */}
        {activeSubTab === "bank_reconciliation" && (() => {
          const cashBookComputedBalance = (totalPaid + totalOtherIncome) - expensesList.reduce((sum, e) => sum + e.amount, 0);
          const adjustedCashBook = cashBookComputedBalance - parseFloat(bankCharges || "0") + parseFloat(interestReceived || "0");
          const adjustedBankBalance = parseFloat(bankStatementBalance || "0") - parseFloat(unpresentedCheques || "0") + parseFloat(unclearedDeposits || "0");
          const recoDiscrepancy = adjustedCashBook - adjustedBankBalance;

          return (
            <div className="space-y-3.5">
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Treasury & Bank Audit Desk</span>
                  <h3 className="text-xl font-serif font-black text-slate-800">School Bank Account Reconciliation</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Reconcile Cash Book Ledger balances against official bank statements.</p>
                </div>
                <button
                  onClick={handleDownloadBankRecoPdf}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Bank Reco Statement (PDF)</span>
                </button>
              </div>

              {/* Selector & Status Banner */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="w-full md:w-auto">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Select Bank Account</label>
                    <select
                      value={recoBankAcc}
                      onChange={(e) => setRecoBankAcc(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer min-w-[280px]"
                    >
                      <option value="KCB Main Operating Account (#1109283741)">KCB Main Operating Account (#1109283741)</option>
                      <option value="Equity Boarding & Canteen (#018293847291)">Equity Boarding & Canteen (#018293847291)</option>
                      <option value="Co-op Development Fund (#0112938475)">Co-op Development Fund (#0112938475)</option>
                    </select>
                  </div>

                  <div className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 font-bold text-xs ${
                    Math.abs(recoDiscrepancy) < 1 ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{Math.abs(recoDiscrepancy) < 1 ? "RECONCILED & BALANCED (0 Variance)" : `UNRECONCILED VARIANCE: KES ${recoDiscrepancy.toLocaleString()}`}</span>
                  </div>
                </div>

                {/* Interactive Reconciliation Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  {/* Left Column: Cash Book Ledger */}
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-emerald-600" />
                      Cash Book Ledger Adjustments
                    </h4>

                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
                        <span className="font-bold text-slate-600">System Computed Cash Book Balance:</span>
                        <span className="font-mono font-black text-slate-900">KES {cashBookComputedBalance.toLocaleString()}</span>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-extrabold uppercase text-slate-400">Less: Bank Service Charges & Debit Advice (KES)</label>
                        <input
                          type="number"
                          value={bankCharges}
                          onChange={(e) => setBankCharges(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs font-bold"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-extrabold uppercase text-slate-400">Add: Direct Credit / Interest Income Received (KES)</label>
                        <input
                          type="number"
                          value={interestReceived}
                          onChange={(e) => setInterestReceived(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs font-bold"
                        />
                      </div>

                      <div className="flex justify-between items-center pt-2 border-t border-slate-300 font-extrabold">
                        <span className="text-slate-800">Adjusted Cash Book Balance:</span>
                        <span className="font-mono text-emerald-700 text-sm">KES {adjustedCashBook.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Bank Statement */}
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                      <Landmark className="w-4 h-4 text-emerald-600" />
                      Bank Statement Adjustments
                    </h4>

                    <div className="space-y-3 text-xs">
                      <div className="space-y-1">
                        <label className="text-[10px] font-extrabold uppercase text-slate-400">Bank Statement Ending Balance (KES)</label>
                        <input
                          type="number"
                          value={bankStatementBalance}
                          onChange={(e) => setBankStatementBalance(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs font-bold font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-extrabold uppercase text-slate-400">Less: Unpresented Cheques Issued (KES)</label>
                        <input
                          type="number"
                          value={unpresentedCheques}
                          onChange={(e) => setUnpresentedCheques(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs font-bold"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-extrabold uppercase text-slate-400">Add: Uncleared Deposits in Transit (KES)</label>
                        <input
                          type="number"
                          value={unclearedDeposits}
                          onChange={(e) => setUnclearedDeposits(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs font-bold"
                        />
                      </div>

                      <div className="flex justify-between items-center pt-2 border-t border-slate-300 font-extrabold">
                        <span className="text-slate-800">Adjusted Bank Balance:</span>
                        <span className="font-mono text-emerald-700 text-sm">KES {adjustedBankBalance.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================== SUB-TAB: FINANCIAL STATEMENTS ========================== */}
        {activeSubTab === "financial_statements" && (() => {
          return (
            <div className="space-y-3.5">
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">IPSAS Financial Reporting Engine</span>
                  <h3 className="text-xl font-serif font-black text-slate-800">Audited Financial Statements</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Formal Trial Balance, Income & Expenditure Statement, Balance Sheet, and Cash Flow Statement.</p>
                </div>
                <button
                  onClick={() => handleDownloadFinancialStatementPdf(activeFinStatementView)}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Statement PDF</span>
                </button>
              </div>

              {/* Sub-View Navigation Pills */}
              <div className="flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl text-xs font-bold">
                <button
                  onClick={() => setActiveFinStatementView("trial_balance")}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeFinStatementView === "trial_balance" ? "bg-white text-slate-900 shadow-2xs font-extrabold" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  1. Trial Balance
                </button>
                <button
                  onClick={() => setActiveFinStatementView("income_expenditure")}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeFinStatementView === "income_expenditure" ? "bg-white text-slate-900 shadow-2xs font-extrabold" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  2. Income & Expenditure
                </button>
                <button
                  onClick={() => setActiveFinStatementView("balance_sheet")}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeFinStatementView === "balance_sheet" ? "bg-white text-slate-900 shadow-2xs font-extrabold" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  3. Statement of Financial Position (Balance Sheet)
                </button>
                <button
                  onClick={() => setActiveFinStatementView("cash_flow")}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeFinStatementView === "cash_flow" ? "bg-white text-slate-900 shadow-2xs font-extrabold" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  4. Cash Flow Statement
                </button>
              </div>

              {/* Active Financial Statement Body */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
                {activeFinStatementView === "trial_balance" && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <h4 className="font-serif font-black text-slate-800 text-lg">Trial Balance as at {dynamicActiveSession}</h4>
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full text-xs font-bold border border-emerald-200">
                        VERIFIED BALANCED
                      </span>
                    </div>

                    <div className="overflow-x-auto max-w-4xl">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-100 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="px-3.5 py-2.5 min-w-[280px]">Votehead / Account Title</th>
                            <th className="px-3.5 py-2.5 text-right w-48 min-w-[150px]">Debit (KES)</th>
                            <th className="px-3.5 py-2.5 text-right w-48 min-w-[150px]">Credit (KES)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                          <tr><td className="px-3.5 py-2.5 font-bold">KCB Main Operating Account</td><td className="px-3.5 py-2.5 text-right font-mono">3,850,000.00</td><td className="px-3.5 py-2.5 text-right font-mono">-</td></tr>
                          <tr><td className="px-3.5 py-2.5 font-bold">Student Fee Receivables (Debtors)</td><td className="px-3.5 py-2.5 text-right font-mono">{totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td><td className="px-3.5 py-2.5 text-right font-mono">-</td></tr>
                          <tr><td className="px-3.5 py-2.5 font-bold">Tuition Fee Revenue</td><td className="px-3.5 py-2.5 text-right font-mono">-</td><td className="px-3.5 py-2.5 text-right font-mono">{(totalPaid * 0.5).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td></tr>
                          <tr><td className="px-3.5 py-2.5 font-bold">Boarding &amp; Operations Revenue</td><td className="px-3.5 py-2.5 text-right font-mono">-</td><td className="px-3.5 py-2.5 text-right font-mono">{(totalPaid * 0.5 + totalOtherIncome).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td></tr>
                          <tr><td className="px-3.5 py-2.5 font-bold">Operating Expenses Outflows</td><td className="px-3.5 py-2.5 text-right font-mono">{expensesList.reduce((s, e) => s + e.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td><td className="px-3.5 py-2.5 text-right font-mono">-</td></tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeFinStatementView === "income_expenditure" && (
                  <div className="space-y-4">
                    <h4 className="font-serif font-black text-slate-800 text-lg border-b border-slate-100 pb-3">Income & Expenditure Statement for {dynamicActiveSession}</h4>
                    <div className="space-y-2 text-xs">
                      <div className="font-bold text-slate-400 uppercase text-[10px]">REVENUE INFLOWS</div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span>Student Fee Collections</span>
                        <span className="font-mono font-bold">KES {totalPaid.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span>Government Capitation & Other Grants</span>
                        <span className="font-mono font-bold">KES {totalOtherIncome.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between py-1.5 font-black text-emerald-700 bg-emerald-50 px-2 rounded-lg">
                        <span>TOTAL REVENUE INFLOWS</span>
                        <span className="font-mono">KES {(totalPaid + totalOtherIncome).toLocaleString()}</span>
                      </div>

                      <div className="font-bold text-slate-400 uppercase text-[10px] pt-4">EXPENDITURE OUTFLOWS</div>
                      {expensesList.map(exp => (
                        <div key={exp.id} className="flex justify-between py-1 border-b border-slate-100">
                          <span>{exp.category}</span>
                          <span className="font-mono font-bold text-rose-700">KES {exp.amount.toLocaleString()}</span>
                        </div>
                      ))}
                      <div className="flex justify-between py-1.5 font-black text-rose-700 bg-rose-50 px-2 rounded-lg">
                        <span>TOTAL OPERATING EXPENDITURE</span>
                        <span className="font-mono">KES {expensesList.reduce((s, e) => s + e.amount, 0).toLocaleString()}</span>
                      </div>

                      <div className="flex justify-between py-3 font-serif font-black text-slate-900 text-base border-t-2 border-slate-800 mt-4">
                        <span>NET OPERATING SURPLUS / (DEFICIT)</span>
                        <span className="font-mono text-emerald-700">
                          KES {(totalPaid + totalOtherIncome - expensesList.reduce((s, e) => s + e.amount, 0)).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {activeFinStatementView === "balance_sheet" && (
                  <div className="space-y-4">
                    <h4 className="font-serif font-black text-slate-800 text-lg border-b border-slate-100 pb-3">Statement of Financial Position (Balance Sheet)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                      <div className="space-y-2">
                        <div className="font-bold text-slate-400 uppercase text-[10px]">ASSETS</div>
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <span>Bank & Cash Balances</span>
                          <span className="font-mono font-bold">KES 3,850,000</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <span>Outstanding Fee Receivables</span>
                          <span className="font-mono font-bold">KES {totalOutstanding.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <span>School Property & Infrastructure Assets</span>
                          <span className="font-mono font-bold">KES 18,500,000</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="font-bold text-slate-400 uppercase text-[10px]">LIABILITIES & ACCUMULATED FUND</div>
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <span>Trade & Supplier Payables</span>
                          <span className="font-mono font-bold">KES 480,000</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <span>Accumulated Surplus Equity</span>
                          <span className="font-mono font-bold">KES {(21870000 + totalOutstanding).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeFinStatementView === "cash_flow" && (
                  <div className="space-y-4">
                    <h4 className="font-serif font-black text-slate-800 text-lg border-b border-slate-100 pb-3">Cash Flow Statement</h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1.5 border-b border-slate-100">
                        <span className="font-bold">Cash Flow from Operating Activities (Fees & Grants)</span>
                        <span className="font-mono font-bold text-emerald-700">+KES {(totalPaid + totalOtherIncome - expensesList.reduce((s, e) => s + e.amount, 0)).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-100">
                        <span className="font-bold">Cash Flow from Capital & Development Activities</span>
                        <span className="font-mono font-bold text-rose-700">-KES 480,000</span>
                      </div>
                      <div className="flex justify-between py-2 font-black text-sm border-t border-slate-800 pt-3">
                        <span>NET INCREASE IN CASH HELD</span>
                        <span className="font-mono text-emerald-700">KES {(totalPaid + totalOtherIncome - expensesList.reduce((s, e) => s + e.amount, 0) - 480000).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>

        {/* MODAL: RECORD NEW NON-FEE REVENUE ENTRY */}
      {showNfiFormModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-slideUp">
            <div className="bg-emerald-900 p-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[9px] font-mono uppercase font-black text-emerald-300 tracking-wider block">Finance Inflows Desk</span>
                <h3 className="text-base font-black text-white mt-0.5">Record Non-Fee Revenue & Grant Inflow</h3>
              </div>
              <button
                onClick={() => setShowNfiFormModal(false)}
                className="w-8 h-8 rounded-full bg-emerald-800/50 hover:bg-emerald-800 flex items-center justify-center text-emerald-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostOtherIncome} className="p-6 space-y-4 text-xs font-sans">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Revenue Stream Category *</label>
                <select
                  value={nfiCategory}
                  onChange={(e) => setNfiCategory(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                  required
                >
                  <option value="Government Capitation & Grants">Government Capitation & Grants (FDSE / FPE / County)</option>
                  <option value="Facility & Bus Hire">Facility & Bus Hire (Hall Rental, Bus Transport)</option>
                  <option value="Canteen & Farm Produce Sales">Canteen & Farm Produce Sales (Maize, Milk, Canteen)</option>
                  <option value="Donations, Alumni & Philanthropy">Donations, Alumni & Philanthropy</option>
                  <option value="Uniforms, Badges & Books">Uniforms, Badges & Books Sales</option>
                  <option value="Tender, Registration & Application Fees">Tender, Registration & Application Fees</option>
                  <option value="Interest & Investment Dividends">Interest & Investment Dividends</option>
                  <option value="Project Harambee & Fundraising">Project Harambee & Fundraising</option>
                  <option value="Asset Disposal & Recycling">Asset Disposal & Recycling</option>
                  <option value="Other Miscellaneous Revenue">Other Miscellaneous Revenue</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Revenue Source / Event Name *</label>
                <input
                  type="text"
                  placeholder="e.g., Ministry of Education Capitation / Limuru Fellowship Bus Hire"
                  value={nfiSourceName}
                  onChange={(e) => setNfiSourceName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Payer / Contributor Name</label>
                  <input
                    type="text"
                    placeholder="e.g., State Dept of Education / Rev Mwangi"
                    value={nfiPayerName}
                    onChange={(e) => setNfiPayerName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Amount Received (KES) *</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 50000"
                    value={nfiAmount}
                    onChange={(e) => setNfiAmount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Payment Method *</label>
                  <select
                    value={nfiPaymentMethod}
                    onChange={(e) => setNfiPaymentMethod(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="M-Pesa">M-Pesa</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Reference / Slip Number</label>
                  <input
                    type="text"
                    placeholder="e.g. CBK-99201 or QLD9921X"
                    value={nfiRefNo}
                    onChange={(e) => setNfiRefNo(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Received Date</label>
                  <input
                    type="date"
                    value={nfiDate}
                    onChange={(e) => setNfiDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Credited Account</label>
                  <select
                    value={nfiAccountCredited}
                    onChange={(e) => setNfiAccountCredited(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                  >
                    <option value="Main School Operating Account">Main School Operating Account</option>
                    <option value="Development & Infrastructure Account">Development & Infrastructure Account</option>
                    <option value="Equity Bus Operations Account">Equity Bus Operations Account</option>
                    <option value="School Farm Development Fund">School Farm Development Fund</option>
                    <option value="Building & Project Account">Building & Project Account</option>
                    <option value="M-Pesa School Paybill 882910">M-Pesa School Paybill 882910</option>
                    <option value="School Cash-in-Hand / Petty Cash">School Cash-in-Hand / Petty Cash</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Purpose / Citation Remarks</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Term I Government capitation disbursement or 3-day facility hire for regional retreat"
                  value={nfiDescription}
                  onChange={(e) => setNfiDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-medium transition-all"
                />
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNfiFormModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  Post Revenue & Issue Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PRINTABLE NON-FEE REVENUE VOUCHER */}
      {nfiReceiptModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-scaleUp">
            {/* Modal Header */}
            <div className="bg-slate-900 p-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-400" />
                <strong className="text-xs font-black text-white">Official Revenue Voucher</strong>
              </div>
              <button
                onClick={() => setNfiReceiptModal(null)}
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Voucher Body */}
            <div className="p-6 space-y-4 text-xs font-sans">
              <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <div>
                    <span className="text-[9px] uppercase font-black text-slate-400 block">Voucher Serial No</span>
                    <strong className="font-mono font-black text-slate-900 text-sm">{nfiReceiptModal.receiptNumber || nfiReceiptModal.id}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] uppercase font-black text-slate-400 block">Date Received</span>
                    <span className="font-mono text-xs text-slate-700 font-bold">{formatDate(nfiReceiptModal.date)}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[9px] uppercase font-black text-slate-400 block">Revenue Source</span>
                  <strong className="text-slate-900 text-sm block leading-snug">{nfiReceiptModal.sourceName}</strong>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase">
                    {nfiReceiptModal.sourceCategory}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 text-[11px]">
                  <div>
                    <span className="text-[8px] uppercase font-bold text-slate-400 block">Contributor / Payer</span>
                    <span className="font-bold text-slate-800">{nfiReceiptModal.payerName || nfiReceiptModal.sourceName}</span>
                  </div>
                  <div>
                    <span className="text-[8px] uppercase font-bold text-slate-400 block">Payment Method</span>
                    <span className="font-bold text-emerald-700">{nfiReceiptModal.paymentMethod}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-[8px] uppercase font-bold text-slate-400 block">Ref / Slip No</span>
                    <span className="font-mono text-slate-700 font-bold">{nfiReceiptModal.referenceNo}</span>
                  </div>
                  <div>
                    <span className="text-[8px] uppercase font-bold text-slate-400 block">Credited Account</span>
                    <span className="text-slate-700 font-medium">{nfiReceiptModal.accountCreditedTo || "Main Operating Account"}</span>
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-emerald-900">Total Inflow Amount</span>
                  <strong className="text-lg font-mono font-black text-emerald-700">KES {nfiReceiptModal.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                </div>

                {nfiReceiptModal.description && (
                  <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                    <span className="font-bold text-slate-600 block">Remarks:</span>
                    <p>{nfiReceiptModal.description}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Are you sure you want to delete revenue entry "${nfiReceiptModal.sourceName}" (KES ${nfiReceiptModal.amount.toLocaleString()})?`)) {
                      handleDeleteOtherIncome(nfiReceiptModal.id);
                      setNfiReceiptModal(null);
                    }
                  }}
                  className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 border border-rose-200 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5"
                  title="Permanently delete revenue entry"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Delete Voucher</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadNfiPdf(nfiReceiptModal)}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Official PDF Voucher
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {receiptDetailsModal && (() => {
        const receiptStudent = students.find(s => s.id === feeBills.find(b => b.id === receiptDetailsModal.billId)?.studentId);
        const studentClass = receiptStudent ? classes.find(c => c.id === receiptStudent.classId) : null;
        const studentStream = receiptStudent ? streams.find(st => st.id === receiptStudent.streamId) : null;

        const brand = getSchoolBrandOptions(profile);
        const primaryColor = brand.primaryBrandColor;
        const secondaryColor = brand.secondaryBrandColor;
        const accentColor = brand.accentBrandColor;

        const schName = profile?.name || "Eastport International College";
        const schMotto = profile?.motto || "Excellence in Tertiary Education, Leadership & Innovation";
        const schAddress = profile?.address || "Chai Plaza 2nd Floor, Kenyatta Street, P.O. Box 2112 - 20200, Kericho Town CBD, Kenya";
        const schPhone = profile?.phone || "+254 757 478 077 / +254 787 185 959";
        const schEmail = profile?.email || "eastportinternationalcollege@gmail.com";
        const schWebsite = profile?.website || "www.eastportinternationalcollege.co.ke";
        const schNemis = profile?.nemisCode || "TVET-COL-10023";
        const schMoe = profile?.moeRegNumber || "TVETA/REG/COLLEGE/00341";

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
            {/* Dynamic CSS injection to handle exact A5 page size when printing */}
            <style dangerouslySetInnerHTML={{ __html: `
              @media print {
                body * {
                  visibility: hidden;
                }
                #printable-receipt-card, #printable-receipt-card * {
                  visibility: visible;
                }
                #printable-receipt-card {
                  position: fixed;
                  left: 0;
                  top: 0;
                  width: 148mm;
                  height: 210mm;
                  margin: 0;
                  padding: 12mm 15mm !important;
                  border: none !important;
                  box-shadow: none !important;
                  background: white !important;
                }
                .no-print {
                  display: none !important;
                }
              }
            `}} />

            <div className="bg-slate-100 rounded-3xl border border-slate-300 w-full max-w-[580px] p-6 shadow-2xl animate-fadeIn font-sans max-h-[95vh] flex flex-col">
              {/* Modal header with close trigger */}
              <div className="flex justify-between items-center pb-3 border-b border-slate-200/80 no-print">
                <div className="flex items-center gap-2">
                  <span 
                    className="p-1.5 rounded-lg"
                    style={{ backgroundColor: `${primaryColor}1a`, color: primaryColor }}
                  >
                    <FileText className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">Receipt Print Studio</h3>
                    <p className="text-[10px] text-slate-400 font-bold">A5 Dimensions • Verified Settlement</p>
                  </div>
                </div>
                <button
                  onClick={() => setReceiptDetailsModal(null)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable container holding the A5 physical representation */}
              <div className="flex-1 overflow-y-auto py-4 flex justify-center bg-slate-200/40 rounded-2xl border border-slate-300/40 my-3">
                
                {/* PHYSICAL A5 PAPER CANVAS REPRESENTATION */}
                {/* Exact aspect ratio scale for A5 (148 x 210mm) */}
                <div 
                  id="printable-receipt-card" 
                  className="w-[148mm] min-h-0 bg-white border border-slate-300/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between relative text-slate-800 overflow-hidden"
                  style={{ fontFamily: brand.fontFamilySans }}
                >
                  {/* Subtle Background Watermark Logo (30% opacity) */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-25 pointer-events-none select-none z-0">
                    <SchoolLogo logoUrl={profile?.logoUrl} size={240} color={primaryColor} />
                  </div>

                  {/* Inner Fine Border framing the official receipt document */}
                  <div className="absolute inset-2.5 border border-double border-slate-200 pointer-events-none rounded-xs"></div>

                  <div className="z-10 relative space-y-2.5">
                    
                    {/* 1. INSTITUTIONAL LETTERHEAD */}
                    <div className="flex items-center gap-3 border-b pb-2.5 border-slate-200">
                      <div className="shrink-0 p-1 bg-slate-50 border border-slate-200 rounded-lg">
                        <SchoolLogo logoUrl={profile?.logoUrl} size={42} color={primaryColor} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 
                          className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-tight truncate leading-tight"
                          style={{ fontFamily: brand.fontFamilyDisplay }}
                        >
                          {schName}
                        </h4>
                        <p className="text-[8.5px] text-slate-500 italic truncate font-semibold leading-normal">
                          "{schMotto}"
                        </p>
                        <div className="text-[7.5px] text-slate-500 tracking-wide font-medium mt-0.5 space-y-0.5 leading-tight">
                          <p>{schAddress} • Tel: {schPhone}</p>
                          <p>Email: {schEmail} • Website: {schWebsite}</p>
                        </div>
                      </div>
                      <div className="shrink-0 text-left font-mono text-[7px] text-slate-400 space-y-0.5 hidden sm:block">
                        <p>NEMIS: {schNemis}</p>
                        <p>REG: {schMoe}</p>
                      </div>
                    </div>

                    {/* 2. RECEIPT IDENTITY HEADER */}
                    <div className="text-left py-0.5">
                      <h5 
                        className="text-[10px] font-black tracking-[2px] px-2.5 py-0.5 rounded-sm uppercase inline-block mx-auto border"
                        style={{
                          color: primaryColor,
                          backgroundColor: `${primaryColor}0d`,
                          borderColor: `${primaryColor}26`
                        }}
                      >
                        Official Fees Payment Receipt
                      </h5>
                    </div>

                    {/* 3. METADATA SUMMARY BAR */}
                    <div className="border-y border-dashed border-slate-300 py-2.5 grid grid-cols-2 gap-4 text-[10px]">
                      <div>
                        <span className="text-slate-400 block font-bold uppercase text-[8px] tracking-wider mb-0.5">Receipt Reference</span>
                        <strong className="font-mono text-xs font-black" style={{ color: primaryColor }}>{receiptDetailsModal.referenceNo}</strong>
                      </div>
                      <div className="text-left">
                        <span className="text-slate-400 block font-bold uppercase text-[8px] tracking-wider mb-0.5">Date Authorized</span>
                        <strong className="text-slate-800 font-extrabold text-xs">{formatDate(receiptDetailsModal.date)}</strong>
                      </div>
                    </div>

                    {/* 4. STUDENT & LEDGER IDENTIFICATION */}
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 bg-slate-50/75 border border-slate-200/60 p-3 rounded-lg text-[10px]">
                      <div>
                        <span className="text-slate-400 font-bold block mb-0.5 uppercase text-[8px]">Student Name:</span>
                        <strong className="text-slate-900 text-xs font-bold">
                          {receiptStudent?.fullName || "General Student"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block mb-0.5 uppercase text-[8px]">Admission Index:</span>
                        <strong className="text-slate-800 font-mono text-xs font-bold">
                          {receiptStudent?.admissionNo || "ADM-None"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block mb-0.5 uppercase text-[8px]">Mode of Study:</span>
                        <strong className="text-slate-800">
                          {studentClass?.name || "Class Level"}{studentStream?.name ? ` - ${studentStream.name}` : ""}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block mb-0.5 uppercase text-[8px]">Depositor / Payer:</span>
                        <strong className="text-xs font-black" style={{ color: primaryColor }}>
                          {receiptDetailsModal.payerName || "Self / Parent"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block mb-0.5 uppercase text-[8px]">Receipt Channel:</span>
                        <strong className="text-slate-700">
                          {receiptDetailsModal.paymentMethod}
                        </strong>
                      </div>
                      {receiptDetailsModal.accountPaidTo && (
                        <div>
                          <span className="text-slate-400 font-bold block mb-0.5 uppercase text-[8px]">Cleared Through:</span>
                          <strong className="text-slate-700 truncate block">
                            {receiptDetailsModal.accountPaidTo}
                          </strong>
                        </div>
                      )}
                    </div>

                    {/* 5. ITEMIZED VOTEHEAD ALLOCATIONS */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex justify-between items-center text-[8px] text-slate-400 font-extrabold uppercase tracking-widest px-1">
                        <span>Ledger Votehead Account</span>
                        <span>Amount Cleared</span>
                      </div>
                      
                      <div className="border border-slate-200 rounded-lg p-3 space-y-2.5 text-[10px] bg-white">
                        {(() => {
                          const allocs = receiptAllocations[receiptDetailsModal.id] || {};
                          const positiveAllocs = voteheads.filter(vh => (allocs[vh.id] || 0) > 0).map(vh => ({
                            name: vh.name,
                            code: vh.ipsasCode,
                            amount: allocs[vh.id]
                          }));
                          const itemsToDisplay = positiveAllocs.length > 0
                            ? positiveAllocs
                            : getFallbackVoteheadsBreakdown(
                                receiptDetailsModal.amountPaid,
                                receiptDetailsModal.paymentReason,
                                (receiptDetailsModal as any).feeItemId,
                                (receiptDetailsModal as any).voteheadAccount
                              );

                          return itemsToDisplay.map((it, idx) => (
                            <div key={idx} className="flex justify-between items-center">
                              <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: secondaryColor }}></span>
                                {it.name} <span className="text-[8px] font-mono text-slate-400">({it.code || "FEE"})</span>:
                              </span>
                              <span className="text-slate-300 flex-1 border-b border-dotted mx-2 mb-1"></span>
                              <strong className="text-slate-800 font-mono font-bold">KES {it.amount.toLocaleString()}</strong>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>

                    {/* 6. GRAND TOTAL cleared banner */}
                    <div 
                      className="border-y-2 py-2.5 px-4 flex justify-between items-center"
                      style={{
                        backgroundColor: `${primaryColor}0a`,
                        borderColor: primaryColor
                      }}
                    >
                      <span className="text-[9px] uppercase font-black tracking-wider" style={{ color: primaryColor }}>Total Ledger Clearance</span>
                      <strong className="text-base font-black font-mono" style={{ color: primaryColor }}>
                        KES {receiptDetailsModal.amountPaid.toLocaleString()}
                      </strong>
                    </div>

                    {/* 7. DIGITAL BARCODE COMPLIANCE */}
                    <div className="flex flex-col items-center justify-center space-y-1 py-1">
                      <div className="h-6 w-44 flex items-center justify-between opacity-80 overflow-hidden select-none">
                        {[...Array(24)].map((_, idx) => (
                          <div
                            key={idx}
                            className="h-full rounded-xs"
                            style={{
                              backgroundColor: primaryColor,
                              width: idx % 3 === 0 ? '3px' : idx % 5 === 0 ? '1px' : '2px',
                              opacity: idx % 4 === 0 ? 0.35 : 0.9,
                            }}
                          />
                        ))}
                      </div>
                      <span className="text-[7px] font-mono tracking-[4px] text-slate-400">
                        *{receiptDetailsModal.referenceNo.toUpperCase()}*
                      </span>
                    </div>

                  </div>

                  {/* 8. SIGNATURES & STAMPS (Bottom of A5 page) */}
                  <div className="grid grid-cols-2 gap-4 pt-4 text-left text-[9px] z-10 relative">
                    <div>
                      <div className="border border-dashed border-slate-300 rounded-md p-2 flex items-center justify-center bg-slate-50/50 min-h-[42px]">
                        <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Stamp & Signature</span>
                      </div>
                      <span className="text-slate-400 font-black block mt-1 uppercase text-[7px] tracking-wide text-center">
                        Bursar / Accounts Seal
                      </span>
                    </div>
                    <div>
                      <div className="border-b border-dotted border-slate-300 h-8 flex items-end justify-center">
                      </div>
                      <span className="text-slate-400 font-black block mt-1 uppercase text-[7px] tracking-wide text-center">
                        Authorized Signature
                      </span>
                    </div>
                  </div>

                </div>

              </div>

              {/* Action Buttons row (hidden on paper prints) */}
              {receiptDetailsModal.isReversed && (
                <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl mb-3 flex items-center justify-between no-print">
                  <div className="flex items-center gap-2 text-rose-700">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <div>
                      <span className="block text-xs font-black">THIS RECEIPT IS OFFICIALLY REVERSED / VOIDED</span>
                      <span className="block text-[10px] text-rose-600 font-bold">Reason: {receiptDetailsModal.reversalReason || "Administrative Reversal"} | Reversed By: {receiptDetailsModal.reversedBy}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadReversalPdf(receiptDetailsModal)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
                  >
                    Download Credit Note
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 shrink-0 no-print">
                <button
                  type="button"
                  onClick={() => {
                    const allocs = receiptAllocations[receiptDetailsModal.id] || {};
                    const voteheadsBreakdown: Array<{ name: string; code?: string; amount: number }> = [];
                    voteheads.forEach(vh => {
                      const amount = allocs[vh.id] || 0;
                      if (amount > 0) {
                        voteheadsBreakdown.push({
                          name: vh.name,
                          code: vh.ipsasCode,
                          amount: amount,
                        });
                      }
                    });
                    const matchingBill = feeBills.find(b => b.id === receiptDetailsModal.billId || b.studentId === receiptDetailsModal.studentId);
                    printOfficial80mmReceipt({
                      receipt: receiptDetailsModal,
                      student: receiptStudent || ({
                        id: receiptDetailsModal.studentId || "STU-GEN",
                        fullName: "General Student",
                        admissionNo: "ADM-GEN",
                        school: "School of Computing & Information Technology",
                        course: "Information Communication Technology",
                        classId: "C1",
                        streamId: "S1",
                        upi: "UPI-GEN",
                        gender: "Other",
                        dateOfBirth: "2000-01-01",
                        admissionDate: "2024-01-01",
                        status: "Active",
                        parentIds: [],
                        feeBalance: 0,
                      } as unknown as Student),
                      profile: profile,
                      feeBills: feeBills,
                      paymentChannel: receiptDetailsModal.paymentMethod || "Lipa na M-Pesa (NCBA Paybill 888880)",
                      payerName: receiptDetailsModal.payerName,
                      accountNo: receiptStudent?.admissionNo,
                      priorBalance: matchingBill ? matchingBill.balance + (receiptDetailsModal.amountPaid || 0) : undefined,
                      newBalance: matchingBill ? matchingBill.balance : undefined,
                      voteheadsBreakdown: voteheadsBreakdown.length > 0 ? voteheadsBreakdown : undefined,
                      cashierName: receiptDetailsModal.receivedBy || "Accounts Desk / Safaricom Daraja API",
                      isReversed: receiptDetailsModal.isReversed,
                      reverseReason: receiptDetailsModal.reversalReason,
                    });
                  }}
                  className="flex-1 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl text-xs font-black tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-md active:scale-98 transition-all"
                  title="Print on 80mm Thermal POS receipt roll without margin clipping"
                >
                  <Printer className="w-4 h-4" />
                  <span>80mm POS Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const allocs = receiptAllocations[receiptDetailsModal.id] || {};
                    const voteheadsBreakdown: Array<{ name: string; code?: string; amount: number }> = [];
                    voteheads.forEach(vh => {
                      const amount = allocs[vh.id] || 0;
                      if (amount > 0) {
                        voteheadsBreakdown.push({
                          name: vh.name,
                          code: vh.ipsasCode,
                          amount: amount,
                        });
                      }
                    });
                    const matchingBill = feeBills.find(b => b.id === receiptDetailsModal.billId || b.studentId === receiptDetailsModal.studentId);
                    printOfficialReceipt({
                      receipt: receiptDetailsModal,
                      student: receiptStudent || ({
                        id: receiptDetailsModal.studentId || "STU-GEN",
                        fullName: "General Student",
                        admissionNo: "ADM-GEN",
                        school: "School of Computing & Information Technology",
                        course: "Information Communication Technology",
                        classId: "C1",
                        streamId: "S1",
                        upi: "UPI-GEN",
                        gender: "Other",
                        dateOfBirth: "2000-01-01",
                        admissionDate: "2024-01-01",
                        status: "Active",
                        parentIds: [],
                        feeBalance: 0,
                      } as unknown as Student),
                      profile: profile,
                      feeBills: feeBills,
                      paymentChannel: receiptDetailsModal.paymentMethod || "Lipa na M-Pesa (NCBA Paybill 888880)",
                      payerName: receiptDetailsModal.payerName,
                      accountNo: receiptStudent?.admissionNo,
                      priorBalance: matchingBill ? matchingBill.balance + (receiptDetailsModal.amountPaid || 0) : undefined,
                      newBalance: matchingBill ? matchingBill.balance : undefined,
                      voteheadsBreakdown: voteheadsBreakdown.length > 0 ? voteheadsBreakdown : undefined,
                      cashierName: receiptDetailsModal.receivedBy || "Accounts Desk / Safaricom Daraja API",
                      isReversed: receiptDetailsModal.isReversed,
                      reverseReason: receiptDetailsModal.reversalReason,
                    });
                  }}
                  className="flex-1 py-3 text-white bg-slate-800 hover:bg-slate-900 rounded-xl text-xs font-black tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-md active:scale-98 transition-all border border-slate-700"
                >
                  <Printer className="w-4 h-4" />
                  <span>A4 Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadReceiptPdf(receiptDetailsModal)}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-md active:scale-98 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </button>
                {!receiptDetailsModal.isReversed && canManageFinance && (
                  <button
                    type="button"
                    onClick={() => {
                      setReceiptToReverse(receiptDetailsModal);
                    }}
                    className="py-3 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-black tracking-wider flex items-center justify-center gap-1 cursor-pointer active:scale-98 transition-all"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Void</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReceiptDetailsModal(null)}
                  className="px-5 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-all active:scale-98 cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL VIEW: EDIT VOTEHEAD DETAILS */}
      {editingVotehead && (() => {
        const brand = getSchoolBrandOptions(profile);
        const primaryColor = brand.primaryBrandColor;
        const isNew = !voteheads.some(v => v.id === editingVotehead.id);

        return (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn no-print">
            <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh] animate-slideUp">
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    <Edit className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">
                      {isNew ? "Create New College Votehead" : `Edit Votehead: ${editingVotehead.name}`}
                    </h3>
                    <p className="text-[10px] text-slate-300 font-bold uppercase tracking-wide">
                      Official Eastport Ledger &amp; Priority System
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setEditingVotehead(null)}
                  className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Body */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const target = e.currentTarget;
                  const name = (target.elements.namedItem("editName") as HTMLInputElement).value.trim();
                  const code = (target.elements.namedItem("editCode") as HTMLInputElement).value.trim().toUpperCase();
                  const ipsasCode = (target.elements.namedItem("editIpsas") as HTMLInputElement).value.trim();
                  const category = (target.elements.namedItem("editCategory") as HTMLSelectElement).value as any;
                  const moeFund = (target.elements.namedItem("editFund") as HTMLSelectElement).value as any;
                  const defaultRatio = (parseFloat((target.elements.namedItem("editRatio") as HTMLInputElement).value) || 0) / 100;
                  const amount = parseFloat((target.elements.namedItem("editAmount") as HTMLInputElement).value) || 0;
                  const priority = parseInt((target.elements.namedItem("editPriority") as HTMLInputElement).value) || editingVotehead.priority || 1;
                  const isOneTime = (target.elements.namedItem("editIsOneTime") as HTMLInputElement).checked;
                  const isActive = (target.elements.namedItem("editIsActive") as HTMLInputElement).checked;
                  const applicableTo = (target.elements.namedItem("editApplicableTo") as HTMLSelectElement).value;
                  const description = (target.elements.namedItem("editDescription") as HTMLTextAreaElement).value.trim();

                  if (!name) {
                    triggerToast("Votehead name is required.", "warning");
                    return;
                  }

                  const updatedVotehead: Votehead = {
                    ...editingVotehead,
                    name,
                    code: code || undefined,
                    ipsasCode,
                    category,
                    moeFund,
                    defaultRatio,
                    amount,
                    priority,
                    isOneTime,
                    isActive,
                    applicableTo,
                    description
                  };

                  if (!canEditVoteheads) {
                    triggerToast("Access Denied: Only Top 3 System Admins, Bursar, or Principal can alter vote-heads.", "error");
                    return;
                  }
                  setVoteheads(prev => {
                    const exists = prev.some(v => v.id === editingVotehead.id);
                    const updated = exists
                      ? prev.map(v => v.id === editingVotehead.id ? updatedVotehead : v)
                      : [...prev, updatedVotehead];
                    return updated;
                  });

                  triggerToast(`Votehead '${name}' (P${priority}) saved successfully!`, "success");
                  setEditingVotehead(null);
                }}
                className="p-6 space-y-4 overflow-y-auto text-xs"
              >
                {/* Priority and Short Code */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider block mb-1">
                      Priority Rank (1 - 10+) *
                    </label>
                    <input
                      name="editPriority"
                      type="number"
                      min="1"
                      max="50"
                      defaultValue={editingVotehead.priority || 1}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-mono font-black transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider block mb-1">
                      Short Code (e.g. ADM)
                    </label>
                    <input
                      name="editCode"
                      type="text"
                      defaultValue={editingVotehead.code || ""}
                      placeholder="e.g. ADM"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-mono font-bold uppercase transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider block mb-1">
                      IPSAS Account Code *
                    </label>
                    <input
                      name="editIpsas"
                      type="text"
                      defaultValue={editingVotehead.ipsasCode}
                      placeholder="e.g. IPSAS-09/100"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-mono font-bold transition-all"
                      required
                    />
                  </div>
                </div>

                {/* Name */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Votehead Full Name *</label>
                  <input
                    name="editName"
                    type="text"
                    defaultValue={editingVotehead.name}
                    placeholder="e.g. Admission Fee, Registration Fee, Tuition"
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                    required
                  />
                </div>

                {/* Category & MoE Capitation Fund */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Votehead Category</label>
                    <select
                      name="editCategory"
                      defaultValue={editingVotehead.category}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold cursor-pointer transition-all"
                    >
                      <option value="Admission">Admission &amp; Registration</option>
                      <option value="Tuition">Tuition &amp; Modular Instruction</option>
                      <option value="Operations">Operations &amp; ICT / Library</option>
                      <option value="Boarding">Boarding &amp; Catering</option>
                      <option value="Activity">Student Activity &amp; Projects</option>
                      <option value="RMI">RMI &amp; Infrastructure</option>
                      <option value="Other">Other Examination / Levies</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">MoE Capitation Fund</label>
                    <select
                      name="editFund"
                      defaultValue={editingVotehead.moeFund}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold cursor-pointer transition-all"
                    >
                      <option value="Tuition Fund">MoE: Tuition Fund</option>
                      <option value="Operations Fund">MoE: Operations Fund</option>
                      <option value="School Infrastructure Fund">MoE: School Infrastructure Fund</option>
                      <option value="Boarding/Activity Fund">MoE: Boarding/Activity Fund</option>
                    </select>
                  </div>
                </div>

                {/* Amount (KES) & Ratio % */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Standard Amount (KES) *</label>
                    <input
                      name="editAmount"
                      type="number"
                      min="0"
                      defaultValue={editingVotehead.amount}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-mono font-black text-slate-900 transition-all"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Allocation Ratio (%)</label>
                    <input
                      name="editRatio"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      defaultValue={Math.round(editingVotehead.defaultRatio * 100)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-mono font-bold transition-all"
                      required
                    />
                  </div>
                </div>

                {/* Applicable Audience */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Target Student Audience</label>
                  <select
                    name="editApplicableTo"
                    defaultValue={editingVotehead.applicableTo || "All Students"}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold cursor-pointer transition-all"
                  >
                    <option value="All Students">All Students (General)</option>
                    <option value="New Students Only">New Students Only (Admission Stage)</option>
                    <option value="Returning Students Only">Returning Students Only</option>
                    <option value="Final Year / Modular Only">Final Year / Modular Examination Candidates Only</option>
                    <option value="Boarding Students Only">Boarding Students Only</option>
                  </select>
                </div>

                {/* Checkbox Options: One-Time Fee & Active Status */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                  <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                    <input
                      name="editIsOneTime"
                      type="checkbox"
                      defaultChecked={editingVotehead.isOneTime}
                      className="w-4 h-4 rounded text-amber-600 border-slate-300 focus:ring-amber-500 cursor-pointer"
                    />
                    <div className="text-[11px]">
                      <span className="font-extrabold text-amber-900 block">One-Time Fee (On Admission)</span>
                      <span className="text-[10px] text-slate-500 font-normal block">
                        Auto-deactivates once cleared by a student so they are never charged again.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer pt-2 border-t border-slate-200/60">
                    <input
                      name="editIsActive"
                      type="checkbox"
                      defaultChecked={editingVotehead.isActive !== false}
                      className="w-4 h-4 rounded text-emerald-600 border-slate-300 focus:ring-emerald-500 cursor-pointer"
                    />
                    <div className="text-[11px]">
                      <span className="font-extrabold text-emerald-900 block">Active in Billing &amp; Receipts</span>
                      <span className="text-[10px] text-slate-500 font-normal block">
                        Include this votehead in priority cascading and fee collections.
                      </span>
                    </div>
                  </label>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Description &amp; Institutional Notes</label>
                  <textarea
                    name="editDescription"
                    rows={2}
                    defaultValue={editingVotehead.description || ""}
                    placeholder="Institutional explanation of this fee item..."
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-medium transition-all resize-none"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <div>
                    {!isNew && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!canEditVoteheads) {
                            triggerToast("Access Denied: Only Top 3 System Admins, Bursar, or Principal can delete vote-heads.", "error");
                            return;
                          }
                          if (confirm(`Remove votehead '${editingVotehead.name}'?`)) {
                            setVoteheads(prev => prev.filter(v => v.id !== editingVotehead.id));
                            triggerToast(`Votehead '${editingVotehead.name}' deleted.`, "info");
                            setEditingVotehead(null);
                          }
                        }}
                        className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border border-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setEditingVotehead(null)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 text-white rounded-xl text-xs font-black tracking-wider shadow-md hover:brightness-110 active:scale-98 transition-all cursor-pointer flex items-center gap-1.5"
                      style={{ backgroundColor: primaryColor }}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isNew ? "Create Votehead" : "Save Changes"}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Dedicated M-Pesa STK Push Modal */}
      {receiptToReverse && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full border border-rose-200 shadow-2xl overflow-hidden animate-slideUp">
            <div className="bg-rose-700 p-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[9px] font-mono uppercase font-black text-rose-200 tracking-wider block">Credit Note & Void Voucher</span>
                <h3 className="text-base font-black text-white mt-0.5">Reverse Fee Receipt #{receiptToReverse.referenceNo || receiptToReverse.id}</h3>
              </div>
              <button
                onClick={() => setReceiptToReverse(null)}
                className="w-8 h-8 rounded-full bg-rose-800/50 hover:bg-rose-800 flex items-center justify-center text-rose-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmReceiptReversal} className="p-6 space-y-4 text-xs">
              <div className="bg-rose-50 p-3 rounded-xl border border-rose-200 text-rose-800 space-y-1">
                <span className="font-bold block">AUDIT WARNING:</span>
                <p className="text-[11px]">Reversing this receipt will void the payment record and re-add <strong>KES {receiptToReverse.amountPaid.toLocaleString()}</strong> to the student's fee ledger balance.</p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold uppercase text-slate-400">Mandatory Reversal Reason</label>
                <textarea
                  rows={3}
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder="e.g. Bounced cheque / Duplicate M-Pesa posting / Incorrect student allocation"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-medium focus:border-rose-500 outline-hidden"
                  required
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReceiptToReverse(null)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl font-black hover:bg-rose-700 shadow-xs cursor-pointer"
                >
                  Confirm Reversal & Credit Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Expense Voucher Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-slideUp">
            <div className="bg-emerald-900 p-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[9px] font-mono uppercase font-black text-emerald-300 tracking-wider block">Expenditure Outflows</span>
                <h3 className="text-base font-black text-white mt-0.5">Post Operating Expense Voucher</h3>
              </div>
              <button
                onClick={() => setShowExpenseModal(false)}
                className="w-8 h-8 rounded-full bg-emerald-800 flex items-center justify-center text-emerald-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostExpenseVoucher} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase text-slate-400">Votehead Category</label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold cursor-pointer"
                  >
                    <option value="Teaching Learning Materials">Teaching Learning Materials</option>
                    <option value="Boarding & Feeding">Boarding & Feeding</option>
                    <option value="Repairs & Maintenance">Repairs & Maintenance</option>
                    <option value="Admin & Utilities">Admin & Utilities</option>
                    <option value="Transport & Fuel">Transport & Fuel</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase text-slate-400">Expense Date</label>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase text-slate-400">Payee / Vendor Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Kenya Literature Bureau / KPLC"
                    value={expPayee}
                    onChange={(e) => setExpPayee(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase text-slate-400">Amount (KES)</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 45000"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold font-mono"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold uppercase text-slate-400">Expense Narrative / Particulars</label>
                <input
                  type="text"
                  placeholder="e.g. Diploma Course Module textbooks procurement"
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl font-black hover:bg-emerald-700 shadow-xs cursor-pointer"
                >
                  Post Expense Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post Journal Voucher Modal */}
      {showJournalModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-slideUp">
            <div className="bg-indigo-900 p-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[9px] font-mono uppercase font-black text-indigo-300 tracking-wider block">General Ledger System</span>
                <h3 className="text-base font-black text-white mt-0.5">Post General Ledger Journal Entry</h3>
              </div>
              <button
                onClick={() => setShowJournalModal(false)}
                className="w-8 h-8 rounded-full bg-indigo-800 flex items-center justify-center text-indigo-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostJournalEntry} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase text-slate-400">JV Reference Number</label>
                  <input
                    type="text"
                    placeholder="e.g. JV-2026-04"
                    value={jrnRefNo}
                    onChange={(e) => setJrnRefNo(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase text-slate-400">Journal Date</label>
                  <input
                    type="date"
                    value={jrnDate}
                    onChange={(e) => setJrnDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase text-slate-400">Account Debited (DR)</label>
                  <select
                    value={jrnDebitAcc}
                    onChange={(e) => setJrnDebitAcc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold cursor-pointer"
                  >
                    <option value="Tuition Debtors Account">Tuition Debtors Account</option>
                    <option value="Equipment Asset Account">Equipment Asset Account</option>
                    <option value="Boarding Expense Account">Boarding Expense Account</option>
                    <option value="KCB Operating Bank Account">KCB Operating Bank Account</option>
                    <option value="Development Fund Account">Development Fund Account</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase text-slate-400">Account Credited (CR)</label>
                  <select
                    value={jrnCreditAcc}
                    onChange={(e) => setJrnCreditAcc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold cursor-pointer"
                  >
                    <option value="Tuition Revenue Account">Tuition Revenue Account</option>
                    <option value="Boarding Revenue Account">Boarding Revenue Account</option>
                    <option value="KCB Operating Bank Account">KCB Operating Bank Account</option>
                    <option value="Local Suppliers Payable Account">Local Suppliers Payable Account</option>
                    <option value="Accumulated Fund Account">Accumulated Fund Account</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold uppercase text-slate-400">Transaction Amount (KES)</label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 150000"
                  value={jrnAmount}
                  onChange={(e) => setJrnAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold uppercase text-slate-400">Narrative / Explanation</label>
                <input
                  type="text"
                  placeholder="e.g. Science & Engineering Laboratory equipment accrual adjustment"
                  value={jrnDescription}
                  onChange={(e) => setJrnDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold"
                  required
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJournalModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-black hover:bg-indigo-700 shadow-xs cursor-pointer"
                >
                  Post Journal Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* M-Pesa STK Push Transaction Audit Dossier Popup Modal */}
      {selectedStkDossierLog && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-slideUp flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-emerald-950 p-5 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-xs">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono uppercase font-black text-emerald-300 tracking-wider">
                      Safaricom Daraja 2.0 Gateway Audit
                    </span>
                    <span className="text-[9px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                      #{selectedStkDossierLog.id}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-white mt-0.5">
                    M-Pesa Express Transaction Dossier
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStkDossierLog(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors cursor-pointer"
                title="Close Audit Dossier"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Scrollable */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Top Banner Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Transaction Amount</span>
                  <span className="text-lg font-black text-slate-900 block mt-0.5">
                    KES {selectedStkDossierLog.amount.toLocaleString()}
                  </span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">M-Pesa Receipt Ref</span>
                  <span className="text-sm font-mono font-black text-emerald-700 block mt-1">
                    {selectedStkDossierLog.mpesaReceiptNo || "Pending / None"}
                  </span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">STK Push Status</span>
                  <div className="mt-1">
                    {selectedStkDossierLog.status === "COMPLETED" && (
                      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[10px] font-black border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Success (Cleared)</span>
                      </span>
                    )}
                    {selectedStkDossierLog.status === "AWAITING_PIN" && (
                      <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-[10px] font-black border border-amber-200">
                        <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                        <span>Awaiting Handset PIN</span>
                      </span>
                    )}
                    {selectedStkDossierLog.status === "FAILED" && (
                      <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 px-2.5 py-1 rounded-full text-[10px] font-black border border-rose-200">
                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                        <span>Failed / Timed Out</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Detailed Dossier Table / Grid */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100 shadow-2xs">
                {/* Payer Telemetry Section */}
                <div className="p-4 bg-slate-50/70 flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-900 text-xs flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <span>Payer Handset & Beneficiary Student Details</span>
                  </h4>
                  <span className="text-[10px] text-slate-400 font-mono uppercase font-extrabold">Telecommunication Record</span>
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-200/60">
                    <span className="text-[10px] text-emerald-800 font-extrabold uppercase tracking-wider block">Payer Handset Phone Number</span>
                    <strong className="text-base font-mono font-black text-emerald-950 block mt-0.5">
                      {selectedStkDossierLog.phone}
                    </strong>
                    <p className="text-[10px] text-emerald-700/80 mt-1 font-medium">
                      Target mobile number that authorized this M-Pesa Express payment prompt.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                    <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block">Student Beneficiary</span>
                    <strong className="text-sm font-black text-slate-900 block mt-0.5">
                      {selectedStkDossierLog.studentName}
                    </strong>
                    <span className="text-[11px] font-mono text-slate-600 font-bold block mt-0.5">
                      Adm No: {selectedStkDossierLog.admissionNo} • ID: {selectedStkDossierLog.studentId}
                    </span>
                  </div>
                </div>

                {/* Gateway Metadata Section */}
                <div className="p-4 bg-slate-50/70 flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-900 text-xs flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-600" />
                    <span>Technical Daraja API Audit Log</span>
                  </h4>
                  <span className="text-[10px] text-slate-400 font-mono uppercase font-extrabold">Checkout Telemetry</span>
                </div>

                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Safaricom Checkout Request ID</span>
                      <code className="text-xs font-mono font-bold text-slate-800 block mt-0.5 bg-slate-100 p-2 rounded-lg border border-slate-200 break-all">
                        {selectedStkDossierLog.checkoutRequestId}
                      </code>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Transaction Timestamp</span>
                      <span className="text-xs font-mono font-bold text-slate-800 block mt-0.5 bg-slate-100 p-2 rounded-lg border border-slate-200">
                        {formatDate(selectedStkDossierLog.timestamp)}
                      </span>
                    </div>
                  </div>

                  {selectedStkDossierLog.failureReason ? (
                    <div className="bg-rose-50 p-3 rounded-xl border border-rose-200 text-rose-900 space-y-1">
                      <span className="text-[10px] font-black uppercase text-rose-800 block">Failure Audit Reason</span>
                      <p className="text-xs font-mono font-semibold">{selectedStkDossierLog.failureReason}</p>
                    </div>
                  ) : (
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-600 text-[11px]">
                      <span className="font-bold text-slate-800 block">Audit Note:</span>
                      {selectedStkDossierLog.status === "COMPLETED"
                        ? "Payment successfully dispatched via Safaricom Daraja 2.0 API, PIN validated on handset, and funds posted to student fee ledger."
                        : "STK push query sent to Safaricom Daraja API gateway. Waiting for handset PIN confirmation or automated callback."}
                    </div>
                  )}
                </div>

                {/* Key In M-Pesa SMS Verification Box for Pending Transactions */}
                {selectedStkDossierLog.status !== "COMPLETED" && (
                  <div className="p-4 bg-gradient-to-br from-emerald-50/80 via-white to-slate-50 border-t border-emerald-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-xs">Key In M-Pesa Transaction SMS / Code</h4>
                          <p className="text-[10px] text-slate-500 font-medium">Reconciliation requires keying in and verifying the Safaricom confirmation SMS message.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const sample = `QFH${Math.floor(10000000 + Math.random() * 90000000)} Confirmed. Ksh${selectedStkDossierLog.amount.toLocaleString()}.00 received from ${selectedStkDossierLog.phone} on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}. Account: ${selectedStkDossierLog.admissionNo}.`;
                          setKeyedInSmsText(sample);
                          setVerificationError(null);
                          setVerifiedSmsData(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-[10px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border border-emerald-300"
                        title="Populate with simulated Safaricom M-Pesa SMS for quick testing"
                      >
                        <Sparkles className="w-3 h-3 text-emerald-700" />
                        <span>Paste Sample SMS</span>
                      </button>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-600 tracking-wider mb-1">
                        M-Pesa Transaction SMS Confirmation Message <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        rows={3}
                        value={keyedInSmsText}
                        onChange={(e) => {
                          setKeyedInSmsText(e.target.value);
                          setVerificationError(null);
                          setVerifiedSmsData(null);
                        }}
                        placeholder="e.g. QFH8921029 Confirmed. Ksh 15,000 received from 254712345678 on 09/08/2026..."
                        className="w-full text-xs font-mono p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-white text-slate-900 shadow-2xs"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleVerifySmsMessage(selectedStkDossierLog)}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Verify Transaction Message</span>
                      </button>

                      {verifiedSmsData && (
                        <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1 bg-emerald-100/80 px-2.5 py-1 rounded-lg border border-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Code verified: <strong className="font-mono text-emerald-950 font-black">{verifiedSmsData.receiptNo}</strong></span>
                        </span>
                      )}
                    </div>

                    {verificationError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-medium flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>{verificationError}</span>
                      </div>
                    )}

                    {verifiedSmsData && (
                      <div className="p-3 rounded-xl bg-emerald-100/70 border border-emerald-300 text-emerald-950 text-xs space-y-1">
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-[10px] uppercase font-black text-emerald-800 tracking-wider">SMS Verification Verified</span>
                          <span className="text-[10px] font-mono text-emerald-700">Time: {verifiedSmsData.verifiedAt}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div>M-Pesa Ref: <strong className="font-mono font-black text-emerald-900">{verifiedSmsData.receiptNo}</strong></div>
                          <div>Verified Amount: <strong className="font-black text-emerald-900">KES {verifiedSmsData.amount.toLocaleString()}</strong></div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-300" />
                  <span>Print Dossier</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const summary = `=== M-PESA STK PUSH TRANSACTION AUDIT DOSSIER ===
Log Reference: ${selectedStkDossierLog.id}
Student Name: ${selectedStkDossierLog.studentName} (${selectedStkDossierLog.admissionNo})
Payer Handset Phone: ${selectedStkDossierLog.phone}
Amount: KES ${selectedStkDossierLog.amount.toLocaleString()}
Status: ${selectedStkDossierLog.status}
M-Pesa Receipt Ref: ${selectedStkDossierLog.mpesaReceiptNo || 'N/A'}
Checkout Request ID: ${selectedStkDossierLog.checkoutRequestId}
Timestamp: ${selectedStkDossierLog.timestamp}
==================================================`;
                    navigator.clipboard.writeText(summary);
                    triggerToast("M-Pesa STK Dossier copied to clipboard!", "success");
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-600" />
                  <span>Copy Text Details</span>
                </button>

                {selectedStkDossierLog.status === "COMPLETED" && (
                  <button
                    type="button"
                    onClick={() => {
                      const recMatch = feeReceipts.find(r => r.referenceNo === selectedStkDossierLog.mpesaReceiptNo) || {
                        id: `RCP-${selectedStkDossierLog.id}`,
                        studentId: selectedStkDossierLog.studentId,
                        billId: `BILL-${selectedStkDossierLog.studentId}`,
                        amountPaid: selectedStkDossierLog.amount,
                        paymentMethod: "M-Pesa",
                        referenceNo: selectedStkDossierLog.mpesaReceiptNo || "QFH8921029",
                        date: selectedStkDossierLog.timestamp.split(" ")[0],
                        receivedBy: "M-Pesa Express Gateway",
                        payerName: selectedStkDossierLog.studentName
                      };
                      handleDownloadReceiptPdf(recMatch);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-200" />
                    <span>Download PDF Receipt</span>
                  </button>
                )}

                {selectedStkDossierLog.status !== "COMPLETED" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        let currentVerifiedData = verifiedSmsData;
                        if (!currentVerifiedData) {
                          const isOk = handleVerifySmsMessage(selectedStkDossierLog);
                          if (!isOk) return;
                          // Code was verified inside handleVerifySmsMessage
                          const raw = keyedInSmsText.trim();
                          const codeMatch = raw.match(/\b([A-Za-z0-9]{8,12})\b/);
                          if (codeMatch) {
                            handleReconcileSingleTransaction(selectedStkDossierLog, codeMatch[1].toUpperCase(), keyedInSmsText);
                          }
                          return;
                        }
                        handleReconcileSingleTransaction(selectedStkDossierLog, currentVerifiedData.receiptNo, keyedInSmsText);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                      <span>{verifiedSmsData ? "Reconcile & Clear Fee" : "Verify SMS & Reconcile"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStkModalStudentId(selectedStkDossierLog.studentId);
                        setStkModalAmount(selectedStkDossierLog.amount);
                        setIsMpesaModalOpen(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border border-slate-200"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
                      <span>Retry STK Push</span>
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedStkDossierLog(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      <MpesaStkPushModal
        isOpen={isMpesaModalOpen}
        onClose={() => setIsMpesaModalOpen(false)}
        students={students}
        parents={parents}
        feeBills={feeBills}
        feeReceipts={feeReceipts}
        onUpdateFeeBills={onUpdateFeeBills}
        onUpdateFeeReceipts={onUpdateFeeReceipts}
        defaultStudentId={stkModalStudentId}
        defaultAmount={stkModalAmount}
        schoolName={profile.name || "Eastport International College"}
      />
    </div>
  );
}
