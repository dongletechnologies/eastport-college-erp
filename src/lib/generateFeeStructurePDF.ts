/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Official Fee Structure PDF & Print Generator
 * Eastport International Training College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Generates unified, high-definition official Fee Structure documents with complete
 * TVETA accreditation metadata, vote-head line itemization across terms, installment milestones,
 * authorized Kenyan bank payment channels, and Safaricom Lipa Na M-Pesa Paybill.
 */

import { jsPDF } from "jspdf";
import { FeeStructure, FeeStructureVoteHeadItem, SchoolProfile } from "../types";
import { drawStandardPdfHeader, addEastportCollegeFooterToPdf } from "./logoPresets";
import { printDirectPdf } from "./pdfPrintUtils";

export interface FeeStructurePdfOptions {
  feeStructure: FeeStructure;
  profile?: SchoolProfile;
  includeInstallments?: boolean;
  includePaymentChannels?: boolean;
  notesOverride?: string[];
  preparedBy?: string;
}

export function generateFeeStructurePDF(options: FeeStructurePdfOptions): jsPDF {
  const { feeStructure, profile, includeInstallments = true, includePaymentChannels = true } = options;
  const doc = new jsPDF("p", "mm", "a4");

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;

  // 1. Unified Institutional Header
  drawStandardPdfHeader(doc, {
    profile,
    title: "OFFICIAL FEE STRUCTURE",
    subtitle: `${feeStructure.academicYear || "2026/2027"} ACADEMIC SCHEDULE`,
    docRef: feeStructure.code || `FS-${feeStructure.courseCode || feeStructure.id || "GEN"}`
  });

  let curY = 38;

  // 2. Programme & Cohort Specification Dossier Box
  const dossierH = feeStructure.perSubjectRate ? 31 : 28;
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, curY, contentWidth, dossierH, 2, 2, "FD");

  // Accent stripe on the left of details box
  doc.setFillColor(15, 23, 42); // slate-900
  doc.roundedRect(margin, curY, 2.5, dossierH, 1, 1, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text("PROGRAMME:", margin + 5, curY + 5.2);
  doc.text("FACULTY / DEPT:", margin + 5, curY + 10.8);
  doc.text("ENTRY REQUIREMENT:", margin + 5, curY + 16.4);
  doc.text("STUDY MODE:", margin + 5, curY + 22.0);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(51, 65, 85);
  const progTitle = feeStructure.title || feeStructure.courseCode || "General Technical Programme";
  doc.text(progTitle, margin + 36, curY + 5.2, { maxWidth: 78 });
  doc.text(feeStructure.facultyDepartment || "Eastport TVET Faculty", margin + 36, curY + 10.8, { maxWidth: 78 });
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(feeStructure.entryRequirement || "KCSE C- & Above (Standard TVET Direct Intake)", margin + 36, curY + 16.4, { maxWidth: 78 });
  doc.setFont("helvetica", "normal");
  doc.setTextColor(51, 65, 85);
  doc.text(feeStructure.modeOfStudy || "Regular Full-Time (Day Scholar)", margin + 36, curY + 22.0);

  // Right column of Dossier
  const col2X = margin + 116;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("LEVEL / STAGE:", col2X, curY + 5.2);
  doc.text("TOTAL DURATION:", col2X, curY + 10.8);
  doc.text("AWARDING BODY:", col2X, curY + 16.4);
  doc.text("ACADEMIC YEAR:", col2X, curY + 22.0);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(51, 65, 85);
  doc.text(feeStructure.level || "Diploma / Certificate", col2X + 28, curY + 5.2);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(feeStructure.durationTerms || "8 Terms / 2.5 - 3 Years", col2X + 28, curY + 10.8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(51, 65, 85);
  doc.text(feeStructure.examBody || "KNEC / TVET-CDACC", col2X + 28, curY + 16.4);
  doc.text(feeStructure.academicYear || "2026/2027", col2X + 28, curY + 22.0);

  // Status Badge
  const status = feeStructure.status || "Approved";
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.setDrawColor(16, 185, 129); // emerald-500
  doc.roundedRect(col2X + 46, curY + 18.5, 26, 4.5, 1, 1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.0);
  doc.setTextColor(4, 120, 87); // emerald-700
  doc.text(status.toUpperCase(), col2X + 59, curY + 21.8, { align: "center" });

  if (feeStructure.perSubjectRate) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(margin + 5, curY + 24.5, contentWidth - 10, 5, 1, 1, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(180, 83, 9);
    doc.text(`MODULAR EXAM RATE: KES ${feeStructure.perSubjectRate.toLocaleString()} PER SUBJECT (KASNEB / CHRP / INTERNATIONAL EXAM DIET)`, margin + contentWidth / 2, curY + 28.0, { align: "center" });
  }

  curY += dossierH + 3.5;

  // 3. Itemized Vote-Head Breakdown Table
  const voteheads: FeeStructureVoteHeadItem[] = feeStructure.voteheadItems && feeStructure.voteheadItems.length > 0
    ? feeStructure.voteheadItems
    : [
        {
          id: "vh-tui",
          voteheadCode: "TUI",
          name: "Tuition Fees & Learning Modules",
          term1Amount: Math.round(feeStructure.totalAmount * 0.45) || 15000,
          term2Amount: Math.round(feeStructure.totalAmount * 0.35) || 11000,
          term3Amount: Math.round(feeStructure.totalAmount * 0.20) || 7000,
          totalAnnualAmount: feeStructure.totalAmount || 33000,
          isMandatory: true,
          category: "Tuition"
        },
        {
          id: "vh-exm",
          voteheadCode: "EXM",
          name: "TVET CDACC / KNEC Assessment Levy",
          term1Amount: 3000,
          term2Amount: 2000,
          term3Amount: 1000,
          totalAnnualAmount: 6000,
          isMandatory: true,
          category: "Statutory / Assessment"
        },
        {
          id: "vh-prac",
          voteheadCode: "PRAC",
          name: "Practical Lab & Workshop Consumables",
          term1Amount: 2500,
          term2Amount: 1500,
          term3Amount: 1000,
          totalAnnualAmount: 5000,
          isMandatory: true,
          category: "Practical & Consumables"
        },
        {
          id: "vh-act",
          voteheadCode: "ACT",
          name: "Student Co-Curricular & Sports Fund",
          term1Amount: 1000,
          term2Amount: 500,
          term3Amount: 500,
          totalAnnualAmount: 2000,
          isMandatory: true,
          category: "Student Welfare & Amenities"
        },
        {
          id: "vh-lib",
          voteheadCode: "LIB",
          name: "Library, e-Resources & ICT Resource Fund",
          term1Amount: 1500,
          term2Amount: 1000,
          term3Amount: 500,
          totalAnnualAmount: 3000,
          isMandatory: true,
          category: "Student Welfare & Amenities"
        },
        {
          id: "vh-reg",
          voteheadCode: "REG",
          name: "Student Biometric ID Card & Dossier (New Intakes)",
          term1Amount: 1500,
          term2Amount: 0,
          term3Amount: 0,
          totalAnnualAmount: 1500,
          isMandatory: true,
          category: "Statutory / Assessment"
        },
        {
          id: "vh-med",
          voteheadCode: "MED",
          name: "Medical, First-Aid & Sanatorium Emergency Insurance",
          term1Amount: 1000,
          term2Amount: 500,
          term3Amount: 500,
          totalAnnualAmount: 2000,
          isMandatory: true,
          category: "Student Welfare & Amenities"
        },
        {
          id: "vh-cau",
          voteheadCode: "CAU",
          name: "Caution Money (One-time, Refundable on Clearance)",
          term1Amount: 1000,
          term2Amount: 0,
          term3Amount: 0,
          totalAnnualAmount: 1000,
          isMandatory: true,
          category: "Statutory / Assessment"
        }
      ];

  // Table Header
  const colW = {
    code: 16,
    name: 76,
    cat: 24,
    t1: 18,
    t2: 18,
    t3: 18,
    ann: 20
  };

  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(margin, curY, contentWidth, 7, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(255, 255, 255);
  doc.text("VOTEHEAD", margin + 2, curY + 4.8);
  doc.text("ITEM DESCRIPTION", margin + colW.code + 2, curY + 4.8);
  doc.text("CATEGORY", margin + colW.code + colW.name + 2, curY + 4.8);
  doc.text("TERM I (KES)", margin + colW.code + colW.name + colW.cat + colW.t1 - 1, curY + 4.8, { align: "right" });
  doc.text("TERM II (KES)", margin + colW.code + colW.name + colW.cat + colW.t1 + colW.t2 - 1, curY + 4.8, { align: "right" });
  doc.text("TERM III (KES)", margin + colW.code + colW.name + colW.cat + colW.t1 + colW.t2 + colW.t3 - 1, curY + 4.8, { align: "right" });
  doc.text("ANNUAL (KES)", margin + contentWidth - 1, curY + 4.8, { align: "right" });

  curY += 7;

  let sumT1 = 0;
  let sumT2 = 0;
  let sumT3 = 0;
  let sumAnnual = 0;

  voteheads.forEach((vh, idx) => {
    const isEven = idx % 2 === 0;
    doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(margin, curY, contentWidth, 5.5, "F");

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, curY + 5.5, margin + contentWidth, curY + 5.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42);
    doc.text(vh.voteheadCode, margin + 2, curY + 3.8);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 41, 59);
    doc.text(vh.name, margin + colW.code + 2, curY + 3.8, { maxWidth: colW.name - 4 });

    doc.setFontSize(5.8);
    doc.setTextColor(100, 116, 139);
    doc.text(vh.category || "General", margin + colW.code + colW.name + 2, curY + 3.8, { maxWidth: colW.cat - 3 });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42);
    doc.text(vh.term1Amount > 0 ? vh.term1Amount.toLocaleString() : "-", margin + colW.code + colW.name + colW.cat + colW.t1 - 1, curY + 3.8, { align: "right" });
    doc.text(vh.term2Amount > 0 ? vh.term2Amount.toLocaleString() : "-", margin + colW.code + colW.name + colW.cat + colW.t1 + colW.t2 - 1, curY + 3.8, { align: "right" });
    doc.text(vh.term3Amount > 0 ? vh.term3Amount.toLocaleString() : "-", margin + colW.code + colW.name + colW.cat + colW.t1 + colW.t2 + colW.t3 - 1, curY + 3.8, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setTextColor(5, 150, 105); // emerald-600
    doc.text(vh.totalAnnualAmount.toLocaleString(), margin + contentWidth - 1, curY + 3.8, { align: "right" });

    sumT1 += vh.term1Amount;
    sumT2 += vh.term2Amount;
    sumT3 += vh.term3Amount;
    sumAnnual += vh.totalAnnualAmount;

    curY += 5.5;
  });

  // Grand Total Summary Row
  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(margin, curY, contentWidth, 7, "F");
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.4);
  doc.line(margin, curY, margin + contentWidth, curY);
  doc.line(margin, curY + 7, margin + contentWidth, curY + 7);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(15, 23, 42);
  doc.text("GRAND TOTAL FEES (KENYA SHILLINGS):", margin + 4, curY + 4.8);

  doc.text(`KES ${sumT1.toLocaleString()}`, margin + colW.code + colW.name + colW.cat + colW.t1 - 1, curY + 4.8, { align: "right" });
  doc.text(`KES ${sumT2.toLocaleString()}`, margin + colW.code + colW.name + colW.cat + colW.t1 + colW.t2 - 1, curY + 4.8, { align: "right" });
  doc.text(`KES ${sumT3.toLocaleString()}`, margin + colW.code + colW.name + colW.cat + colW.t1 + colW.t2 + colW.t3 - 1, curY + 4.8, { align: "right" });

  doc.setTextColor(4, 120, 87); // emerald-700
  doc.text(`KES ${sumAnnual.toLocaleString()}`, margin + contentWidth - 1, curY + 4.8, { align: "right" });

  curY += 10;

  // 4. Installment Milestones & Payment Schedule
  if (includeInstallments) {
    const installments = feeStructure.installments && feeStructure.installments.length > 0
      ? feeStructure.installments
      : [
          {
            installmentNumber: 1,
            title: "1st Installment (Admission & Term Reporting)",
            percentage: 50,
            dueDateDescription: "Due upon reporting / registration (Minimum 50% required)",
            minAmountRequired: Math.round(sumT1 * 0.5)
          },
          {
            installmentNumber: 2,
            title: "2nd Installment (Mid-Term Evaluation)",
            percentage: 30,
            dueDateDescription: "Due by Week 6 of the academic term",
            minAmountRequired: Math.round(sumT1 * 0.3)
          },
          {
            installmentNumber: 3,
            title: "3rd Installment (Pre-Assessment Clearance)",
            percentage: 20,
            dueDateDescription: "Due prior to issuance of TVET Assessment Examination Card",
            minAmountRequired: Math.round(sumT1 * 0.2)
          }
        ];

    doc.setFillColor(254, 243, 199); // amber-100
    doc.setDrawColor(245, 158, 11); // amber-500
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, curY, contentWidth, 19, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(146, 64, 14); // amber-900
    doc.text("TERMLY PAYMENT INSTALLMENT POLICY & CLEARANCE SCHEDULE:", margin + 4, curY + 4.5);

    const instW = (contentWidth - 8) / installments.length;
    installments.forEach((inst, idx) => {
      const instX = margin + 4 + idx * instW;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${inst.title}:`, instX, curY + 8.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(5.8);
      doc.setTextColor(71, 85, 105);
      doc.text(`${inst.percentage}% of Term Fee (KES ${Math.round((sumT1 * inst.percentage) / 100).toLocaleString()})`, instX, curY + 12.0);
      doc.text(inst.dueDateDescription, instX, curY + 15.5, { maxWidth: instW - 2 });
    });

    curY += 22;
  }

  // 5. Authorized Payment Channels (NCBA Bank & M-Pesa Paybill)
  if (includePaymentChannels) {
    const bankBoxW = (contentWidth - 4) / 2;

    // NCBA Bank Account Box
    doc.setFillColor(240, 249, 255); // sky-50
    doc.setDrawColor(186, 230, 253); // sky-200
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, curY, bankBoxW, 25, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(3, 105, 161); // sky-700
    doc.text("DIRECT BANK DEPOSIT / EFT CHANNELS:", margin + 4, curY + 4.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42);
    doc.text("BANK NAME:", margin + 4, curY + 9.5);
    doc.text("ACCOUNT NO:", margin + 4, curY + 14.0);
    doc.text("ACCOUNT NAME:", margin + 4, curY + 18.5);
    doc.text("BRANCH:", margin + 4, curY + 23.0);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(51, 65, 85);
    doc.text(profile?.bankName || "NCBA Bank Kenya PLC", margin + 28, curY + 9.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(profile?.bankAccountNo || "1002938475", margin + 28, curY + 14.0);
    doc.setFont("helvetica", "normal");
    doc.text(profile?.bankAccountName || "EASTPORT INTERNATIONAL TRAINING COLLEGE", margin + 28, curY + 18.5, { maxWidth: bankBoxW - 30 });
    doc.text(profile?.bankBranch || "Kericho CBD Branch / Nairobi", margin + 28, curY + 23.0);

    // M-Pesa Paybill Box
    const mpesaBoxX = margin + bankBoxW + 4;
    doc.setFillColor(240, 253, 244); // emerald-50
    doc.setDrawColor(187, 247, 208); // emerald-200
    doc.roundedRect(mpesaBoxX, curY, bankBoxW, 25, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(21, 128, 61); // emerald-700
    doc.text("SAFARICOM LIPA NA M-PESA (24/7 INSTANT):", mpesaBoxX + 4, curY + 4.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42);
    doc.text("PAYBILL NO:", mpesaBoxX + 4, curY + 9.5);
    doc.text("ACCOUNT NO:", mpesaBoxX + 4, curY + 14.0);
    doc.text("SECURITY NOTE:", mpesaBoxX + 4, curY + 18.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(4, 120, 87);
    doc.text(profile?.mpesaPaybill || "888880", mpesaBoxX + 28, curY + 9.5);
    doc.setTextColor(15, 23, 42);
    doc.text("Student Admission Number (e.g. ADM-0492)", mpesaBoxX + 28, curY + 14.0);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.8);
    doc.setTextColor(71, 85, 105);
    doc.text("No cash payments are accepted at the college accounts desk for security compliance. M-Pesa SMS and bank deposit slips must be surrendered for physical or e-receipting.", mpesaBoxX + 28, curY + 18.5, { maxWidth: bankBoxW - 32 });

    curY += 28;
  }

  // 5b. Prescribed Practical Requirements, Toolkits & Official Faculty Attire
  const hasPracticals = (feeStructure.practicalRequirements && feeStructure.practicalRequirements.length > 0) || (feeStructure.uniformRequirements && feeStructure.uniformRequirements.length > 0);
  if (hasPracticals) {
    const boxW = (contentWidth - 4) / 2;
    const pracItems = (feeStructure.practicalRequirements || []).slice(0, 4);
    const unifItems = (feeStructure.uniformRequirements || []).slice(0, 4);
    const boxH = Math.max(22, Math.max(pracItems.length, unifItems.length) * 3.8 + 8);

    // If page overflow would occur with notes box, add page
    if (curY + boxH + 30 > 280) {
      doc.addPage();
      curY = 20;
    }

    // Practical Toolkits Box
    doc.setFillColor(255, 251, 235); // amber-50
    doc.setDrawColor(251, 191, 36); // amber-400
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, curY, boxW, boxH, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(180, 83, 9); // amber-700
    doc.text(`PRACTICAL TOOLS & MATERIALS (LEVY: KES ${(feeStructure.practicalFeePerTerm || 5000).toLocaleString()}/TERM):`, margin + 3, curY + 4.2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.0);
    doc.setTextColor(71, 85, 105);
    let pY = curY + 7.8;
    pracItems.forEach(item => {
      doc.text(`• ${item}`, margin + 3, pY, { maxWidth: boxW - 6 });
      pY += 3.5;
    });

    // Official Uniforms Box
    const unifX = margin + boxW + 4;
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.roundedRect(unifX, curY, boxW, boxH, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text("OFFICIAL FACULTY ATTIRE & SAFETY UNIFORMS:", unifX + 3, curY + 4.2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.0);
    doc.setTextColor(71, 85, 105);
    let uY = curY + 7.8;
    unifItems.forEach(item => {
      doc.text(`• ${item}`, unifX + 3, uY, { maxWidth: boxW - 6 });
      uY += 3.5;
    });

    curY += boxH + 3.0;
  }

  // 6. Regulatory Notes, HEF/Bursary Guidance & Official Verification Stamp
  const stampBoxW = 60;
  const notesW = contentWidth - stampBoxW - 4;

  // Notes Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, curY, notesW, 27, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("TERMS OF PAYMENT & STATUTORY REGULATIONS:", margin + 3, curY + 4.2);

  const defaultNotes = [
    "1. All fees must be deposited directly into designated college bank accounts or via Paybill 888880.",
    "2. KUCCPS, Higher Education Financing (HEF / HELB), and NG-CDF Bursaries are accepted and credited on clearance.",
    "3. Examination assessment cards will only be issued upon 100% completion of the applicable termly fee.",
    "4. Caution money is refundable upon official college clearance and surrender of student identification cards.",
    "5. Fee structures are subject to annual review by the Board of Management under TVETA capitation guidelines."
  ];

  const notesToPrint = options.notesOverride || feeStructure.notes || defaultNotes;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.2);
  doc.setTextColor(71, 85, 105);
  let noteY = curY + 7.5;
  notesToPrint.slice(0, 5).forEach(note => {
    doc.text(note, margin + 3, noteY, { maxWidth: notesW - 6 });
    noteY += 3.8;
  });

  // Stamp & Verification Box
  const stampX = margin + notesW + 4;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(stampX, curY, stampBoxW, 27, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("ACCOUNTS VERIFICATION & STAMP", stampX + 3, curY + 4.2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Authorized by: ${feeStructure.approvedBy || "Bursar / Accounts Dept"}`, stampX + 3, curY + 8.5);
  doc.text(`Approval Date: ${feeStructure.approvedDate || new Date().toLocaleDateString("en-KE")}`, stampX + 3, curY + 12.0);
  doc.text(`KRA PIN: ${profile?.kraPin || "P051892341Z"}`, stampX + 3, curY + 15.5);

  // Dashed signature box
  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.roundedRect(stampX + 3, curY + 18, stampBoxW - 6, 7, 1, 1, "D");
  doc.setLineDashPattern([], 0);
  doc.setFontSize(5.0);
  doc.setTextColor(148, 163, 184);
  doc.text("Official College Seal & Signature", stampX + (stampBoxW / 2), curY + 22.5, { align: "center" });

  // Unified Institutional Footer
  addEastportCollegeFooterToPdf(doc, profile?.name);

  return doc;
}

export function downloadOfficialFeeStructurePDF(feeStructure: FeeStructure, profile?: SchoolProfile): void {
  try {
    const doc = generateFeeStructurePDF({ feeStructure, profile });
    const safeTitle = (feeStructure.code || feeStructure.courseCode || feeStructure.id || "FEE_STRUCTURE").replace(/[/\\?%*:|"<>]/g, "_");
    doc.save(`Fee_Structure_${safeTitle}.pdf`);
  } catch (err) {
    console.error("Error generating Fee Structure PDF:", err);
    throw err;
  }
}

export function printOfficialFeeStructure(feeStructure: FeeStructure, profile?: SchoolProfile): void {
  try {
    const doc = generateFeeStructurePDF({ feeStructure, profile });
    const nameClean = (feeStructure.title || feeStructure.code || feeStructure.courseCode || feeStructure.id || "Fee_Schedule").replace(/[/\\?%*:|"<>]/g, "_").replace(/\s+/g, "_");
    printDirectPdf(doc, `Official_Fee_Structure_${nameClean}`);
  } catch (err) {
    console.error("Error printing Fee Structure:", err);
    throw err;
  }
}
