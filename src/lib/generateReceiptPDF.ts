/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Official Institutional Payment Receipt PDF & Print Generator
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Generates unified, high-definition official payment receipts for M-Pesa STK Push,
 * NCBA Bank Paybill 888880 C2B, Suspense Reallocations, Bank Deposits, and Over-the-Counter Cash.
 * Ensures complete visual, structural, and institutional consistency with all
 * downloadable documents (Student Dossiers, Report Cards, Transcripts, Fee Statements).
 */

import { jsPDF } from "jspdf";
import { Student, SchoolProfile, StudentFeeBill, FeeReceipt } from "../types";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "./eastportLogoBase64";
import { addEastportCollegeFooterToPdf } from "./logoPresets";
import { printDirectPdf } from "./pdfPrintUtils";
import {
  getInstitutionProfile,
  getOfficialInstitutionLetterheadHtml,
  getOfficialInstitutionFooterHtml,
  getOfficialDocumentStyles
} from "../utils/officialLetterhead";

export interface ReceiptPdfData {
  receipt: FeeReceipt;
  student: Student;
  profile?: SchoolProfile;
  feeBills?: StudentFeeBill[];
  paperSize?: "a4" | "a5" | "80mm";
  paymentChannel?: string; // e.g. "Lipa na M-Pesa (NCBA Paybill 888880)", "M-Pesa STK Push", "NCBA Bank Deposit", "Cash"
  payerPhone?: string;
  payerName?: string;
  accountNo?: string;
  paybill?: string;
  priorBalance?: number;
  newBalance?: number;
  cashierName?: string;
  cashierRole?: string;
  isReversed?: boolean;
  reverseReason?: string;
  voteheadsBreakdown?: Array<{ name: string; code?: string; amount: number }>;
}

/**
 * Converts a numeric amount to English words (e.g. 15400 -> "Fifteen Thousand Four Hundred Kenya Shillings Only")
 */
export function convertAmountToWords(amount: number): string {
  if (amount === 0) return "Zero Kenya Shillings Only";
  if (amount < 0) return "Negative " + convertAmountToWords(Math.abs(amount));

  const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const scales = ["", "Thousand", "Million", "Billion"];

  function convertHundreds(num: number): string {
    let result = "";
    if (num >= 100) {
      result += units[Math.floor(num / 100)] + " Hundred";
      num %= 100;
      if (num > 0) result += " and ";
    }
    if (num >= 20) {
      result += tens[Math.floor(num / 10)];
      num %= 10;
      if (num > 0) result += "-" + units[num];
    } else if (num >= 10) {
      result += teens[num - 10];
    } else if (num > 0) {
      result += units[num];
    }
    return result;
  }

  const intPart = Math.floor(amount);
  const cents = Math.round((amount - intPart) * 100);

  let current = intPart;
  let scaleIndex = 0;
  const chunks: string[] = [];

  while (current > 0) {
    const chunk = current % 1000;
    if (chunk > 0) {
      const chunkStr = convertHundreds(chunk);
      const scaleStr = scales[scaleIndex] ? ` ${scales[scaleIndex]}` : "";
      chunks.unshift(`${chunkStr}${scaleStr}`);
    }
    current = Math.floor(current / 1000);
    scaleIndex++;
  }

  const intString = chunks.join(" ");
  if (cents > 0) {
    return `${intString} and ${cents}/100 Kenya Shillings Only`;
  }
  return `${intString} Kenya Shillings Only`;
}

/**
 * Resolves a payment amount to the specific votehead paid for.
 * Prevents artificial synthetic percentage splitting across unrelated voteheads.
 */
export function getFallbackVoteheadsBreakdown(
  amt: number,
  reason?: string,
  feeItemId?: string,
  voteheadAccount?: string
): Array<{ name: string; code?: string; amount: number }> {
  const rLower = (reason || "").trim().toLowerCase();
  const fLower = (feeItemId || "").trim().toLowerCase();
  const vLower = (voteheadAccount || "").trim().toLowerCase();

  // 1. Admission Fee
  if (
    fLower.includes("admission") ||
    vLower === "adm" ||
    vLower.includes("admission") ||
    rLower.includes("admission fee") ||
    rLower === "adm" ||
    rLower.includes("admission")
  ) {
    return [{ name: "Admission Fee", code: "ADM", amount: amt }];
  }

  // 2. Registration Fee
  if (
    fLower.includes("registration") ||
    vLower === "reg" ||
    vLower.includes("registration") ||
    rLower.includes("registration")
  ) {
    return [{ name: "Registration Fee", code: "REG", amount: amt }];
  }

  // 3. Student ID Card
  if (
    fLower.includes("student-id") ||
    fLower.includes("student_id") ||
    fLower.includes("id-card") ||
    vLower === "id" ||
    vLower.includes("student_id") ||
    rLower.includes("student id") ||
    rLower.includes("id card") ||
    rLower.includes("badge")
  ) {
    return [{ name: "Student ID", code: "ID", amount: amt }];
  }

  // 4. Exam Fee / Assessment
  if (
    fLower.includes("exam") ||
    vLower === "exm" ||
    vLower.includes("exam") ||
    rLower.includes("exam") ||
    rLower.includes("assessment") ||
    rLower.includes("knai") ||
    rLower.includes("tvet-cdaac") ||
    rLower.includes("knec")
  ) {
    return [{ name: "Exam Fee", code: "EXM", amount: amt }];
  }

  // 5. Practicals / Workshop / Lab
  if (
    fLower.includes("practical") ||
    fLower.includes("workshop") ||
    fLower.includes("lab") ||
    vLower === "prac" ||
    vLower.includes("practical") ||
    rLower.includes("practical") ||
    rLower.includes("lab") ||
    rLower.includes("workshop")
  ) {
    return [{ name: "Practicals", code: "PRAC", amount: amt }];
  }

  // 6. Library Fee
  if (
    fLower.includes("library") ||
    fLower.includes("lib") ||
    vLower === "lib" ||
    vLower.includes("library") ||
    rLower.includes("library") ||
    rLower.includes("lib")
  ) {
    return [{ name: "Library fee", code: "LIB", amount: amt }];
  }

  // 7. Student Projects
  if (
    fLower.includes("student-project") ||
    fLower.includes("student_project") ||
    vLower === "sproj" ||
    vLower.includes("student_project") ||
    rLower.includes("student project")
  ) {
    return [{ name: "Student Projects", code: "SPROJ", amount: amt }];
  }

  // 8. Projects / Capstone
  if (
    fLower.includes("project") ||
    vLower === "proj" ||
    vLower.includes("project") ||
    rLower.includes("project") ||
    rLower.includes("capstone")
  ) {
    return [{ name: "Projects", code: "PROJ", amount: amt }];
  }

  // 9. Campus Hostel Accommodation
  if (
    fLower.includes("hostel") ||
    fLower.includes("accommodation") ||
    fLower.includes("boarding") ||
    vLower === "hostel" ||
    vLower.includes("hostel") ||
    rLower.includes("hostel") ||
    rLower.includes("accommodation") ||
    rLower.includes("boarding")
  ) {
    return [{ name: "Campus Hostel Accommodation", code: "HOSTEL", amount: amt }];
  }

  // 10. Cafeteria & Meal Plan
  if (
    fLower.includes("meal") ||
    fLower.includes("cafeteria") ||
    fLower.includes("food") ||
    vLower === "meals" ||
    vLower.includes("meal") ||
    rLower.includes("meal") ||
    rLower.includes("cafeteria") ||
    rLower.includes("food") ||
    rLower.includes("catering")
  ) {
    return [{ name: "Cafeteria & Meal Plan", code: "MEALS", amount: amt }];
  }

  // 11. Commuter Transport Shuttle
  if (
    fLower.includes("transport") ||
    fLower.includes("shuttle") ||
    fLower.includes("bus") ||
    vLower === "trans" ||
    vLower.includes("transport") ||
    rLower.includes("transport") ||
    rLower.includes("shuttle") ||
    rLower.includes("bus")
  ) {
    return [{ name: "Commuter Transport Shuttle", code: "TRANS", amount: amt }];
  }

  // 12. Others / Activity / Miscellaneous
  if (
    fLower.includes("other") ||
    fLower.includes("activity") ||
    fLower.includes("guild") ||
    vLower === "oth" ||
    vLower.includes("other") ||
    rLower.includes("other") ||
    rLower.includes("activity") ||
    rLower.includes("guild") ||
    rLower.includes("miscellaneous")
  ) {
    return [{ name: "Others", code: "OTH", amount: amt }];
  }

  // 13. Specific custom reason provided by user / cashier
  if (
    reason &&
    reason.trim().length > 0 &&
    !reason.toLowerCase().includes("tuition & standard") &&
    !reason.toLowerCase().includes("course tuition & assessment") &&
    !reason.toLowerCase().includes("tuition & assessment")
  ) {
    const cleanReason = reason.trim();
    if (rLower.includes("tuition")) {
      return [{ name: cleanReason, code: "TUI", amount: amt }];
    }
    return [{ name: cleanReason, code: "FEE", amount: amt }];
  }

  // 14. Default single votehead is Tuition
  return [{ name: "Tuition", code: "TUI", amount: amt }];
}

/**
 * Generates an official, publication-quality Eastport College Fee / M-Pesa Receipt PDF
 * that strictly adheres to the standard institutional header, crest, watermark, and footer.
 */
export function generateOfficialReceiptPDF(data: ReceiptPdfData, saveAtEnd: boolean = true): jsPDF {
  const {
    receipt,
    student,
    profile = getInstitutionProfile(),
    feeBills = [],
    paperSize = "a4",
    paymentChannel = "Lipa na M-Pesa (NCBA Paybill 888880)",
    payerPhone,
    payerName,
    accountNo,
    paybill = "888880",
    priorBalance,
    newBalance,
    cashierName = "Accounts Desk / Safaricom Daraja API",
    cashierRole = "Financial Controller",
    isReversed = receipt.isReversed || false,
    reverseReason = receipt.reverseReason || "",
    voteheadsBreakdown
  } = data;

  const amountPaid = Number(receipt.amountPaid) || 0;

  // Dedicated 80mm POS Thermal Receipt Engine (73mm printable bounds, zero margin overflows)
  if (paperSize === "80mm") {
    const rawItems = voteheadsBreakdown && voteheadsBreakdown.length > 0
      ? voteheadsBreakdown.filter(i => (Number(i.amount) || 0) > 0)
      : [];
    const items = rawItems.length > 0
      ? rawItems
      : getFallbackVoteheadsBreakdown(
          amountPaid,
          receipt.paymentReason,
          (receipt as any).feeItemId,
          (receipt as any).voteheadAccount
        );
    const displayedPaidReason = receipt.paymentReason || items.map(i => `${i.name}${i.code ? ` (${i.code})` : ""}`).join(", ") || "Tuition";

    const baseHeight = 220 + (items.length * 5.5);
    const totalReceiptHeight = Math.max(220, baseHeight);

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [80, totalReceiptHeight]
    });

    const margin = 3.5;
    const contentWidth = 80 - margin * 2; // 73mm

    // Outer subtle border
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.rect(margin - 1, margin - 1, contentWidth + 2, totalReceiptHeight - (margin - 1) * 2);

    // Top Accent Ribbon
    doc.setFillColor(15, 23, 42);
    doc.rect(margin - 1, margin - 1, contentWidth + 2, 1.2, "F");
    doc.setFillColor(217, 119, 6);
    doc.rect(margin - 1, margin + 0.2, contentWidth + 2, 0.4, "F");

    let curY = margin + 3;

    // Center Logo
    try {
      doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", 35, curY, 10, 10);
      curY += 12;
    } catch {
      curY += 2;
    }

    // Institution Name
    const schName = (profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase();
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text(schName, 40, curY, { align: "center", maxWidth: 70 });
    curY += 4.2;

    // Motto
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.2);
    doc.setTextColor(180, 83, 9);
    doc.text(`"${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS"}"`, 40, curY, { align: "center", maxWidth: 70 });
    curY += 3.8;

    // TVETA & Reg
    doc.setFontSize(4.8);
    doc.setTextColor(51, 65, 85);
    doc.text(`TVETA ACCREDITED • REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}`, 40, curY, { align: "center" });
    curY += 3.5;

    // Address & Tel
    doc.setFont("helvetica", "normal");
    doc.setFontSize(4.4);
    doc.setTextColor(100, 116, 139);
    doc.text(`${profile.address || "Chai Plaza 2nd Floor, Kericho CBD"}`, 40, curY, { align: "center", maxWidth: 70 });
    curY += 3.2;
    doc.text(`Tel: ${profile.phone || "0757 478 077 / 0787 185 959"} | PIN: ${profile.kraPin || "P051892341Z"}`, 40, curY, { align: "center" });
    curY += 4.0;

    // Dotted Divider
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.2);
    doc.line(margin, curY, margin + contentWidth, curY);
    curY += 4.0;

    // Document Title & Reference Box
    const isMpesa = (receipt.paymentMethod || "").toLowerCase().includes("mpesa") || (paymentChannel || "").toLowerCase().includes("mpesa");
    const docTitle = isMpesa ? "OFFICIAL M-PESA RECEIPT" : "OFFICIAL FEES RECEIPT";

    doc.setFillColor(248, 250, 252);
    doc.rect(margin, curY, contentWidth, 14, "F");
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, curY, contentWidth, 14, "S");

    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text(docTitle, 40, curY + 3.8, { align: "center" });

    const receiptRef = receipt.receiptNumber || receipt.id || `REC-${new Date().getFullYear()}-00001`;
    doc.setFontSize(5.2);
    doc.setTextColor(30, 64, 175);
    doc.text(`RECEIPT: ${receiptRef}`, 40, curY + 7.2, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(4.8);
    doc.setTextColor(100, 116, 139);
    doc.text(`TXN: ${receipt.referenceNo || "EITC-AUTOREC"} | DATE: ${receipt.date || new Date().toISOString().split("T")[0]}`, 40, curY + 10.8, { align: "center" });

    curY += 16.5;

    // Watermark Stamp if Reversed
    if (isReversed) {
      doc.setFillColor(254, 242, 242);
      doc.rect(margin, curY, contentWidth, 7, "F");
      doc.setDrawColor(239, 68, 68);
      doc.rect(margin, curY, contentWidth, 7, "S");
      doc.setTextColor(220, 38, 38);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.text(`REVERSED & VOID: ${reverseReason || "Administrative Correction"}`, 40, curY + 4.8, { align: "center", maxWidth: 68 });
      curY += 9.5;
    }

    // Hero Amount Card
    doc.setFillColor(240, 253, 244);
    doc.rect(margin, curY, contentWidth, 16, "F");
    doc.setDrawColor(167, 243, 208);
    doc.rect(margin, curY, contentWidth, 16, "S");

    doc.setTextColor(5, 150, 105);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.2);
    doc.text("TOTAL AMOUNT RECEIVED & CREDITED", 40, curY + 3.8, { align: "center" });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11.5);
    doc.text(`KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 40, curY + 8.8, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(4.4);
    doc.setTextColor(71, 85, 105);
    const wordsLines = doc.splitTextToSize(`"${convertAmountToWords(amountPaid)}"`, 68);
    doc.text(wordsLines, 40, curY + 12.5, { align: "center" });

    curY += 18.5;

    // Student Particulars Card
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, curY, contentWidth, 23, "F");
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, curY, contentWidth, 23, "S");

    doc.setFillColor(15, 23, 42);
    doc.rect(margin, curY, contentWidth, 4, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.2);
    doc.text("STUDENT CANDIDATE PARTICULAR", margin + 2.5, curY + 2.8);

    let stuY = curY + 7;
    const draw80Field = (label: string, val: string, isMono = false) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(4.8);
      doc.setTextColor(100, 116, 139);
      doc.text(label, margin + 2.5, stuY);

      doc.setFont("helvetica", isMono ? "bold" : "bold");
      doc.setFontSize(5.0);
      doc.setTextColor(15, 23, 42);
      const displayVal = val.length > 28 ? val.substring(0, 26) + ".." : val;
      doc.text(displayVal, margin + 24, stuY);
      stuY += 3.8;
    };

    draw80Field("Student Name:", student.fullName);
    draw80Field("Admission No:", student.admissionNo || student.id, true);
    draw80Field("Course / Class:", student.classId || "TVETA Programme");
    draw80Field("Exam Status:", student.isExamDebarred ? "PENDING CLEARANCE" : "ACCESS CARD UNLOCKED");
    draw80Field("Paid For:", displayedPaidReason);

    curY += 25.5;

    // Transaction & Payer Metadata Card
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, curY, contentWidth, 23, "F");
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, curY, contentWidth, 23, "S");

    doc.setFillColor(15, 23, 42);
    doc.rect(margin, curY, contentWidth, 4, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.2);
    doc.text("PAYER & TRANSACTION METADATA", margin + 2.5, curY + 2.8);

    stuY = curY + 7;
    draw80Field("Payer Name:", payerName || receipt.receivedBy || "Student / Parent");
    draw80Field("Mobile Line:", payerPhone || student.guardianPhone || "+254 7XX XXX XXX", true);
    draw80Field("Txn Ref:", receipt.referenceNo || "SDK938210KL", true);
    draw80Field("Paybill / Bank:", `Paybill ${paybill}`);
    draw80Field("Cashier:", cashierName);

    curY += 25.5;

    // Fee Ledger Allocations Table (3 Compact Columns)
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, curY, contentWidth, 4.5, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(4.8);
    doc.text("VOTEHEAD DESCRIPTION", margin + 2, curY + 3.2);
    doc.text("CODE", margin + 45, curY + 3.2, { align: "center" });
    doc.text("AMOUNT (KES)", margin + contentWidth - 2, curY + 3.2, { align: "right" });

    curY += 4.5;

    items.forEach((item, idx) => {
      const rowH = 4.8;
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, curY, contentWidth, rowH, "F");
      }
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(margin, curY + rowH, margin + contentWidth, curY + rowH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(4.6);
      doc.setTextColor(30, 41, 59);
      const itemName = item.name.length > 22 ? item.name.substring(0, 20) + ".." : item.name;
      doc.text(`${idx + 1}. ${itemName}`, margin + 2, curY + 3.4);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.text(item.code || "FEE", margin + 45, curY + 3.4, { align: "center" });

      doc.setFont("helvetica", "bold");
      doc.setTextColor(5, 150, 105);
      doc.text(`KES ${Number(item.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`, margin + contentWidth - 2, curY + 3.4, { align: "right" });

      curY += rowH;
    });

    // Total Summary Row
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, curY, contentWidth, 5.2, "F");
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.3);
    doc.rect(margin, curY, contentWidth, 5.2, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(4.8);
    doc.setTextColor(15, 23, 42);
    doc.text("TOTAL CREDITED:", margin + 2, curY + 3.6);

    doc.setTextColor(5, 150, 105);
    doc.setFontSize(5.5);
    doc.text(`KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, margin + contentWidth - 2, curY + 3.6, { align: "right" });

    curY += 7.5;

    // Financial Balance Reconciliation Box
    const matchingBills = feeBills.filter(b => b.studentId === student.id);
    const totalInvoiced = matchingBills.reduce((s, b) => s + (Number(b.totalAmount || b.totalBilled) || 0), 0) || (priorBalance ? priorBalance + amountPaid : amountPaid);
    const calculatedPrior = priorBalance !== undefined ? priorBalance : Math.max(0, totalInvoiced - amountPaid);
    const calculatedNew = newBalance !== undefined ? newBalance : Math.max(0, (student.balance !== undefined ? student.balance : calculatedPrior - amountPaid));

    doc.setFillColor(248, 250, 252);
    doc.rect(margin, curY, contentWidth, 14, "F");
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(margin, curY, contentWidth, 14, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(4.6);
    doc.setTextColor(100, 116, 139);
    doc.text(`PREVIOUS ARREARS:`, margin + 2.5, curY + 3.8);
    doc.setTextColor(15, 23, 42);
    doc.text(`KES ${calculatedPrior.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, margin + contentWidth - 2.5, curY + 3.8, { align: "right" });

    doc.setTextColor(5, 150, 105);
    doc.text(`LESS THIS PAYMENT:`, margin + 2.5, curY + 7.4);
    doc.text(`- KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, margin + contentWidth - 2.5, curY + 7.4, { align: "right" });

    doc.setFontSize(5.0);
    doc.setTextColor(calculatedNew > 0 ? 220 : 5, calculatedNew > 0 ? 38 : 150, calculatedNew > 0 ? 38 : 105);
    doc.text(`NEW BALANCE:`, margin + 2.5, curY + 11.4);
    doc.text(`KES ${calculatedNew.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, margin + contentWidth - 2.5, curY + 11.4, { align: "right" });

    curY += 16.5;

    // Compliance & Signoff
    doc.setFont("helvetica", "normal");
    doc.setFontSize(4.2);
    doc.setTextColor(100, 116, 139);
    doc.text(`KRA PIN: ${profile.kraPin || "P051892341Z"} | eTIMS: ETIMS-EITC-POS-01`, 40, curY, { align: "center" });
    curY += 3.2;
    doc.text(`Reconciled in real-time with Safaricom Daraja API`, 40, curY, { align: "center" });
    curY += 3.5;

    // Stamp & Sign Line
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);
    doc.line(15, curY + 6, 65, curY + 6);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(4.4);
    doc.setTextColor(15, 23, 42);
    doc.text("Chief Finance Officer / Registrar Accounts Seal", 40, curY + 9.5, { align: "center" });

    curY += 13.5;

    // Footer
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, curY, margin + contentWidth, curY);
    curY += 3.0;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(4.2);
    doc.setTextColor(148, 163, 184);
    doc.text("Eastport International Training College • Powered by Dongle Technologies", 40, curY, { align: "center" });

    if (saveAtEnd) {
      const filename = `POS80_Receipt_${receipt.id || receipt.referenceNo || "EITC"}.pdf`;
      doc.save(filename);
    }

    return doc;
  }

  const isA4 = paperSize === "a4";
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: isA4 ? "a4" : "a5"
  });

  const pageWidth = isA4 ? 210 : 148;
  const pageHeight = isA4 ? 297 : 210;
  const margin = isA4 ? 7 : 5;
  const contentWidth = pageWidth - margin * 2;

  // 1. Double Outer Frame (Exact match to Dossier, Report Card & Landscape Timetables)
  doc.setDrawColor(203, 213, 225); // Slate-300
  doc.setLineWidth(0.7);
  doc.rect(margin, margin, contentWidth, pageHeight - margin * 2);

  doc.setDrawColor(241, 245, 249); // Slate-100
  doc.setLineWidth(0.3);
  doc.rect(margin + 1.2, margin + 1.2, contentWidth - 2.4, pageHeight - margin * 2 - 2.4);

  // 2. Center Watermark Logo is rendered prominently on top of all cards in the final pass via addEastportCollegeFooterToPdf

  // 3. Top Institutional Navy & Gold Accent Ribbon
  const yStart = margin + 1.2;
  doc.setFillColor(15, 23, 42); // Navy #0f172a
  doc.rect(margin + 1.2, yStart, contentWidth - 2.4, 1.2, "F");
  doc.setFillColor(217, 119, 6); // Gold #d97706
  doc.rect(margin + 1.2, yStart + 1.2, contentWidth - 2.4, 0.4, "F");

  // 4. Header Letterhead Container
  const headerHeight = isA4 ? 25 : 22;
  const logoRadius = isA4 ? 7.5 : 6.0;
  const logoCenterX = margin + (isA4 ? 12 : 9);
  const logoCenterY = yStart + 3 + (headerHeight / 2) - 1.5;

  // Crest Badge Circle
  doc.setFillColor(255, 255, 255);
  doc.circle(logoCenterX, logoCenterY, logoRadius, "F");
  doc.setDrawColor(217, 119, 6); // Gold outline
  doc.setLineWidth(0.35);
  doc.circle(logoCenterX, logoCenterY, logoRadius, "S");

  try {
    const logoImgSize = logoRadius * 1.7;
    doc.addImage(
      EASTPORT_OFFICIAL_LOGO_BASE64,
      "PNG",
      logoCenterX - logoImgSize / 2,
      logoCenterY - logoImgSize / 2,
      logoImgSize,
      logoImgSize
    );
  } catch {}

  // Center Institution Particulars
  const textLeftX = logoCenterX + logoRadius + (isA4 ? 4 : 3);
  const schName = (profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase();

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 10.5 : 8.5);
  doc.text(schName, textLeftX, yStart + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 5.6 : 4.8);
  doc.setTextColor(180, 83, 9); // Amber gold motto
  doc.text(`"${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS, TECHNOLOGY & INNOVATION"}"`, textLeftX, yStart + 9.0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 5.0 : 4.2);
  doc.setTextColor(51, 65, 85); // Slate-700
  doc.text(`TVETA ACCREDITED  •  REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}  •  KNEC CENTRE: ${profile.knecCode || "401002"}`, textLeftX, yStart + 12.5);

  const maxHeaderLeftWidth = isA4 ? 104 : 68;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(isA4 ? 4.3 : 3.6);
  doc.setTextColor(100, 116, 139); // Slate-500
  doc.text(`Campus: ${profile.address || "Chai Plaza 2nd Floor (Kipchimatt Building), Kenyatta Street, P.O. Box 2112 - 20200, Kericho CBD (Next to I&M Bank)"}`, textLeftX, yStart + 15.6, { maxWidth: maxHeaderLeftWidth });
  doc.text(
    `Tel: ${profile.phone || "0757 478 077 / 0787 185 959"}   |   Email: ${profile.email || "Info@eastportinternationalcollege.ac.ke"}   |   KRA PIN: ${profile.kraPin || "P051892341Z"}`,
    textLeftX,
    yStart + 19.2,
    { maxWidth: maxHeaderLeftWidth }
  );

  // Right Document Title & Reference Box
  const boxWidth = isA4 ? 62 : 48;
  const boxX = pageWidth - margin - 1.2 - boxWidth;
  const boxY = yStart + 2.5;

  doc.setFillColor(248, 250, 252);
  doc.rect(boxX, boxY, boxWidth, headerHeight - 3.5, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(boxX, boxY, boxWidth, headerHeight - 3.5, "S");

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 7.0 : 5.8);
  const isMpesa = (receipt.paymentMethod || "").toLowerCase().includes("mpesa") || (paymentChannel || "").toLowerCase().includes("mpesa");
  const docTitle = isMpesa ? "OFFICIAL M-PESA RECEIPT" : "OFFICIAL FEES RECEIPT";
  doc.text(docTitle, boxX + boxWidth / 2, boxY + (isA4 ? 5.0 : 4.0), { align: "center" });

  doc.setFontSize(isA4 ? 5.2 : 4.2);
  doc.setTextColor(180, 83, 9);
  doc.text("CONTINUOUS FINANCIAL CASH BOOK", boxX + boxWidth / 2, boxY + (isA4 ? 8.5 : 7.0), { align: "center" });

  const receiptRef = receipt.receiptNumber || receipt.id || `REC-${new Date().getFullYear()}-00001`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 5.5 : 4.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`RECEIPT NO: ${receiptRef}`, boxX + boxWidth / 2, boxY + (isA4 ? 12.0 : 10.0), { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(isA4 ? 4.8 : 3.8);
  doc.setTextColor(100, 116, 139);
  doc.text(`TXN REF: ${receipt.referenceNo || "AUTOREC-EITC"}`, boxX + boxWidth / 2, boxY + (isA4 ? 15.5 : 13.0), { align: "center" });
  doc.text(`DATE: ${receipt.date || new Date().toISOString().split("T")[0]}`, boxX + boxWidth / 2, boxY + (isA4 ? 19.0 : 16.0), { align: "center" });

  // Divider line under letterhead
  let curY = yStart + headerHeight + 2;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(margin + 1.2, curY, pageWidth - margin - 1.2, curY);
  curY += isA4 ? 4 : 3;

  // 5. Watermark Stamp if Reversed
  if (isReversed) {
    try {
      doc.saveGraphicsState?.();
      doc.setTextColor(220, 38, 38);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(28);
      doc.text("REVERSED & VOID", pageWidth / 2, pageHeight / 2, { align: "center", angle: 25 });
      doc.restoreGraphicsState?.();
    } catch {}
  }

  // 6. Highlighted Amount Card (Hero Section)
  const amountCardHeight = isA4 ? 22 : 18;

  doc.setFillColor(240, 253, 244); // Emerald-50
  doc.rect(margin + 1.2, curY, contentWidth - 2.4, amountCardHeight, "F");
  doc.setDrawColor(167, 243, 208); // Emerald-200
  doc.setLineWidth(0.4);
  doc.rect(margin + 1.2, curY, contentWidth - 2.4, amountCardHeight, "S");

  doc.setTextColor(5, 150, 105); // Emerald-600
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 7.0 : 5.8);
  doc.text("TOTAL AMOUNT RECEIVED & RECONCILED", margin + 5, curY + (isA4 ? 5.5 : 4.5));

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 15 : 12);
  doc.text(`KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, margin + 5, curY + (isA4 ? 12.5 : 10.5));

  doc.setFont("helvetica", "normal");
  doc.setFontSize(isA4 ? 6.2 : 5.0);
  doc.setTextColor(71, 85, 105);
  doc.text(`Amount in Words: "${convertAmountToWords(amountPaid)}"`, margin + 5, curY + (isA4 ? 18.0 : 15.0));

  // Channel & Clearance status badge on right of amount card
  const badgeWidth = isA4 ? 60 : 45;
  const badgeX = pageWidth - margin - 1.2 - badgeWidth - 4;
  doc.setFillColor(255, 255, 255);
  doc.rect(badgeX, curY + 2.5, badgeWidth, amountCardHeight - 5, "F");
  doc.setDrawColor(5, 150, 105);
  doc.setLineWidth(0.3);
  doc.rect(badgeX, curY + 2.5, badgeWidth, amountCardHeight - 5, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 5.8 : 4.8);
  doc.setTextColor(4, 120, 87);
  doc.text("PAYMENT RECONCILED", badgeX + badgeWidth / 2, curY + (isA4 ? 7.5 : 6.0), { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(isA4 ? 5.0 : 4.0);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Channel: ${paymentChannel.length > 26 ? paymentChannel.substring(0, 24) + "..." : paymentChannel}`,
    badgeX + badgeWidth / 2,
    curY + (isA4 ? 11.5 : 9.5),
    { align: "center" }
  );
  doc.text(
    `Account: ${accountNo || student.admissionNo || "EITC"}`,
    badgeX + badgeWidth / 2,
    curY + (isA4 ? 15.0 : 12.5),
    { align: "center" }
  );

  curY += amountCardHeight + (isA4 ? 4 : 3);

  // 7. Student Particulars & Transaction Metadata (2-Column Card)
  const metaHeight = isA4 ? 47 : 40;
  const colWidth = (contentWidth - 2.4 - 3) / 2;

  // Left Box: Student Details
  doc.setFillColor(248, 250, 252);
  doc.rect(margin + 1.2, curY, colWidth, metaHeight, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(margin + 1.2, curY, colWidth, metaHeight, "S");

  doc.setFillColor(15, 23, 42);
  doc.rect(margin + 1.2, curY, colWidth, 5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 6.2 : 5.0);
  doc.text("STUDENT CANDIDATE PARTICULAR", margin + 4, curY + 3.5);

  // Pre-calculate voteheads and display reason
  const rawItems = voteheadsBreakdown && voteheadsBreakdown.length > 0
    ? voteheadsBreakdown.filter(i => (Number(i.amount) || 0) > 0)
    : [];

  const items = rawItems.length > 0
    ? rawItems
    : getFallbackVoteheadsBreakdown(
        amountPaid,
        receipt.paymentReason,
        (receipt as any).feeItemId,
        (receipt as any).voteheadAccount
      );

  const displayedPaidReason = receipt.paymentReason || items.map(i => `${i.name}${i.code ? ` (${i.code})` : ""}`).join(", ") || "Tuition";

  let metaY = curY + 9;
  const drawField = (x: number, y: number, label: string, val: string, isMono = false) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(isA4 ? 5.6 : 4.6);
    doc.setTextColor(100, 116, 139);
    doc.text(label, x, y);

    doc.setFont("helvetica", isMono ? "bold" : "bold");
    doc.setFontSize(isA4 ? 6.0 : 4.8);
    doc.setTextColor(15, 23, 42);
    const maxChars = isA4 ? 36 : 26;
    const displayVal = val.length > maxChars ? val.substring(0, maxChars - 2) + ".." : val;
    doc.text(displayVal, x + (isA4 ? 28 : 22), y);
  };

  drawField(margin + 4, metaY, "Student Name:", student.fullName);
  metaY += isA4 ? 5.8 : 4.8;
  drawField(margin + 4, metaY, "Admission No:", student.admissionNo || student.id, true);
  metaY += isA4 ? 5.8 : 4.8;
  drawField(margin + 4, metaY, "Enrolled Course:", student.classId || "TVETA Certificate / Diploma");
  metaY += isA4 ? 5.8 : 4.8;
  drawField(margin + 4, metaY, "Academic Year:", `${profile.currentYearId || "2026"} (Term 1)`);
  metaY += isA4 ? 5.8 : 4.8;
  drawField(margin + 4, metaY, "Exam Clearance:", student.isExamDebarred ? "PENDING CLEARANCE" : "ACCESS CARD UNLOCKED");
  metaY += isA4 ? 5.8 : 4.8;
  drawField(margin + 4, metaY, "Being Paid For:", displayedPaidReason);

  // Right Box: Transaction & Payer Details
  const rightColX = margin + 1.2 + colWidth + 3;
  doc.setFillColor(248, 250, 252);
  doc.rect(rightColX, curY, colWidth, metaHeight, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(rightColX, curY, colWidth, metaHeight, "S");

  doc.setFillColor(15, 23, 42);
  doc.rect(rightColX, curY, colWidth, 5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 6.2 : 5.0);
  doc.text("PAYER & TRANSACTION METADATA", rightColX + 3, curY + 3.5);

  metaY = curY + 9;
  drawField(rightColX + 3, metaY, "Payer / Depositor:", payerName || receipt.receivedBy || "Student / Parent");
  metaY += isA4 ? 5.8 : 4.8;
  drawField(rightColX + 3, metaY, "Payer Mobile:", payerPhone || student.guardianPhone || student.medicalInfo?.emergencyContactPhone || "+254 7XX XXX XXX", true);
  metaY += isA4 ? 5.8 : 4.8;
  drawField(rightColX + 3, metaY, "Txn Reference:", receipt.referenceNo || "SDK938210KL", true);
  metaY += isA4 ? 5.8 : 4.8;
  drawField(rightColX + 3, metaY, "Paybill / Bank:", `Paybill ${paybill} (${(profile as any).bankName || "NCBA Bank Kenya PLC"})`);
  metaY += isA4 ? 5.8 : 4.8;
  drawField(rightColX + 3, metaY, "Cashier Station:", cashierName);
  metaY += isA4 ? 5.8 : 4.8;
  drawField(rightColX + 3, metaY, "Payment Channel:", paymentChannel);

  curY += metaHeight + (isA4 ? 4 : 3);

  // 8. Fee Allocation & Ledger Breakdown Table
  const tableX = margin + 1.2;
  const tableWidth = contentWidth - 2.4;
  const thHeight = isA4 ? 6 : 5;

  doc.setFillColor(15, 23, 42); // Navy Header
  doc.rect(tableX, curY, tableWidth, thHeight, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 6.2 : 5.0);
  doc.text("ITEM / FEE VOTEHEAD DESCRIPTION", tableX + 3, curY + (isA4 ? 4.2 : 3.5));
  doc.text("ACADEMIC PERIOD", tableX + (isA4 ? 78 : 52), curY + (isA4 ? 4.2 : 3.5));
  doc.text("VOTEHEAD CODE", tableX + (isA4 ? 122 : 82), curY + (isA4 ? 4.2 : 3.5), { align: "center" });
  doc.text("AMOUNT PAID (KES)", tableX + (isA4 ? 162 : 110), curY + (isA4 ? 4.2 : 3.5), { align: "right" });
  doc.text("STATUS", tableX + tableWidth - 3, curY + (isA4 ? 4.2 : 3.5), { align: "right" });

  curY += thHeight;

  const matchingBills = feeBills.filter(b => b.studentId === student.id);
  const totalInvoiced = matchingBills.reduce((s, b) => s + (Number(b.totalAmount || b.totalBilled) || 0), 0) || (priorBalance ? priorBalance + amountPaid : amountPaid);
  const calculatedPrior = priorBalance !== undefined ? priorBalance : Math.max(0, totalInvoiced - amountPaid);
  const calculatedNew = newBalance !== undefined ? newBalance : Math.max(0, (student.balance !== undefined ? student.balance : calculatedPrior - amountPaid));

  items.forEach((item, idx) => {
    const rowH = isA4 ? 6.5 : 5.5;
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(tableX, curY, tableWidth, rowH, "F");
    }

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(tableX, curY + rowH, tableX + tableWidth, curY + rowH);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(isA4 ? 6.0 : 4.8);
    doc.setTextColor(30, 41, 59);
    doc.text(`${idx + 1}. ${item.name}`, tableX + 3, curY + (isA4 ? 4.5 : 3.8));

    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("2026 Academic Year", tableX + (isA4 ? 78 : 52), curY + (isA4 ? 4.5 : 3.8));

    doc.setFont("helvetica", "bold");
    doc.setTextColor(71, 85, 105);
    doc.text(item.code || "FEE", tableX + (isA4 ? 122 : 82), curY + (isA4 ? 4.5 : 3.8), { align: "center" });

    doc.setTextColor(5, 150, 105);
    doc.text(`KES ${Number(item.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`, tableX + (isA4 ? 162 : 110), curY + (isA4 ? 4.5 : 3.8), { align: "right" });

    doc.setTextColor(16, 185, 129);
    doc.text("PAID & CREDITED", tableX + tableWidth - 3, curY + (isA4 ? 4.5 : 3.8), { align: "right" });

    curY += rowH;
  });

  // Table Total Summary Row
  const totalRowH = isA4 ? 7 : 6;
  doc.setFillColor(241, 245, 249);
  doc.rect(tableX, curY, tableWidth, totalRowH, "F");
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.3);
  doc.rect(tableX, curY, tableWidth, totalRowH, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 6.5 : 5.2);
  doc.setTextColor(15, 23, 42);
  doc.text("TOTAL RECEIPT VALUE CREDITED:", tableX + 3, curY + (isA4 ? 5.0 : 4.2));

  doc.setTextColor(5, 150, 105);
  doc.setFontSize(isA4 ? 7.5 : 6.0);
  doc.text(`KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, tableX + (isA4 ? 150 : 105), curY + (isA4 ? 5.0 : 4.2), { align: "right" });

  curY += totalRowH + (isA4 ? 4 : 3);

  // 9. Financial Balance Impact Statement Box
  const balBoxH = isA4 ? 18 : 15;
  doc.setFillColor(248, 250, 252);
  doc.rect(tableX, curY, tableWidth, balBoxH, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(tableX, curY, tableWidth, balBoxH, "S");

  const statColW = tableWidth / 3;
  // Box 1: Prior Due
  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 5.5 : 4.5);
  doc.setTextColor(100, 116, 139);
  doc.text("PREVIOUS OUTSTANDING ARREARS", tableX + statColW * 0.5, curY + 4.5, { align: "center" });
  doc.setFontSize(isA4 ? 9.0 : 7.2);
  doc.setTextColor(15, 23, 42);
  doc.text(`KES ${calculatedPrior.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, tableX + statColW * 0.5, curY + 11.5, { align: "center" });

  // Divider 1
  doc.setDrawColor(203, 213, 225);
  doc.line(tableX + statColW, curY + 2, tableX + statColW, curY + balBoxH - 2);

  // Box 2: Amount Paid
  doc.setFontSize(isA4 ? 5.5 : 4.5);
  doc.setTextColor(5, 150, 105);
  doc.text("LESS: THIS M-PESA PAYMENT", tableX + statColW * 1.5, curY + 4.5, { align: "center" });
  doc.setFontSize(isA4 ? 9.0 : 7.2);
  doc.setTextColor(5, 150, 105);
  doc.text(`- KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, tableX + statColW * 1.5, curY + 11.5, { align: "center" });

  // Divider 2
  doc.line(tableX + statColW * 2, curY + 2, tableX + statColW * 2, curY + balBoxH - 2);

  // Box 3: New Balance
  doc.setFontSize(isA4 ? 5.5 : 4.5);
  if (calculatedNew > 0) {
    doc.setTextColor(220, 38, 38);
  } else {
    doc.setTextColor(5, 150, 105);
  }
  doc.text("NEW OUTSTANDING FEE BALANCE", tableX + statColW * 2.5, curY + 4.5, { align: "center" });
  doc.setFontSize(isA4 ? 9.0 : 7.2);
  doc.text(`KES ${calculatedNew.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, tableX + statColW * 2.5, curY + 11.5, { align: "center" });

  curY += balBoxH + (isA4 ? 4 : 3);

  // 10. Compliance Notes, Official Stamp & Dual Signature Section
  const stampBoxH = isA4 ? 26 : 22;
  const stampColW = (tableWidth - 4) / 2;

  // Left Stamp Box: Compliance & KRA eTIMS Notice
  doc.setFillColor(248, 250, 252);
  doc.rect(tableX, curY, stampColW, stampBoxH, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(tableX, curY, stampColW, stampBoxH, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 5.5 : 4.5);
  doc.setTextColor(15, 23, 42);
  doc.text("INSTITUTIONAL TERMS & KRA eTIMS COMPLIANCE:", tableX + 3, curY + 4.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(isA4 ? 4.8 : 3.8);
  doc.setTextColor(100, 116, 139);
  doc.text("1. All cashiered receipts are official, sequential, and immutable.", tableX + 3, curY + 8.5);
  doc.text("2. Payments are reconciled in real-time with Safaricom Daraja API.", tableX + 3, curY + 12.0);
  doc.text(`3. KRA PIN: ${profile.kraPin || "P051892341Z"} | eTIMS Device: ETIMS-EITC-POS-01`, tableX + 3, curY + 15.5);
  doc.text(`4. Cashier: ${cashierName} (${cashierRole})`, tableX + 3, curY + 19.0);

  // Right Stamp Box: Registrar / Finance Controller Stamp
  const rightStampX = tableX + stampColW + 4;
  doc.setFillColor(255, 255, 255);
  doc.rect(rightStampX, curY, stampColW, stampBoxH, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(rightStampX, curY, stampColW, stampBoxH, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(isA4 ? 5.2 : 4.2);
  doc.setTextColor(15, 23, 42);
  doc.text("AUTHORIZED OFFICIAL SIGNATURE & STAMP:", rightStampX + 3, curY + 4.5);

  // Signature line
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.3);
  doc.line(rightStampX + 6, curY + 17, rightStampX + stampColW - 6, curY + 17);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(isA4 ? 4.6 : 3.6);
  doc.setTextColor(100, 116, 139);
  doc.text("Chief Finance Officer / Registrar Accounts Seal", rightStampX + stampColW / 2, curY + 21, { align: "center" });

  // 11. Standardized Unified Institutional Footer (Identical to Dossier, Report Card & Transcript PDFs)
  addEastportCollegeFooterToPdf(doc);

  if (saveAtEnd) {
    const filename = `Official_Fee_Receipt_${receipt.id || receipt.referenceNo || "EITC"}.pdf`;
    doc.save(filename);
  }

  return doc;
}

/**
 * Produces official HTML letterhead & footer for receipt printing windows
 */
export function generateOfficialReceiptHtml(data: ReceiptPdfData): string {
  const {
    receipt,
    student,
    profile = getInstitutionProfile(),
    feeBills = [],
    paperSize = "a4",
    paymentChannel = "Lipa na M-Pesa (NCBA Paybill 888880)",
    payerPhone,
    payerName,
    accountNo,
    paybill = "888880",
    priorBalance,
    newBalance,
    cashierName = "Accounts Desk / Safaricom Daraja API",
    cashierRole = "Financial Controller",
    isReversed = receipt.isReversed || false,
    reverseReason = receipt.reverseReason || "",
    voteheadsBreakdown
  } = data;

  const is80mm = paperSize === "80mm";

  const letterheadHtml = getOfficialInstitutionLetterheadHtml({
    docTitle: "OFFICIAL PAYMENT RECEIPT",
    subtitle: "LIPA NA M-PESA & DIRECT BANK C2B",
    refNo: receipt.receiptNumber ? `Book #${receipt.receiptNumber} (${receipt.referenceNo || receipt.id})` : (receipt.id || receipt.referenceNo),
    dateStr: receipt.date || new Date().toLocaleDateString("en-KE"),
    statusBadge: isReversed ? "REVERSED & VOID" : "OFFICIALLY RECONCILED",
    statusColor: isReversed ? "rose" : "emerald",
    paperSize: is80mm ? "80mm" : (paperSize === "a5" ? "a5" : "a4")
  });

  const footerHtml = getOfficialInstitutionFooterHtml(is80mm ? "80mm" : (paperSize === "a5" ? "a5" : "a4"));
  const stylesHtml = getOfficialDocumentStyles(is80mm ? "80mm" : (paperSize === "a5" ? "a5" : "a4"));

  const amountPaid = Number(receipt.amountPaid) || 0;
  const matchingBills = feeBills.filter(b => b.studentId === student.id);
  const totalInvoiced = matchingBills.reduce((s, b) => s + (Number(b.totalAmount || b.totalBilled) || 0), 0) || (priorBalance ? priorBalance + amountPaid : amountPaid);
  const calculatedPrior = priorBalance !== undefined ? priorBalance : Math.max(0, totalInvoiced - amountPaid);
  const calculatedNew = newBalance !== undefined ? newBalance : Math.max(0, (student.balance !== undefined ? student.balance : calculatedPrior - amountPaid));

  const rawItems = voteheadsBreakdown && voteheadsBreakdown.length > 0
    ? voteheadsBreakdown.filter(i => (Number(i.amount) || 0) > 0)
    : [];

  const items = rawItems.length > 0
    ? rawItems
    : getFallbackVoteheadsBreakdown(
        amountPaid,
        receipt.paymentReason,
        (receipt as any).feeItemId,
        (receipt as any).voteheadAccount
      );

  const displayedPaidReason = receipt.paymentReason || items.map(i => `${i.name}${i.code ? ` (${i.code})` : ""}`).join(", ") || "Tuition";

  if (is80mm) {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Official POS Receipt - ${receipt.id || receipt.referenceNo}</title>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          ${stylesHtml}
        </head>
        <body>
          <div class="page-container">
            <!-- Print Control Button Bar -->
            <div class="no-print" style="text-align: center; margin-bottom: 8px;">
              <button onclick="window.print()" style="background: #0f172a; color: #ffffff; border: none; padding: 6px 14px; border-radius: 6px; font-size: 10px; font-weight: bold; cursor: pointer;">
                <span>Print 80mm Receipt</span>
              </button>
            </div>

            <!-- Official Institutional Letterhead (80mm Mode) -->
            ${letterheadHtml}

            <!-- Reversed Banner -->
            ${isReversed ? `
              <div style="background: #fef2f2; border: 1.5px dashed #dc2626; color: #991b1b; padding: 4px 6px; border-radius: 4px; font-weight: 800; text-align: center; text-transform: uppercase; font-size: 7.5px; margin-bottom: 6px;">
                REVERSED &amp; VOID (${reverseReason || "Correction"})
              </div>
            ` : ""}

            <!-- Hero Amount Card (80mm Stacked) -->
            <div style="background: rgba(240, 253, 244, 0.88); border: 1.2px solid #86efac; border-radius: 6px; padding: 6px 8px; margin-bottom: 6px; text-align: center; position: relative; z-index: 1;">
              <div style="font-size: 7.5px; font-weight: 800; color: #166534; text-transform: uppercase; letter-spacing: 0.3px;">
                AMOUNT RECEIVED &amp; CREDITED
              </div>
              <div style="font-size: 15px; font-weight: 900; color: #0f172a; font-family: monospace; margin: 2px 0;">
                KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div style="font-size: 7px; color: #475569; font-weight: 600; line-height: 1.2;">
                "${convertAmountToWords(amountPaid)}"
              </div>
              <div style="margin-top: 4px; border-top: 1px dashed #86efac; padding-top: 3px; font-size: 7px; color: #166534; font-weight: 700;">
                ${paymentChannel} • Acc: ${accountNo || student.admissionNo || "EITC"}
              </div>
            </div>

            <!-- Student Particulars Card (Single Column) -->
            <div style="background: rgba(248, 250, 252, 0.88); border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; margin-bottom: 6px; position: relative; z-index: 1;">
              <div style="background: #0f172a; color: #ffffff; padding: 3px 6px; font-size: 7.5px; font-weight: 800; text-transform: uppercase;">
                STUDENT CANDIDATE PARTICULAR
              </div>
              <div style="padding: 5px 6px; font-size: 7.5px; line-height: 1.45;">
                <div><strong style="color: #64748b;">Name:</strong> <span style="font-weight: 800; color: #0f172a;">${student.fullName}</span></div>
                <div><strong style="color: #64748b;">Adm No:</strong> <span style="font-family: monospace; font-weight: 800; color: #1d4ed8;">${student.admissionNo || student.id}</span></div>
                <div><strong style="color: #64748b;">Course:</strong> <span style="font-weight: 700; color: #334155;">${student.classId || "TVETA Course"}</span></div>
                <div><strong style="color: #64748b;">Exam Card:</strong> <span style="font-weight: 800; color: ${student.isExamDebarred ? '#b91c1c' : '#166534'};">${student.isExamDebarred ? 'DEBARRED' : 'UNLOCKED'}</span></div>
                <div><strong style="color: #64748b;">Paid For:</strong> <span style="font-weight: 800; color: #1e40af;">${displayedPaidReason}</span></div>
              </div>
            </div>

            <!-- Transaction Metadata Card (Single Column) -->
            <div style="background: rgba(248, 250, 252, 0.88); border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; margin-bottom: 6px; position: relative; z-index: 1;">
              <div style="background: #0f172a; color: #ffffff; padding: 3px 6px; font-size: 7.5px; font-weight: 800; text-transform: uppercase;">
                TRANSACTION METADATA
              </div>
              <div style="padding: 5px 6px; font-size: 7.5px; line-height: 1.45;">
                <div><strong style="color: #64748b;">Payer:</strong> <span style="font-weight: 800; color: #0f172a;">${payerName || receipt.receivedBy || "Student / Parent"}</span></div>
                <div><strong style="color: #64748b;">Mobile:</strong> <span style="font-family: monospace; font-weight: 700; color: #334155;">${payerPhone || student.guardianPhone || "+254 7XX XXX XXX"}</span></div>
                <div><strong style="color: #64748b;">Txn Ref:</strong> <span style="font-family: monospace; font-weight: 900; color: #059669;">${receipt.referenceNo || "SDK938210KL"}</span></div>
                <div><strong style="color: #64748b;">Station:</strong> <span style="color: #475569;">${cashierName}</span></div>
              </div>
            </div>

            <!-- Fee Ledger Votehead Table (3 Columns) -->
            <div class="section-heading" style="font-size: 8px;">FEE VOTEHEAD ALLOCATION</div>
            <table style="width: 100%; table-layout: fixed; margin-bottom: 6px;">
              <thead>
                <tr>
                  <th style="text-align: left; width: 50%;">Description</th>
                  <th style="text-align: center; width: 20%;">Code</th>
                  <th style="text-align: right; width: 30%;">Amount (KES)</th>
                </tr>
              </thead>
              <tbody>
                ${items.map((it, idx) => `
                  <tr>
                    <td><strong>${idx + 1}. ${it.name}</strong></td>
                    <td style="text-align: center; font-family: monospace; font-size: 7px; color: #475569;">${it.code || "FEE"}</td>
                    <td style="text-align: right; font-family: monospace; font-weight: bold; color: #059669; font-size: 7.5px;">${Number(it.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                `).join("")}
                <tr style="background: #f1f5f9; font-weight: 900;">
                  <td colspan="2" style="text-align: right; font-size: 7.5px;">TOTAL:</td>
                  <td style="text-align: right; font-family: monospace; font-size: 8.5px; color: #059669;">KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>

            <!-- Balance Reconciliation Box (Stacked) -->
            <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 5px 6px; margin-bottom: 6px; font-size: 7.5px; line-height: 1.5;">
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b; font-weight: 700;">PREVIOUS ARREARS:</span>
                <span style="font-family: monospace; font-weight: 800; color: #0f172a;">KES ${calculatedPrior.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #166534; font-weight: 700;">LESS THIS PAYMENT:</span>
                <span style="font-family: monospace; font-weight: 800; color: #166534;">- KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div style="display: flex; justify-content: space-between; border-top: 1px dashed #cbd5e1; padding-top: 2px; margin-top: 2px;">
                <span style="color: ${calculatedNew > 0 ? '#b91c1c' : '#166534'}; font-weight: 900;">NEW BALANCE:</span>
                <span style="font-family: monospace; font-weight: 900; color: ${calculatedNew > 0 ? '#b91c1c' : '#166534'};">KES ${calculatedNew.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            <!-- Compliance & Stamp -->
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 4px 6px; font-size: 6.8px; color: #64748b; text-align: center; margin-bottom: 6px; line-height: 1.3;">
              KRA PIN: ${profile.kraPin || "P051892341Z"} | eTIMS: ETIMS-EITC-POS-01<br/>
              Reconciled with Safaricom Daraja API
              <div style="height: 16px; border-bottom: 1px solid #0f172a; margin: 4px 20px 2px 20px;"></div>
              <span style="font-weight: 700; color: #0f172a;">Chief Finance Officer / Registrar Accounts Seal</span>
            </div>

            <!-- Official Footer (80mm) -->
            ${footerHtml}
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `;
  }

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Official Payment Receipt - ${receipt.id || receipt.referenceNo}</title>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        ${stylesHtml}
      </head>
      <body>
        <div class="page-container">
          <!-- Print Control Button Bar -->
          <div class="no-print" style="text-align: right; margin-bottom: 14px;">
            <button onclick="window.print()" style="background: #0f172a; color: #ffffff; border: none; padding: 8px 18px; border-radius: 8px; font-size: 11px; font-weight: bold; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
              <span>Print Official Receipt</span>
            </button>
          </div>

          <!-- Official Institutional Letterhead -->
          ${letterheadHtml}

          <!-- Reversed Watermark Banner -->
          ${isReversed ? `
            <div style="background: #fef2f2; border: 2px dashed #dc2626; color: #991b1b; padding: 8px 12px; border-radius: 8px; font-weight: 900; text-align: center; text-transform: uppercase; font-size: 12px; margin-bottom: 12px;">
              THIS RECEIPT IS OFFICIALLY REVERSED & VOID (Reason: ${reverseReason || "Administrative Correction"})
            </div>
          ` : ""}

          <!-- Hero Amount Card -->
          <div style="background: rgba(240, 253, 244, 0.88); backdrop-filter: blur(2px); border: 1.5px solid #86efac; border-radius: 10px; padding: 12px 16px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: gap: 12px; position: relative; z-index: 1;">
            <div>
              <div style="font-size: 9px; font-weight: 800; color: #166534; text-transform: uppercase; letter-spacing: 0.5px;">
                TOTAL AMOUNT RECEIVED & CREDITED
              </div>
              <div style="font-size: 22px; font-weight: 900; color: #0f172a; font-family: monospace; margin: 3px 0;">
                KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div style="font-size: 8.5px; color: #475569; font-weight: 600;">
                Amount in Words: <em>"${convertAmountToWords(amountPaid)}"</em>
              </div>
            </div>

            <div style="background: rgba(255, 255, 255, 0.90); border: 1px solid #16a34a; border-radius: 8px; padding: 8px 12px; text-align: center; min-width: 170px;">
              <div style="font-size: 9px; font-weight: 900; color: #166534; text-transform: uppercase;">PAYMENT RECONCILED</div>
              <div style="font-size: 8px; font-family: monospace; color: #475569; margin-top: 2px;">Channel: ${paymentChannel}</div>
              <div style="font-size: 8px; font-family: monospace; color: #0f172a; font-weight: 700;">Account: ${accountNo || student.admissionNo || "EITC"}</div>
            </div>
          </div>

          <!-- Metadata 2-Column Grid -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; position: relative; z-index: 1;">
            <!-- Student Particulars -->
            <div style="background: rgba(248, 250, 252, 0.88); backdrop-filter: blur(2px); border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
              <div style="background: #0f172a; color: #ffffff; padding: 5px 10px; font-size: 9px; font-weight: 800; text-transform: uppercase;">
                STUDENT CANDIDATE PARTICULAR
              </div>
              <div style="padding: 8px 10px; font-size: 9px; line-height: 1.6;">
                <div><strong style="color: #64748b;">Student Name:</strong> <span style="font-weight: 800; color: #0f172a;">${student.fullName}</span></div>
                <div><strong style="color: #64748b;">Admission No:</strong> <span style="font-family: monospace; font-weight: 800; color: #1d4ed8;">${student.admissionNo || student.id}</span></div>
                <div><strong style="color: #64748b;">Enrolled Course:</strong> <span style="font-weight: 700; color: #334155;">${student.classId || "TVETA Certificate / Diploma"}</span></div>
                <div><strong style="color: #64748b;">Academic Session:</strong> <span style="color: #475569;">${profile.currentYearId || "2026"} (Term 1)</span></div>
                <div><strong style="color: #64748b;">Exam Clearance:</strong> <span style="font-weight: 800; color: ${student.isExamDebarred ? '#b91c1c' : '#166534'};">${student.isExamDebarred ? 'PENDING CLEARANCE' : 'ACCESS CARD UNLOCKED'}</span></div>
                <div style="margin-top: 4px; padding-top: 4px; border-top: 1px dashed #cbd5e1;"><strong style="color: #64748b;">Being Payment For:</strong> <span style="font-weight: 800; color: #1e40af; background: rgba(239, 246, 255, 0.9); padding: 2px 6px; border-radius: 4px; border: 1px solid #bfdbfe; font-size: 8.5px;">${displayedPaidReason}</span></div>
              </div>
            </div>

            <!-- Transaction & Payer Metadata -->
            <div style="background: rgba(248, 250, 252, 0.88); backdrop-filter: blur(2px); border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
              <div style="background: #0f172a; color: #ffffff; padding: 5px 10px; font-size: 9px; font-weight: 800; text-transform: uppercase;">
                PAYER & TRANSACTION METADATA
              </div>
              <div style="padding: 8px 10px; font-size: 9px; line-height: 1.6;">
                <div><strong style="color: #64748b;">Payer / Depositor:</strong> <span style="font-weight: 800; color: #0f172a;">${payerName || receipt.receivedBy || "Student / Parent"}</span></div>
                <div><strong style="color: #64748b;">Payer Mobile Line:</strong> <span style="font-family: monospace; font-weight: 700; color: #334155;">${payerPhone || student.guardianPhone || student.medicalInfo?.emergencyContactPhone || "+254 7XX XXX XXX"}</span></div>
                <div><strong style="color: #64748b;">M-Pesa Txn Ref:</strong> <span style="font-family: monospace; font-weight: 900; color: #059669;">${receipt.referenceNo || "SDK938210KL"}</span></div>
                <div><strong style="color: #64748b;">Payment Channel:</strong> <span style="color: #334155;">Paybill ${paybill} (${(profile as any).bankName || "NCBA Bank Kenya PLC"})</span></div>
                <div><strong style="color: #64748b;">Cashier Station:</strong> <span style="color: #475569;">${cashierName} (${cashierRole})</span></div>
              </div>
            </div>
          </div>

          <!-- Fee Ledger Votehead Table -->
          <div class="section-heading">FEE LEDGER VOTEHEAD ALLOCATIONS</div>
          <table>
            <thead>
              <tr>
                <th style="text-align: left; width: 38%;">Item / Fee Votehead Description</th>
                <th style="text-align: left; width: 22%;">Academic Period</th>
                <th style="text-align: center; width: 14%;">Votehead Code</th>
                <th style="text-align: right; width: 14%;">Amount Paid</th>
                <th style="text-align: right; width: 12%;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((it, idx) => {
                return `
                  <tr>
                    <td><strong>${idx + 1}. ${it.name}</strong></td>
                    <td>2026 Academic Year</td>
                    <td style="text-align: center; font-family: monospace; font-weight: bold; color: #475569;">${it.code || "FEE"}</td>
                    <td style="text-align: right; font-family: monospace; font-weight: bold; color: #059669;">KES ${Number(it.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td style="text-align: right; font-weight: 800; color: #166534; font-size: 8px;">PAID &amp; CREDITED</td>
                  </tr>
                `;
              }).join("")}
              <tr style="background: #f1f5f9; font-weight: 900;">
                <td colspan="3" style="text-align: right; text-transform: uppercase; font-size: 9.5px;">TOTAL RECEIPT VALUE CREDITED:</td>
                <td style="text-align: right; font-family: monospace; font-size: 11px; color: #059669;">KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                <td></td>
              </tr>
            </tbody>
          </table>

          <!-- Balance Reconciliation Box -->
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; margin-bottom: 14px; text-align: center;">
            <div>
              <div style="font-size: 8px; font-weight: 800; color: #64748b; text-transform: uppercase;">PREVIOUS OUTSTANDING ARREARS</div>
              <div style="font-size: 13px; font-weight: 900; font-family: monospace; color: #0f172a; margin-top: 3px;">KES ${calculatedPrior.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
            </div>
            <div style="border-left: 1px solid #cbd5e1; border-right: 1px solid #cbd5e1;">
              <div style="font-size: 8px; font-weight: 800; color: #166534; text-transform: uppercase;">LESS: THIS PAYMENT</div>
              <div style="font-size: 13px; font-weight: 900; font-family: monospace; color: #166534; margin-top: 3px;">- KES ${amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
            </div>
            <div>
              <div style="font-size: 8px; font-weight: 800; color: ${calculatedNew > 0 ? '#b91c1c' : '#166534'}; text-transform: uppercase;">NEW OUTSTANDING BALANCE</div>
              <div style="font-size: 13px; font-weight: 900; font-family: monospace; color: ${calculatedNew > 0 ? '#b91c1c' : '#166534'}; margin-top: 3px;">KES ${calculatedNew.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
            </div>
          </div>

          <!-- Compliance Notes & Stamp -->
          <div style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 12px; margin-bottom: 8px;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; font-size: 8px; color: #64748b; line-height: 1.5;">
              <strong style="color: #0f172a; display: block; margin-bottom: 3px; font-size: 8.5px;">INSTITUTIONAL TERMS & KRA eTIMS COMPLIANCE:</strong>
              1. All cashiered receipts are official, sequential, and immutable.<br/>
              2. Payments are reconciled in real-time with Safaricom Daraja API.<br/>
              3. KRA PIN: ${profile.kraPin || "P051892341Z"} | eTIMS Device: ETIMS-EITC-POS-01 | TVETA MIS: ${profile.nemisCode || "TVET-COL-10023"}<br/>
              4. Cashier: ${cashierName} (${cashierRole})
            </div>

            <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; text-align: center;">
              <div style="font-size: 8px; font-weight: 800; color: #0f172a; text-transform: uppercase;">AUTHORIZED OFFICIAL SIGNATURE & STAMP</div>
              <div style="height: 24px; border-bottom: 1px solid #0f172a; margin: 4px 20px 2px 20px;"></div>
              <div style="font-size: 7.5px; color: #64748b;">Chief Finance Officer / Registrar Accounts Seal</div>
            </div>
          </div>

          <!-- Official Unified Footer -->
          ${footerHtml}
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
    </html>
  `;
}

/**
 * Triggers direct vector printing of the official receipt.
 * 100% pixel-perfect match to the downloaded PDF with zero 'about:blank' artifacts.
 */
export function printOfficialReceipt(data: ReceiptPdfData): void {
  const doc = generateOfficialReceiptPDF(data, false);
  const receiptNo = data.receipt.receiptNumber || data.receipt.id || data.receipt.referenceNo || "EITC";
  printDirectPdf(doc, `Official_Fee_Receipt_${receiptNo}`);
}

/**
 * Convenience helper to print 80mm POS thermal receipt directly via vector PDF.
 */
export function printOfficial80mmReceipt(data: ReceiptPdfData): void {
  const doc = generateOfficialReceiptPDF({ ...data, paperSize: "80mm" }, false);
  const receiptNo = data.receipt.receiptNumber || data.receipt.id || data.receipt.referenceNo || "EITC";
  printDirectPdf(doc, `Official_Receipt_80mm_${receiptNo}`);
}

/**
 * Convenience helper to generate 80mm POS thermal PDF receipt directly
 */
export function generateOfficial80mmReceiptPDF(data: ReceiptPdfData, saveAtEnd: boolean = true): jsPDF {
  return generateOfficialReceiptPDF({ ...data, paperSize: "80mm" }, saveAtEnd);
}
