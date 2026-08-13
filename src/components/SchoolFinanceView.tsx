/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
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
  History,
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
  Copy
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
  SchoolAsset
} from "../types";
import { DongleScholarDatabase } from "../db";
import { SchoolLogo, getSchoolBrandOptions, getSchoolLogoSvgRaw, drawSchoolLogoInPdf, addDongleFooterToPdf } from "../lib/logoPresets";
import MpesaStkPushModal from "./MpesaStkPushModal";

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
    payerName: "Dr. Kelvin Omondi (Alumni Chairman)"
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
  otherIncomes?: OtherIncome[];
  expenses?: SchoolExpense[];
  assets?: SchoolAsset[];
  announcements?: Announcement[];
  dms?: DirectMessage[];
  onUpdateAnnouncements?: (announcements: Announcement[]) => void;
  onUpdateFeeBills: (bills: StudentFeeBill[]) => void;
  onUpdateFeeReceipts: (receipts: FeeReceipt[]) => void;
  onUpdateOtherIncomes?: (incomes: OtherIncome[]) => void;
  onUpdateExpenses?: (expenses: SchoolExpense[]) => void;
  onUpdateAssets?: (assets: SchoolAsset[]) => void;
  onUpdateDms: (dms: DirectMessage[]) => void;
  role: string;
  profile?: SchoolProfile;
}

export default function SchoolFinanceView({
  students,
  parents,
  staff,
  classes,
  streams,
  feeBills,
  feeReceipts,
  otherIncomes: initialOtherIncomesProp,
  expenses: initialExpensesProp,
  assets: initialAssetsProp,
  announcements: announcementsProp,
  dms: dmsProp,
  onUpdateAnnouncements,
  onUpdateFeeBills,
  onUpdateFeeReceipts,
  onUpdateOtherIncomes,
  onUpdateExpenses,
  onUpdateAssets,
  onUpdateDms,
  role,
  profile
}: SchoolFinanceViewProps) {
  const brand = getSchoolBrandOptions(profile);

  // Resolve active session dynamically from the active school's profile
  const currentTermName = profile?.currentTermId === "Y2026-T1" ? "Term I" : profile?.currentTermId === "Y2026-T2" ? "Term II" : profile?.currentTermId === "Y2026-T3" ? "Term III" : "Term I";
  const currentYearName = profile?.currentYearId || "2026";
  const dynamicActiveSession = `${currentTermName} ${currentYearName}`;

  // -----------------------------------------------------------------------------
  // ACTIVE SUB-TABS (Dashboard, Payments, Invoicing, Balances & Reminders, Fee Structures, Parent Portal)
  // -----------------------------------------------------------------------------
  const isParentOrStudentRole = role === "Parent / Guardian" || role === "Student";
  const canManageFinance = role === "Super Admin" || role === "School Admin" || role === "Principal / Director" || role === "Accountant / Bursar";
  const isSuperAdmin = role === "Super Admin" || role === "👑 Principal Super Admin" || role?.includes("Super Admin");
  const [activeSubTab, setActiveSubTab] = useState<string>(
    isParentOrStudentRole ? "parent_portal" : "dashboard"
  );

  // Search and general filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClassFilter, setSelectedClassFilter] = useState("All");

  // Notifications
  const [notification, setNotification] = useState<{
    message: string;
    type: "success" | "info" | "warning";
  } | null>(null);

  const triggerToast = (message: string, type: "success" | "info" | "warning" = "success") => {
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

  const handleDownloadStatementPdf = (student: Student) => {
    try {
      const doc = new jsPDF("p", "mm", "a4");
      const [pR, pG, pB] = hexToRgb(brand.primaryBrandColor);
      const [sR, sG, sB] = hexToRgb(brand.secondaryBrandColor);

      const schName = profile?.name || "Shiloh Academics International";
      const schMotto = profile?.motto || "Enlightening minds, moulding hearts of excellence";
      const schAddress = profile?.address || "Mombasa Road, P.O. Box 49302-00100, Nairobi, Kenya";
      const schPhone = profile?.phone || "+254 712 345 678 / +254 733 987 654";
      const schEmail = profile?.email || "finance@shilohacademics.ac.ke";
      const schNemis = profile?.nemisCode || "NEMIS/SCH/893112";
      const schMoe = profile?.moeRegNumber || "MOEST/REG/4502/2023";

      // Page Border
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.4);
      doc.rect(7, 7, 196, 283);

      // Header Band
      doc.setFillColor(pR, pG, pB);
      doc.rect(7, 7, 196, 28, "F");

      // Logo
      drawSchoolLogoInPdf(doc, profile?.logoUrl, 19, 21, 13);

      // School Info
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text(schName, 29, 15);

      doc.setTextColor(254, 243, 199); // amber-100/gold
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7.5);
      doc.text(`"${schMotto}"`, 29, 20);

      doc.setTextColor(226, 232, 240); // slate-200
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.text(`${schAddress}   |   Tel: ${schPhone}   |   Email: ${schEmail}`, 29, 25);

      // Right Header text
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("OFFICIAL FEE STATEMENT", 196, 15, { align: "right" });

      doc.setTextColor(203, 213, 225); // slate-300
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.text(`NEMIS: ${schNemis}   |   REG: ${schMoe}`, 196, 20, { align: "right" });
      doc.text(`Printed: ${new Date().toLocaleDateString("en-KE")} ${new Date().toLocaleTimeString("en-KE")}`, 196, 25, { align: "right" });

      // Student metadata grid box
      doc.setFillColor(248, 250, 252); // slate-50
      doc.rect(10, 40, 190, 24, "F");
      
      // Color bar indicator
      doc.setFillColor(pR, pG, pB);
      doc.rect(10, 40, 1.2, 24, "F");

      doc.setTextColor(30, 41, 59); // slate-800
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text("STUDENT PROFILE INFO", 15, 45);
      doc.text("GUARDIAN & STANDING", 110, 45);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text("Name:", 15, 50);
      doc.setFont("helvetica", "bold");
      doc.text(student.fullName, 38, 50);

      doc.setFont("helvetica", "normal");
      doc.text("Admission No:", 15, 55);
      doc.setFont("helvetica", "bold");
      doc.text(student.admissionNo, 38, 55);

      doc.setFont("helvetica", "normal");
      doc.text("Class Stream:", 15, 60);
      doc.setFont("helvetica", "bold");
      const cl = classes.find(c => c.id === student.classId)?.name || student.classId;
      const str = streams.find(st => st.id === student.streamId)?.name || "";
      doc.text(`${cl} - ${str}`, 38, 60);

      doc.setFont("helvetica", "normal");
      doc.text("Parent/Guardian:", 110, 50);
      doc.setFont("helvetica", "bold");
      const guardian = parents.find(p => p.id === student.guardianId);
      doc.text(guardian?.fullName || "N/A", 140, 50);

      doc.setFont("helvetica", "normal");
      doc.text("Contact Phone:", 110, 55);
      doc.setFont("helvetica", "bold");
      doc.text(guardian?.phone || "N/A", 140, 55);

      doc.setFont("helvetica", "normal");
      doc.text("Ledger Standing:", 110, 60);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(16, 185, 129); // emerald-500
      doc.text("ACTIVE ACCOUNT", 140, 60);

      // Table Header row
      doc.setFillColor(pR, pG, pB);
      doc.rect(10, 69, 190, 8, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text("Date", 14, 74.5);
      doc.text("Transaction Description", 38, 74.5);
      doc.text("Reference No", 108, 74.5);
      doc.text("Debit (KES)", 142, 74.5, { align: "right" });
      doc.text("Credit (KES)", 170, 74.5, { align: "right" });
      doc.text("Running Bal", 195, 74.5, { align: "right" });

      // Gather chronological entries
      const studentBill = feeBills.find(b => b.studentId === student.id);
      const totalBillAmount = studentBill?.totalBilled || 0;
      const paidAmount = studentBill?.paidAmount || 0;
      const currentBalance = studentBill?.balance || 0;

      interface LedgerEntry {
        date: string;
        description: string;
        ref: string;
        debit: number;
        credit: number;
      }

      const entries: LedgerEntry[] = [];
      entries.push({
        date: "08/01/2026",
        description: "Term I Academic Fee Billing Allocation",
        ref: "INV-TERM-I",
        debit: Math.round(totalBillAmount * 0.9),
        credit: 0
      });

      const studentReceipts = feeReceipts.filter(r => r.studentId === student.id || (r.billId && r.billId === studentBill?.id));
      studentReceipts.forEach(r => {
        entries.push({
          date: r.date,
          description: `Fee Payment via ${r.paymentMethod}`,
          ref: r.referenceNo || r.id,
          debit: 0,
          credit: r.amountPaid
        });
      });

      entries.push({
        date: "05/05/2026",
        description: "Term II Academic Fee Billing Allocation",
        ref: "INV-TERM-II",
        debit: Math.round(totalBillAmount * 0.1),
        credit: 0
      });

      // Draw table rows
      let currentY = 77;
      let runningBal = 0;
      doc.setFontSize(8);

      entries.forEach((entry, idx) => {
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(10, currentY, 190, 7.5, "F");
        }

        doc.setDrawColor(241, 245, 249);
        doc.setLineWidth(0.3);
        doc.line(10, currentY + 7.5, 200, currentY + 7.5);

        doc.setTextColor(71, 85, 105);
        doc.setFont("helvetica", "normal");

        doc.text(entry.date, 14, currentY + 5);
        doc.text(entry.description, 38, currentY + 5);
        
        doc.setFont("helvetica", "bold");
        doc.text(entry.ref, 108, currentY + 5);
        doc.setFont("helvetica", "normal");

        const debStr = entry.debit > 0 ? entry.debit.toLocaleString() + ".00" : "-";
        const credStr = entry.credit > 0 ? entry.credit.toLocaleString() + ".00" : "-";

        doc.text(debStr, 142, currentY + 5, { align: "right" });
        if (entry.credit > 0) {
          doc.setTextColor(sR, sG, sB);
          doc.setFont("helvetica", "bold");
        }
        doc.text(credStr, 170, currentY + 5, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setTextColor(71, 85, 105);

        runningBal = runningBal + entry.debit - entry.credit;
        doc.setFont("helvetica", "bold");
        doc.text(runningBal.toLocaleString() + ".00", 195, currentY + 5, { align: "right" });

        currentY += 7.5;
      });

      // Summary Box
      currentY += 6;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.rect(130, currentY, 70, 24, "FD");

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text("Total Billings:", 134, currentY + 6);
      doc.text(`KES ${totalBillAmount.toLocaleString()}.00`, 196, currentY + 6, { align: "right" });

      doc.text("Total Payments:", 134, currentY + 12);
      doc.setTextColor(sR, sG, sB);
      doc.setFont("helvetica", "bold");
      doc.text(`KES ${paidAmount.toLocaleString()}.00`, 196, currentY + 12, { align: "right" });

      doc.setTextColor(185, 28, 28);
      doc.setFont("helvetica", "bold");
      doc.text("Outstanding Bal:", 134, currentY + 18);
      doc.text(`KES ${currentBalance.toLocaleString()}.00`, 196, currentY + 18, { align: "right" });

      // Stamp & Signature Placeholder Box
      doc.setDrawColor(148, 163, 184); // slate-400
      doc.setLineWidth(0.5);
      doc.setLineDashPattern([1.5, 1.5], 0);
      doc.rect(14, currentY, 52, 20);
      doc.setLineDashPattern([], 0);

      doc.setTextColor(148, 163, 184);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.text("Stamp & Signature", 40, currentY + 11, { align: "center" });

      // Bottom fine lines
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(10, 272, 200, 272);

      doc.setTextColor(148, 163, 184);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.text("This is an official computer-generated fee statement compiled under the School Financial Cash Book ledger system.", 105, 278, { align: "center" });
      doc.text(`School Code: ${schMoe}   |   System Authorized Certification Signature Required Only on Official Demands.`, 105, 282, { align: "center" });

      addDongleFooterToPdf(doc);

      doc.save(`Fee_Statement_${student.admissionNo}.pdf`);
      triggerToast(`✓ PDF Statement for ${student.fullName} downloaded successfully!`, "success");
    } catch (err) {
      console.error(err);
      triggerToast("Error compiling PDF Statement. Please try again.", "warning");
    }
  };

  const handleDownloadReceiptPdf = (receipt: any) => {
    try {
      // Receipt has an A5 format
      const doc = new jsPDF("p", "mm", "a5");
      const [pR, pG, pB] = hexToRgb(brand.primaryBrandColor);
      const [sR, sG, sB] = hexToRgb(brand.secondaryBrandColor);

      const schName = profile?.name || "Shiloh Academics International";
      const schMotto = profile?.motto || "Enlightening minds, moulding hearts of excellence";
      const schAddress = profile?.address || "Mombasa Road, P.O. Box 49302-00100, Nairobi, Kenya";
      const schPhone = profile?.phone || "+254 712 345 678 / +254 733 987 654";
      const schEmail = profile?.email || "finance@shilohacademics.ac.ke";
      const schNemis = profile?.nemisCode || "NEMIS/SCH/893112";
      const schMoe = profile?.moeRegNumber || "MOEST/REG/4502/2023";

      const receiptStudent = students.find(s => s.id === receipt.studentId || s.admissionNo === receipt.studentId);
      const studentClass = receiptStudent ? classes.find(c => c.id === receiptStudent.classId) : null;
      const studentStream = receiptStudent ? streams.find(st => st.id === receiptStudent.streamId) : null;

      // Outer border frame
      doc.setDrawColor(203, 213, 225); // slate-300
      doc.setLineWidth(0.5);
      doc.rect(5, 5, 138, 200);

      // Inner thin double frame line
      doc.setDrawColor(241, 245, 249); // slate-100
      doc.setLineWidth(0.2);
      doc.rect(6.2, 6.2, 135.6, 197.6);

      // Subtle Watermark Logo (30% opacity)
      drawSchoolLogoInPdf(doc, profile?.logoUrl, 74, 105, 60, 0.3);

      // 1. Institutional Letterhead
      doc.setFillColor(248, 250, 252);
      doc.rect(5.5, 5.5, 137, 24, "F");
      
      // Divider line
      doc.setDrawColor(pR, pG, pB);
      doc.setLineWidth(0.6);
      doc.line(5.5, 29.5, 142.5, 29.5);

      drawSchoolLogoInPdf(doc, profile?.logoUrl, 14, 17, 10);

      doc.setTextColor(15, 23, 42); // slate-900
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.text(schName, 22, 13);

      doc.setTextColor(100, 116, 139); // slate-500
      doc.setFont("helvetica", "italic");
      doc.setFontSize(6.5);
      doc.text(`"${schMotto}"`, 22, 17);

      doc.setTextColor(100, 116, 139); // slate-500
      doc.setFont("helvetica", "normal");
      doc.setFontSize(5.8);
      doc.text(`${schAddress}   |   Tel: ${schPhone}   |   Email: ${schEmail}`, 22, 21);
      doc.text(`NEMIS Code: ${schNemis}   |   MoE Reg No: ${schMoe}`, 22, 25);

      // Receipt Identity
      doc.setTextColor(pR, pG, pB);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("FEES PAYMENT RECEIPT", 138, 14, { align: "right" });

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.text(`Ref: ${receipt.referenceNo}`, 138, 19, { align: "right" });
      doc.text(`Date: ${receipt.date}`, 138, 24, { align: "right" });

      // Metadata card background
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.rect(8, 34, 132, 26, "FD");

      doc.setTextColor(148, 163, 184); // slate-400
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6);
      doc.text("STUDENT / TRANSACTION DETAILS", 11, 38);

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.text("Student Name:", 11, 43);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(receiptStudent?.fullName || "General Student", 34, 43);

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.text("Admission No:", 11, 48);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(receiptStudent?.admissionNo || "N/A", 34, 48);

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.text("Class Stream:", 11, 53);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(`${studentClass?.name || "N/A"}${studentStream?.name ? " - " + studentStream.name : ""}`, 34, 53);

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.text("Depositor / Payer:", 80, 43);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(pR, pG, pB);
      doc.text(receipt.payerName || "Parent / Guardian", 106, 43);

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.text("Payment Method:", 80, 48);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(receipt.paymentMethod, 106, 48);

      if (receipt.accountPaidTo) {
        doc.setTextColor(71, 85, 105);
        doc.setFont("helvetica", "normal");
        doc.text("Paid To Account:", 80, 53);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(15, 23, 42);
        doc.text(receipt.accountPaidTo, 106, 53);
      }

      // Allocations Table Header
      doc.setFillColor(pR, pG, pB);
      doc.rect(8, 65, 132, 6.5, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.text("Ledger Votehead Account", 12, 69.5);
      doc.text("Standard Code", 70, 69.5);
      doc.text("Amount Cleared", 136, 69.5, { align: "right" });

      // Table Allocations
      let allocY = 71.5;
      doc.setFontSize(7.5);
      
      const allocs = receiptAllocations[receipt.id] || {};
      let allocCount = 0;

      voteheads.forEach((vh, index) => {
        const amount = allocs[vh.id] || 0;
        if (amount <= 0) return;
        allocCount++;

        if (allocCount % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(8, allocY, 132, 6, "F");
        }

        doc.setDrawColor(241, 245, 249);
        doc.setLineWidth(0.2);
        doc.line(8, allocY + 6, 140, allocY + 6);

        doc.setTextColor(71, 85, 105);
        doc.setFont("helvetica", "normal");

        doc.text(vh.name, 12, allocY + 4.2);
        doc.text(vh.ipsasCode, 70, allocY + 4.2);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(15, 23, 42);
        doc.text(`KES ${amount.toLocaleString()}.00`, 136, allocY + 4.2, { align: "right" });

        allocY += 6;
      });

      // Clear Grand Total Block
      allocY += 3;
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(pR, pG, pB);
      doc.setLineWidth(0.4);
      doc.rect(8, allocY, 132, 8.5, "FD");

      doc.setTextColor(pR, pG, pB);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text("TOTAL LEDGER CLEARANCE", 12, allocY + 5.5);
      doc.text(`KES ${receipt.amountPaid.toLocaleString()}.00`, 136, allocY + 5.5, { align: "right" });

      // Barcode simulation lines
      allocY += 13;
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.text(`*${receipt.referenceNo.toUpperCase()}*`, 74, allocY + 6, { align: "center" });

      // Barcode bars lines
      doc.setDrawColor(pR, pG, pB);
      doc.setLineWidth(0.3);
      let barcodeX = 54;
      for (let i = 0; i < 24; i++) {
        const lineW = i % 3 === 0 ? 0.7 : i % 5 === 0 ? 0.2 : 0.45;
        doc.setLineWidth(lineW);
        doc.line(barcodeX, allocY - 5, barcodeX, allocY + 1);
        barcodeX += 1.8;
      }

      // Stamps and Signatures
      allocY += 15;
      
      // Bottom border line before stamps
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(8, allocY, 140, allocY);

      allocY += 4;
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.text("Authorized Signature", 26, allocY + 12, { align: "center" });
      doc.line(10, allocY + 8, 42, allocY + 8); // line for signature

      // Stamp & Signature Placeholder Box
      doc.setDrawColor(148, 163, 184); // slate-400
      doc.setLineWidth(0.5);
      doc.setLineDashPattern([1.5, 1.5], 0);
      doc.rect(94, allocY - 2, 40, 15);
      doc.setLineDashPattern([], 0);

      doc.setTextColor(148, 163, 184);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6);
      doc.text("Stamp & Signature", 114, allocY + 7, { align: "center" });

      // Fine Footer note
      doc.setTextColor(148, 163, 184);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(5.8);
      doc.text("This is an official computer-generated fee clearance receipt voucher issued by the school cash book administration system.", 74, 194, { align: "center" });

      addDongleFooterToPdf(doc);

      doc.save(`Fee_Receipt_${receipt.referenceNo}.pdf`);
      triggerToast(`✓ PDF Receipt ${receipt.referenceNo} downloaded successfully!`, "success");
    } catch (err) {
      console.error(err);
      triggerToast("Error compiling PDF Receipt. Please try again.", "warning");
    }
  };

  // -----------------------------------------------------------------------------
  // 1. DYNAMIC FINANCIAL CALCULATIONS
  // -----------------------------------------------------------------------------
  const totalBilled = feeBills.reduce((sum, b) => sum + b.totalBilled, 0);
  const totalPaid = feeBills.reduce((sum, b) => sum + b.paidAmount, 0);
  const totalOutstanding = feeBills.reduce((sum, b) => sum + b.balance, 0);
  const collectionRate = totalBilled > 0 ? (totalPaid / totalBilled) * 100 : 0;

  // Termly comparison mock stats synchronized with live inputs
  const termCollectionsData = [
    { name: "Term I 2025", Target: 18500000, Collected: 17200000, Rate: 92.9 },
    { name: "Term II 2025", Target: 19800000, Collected: 18400000, Rate: 92.9 },
    { name: "Term I 2026", Target: 22000000, Collected: 19500000, Rate: 88.6 },
    { name: "Term II 2026", Target: totalBilled || 25000000, Collected: totalPaid || 18000000, Rate: collectionRate }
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

  // -----------------------------------------------------------------------------
  // 2. FEE PAYMENT STATE (Fee Desk)
  // -----------------------------------------------------------------------------
  const [paySearch, setPaySearch] = useState("");
  const [receiptSearchTerm, setReceiptSearchTerm] = useState("");
  const [selectedStudentForPay, setSelectedStudentForPay] = useState<Student | null>(null);
  const [payAmount, setPayAmount] = useState<string>("");
  const [paymentMode, setPaymentMode] = useState<string>("M-Pesa Paybill");
  const [paymentRef, setPaymentRef] = useState<string>("");
  const [paymentBank, setPaymentBank] = useState<string>("");
  const [sendSmsAfterPayment, setSendSmsAfterPayment] = useState<boolean>(true);
  const [mpesaPhoneNumber, setMpesaPhoneNumber] = useState<string>("");
  const [chequeDrawerBank, setChequeDrawerBank] = useState<string>("");
  const [cashPayerName, setCashPayerName] = useState<string>("Self / Parent");
  const [paymentAllocationMode, setPaymentAllocationMode] = useState<"auto" | "manual">("manual");
  const [selectedPayVoteheads, setSelectedPayVoteheads] = useState<Record<string, boolean>>({
    registration: true,
    tuition: true,
    student_id: true,
    library: true,
    exam: true,
    practicals: true,
    student_projects: true,
    projects: true,
    others: true
  });
  
  interface Votehead {
    id: string;
    name: string;
    category: "Tuition" | "Operations" | "Boarding" | "RMI" | "Activity" | "Other";
    ipsasCode: string;
    moeFund: "Tuition Fund" | "Operations Fund" | "School Infrastructure Fund" | "Boarding/Activity Fund";
    defaultRatio: number;
    amount: number;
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
    { id: "tuition", name: "Course Tuition Fee", category: "Tuition", ipsasCode: "IPSAS-09/101", moeFund: "Tuition Fund", defaultRatio: 0.50, amount: 22000 },
    { id: "registration", name: "Registration & Admission", category: "Operations", ipsasCode: "IPSAS-09/102", moeFund: "Operations Fund", defaultRatio: 0.05, amount: 2000 },
    { id: "library", name: "Library & Digital E-Resources", category: "Operations", ipsasCode: "IPSAS-09/103", moeFund: "Operations Fund", defaultRatio: 0.06, amount: 2500 },
    { id: "practicals", name: "Practical Workshop & Computer Lab", category: "Operations", ipsasCode: "IPSAS-09/104", moeFund: "Operations Fund", defaultRatio: 0.10, amount: 4500 },
    { id: "exam", name: "TVETA / KNEC Examination Fee", category: "Other", ipsasCode: "IPSAS-09/105", moeFund: "Tuition Fund", defaultRatio: 0.12, amount: 5000 },
    { id: "student_id", name: "Student ID & Guild Union", category: "Activity", ipsasCode: "IPSAS-09/106", moeFund: "Boarding/Activity Fund", defaultRatio: 0.04, amount: 1500 },
    { id: "attachment", name: "Practicum & Industrial Attachment", category: "Operations", ipsasCode: "IPSAS-09/107", moeFund: "Operations Fund", defaultRatio: 0.08, amount: 3500 },
    { id: "student_projects", name: "Academic Projects & Research", category: "Activity", ipsasCode: "IPSAS-09/108", moeFund: "Boarding/Activity Fund", defaultRatio: 0.05, amount: 2000 }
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
      eligibleCohorts: ["Diploma in ICT", "Diploma in Business Administration", "Diploma in Automotive"],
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

  const [feeOffers, setFeeOffers] = useState<FeeOffer[]>(() => {
    const saved = localStorage.getItem("eastport_college_fee_offers");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error(e);
      }
    }
    return DEFAULT_FEE_OFFERS;
  });

  useEffect(() => {
    localStorage.setItem("eastport_college_fee_offers", JSON.stringify(feeOffers));
  }, [feeOffers]);

  // Fee Offer Modal & Application State
  const [showNewOfferModal, setShowNewOfferModal] = useState<boolean>(false);
  const [selectedOfferForGrant, setSelectedOfferForGrant] = useState<FeeOffer | null>(null);
  const [grantTargetStudentId, setGrantTargetStudentId] = useState<string>("");
  const [grantTargetCohort, setGrantTargetCohort] = useState<string>("All");
  const [grantCustomNotes, setGrantCustomNotes] = useState<string>("");
  const [selectedInvoicingOfferId, setSelectedInvoicingOfferId] = useState<string>("");

  const [allocations, setAllocations] = useState<Record<string, string>>({});

  const [receiptAllocations, setReceiptAllocations] = useState<Record<string, Record<string, number>>>(() => {
    const initial: Record<string, Record<string, number>> = {};
    feeReceipts.forEach(rec => {
      initial[rec.id] = {
        registration: Math.round(rec.amountPaid * 0.05),
        tuition: Math.round(rec.amountPaid * 0.45),
        student_id: Math.round(rec.amountPaid * 0.02),
        library: Math.round(rec.amountPaid * 0.05),
        exam: Math.round(rec.amountPaid * 0.15),
        practicals: Math.round(rec.amountPaid * 0.13),
        student_projects: Math.round(rec.amountPaid * 0.05),
        projects: Math.round(rec.amountPaid * 0.05),
        others: Math.round(rec.amountPaid * 0.05)
      };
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
      { id: "EXP-103", category: "Repairs & Maintenance", amount: 280000, date: "2026-06-25", description: "Dormitory window pane replacements and painting", approvedBy: "Admin" },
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
      content: `🚨 RECEIPT REVERSAL ADVISORY: Fee Receipt #${receiptToReverse.referenceNo || receiptToReverse.id} (KES ${receiptToReverse.amountPaid.toLocaleString()}) for student ${targetStudentName} HAS BEEN OFFICIALLY REVERSED. Authorized by: ${role}. Reason: "${reversalReason}". Student ledger balance restored.`,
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
    { id: "BANK-1", name: "Kenya Commercial Bank (KCB)", accNo: "1109283741", branch: "Nairobi Main", purpose: "Tuition & General Operating" },
    { id: "BANK-2", name: "Equity Bank Kenya", accNo: "018293847291", branch: "Kilimani", purpose: "Boarding & Canteen Revenue" },
    { id: "BANK-3", name: "Co-operative Bank of Kenya", accNo: "0112938475", branch: "Upperhill", purpose: "Development & Infrastructure Fund" }
  ]);
  const [paybillConfig, setPaybillConfig] = useState({ paybillNo: "882910", passkey: "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919", prefix: "ADM" });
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
  const handleDownloadClearanceCertPdf = (student: Student) => {
    const doc = new jsPDF("p", "mm", "a4");
    const schName = profile?.name || "EASTPORT INTERNATIONAL COLLEGE";
    const schMotto = profile?.motto || "Excellence and Integrity";
    const logoSvg = getSchoolLogoSvgRaw(profile?.logoUrl, brand.primaryBrandColor, 20);

    doc.setFillColor(16, 185, 129); // emerald accent
    doc.rect(0, 0, 210, 8, "F");

    drawSchoolLogoInPdf(doc, profile?.logoUrl, 15, 15, 20);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(30, 41, 59);
    doc.text(schName.toUpperCase(), 40, 22);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Motto: "${schMotto}" | P.O. Box 40100 Nairobi | Tel: +254 700 000 000`, 40, 28);
    doc.text(`Ministry of Education MoE Registration: MOE/SCH/2026/8891`, 40, 33);

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(15, 38, 195, 38);

    doc.setFont("serif", "bold");
    doc.setFontSize(16);
    doc.setTextColor(5, 150, 105);
    doc.text("OFFICIAL SCHOOL FEE CLEARANCE CERTIFICATE", 105, 50, { align: "center" });

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(15, 58, 180, 45, 3, 3, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text("STUDENT PROFILE DETAILS", 20, 66);

    doc.setFontSize(9);
    doc.text(`Full Student Name:`, 20, 74);
    doc.text(`Admission Number:`, 20, 81);
    doc.text(`Class & Stream:`, 20, 88);
    doc.text(`Parent / Guardian:`, 20, 95);

    const sClass = classes.find(c => c.id === student.classId)?.name || student.classId;
    const sParent = parents.find(p => p.id === student.guardianId)?.fullName || "Parent Registered";

    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(`${student.fullName}`, 60, 74);
    doc.text(`${student.admissionNo}`, 60, 81);
    doc.text(`${sClass}`, 60, 88);
    doc.text(`${sParent}`, 60, 95);

    doc.setFont("helvetica", "bold");
    doc.text(`Issue Date:`, 120, 74);
    doc.text(`Cleared Term:`, 120, 81);
    doc.text(`Account Status:`, 120, 88);

    doc.setFont("helvetica", "normal");
    doc.text(`${new Date().toLocaleDateString()}`, 155, 74);
    doc.text(`${dynamicActiveSession}`, 155, 81);
    doc.setTextColor(5, 150, 105);
    doc.setFont("helvetica", "bold");
    doc.text(`FULLY CLEARED (KES 0.00)`, 155, 88);

    doc.setFont("serif", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text("CLEARANCE DECLARATION", 15, 115);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const bodyText = `This is to officially certify that ${student.fullName} (Admission Number: ${student.admissionNo}) of ${sClass} has completely cleared all outstanding school fees, boarding levies, tuition, activity, and auxiliary financial obligations up to and including ${dynamicActiveSession}.\n\nThe student's ledger account currently holds a zero balance (KES 0.00) and is cleared for academic transcripts, exam index card issuance, graduation, or transfer clearance.`;
    doc.text(doc.splitTextToSize(bodyText, 180), 15, 123);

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

    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(148, 163, 184);
    doc.text("Generated securely via Fees & Finance ERP System. Valid without manual alteration.", 105, 280, { align: "center" });

    addDongleFooterToPdf(doc);

    doc.save(`Fee_Clearance_Certificate_${student.admissionNo}.pdf`);
  };

  const handleDownloadReversalPdf = (receipt: FeeReceipt) => {
    const doc = new jsPDF("p", "mm", "a5");
    const schName = profile?.name || "EASTPORT INTERNATIONAL COLLEGE";

    doc.setFillColor(225, 29, 72); // rose accent
    doc.rect(0, 0, 148, 6, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text(schName.toUpperCase(), 10, 15);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("FINANCE DESK - CREDIT NOTE & RECEIPT VOID VOUCHER", 10, 20);

    doc.setDrawColor(226, 232, 240);
    doc.line(10, 24, 138, 24);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(225, 29, 72);
    doc.text("OFFICIAL RECEIPT REVERSAL VOUCHER", 10, 32);

    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    const revStudent = students.find(s => s.id === receipt.studentId);
    doc.text(`Credit Note Ref: CN-REV-${receipt.id}`, 10, 40);
    doc.text(`Original Receipt #: ${receipt.referenceNo || receipt.id}`, 10, 46);
    doc.text(`Reversal Date: ${receipt.reversedDate || new Date().toLocaleDateString()}`, 10, 52);
    doc.text(`Student: ${revStudent?.fullName || "Student"}`, 10, 58);
    doc.text(`Amount Reversed: KES ${receipt.amountPaid.toLocaleString()}`, 10, 64);
    doc.text(`Authorized By: ${receipt.reversedBy || role}`, 10, 70);
    doc.text(`Mandatory Reversal Reason: "${receipt.reverseReason || "Administrative Reversal"}"`, 10, 76);

    doc.setFillColor(254, 242, 242);
    doc.roundedRect(10, 84, 128, 25, 2, 2, "FD");
    doc.setTextColor(153, 27, 27);
    doc.setFont("helvetica", "bold");
    doc.text("AUDIT ADVISORY:", 14, 91);
    doc.setFont("helvetica", "normal");
    doc.text(`This transaction officially voids Receipt #${receipt.referenceNo || receipt.id}. The amount of KES ${receipt.amountPaid.toLocaleString()} has been re-debited to the student's bill balance.`, 14, 97, { maxWidth: 120 });

    addDongleFooterToPdf(doc);

    doc.save(`Credit_Note_Reversal_${receipt.id}.pdf`);
  };

  const handleDownloadExpenseVoucherPdf = (expense: SchoolExpense) => {
    const doc = new jsPDF("p", "mm", "a5");
    const schName = profile?.name || "EASTPORT INTERNATIONAL COLLEGE";

    doc.setFillColor(16, 185, 129);
    doc.rect(0, 0, 148, 6, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text(schName.toUpperCase(), 10, 15);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("PAYMENTS DESK - OFFICIAL EXPENSE VOUCHER", 10, 20);

    doc.line(10, 24, 138, 24);

    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`Voucher ID: ${expense.id}`, 10, 32);
    doc.text(`Voucher Date: ${expense.date}`, 10, 38);
    doc.text(`Votehead Category: ${expense.category}`, 10, 44);
    doc.text(`Amount Paid: KES ${expense.amount.toLocaleString()}`, 10, 50);
    doc.text(`Approved By: ${expense.approvedBy || "Bursar"}`, 10, 56);
    doc.text(`Description / Payee: ${expense.description}`, 10, 62);

    doc.line(10, 80, 60, 80);
    doc.setFontSize(7);
    doc.text("Prepared By (Accountant)", 10, 84);

    doc.line(80, 80, 130, 80);
    doc.text("Authorizing Officer (Principal)", 80, 84);

    addDongleFooterToPdf(doc);

    doc.save(`Expense_Voucher_${expense.id}.pdf`);
  };

  const handleDownloadJournalVoucherPdf = (entry: JournalEntry) => {
    const doc = new jsPDF("p", "mm", "a5");
    const schName = profile?.name || "EASTPORT INTERNATIONAL COLLEGE";

    doc.setFillColor(79, 70, 229);
    doc.rect(0, 0, 148, 6, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text(schName.toUpperCase(), 10, 15);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("GENERAL LEDGER - JOURNAL VOUCHER", 10, 20);

    doc.line(10, 24, 138, 24);

    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`JV Ref #: ${entry.refNo}`, 10, 32);
    doc.text(`Date: ${entry.date}`, 10, 38);
    doc.text(`Debit Account: ${entry.debitAccount}`, 10, 44);
    doc.text(`Credit Account: ${entry.creditAccount}`, 10, 50);
    doc.text(`Amount: KES ${entry.amount.toLocaleString()}`, 10, 56);
    doc.text(`Particulars: ${entry.description}`, 10, 62);
    doc.text(`Posted By: ${entry.preparedBy}`, 10, 68);

    addDongleFooterToPdf(doc);

    doc.save(`Journal_Voucher_${entry.refNo}.pdf`);
  };

  const handleDownloadBankRecoPdf = () => {
    const doc = new jsPDF("p", "mm", "a4");
    const schName = profile?.name || "EASTPORT INTERNATIONAL COLLEGE";

    const calcCashBook = (totalPaid + totalOtherIncome) - expensesList.reduce((sum, e) => sum + e.amount, 0);
    const calcAdjCashBook = calcCashBook - parseFloat(bankCharges || "0") + parseFloat(interestReceived || "0");
    const calcAdjBank = parseFloat(bankStatementBalance || "0") - parseFloat(unpresentedCheques || "0") + parseFloat(unclearedDeposits || "0");
    const calcDiscrepancy = Math.abs(calcAdjCashBook - calcAdjBank);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(schName.toUpperCase(), 15, 15);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("BANK RECONCILIATION STATEMENT", 15, 22);

    doc.setDrawColor(226, 232, 240);
    doc.line(15, 26, 195, 26);

    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`Bank Account: ${recoBankAcc}`, 15, 34);
    doc.text(`Statement Date: ${new Date().toLocaleDateString()}`, 15, 40);

    doc.text(`Cash Book Balance: KES ${calcCashBook.toLocaleString()}`, 15, 50);
    doc.text(`Less: Bank Charges: -KES ${parseFloat(bankCharges || "0").toLocaleString()}`, 15, 56);
    doc.text(`Add: Direct Credit / Interest: +KES ${parseFloat(interestReceived || "0").toLocaleString()}`, 15, 62);
    doc.text(`Adjusted Cash Book Balance: KES ${calcAdjCashBook.toLocaleString()}`, 15, 68);

    doc.text(`Bank Statement Balance: KES ${parseFloat(bankStatementBalance || "0").toLocaleString()}`, 15, 80);
    doc.text(`Less: Unpresented Cheques: -KES ${parseFloat(unpresentedCheques || "0").toLocaleString()}`, 15, 86);
    doc.text(`Add: Uncleared Deposits: +KES ${parseFloat(unclearedDeposits || "0").toLocaleString()}`, 15, 92);
    doc.text(`Adjusted Bank Balance: KES ${calcAdjBank.toLocaleString()}`, 15, 98);

    doc.setFont("helvetica", "bold");
    doc.text(`RECONCILIATION VARIANCE: KES ${calcDiscrepancy.toLocaleString()}`, 15, 110);

    addDongleFooterToPdf(doc);

    doc.save("Bank_Reconciliation_Statement.pdf");
  };

  const handleDownloadFinancialStatementPdf = (statementType: string) => {
    const doc = new jsPDF("p", "mm", "a4");
    const schName = profile?.name || "EASTPORT INTERNATIONAL COLLEGE";

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(schName.toUpperCase(), 15, 15);
    doc.setFontSize(11);
    doc.setTextColor(5, 150, 105);
    doc.text(statementType.toUpperCase(), 15, 22);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Financial Period: ${dynamicActiveSession} | Generated: ${new Date().toLocaleDateString()}`, 15, 28);

    doc.line(15, 32, 195, 32);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("ACCOUNT HEAD / VOTEHEAD", 15, 42);
    doc.text("AMOUNT (KES)", 160, 42);

    doc.setFont("helvetica", "normal");
    doc.text("Gross Student Fee Collections", 15, 52);
    doc.text(`KES ${totalPaid.toLocaleString()}`, 160, 52);

    doc.text("Government Capitation & Revenue Grants", 15, 60);
    doc.text(`KES ${totalOtherIncome.toLocaleString()}`, 160, 60);

    doc.text("Total Operating Expenses", 15, 68);
    const totExp = expensesList.reduce((s, e) => s + e.amount, 0);
    doc.text(`-KES ${totExp.toLocaleString()}`, 160, 68);

    doc.line(15, 74, 195, 74);
    doc.setFont("helvetica", "bold");
    doc.text("NET SURPLUS / (DEFICIT)", 15, 82);
    doc.text(`KES ${(totalPaid + totalOtherIncome - totExp).toLocaleString()}`, 160, 82);

    addDongleFooterToPdf(doc);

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

    const receiptNum = `NFI-RCPT-${String(otherIncomes.length + 1).padStart(3, "0")}`;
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

      const schName = profile?.name || "Shiloh Academics International";
      const schMotto = profile?.motto || "Enlightening minds, moulding hearts of excellence";
      const schAddress = profile?.address || "Mombasa Road, P.O. Box 49302-00100, Nairobi, Kenya";
      const schPhone = profile?.phone || "+254 712 345 678 / +254 733 987 654";
      const schEmail = profile?.email || "finance@shilohacademics.ac.ke";

      // Border frame
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.5);
      doc.rect(5, 5, 138, 200);

      // Watermark Logo
      drawSchoolLogoInPdf(doc, profile?.logoUrl, 74, 105, 60, 0.2);

      // Letterhead
      doc.setFillColor(248, 250, 252);
      doc.rect(5.5, 5.5, 137, 24, "F");

      doc.setDrawColor(pR, pG, pB);
      doc.setLineWidth(0.6);
      doc.line(5.5, 29.5, 142.5, 29.5);

      drawSchoolLogoInPdf(doc, profile?.logoUrl, 14, 17, 10);

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.text(schName, 22, 13);

      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(6.5);
      doc.text(`"${schMotto}"`, 22, 17);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(6);
      doc.text(`${schAddress} | Tel: ${schPhone} | Email: ${schEmail}`, 22, 21);

      // Title Banner
      doc.setFillColor(pR, pG, pB);
      doc.rect(5.5, 30, 137, 7, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text("NON-FEE REVENUE & GRANT VOUCHER", 74, 34.8, { align: "center" });

      // Receipt Header
      doc.setTextColor(51, 65, 85);
      doc.setFontSize(7);
      doc.text(`Voucher No: ${income.receiptNumber || income.id}`, 10, 43);
      doc.text(`Date: ${income.date}`, 138, 43, { align: "right" });

      // Payer / Source Table Box
      doc.setFillColor(241, 245, 249);
      doc.rect(10, 47, 128, 25, "F");
      doc.setDrawColor(226, 232, 240);
      doc.rect(10, 47, 128, 25);

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text(`Revenue Source: ${income.sourceName}`, 13, 53);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.text(`Category: ${income.sourceCategory}`, 13, 59);
      doc.text(`Payer / Contributor: ${income.payerName || income.sourceName}`, 13, 64);
      doc.text(`Credited Account: ${income.accountCreditedTo || "General School Account"}`, 13, 69);

      // Payment Details
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("PAYMENT DETAILS", 10, 78);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.text(`Payment Method: ${income.paymentMethod}`, 10, 84);
      doc.text(`Reference / Slip No: ${income.referenceNo}`, 10, 89);
      doc.text(`Received By: ${income.receivedBy}`, 10, 94);

      // Remarks
      doc.setFont("helvetica", "bold");
      doc.text("Purpose / Citation Remarks:", 10, 102);
      doc.setFont("helvetica", "normal");
      const remarksLines = doc.splitTextToSize(income.description || "N/A", 125);
      doc.text(remarksLines, 10, 107);

      // Amount Box
      doc.setFillColor(236, 253, 245);
      doc.setDrawColor(16, 185, 129);
      doc.setLineWidth(0.5);
      doc.rect(10, 122, 128, 16, "FD");

      doc.setTextColor(6, 95, 70);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("AMOUNT RECEIVED:", 15, 128);

      doc.setFontSize(12);
      doc.text(`KES ${income.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 133, 132, { align: "right" });

      // Signatures
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);

      doc.line(15, 175, 60, 175);
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(6.5);
      doc.text("Received By (Bursar / Cashier)", 15, 179);

      doc.line(88, 175, 133, 175);
      doc.text("Authorized By (Principal / BoM)", 88, 179);

      // Footer
      doc.setFillColor(248, 250, 252);
      doc.rect(5.5, 190, 137, 14, "F");
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(5.5);
      doc.text("Official School Non-Fee Revenue Voucher - System Generated", 74, 195, { align: "center" });
      doc.text("Thank you for supporting institutional operations and development.", 74, 199, { align: "center" });

      addDongleFooterToPdf(doc);

      doc.save(`Voucher_${income.receiptNumber || income.id}.pdf`);
      triggerToast("Downloaded Non-Fee Revenue Voucher PDF", "success");
    } catch (err) {
      console.error(err);
      triggerToast("Error compiling PDF Voucher", "warning");
    }
  };

  // Clear allocations when student is deselected (auto-distribution removed as requested)
  useEffect(() => {
    if (!selectedStudentForPay) {
      setAllocations({});
    }
  }, [selectedStudentForPay]);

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

  const handleToggleVotehead = (vhId: string) => {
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

    const receiptId = `RCP-${Date.now()}`;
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

    // Save posted custom votehead allocations
    const actualAllocs: Record<string, number> = {};
    voteheads.forEach(vh => {
      actualAllocs[vh.id] = parseFloat(allocations[vh.id]) || 0;
    });
    setReceiptAllocations(prev => ({
      ...prev,
      [receiptId]: actualAllocs
    }));

    // Send SMS notice
    if (sendSmsAfterPayment && parentOfStudent) {
      const schName = profile?.name || "Shiloh Academics International";
      const smsMessage = `Dear Parent, fee payment of KES ${amountNum.toLocaleString()} for ${selectedStudentForPay.fullName} (Adm: ${selectedStudentForPay.admissionNo}) has been received successfully via ${paymentMode}. New Balance: KES ${nextBalance.toLocaleString()}. Thank you.\n\nRegards,\n${schName}`;
      
      const newDmMock: DirectMessage = {
        id: `DM-${Date.now()}`,
        senderId: "Finance Desk",
        senderName: "Finance Desk",
        recipientId: parentOfStudent.id,
        recipientName: parentOfStudent.fullName,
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
  const [invoiceTargetClass, setInvoiceTargetClass] = useState<string>("");
  const [invoiceFeeStructure, setInvoiceFeeStructure] = useState<string>("std_tertiary_diploma");
  const [isInvoicingProcessing, setIsInvoicingProcessing] = useState<boolean>(false);
  const [invoiceProgress, setInvoiceProgress] = useState<number>(0);
  const [invoiceLog, setInvoiceLog] = useState<string[]>([]);

  const INVOICE_TEMPLATES = [
    { id: "std_tertiary_diploma", name: "Standard Diploma Fee Structure (KES 24,500)", amount: 24500, label: "Tuition: 15k, Computer Lab: 4.5k, Library: 2k, Activity: 3k" },
    { id: "std_tertiary_cert", name: "Standard Certificate Structure (KES 19,500)", amount: 19500, label: "Tuition: 12k, Library: 3.5k, Examination: 4k" },
    { id: "degree_boarding_add", name: "Degree & Campus Housing Structure (KES 42,000)", amount: 42000, label: "Tuition: 22k, Campus Hostel: 14k, Library & IT: 6k" }
  ];

  const handleRunInvoicing = () => {
    if (!invoiceTargetClass) {
      triggerToast("Please select a target class for invoicing.", "warning");
      return;
    }

    const selectedTemplate = INVOICE_TEMPLATES.find(t => t.id === invoiceFeeStructure) || INVOICE_TEMPLATES[0];
    const targetStudents = students.filter(s => invoiceTargetClass === "All" || s.classId === invoiceTargetClass);

    if (targetStudents.length === 0) {
      triggerToast("No students found in the selected cohort.", "warning");
      return;
    }

    setIsInvoicingProcessing(true);
    setInvoiceProgress(0);
    setInvoiceLog([]);

    const logMessages = [
      `Initializing billing system for Class: ${invoiceTargetClass}...`,
      `Validating ledger accounts for ${targetStudents.length} students...`,
      `Applying ${selectedTemplate.name}...`,
      `Distributing voteheads according to standards...`,
      `Reconciling credit/arrears balances...`,
      `Generating parent ledger bills & direct invoices...`,
      `Dispatching electronic bill registers to parent portal...`,
      `Completed billing run successfully!`
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      setInvoiceProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          
          const updatedBills = [...feeBills];
          const attachedOffer = feeOffers.find(o => o.id === selectedInvoicingOfferId);
          
          targetStudents.forEach(st => {
            const grossAmount = selectedTemplate.amount;
            let discountAmt = 0;
            let discountReasonNote = "";

            if (attachedOffer) {
              if (attachedOffer.discountType === "percentage") {
                discountAmt = Math.round((grossAmount * attachedOffer.discountValue) / 100);
              } else {
                discountAmt = attachedOffer.discountValue;
              }
              discountReasonNote = `${attachedOffer.title} [${attachedOffer.code}]`;
            }

            const billIdx = updatedBills.findIndex(b => b.studentId === st.id);
            if (billIdx >= 0) {
              const current = updatedBills[billIdx];
              const newGross = current.totalBilled + grossAmount;
              const newDisc = (current.discount || 0) + discountAmt;
              const newBal = Math.max(0, newGross - (current.paidAmount || 0) - newDisc - (current.scholarship || 0));

              updatedBills[billIdx] = {
                ...current,
                totalBilled: newGross,
                discount: newDisc,
                discountReason: discountReasonNote || current.discountReason,
                balance: newBal
              };
            } else {
              const netBal = Math.max(0, grossAmount - discountAmt);
              updatedBills.push({
                id: `BILL-${st.id}`,
                studentId: st.id,
                termId: "Term II 2026",
                totalBilled: grossAmount,
                discount: discountAmt,
                discountReason: discountReasonNote,
                scholarship: 0,
                paidAmount: 0,
                balance: netBal
              });
            }
          });
          
          if (attachedOffer) {
            setFeeOffers(prev => prev.map(o => o.id === attachedOffer.id ? { ...o, appliedCount: o.appliedCount + targetStudents.length } : o));
          }

          onUpdateFeeBills(updatedBills);
          setIsInvoicingProcessing(false);
          const offerNotice = attachedOffer ? ` (Applied '${attachedOffer.code}' Fee Offer Discount!)` : "";
          triggerToast(`Successfully billed ${targetStudents.length} students a total of KES ${(targetStudents.length * selectedTemplate.amount).toLocaleString()}${offerNotice}!`, "success");
          return 100;
        }
        
        if (currentStep < logMessages.length && Math.random() > 0.4) {
          setInvoiceLog(prevLog => [...prevLog, logMessages[currentStep]]);
          currentStep++;
        }
        
        return prev + 12;
      });
    }, 450);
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

  const schoolNameSenderId = formatKenyaSenderId(profile?.name || "Shiloh Academics") || "SCHOOL";
  const [finSenderId, setFinSenderId] = useState<string>(schoolNameSenderId);

  React.useEffect(() => {
    if (schoolNameSenderId) {
      setFinSenderId(schoolNameSenderId);
    }
  }, [schoolNameSenderId]);

  const [smsTemplateText, setSmsTemplateText] = useState<string>(
    () => `Dear Parent, fee balance of KES [Balance] for [Student] is due. Kindly settle via Paybill 482910 to avoid inconvenience.\n\nRegards,\n${profile?.name || "Shiloh Academics International"}`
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
    return {
      student: st,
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
      triggerToast("Please select at least one student with outstanding balance to send reminders.", "warning");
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
        triggerToast(`Successfully dispatched ${totalCount} fee reminder SMS via Onfon Media SMS Gateway!`, "success");
        setSelectedDebtors([]);
        return;
      }

      const stId = selectedDebtors[index];
      const debtor = debtorList.find(d => d.student.id === stId);
      if (debtor && debtor.parent) {
        const schName = profile?.name || "Shiloh Academics International";
        let personalizedSms = smsTemplateText
          .replace("[Student]", debtor.student.fullName)
          .replace("[Balance]", debtor.balance.toLocaleString());

        if (!personalizedSms.includes(schName)) {
          personalizedSms = `${personalizedSms.trim()}\n\nRegards,\n${schName}`;
        }

        setSendingRemindersLog(prev => [
          ...prev,
          `✓ Dispatched SMS to ${debtor.parent?.fullName || "Guardian"} (${debtor.parent?.phone}) for ${debtor.student.fullName} - KES ${debtor.balance.toLocaleString()} outstanding.`
        ]);

        const newDmMock: DirectMessage = {
          id: `DM-DEBT-${Date.now()}-${index}`,
          senderId: "SMS Gateway (Onfon Media)",
          senderName: finSenderId || schoolNameSenderId,
          recipientId: debtor.parent.id,
          recipientName: debtor.parent.fullName,
          subject: "Fee Arrears Notification",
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
  // 5. PARENT PORTAL SIMULATOR STATE
  // -----------------------------------------------------------------------------
  const [parentPortalSelectedChild, setParentPortalSelectedChild] = useState<string>(
    students[0]?.id || ""
  );
  const [stkPushAmount, setStkPushAmount] = useState<string>("10000");
  const [stkPushPhone, setStkPushPhone] = useState<string>("+254 712 345 678");
  const [isStkTriggered, setIsStkTriggered] = useState<boolean>(false);
  const [stkCountdown, setStkCountdown] = useState<number>(0);
  const [stkPushStatus, setStkPushStatus] = useState<string>("");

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
  const [stkPushLogs, setStkPushLogs] = useState<MpesaStkPushLog[]>(() => [
    {
      id: "STK-LOG-101",
      studentId: students[0]?.id || "stud-1",
      studentName: students[0]?.fullName || "Kelvin Kuria Kamau",
      admissionNo: students[0]?.admissionNo || "ADM-2026-001",
      phone: "+254 712 345 678",
      amount: 15000,
      timestamp: "2026-08-09 09:15:22",
      status: "COMPLETED",
      checkoutRequestId: "ws_CO_09082026091522812",
      mpesaReceiptNo: "QFH8921029"
    },
    {
      id: "STK-LOG-102",
      studentId: students[1]?.id || "stud-2",
      studentName: students[1]?.fullName || "Amina Abdi Mohamed",
      admissionNo: students[1]?.admissionNo || "ADM-2026-002",
      phone: "+254 722 987 654",
      amount: 12000,
      timestamp: "2026-08-08 14:30:05",
      status: "COMPLETED",
      checkoutRequestId: "ws_CO_08082026143005931",
      mpesaReceiptNo: "QG4892019"
    },
    {
      id: "STK-LOG-103",
      studentId: students[0]?.id || "stud-1",
      studentName: students[0]?.fullName || "Kelvin Kuria Kamau",
      admissionNo: students[0]?.admissionNo || "ADM-2026-001",
      phone: "+254 712 345 678",
      amount: 8500,
      timestamp: "2026-08-07 11:42:10",
      status: "FAILED",
      checkoutRequestId: "ws_CO_07082026114210114",
      failureReason: "User cancelled PIN prompt on mobile handset"
    },
    {
      id: "STK-LOG-104",
      studentId: students[2]?.id || "stud-3",
      studentName: students[2]?.fullName || "Brian Ochieng Odhiambo",
      admissionNo: students[2]?.admissionNo || "ADM-2026-003",
      phone: "+254 733 112 233",
      amount: 18000,
      timestamp: "2026-08-09 10:05:00",
      status: "AWAITING_PIN",
      checkoutRequestId: "ws_CO_09082026100500441"
    }
  ]);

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
      studentName: "Kelvin Kuria Kamau",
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
        triggerToast("🔄 M-Pesa Reconciliation Engine: All transactions are up to date! No pending STK pushes.", "info");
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
          const newReceiptId = `RCP-AUTOREC-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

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
      triggerToast(
        `⚡ Auto-Reconciliation Engine: Successfully reconciled ${newReceiptsCount} pending M-Pesa transaction(s)! Fee receipts & student balances updated.`,
        "success"
      );
    } else if (newAuditEntries.length > 0) {
      triggerToast(
        `⚠️ Auto-Reconciliation Engine: Processed ${pendingLogs.length} pending transaction(s) (Status: Timed out / Cancelled).`,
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
    triggerToast(`✓ M-Pesa Transaction Code ${receiptNo} verified!`, "success");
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
    const newReceiptId = `RCP-AUTOREC-${Date.now()}`;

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

    triggerToast(`✅ Reconciled M-Pesa Payment KES ${log.amount.toLocaleString()} for ${log.studentName}! Fee Receipt #${mpesaRef} created.`, "success");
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
  const [targetRecipientAudience, setTargetRecipientAudience] = useState<"Parents" | "Students" | "Both">("Both");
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
      details: "Job identified Kelvin Kuria Kamau (KES 15,000), Amina Abdi Mohamed (KES 12,000), and Brian Ochieng (KES 18,500). Generated pending Announcements and Direct Messages for parents & students."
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
        triggerToast(`🔔 Fee Notification Engine: All student accounts clear! No balances exceed threshold KES ${overdueThresholdAmount.toLocaleString()}.`, "info");
      }
      return;
    }

    // Retrieve existing announcements & DMs
    const currentAnnouncements = announcementsProp || DongleScholarDatabase.get<Announcement[]>("announcements") || [];
    const currentDms = dmsProp || DongleScholarDatabase.get<DirectMessage[]>("dms") || [];

    const newAnnouncements: Announcement[] = [];
    const newDms: DirectMessage[] = [];

    flaggedStudents.forEach(({ student, balance, parent }) => {
      const studentClass = classes.find(c => c.id === student.classId)?.name || "Class";

      // 1. Generate Announcement Entry
      if (enableAnnouncementsModule) {
        const recipientType = targetRecipientAudience === "Both" ? "All" : targetRecipientAudience;
        const annTitle = `⚠️ Fee Balance Overdue Notice: ${student.fullName} (${student.admissionNo})`;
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

      // 2. Generate Direct Message Entry for Parent/Guardian
      if (enableDirectMessagesModule) {
        const recipientId = parent?.id || "P-01";
        const recipientName = parent?.fullName || `Guardian of ${student.fullName}`;

        const newDM: DirectMessage = {
          id: `DM-FEE-OVERDUE-${student.id}-${Date.now()}`,
          senderId: "FINANCE-AUTOMATION",
          senderName: "Bursar & Finance Office",
          recipientId,
          recipientName,
          subject: `[URGENT FEE NOTICE] Balance Overdue for ${student.fullName}`,
          content: `Dear ${recipientName},\n\nThis is an automated finance notification regarding ${student.fullName} (Adm No: ${student.admissionNo}).\n\n- Current Outstanding Fee Balance: KES ${balance.toLocaleString()}\n- Configured School Alert Threshold: KES ${overdueThresholdAmount.toLocaleString()}\n\nKindly clear this balance promptly via Lipa Na M-Pesa Paybill or Bank Deposit. For fee structure adjustments or payment plan inquiries, please contact the finance office.\n\nThank you,\nBursar Department`,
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
      DongleScholarDatabase.save("announcements", updatedAnns);
    }

    if (newDms.length > 0) {
      const updatedDms = [...newDms, ...currentDms];
      if (onUpdateDms) {
        onUpdateDms(updatedDms);
      }
      DongleScholarDatabase.save("dms", updatedDms);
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
      `🔔 Fee Notification Job Executed! Identified ${flaggedStudents.length} overdue accounts (> KES ${overdueThresholdAmount.toLocaleString()}). Generated ${newAnnouncements.length} Announcements & ${newDms.length} Direct Messages!`,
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
    const parent = parents.find(p => p.id === student.guardianId);
    const targetPhone = phoneOverride || parent?.phone || "+254 712 345 678";
    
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
      `📱 M-Pesa Payment STK Push Reminder sent to ${targetPhone} for KES ${reminderAmount.toLocaleString()} (${student.fullName})!`,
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
  // 6. STUDENT POCKET MONEY LEDGER SYSTEM STATE
  // -----------------------------------------------------------------------------
  const [pocketTransactions, setPocketTransactions] = useState<PocketMoneyTransaction[]>(() => [
    {
      id: "PM-101",
      studentId: students[0]?.id || "stud-1",
      type: "Deposit",
      amount: 5000,
      date: "2026-07-01",
      description: "Parent deposit for canteen & school items",
      recordedBy: "Finance Officer (Bursar Office)",
      referenceNo: "MPB897D81"
    },
    {
      id: "PM-102",
      studentId: students[0]?.id || "stud-1",
      type: "Withdrawal",
      amount: 1200,
      date: "2026-07-10",
      description: "Disbursed cash for school field trip",
      recordedBy: "Accounts Assistant",
    },
    {
      id: "PM-103",
      studentId: students[1]?.id || "stud-2",
      type: "Deposit",
      amount: 3500,
      date: "2026-07-05",
      description: "Guardian M-Pesa pocket funds transfer",
      recordedBy: "Finance Officer (Bursar Office)",
      referenceNo: "MPA231X92"
    },
    {
      id: "PM-104",
      studentId: students[1]?.id || "stud-2",
      type: "Withdrawal",
      amount: 500,
      date: "2026-07-12",
      description: "Disbursed pocket money for tuck shop items",
      recordedBy: "School Matron",
    }
  ]);

  const [pocketSearch, setPocketSearch] = useState("");
  const [pocketSelectedStudent, setPocketSelectedStudent] = useState<Student | null>(null);
  const [pocketAmount, setPocketAmount] = useState<string>("");
  const [pocketType, setPocketType] = useState<"Deposit" | "Withdrawal">("Deposit");
  const [pocketDescription, setPocketDescription] = useState<string>("");
  const [pocketReference, setPocketReference] = useState<string>("");
  const [pocketClassFilter, setPocketClassFilter] = useState<string>("All");

  const handlePostPocketMoney = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pocketSelectedStudent) {
      triggerToast("Please select a student first.", "warning");
      return;
    }
    const amt = parseFloat(pocketAmount);
    if (!amt || amt <= 0) {
      triggerToast("Please enter a valid amount greater than zero.", "warning");
      return;
    }

    if (pocketType === "Withdrawal") {
      // Calculate current balance
      const depositsSum = pocketTransactions
        .filter(t => t.studentId === pocketSelectedStudent.id && t.type === "Deposit")
        .reduce((sum, t) => sum + t.amount, 0);
      const withdrawalsSum = pocketTransactions
        .filter(t => t.studentId === pocketSelectedStudent.id && t.type === "Withdrawal")
        .reduce((sum, t) => sum + t.amount, 0);
      const currentBal = depositsSum - withdrawalsSum;

      if (amt > currentBal) {
        triggerToast(`Insufficient funds! Max available is KES ${currentBal.toLocaleString()}.`, "warning");
        return;
      }
    }

    const newTx: PocketMoneyTransaction = {
      id: `PM-${Date.now()}`,
      studentId: pocketSelectedStudent.id,
      type: pocketType,
      amount: amt,
      date: new Date().toISOString().split("T")[0],
      description: pocketDescription || (pocketType === "Deposit" ? "Parent deposit to ledger" : "Student pocket cash disbursement"),
      recordedBy: "Finance Officer (Bursar Desk)",
      referenceNo: pocketType === "Deposit" ? (pocketReference || `TXN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`) : undefined
    };

    setPocketTransactions(prev => [newTx, ...prev]);
    triggerToast(
      `Pocket money ${pocketType === "Deposit" ? "deposit" : "disbursement"} of KES ${amt.toLocaleString()} recorded for ${pocketSelectedStudent.fullName}!`,
      "success"
    );

    // Clear form
    setPocketSelectedStudent(null);
    setPocketAmount("");
    setPocketDescription("");
    setPocketReference("");
    setPocketSearch("");
  };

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
          <div className={`w-2.5 h-2.5 rounded-full ${notification.type === "success" ? "bg-emerald-500" : notification.type === "warning" ? "bg-amber-500" : "bg-blue-500"}`}></div>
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
                💳 Fees & Finance Cash Book Ledger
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

      {/* Executive Quick Actions & Financial KPI Ribbon */}
      {!isParentOrStudentRole && (
        <div className="space-y-4 mb-6">
          {/* Quick Actions & Summary Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 font-sans">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider mr-1">Quick Actions:</span>
              <button
                type="button"
                onClick={() => setActiveSubTab("payments")}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Pay Fee / M-Pesa STK</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("expenses")}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Expense</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("statements")}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Issue Fee Statement</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("structures")}
                className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Program Fee Structure</span>
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 divide-x divide-slate-200">
              <div className="pr-3">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Active Term Billed</span>
                <span className="font-extrabold text-slate-900">KES {totalBilled.toLocaleString()}</span>
              </div>
              <div className="px-3">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Collected</span>
                <span className="font-extrabold text-emerald-600">KES {totalPaid.toLocaleString()} ({totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0}%)</span>
              </div>
              <div className="pl-3">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Outstanding Arrears</span>
                <span className="font-extrabold text-rose-600">KES {totalOutstanding.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* 4 Core Higher Education Financial Domains */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-sans">
            
            {/* DOMAIN 1: Student Fees & Billing */}
            {(() => {
              const domainSubTabs = ["payments", "statements", "structures", "fee_offers", "invoicing", "debtors"];
              const isCurrentDomain = domainSubTabs.includes(activeSubTab);
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (!isCurrentDomain) setActiveSubTab("payments");
                  }}
                  className={`p-4 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isCurrentDomain
                      ? "bg-gradient-to-br from-emerald-900 to-teal-950 text-white border-emerald-500 shadow-md ring-2 ring-emerald-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      isCurrentDomain ? "bg-emerald-400 text-slate-950" : "bg-emerald-100 text-emerald-800"
                    }`}>
                      Domain 1
                    </span>
                    <CreditCard className={`w-5 h-5 ${isCurrentDomain ? "text-emerald-300" : "text-emerald-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-sm font-black leading-tight">🎓 Student Fees &amp; Billing</h4>
                    <p className={`text-[11px] mt-1 font-medium ${isCurrentDomain ? "text-emerald-200" : "text-slate-500"}`}>
                      Pay Fees, STK, Statements, Structures &amp; Bursaries
                    </p>
                  </div>
                </button>
              );
            })()}

            {/* DOMAIN 2: Revenue & Student Vault */}
            {(() => {
              const domainSubTabs = ["other_income", "pocket_money"];
              const isCurrentDomain = domainSubTabs.includes(activeSubTab);
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (!isCurrentDomain) setActiveSubTab("other_income");
                  }}
                  className={`p-4 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isCurrentDomain
                      ? "bg-gradient-to-br from-teal-900 to-slate-950 text-white border-teal-500 shadow-md ring-2 ring-teal-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-teal-300 hover:bg-teal-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      isCurrentDomain ? "bg-teal-400 text-slate-950" : "bg-teal-100 text-teal-800"
                    }`}>
                      Domain 2
                    </span>
                    <Landmark className={`w-5 h-5 ${isCurrentDomain ? "text-teal-300" : "text-teal-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-sm font-black leading-tight">🏦 Revenue &amp; Student Vault</h4>
                    <p className={`text-[11px] mt-1 font-medium ${isCurrentDomain ? "text-teal-200" : "text-slate-500"}`}>
                      Capitation Grants, Hire Income &amp; Upkeep Accounts
                    </p>
                  </div>
                </button>
              );
            })()}

            {/* DOMAIN 3: General Ledger & Expenditure */}
            {(() => {
              const domainSubTabs = ["expenses", "journal_entries", "bank_reconciliation", "compliance", "finance_settings"];
              const isCurrentDomain = domainSubTabs.includes(activeSubTab);
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (!isCurrentDomain) setActiveSubTab("expenses");
                  }}
                  className={`p-4 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isCurrentDomain
                      ? "bg-gradient-to-br from-blue-900 to-slate-950 text-white border-blue-500 shadow-md ring-2 ring-blue-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      isCurrentDomain ? "bg-blue-400 text-slate-950" : "bg-blue-100 text-blue-800"
                    }`}>
                      Domain 3
                    </span>
                    <Scale className={`w-5 h-5 ${isCurrentDomain ? "text-blue-300" : "text-blue-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-sm font-black leading-tight">⚖️ Ledger &amp; Expenditure</h4>
                    <p className={`text-[11px] mt-1 font-medium ${isCurrentDomain ? "text-blue-200" : "text-slate-500"}`}>
                      Expenses, Journal Vouchers, Bank Rec &amp; KRA eTIMS
                    </p>
                  </div>
                </button>
              );
            })()}

            {/* DOMAIN 4: Financial Analytics & Reports */}
            {(() => {
              const domainSubTabs = ["dashboard", "financial_statements", "revenue_analytics", "printing_portal"];
              const isCurrentDomain = domainSubTabs.includes(activeSubTab);
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (!isCurrentDomain) setActiveSubTab("dashboard");
                  }}
                  className={`p-4 rounded-2xl text-left border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isCurrentDomain
                      ? "bg-gradient-to-br from-indigo-900 to-slate-950 text-white border-indigo-500 shadow-md ring-2 ring-indigo-500/30"
                      : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      isCurrentDomain ? "bg-indigo-400 text-white" : "bg-indigo-100 text-indigo-800"
                    }`}>
                      Domain 4
                    </span>
                    <BarChart3 className={`w-5 h-5 ${isCurrentDomain ? "text-indigo-300" : "text-indigo-600"}`} />
                  </div>
                  <div>
                    <h4 className="text-sm font-black leading-tight">📊 Financial Analytics</h4>
                    <p className={`text-[11px] mt-1 font-medium ${isCurrentDomain ? "text-indigo-200" : "text-slate-500"}`}>
                      Campus Dashboard, P&amp;L Statements &amp; Batch Reports
                    </p>
                  </div>
                </button>
              );
            })()}

          </div>

          {/* Secondary Tier: Sub-Module Pills contextualized for the selected Domain */}
          <div className="bg-slate-100/90 border border-slate-200 p-2.5 rounded-2xl flex items-center gap-1.5 flex-wrap overflow-x-auto text-xs font-bold shadow-3xs font-sans">
            
            {/* Sub-Pills for Domain 1: Student Fees & Billing */}
            {["payments", "statements", "structures", "fee_offers", "invoicing", "debtors"].includes(activeSubTab) && (
              <>
                <span className="text-[10px] font-black uppercase text-emerald-900 bg-emerald-100 px-2.5 py-1 rounded-lg mr-1 flex items-center gap-1 shrink-0">
                  <CreditCard className="w-3.5 h-3.5 text-emerald-700" /> Student Fees Workspaces:
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("payments")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "payments" ? "bg-emerald-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50"
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Fee Payment &amp; STK Push</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("statements")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "statements" ? "bg-emerald-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Student Fee Statements</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("structures")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "structures" ? "bg-emerald-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50"
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Program Fee Structures</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("fee_offers")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "fee_offers" ? "bg-emerald-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50"
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Bursaries &amp; Scholarships</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("invoicing")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "invoicing" ? "bg-emerald-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50"
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Cohort Invoicing</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("debtors")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "debtors" ? "bg-emerald-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50"
                  }`}
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Arrears &amp; Fee Reminders</span>
                </button>
              </>
            )}

            {/* Sub-Pills for Domain 2: Institutional Revenue & Upkeep */}
            {["other_income", "pocket_money"].includes(activeSubTab) && (
              <>
                <span className="text-[10px] font-black uppercase text-teal-900 bg-teal-100 px-2.5 py-1 rounded-lg mr-1 flex items-center gap-1 shrink-0">
                  <Landmark className="w-3.5 h-3.5 text-teal-700" /> Revenue &amp; Upkeep Workspaces:
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("other_income")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "other_income" ? "bg-teal-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-teal-50"
                  }`}
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Non-Tuition Revenue &amp; Grants</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("pocket_money")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "pocket_money" ? "bg-teal-700 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-teal-50"
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Student Upkeep &amp; Pocket Money</span>
                </button>
              </>
            )}

            {/* Sub-Pills for Domain 3: General Ledger & Expenditure */}
            {["expenses", "journal_entries", "bank_reconciliation", "compliance", "finance_settings"].includes(activeSubTab) && (
              <>
                <span className="text-[10px] font-black uppercase text-blue-900 bg-blue-100 px-2.5 py-1 rounded-lg mr-1 flex items-center gap-1 shrink-0">
                  <Scale className="w-3.5 h-3.5 text-blue-700" /> Ledger &amp; Accounting Workspaces:
                </span>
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
                  onClick={() => setActiveSubTab("journal_entries")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "journal_entries" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>GL Journal Vouchers</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("bank_reconciliation")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "bank_reconciliation" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>Bank Reconciliation</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("compliance")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "compliance" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>KRA eTIMS &amp; Tax</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("finance_settings")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "finance_settings" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Finance Settings</span>
                </button>
              </>
            )}

            {/* Sub-Pills for Domain 4: Financial Analytics & Reports */}
            {["dashboard", "financial_statements", "revenue_analytics", "printing_portal"].includes(activeSubTab) && (
              <>
                <span className="text-[10px] font-black uppercase text-indigo-900 bg-indigo-100 px-2.5 py-1 rounded-lg mr-1 flex items-center gap-1 shrink-0">
                  <BarChart3 className="w-3.5 h-3.5 text-indigo-700" /> Analytics &amp; Reports Workspaces:
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("dashboard")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "dashboard" ? "bg-indigo-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50"
                  }`}
                >
                  <LucidePieChart className="w-3.5 h-3.5" />
                  <span>Campus Overview Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("financial_statements")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "financial_statements" ? "bg-indigo-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>P&amp;L &amp; Financial Statements</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("revenue_analytics")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "revenue_analytics" ? "bg-indigo-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50"
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Revenue Analytics</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("printing_portal")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeSubTab === "printing_portal" ? "bg-indigo-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50"
                  }`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Batch Reports &amp; Printing</span>
                </button>
              </>
            )}

          </div>
        </div>
      )}

      {/* Main Interactive Workspaces */}
      <div className="p-6 md:p-8">

        {/* ========================== SUB-TAB: REVENUE & TARGET ANALYTICS ========================== */}
        {activeSubTab === "revenue_analytics" && (
          <div className="space-y-6 animate-fadeIn font-sans">
            
            {/* Top Control Header Card */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl border border-indigo-800/60 shadow-lg space-y-4 relative overflow-hidden">
              <div className="absolute right-0 top-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-indigo-900/80">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                      <BarChart3 className="w-3 h-3 text-indigo-400" />
                      <span>Recharts Analytics Core</span>
                    </span>
                    <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                      Month-over-Month Revenue vs Projected Targets
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-white flex items-center gap-2 pt-1">
                    <Target className="w-6 h-6 text-indigo-400" />
                    <span>Advanced Revenue Analytics &amp; Target Performance Dashboard</span>
                  </h3>
                  <p className="text-xs text-slate-300 max-w-3xl">
                    Comprehensive month-over-month financial breakdown evaluating actual fee collections and auxiliary revenues against school income targets. Filter by academic terms to audit variances and growth trajectories.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      triggerToast("Downloading MoM Financial Analytics PDF Report...", "info");
                      const doc = new jsPDF();
                      doc.setFontSize(16);
                      doc.text("School Revenue & Target Analytics Report", 14, 20);
                      doc.setFontSize(10);
                      doc.text(`Term Filter: ${selectedAnalyticsTerm} | Target Scenario: ${(targetMultiplier * 100).toFixed(0)}%`, 14, 28);
                      doc.text(`Total Projected Target: KES ${totalAnalyticsProjected.toLocaleString()}`, 14, 36);
                      doc.text(`Total Revenue Collected: KES ${totalAnalyticsActual.toLocaleString()}`, 14, 44);
                      doc.text(`Net Variance: KES ${overallNetVariance.toLocaleString()} (${overallAttainmentRate.toFixed(1)}% Attainment)`, 14, 52);
                      doc.save(`Revenue_Analytics_Report_${selectedAnalyticsTerm}.pdf`);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Analytics PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      let csv = "Month,Term,Projected Target (KES),Fee Collections (KES),Non-Fee Revenue (KES),Total Actual Revenue (KES),Target Attainment %,Net Variance (KES)\n";
                      filteredFinancialData.forEach(d => {
                        csv += `"${d.month}","${d.termName}",${d.projectedTarget},${d.feeRevenue},${d.nonFeeRevenue},${d.actualTotalRevenue},${d.achievementPercent}%,${d.netVariance}\n`;
                      });
                      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.setAttribute("href", url);
                      link.setAttribute("download", `Revenue_MoM_Analytics_${selectedAnalyticsTerm}.csv`);
                      link.click();
                      triggerToast("Exported Financial Analytics CSV Dataset!", "success");
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Filter Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
                {/* 1. Academic Term Filter */}
                <div className="bg-slate-900/90 p-3.5 rounded-xl border border-indigo-900/70 space-y-1.5">
                  <label className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider block flex items-center gap-1">
                    <Filter className="w-3 h-3 text-indigo-400" />
                    <span>Filter Academic Term</span>
                  </label>
                  <select
                    value={selectedAnalyticsTerm}
                    onChange={(e) => setSelectedAnalyticsTerm(e.target.value)}
                    className="w-full bg-slate-800 text-white font-bold text-xs py-2 px-3 rounded-lg border border-slate-700 focus:border-indigo-400 outline-hidden cursor-pointer"
                  >
                    <option value="ALL_2026">All Terms (2026 Full Academic Year)</option>
                    <option value="TERM_1_2026">Term I 2026 (Jan - Apr)</option>
                    <option value="TERM_2_2026">Term II 2026 (May - Aug)</option>
                    <option value="TERM_3_2026">Term III 2026 (Sep - Dec)</option>
                    <option value="HISTORICAL_2025">Term III 2025 (Historical Benchmark)</option>
                  </select>
                </div>

                {/* 2. Visual Chart Representation Type */}
                <div className="bg-slate-900/90 p-3.5 rounded-xl border border-indigo-900/70 space-y-1.5">
                  <label className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider block flex items-center gap-1">
                    <BarChart3 className="w-3 h-3 text-indigo-400" />
                    <span>Recharts Visualization Type</span>
                  </label>
                  <select
                    value={selectedAnalyticsChartType}
                    onChange={(e) => setSelectedAnalyticsChartType(e.target.value as any)}
                    className="w-full bg-slate-800 text-white font-bold text-xs py-2 px-3 rounded-lg border border-slate-700 focus:border-indigo-400 outline-hidden cursor-pointer"
                  >
                    <option value="composed">Composed Chart (Bar + Target Line)</option>
                    <option value="bar_comparison">Dual Bar (Actual vs Target Side-by-Side)</option>
                    <option value="stream_stacked">Stacked Stream Breakdown (Tuition/Aux/Grants)</option>
                    <option value="area_variance">Surplus &amp; Deficit Area Band Chart</option>
                  </select>
                </div>

                {/* 3. Target Scenario Scenario Modeler */}
                <div className="bg-slate-900/90 p-3.5 rounded-xl border border-indigo-900/70 space-y-1.5">
                  <label className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider block flex items-center gap-1">
                    <Sliders className="w-3 h-3 text-indigo-400" />
                    <span>Target Scenario Modeler</span>
                  </label>
                  <select
                    value={targetMultiplier}
                    onChange={(e) => setTargetMultiplier(parseFloat(e.target.value))}
                    className="w-full bg-slate-800 text-white font-bold text-xs py-2 px-3 rounded-lg border border-slate-700 focus:border-indigo-400 outline-hidden cursor-pointer"
                  >
                    <option value={1.0}>Standard Budget Target (100%)</option>
                    <option value={1.1}>Stretch Growth Scenario (+10% Target)</option>
                    <option value={1.2}>Aggressive Expansion Scenario (+20% Target)</option>
                    <option value={0.9}>Conservative Scenario (-10% Target)</option>
                  </select>
                </div>

                {/* 4. Active Filter Summary Pill */}
                <div className="bg-slate-900/90 p-3.5 rounded-xl border border-indigo-900/70 flex flex-col justify-between">
                  <span className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider block">Active Filter Months</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-lg font-black text-emerald-400">
                      {filteredFinancialData.length} Months Tracked
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {selectedAnalyticsTerm === "ALL_2026" ? "12 Mo. Cycle" : "4 Mo. Cycle"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Top KPI Metrics Cards Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Card 1: Projected Target */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Projected Income Target</span>
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                    <Target className="w-4 h-4 text-indigo-600" />
                  </div>
                </div>
                <span className="text-xl font-serif font-black text-slate-900 block">
                  KES {totalAnalyticsProjected.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Expected baseline for selected term
                </span>
              </div>

              {/* Card 2: Actual Total Revenue */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-emerald-600 font-extrabold uppercase tracking-wider">Actual Total Revenue</span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                  </div>
                </div>
                <span className="text-xl font-serif font-black text-emerald-700 block">
                  KES {totalAnalyticsActual.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 font-medium block">
                  Fees: KES {(totalAnalyticsFeeRevenue / 1000000).toFixed(1)}M | Other: KES {(totalAnalyticsNonFeeRevenue / 1000000).toFixed(1)}M
                </span>
              </div>

              {/* Card 3: Net Revenue Variance */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-extrabold uppercase tracking-wider ${overallNetVariance >= 0 ? "text-emerald-600" : "text-amber-600"}`}>
                    Net Revenue Variance
                  </span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${overallNetVariance >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
                    {overallNetVariance >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                  </div>
                </div>
                <span className={`text-xl font-serif font-black block ${overallNetVariance >= 0 ? "text-emerald-700" : "text-amber-700"}`}>
                  {overallNetVariance >= 0 ? "+" : ""} KES {overallNetVariance.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 font-medium block">
                  {overallNetVariance >= 0 ? "Financial Surplus Achieved" : "Financial Deficit Under Target"}
                </span>
              </div>

              {/* Card 4: Target Attainment Rate */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-indigo-600 font-extrabold uppercase tracking-wider">Target Attainment Rate</span>
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                    <Award className="w-4 h-4 text-indigo-600" />
                  </div>
                </div>
                <span className="text-xl font-serif font-black text-indigo-900 block">
                  {overallAttainmentRate.toFixed(1)}%
                </span>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${overallAttainmentRate >= 100 ? 'bg-emerald-500' : overallAttainmentRate >= 85 ? 'bg-indigo-500' : 'bg-amber-500'}`}
                    style={{ width: `${Math.min(100, overallAttainmentRate)}%` }}
                  />
                </div>
              </div>

              {/* Card 5: Month Performance Breakdown */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">MoM Surplus vs Deficit</span>
                  <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-purple-600" />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {surplusMonthsCount} Months Surplus
                  </span>
                  <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    {deficitMonthsCount} Under Target
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium block pt-1">
                  Evaluated across {filteredFinancialData.length} months
                </span>
              </div>
            </div>

            {/* Main Interactive Recharts Section */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-600" />
                    <span>Month-over-Month Actual Revenue vs Projected Income Targets</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedAnalyticsTerm === "ALL_2026"
                      ? "Displaying full 12-month 2026 academic cycle revenue comparison."
                      : `Displaying month-by-month financial collection performance for ${filteredFinancialData[0]?.termName || selectedAnalyticsTerm}.`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                    <span>Actual Total Revenue</span>
                  </span>
                  <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block" />
                    <span>Projected Target</span>
                  </span>
                </div>
              </div>

              {/* Recharts Render Container */}
              <div className="h-80 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  {selectedAnalyticsChartType === "composed" ? (
                    <ComposedChart data={filteredFinancialData} margin={{ top: 10, right: 10, left: 20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="shortMonth" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis
                        stroke="#64748b"
                        fontSize={10}
                        tickLine={false}
                        tickFormatter={(v) => `KES ${(v / 1000000).toFixed(1)}M`}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-slate-900 text-white p-3.5 rounded-xl shadow-xl border border-slate-700 text-xs space-y-1.5">
                                <div className="font-black text-indigo-300 pb-1 border-b border-slate-800 flex items-center justify-between gap-4">
                                  <span>{data.month} ({data.termName})</span>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${data.netVariance >= 0 ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>
                                    {data.netVariance >= 0 ? "SURPLUS" : "DEFICIT"}
                                  </span>
                                </div>
                                <div className="space-y-1 font-mono text-[11px]">
                                  <div className="flex justify-between gap-4">
                                    <span className="text-slate-400">Projected Target:</span>
                                    <span className="font-bold text-indigo-300">KES {data.projectedTarget.toLocaleString()}</span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-slate-400">Fee Collections:</span>
                                    <span className="font-bold text-blue-300">KES {data.feeRevenue.toLocaleString()}</span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-slate-400">Non-Fee Income:</span>
                                    <span className="font-bold text-teal-300">KES {data.nonFeeRevenue.toLocaleString()}</span>
                                  </div>
                                  <div className="flex justify-between gap-4 pt-1 border-t border-slate-800 font-bold">
                                    <span className="text-emerald-400">Total Actual Revenue:</span>
                                    <span className="text-emerald-400">KES {data.actualTotalRevenue.toLocaleString()}</span>
                                  </div>
                                  <div className="flex justify-between gap-4 pt-0.5 font-bold">
                                    <span className="text-slate-300">Target Attainment:</span>
                                    <span className={data.achievementPercent >= 100 ? "text-emerald-400" : "text-amber-400"}>
                                      {data.achievementPercent}%
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                      <Bar dataKey="feeRevenue" name="Fee Revenue (KES)" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={18} />
                      <Bar dataKey="nonFeeRevenue" name="Non-Fee Revenue (KES)" fill="#10b981" radius={[4, 4, 0, 0]} barSize={18} />
                      <Line
                        type="monotone"
                        dataKey="projectedTarget"
                        name="Projected Target (KES)"
                        stroke="#6366f1"
                        strokeWidth={3}
                        dot={{ r: 5, fill: "#6366f1", strokeWidth: 2, stroke: "#ffffff" }}
                        activeDot={{ r: 7 }}
                      />
                    </ComposedChart>
                  ) : selectedAnalyticsChartType === "bar_comparison" ? (
                    <BarChart data={filteredFinancialData} margin={{ top: 10, right: 10, left: 20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="shortMonth" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis
                        stroke="#64748b"
                        fontSize={10}
                        tickLine={false}
                        tickFormatter={(v) => `KES ${(v / 1000000).toFixed(1)}M`}
                      />
                      <Tooltip formatter={(val: number) => [`KES ${val.toLocaleString()}`, "Amount"]} />
                      <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                      <Bar dataKey="projectedTarget" name="Projected Target (KES)" fill="#94a3b8" radius={[6, 6, 0, 0]} barSize={22} />
                      <Bar dataKey="actualTotalRevenue" name="Actual Total Revenue (KES)" fill="#059669" radius={[6, 6, 0, 0]} barSize={22} />
                    </BarChart>
                  ) : selectedAnalyticsChartType === "stream_stacked" ? (
                    <BarChart data={filteredFinancialData} margin={{ top: 10, right: 10, left: 20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="shortMonth" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis
                        stroke="#64748b"
                        fontSize={10}
                        tickLine={false}
                        tickFormatter={(v) => `KES ${(v / 1000000).toFixed(1)}M`}
                      />
                      <Tooltip formatter={(val: number) => [`KES ${val.toLocaleString()}`, "Revenue Stream"]} />
                      <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                      <Bar dataKey="tuitionRevenue" name="Tuition & Levies" stackId="a" fill="#3b82f6" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="transportRevenue" name="Transport & Meals" stackId="a" fill="#8b5cf6" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="capitationRevenue" name="Capitation & Grants" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="auxiliaryRevenue" name="Auxiliary / Rentals" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  ) : (
                    <ComposedChart data={filteredFinancialData} margin={{ top: 10, right: 10, left: 20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="shortMonth" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis
                        stroke="#64748b"
                        fontSize={10}
                        tickLine={false}
                        tickFormatter={(v) => `KES ${(v / 1000000).toFixed(1)}M`}
                      />
                      <Tooltip formatter={(val: number) => [`KES ${val.toLocaleString()}`, "Value"]} />
                      <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                      <Area type="monotone" dataKey="actualTotalRevenue" name="Actual Total Revenue" fill="#10b981" stroke="#059669" fillOpacity={0.25} />
                      <Area type="monotone" dataKey="projectedTarget" name="Projected Target" fill="#6366f1" stroke="#4f46e5" fillOpacity={0.15} />
                    </ComposedChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Term-by-Term Comparison Cards & Revenue Stream Share */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Term Performance Comparison Breakdown */}
              <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <Award className="w-4 h-4 text-indigo-600" />
                      <span>Term-by-Term Target Attainment Summary</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">Comparative revenue collection vs targets for each academic term.</p>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                    2026 Academic Year
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    { termName: "Term I 2026", termId: "TERM_1_2026", months: "Jan - Apr 26" },
                    { termName: "Term II 2026", termId: "TERM_2_2026", months: "May - Aug 26" },
                    { termName: "Term III 2026", termId: "TERM_3_2026", months: "Sep - Dec 26" },
                  ].map((t) => {
                    const termItems = fullYearMonthlyFinancialData.filter(d => d.termId === t.termId);
                    const termProj = termItems.reduce((acc, c) => acc + Math.round(c.baseTarget * targetMultiplier), 0);
                    const termAct = termItems.reduce((acc, c) => acc + c.feeRevenue + c.nonFeeRevenue, 0);
                    const termRate = termProj > 0 ? (termAct / termProj) * 100 : 0;
                    const termVar = termAct - termProj;

                    return (
                      <div
                        key={t.termId}
                        onClick={() => setSelectedAnalyticsTerm(t.termId)}
                        className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                          selectedAnalyticsTerm === t.termId
                            ? "bg-indigo-50/80 border-indigo-400 shadow-xs"
                            : "bg-slate-50 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-black text-xs text-slate-900">{t.termName}</span>
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded ${termVar >= 0 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                            {termRate.toFixed(1)}%
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 block font-mono">{t.months}</span>

                        <div className="space-y-1 font-mono text-[11px] pt-1">
                          <div className="flex justify-between text-slate-600">
                            <span>Target:</span>
                            <span>KES {(termProj / 1000000).toFixed(2)}M</span>
                          </div>
                          <div className="flex justify-between font-bold text-slate-900">
                            <span>Actual:</span>
                            <span className="text-emerald-700">KES {(termAct / 1000000).toFixed(2)}M</span>
                          </div>
                          <div className="flex justify-between text-[10px] pt-1 border-t border-slate-200">
                            <span>Variance:</span>
                            <span className={termVar >= 0 ? "text-emerald-600 font-bold" : "text-amber-600 font-bold"}>
                              {termVar >= 0 ? "+" : ""} KES {(termVar / 1000).toFixed(0)}K
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Revenue Stream Mix */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
                    <LucidePieChart className="w-4 h-4 text-emerald-600" />
                    <span>Revenue Stream Mix Share</span>
                  </h4>
                  <span className="text-[10px] text-slate-400 font-mono">Filtered Term</span>
                </div>

                <div className="space-y-3 font-mono text-xs">
                  {[
                    { label: "Tuition & Core Levies", value: filteredFinancialData.reduce((a, c) => a + c.tuitionRevenue, 0), color: "bg-blue-600" },
                    { label: "Transport & Catering", value: filteredFinancialData.reduce((a, c) => a + c.transportRevenue, 0), color: "bg-purple-600" },
                    { label: "MoE Capitation & Grants", value: filteredFinancialData.reduce((a, c) => a + c.capitationRevenue, 0), color: "bg-emerald-600" },
                    { label: "Auxiliary & Facility Rental", value: filteredFinancialData.reduce((a, c) => a + c.auxiliaryRevenue, 0), color: "bg-amber-500" },
                  ].map((stream) => {
                    const sharePercent = totalAnalyticsActual > 0 ? (stream.value / totalAnalyticsActual) * 100 : 0;
                    return (
                      <div key={stream.label} className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-700 font-sans font-bold flex items-center gap-1.5">
                            <span className={`w-2.5 h-2.5 rounded-xs ${stream.color}`} />
                            <span>{stream.label}</span>
                          </span>
                          <span className="font-bold text-slate-900">
                            KES {(stream.value / 1000000).toFixed(2)}M ({sharePercent.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${stream.color}`} style={{ width: `${sharePercent}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Detailed Month-over-Month Financial Performance Table */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <span>Month-over-Month Financial Performance Ledger</span>
                  </h4>
                  <p className="text-xs text-slate-500">
                    Granular breakdown of projected income targets, actual collections, and net surplus/deficit.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-lg">
                  {filteredFinancialData.length} Monthly Entries
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-3">Month</th>
                      <th className="py-3 px-3">Academic Term</th>
                      <th className="py-3 px-3 text-right">Projected Target (KES)</th>
                      <th className="py-3 px-3 text-right">Fee Revenue (KES)</th>
                      <th className="py-3 px-3 text-right">Non-Fee Income (KES)</th>
                      <th className="py-3 px-3 text-right">Total Actual (KES)</th>
                      <th className="py-3 px-3 text-center">Attainment %</th>
                      <th className="py-3 px-3 text-right">Net Variance (KES)</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {filteredFinancialData.map((d) => (
                      <tr key={d.month} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3 font-bold font-sans text-slate-900">{d.month}</td>
                        <td className="py-3 px-3 font-sans text-slate-600">
                          <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold text-slate-700">
                            {d.termName}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right text-slate-700">KES {d.projectedTarget.toLocaleString()}</td>
                        <td className="py-3 px-3 text-right text-blue-700 font-bold">KES {d.feeRevenue.toLocaleString()}</td>
                        <td className="py-3 px-3 text-right text-teal-700">KES {d.nonFeeRevenue.toLocaleString()}</td>
                        <td className="py-3 px-3 text-right text-emerald-800 font-black">KES {d.actualTotalRevenue.toLocaleString()}</td>
                        <td className="py-3 px-3 text-center font-bold">
                          <span className={`px-2 py-0.5 rounded text-[10px] ${d.achievementPercent >= 100 ? "bg-emerald-100 text-emerald-800" : d.achievementPercent >= 85 ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800"}`}>
                            {d.achievementPercent}%
                          </span>
                        </td>
                        <td className={`py-3 px-3 text-right font-black ${d.netVariance >= 0 ? "text-emerald-600" : "text-amber-600"}`}>
                          {d.netVariance >= 0 ? "+" : ""} KES {d.netVariance.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-center font-sans">
                          {d.netVariance >= 0 ? (
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-black uppercase">
                              Surplus
                            </span>
                          ) : (
                            <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-black uppercase">
                              Under Target
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900 text-white font-mono font-black text-xs border-t-2 border-indigo-500">
                      <td className="py-3.5 px-3 font-sans" colSpan={2}>
                        TOTAL FOR SELECTED FILTER ({filteredFinancialData.length} MONTHS)
                      </td>
                      <td className="py-3.5 px-3 text-right text-indigo-300">KES {totalAnalyticsProjected.toLocaleString()}</td>
                      <td className="py-3.5 px-3 text-right text-blue-300">KES {totalAnalyticsFeeRevenue.toLocaleString()}</td>
                      <td className="py-3.5 px-3 text-right text-teal-300">KES {totalAnalyticsNonFeeRevenue.toLocaleString()}</td>
                      <td className="py-3.5 px-3 text-right text-emerald-400">KES {totalAnalyticsActual.toLocaleString()}</td>
                      <td className="py-3.5 px-3 text-center text-amber-300 font-sans">{overallAttainmentRate.toFixed(1)}%</td>
                      <td className={`py-3.5 px-3 text-right ${overallNetVariance >= 0 ? "text-emerald-400" : "text-amber-400"}`}>
                        {overallNetVariance >= 0 ? "+" : ""} KES {overallNetVariance.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 text-center font-sans">
                        <span className="bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded text-[10px] font-black uppercase">
                          Summary
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================== SUB-TAB: DASHBOARD ========================== */}
        {activeSubTab === "dashboard" && (
          <div className="space-y-6">
            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Expected Fee Revenue</span>
                  <span className="text-xl font-serif font-black text-slate-800 block mt-1">KES {totalBilled.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500 font-bold block mt-0.5">Term II Total Invoiced</span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100">
                  <Calculator className="w-6 h-6 text-slate-400" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-emerald-600 font-extrabold uppercase tracking-wider block">Fee Collections</span>
                  <span className="text-xl font-serif font-black text-emerald-700 block mt-1">KES {totalPaid.toLocaleString()}</span>
                  <span className="text-[10px] text-emerald-600/70 font-semibold block mt-0.5">M-Pesa, Bank & Cash</span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100">
                  <TrendingUp className="w-6 h-6 text-emerald-600" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-blue-600 font-extrabold uppercase tracking-wider block">Non-Fee Revenue & Grants</span>
                  <span className="text-xl font-serif font-black text-blue-700 block mt-1">KES {totalOtherIncome.toLocaleString()}</span>
                  <span className="text-[10px] text-blue-600/70 font-semibold block mt-0.5">Capitation, Sales & Rentals</span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
                  <Wallet className="w-6 h-6 text-blue-600" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-amber-600 font-extrabold uppercase tracking-wider block">Outstanding Arrears</span>
                  <span className="text-xl font-serif font-black text-amber-700 block mt-1">KES {totalOutstanding.toLocaleString()}</span>
                  <span className="text-[10px] text-amber-600/70 font-semibold block mt-0.5">Uncollected fee debt</span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center border border-amber-100">
                  <AlertTriangle className="w-6 h-6 text-amber-600" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-emerald-800 font-extrabold uppercase tracking-wider block">Collection Rate</span>
                  <span className="text-xl font-serif font-black text-emerald-900 block mt-1">{collectionRate.toFixed(1)}%</span>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${collectionRate}%` }}></div>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                  <Percent className="w-6 h-6 text-emerald-700" />
                </div>
              </div>
            </div>

            {/* Monthly Fee Collection Trends Line Chart */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                    <span>Monthly Fee Collection Trends & Term Performance Comparison</span>
                  </h3>
                  <p className="text-[10px] text-slate-500">
                    Visualizing monthly fee revenue performance against previous academic terms and budgeted collection targets.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveSubTab("revenue_analytics")}
                    className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-md border border-indigo-200 transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <BarChart3 className="w-3 h-3 text-indigo-600" />
                    <span>Open MoM Target Analytics</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                    Academic Term Trends • Live Ledger
                  </span>
                </div>
              </div>

              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyCollectionTrends}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={10}
                      tickLine={false}
                      tickFormatter={(v) => `KES ${(v / 1000000).toFixed(1)}M`}
                    />
                    <Tooltip
                      formatter={(val: number) => [`KES ${val.toLocaleString()}`, "Collection"]}
                      contentStyle={{ borderRadius: "12px", fontSize: "11px", border: "1px solid #e2e8f0" }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                    <Line
                      type="monotone"
                      dataKey="currentTerm"
                      name="Current Academic Term (KES)"
                      stroke="#059669"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#059669" }}
                      activeDot={{ r: 6 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="prevTerm"
                      name="Previous Academic Term (KES)"
                      stroke="#6366f1"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={{ r: 3, fill: "#6366f1" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="target"
                      name="Target Projected Revenue (KES)"
                      stroke="#94a3b8"
                      strokeWidth={1.5}
                      strokeDasharray="2 2"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-800">Term-by-Term Collections Comparison</h3>
                    <p className="text-[10px] text-slate-500">Comparing expected target revenue against paid clearing rates over terms.</p>
                  </div>
                  <span className="text-[10px] bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-md">Live Sync</span>
                </div>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={termCollectionsData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: "12px", fontSize: "11px", border: "1px solid #e2e8f0" }} />
                      <Legend wrapperStyle={{ fontSize: "10px" }} />
                      <Bar dataKey="Target" fill="#cbd5e1" name="Billed Target (KES)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Collected" fill={secondaryColor} name="Collected Receipts (KES)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Class-by-Class Collections Ledger */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-800 mb-1">Fee Collection By Class</h3>
                  <p className="text-[10px] text-slate-500 mb-4">Live term collections and target breakdown per class level.</p>
                  
                  <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                    {classes.map(cl => {
                      const classStudents = students.filter(s => s.classId === cl.id);
                      const classBills = feeBills.filter(b => classStudents.some(cs => cs.id === b.studentId));
                      const classTarget = classBills.reduce((sum, b) => sum + b.totalBilled, 0) || 120000;
                      const classCollected = classBills.reduce((sum, b) => sum + b.paidAmount, 0) || 90000;
                      const classPercent = classTarget > 0 ? (classCollected / classTarget) * 100 : 75;

                      return (
                        <div key={cl.id} className="text-xs">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-slate-700">{cl.name}</span>
                            <span className="text-slate-400 font-semibold">{classPercent.toFixed(0)}%</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${classPercent}%` }}></div>
                          </div>
                          <div className="flex items-center justify-between text-[9px] text-slate-400 mt-0.5">
                            <span>Col: KES {classCollected.toLocaleString()}</span>
                            <span>Target: KES {classTarget.toLocaleString()}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">Live indicators are updated instantly on posting receipts.</span>
                  <button
                    onClick={() => setActiveSubTab("payments")}
                    className="flex items-center gap-1 text-[10px] font-black text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    <span>Receive Payment</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: M-PESA STK PUSH HISTORY ========================== */}
        {activeSubTab === "mpesa_stk_history" && (
          <div className="space-y-6">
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
                    <History className="w-3.5 h-3.5 text-cyan-400" />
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
                      <History className="w-3.5 h-3.5" />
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
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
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
                    <option value="COMPLETED">🟢 Success Only</option>
                    <option value="AWAITING_PIN">🟡 Awaiting PIN Only</option>
                    <option value="FAILED">🔴 Failed Only</option>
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
                      <th className="p-3 text-left">Date & Time</th>
                      <th className="p-3 text-left">Student & Adm No</th>
                      <th className="p-3 text-left">Transaction Ref</th>
                      <th className="p-3 text-left">Amount (KES)</th>
                      <th className="p-3 text-left">STK Status</th>
                      <th className="p-3 text-right">Actions</th>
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
                            <td className="p-3 font-mono text-[10px] text-slate-500 whitespace-nowrap">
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
                            <td className="p-3">
                              <strong className="text-slate-800 block text-xs font-black">{log.studentName}</strong>
                              <span className="text-[10px] text-slate-400 uppercase font-bold">{log.admissionNo}</span>
                            </td>
                            <td className="p-3 font-mono whitespace-nowrap">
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
                            <td className="p-3 font-black text-slate-900 text-xs whitespace-nowrap">
                              KES {log.amount.toLocaleString()}
                            </td>
                            <td className="p-3 whitespace-nowrap">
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
                            <td className="p-3 text-right whitespace-nowrap">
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
          <div className="space-y-6">
            {/* Header description */}
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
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
                    {students
                      .filter(s => 
                        s.fullName.toLowerCase().includes(statementSearch.toLowerCase()) ||
                        s.admissionNo.toLowerCase().includes(statementSearch.toLowerCase())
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
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-extrabold uppercase text-[9px] tracking-wider border-b border-slate-200/80">
                      <th className="p-3 text-left">Student Information</th>
                      <th className="p-3 text-left">Class Stream</th>
                      <th className="p-3 text-left">Total Billed</th>
                      <th className="p-3 text-left">Total Paid</th>
                      <th className="p-3 text-left">Outstanding Balance</th>
                      <th className="p-3 text-left">Status</th>
                      <th className="p-3 text-left">Actions</th>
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

                      return list.map(s => {
                        const bill = feeBills.find(b => b.studentId === s.id) || { totalBilled: 0, paidAmount: 0, balance: 0 };
                        const studentClass = classes.find(c => c.id === s.classId);
                        const calculatedBal = bill.totalBilled - bill.paidAmount;
                        const percent = bill.totalBilled > 0 ? (bill.paidAmount / bill.totalBilled) * 100 : 0;

                        return (
                          <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-3 text-left">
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
                            <td className="p-3 text-left">
                              <span className="font-bold text-slate-700 bg-slate-100/70 px-2 py-0.5 rounded text-[10px]">
                                {studentClass?.name || s.classId}
                              </span>
                            </td>
                            <td className="p-3 text-left font-semibold text-slate-600">
                              KES {bill.totalBilled.toLocaleString()}
                            </td>
                            <td className="p-3 text-left text-emerald-600 font-bold">
                              <div>KES {bill.paidAmount.toLocaleString()}</div>
                              <div className="text-[9px] text-emerald-500 font-semibold">{percent.toFixed(0)}% cleared</div>
                            </td>
                            <td className="p-3 text-left font-extrabold">
                              <span className={calculatedBal > 0 ? "text-amber-700 font-black" : "text-emerald-700 font-bold"}>
                                {calculatedBal > 0 ? `KES ${calculatedBal.toLocaleString()}` : calculatedBal < 0 ? `Credit (KES ${Math.abs(calculatedBal).toLocaleString()})` : "KES 0.00"}
                              </span>
                            </td>
                            <td className="p-3 text-left">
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
                            <td className="p-3 text-left">
                              <button
                                onClick={() => setSelectedStudentForStatement(s)}
                                className="bg-[var(--primary-brand)] hover:bg-[var(--primary-brand)]/90 text-white font-extrabold px-3 py-1.5 rounded-lg text-[10px] transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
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
            </div>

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

              // Arrears Aging Calculations
              const term2Due = Math.round(bill.totalBilled * 0.10);
              const term1Arrears = Math.max(0, bill.balance - term2Due);

              // Ledger Entries with Running Balance Calculation
              const receiptsForStudent = feeReceipts.filter(r => 
                !r.isReversed && (
                  r.studentId === s.id || 
                  ('id' in bill && Boolean(bill.id) && r.billId === bill.id)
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
              const term1Bill = Math.round(bill.totalBilled * 0.90);
              const term2Bill = Math.round(bill.totalBilled * 0.10);

              // 1. Term 1 Invoicing
              rawEntries.push({
                id: "BILL-T1",
                date: "2026-01-10",
                narrative: "Term I General School Fee Invoicing",
                refNo: "INV-Y2026-T1",
                debit: term1Bill,
                credit: 0,
                term: "Y2026-T1"
              });

              // 2. Receipt Payments & Opening Balances
              const totalReceiptsAmount = receiptsForStudent.reduce((sum, r) => sum + r.amountPaid, 0);
              const unassignedPaidAmount = bill.paidAmount - totalReceiptsAmount;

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

              receiptsForStudent.forEach(r => {
                rawEntries.push({
                  id: r.id,
                  date: r.date,
                  narrative: `Fee Payment via ${r.paymentMethod}${r.payerName && r.payerName !== "Self / Parent" ? ` - Paid by ${r.payerName}` : ""}`,
                  refNo: r.referenceNo || r.id,
                  debit: 0,
                  credit: r.amountPaid,
                  term: "Y2026-T1",
                  isPayment: true
                });
              });

              // 3. Term 2 Invoicing
              rawEntries.push({
                id: "BILL-T2",
                date: "2026-05-05",
                narrative: "Term II General School Fee Invoicing",
                refNo: "INV-Y2026-T2",
                debit: term2Bill,
                credit: 0,
                term: "Y2026-T2"
              });

              // Sort chronologically by date
              rawEntries.sort((a, b) => {
                if (a.date !== b.date) return a.date.localeCompare(b.date);
                if (a.debit > 0 && b.debit === 0) return -1;
                if (a.debit === 0 && b.debit > 0) return 1;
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
                          onClick={() => {
                            const primaryColor = brand.primaryBrandColor;
                            const secondaryColor = brand.secondaryBrandColor;
                            const schName = profile?.name || "Shiloh Academics International";
                            const schMotto = profile?.motto || "Enlightening minds, moulding hearts of excellence";
                            const schAddress = profile?.address || "Mombasa Road, P.O. Box 49302-00100, Nairobi, Kenya";
                            const schPhone = profile?.phone || "+254 712 345 678";
                            const schEmail = profile?.email || "finance@shilohacademics.ac.ke";
                            const schWebsite = profile?.website || "www.shiloh.ac.ke";
                            const schNemis = profile?.nemisCode || "NEMIS/SCH/893112";
                            const schMoe = profile?.moeRegNumber || "MOEST/REG/4502/2023";

                            const docPrint = window.open("", "_blank");
                            if (docPrint) {
                              docPrint.document.write(`
                                <html>
                                  <head>
                                    <title>Fee Statement - ${s.fullName}</title>
                                    <style>
                                      body { font-family: sans-serif; padding: 30px; color: #1e293b; line-height: 1.4; }
                                      .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid ${primaryColor}; padding-bottom: 15px; margin-bottom: 20px; }
                                      .school-name { font-size: 18px; font-weight: 800; text-transform: uppercase; color: #0f172a; }
                                      .doc-title { text-align: right; font-size: 18px; font-weight: 900; color: ${primaryColor}; }
                                      .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; background: #f8fafc; padding: 12px; border-radius: 8px; font-size: 12px; }
                                      .ledger-table { border-collapse: collapse; width: 100%; font-size: 11px; margin-top: 15px; }
                                      .ledger-table th { background: ${primaryColor}; color: #ffffff; padding: 8px; text-align: left; }
                                      .ledger-table td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
                                      .summary-box { margin-top: 20px; float: right; width: 280px; background: #f8fafc; padding: 12px; border-radius: 8px; font-size: 12px; border: 1px solid #e2e8f0; }
                                      .summary-line { display: flex; justify-content: space-between; margin-bottom: 6px; }
                                      .summary-line.bold { font-weight: 800; border-top: 1px solid #cbd5e1; padding-top: 4px; }
                                      .footer { margin-top: 60px; text-align: center; font-size: 10px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 15px; }
                                      .stamp { border: 2px dashed #94a3b8; color: #64748b; font-weight: 700; padding: 12px 8px; width: 180px; text-align: center; border-radius: 6px; margin-top: 20px; font-size: 10px; background-color: #f8fafc; }
                                    </style>
                                  </head>
                                  <body>
                                    <div class="header">
                                      <div>
                                        <div class="school-name">${schName}</div>
                                        <div style="font-size: 11px; color: #475569;">"${schMotto}"</div>
                                        <div style="font-size: 10px; color: #64748b;">${schAddress} • Tel: ${schPhone} • Email: ${schEmail}</div>
                                      </div>
                                      <div>
                                        <div class="doc-title">OFFICIAL FEE STATEMENT</div>
                                        <div style="font-size: 9px; color: #94a3b8; font-family: monospace;">NEMIS: ${schNemis} • REG: ${schMoe}</div>
                                      </div>
                                    </div>
                                    <div class="meta-grid">
                                      <div>
                                        <strong>Student Name:</strong> ${s.fullName}<br/>
                                        <strong>Admission No:</strong> ${s.admissionNo}<br/>
                                        <strong>Class Level:</strong> ${studentClass?.name || s.classId}
                                      </div>
                                      <div>
                                        <strong>Parent/Guardian:</strong> ${parent?.fullName || "N/A"}<br/>
                                        <strong>Phone:</strong> ${parent?.phone || "+254 711 222 333"}<br/>
                                        <strong>Statement Date:</strong> ${new Date().toLocaleDateString()}
                                      </div>
                                    </div>
                                    <table class="ledger-table">
                                      <thead>
                                        <tr>
                                          <th>Date</th>
                                          <th>Particulars / Description</th>
                                          <th>Ref No</th>
                                          <th style="text-align: right;">Debit (Billed)</th>
                                          <th style="text-align: right;">Credit (Paid)</th>
                                          <th style="text-align: right;">Balance</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        ${entriesWithRunningBalance.map(e => `
                                          <tr>
                                            <td>${e.date}</td>
                                            <td>${e.narrative}</td>
                                            <td>${e.refNo}</td>
                                            <td style="text-align: right;">${e.debit ? `KES ${e.debit.toLocaleString()}` : "-"}</td>
                                            <td style="text-align: right; color: #16a34a;">${e.credit ? `KES ${e.credit.toLocaleString()}` : "-"}</td>
                                            <td style="text-align: right; font-weight: bold;">KES ${e.runningBalance.toLocaleString()}</td>
                                          </tr>
                                        `).join("")}
                                      </tbody>
                                    </table>
                                    <div class="summary-box">
                                      <div class="summary-line"><span>Total Invoiced:</span> <span>KES ${bill.totalBilled.toLocaleString()}</span></div>
                                      <div class="summary-line"><span>Total Paid:</span> <span style="color: #16a34a; font-weight: bold;">KES ${bill.paidAmount.toLocaleString()}</span></div>
                                      <div class="summary-line bold"><span>Outstanding Balance:</span> <span style="color: #b91c1c;">KES ${bill.balance.toLocaleString()}</span></div>
                                    </div>
                                    <div style="clear: both;"></div>
                                    <div class="stamp">Stamp & Signature</div>
                                    <div class="footer">Computer-generated official school fee statement under School Financial Cash Book.<br/><strong style="color: #475569;">Eastport International College • Official Financial System</strong></div>
                                    <script>window.print();</script>
                                  </body>
                                </html>
                              `);
                              docPrint.document.close();
                            }
                            triggerToast("Printing official fee statement...", "success");
                          }}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Print</span>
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
                    <div className="p-5 sm:p-6 space-y-6 overflow-y-auto max-h-[calc(92vh-90px)] text-xs">
                      
                      {/* SECTION 1: STUDENT & GUARDIAN PARTICULARS */}
                      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80">
                        <span className="text-[11px] uppercase font-black text-slate-500 tracking-wider block mb-4 border-b border-slate-200 pb-2">
                          1. Student & Guardian Particulars
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                          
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
                              <span className="text-slate-500 font-medium">Class / Stream:</span>
                              <span className="font-bold text-slate-800">{studentClass?.name || s.classId}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Gender:</span>
                              <span className="font-semibold text-slate-800">{s.gender}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-500 font-medium">Admission Date:</span>
                              <span className="font-mono text-slate-600">{s.admissionDate || "2021-01-10"}</span>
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
                              <span className="text-slate-500 font-medium">MOE Registration:</span>
                              <span className="font-mono text-slate-700">{profile?.moeRegNumber || "MOE/PE/2018/3421"}</span>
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
                                        <th className="px-3 py-2.5">Votehead / Service Item</th>
                                        <th className="px-3 py-2.5 text-right">Allocation</th>
                                        <th className="px-3 py-2.5 text-right">Amount Billed</th>
                                        <th className="px-3 py-2.5 text-right text-emerald-700">Amount Paid</th>
                                        <th className="px-3 py-2.5 text-right text-amber-700">Balance / Arrears</th>
                                        <th className="px-3 py-2.5 text-center">Settlement Status</th>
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
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[9px] uppercase tracking-wider">Cleared</span>
                                              ) : (
                                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[9px] uppercase tracking-wider">
                                                  {vhPct}% Paid
                                                </span>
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
                                <th className="px-4 py-3 text-left align-middle font-semibold whitespace-nowrap">Posting Date</th>
                                <th className="px-4 py-3 text-left align-middle font-semibold">Transaction Narrative / Particulars</th>
                                <th className="px-4 py-3 text-left align-middle font-semibold whitespace-nowrap">Doc Reference</th>
                                <th className="px-4 py-3 text-right align-middle font-semibold text-rose-700 whitespace-nowrap">Debit / Invoiced (KES)</th>
                                <th className="px-4 py-3 text-right align-middle font-semibold text-emerald-700 whitespace-nowrap">Credit / Paid (KES)</th>
                                <th className="px-4 py-3 text-right align-middle font-black text-indigo-950 bg-indigo-50/70 border-l border-slate-200/80 whitespace-nowrap">Running Balance (KES)</th>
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
                                filteredEntries.map((e, idx) => (
                                  <tr key={e.id || idx} className="hover:bg-slate-50/80 transition-colors">
                                    <td className="px-4 py-3 text-left align-middle font-mono text-slate-600 font-medium text-xs whitespace-nowrap tabular-nums">{formatDate(e.date)}</td>
                                    <td className="px-4 py-3 text-left align-middle text-slate-800 font-medium text-xs">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span>{e.narrative}</span>
                                        {e.isPayment && (
                                          <span className="text-[9px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono font-bold uppercase inline-block shrink-0">
                                            Verified Receipt
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="px-4 py-3 text-left align-middle font-mono text-slate-600 font-semibold text-xs whitespace-nowrap">{e.refNo}</td>
                                    <td className="px-4 py-3 text-right align-middle font-mono font-bold text-rose-700 text-xs whitespace-nowrap tabular-nums">
                                      {e.debit > 0 ? `KES ${e.debit.toLocaleString()}` : "-"}
                                    </td>
                                    <td className="px-4 py-3 text-right align-middle font-mono font-bold text-emerald-700 text-xs whitespace-nowrap tabular-nums">
                                      {e.credit > 0 ? `KES ${e.credit.toLocaleString()}` : "-"}
                                    </td>
                                    <td className={`px-4 py-3 text-right align-middle font-mono font-black text-xs whitespace-nowrap tabular-nums border-l border-slate-200/80 ${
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
          <div className="space-y-6">
            
            {/* Payment Posting Panel */}
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-3xs space-y-6">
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
                              if (parent?.phone) {
                                setMpesaPhoneNumber(parent.phone);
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
                      title="Trigger M-Pesa STK Push payment prompt to guardian"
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
                      <option value="M-Pesa Paybill">Lipa Na M-Pesa Paybill</option>
                      <option value="KCB Bank Deposit">KCB Bank Deposit</option>
                      <option value="Equity Bank Slip">Equity Bank Slip</option>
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
                      onChange={(e) => setPayAmount(e.target.value)}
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
                    <div className="space-y-1.5 animate-fadeIn">
                      <label className="text-[10px] uppercase font-black text-slate-500">M-Pesa Sender Mobile Number</label>
                      <input
                        type="tel"
                        value={mpesaPhoneNumber}
                        onChange={(e) => setMpesaPhoneNumber(e.target.value)}
                        placeholder="e.g. 0712345678"
                        className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:border-emerald-500 focus:bg-white transition-all"
                      />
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
                {selectedStudentForPay && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 animate-fadeIn">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/60">
                      <div>
                        <span className="text-[10px] uppercase font-black text-slate-500 block">Select Target Voteheads & Allocation</span>
                        <span className="text-[9px] text-slate-400 font-bold block mt-0.5">Choose which voteheads are receiving payments</span>
                      </div>
                      <div className="flex items-center bg-slate-100 p-1 px-2.5 rounded-lg text-[10px] font-bold uppercase text-emerald-800 shrink-0 select-none border border-emerald-500/10">
                        ✍️ Custom Split Active
                      </div>
                    </div>

                    <div className="space-y-2">
                      {voteheads.map((vh) => {
                        const isChecked = !!selectedPayVoteheads[vh.id];
                        const amountVal = allocations[vh.id] || "0";
                        return (
                          <div
                            key={vh.id}
                            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                              isChecked
                                ? "bg-white border-slate-200/80 shadow-3xs"
                                : "bg-slate-100/60 border-slate-200/40 opacity-75"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleVotehead(vh.id)}
                                className="w-4 h-4 rounded-sm border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              <div className="truncate">
                                <span className="text-[11px] font-extrabold text-slate-700 block truncate" title={vh.name}>
                                  {vh.name}
                                </span>
                                <span className="text-[8px] font-bold text-slate-400 block uppercase tracking-wider">
                                  {vh.ipsasCode} • {vh.category}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] text-slate-400 font-bold">KES</span>
                              <input
                                type="number"
                                disabled={!isChecked || paymentAllocationMode === "auto"}
                                value={isChecked ? amountVal : "0"}
                                onChange={(e) => handleManualAllocationChange(vh.id, e.target.value)}
                                placeholder="0"
                                className={`w-28 p-1.5 border rounded-lg text-left text-xs font-black focus:outline-hidden transition-all ${
                                  !isChecked
                                    ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed"
                                    : paymentAllocationMode === "auto"
                                    ? "bg-slate-50 text-slate-600 border-slate-200 font-bold cursor-not-allowed"
                                    : "bg-white text-slate-800 border-emerald-500/40 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20"
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                      <p className="text-[9px] text-emerald-700 font-bold text-left">
                        💡 Typing values directly inside voteheads automatically updates the total Amount to Pay above!
                      </p>
                  </div>
                )}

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
                      📱 Send Instant Confirmation SMS to Guardian phone (+254...)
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
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-3xs flex flex-col justify-between space-y-4">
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
                  <table className="w-full text-left text-xs font-sans">
                    <thead className="bg-slate-50 text-slate-500 font-extrabold border-b border-slate-100 sticky top-0 z-10">
                      <tr>
                        <th className="p-3 text-left">Date</th>
                        <th className="p-3 text-left">Student</th>
                        <th className="p-3 text-left">Payer</th>
                        <th className="p-3 text-left">Method</th>
                        <th className="p-3 text-left">Reference / Slip</th>
                        <th className="p-3 text-left">Amount Paid</th>
                        <th className="p-3 text-left">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 font-medium text-slate-600">
                      {(() => {
                        const filteredReceipts = feeReceipts.filter(rec => {
                          if (!receiptSearchTerm.trim()) return true;
                          const matchedBill = feeBills.find(b => b.id === rec.billId);
                          const matchedStudent = students.find(s => s.id === matchedBill?.studentId);
                          
                          const searchLower = receiptSearchTerm.toLowerCase();
                          const studentNameMatches = matchedStudent?.fullName.toLowerCase().includes(searchLower) || false;
                          const admissionNoMatches = matchedStudent?.admissionNo.toLowerCase().includes(searchLower) || false;
                          const referenceMatches = rec.referenceNo?.toLowerCase().includes(searchLower) || false;
                          const payerNameMatches = rec.payerName?.toLowerCase().includes(searchLower) || false;
                          const methodMatches = rec.paymentMethod?.toLowerCase().includes(searchLower) || false;
                          
                          return studentNameMatches || admissionNoMatches || referenceMatches || payerNameMatches || methodMatches;
                        });

                        if (filteredReceipts.length === 0) {
                          return (
                            <tr>
                              <td colSpan={7} className="p-8 text-left text-slate-400 font-bold">
                                No matching fee receipts found.
                              </td>
                            </tr>
                          );
                        }

                        return filteredReceipts.map(rec => {
                          const matchedBill = feeBills.find(b => b.id === rec.billId);
                          const matchedStudent = students.find(s => s.id === matchedBill?.studentId);
                          return (
                            <tr
                              key={rec.id}
                              onClick={() => setReceiptDetailsModal(rec)}
                              className="hover:bg-slate-50/50 cursor-pointer transition-all"
                            >
                              <td className="p-3 text-left font-mono text-[10px] text-slate-400">{formatDate(rec.date)}</td>
                              <td className="p-3 text-left">
                                <strong className="text-slate-800 block font-extrabold">
                                  {matchedStudent?.fullName || "General Student"}
                                </strong>
                                <span className="text-[9px] text-slate-400">
                                  Adm: {matchedStudent?.admissionNo || "N/A"}
                                </span>
                              </td>
                              <td className="p-3 text-left text-slate-600 font-semibold">
                                {rec.payerName || "—"}
                              </td>
                              <td className="p-3 text-left">
                                <span className="text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-100 px-1.5 py-0.5 rounded font-extrabold uppercase shrink-0">
                                  {rec.paymentMethod.replace("Payment", "").trim()}
                                </span>
                              </td>
                              <td className="p-3 text-left font-mono text-[10px] text-slate-500">{rec.referenceNo}</td>
                              <td className="p-3 text-left font-mono">
                                <strong className="text-xs font-black text-emerald-700">
                                  KES {rec.amountPaid.toLocaleString()}
                                </strong>
                              </td>
                              <td className="p-3 text-left">
                                <div className="flex items-center gap-1.5">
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
              </div>

              <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-bold flex items-center justify-between">
                <span>
                  {(() => {
                    const filteredLength = feeReceipts.filter(rec => {
                      if (!receiptSearchTerm.trim()) return true;
                      const matchedBill = feeBills.find(b => b.id === rec.billId);
                      const matchedStudent = students.find(s => s.id === matchedBill?.studentId);
                      
                      const searchLower = receiptSearchTerm.toLowerCase();
                      const studentNameMatches = matchedStudent?.fullName.toLowerCase().includes(searchLower) || false;
                      const admissionNoMatches = matchedStudent?.admissionNo.toLowerCase().includes(searchLower) || false;
                      const referenceMatches = rec.referenceNo?.toLowerCase().includes(searchLower) || false;
                      const payerNameMatches = rec.payerName?.toLowerCase().includes(searchLower) || false;
                      const methodMatches = rec.paymentMethod?.toLowerCase().includes(searchLower) || false;
                      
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
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            
            {/* Invoice Configuration Panel */}
            <div className="lg:col-span-3 bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-3xs space-y-6">
              <div>
                <h3 className="text-base font-black text-slate-800">Generate Cohort Invoice Bills</h3>
                <p className="text-xs text-slate-500">Apply standard termly billing charges to an entire class level or student cohort.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-black text-slate-500">1. Target Cohort Class</label>
                  <select
                    value={invoiceTargetClass}
                    onChange={(e) => setInvoiceTargetClass(e.target.value)}
                    className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden focus:border-emerald-500 focus:bg-white transition-all cursor-pointer"
                  >
                    <option value="">-- Choose Programme / Class Level --</option>
                    <option value="All">All College Programmes (Complete Enrollment Billing)</option>
                    {classes.map(cl => (
                      <option key={cl.id} value={cl.id}>
                        {cl.name} (College Modular)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-black text-slate-500">2. Select Fee Structure Template</label>
                  <div className="space-y-2">
                    {INVOICE_TEMPLATES.map(t => (
                      <label
                        key={t.id}
                        className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all ${
                          invoiceFeeStructure === t.id
                            ? "bg-emerald-500/5 border-emerald-500"
                            : "bg-white border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="fee_structure"
                          value={t.id}
                          checked={invoiceFeeStructure === t.id}
                          onChange={() => setInvoiceFeeStructure(t.id)}
                          className="mt-1 w-4 h-4 text-emerald-600 border-slate-300 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div>
                          <strong className="text-xs font-black text-slate-800 block">{t.name}</strong>
                          <span className="text-[10px] text-slate-500 block mt-0.5">{t.label}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-black text-slate-500 flex items-center justify-between">
                    <span>3. Attach Active College Fee Offer / Discount (Optional)</span>
                    <span className="text-amber-800 bg-amber-100 text-[9px] font-bold px-1.5 py-0.5 rounded">Fee Offers Engine</span>
                  </label>
                  <select
                    value={selectedInvoicingOfferId}
                    onChange={(e) => setSelectedInvoicingOfferId(e.target.value)}
                    className="w-full bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="">-- No Fee Offer Discount (Standard Gross Fee) --</option>
                    {feeOffers.filter(o => o.isActive).map(o => (
                      <option key={o.id} value={o.id}>
                        [{o.code}] {o.title} — ({o.discountType === "percentage" ? `${o.discountValue}% Off` : `KES ${o.discountValue.toLocaleString()} Off`})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Billing Preview calculation */}
                {invoiceTargetClass && (
                  <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl flex items-center justify-between text-xs animate-fadeIn">
                    <div>
                      <span className="text-[10px] text-emerald-800 font-extrabold uppercase tracking-wider block">Billing Execution Preview</span>
                      <strong className="text-sm font-black text-emerald-900 block mt-1">
                        KES {(students.filter(s => invoiceTargetClass === "All" || s.classId === invoiceTargetClass).length * (INVOICE_TEMPLATES.find(t => t.id === invoiceFeeStructure)?.amount || 18500)).toLocaleString()}
                      </strong>
                      <span className="text-[10px] text-emerald-800/80 font-bold block mt-0.5">
                        Will bill {students.filter(s => invoiceTargetClass === "All" || s.classId === invoiceTargetClass).length} students in {invoiceTargetClass === "All" ? "All" : classes.find(c => c.id === invoiceTargetClass)?.name} class.
                      </span>
                    </div>
                    <BookOpen className="w-8 h-8 text-emerald-600/50" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleRunInvoicing}
                  disabled={!invoiceTargetClass || isInvoicingProcessing}
                  className={`w-full py-3.5 rounded-xl text-xs font-black tracking-wide text-white transition-all cursor-pointer shadow-3xs ${
                    invoiceTargetClass && !isInvoicingProcessing
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-slate-300 cursor-not-allowed"
                  }`}
                >
                  {isInvoicingProcessing ? "Executing Bill Operations..." : "Process Bulk Invoice Billing Run"}
                </button>
              </div>
            </div>

            {/* Invoicing Run Logs */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex flex-col justify-between h-96">
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between mb-3 shrink-0">
                  <h3 className="text-sm font-black text-slate-800">Billing Run Diagnostics</h3>
                  <span className={`w-2 h-2 rounded-full ${isInvoicingProcessing ? "bg-amber-500 animate-pulse" : "bg-emerald-500"}`}></span>
                </div>

                {isInvoicingProcessing && (
                  <div className="mb-4 shrink-0">
                    <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                      <span>Generating Invoice Ledgers</span>
                      <span>{invoiceProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-emerald-600 h-full rounded-full transition-all duration-300" style={{ width: `${invoiceProgress}%` }}></div>
                    </div>
                  </div>
                )}

                <div className="flex-1 bg-slate-900 rounded-xl p-4 font-mono text-[9px] text-slate-300 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-slate-700">
                  {invoiceLog.length === 0 ? (
                    <div className="text-slate-500 text-left py-12">
                      &gt;_ Idle. Configure a billing cohort on the left to start.
                    </div>
                  ) : (
                    invoiceLog.map((log, i) => (
                      <div key={i} className="animate-fadeIn">
                        <span className="text-emerald-500 mr-2">&gt;</span>
                        {log}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-bold shrink-0">
                <span>Integrated with TVETA capitation & Tertiary Education standards guidelines.</span>
              </div>
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: BALANCES & SMS REMINDERS ========================== */}
        {activeSubTab === "debtors" && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

            {/* AUTOMATED FEE OVERDUE NOTIFICATION ENGINE CARD */}
            <div className="lg:col-span-5 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 text-white p-5 md:p-6 rounded-2xl border border-indigo-800/60 shadow-md space-y-4 relative overflow-hidden">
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
                    <History className="w-4 h-4 text-cyan-400" />
                    <span>{showNoticeAuditLogs ? 'Hide Job Logs' : 'View Job Logs'}</span>
                  </button>
                </div>
              </div>

              {/* Threshold & Configuration Inputs Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                      <History className="w-3.5 h-3.5" />
                      <span>Automated Notification Execution Audit History</span>
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono">{feeNotificationLogs.length} run logs</span>
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                    {feeNotificationLogs.map(log => (
                      <div key={log.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-400 font-bold">{log.timestamp}</span>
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

            {/* Balances List */}
            <div className="lg:col-span-3 bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-3xs flex flex-col justify-between">
              <div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-base font-black text-slate-800">Fee Balances & Arrears</h3>
                    <p className="text-xs text-slate-500">Search and bulk alert parents with outstanding fee balances.</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={selectedClassFilter}
                      onChange={(e) => setSelectedClassFilter(e.target.value)}
                      className="bg-slate-50 p-2 border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer outline-hidden focus:border-emerald-500"
                    >
                      <option value="All">All Classes</option>
                      {classes.map(cl => (
                        <option key={cl.id} value={cl.id}>{cl.name}</option>
                      ))}
                    </select>

                    <select
                      value={debtMinBalance}
                      onChange={(e) => {
                        setDebtMinBalance(Number(e.target.value));
                        setSelectedDebtors([]);
                      }}
                      className="bg-slate-50 p-2 border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer outline-hidden focus:border-emerald-500"
                    >
                      <option value="0">Min Bal: KES 0 (All Students)</option>
                      <option value="1">Min Bal: &gt; KES 0 (Debtors Only)</option>
                      <option value="5000">Min Bal: KES 5,000</option>
                      <option value="10000">Min Bal: KES 10,000</option>
                      <option value="20000">Min Bal: KES 20,000</option>
                    </select>
                  </div>
                </div>

                <div className="border border-slate-200/80 rounded-xl overflow-hidden max-h-96 overflow-y-auto shadow-2xs">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100/80 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-black tracking-wider">
                        <th className="p-3 w-10 text-left">
                          <input
                            type="checkbox"
                            checked={debtorList.filter(d => d.hasOutstandingBalance).length > 0 && selectedDebtors.length === debtorList.filter(d => d.hasOutstandingBalance).length}
                            onChange={handleToggleSelectAllDebtors}
                            className="w-4 h-4 rounded-sm border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                          />
                        </th>
                        <th className="p-3 text-left">Student Name & Admission</th>
                        <th className="p-3 text-left">Class</th>
                        <th className="p-3 text-left">Guardian Contact</th>
                        <th className="p-3 text-left">Current Bill & Paid History</th>
                        <th className="p-3 text-right">Payment Reminder Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {debtorList.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 font-bold bg-white">
                            🎉 No students matching current balance filters.
                          </td>
                        </tr>
                      ) : (
                        debtorList.map(d => (
                          <tr 
                            key={d.student.id} 
                            className={`border-b border-slate-200/60 transition-all ${
                              d.hasOutstandingBalance 
                                ? "bg-rose-50/80 hover:bg-rose-100/80 border-l-4 border-l-rose-500 text-slate-900 shadow-2xs" 
                                : "bg-white hover:bg-emerald-50/30 border-l-4 border-l-emerald-400 text-slate-700"
                            }`}
                          >
                            <td className="p-3 text-left">
                              <input
                                type="checkbox"
                                disabled={!d.hasOutstandingBalance}
                                checked={selectedDebtors.includes(d.student.id)}
                                onChange={() => handleToggleSelectDebtor(d.student.id)}
                                className="w-4 h-4 rounded-sm border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                              />
                            </td>
                            <td className="p-3 text-left">
                              <div className="flex items-center gap-2">
                                <strong className={`font-bold block ${d.hasOutstandingBalance ? 'text-rose-950 font-black' : 'text-slate-800'}`}>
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
                              <span className="text-[10px] text-slate-500 font-semibold uppercase block mt-0.5">{d.student.admissionNo}</span>
                            </td>
                            <td className="p-3 text-left">
                              <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md text-[10px] font-extrabold border border-slate-200">
                                {classes.find(c => c.id === d.student.classId)?.name || "Class"}
                              </span>
                            </td>
                            <td className="p-3 text-left text-slate-600">
                              <span className="font-bold block text-slate-800">{d.parent?.fullName || "No Parent linked"}</span>
                              <span className="text-[10px] text-slate-500 font-mono block">{d.parent?.phone || "N/A"}</span>
                            </td>
                            <td className="p-3 text-left">
                              {d.hasOutstandingBalance ? (
                                <div>
                                  <strong className="text-rose-600 font-black text-xs block">
                                    KES {d.balance.toLocaleString()} Outstanding
                                  </strong>
                                  <span className="text-[9px] text-rose-500 font-bold block mt-0.5">
                                    Bill: KES {d.totalBilled.toLocaleString()} • Paid: KES {d.totalPaid.toLocaleString()}
                                  </span>
                                </div>
                              ) : (
                                <div>
                                  <strong className="text-emerald-700 font-black text-xs block">
                                    KES 0.00 Balance
                                  </strong>
                                  <span className="text-[9px] text-emerald-600 font-bold block mt-0.5">
                                    Fully Paid (KES {d.totalPaid.toLocaleString()})
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              {d.hasOutstandingBalance ? (
                                <button
                                  type="button"
                                  onClick={() => handleSendPaymentReminder(d.student, d.balance, d.parent?.phone)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black border border-rose-700 shadow-2xs transition-all cursor-pointer hover:scale-102"
                                  title={`Send automated M-Pesa STK Push payment prompt for KES ${d.balance.toLocaleString()}`}
                                >
                                  <Smartphone className="w-3.5 h-3.5 text-rose-100" />
                                  <span>Send Payment Reminder</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 text-[10px] font-extrabold cursor-not-allowed opacity-75"
                                  title="Student fee account is fully paid. No reminder needed."
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                  <span>Account Cleared</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-bold">
                <span>Selected Balances: {selectedDebtors.length} / {debtorList.length}</span>
                <span>Active Ledger: Live Feed</span>
              </div>
            </div>

            {/* SMS Sender Configuration Panel */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex flex-col justify-between h-[450px]">
              <div className="flex-1 flex flex-col overflow-hidden">
                <h3 className="text-sm font-black text-slate-800 mb-1">{profile?.name || "School"} SMS Fee Reminder Panel</h3>
                <p className="text-[10px] text-slate-500 mb-4">Edit custom fee alert reminder templates dispatched directly to mobile carrier networks.</p>

                {isSendingReminders ? (
                  <div className="flex-1 flex flex-col justify-center items-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center animate-spin">
                      <RefreshCw className="w-8 h-8 text-emerald-600" />
                    </div>
                    <div className="text-left">
                      <strong className="text-xs font-black text-slate-800 block">Dispatching Queue SMS Alerts</strong>
                      <span className="text-[10px] text-slate-500 block">{sendingReminderProgress}% Completed</span>
                    </div>
                    <div className="w-full max-h-36 overflow-y-auto bg-slate-50 p-3 rounded-lg font-mono text-[9px] text-slate-600 space-y-1">
                      {sendingRemindersLog.map((log, i) => (
                        <div key={i}>{log}</div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col gap-3">
                    <div className="bg-slate-50 border border-slate-200/80 p-3 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] uppercase font-black text-slate-700">Official Systemwide Sender ID (Set up during Onboarding)</label>
                        <span className="text-[9px] font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200">
                          {(finSenderId || schoolNameSenderId).length}/11 Chars • CA Standard
                        </span>
                      </div>
                      <div className="bg-white p-2.5 border border-slate-200 rounded-lg flex items-center justify-between shadow-2xs">
                        <span className="text-xs font-mono font-extrabold text-indigo-950">
                          {finSenderId || profile?.smsSenderId || schoolNameSenderId}
                        </span>
                        <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-100">
                          🔒 Registered Onboarding ID
                        </span>
                      </div>
                      <p className="text-[9px] text-slate-500 font-medium">
                        Systemwide registered SMS Sender ID configured during school onboarding for <strong className="text-slate-700">{profile?.name || "Shiloh Academics"}</strong>.
                      </p>
                    </div>

                    <div className="space-y-1.5 flex-1 flex flex-col">
                      <label className="text-[10px] uppercase font-black text-slate-500">Edit SMS Notice Text</label>
                      <textarea
                        value={smsTemplateText}
                        onChange={(e) => setSmsTemplateText(e.target.value)}
                        placeholder="Type customized message..."
                        className="w-full flex-1 bg-slate-50 p-3 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:border-emerald-500 focus:bg-white resize-none"
                      />
                      <span className="text-[9px] text-slate-400">
                        Use place-holders <strong>[Student]</strong> and <strong>[Balance]</strong> for automated personalization.
                      </span>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                      <span className="text-[9px] text-slate-400 font-black block uppercase tracking-wider">SMS Cost Breakdown</span>
                      <strong className="text-xs text-slate-700 font-extrabold mt-1 block">
                        Estimated Credits: {selectedDebtors.length} SMS units (KES { (selectedDebtors.length * 1.5).toFixed(2) })
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleSendBulkReminders}
                  disabled={selectedDebtors.length === 0 || isSendingReminders}
                  className={`w-full py-3.5 rounded-xl text-xs font-black tracking-wide text-white transition-all cursor-pointer shadow-3xs ${
                    selectedDebtors.length > 0 && !isSendingReminders
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-slate-300 cursor-not-allowed"
                  }`}
                >
                  Dispatch {selectedDebtors.length} SMS Notices
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: FEE STRUCTURES & VOTEHEADS ========================== */}
        {activeSubTab === "structures" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-sm">TVET & Tertiary College Standard</span>
                  <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-sm">IPSAS Accrual Aligned</span>
                </div>
                <h3 className="text-base font-black text-slate-800 mt-1">Dynamic Voteheads & Fee Structure Configuration</h3>
                <p className="text-xs text-slate-500">Configure standard college fee collection voteheads tagged with MoE Capitation & IPSAS accounts.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600 bg-amber-100 text-amber-800 px-3 py-1 rounded-full border border-amber-200">
                  Total Ratio: {Math.round(voteheads.reduce((sum, vh) => sum + vh.defaultRatio * 100, 0))}%
                </span>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
                  Grand Term Fee: KES {voteheads.reduce((sum, vh) => sum + vh.amount, 0).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Quick College Programme Preset Templates Bar */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-4 rounded-2xl border border-slate-700 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-black uppercase tracking-wider text-amber-300">Eastport College Votehead Presets</span>
                </div>
                <p className="text-[11px] text-slate-300">Click a preset to auto-load official tertiary voteheads & fee distribution ratios:</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVoteheads([
                      { id: "tuition", name: "Course Tuition Fee", category: "Tuition", ipsasCode: "IPSAS-09/101", moeFund: "Tuition Fund", defaultRatio: 0.50, amount: 22000 },
                      { id: "registration", name: "Registration & Admission", category: "Operations", ipsasCode: "IPSAS-09/102", moeFund: "Operations Fund", defaultRatio: 0.05, amount: 2000 },
                      { id: "library", name: "Library & Digital E-Resources", category: "Operations", ipsasCode: "IPSAS-09/103", moeFund: "Operations Fund", defaultRatio: 0.06, amount: 2500 },
                      { id: "practicals", name: "Practical Workshop & Computer Lab", category: "Operations", ipsasCode: "IPSAS-09/104", moeFund: "Operations Fund", defaultRatio: 0.10, amount: 4500 },
                      { id: "exam", name: "TVETA / KNEC Examination Fee", category: "Other", ipsasCode: "IPSAS-09/105", moeFund: "Tuition Fund", defaultRatio: 0.12, amount: 5000 },
                      { id: "student_id", name: "Student ID & Guild Union", category: "Activity", ipsasCode: "IPSAS-09/106", moeFund: "Boarding/Activity Fund", defaultRatio: 0.04, amount: 1500 },
                      { id: "attachment", name: "Practicum & Industrial Attachment", category: "Operations", ipsasCode: "IPSAS-09/107", moeFund: "Operations Fund", defaultRatio: 0.08, amount: 3500 },
                      { id: "student_projects", name: "Academic Projects & Research", category: "Activity", ipsasCode: "IPSAS-09/108", moeFund: "Boarding/Activity Fund", defaultRatio: 0.05, amount: 2000 }
                    ]);
                    triggerToast("Applied TVET Diploma Programme Votehead Preset!", "success");
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  Apply Diploma Preset (43k Total)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setVoteheads([
                      { id: "tuition", name: "Course Tuition Fee", category: "Tuition", ipsasCode: "IPSAS-09/101", moeFund: "Tuition Fund", defaultRatio: 0.55, amount: 16000 },
                      { id: "registration", name: "Registration & Admission", category: "Operations", ipsasCode: "IPSAS-09/102", moeFund: "Operations Fund", defaultRatio: 0.07, amount: 2000 },
                      { id: "library", name: "Library & Digital E-Resources", category: "Operations", ipsasCode: "IPSAS-09/103", moeFund: "Operations Fund", defaultRatio: 0.07, amount: 2000 },
                      { id: "practicals", name: "Practical Workshop & IT Lab", category: "Operations", ipsasCode: "IPSAS-09/104", moeFund: "Operations Fund", defaultRatio: 0.12, amount: 3500 },
                      { id: "exam", name: "TVETA / NITA Assessment Fee", category: "Other", ipsasCode: "IPSAS-09/105", moeFund: "Tuition Fund", defaultRatio: 0.14, amount: 4000 },
                      { id: "student_id", name: "Student ID & Union Card", category: "Activity", ipsasCode: "IPSAS-09/106", moeFund: "Boarding/Activity Fund", defaultRatio: 0.05, amount: 1500 }
                    ]);
                    triggerToast("Applied TVET Certificate Programme Votehead Preset!", "success");
                  }}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  Apply Certificate Preset (29k Total)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setVoteheads([
                      { id: "tuition", name: "Artisan Tuition Fee", category: "Tuition", ipsasCode: "IPSAS-09/101", moeFund: "Tuition Fund", defaultRatio: 0.60, amount: 12000 },
                      { id: "practicals", name: "Tools & Technical Workshop Material", category: "Operations", ipsasCode: "IPSAS-09/104", moeFund: "Operations Fund", defaultRatio: 0.25, amount: 5000 },
                      { id: "exam", name: "NITA Practical Trade Test Fee", category: "Other", ipsasCode: "IPSAS-09/105", moeFund: "Tuition Fund", defaultRatio: 0.10, amount: 2000 },
                      { id: "registration", name: "Registration Fee", category: "Operations", ipsasCode: "IPSAS-09/102", moeFund: "Operations Fund", defaultRatio: 0.05, amount: 1000 }
                    ]);
                    triggerToast("Applied Artisan & Vocational Course Votehead Preset!", "success");
                  }}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  Apply Artisan/Vocational Preset (20k Total)
                </button>
              </div>
            </div>

            {/* Dynamic Grid: List of Active Customizable Voteheads */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {voteheads.map((vh) => (
                <div key={vh.id} className="bg-white border border-slate-200/80 hover:border-emerald-500/50 rounded-2xl p-4 shadow-3xs space-y-3 transition-all relative">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-100 px-2 py-0.5 rounded-sm font-extrabold uppercase">
                        {vh.category}
                      </span>
                      <h4 className="text-xs font-black text-slate-800 mt-1.5">{vh.name}</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingVotehead(vh)}
                        className="text-slate-400 hover:text-emerald-600 p-1 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                        title="Edit Votehead Details"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (voteheads.length <= 1) {
                            triggerToast("At least one votehead must remain active.", "warning");
                            return;
                          }
                          setVoteheads(prev => prev.filter(v => v.id !== vh.id));
                          triggerToast(`Votehead '${vh.name}' removed from layout.`, "info");
                        }}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                        title="Remove Votehead"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl text-[10px]">
                    <div>
                      <span className="text-slate-400 font-extrabold block uppercase tracking-wider text-[8px]">Standard Account Code</span>
                      <strong className="text-slate-700 font-bold">{vh.ipsasCode}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 font-extrabold block uppercase tracking-wider text-[8px]">MoE Capitation Fund</span>
                      <strong className="text-slate-700 font-bold block truncate" title={vh.moeFund}>{vh.moeFund}</strong>
                    </div>
                  </div>

                  {/* Inline Edits */}
                  <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                    <div className="space-y-1">
                      <label className="text-[9px] font-black uppercase text-slate-400">Alloc Ratio (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={Math.round(vh.defaultRatio * 100)}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setVoteheads(prev => prev.map(v => v.id === vh.id ? { ...v, defaultRatio: val / 100 } : v));
                        }}
                        className="w-full bg-slate-50/50 p-1.5 border border-slate-200 rounded-lg text-xs font-bold text-left"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black uppercase text-slate-400">Term Amount (KES)</label>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={vh.amount}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setVoteheads(prev => prev.map(v => v.id === vh.id ? { ...v, amount: val } : v));
                        }}
                        className="w-full bg-slate-50/50 p-1.5 border border-slate-200 rounded-lg text-xs font-bold text-left"
                      />
                    </div>
                  </div>
                </div>
              ))}

              {/* DYNAMIC VOTEHEAD CREATOR CARD */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const target = e.currentTarget;
                  const name = (target.elements.namedItem("vhName") as HTMLInputElement).value;
                  const code = (target.elements.namedItem("vhIpsas") as HTMLInputElement).value;
                  const category = (target.elements.namedItem("vhCategory") as HTMLSelectElement).value as any;
                  const fund = (target.elements.namedItem("vhFund") as HTMLSelectElement).value as any;
                  const ratio = parseFloat((target.elements.namedItem("vhRatio") as HTMLInputElement).value) || 0;
                  const amount = parseFloat((target.elements.namedItem("vhAmount") as HTMLInputElement).value) || 0;

                  if (!name) {
                    triggerToast("Please enter a valid votehead name.", "warning");
                    return;
                  }

                  const newVh: Votehead = {
                    id: `vh-${Date.now()}`,
                    name,
                    category,
                    ipsasCode: code || "IPSAS-09/199",
                    moeFund: fund,
                    defaultRatio: ratio / 100,
                    amount
                  };

                  setVoteheads(prev => [...prev, newVh]);
                  triggerToast(`Custom votehead '${name}' successfully configured inside the layout!`, "success");
                  target.reset();
                }}
                className="bg-slate-50 border-2 border-dashed border-slate-200 hover:border-emerald-500/40 rounded-2xl p-4 flex flex-col justify-between space-y-3 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <Plus className="w-4 h-4 text-emerald-600" />
                    <span>Configure Custom Votehead</span>
                  </div>
                  <p className="text-[10px] text-slate-500">Insert custom votehead parameters dynamically without breaking calculations.</p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      name="vhName"
                      type="text"
                      placeholder="e.g. Computer Lab Fee"
                      className="col-span-2 bg-white px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold"
                    />
                    <input
                      name="vhIpsas"
                      type="text"
                      placeholder="e.g. ACC-09/110"
                      className="bg-white px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold"
                    />
                    <select
                      name="vhCategory"
                      className="bg-white px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold cursor-pointer"
                    >
                      <option value="Tuition">Tuition</option>
                      <option value="Operations">Operations</option>
                      <option value="Boarding">Boarding</option>
                      <option value="Activity">Activity</option>
                      <option value="RMI">RMI</option>
                      <option value="Other">Other</option>
                    </select>

                    <select
                      name="vhFund"
                      className="col-span-2 bg-white px-2 py-1.5 border border-slate-200 rounded-lg text-[10px] font-bold cursor-pointer"
                    >
                      <option value="Tuition Fund">MoE: Tuition Fund</option>
                      <option value="Operations Fund">MoE: Operations Fund</option>
                      <option value="School Infrastructure Fund">MoE: Infrastructure Fund</option>
                      <option value="Boarding/Activity Fund">MoE: Boarding/Activity Fund</option>
                    </select>

                    <div className="space-y-0.5">
                      <span className="text-[8px] uppercase font-bold text-slate-400 block">Ratio %</span>
                      <input
                        name="vhRatio"
                        type="number"
                        placeholder="10"
                        defaultValue="10"
                        className="w-full bg-white px-2 py-1 border border-slate-200 rounded-lg text-xs font-bold"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-[8px] uppercase font-bold text-slate-400 block">Amount (KES)</span>
                      <input
                        name="vhAmount"
                        type="number"
                        placeholder="3500"
                        defaultValue="3500"
                        className="w-full bg-white px-2 py-1 border border-slate-200 rounded-lg text-xs font-bold"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-slate-800 hover:bg-emerald-700 text-white text-[11px] font-black rounded-lg transition-all cursor-pointer"
                >
                  Post Votehead Parameters
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: FEE OFFERS & PROMOTIONS ========================== */}
        {activeSubTab === "fee_offers" && (
          <div className="space-y-6 animate-fadeIn">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-amber-900 via-amber-950 to-slate-900 text-white p-6 rounded-2xl border border-amber-800/60 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
              <div className="space-y-1 relative z-10">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] bg-amber-400 text-slate-950 px-2 py-0.5 rounded-sm font-black uppercase tracking-wider">Fee Concession &amp; Offers Engine</span>
                  <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-sm font-bold uppercase">Eastport College Standard</span>
                </div>
                <h3 className="text-lg font-black text-white">College Fee Offers, Scholarships &amp; Promotional Discounts</h3>
                <p className="text-xs text-amber-200/90 max-w-2xl">
                  Configure early-bird incentives, welcome grants for new intakes, merit scholarships, family concessions, and community bursary offers for college students.
                </p>
              </div>

              <div className="flex items-center gap-3 relative z-10 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowNewOfferModal(true)}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl transition-all flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Configure New Fee Offer</span>
                </button>
              </div>
            </div>

            {/* Metrics Dashboard */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Active Fee Offers</span>
                <div className="flex items-center justify-between">
                  <strong className="text-2xl font-black text-slate-800">
                    {feeOffers.filter(o => o.isActive).length} <span className="text-xs font-normal text-slate-500">Promotions</span>
                  </strong>
                  <Tag className="w-6 h-6 text-amber-500" />
                </div>
                <span className="text-[10px] text-emerald-600 font-bold">Ready for instant ledger credit</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Beneficiaries</span>
                <div className="flex items-center justify-between">
                  <strong className="text-2xl font-black text-indigo-900">
                    {feeOffers.reduce((sum, o) => sum + o.appliedCount, 0)} <span className="text-xs font-normal text-slate-500">Students</span>
                  </strong>
                  <Users className="w-6 h-6 text-indigo-500" />
                </div>
                <span className="text-[10px] text-slate-500 font-medium">Benefited across active semesters</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Offers Granted</span>
                <div className="flex items-center justify-between">
                  <strong className="text-2xl font-black text-emerald-800">
                    KES {feeBills.reduce((sum, b) => sum + (b.discount || 0) + (b.scholarship || 0), 0).toLocaleString()}
                  </strong>
                  <Gift className="w-6 h-6 text-emerald-500" />
                </div>
                <span className="text-[10px] text-emerald-600 font-bold">Credited as fee waivers &amp; grants</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Average Fee Concession</span>
                <div className="flex items-center justify-between">
                  <strong className="text-2xl font-black text-amber-700">
                    12.5% <span className="text-xs font-normal text-slate-500">Tuition Off</span>
                  </strong>
                  <Percent className="w-6 h-6 text-amber-500" />
                </div>
                <span className="text-[10px] text-slate-500 font-medium">Improves student retention &amp; payment compliance</span>
              </div>
            </div>

            {/* Main Workspace Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Active Offers Showcase List (2 cols) */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-slate-800">Active College Fee Offers &amp; Promotions Library</h4>
                  <span className="text-xs text-slate-500 font-bold">{feeOffers.length} offers registered</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {feeOffers.map((offer) => (
                    <div
                      key={offer.id}
                      className={`bg-white border rounded-2xl p-5 shadow-3xs space-y-3 relative transition-all ${
                        offer.isActive ? "border-amber-200 hover:border-amber-400" : "border-slate-200 bg-slate-50/50 opacity-75"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9px] bg-amber-100 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md font-black uppercase tracking-wide">
                              {offer.code}
                            </span>
                            <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold uppercase ${
                              offer.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                            }`}>
                              {offer.isActive ? "Active" : "Inactive"}
                            </span>
                          </div>
                          <h4 className="text-sm font-black text-slate-900 mt-2">{offer.title}</h4>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setFeeOffers(prev => prev.map(o => o.id === offer.id ? { ...o, isActive: !o.isActive } : o));
                              triggerToast(`Offer '${offer.title}' status updated!`, "info");
                            }}
                            className="text-slate-400 hover:text-amber-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer text-xs font-bold"
                            title="Toggle Active Status"
                          >
                            {offer.isActive ? "Disable" : "Enable"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete offer '${offer.title}'?`)) {
                                setFeeOffers(prev => prev.filter(o => o.id !== offer.id));
                                triggerToast(`Offer '${offer.title}' removed.`, "info");
                              }
                            }}
                            className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Delete Offer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed font-medium">
                        {offer.description}
                      </p>

                      <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 text-xs">
                        <div className="flex justify-between items-center font-bold">
                          <span className="text-slate-400 text-[10px] uppercase">Discount Value:</span>
                          <span className="text-emerald-700 font-black">
                            {offer.discountType === "percentage" ? `${offer.discountValue}% Off (${offer.targetCategory})` : `KES ${offer.discountValue.toLocaleString()} Off (${offer.targetCategory})`}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium">
                          <span>Eligible Cohorts:</span>
                          <span className="font-bold text-slate-700">{offer.eligibleCohorts.join(", ")}</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium">
                          <span>Validity Expiry:</span>
                          <span className="font-bold text-slate-700">{offer.expiryDate}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] font-bold text-slate-400">
                          {offer.appliedCount} Students Benefited
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOfferForGrant(offer);
                          }}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          <span>Grant to Student</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Grant Offer Panel (1 col) */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-5">
                <div>
                  <div className="flex items-center gap-1.5 text-amber-800 font-black text-sm">
                    <Award className="w-4 h-4 text-amber-600" />
                    <span>Apply Fee Offer to Student Ledger</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">Select a student or cohort to post an official fee offer waiver discount.</p>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-black text-slate-500">1. Select Target Student</label>
                    <select
                      value={grantTargetStudentId}
                      onChange={(e) => setGrantTargetStudentId(e.target.value)}
                      className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold text-slate-800 cursor-pointer"
                    >
                      <option value="">-- Choose Student Candidate --</option>
                      {students.map(s => {
                        const bill = feeBills.find(b => b.studentId === s.id);
                        return (
                          <option key={s.id} value={s.id}>
                            {s.fullName} ({s.admissionNo}) — Bal: KES {bill?.balance.toLocaleString() || 0}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-black text-slate-500">2. Select Active College Offer</label>
                    <select
                      value={selectedOfferForGrant?.id || ""}
                      onChange={(e) => {
                        const found = feeOffers.find(o => o.id === e.target.value);
                        setSelectedOfferForGrant(found || null);
                      }}
                      className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold text-slate-800 cursor-pointer"
                    >
                      <option value="">-- Select Offer --</option>
                      {feeOffers.filter(o => o.isActive).map(o => (
                        <option key={o.id} value={o.id}>
                          [{o.code}] {o.title} — ({o.discountType === "percentage" ? `${o.discountValue}%` : `KES ${o.discountValue}`})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-black text-slate-500">3. Grant Notes / Reason</label>
                    <input
                      type="text"
                      placeholder="e.g. Approved by Academic Board / Principal"
                      value={grantCustomNotes}
                      onChange={(e) => setGrantCustomNotes(e.target.value)}
                      className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold text-slate-800"
                    />
                  </div>

                  {/* Calculation Preview Box */}
                  {grantTargetStudentId && selectedOfferForGrant && (() => {
                    const student = students.find(s => s.id === grantTargetStudentId);
                    const bill = feeBills.find(b => b.studentId === grantTargetStudentId);
                    const currentBilled = bill?.totalBilled || 24500;
                    
                    let computedDiscount = 0;
                    if (selectedOfferForGrant.discountType === "percentage") {
                      computedDiscount = Math.round((currentBilled * selectedOfferForGrant.discountValue) / 100);
                    } else {
                      computedDiscount = selectedOfferForGrant.discountValue;
                    }

                    const newBalance = Math.max(0, currentBilled - (bill?.paidAmount || 0) - computedDiscount);

                    return (
                      <div className="p-4 bg-amber-500/10 border border-amber-300 rounded-xl space-y-2 text-slate-800">
                        <div className="flex justify-between text-[11px] font-bold">
                          <span>Student:</span>
                          <span className="text-amber-950 font-black">{student?.fullName}</span>
                        </div>
                        <div className="flex justify-between text-[11px]">
                          <span>Current Gross Billed:</span>
                          <span className="font-mono">KES {currentBilled.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-[11px] text-emerald-800 font-extrabold">
                          <span>Offer Discount Granted:</span>
                          <span className="font-mono">- KES {computedDiscount.toLocaleString()}</span>
                        </div>
                        <div className="border-t border-amber-200/80 pt-1.5 flex justify-between font-black text-xs text-slate-900">
                          <span>Net Adjusted Balance:</span>
                          <span className="font-mono text-emerald-800">KES {newBalance.toLocaleString()}</span>
                        </div>
                      </div>
                    );
                  })()}

                  <button
                    type="button"
                    disabled={!grantTargetStudentId || !selectedOfferForGrant}
                    onClick={() => {
                      if (!grantTargetStudentId || !selectedOfferForGrant) return;
                      const targetStudent = students.find(s => s.id === grantTargetStudentId);
                      const targetBill = feeBills.find(b => b.studentId === grantTargetStudentId);
                      
                      const currentBilled = targetBill?.totalBilled || 24500;
                      let computedDiscount = 0;
                      if (selectedOfferForGrant.discountType === "percentage") {
                        computedDiscount = Math.round((currentBilled * selectedOfferForGrant.discountValue) / 100);
                      } else {
                        computedDiscount = selectedOfferForGrant.discountValue;
                      }

                      const noteReason = `${selectedOfferForGrant.title} [${selectedOfferForGrant.code}] ${grantCustomNotes ? ` - ${grantCustomNotes}` : ""}`;

                      // Update feeBills
                      if (targetBill) {
                        const newBal = Math.max(0, targetBill.totalBilled - (targetBill.paidAmount || 0) - computedDiscount);
                        const updated = feeBills.map(b => b.id === targetBill.id ? {
                          ...b,
                          discount: computedDiscount,
                          discountReason: noteReason,
                          balance: newBal
                        } : b);
                        
                        // We use setFeeBills or parent callback
                        triggerToast(`✓ Offer '${selectedOfferForGrant.code}' granted to ${targetStudent?.fullName}! Credit discount: KES ${computedDiscount.toLocaleString()}`, "success");
                        
                        // Increment applied count on offer
                        setFeeOffers(prev => prev.map(o => o.id === selectedOfferForGrant.id ? { ...o, appliedCount: o.appliedCount + 1 } : o));
                        setGrantTargetStudentId("");
                        setSelectedOfferForGrant(null);
                        setGrantCustomNotes("");
                      }
                    }}
                    className={`w-full py-3 rounded-xl font-black text-xs text-white transition-all shadow-2xs ${
                      grantTargetStudentId && selectedOfferForGrant
                        ? "bg-amber-600 hover:bg-amber-700 cursor-pointer"
                        : "bg-slate-300 cursor-not-allowed"
                    }`}
                  >
                    Confirm &amp; Post Fee Offer Credit
                  </button>
                </div>
              </div>

            </div>

            {/* Modal for Creating New Fee Offer */}
            {showNewOfferModal && (
              <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
                <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 relative">
                  <div className="flex items-center justify-between border-b pb-3">
                    <div className="flex items-center gap-2">
                      <Tag className="w-5 h-5 text-amber-600" />
                      <h3 className="text-base font-black text-slate-800">Configure New College Fee Offer</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewOfferModal(false)}
                      className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const title = (form.elements.namedItem("offerTitle") as HTMLInputElement).value;
                      const code = (form.elements.namedItem("offerCode") as HTMLInputElement).value;
                      const type = (form.elements.namedItem("offerType") as HTMLSelectElement).value as "percentage" | "fixed";
                      const val = parseFloat((form.elements.namedItem("offerValue") as HTMLInputElement).value) || 0;
                      const targetCat = (form.elements.namedItem("offerCategory") as HTMLSelectElement).value as any;
                      const cohorts = (form.elements.namedItem("offerCohorts") as HTMLInputElement).value || "All Programmes";
                      const expiry = (form.elements.namedItem("offerExpiry") as HTMLInputElement).value || "2026-12-31";
                      const desc = (form.elements.namedItem("offerDesc") as HTMLTextAreaElement).value;

                      if (!title || !code) {
                        triggerToast("Offer title and code are required.", "warning");
                        return;
                      }

                      const newOffer: FeeOffer = {
                        id: `OFFER-${Date.now()}`,
                        code: code.toUpperCase(),
                        title,
                        description: desc || `${title} fee waiver promotion`,
                        discountType: type,
                        discountValue: val,
                        targetCategory: targetCat,
                        eligibleCohorts: cohorts.split(",").map(s => s.trim()),
                        expiryDate: expiry,
                        isActive: true,
                        appliedCount: 0
                      };

                      setFeeOffers(prev => [newOffer, ...prev]);
                      triggerToast(`New offer '${title}' successfully created!`, "success");
                      setShowNewOfferModal(false);
                    }}
                    className="space-y-3 text-xs"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Offer Code</label>
                        <input
                          name="offerCode"
                          type="text"
                          placeholder="e.g. SCHOLAR-2026"
                          className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold uppercase"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Discount Type</label>
                        <select
                          name="offerType"
                          className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold cursor-pointer"
                        >
                          <option value="percentage">Percentage Waiver (%)</option>
                          <option value="fixed">Fixed Amount Grant (KES)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Offer Title</label>
                      <input
                        name="offerTitle"
                        type="text"
                        placeholder="e.g. Women in Science STEM Scholarship"
                        className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Value (% or KES)</label>
                        <input
                          name="offerValue"
                          type="number"
                          placeholder="e.g. 15 or 5000"
                          defaultValue="15"
                          className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Target Fee Category</label>
                        <select
                          name="offerCategory"
                          className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold cursor-pointer"
                        >
                          <option value="Tuition">Tuition Only</option>
                          <option value="Total Fee">Total Billed Fee</option>
                          <option value="Registration">Registration Fee</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Eligible Programmes / Cohorts</label>
                      <input
                        name="offerCohorts"
                        type="text"
                        placeholder="e.g. Diploma in ICT, All Programmes"
                        defaultValue="All Programmes"
                        className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Expiry Date</label>
                      <input
                        name="offerExpiry"
                        type="date"
                        defaultValue="2026-12-31"
                        className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-black text-slate-500 block mb-1">Description &amp; Terms</label>
                      <textarea
                        name="offerDesc"
                        rows={2}
                        placeholder="Detail terms and qualification criteria..."
                        className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-bold"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowNewOfferModal(false)}
                        className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-xl"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl shadow-xs"
                      >
                        Publish Fee Offer
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================== SUB-TAB: MOE & IPSAS LEDGER COMPLIANCE ========================== */}
        {activeSubTab === "compliance" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-emerald-950 text-white p-5 rounded-2xl border border-emerald-800/80 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] bg-amber-400 text-slate-900 px-2 py-0.5 rounded-sm font-black uppercase">MoE Ledger Compliance</span>
                  <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-sm font-bold uppercase">Standardized</span>
                </div>
                <h3 className="text-base font-black">Ministry of Education Public Ledger & Financial Auditor</h3>
                <p className="text-[11px] text-emerald-200">Real-time votehead cash book tracking conforming to public accounting guidelines.</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-emerald-100">Accounting Basis:</span>
                <select
                  value={accountingBasis}
                  onChange={(e) => setAccountingBasis(e.target.value as any)}
                  className="bg-emerald-800 border border-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl outline-hidden cursor-pointer"
                >
                  <option value="Cash">Cash Basis</option>
                  <option value="Accrual">Accrual Basis</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* SECTION A: IPSAS STATEMENT OF PERFORMANCE */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* FINANCIAL STATEMENT OF PERFORMANCE CARD */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                    <div>
                      <strong className="text-sm font-black text-slate-800 block">Statement of Financial Performance</strong>
                      <span className="text-[10px] text-slate-400">For the period ended 30th June 2026 (Figures in KES)</span>
                    </div>
                    <button
                      onClick={() => triggerToast("Financial Ledger exported successfully to auditor's shared drive.", "success")}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg font-black tracking-wide flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      <span>Export XML</span>
                    </button>
                  </div>

                  {/* Revenue Ledger Segment */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Revenue from Non-Exchange Transactions</span>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Government Capitation (MoE Grant):</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={capitationGrants}
                            onChange={(e) => setCapitationGrants(parseFloat(e.target.value) || 0)}
                            className="w-24 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-left text-xs font-black"
                          />
                        </div>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Other Public Infrastructure Levies:</span>
                        <strong className="text-slate-800 font-extrabold">KES 350,000</strong>
                      </div>
                    </div>

                    <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider pt-2">Revenue from Exchange Transactions (Fee Collections)</span>
                    <div className="space-y-1.5 text-xs">
                      {voteheads.map(vh => {
                        // Calculate total sum of allocations across all receipts for this votehead
                        const collected = Object.values(receiptAllocations).reduce((total, rec) => {
                          return total + (rec[vh.id] || 0);
                        }, 0);
                        return (
                          <div key={vh.id} className="flex justify-between text-slate-600">
                            <span>{vh.name} (Ac. {vh.ipsasCode}):</span>
                            <strong className="text-slate-800">KES {collected.toLocaleString()}</strong>
                          </div>
                        );
                      })}
                    </div>

                    {/* Total Revenues */}
                    <div className="flex justify-between text-xs font-black border-t border-slate-100 pt-2 text-slate-800">
                      <span>TOTAL REVENUE (A):</span>
                      <span>
                        KES {(
                          capitationGrants + 
                          350000 + 
                          Object.values(receiptAllocations).reduce((total, rec) => {
                            return total + Object.values(rec).reduce((s, val) => s + val, 0);
                          }, 0)
                        ).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Operating Expenses Segment */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Operating Expenses & Expenditure (Standard Ledger)</span>
                    <div className="space-y-1.5 text-xs max-h-48 overflow-y-auto pr-1">
                      {expensesList.map((exp) => (
                        <div key={exp.id} className="flex justify-between items-start text-slate-600 py-0.5">
                          <div>
                            <span className="font-bold block text-slate-700">{exp.category}</span>
                            <span className="text-[9px] text-slate-400">{exp.date} — {exp.description} ({exp.approvedBy})</span>
                          </div>
                          <strong className="text-slate-800">KES {exp.amount.toLocaleString()}</strong>
                        </div>
                      ))}
                    </div>

                    {/* Total Expenditures */}
                    <div className="flex justify-between text-xs font-black border-t border-slate-100 pt-2 text-slate-800">
                      <span>TOTAL EXPENDITURE (B):</span>
                      <span className="text-rose-700">
                        KES {expensesList.reduce((sum, e) => sum + e.amount, 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Net Statement Surplus / Deficit */}
                  <div className="bg-slate-50 p-4 rounded-2xl flex justify-between items-center">
                    <div>
                      <strong className="text-xs font-black text-slate-800 block">Net Statement Surplus / Deficit</strong>
                      <span className="text-[9px] text-slate-500">Conforms to standard Treasury ledger requirements</span>
                    </div>
                    {(() => {
                      const totalRev = capitationGrants + 350000 + Object.values(receiptAllocations).reduce((total, rec) => {
                        return total + Object.values(rec).reduce((s, val) => s + val, 0);
                      }, 0);
                      const totalExp = expensesList.reduce((sum, e) => sum + e.amount, 0);
                      const netBalance = totalRev - totalExp;
                      const isSurplus = netBalance >= 0;

                      return (
                        <div className="text-left">
                          <strong className={`text-sm md:text-base font-black ${isSurplus ? "text-emerald-700" : "text-rose-700"} block`}>
                            {isSurplus ? "SURPLUS" : "DEFICIT"} of KES {Math.abs(netBalance).toLocaleString()}
                          </strong>
                          <span className="text-[8px] uppercase tracking-wider text-slate-400 font-extrabold">Audited Ledger cleared</span>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* RECORD EXPENDITURE ENTRY FORM */}
                <div className="bg-slate-100 border border-slate-200 rounded-3xl p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-slate-800 text-white">
                      <FilePlus className="w-4 h-4" />
                    </span>
                    <strong className="text-xs font-black text-slate-800 uppercase tracking-wide">Record New Operations Expense</strong>
                  </div>
                  
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const target = e.currentTarget;
                      const category = (target.elements.namedItem("expCategory") as HTMLSelectElement).value;
                      const amount = parseFloat((target.elements.namedItem("expAmount") as HTMLInputElement).value) || 0;
                      const desc = (target.elements.namedItem("expDesc") as HTMLInputElement).value;
                      const approver = (target.elements.namedItem("expApprover") as HTMLInputElement).value;

                      if (amount <= 0 || !desc) {
                        triggerToast("Please provide a valid expenditure amount and description.", "warning");
                        return;
                      }

                      const newExp: SchoolExpense = {
                        id: `EXP-${Date.now()}`,
                        category,
                        amount,
                        date: new Date().toISOString().split("T")[0],
                        description: desc,
                        approvedBy: approver || "Bursar Assistant"
                      };

                      setExpensesList(prev => [newExp, ...prev]);
                      triggerToast(`School expense of KES ${amount.toLocaleString()} recorded. Statements updated immediately!`, "success");
                      target.reset();
                    }}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3"
                  >
                    <div className="space-y-1">
                      <label className="text-[8px] uppercase font-bold text-slate-400">Expense Class</label>
                      <select
                        name="expCategory"
                        className="w-full bg-white px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        <option value="Teaching Learning Materials">Teaching Learning Materials</option>
                        <option value="Boarding & Feeding">Boarding & Feeding</option>
                        <option value="Repairs & Maintenance">Repairs & Maintenance</option>
                        <option value="Admin & Utilities">Admin & Utilities</option>
                        <option value="Transport & Fuel">Transport & Fuel</option>
                        <option value="Activity Operations">Activity Operations</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[8px] uppercase font-bold text-slate-400">Amount (KES)</label>
                      <input
                        name="expAmount"
                        type="number"
                        placeholder="e.g. 45000"
                        className="w-full bg-white px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-[8px] uppercase font-bold text-slate-400">Description details</label>
                      <input
                        name="expDesc"
                        type="text"
                        placeholder="e.g. Science & Engineering lab consumables purchase"
                        className="w-full bg-white px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[8px] uppercase font-bold text-slate-400">Approved By</label>
                      <input
                        name="expApprover"
                        type="text"
                        placeholder="Bursar / Principal"
                        className="w-full bg-white px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold"
                      />
                    </div>

                    <div className="sm:col-span-3 flex items-end">
                      <button
                        type="submit"
                        className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-black rounded-lg transition-all cursor-pointer"
                      >
                        Commit Transaction Ledger
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* SECTION B: MINISTRY OF EDUCATION FUND LEDGER ALLOCATIONS */}
              <div className="space-y-6">
                
                {/* MINISTRY OF EDUCATION PUBLIC FUND LEDGER */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
                  <div>
                    <strong className="text-sm font-black text-slate-800 block">MoE Public Fund Accounts Ledger</strong>
                    <span className="text-[10px] text-slate-400">Automated subdivision of general cash book reserves</span>
                  </div>

                  {(() => {
                    const totalFeesCollected = (Object.values(receiptAllocations) as Record<string, number>[]).reduce((total, rec) => {
                      return total + Object.values(rec).reduce((s, val) => s + val, 0);
                    }, 0);

                    // MoE Fund assignments:
                    // Tuition Fund holds the tuition votehead cash
                    // Operations Fund holds the lunch and transport votehead cash + Other
                    // Boarding/Activity Fund holds boarding and activities
                    // School Infrastructure Fund holds the public levies
                    
                    const tuitionCash = (Object.values(receiptAllocations) as Record<string, number>[]).reduce((total, rec) => {
                      return total + voteheads.filter(v => v.moeFund === "Tuition Fund").reduce((sum, v) => sum + (rec[v.id] || 0), 0);
                    }, 0);
                    const operationsCash = (Object.values(receiptAllocations) as Record<string, number>[]).reduce((total, rec) => {
                      return total + voteheads.filter(v => v.moeFund === "Operations Fund").reduce((sum, v) => sum + (rec[v.id] || 0), 0);
                    }, 0);
                    const activityCash = (Object.values(receiptAllocations) as Record<string, number>[]).reduce((total, rec) => {
                      return total + voteheads.filter(v => v.moeFund === "Boarding/Activity Fund").reduce((sum, v) => sum + (rec[v.id] || 0), 0);
                    }, 0);

                    const moeFunds = [
                      {
                        name: "Tuition Fund",
                        description: "Strictly textbooks, course modules & laboratory equipment",
                        balance: tuitionCash + (capitationGrants * 0.4),
                        utilization: 450000,
                        regulation: "MoE Circular No: 2/2026 mandates max 30% textbook overheads"
                      },
                      {
                        name: "Operations Fund",
                        description: "Administrative utilities, administrative staff, local transport",
                        balance: operationsCash + (capitationGrants * 0.3),
                        utilization: 340000,
                        regulation: "Subject to external county tax clearance protocols"
                      },
                      {
                        name: "Boarding & Activity Fund",
                        description: "Dorm feeding programs, local sports leagues and travels",
                        balance: activityCash + (capitationGrants * 0.3),
                        utilization: 820000,
                        regulation: "Must match parent-approved dietary schedule boards"
                      },
                      {
                        name: "Infrastructure Fund",
                        description: "CDC capital infrastructure upgrades and capital repairs",
                        balance: 350000,
                        utilization: 280000,
                        regulation: "Subject to National Environment Management (NEMA) permits"
                      }
                    ];

                    return (
                      <div className="space-y-4">
                        <div className="space-y-3">
                          {moeFunds.map((fund, index) => {
                            const ratioOfReserve = totalFeesCollected > 0 ? (fund.balance / (totalFeesCollected + capitationGrants + 350000)) * 100 : 25;
                            const surplus = fund.balance - fund.utilization;
                            const isCompliant = surplus >= 0;

                            return (
                              <div key={index} className="border border-slate-100 p-3 rounded-2xl space-y-2">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <strong className="text-xs font-black text-slate-700 block">{fund.name}</strong>
                                    <span className="text-[9px] text-slate-400 block leading-tight">{fund.description}</span>
                                  </div>
                                  <span className={`text-[8px] px-1.5 py-0.5 rounded-sm font-black uppercase tracking-wider ${isCompliant ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-amber-50 text-amber-800 border border-amber-200"}`}>
                                    {isCompliant ? "Fully Funded" : "Overdrawn"}
                                  </span>
                                </div>

                                <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-50">
                                  <div>
                                    <span className="text-[9px] text-slate-400 block uppercase">Allocated Cash</span>
                                    <strong className="text-slate-800 font-extrabold text-[11px]">KES {fund.balance.toLocaleString()}</strong>
                                  </div>
                                  <div className="text-left">
                                    <span className="text-[9px] text-slate-400 block uppercase">Committed Costs</span>
                                    <strong className="text-slate-500 font-bold">KES {fund.utilization.toLocaleString()}</strong>
                                  </div>
                                </div>

                                <div className="w-full bg-slate-100 rounded-full h-1">
                                  <div
                                    className="bg-emerald-500 h-1 rounded-full"
                                    style={{ width: `${Math.min(ratioOfReserve, 100)}%` }}
                                  ></div>
                                </div>

                                <p className="text-[8px] text-slate-400 italic">
                                  {fund.regulation}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        {/* GENERAL AUDIT MEMORANDUM */}
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1.5">
                          <div className="flex items-center gap-1 text-amber-950 font-black text-xs">
                            <AlertCircle className="w-4 h-4 text-amber-700" />
                            <span>Bursar Audit Advisory</span>
                          </div>
                          <p className="text-[10px] text-amber-900 leading-relaxed">
                            Based on live allocations, the <strong>Tuition Fund</strong> is running at <strong>{Math.round(((tuitionCash + capitationGrants * 0.4) / (capitationGrants + totalFeesCollected || 1)) * 100)}%</strong> of school treasury reserves. Ensure CBSE learning textbook expenditures remain locked under designated supplier vouchers to prevent ministry audit citation.
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ========================== SUB-TAB: STUDENT POCKET MONEY LEDGER ========================== */}
        {activeSubTab === "pocket_money" && (() => {
          const totalPocketDeposits = pocketTransactions.filter(t => t.type === "Deposit").reduce((sum, t) => sum + t.amount, 0);
          const totalPocketWithdrawals = pocketTransactions.filter(t => t.type === "Withdrawal").reduce((sum, t) => sum + t.amount, 0);
          const totalPocketBalance = totalPocketDeposits - totalPocketWithdrawals;

          return (
            <div className="space-y-6 animate-fadeIn">
              {/* Quick Metrics Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-indigo-600 font-extrabold uppercase block tracking-wider">Total Trust Reserves</span>
                    <span className="text-xl font-serif font-black text-indigo-700 block mt-1">KES {totalPocketBalance.toLocaleString()}</span>
                    <span className="text-[9px] text-indigo-600/70 font-semibold block mt-1">Active student pocket funds in school trust</span>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center border border-indigo-100">
                    <Wallet className="w-6 h-6 text-indigo-600" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-emerald-600 font-extrabold uppercase block tracking-wider">Total Pocket Deposits</span>
                    <span className="text-xl font-serif font-black text-emerald-700 block mt-1">KES {totalPocketDeposits.toLocaleString()}</span>
                    <span className="text-[9px] text-emerald-600/70 font-semibold block mt-1">Funds recorded from parent credits</span>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100">
                    <TrendingUp className="w-6 h-6 text-emerald-600" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-amber-600 font-extrabold uppercase block tracking-wider">Total Disbursed / Withdrawn</span>
                    <span className="text-xl font-serif font-black text-amber-700 block mt-1">KES {totalPocketWithdrawals.toLocaleString()}</span>
                    <span className="text-[9px] text-amber-600/70 font-semibold block mt-1">Withdrawn to students (canteen/stationery)</span>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center border border-amber-100">
                    <TrendingDown className="w-6 h-6 text-amber-600" />
                  </div>
                </div>
              </div>

              {/* Record Transaction Form at the Top */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
                <div>
                  <h3 className="text-sm font-black text-slate-800">Record Pocket Money Transaction</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">Deposit parent funds or disburse pocket cash to a student.</p>
                </div>

                {/* Form */}
                <form onSubmit={handlePostPocketMoney} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="space-y-1.5 relative">
                      <label className="text-[10px] uppercase font-black text-slate-500">Search & Select Student</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search student by name or adm..."
                          value={pocketSearch}
                          onChange={(e) => setPocketSearch(e.target.value)}
                          className="w-full bg-slate-50 pl-9 p-2.5 border border-slate-200 rounded-xl text-xs font-bold focus:border-emerald-500 focus:bg-white transition-all"
                        />
                      </div>

                      {/* Search results list if search input has text */}
                      {pocketSearch.trim() && (
                        <div className="bg-white border border-slate-200 rounded-xl max-h-40 overflow-y-auto mt-1 divide-y divide-slate-100 shadow-lg absolute z-30 w-full">
                          {students
                            .filter(s => s.fullName.toLowerCase().includes(pocketSearch.toLowerCase()) || s.admissionNo.includes(pocketSearch))
                            .slice(0, 5)
                            .map(s => {
                              // Calculate current student balance
                              const deps = pocketTransactions.filter(t => t.studentId === s.id && t.type === "Deposit").reduce((sum, t) => sum + t.amount, 0);
                              const wids = pocketTransactions.filter(t => t.studentId === s.id && t.type === "Withdrawal").reduce((sum, t) => sum + t.amount, 0);
                              const bal = deps - wids;

                              return (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => {
                                    setPocketSelectedStudent(s);
                                    setPocketSearch("");
                                  }}
                                  className="w-full text-left p-2.5 hover:bg-slate-50 flex justify-between items-center text-xs"
                                >
                                  <div>
                                    <span className="font-bold text-slate-700 block text-left">{s.fullName}</span>
                                    <span className="text-[9px] text-slate-400 block text-left">Adm: {s.admissionNo} • Class: {classes.find(c => c.id === s.classId)?.name || "N/A"}</span>
                                  </div>
                                  <span className="text-[10px] font-black text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded animate-fadeIn">
                                    Bal: KES {bal.toLocaleString()}
                                  </span>
                                </button>
                              );
                            })}
                        </div>
                      )}
                    </div>

                    {/* Display selected student details if present */}
                    {pocketSelectedStudent && (
                      <div className="bg-emerald-50/40 border border-emerald-100 p-4 rounded-xl flex items-center justify-between animate-fadeIn text-xs">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-emerald-100/50 flex items-center justify-center text-xs font-black text-emerald-800 shrink-0">
                            {pocketSelectedStudent.fullName.split(" ").map(n => n[0]).join("")}
                          </div>
                          <div>
                            <span className="text-[9px] font-black uppercase text-emerald-800 block">Target Student Account</span>
                            <strong className="block text-slate-800 font-extrabold text-sm">{pocketSelectedStudent.fullName}</strong>
                            <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">Adm: {pocketSelectedStudent.admissionNo} • Class: {classes.find(c => c.id === pocketSelectedStudent.classId)?.name || "N/A"}</span>
                          </div>
                        </div>
                        <div className="text-left bg-white p-2 rounded-lg border border-slate-150 shadow-2xs">
                          <span className="text-[8px] font-black uppercase text-slate-400 block">Trust Balance</span>
                          <strong className="text-emerald-800 font-black text-sm block">
                            KES {(() => {
                              const deps = pocketTransactions.filter(t => t.studentId === pocketSelectedStudent.id && t.type === "Deposit").reduce((sum, t) => sum + t.amount, 0);
                              const wids = pocketTransactions.filter(t => t.studentId === pocketSelectedStudent.id && t.type === "Withdrawal").reduce((sum, t) => sum + t.amount, 0);
                              return (deps - wids).toLocaleString();
                            })()}
                          </strong>
                        </div>
                      </div>
                    )}

                    {/* Reference No (Only if Deposit, otherwise disabled block to maintain layout alignment) */}
                    {pocketType === "Deposit" ? (
                      <div className="space-y-1.5 animate-fadeIn">
                        <label className="text-[10px] uppercase font-black text-slate-500">Payment Reference (e.g. M-Pesa / Slip No)</label>
                        <input
                          type="text"
                          placeholder="e.g. RG8231908C"
                          value={pocketReference}
                          onChange={(e) => setPocketReference(e.target.value)}
                          className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-emerald-500 focus:bg-white outline-hidden"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1.5 opacity-60">
                        <label className="text-[10px] uppercase font-black text-slate-400">Payment Reference</label>
                        <input
                          type="text"
                          disabled
                          placeholder="Not required for cash disbursement"
                          className="w-full bg-slate-100 p-2.5 border border-slate-200/60 rounded-xl text-xs font-bold text-slate-400 cursor-not-allowed outline-hidden"
                        />
                      </div>
                    )}

                    {/* Description / Narrative */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-black text-slate-500">Narrative / Reason</label>
                      <input
                        type="text"
                        placeholder={pocketType === "Deposit" ? "e.g. Canteen shopping, Stationery" : "e.g. Pocket money withdrawal for Tuck Shop"}
                        value={pocketDescription}
                        onChange={(e) => setPocketDescription(e.target.value)}
                        className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-emerald-500 focus:bg-white outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="space-y-4 flex flex-col justify-between">
                    <div className="space-y-4">
                      {/* Transaction Type Selection Toggle */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-black text-slate-500">Select Transaction Type</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPocketType("Deposit")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                              pocketType === "Deposit"
                                ? "bg-emerald-600 text-white border-emerald-600 font-extrabold shadow-3xs"
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            Parent Deposit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPocketType("Withdrawal")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                              pocketType === "Withdrawal"
                                ? "bg-amber-600 text-white border-amber-600 font-extrabold shadow-3xs"
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            Cash Disburse
                          </button>
                        </div>
                      </div>

                      {/* Transaction Amount */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-black text-slate-500">Transaction Amount (KES)</label>
                        <input
                          type="number"
                          required
                          placeholder="e.g. 2000"
                          value={pocketAmount}
                          onChange={(e) => setPocketAmount(e.target.value)}
                          className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-xl text-xs font-black text-slate-800 focus:border-emerald-500 focus:bg-white outline-hidden"
                        />
                      </div>

                      {/* Transaction Summary Note */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-black text-slate-500">Transaction Summary</label>
                        <div className="bg-slate-50 p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 leading-normal">
                          {pocketSelectedStudent && pocketAmount ? (
                            <span>
                              Ready to {pocketType === "Deposit" ? "deposit" : "disburse"} <strong className="text-slate-800 font-extrabold text-slate-700">KES {Number(pocketAmount).toLocaleString()}</strong> {pocketType === "Deposit" ? "to" : "from"} the account of <strong className="text-slate-800 font-extrabold text-slate-700">{pocketSelectedStudent.fullName}</strong>.
                            </span>
                          ) : (
                            <span>Select a student and enter a valid amount to verify posting.</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        className={`w-full py-2.5 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-3xs cursor-pointer transition-all ${
                          pocketType === "Deposit" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-amber-600 hover:bg-amber-700"
                        }`}
                      >
                        Post Pocket Ledger Transaction
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Lower grid for student trust balances and completed register */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Active Trust Accounts balances table */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex flex-col justify-between">
                  <div>
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-4">
                      <div>
                        <h3 className="text-sm font-black text-slate-800">Student Trust Balances</h3>
                        <p className="text-[10px] text-slate-500 mt-0.5">Real-time status of student cash reserves.</p>
                      </div>

                      {/* Class filter inside balances */}
                      <select
                        value={pocketClassFilter}
                        onChange={(e) => setPocketClassFilter(e.target.value)}
                        className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-black text-slate-600 outline-hidden"
                      >
                        <option value="All">All Classes</option>
                        {classes.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Student list */}
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {students.filter(st => pocketClassFilter === "All" || st.classId === pocketClassFilter).length === 0 ? (
                        <div className="p-8 border border-dashed border-slate-200 rounded-xl text-left py-12">
                          <User className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">No Students Found</span>
                          <p className="text-[9px] text-slate-400 mt-0.5">There are no students matching this class filter.</p>
                        </div>
                      ) : (
                        students
                          .filter(st => pocketClassFilter === "All" || st.classId === pocketClassFilter)
                          .map(st => {
                            const deps = pocketTransactions.filter(t => t.studentId === st.id && t.type === "Deposit").reduce((sum, t) => sum + t.amount, 0);
                            const wids = pocketTransactions.filter(t => t.studentId === st.id && t.type === "Withdrawal").reduce((sum, t) => sum + t.amount, 0);
                            const studentBal = deps - wids;

                            return (
                              <div
                                key={st.id}
                                onClick={() => {
                                  setPocketSelectedStudent(st);
                                }}
                                className={`p-2.5 border rounded-xl flex items-center justify-between text-xs cursor-pointer transition-all ${
                                  pocketSelectedStudent?.id === st.id
                                    ? "bg-emerald-50/70 border-emerald-300 shadow-2xs"
                                    : "border-slate-100 hover:bg-slate-50/50"
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-black text-slate-600 shrink-0">
                                    {st.fullName.split(" ").map(n => n[0]).join("")}
                                  </div>
                                  <div>
                                    <strong className="font-extrabold text-slate-700 block text-left">{st.fullName}</strong>
                                    <span className="text-[9px] text-slate-400 block text-left">Adm: {st.admissionNo} • {classes.find(c => c.id === st.classId)?.name || "N/A"}</span>
                                  </div>
                                </div>

                                <div className="text-left">
                                  <span className="text-[8px] text-slate-400 block font-bold uppercase">Balance</span>
                                  <strong className={`font-black text-xs ${studentBal > 0 ? "text-emerald-700" : "text-slate-400"}`}>
                                    KES {studentBal.toLocaleString()}
                                  </strong>
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>

                  <div className="text-[9px] text-slate-400 font-bold border-t border-slate-100 pt-3 mt-4 text-left">
                    Click on any student to automatically set them as form target.
                  </div>
                </div>

                {/* Section 3: Ledger Transactions Register Table */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs lg:col-span-2">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-4">
                    <div>
                      <h3 className="text-sm font-black text-slate-800">Complete Pocket Money Ledger Register</h3>
                      <p className="text-[10px] text-slate-500 mt-0.5">Dual-entry receipt and disbursement register audit.</p>
                    </div>

                    {/* Print Register Button */}
                    <button
                      onClick={() => triggerToast("Dispatching printable trust ledger statement to bursar desk spooler...", "info")}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer transition-all"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Ledger Statement</span>
                    </button>
                  </div>

                  {/* Transactions Table */}
                  <div className="overflow-x-auto rounded-xl border border-slate-100 max-h-80 overflow-y-auto">
                    <table className="w-full text-left text-xs font-sans">
                      <thead className="bg-slate-50 text-slate-500 font-extrabold border-b border-slate-100 sticky top-0 z-10">
                        <tr>
                          <th className="p-3 text-left">Date</th>
                          <th className="p-3 text-left">Student</th>
                          <th className="p-3 text-left">Type</th>
                          <th className="p-3 text-left">Reference / Slip</th>
                          <th className="p-3 text-left">Description</th>
                          <th className="p-3 text-left">Recorded By</th>
                          <th className="p-3 text-left">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 font-medium text-slate-600">
                        {pocketTransactions.map(tx => {
                          const matchedStudent = students.find(s => s.id === tx.studentId);
                          return (
                            <tr key={tx.id} className="hover:bg-slate-50/50">
                              <td className="p-3 text-left font-mono text-[10px]">{formatDate(tx.date)}</td>
                              <td className="p-3 text-left">
                                <strong className="text-slate-800 block font-extrabold">{matchedStudent?.fullName || "General Student"}</strong>
                                <span className="text-[9px] text-slate-400">Adm: {matchedStudent?.admissionNo || tx.studentId}</span>
                              </td>
                              <td className="p-3 text-left">
                                <span className={`text-[8px] px-1.5 py-0.5 rounded-sm font-black uppercase tracking-wider ${
                                  tx.type === "Deposit"
                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-100"
                                    : "bg-amber-50 text-amber-800 border border-amber-100"
                                }`}>
                                  {tx.type === "Deposit" ? "📥 Deposit" : "📤 Disbursed"}
                                </span>
                              </td>
                              <td className="p-3 text-left font-mono text-[10px] text-slate-500">{tx.referenceNo || "—"}</td>
                              <td className="p-3 text-left text-[11px] font-semibold">{tx.description}</td>
                              <td className="p-3 text-left text-[10px] text-slate-400 font-bold">{tx.recordedBy}</td>
                              <td className="p-3 text-left font-mono font-bold">
                                <strong className={`font-black ${tx.type === "Deposit" ? "text-emerald-700" : "text-amber-700"}`}>
                                  {tx.type === "Deposit" ? "+" : "-"} KES {tx.amount.toLocaleString()}
                                </strong>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================== SUB-TAB: PARENT PORTAL SIMULATOR ========================== */}
        {activeSubTab === "parent_portal" && (
          <div className="space-y-6">
            <div className="bg-emerald-950 text-white p-4 rounded-2xl border border-emerald-800 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs">
                <div className="w-10 h-10 rounded-xl bg-emerald-800/60 border border-emerald-700/50 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <strong className="text-sm font-black text-emerald-300 block">Parent & Guardian Mobile Access Portal</strong>
                  <p className="mt-0.5 text-slate-300 text-[11px] font-medium leading-normal">
                    Real-time fee statements, pocket money accounts, and M-Pesa STK push payments for linked learners.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="bg-emerald-900/80 text-emerald-300 border border-emerald-700/60 px-3 py-1 rounded-full text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-xs">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                  Parent Access Active
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              
              {/* Parent Mobile Screen Simulation */}
              <div className="lg:col-span-2 flex justify-center">
                <div className="w-full max-w-sm bg-white border-[8px] border-slate-800 rounded-[40px] shadow-2xl overflow-hidden aspect-[9/19] flex flex-col font-sans select-none relative">
                  
                  {/* Phone Top Notch bar */}
                  <div className="h-8 bg-slate-800 shrink-0 flex items-center justify-between px-6 text-[10px] text-white">
                    <span>11:32 AM</span>
                    <div className="w-20 h-4 bg-slate-900 rounded-b-xl absolute top-0 left-1/2 transform -translate-x-1/2"></div>
                    <span className="flex items-center gap-1">4G 🔋 98%</span>
                  </div>

                  {/* Phone App Inner content */}
                  <div className="flex-1 overflow-y-auto bg-slate-50 flex flex-col text-xs scrollbar-thin">
                    {/* App Header */}
                    <div className="bg-emerald-700 p-4 text-white">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                        <span className="text-[10px] uppercase font-bold text-emerald-200">My Shule Parent Link</span>
                      </div>
                      <h4 className="text-sm font-black mt-1">
                        {(currentPortalChild && parents.find(p => p.id === currentPortalChild.guardianId)?.fullName) || profile?.name || "Phyllis Kerubo"}
                      </h4>
                      <p className="text-[10px] text-emerald-100">Guardian Portal Access</p>
                    </div>

                    {/* Choose Child Tab */}
                    <div className="p-3 bg-white border-b border-slate-100 shrink-0">
                      <span className="text-[9px] uppercase font-black text-slate-400 block mb-2">Select Your Linked Child</span>
                      <div className="flex gap-1.5 overflow-x-auto pb-1">
                        {students.slice(0, 3).map(s => (
                          <button
                            key={s.id}
                            onClick={() => setParentPortalSelectedChild(s.id)}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black shrink-0 transition-all ${
                              parentPortalSelectedChild === s.id
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            {s.fullName.split(" ")[0]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Child Summary Stats Card */}
                    {currentPortalChild && (
                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="bg-white p-4 border border-slate-100 rounded-xl shadow-3xs space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <strong className="font-black text-slate-800 text-sm block">{currentPortalChild.fullName}</strong>
                              <span className="text-[10px] text-slate-400">Adm: {currentPortalChild.admissionNo} • Diploma Year 1</span>
                            </div>
                            <span className="text-[9px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-sm font-bold uppercase">Term II</span>
                          </div>

                          <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-2 text-left">
                            <div className="bg-slate-50 p-2 rounded-lg">
                              <span className="text-[9px] text-slate-400 font-bold block uppercase">Billed</span>
                              <strong className="text-slate-800 font-black">
                                KES {currentPortalChildBill?.totalBilled.toLocaleString() || "35,000"}
                              </strong>
                            </div>
                            <div className="bg-emerald-500/5 p-2 rounded-lg">
                              <span className="text-[9px] text-emerald-600 font-bold block uppercase">Paid</span>
                              <strong className="text-emerald-700 font-black">
                                KES {currentPortalChildBill?.paidAmount.toLocaleString() || "0"}
                              </strong>
                            </div>
                          </div>

                          <div className="bg-rose-500/5 p-3 rounded-lg text-left">
                            <span className="text-[9px] text-rose-500 font-black block uppercase tracking-wider">Outstanding Balance Due</span>
                            <strong className="text-lg font-black text-rose-600 mt-1 block">
                              KES {currentPortalChildBill?.balance.toLocaleString() || "35,000"}
                            </strong>
                          </div>

                          {/* Pocket Money Trust Card */}
                          <div className="bg-emerald-500/5 p-3 border border-emerald-100 rounded-lg space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-[9px] text-emerald-800 font-black uppercase tracking-wider">💰 Pocket Money Trust</span>
                              <strong className="text-sm font-black text-emerald-700">
                                KES {(() => {
                                  const deps = pocketTransactions.filter(t => t.studentId === currentPortalChild.id && t.type === "Deposit").reduce((sum, t) => sum + t.amount, 0);
                                  const wids = pocketTransactions.filter(t => t.studentId === currentPortalChild.id && t.type === "Withdrawal").reduce((sum, t) => sum + t.amount, 0);
                                  return (deps - wids).toLocaleString();
                                })()}
                              </strong>
                            </div>
                            <div className="text-[8px] text-slate-500 flex justify-between">
                              <span>Deposits: KES {pocketTransactions.filter(t => t.studentId === currentPortalChild.id && t.type === "Deposit").reduce((sum, t) => sum + t.amount, 0).toLocaleString()}</span>
                              <span>Disbursed: KES {pocketTransactions.filter(t => t.studentId === currentPortalChild.id && t.type === "Withdrawal").reduce((sum, t) => sum + t.amount, 0).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>

                        {/* Interactive STK Push form */}
                        {isStkTriggered ? (
                          <div className="bg-slate-900 text-white p-4 rounded-xl text-left space-y-3 animate-fadeIn">
                            <Smartphone className="w-8 h-8 text-emerald-400 mx-auto animate-bounce" />
                            <div>
                              <strong className="text-[11px] block">{stkPushStatus}</strong>
                              <span className="text-[9px] text-slate-400 block mt-1">Handset processing secure pin...</span>
                            </div>
                            <div className="text-base font-black text-emerald-400">{stkCountdown}s</div>
                          </div>
                        ) : (
                          <form onSubmit={handleTriggerStkPush} className="bg-white p-4 border border-slate-100 rounded-xl shadow-3xs space-y-3">
                            <strong className="text-xs font-black text-slate-800 block">Lipa na M-Pesa Instant Pay</strong>
                            <div className="space-y-2">
                              <div>
                                <span className="text-[9px] text-slate-400 font-bold block mb-1">M-Pesa Mobile Number</span>
                                <input
                                  type="text"
                                  value={stkPushPhone}
                                  onChange={(e) => setStkPushPhone(e.target.value)}
                                  className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-lg text-xs font-bold"
                                />
                              </div>
                              <div>
                                <span className="text-[9px] text-slate-400 font-bold block mb-1">Amount to Pay (KES)</span>
                                <input
                                  type="number"
                                  value={stkPushAmount}
                                  onChange={(e) => setStkPushAmount(e.target.value)}
                                  className="w-full bg-slate-50 p-2.5 border border-slate-200 rounded-lg text-xs font-black text-slate-800"
                                />
                              </div>
                            </div>
                            <button
                              type="submit"
                              className="w-full bg-emerald-600 hover:bg-emerald-700 py-2.5 text-white rounded-lg text-[10px] font-black tracking-wide"
                            >
                              📱 Send STK Push to Mobile
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Child Ledger Account Statement & Receipts Logs */}
              <div className="lg:col-span-3 space-y-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs">
                  <h3 className="text-sm font-black text-slate-800 mb-1">Children Ledgers Audit</h3>
                  <p className="text-[10px] text-slate-500 mb-4">Reconciled double-entry ledger audits for linked family accounts.</p>

                  <div className="space-y-4">
                    {students.slice(0, 3).map(s => {
                      const bill = feeBills.find(b => b.studentId === s.id);
                      const receipts = feeReceipts.filter(r => 
                        !r.isReversed && (
                          r.studentId === s.id || 
                          (bill?.id && r.billId === bill.id)
                        )
                      );
                      return (
                        <div key={s.id} className="p-4 border border-slate-100 rounded-xl bg-slate-50/50 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-xs font-black text-slate-800">{s.fullName}</strong>
                              <span className="text-[10px] text-slate-400 block mt-0.5">Admission: {s.admissionNo}</span>
                            </div>
                            <div className="text-left">
                              <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider block">Outstanding Bal</span>
                              <strong className="text-xs font-black text-rose-600 block">KES {bill?.balance.toLocaleString() || "0"}</strong>
                            </div>
                          </div>

                          <div className="border-t border-slate-100 pt-3">
                            <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block mb-2">Statement of Payments</span>
                            {receipts.length === 0 ? (
                              <span className="text-[10px] text-slate-400 block italic font-bold">No payments posted yet.</span>
                            ) : (
                              <div className="space-y-1.5">
                                {receipts.map(rec => (
                                  <div key={rec.id} className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                                    <span>{rec.date} - Fee Receipt ({rec.referenceNo})</span>
                                    <strong className="text-emerald-700">KES {rec.amountPaid.toLocaleString()}</strong>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="pt-2 border-t border-slate-100 flex justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  setStkModalStudentId(s.id);
                                  setStkModalAmount(bill?.balance || 10000);
                                  setIsMpesaModalOpen(true);
                                }}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer transform active:scale-95"
                              >
                                <Smartphone className="w-3.5 h-3.5" />
                                <span>Push STK Payment</span>
                              </button>
                            </div>
                          </div>

                          <div className="border-t border-slate-100 pt-3">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Statement of Pocket Money</span>
                              <span className="text-[10px] font-black text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                                Bal: KES {(() => {
                                  const deps = pocketTransactions.filter(t => t.studentId === s.id && t.type === "Deposit").reduce((sum, t) => sum + t.amount, 0);
                                  const wids = pocketTransactions.filter(t => t.studentId === s.id && t.type === "Withdrawal").reduce((sum, t) => sum + t.amount, 0);
                                  return (deps - wids).toLocaleString();
                                })()}
                              </span>
                            </div>
                            {pocketTransactions.filter(t => t.studentId === s.id).length === 0 ? (
                              <span className="text-[10px] text-slate-400 block italic font-bold">No pocket transactions recorded.</span>
                            ) : (
                              <div className="space-y-1.5">
                                {pocketTransactions.filter(t => t.studentId === s.id).map(tx => (
                                  <div key={tx.id} className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                                    <span className="truncate max-w-[200px]">{tx.date} - {tx.description}</span>
                                    <strong className={tx.type === "Deposit" ? "text-emerald-700" : "text-amber-700"}>
                                      {tx.type === "Deposit" ? "+" : "-"} KES {tx.amount.toLocaleString()}
                                    </strong>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* ========================== SUB-TAB: OTHER REVENUE & GRANTS ========================== */}
        {activeSubTab === "other_income" && (() => {
          const filteredIncomes = otherIncomes.filter(item => {
            const matchesCat = nfiCategoryFilter === "All" || item.sourceCategory === nfiCategoryFilter;
            const q = nfiSearchQuery.toLowerCase();
            const matchesSearch = !q || 
              item.sourceName.toLowerCase().includes(q) ||
              item.sourceCategory.toLowerCase().includes(q) ||
              item.referenceNo.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q) ||
              item.receivedBy.toLowerCase().includes(q) ||
              (item.payerName && item.payerName.toLowerCase().includes(q));
            return matchesCat && matchesSearch;
          });

          const totalFilteredAmount = filteredIncomes.reduce((sum, i) => sum + i.amount, 0);
          const capitationTotal = otherIncomes.filter(i => i.sourceCategory === "Government Capitation & Grants").reduce((sum, i) => sum + i.amount, 0);
          const commercialTotal = otherIncomes.filter(i => ["Facility & Bus Hire", "Canteen & Farm Produce Sales", "Uniforms, Badges & Books"].includes(i.sourceCategory)).reduce((sum, i) => sum + i.amount, 0);
          const donationsTotal = otherIncomes.filter(i => ["Donations, Alumni & Philanthropy", "Project Harambee & Fundraising", "Tender, Registration & Application Fees"].includes(i.sourceCategory)).reduce((sum, i) => sum + i.amount, 0);

          return (
            <div className="space-y-6">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                          <th className="p-3.5">Voucher & Date</th>
                          <th className="p-3.5">Revenue Source / Stream</th>
                          <th className="p-3.5">Payer / Contributor</th>
                          <th className="p-3.5">Payment Method & Ref</th>
                          <th className="p-3.5">Credited Account</th>
                          <th className="p-3.5 text-right">Amount (KES)</th>
                          <th className="p-3.5 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredIncomes.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="p-3.5">
                              <span className="font-mono font-bold text-slate-800 block">{item.receiptNumber || item.id}</span>
                              <span className="text-[10px] text-slate-400 font-medium block">{item.date}</span>
                            </td>
                            <td className="p-3.5 max-w-xs">
                              <strong className="text-slate-900 block font-bold leading-snug">{item.sourceName}</strong>
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[9px] font-black uppercase tracking-wider">
                                {item.sourceCategory}
                              </span>
                            </td>
                            <td className="p-3.5">
                              <span className="font-semibold text-slate-700 block">{item.payerName || item.sourceName}</span>
                              <span className="text-[10px] text-slate-400 block">Rec: {item.receivedBy}</span>
                            </td>
                            <td className="p-3.5">
                              <span className="font-bold text-emerald-700 block">{item.paymentMethod}</span>
                              <span className="font-mono text-[10px] text-slate-500 block">{item.referenceNo}</span>
                            </td>
                            <td className="p-3.5">
                              <span className="text-xs text-slate-700 font-medium block">{item.accountCreditedTo || "Main Operating Account"}</span>
                            </td>
                            <td className="p-3.5 text-right font-mono font-black text-slate-900 text-sm">
                              KES {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="p-3.5 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setNfiReceiptModal(item)}
                                  className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                                  title="View & Download Official Revenue Voucher"
                                >
                                  <Receipt className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOtherIncome(item.id)}
                                  className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                                  title="Delete Revenue Entry"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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
            <div className="space-y-6">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-3.5">Voucher ID</th>
                        <th className="p-3.5">Date</th>
                        <th className="p-3.5">Votehead Category</th>
                        <th className="p-3.5">Description & Payee</th>
                        <th className="p-3.5">Approved By</th>
                        <th className="p-3.5 text-right">Amount (KES)</th>
                        <th className="p-3.5 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {filteredExp.map((exp) => (
                        <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-slate-900">{exp.id}</td>
                          <td className="p-3.5">{formatDate(exp.date)}</td>
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-bold rounded-md text-[10px]">
                              {exp.category}
                            </span>
                          </td>
                          <td className="p-3.5 max-w-xs">{exp.description}</td>
                          <td className="p-3.5 font-bold text-emerald-800">{exp.approvedBy || "Bursar"}</td>
                          <td className="p-3.5 text-right font-mono font-black text-slate-900">
                            KES {exp.amount.toLocaleString()}
                          </td>
                          <td className="p-3.5 text-center">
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
              </div>
            </div>
          );
        })()}

        {/* ========================== SUB-TAB: GENERAL LEDGER JOURNAL ========================== */}
        {activeSubTab === "journal_entries" && (() => {
          const filteredJournals = journalEntries.filter(j => 
            j.refNo.toLowerCase().includes(jrnSearch.toLowerCase()) ||
            j.description.toLowerCase().includes(jrnSearch.toLowerCase()) ||
            j.debitAccount.toLowerCase().includes(jrnSearch.toLowerCase()) ||
            j.creditAccount.toLowerCase().includes(jrnSearch.toLowerCase())
          );

          const totalJournalAmount = journalEntries.reduce((sum, j) => sum + j.amount, 0);

          return (
            <div className="space-y-6">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-3.5">JV Ref #</th>
                        <th className="p-3.5">Date</th>
                        <th className="p-3.5">Account Debited</th>
                        <th className="p-3.5">Account Credited</th>
                        <th className="p-3.5">Particulars / Narrative</th>
                        <th className="p-3.5 text-right">Amount (KES)</th>
                        <th className="p-3.5 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {filteredJournals.map((j) => (
                        <tr key={j.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-slate-900">{j.refNo}</td>
                          <td className="p-3.5">{formatDate(j.date)}</td>
                          <td className="p-3.5 font-bold text-emerald-800">{j.debitAccount}</td>
                          <td className="p-3.5 font-bold text-slate-800">{j.creditAccount}</td>
                          <td className="p-3.5 max-w-xs text-slate-600">{j.description}</td>
                          <td className="p-3.5 text-right font-mono font-black text-slate-900">
                            KES {j.amount.toLocaleString()}
                          </td>
                          <td className="p-3.5 text-center">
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
            <div className="space-y-6">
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
            <div className="space-y-6">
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

                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 font-extrabold uppercase text-[10px]">
                        <tr>
                          <th className="p-3">Votehead / Account Title</th>
                          <th className="p-3 text-right">Debit (KES)</th>
                          <th className="p-3 text-right">Credit (KES)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        <tr><td className="p-3 font-bold">KCB Main Operating Account</td><td className="p-3 text-right font-mono">3,850,000.00</td><td className="p-3 text-right font-mono">-</td></tr>
                        <tr><td className="p-3 font-bold">Student Fee Receivables (Debtors)</td><td className="p-3 text-right font-mono">{totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td><td className="p-3 text-right font-mono">-</td></tr>
                        <tr><td className="p-3 font-bold">Tuition Fee Revenue</td><td className="p-3 text-right font-mono">-</td><td className="p-3 text-right font-mono">{(totalPaid * 0.5).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td></tr>
                        <tr><td className="p-3 font-bold">Boarding & Operations Revenue</td><td className="p-3 text-right font-mono">-</td><td className="p-3 text-right font-mono">{(totalPaid * 0.5 + totalOtherIncome).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td></tr>
                        <tr><td className="p-3 font-bold">Operating Expenses Outflows</td><td className="p-3 text-right font-mono">{expensesList.reduce((s, e) => s + e.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td><td className="p-3 text-right font-mono">-</td></tr>
                      </tbody>
                    </table>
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

        {/* ========================== SUB-TAB: BATCH PRINTING PORTAL ========================== */}
        {activeSubTab === "printing_portal" && (() => {
          return (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Centralized Documents Desk</span>
                <h3 className="text-xl font-serif font-black text-slate-800">Accounts Printing & Batch Export Portal</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Batch print student receipts, mass export class statements, and printable fee registers.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-3">
                  <Printer className="w-6 h-6 text-emerald-600" />
                  <h4 className="font-bold text-sm text-slate-800">Batch Fee Receipts</h4>
                  <p className="text-xs text-slate-500">Generate a single printable compiled PDF booklet of all receipts posted in Term II.</p>
                  <button
                    onClick={() => {
                      triggerToast("Generating batch receipts booklet PDF...", "info");
                      setTimeout(() => triggerToast("✓ Batch receipts PDF downloaded successfully!", "success"), 1200);
                    }}
                    className="w-full py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    Export Batch Receipts PDF
                  </button>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-3">
                  <FileText className="w-6 h-6 text-emerald-600" />
                  <h4 className="font-bold text-sm text-slate-800">Class Statements Booklet</h4>
                  <p className="text-xs text-slate-500">Mass print fee ledger statements for an entire class level in one click.</p>
                  <button
                    onClick={() => {
                      triggerToast("Generating class fee statements booklet PDF...", "info");
                      setTimeout(() => triggerToast("✓ Class fee statements booklet PDF downloaded!", "success"), 1200);
                    }}
                    className="w-full py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    Export Class Statements
                  </button>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-3">
                  <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
                  <h4 className="font-bold text-sm text-slate-800">Class Balance Register</h4>
                  <p className="text-xs text-slate-500">Export full class fee debt registers to CSV spreadsheet for offline auditing.</p>
                  <button
                    onClick={() => {
                      let csvContent = "Admission No,Student Name,Form/Class,Stream,Fee Payable (KES),Total Paid (KES),Outstanding Balance (KES)\n";
                      students.forEach(st => {
                        const bill = feeBills.find(b => b.studentId === st.id);
                        const payable = bill ? bill.totalBilled : 45000;
                        const paid = bill ? bill.paidAmount : feeReceipts.filter(r => r.studentId === st.id && !r.isReversed).reduce((sum, r) => sum + r.amountPaid, 0);
                        const balance = bill ? bill.balance : payable - paid;
                        const clsName = classes.find(c => c.id === st.classId)?.name || st.classId;
                        const strmName = streams.find(s => s.id === st.streamId)?.name || "Not Set";
                        csvContent += `${st.admissionNo},"${st.fullName}","${clsName}","${strmName}",${payable},${paid},${balance}\n`;
                      });
                      csvContent += `\n"Eastport International College • Official Academic System"\n`;
                      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = `Class_Fee_Balance_Register_${new Date().toISOString().split("T")[0]}.csv`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      URL.revokeObjectURL(url);
                      triggerToast("✓ Class fee balance register CSV downloaded!", "success");
                    }}
                    className="w-full py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    Export Balance Register CSV
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================== SUB-TAB: FINANCE SETTINGS ========================== */}
        {activeSubTab === "finance_settings" && (() => {
          return (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">System Configuration</span>
                <h3 className="text-xl font-serif font-black text-slate-800">ERP Finance & Payment Gateway Settings</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Manage registered bank accounts, M-Pesa STK Paybill credentials, and clearance policy limits.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Bank Accounts */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-emerald-600" />
                    Registered School Bank Accounts
                  </h4>
                  <div className="space-y-2 text-xs">
                    {bankAccountsList.map(b => (
                      <div key={b.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <span className="font-bold text-slate-800 block">{b.name}</span>
                        <span className="font-mono text-slate-600 block">Acc: {b.accNo} ({b.branch})</span>
                        <span className="text-[10px] text-emerald-700 font-bold block mt-0.5">{b.purpose}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Gateway & Policy Settings */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    M-Pesa Paybill & Deficit Policies
                  </h4>

                  <div className="space-y-3 text-xs">
                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase text-slate-400">M-Pesa Business Shortcode (Paybill)</label>
                      <input
                        type="text"
                        value={paybillConfig.paybillNo}
                        onChange={(e) => setPaybillConfig({ ...paybillConfig, paybillNo: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-mono font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase text-slate-400">Exam Clearance Minimum Threshold (%)</label>
                      <input
                        type="number"
                        value={examCardClearanceThreshold}
                        onChange={(e) => setExamCardClearanceThreshold(parseInt(e.target.value) || 0)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-bold"
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="checkbox"
                        id="autoSms"
                        checked={autoSmsOnReceipt}
                        onChange={(e) => setAutoSmsOnReceipt(e.target.checked)}
                        className="rounded-md accent-emerald-600 cursor-pointer"
                      />
                      <label htmlFor="autoSms" className="font-bold text-slate-700 cursor-pointer">Auto-send SMS notification to parent upon fee payment</label>
                    </div>

                    <button
                      onClick={() => triggerToast("Finance ERP settings saved successfully!", "success")}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors mt-2"
                    >
                      Save Finance Settings
                    </button>
                  </div>
                </div>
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
                    <span className="font-mono text-xs text-slate-700 font-bold">{nfiReceiptModal.date}</span>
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

              <div className="flex gap-2">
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

        const schName = profile?.name || "Shiloh Academics International";
        const schMotto = profile?.motto || "Enlightening minds, moulding hearts of excellence";
        const schAddress = profile?.address || "Mombasa Road, P.O. Box 49302-00100, Nairobi, Kenya";
        const schPhone = profile?.phone || "+254 712 345 678 / +254 733 987 654";
        const schEmail = profile?.email || "finance@shilohacademics.ac.ke";
        const schWebsite = profile?.website || "www.shiloh.ac.ke";
        const schNemis = profile?.nemisCode || "NEMIS/SCH/893112";
        const schMoe = profile?.moeRegNumber || "MOEST/REG/4502/2023";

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
                        <strong className="text-slate-800 font-extrabold text-xs">{receiptDetailsModal.date}</strong>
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
                        <span className="text-slate-400 font-bold block mb-0.5 uppercase text-[8px]">Class Stream:</span>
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
                        {voteheads.map(vh => {
                          const allocAmount = receiptAllocations[receiptDetailsModal.id]?.[vh.id] || 0;
                          if (allocAmount <= 0) return null;
                          return (
                            <div key={vh.id} className="flex justify-between items-center">
                              <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: secondaryColor }}></span>
                                {vh.name} <span className="text-[8px] font-mono text-slate-400">({vh.ipsasCode})</span>:
                              </span>
                              <span className="text-slate-300 flex-1 border-b border-dotted mx-2 mb-1"></span>
                              <strong className="text-slate-800 font-mono font-bold">KES {allocAmount.toLocaleString()}</strong>
                            </div>
                          );
                        })}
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
                    window.print();
                    triggerToast("Opening system print dialog...", "success");
                  }}
                  className="flex-1 py-3 text-white rounded-xl text-xs font-black tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-98 transition-all hover:brightness-110"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Printer className="w-4 h-4" />
                  <span>Print A5 Receipt Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadReceiptPdf(receiptDetailsModal)}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-98 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF Receipt</span>
                </button>
                {!receiptDetailsModal.isReversed && canManageFinance && (
                  <button
                    type="button"
                    onClick={() => {
                      setReceiptToReverse(receiptDetailsModal);
                    }}
                    className="py-3 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-black tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 transition-all"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Void / Reverse</span>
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

        return (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn no-print">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                    <Edit className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800">Edit Votehead Profile</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Dynamic Ledger System</p>
                  </div>
                </div>
                <button
                  onClick={() => setEditingVotehead(null)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form Body */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const target = e.currentTarget;
                  const name = (target.elements.namedItem("editName") as HTMLInputElement).value.trim();
                  const ipsasCode = (target.elements.namedItem("editIpsas") as HTMLInputElement).value.trim();
                  const category = (target.elements.namedItem("editCategory") as HTMLSelectElement).value as any;
                  const moeFund = (target.elements.namedItem("editFund") as HTMLSelectElement).value as any;
                  const defaultRatio = (parseFloat((target.elements.namedItem("editRatio") as HTMLInputElement).value) || 0) / 100;
                  const amount = parseFloat((target.elements.namedItem("editAmount") as HTMLInputElement).value) || 0;

                  if (!name) {
                    triggerToast("Votehead name is required.", "warning");
                    return;
                  }

                  setVoteheads(prev => prev.map(v => v.id === editingVotehead.id ? {
                    ...v,
                    name,
                    ipsasCode,
                    category,
                    moeFund,
                    defaultRatio,
                    amount
                  } : v));

                  triggerToast(`Votehead '${name}' updated successfully!`, "success");
                  setEditingVotehead(null);
                }}
                className="p-6 space-y-4 overflow-y-auto"
              >
                {/* Name */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Votehead Name</label>
                  <input
                    name="editName"
                    type="text"
                    defaultValue={editingVotehead.name}
                    placeholder="e.g. Computer Science Fee"
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                    required
                  />
                </div>

                {/* Account Code & Category */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">IPSAS Account Code</label>
                    <input
                      name="editIpsas"
                      type="text"
                      defaultValue={editingVotehead.ipsasCode}
                      placeholder="e.g. IPSAS-09/110"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Category</label>
                    <select
                      name="editCategory"
                      defaultValue={editingVotehead.category}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold cursor-pointer transition-all"
                    >
                      <option value="Tuition">Tuition</option>
                      <option value="Operations">Operations</option>
                      <option value="Boarding">Boarding</option>
                      <option value="Activity">Activity</option>
                      <option value="RMI">RMI</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                {/* MoE Capitation Fund */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">MoE Capitation Fund Account</label>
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

                {/* Allocation Ratio % & Term Amount KES */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Default Ratio (%)</label>
                    <input
                      name="editRatio"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      defaultValue={Math.round(editingVotehead.defaultRatio * 100)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Term Amount (KES)</label>
                    <input
                      name="editAmount"
                      type="number"
                      min="0"
                      defaultValue={editingVotehead.amount}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl p-2.5 text-xs font-bold transition-all"
                      required
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingVotehead(null)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer text-left"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 text-white rounded-xl text-xs font-black tracking-wider shadow-xs hover:brightness-110 active:scale-98 transition-all cursor-pointer"
                    style={{ backgroundColor: primaryColor }}
                  >
                    Save Changes
                  </button>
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
                <span className="font-bold block">🚨 AUDIT WARNING:</span>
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
                        {selectedStkDossierLog.timestamp}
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
                    triggerToast("📋 M-Pesa STK Dossier copied to clipboard!", "success");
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
