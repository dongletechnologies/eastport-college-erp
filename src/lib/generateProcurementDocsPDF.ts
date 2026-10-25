/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Official Procurement & Supply Chain Documents PDF Generator Suite
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Generates unified, high-definition official PDF documents for:
 * - Goods Received Notes (GRN)
 * - Payment Vouchers (PV)
 * - Vendor Account Statements & Ledgers
 * - Departmental Procurement Requisitions
 * - Procurement Audit & Compliance Reports
 */

import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import {
  GoodsReceivedNote,
  GRNItem,
  PurchaseOrder,
  PurchaseOrderItem,
  ProcurementPaymentVoucher,
  SupplierInvoice,
  ProcurementRequisition,
  ProcurementRequisitionItem,
  SchoolProfile
} from "../types";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "./eastportLogoBase64";
import { addEastportCollegeFooterToPdf } from "./logoPresets";
import { getInstitutionProfile } from "../utils/officialLetterhead";
import { convertAmountToWords } from "./generateReceiptPDF";

// -----------------------------------------------------------------------------
// 1. GOODS RECEIVED NOTE (GRN) PDF GENERATOR
// -----------------------------------------------------------------------------

export interface GenerateGrnPDFOptions {
  grn: GoodsReceivedNote;
  po?: PurchaseOrder;
  items?: GRNItem[] | PurchaseOrderItem[];
  profile?: SchoolProfile;
  saveAtEnd?: boolean;
}

export async function generateOfficialGrnPDF(options: GenerateGrnPDFOptions): Promise<jsPDF> {
  const { grn, po, items = [], saveAtEnd = true } = options;
  const profile = options.profile || getInstitutionProfile();

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 7;
  const contentWidth = pageWidth - margin * 2;

  // Frame
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.7);
  doc.rect(margin, margin, contentWidth, pageHeight - margin * 2);
  doc.setDrawColor(241, 245, 249);
  doc.setLineWidth(0.3);
  doc.rect(margin + 1.2, margin + 1.2, contentWidth - 2.4, pageHeight - margin * 2 - 2.4);

  // Watermark
  try {
    doc.saveGraphicsState?.();
    if ((doc as any).setGState) (doc as any).setGState(new (doc as any).GState({ opacity: 0.07 }));
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", 65, 110, 80, 80);
    doc.restoreGraphicsState?.();
  } catch {}

  // Top Ribbon
  const yStart = margin + 1.2;
  doc.setFillColor(15, 23, 42);
  doc.rect(margin + 1.2, yStart, contentWidth - 2.4, 1.2, "F");
  doc.setFillColor(217, 119, 6);
  doc.rect(margin + 1.2, yStart + 1.2, contentWidth - 2.4, 0.4, "F");

  // Letterhead
  const headerHeight = 25;
  const logoRadius = 7.5;
  const logoCenterX = margin + 12;
  const logoCenterY = yStart + 3 + (headerHeight / 2) - 1.5;

  doc.setFillColor(255, 255, 255);
  doc.circle(logoCenterX, logoCenterY, logoRadius, "F");
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.35);
  doc.circle(logoCenterX, logoCenterY, logoRadius, "S");

  try {
    const logoImgSize = logoRadius * 1.7;
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", logoCenterX - logoImgSize / 2, logoCenterY - logoImgSize / 2, logoImgSize, logoImgSize);
  } catch {}

  const textLeftX = logoCenterX + logoRadius + 4;
  const schName = (profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase();

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(schName, textLeftX, yStart + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.6);
  doc.setTextColor(180, 83, 9);
  doc.text(`"${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS, TECHNOLOGY & INNOVATION"}"`, textLeftX, yStart + 9.0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.0);
  doc.setTextColor(51, 65, 85);
  doc.text(`TVETA ACCREDITED  •  REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}  •  KNEC CENTRE: ${profile.knecCode || "401002"}`, textLeftX, yStart + 12.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Address: ${profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD"}`, textLeftX, yStart + 16.0);
  doc.text(`Tel: ${profile.phone || "0757 478 077 / 0787 185 959"}   |   Email: ${profile.email || "eastportinternationalcollege@gmail.com"}`, textLeftX, yStart + 19.0);

  // Right Box
  const boxWidth = 62;
  const boxX = pageWidth - margin - 1.2 - boxWidth;
  const boxY = yStart + 2.5;

  doc.setFillColor(248, 250, 252);
  doc.rect(boxX, boxY, boxWidth, headerHeight - 3.5, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(boxX, boxY, boxWidth, headerHeight - 3.5, "S");

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text("GOODS RECEIVED NOTE (GRN)", boxX + boxWidth / 2, boxY + 5.0, { align: "center" });

  doc.setFontSize(5.2);
  doc.setTextColor(180, 83, 9);
  doc.text("STORES & INVENTORY VERIFICATION", boxX + boxWidth / 2, boxY + 8.5, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`GRN REF: ${grn.id}`, boxX + boxWidth / 2, boxY + 12.0, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text(`PO REF: ${grn.purchaseOrderId || "PO-REF"}`, boxX + boxWidth / 2, boxY + 15.5, { align: "center" });
  doc.text(`RECEIVED DATE: ${grn.receivedDate || new Date().toISOString().split("T")[0]}`, boxX + boxWidth / 2, boxY + 19.0, { align: "center" });

  let curY = yStart + headerHeight + 2;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(margin + 1.2, curY, pageWidth - margin - 1.2, curY);
  curY += 4;

  // Overview info cards
  const colWidth = (contentWidth - 2.4 - 4) / 2;
  const cardHeight = 28;

  // Left card: Supplier & Delivery Logistics
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin + 1.2, curY, colWidth, cardHeight, 1.5, 1.5, "FD");
  doc.setFillColor(15, 23, 42);
  doc.rect(margin + 1.2, curY, colWidth, 5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("CONSIGNMENT & VENDOR DETAILS", margin + 5.2, curY + 3.6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(po?.supplierName || "Registered Supplier Merchant", margin + 5.2, curY + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(71, 85, 105);
  doc.text(`Associated LPO: ${grn.purchaseOrderId}`, margin + 5.2, curY + 14.5);
  doc.text(`Received By: ${grn.receiverName || "Stores Controller"}`, margin + 5.2, curY + 18.5);
  doc.text(`Consignment Mode: ${grn.deliveryType || "Full"} Delivery`, margin + 5.2, curY + 22.5);

  // Right card: Quality Inspection & Discrepancies
  const rightX = margin + 1.2 + colWidth + 4;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(rightX, curY, colWidth, cardHeight, 1.5, 1.5, "FD");
  doc.setFillColor(15, 23, 42);
  doc.rect(rightX, curY, colWidth, 5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("QUALITY AUDIT & STORE ACCEPTANCE", rightX + 4, curY + 3.6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(5, 150, 105);
  doc.text(`Quality Assessment: ${grn.qualityCheck || "Excellent (Compliant)"}`, rightX + 4, curY + 11);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(71, 85, 105);
  doc.text("Discrepancy Notes / Damages:", rightX + 4, curY + 16.5);
  doc.setTextColor(15, 23, 42);
  doc.text(grn.damageNotes || "No damaged items or delivery variances recorded.", rightX + 4, curY + 20.5, { maxWidth: colWidth - 8 });

  curY += cardHeight + 4;

  // Table
  const tableX = margin + 1.2;
  const tableWidth = contentWidth - 2.4;
  doc.setFillColor(15, 23, 42);
  doc.rect(tableX, curY, tableWidth, 6, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.text("#", tableX + 5, curY + 4, { align: "center" });
  doc.text("MATERIAL ITEM DESCRIPTION", tableX + 14, curY + 4);
  doc.text("ORDERED", tableX + 110, curY + 4, { align: "center" });
  doc.text("RECEIVED", tableX + 135, curY + 4, { align: "center" });
  doc.text("DAMAGED", tableX + 160, curY + 4, { align: "center" });
  doc.text("STORE STATUS", tableX + 185, curY + 4, { align: "center" });

  curY += 6;

  const rowList = items.length > 0 ? items : [
    { id: "1", description: "Standard General Store Consumables", quantity: 10, unitPrice: 1500, totalPrice: 15000 }
  ];

  rowList.forEach((it: any, idx) => {
    const rowH = 7;
    const isEven = idx % 2 === 0;
    doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(tableX, curY, tableWidth, rowH, "F");

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(tableX, curY + rowH, tableX + tableWidth, curY + rowH);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(71, 85, 105);
    doc.text((idx + 1).toString(), tableX + 5, curY + 4.8, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(it.description || "Delivered Item", tableX + 14, curY + 4.8, { maxWidth: 90 });

    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text((it.quantityOrdered || it.quantity || 1).toString(), tableX + 110, curY + 4.8, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setTextColor(5, 150, 105);
    doc.text((it.quantityReceived || it.quantity || 1).toString(), tableX + 135, curY + 4.8, { align: "center" });

    doc.setTextColor(it.quantityDamaged > 0 ? 225 : 71, it.quantityDamaged > 0 ? 29 : 85, it.quantityDamaged > 0 ? 72 : 105);
    doc.text((it.quantityDamaged || 0).toString(), tableX + 160, curY + 4.8, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Accepted", tableX + 185, curY + 4.8, { align: "center" });

    curY += rowH;
  });

  curY += 8;

  // Signatures
  const sigBoxW = tableWidth;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(tableX, curY, sigBoxW, 35, 1.5, 1.5, "FD");

  const sColW = sigBoxW / 3;
  // Signatory 1
  doc.setDrawColor(203, 213, 225);
  doc.line(tableX + 6, curY + 20, tableX + sColW - 6, curY + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text(grn.receiverName || "STORES MANAGER", tableX + sColW / 2, curY + 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text("Goods Receiving Storekeeper", tableX + sColW / 2, curY + 27.5, { align: "center" });
  doc.text("Physical Inspection & Count Verified", tableX + sColW / 2, curY + 30.5, { align: "center" });

  // Signatory 2
  doc.line(tableX + sColW + 6, curY + 20, tableX + sColW * 2 - 6, curY + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text(po?.supplierName || "DELIVERY DRIVER / AGENT", tableX + sColW * 1.5, curY + 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text("Supplier Consignment Driver / Agent", tableX + sColW * 1.5, curY + 27.5, { align: "center" });
  doc.text("Handover Delivery Confirmed", tableX + sColW * 1.5, curY + 30.5, { align: "center" });

  // Signatory 3
  doc.line(tableX + sColW * 2 + 6, curY + 20, tableX + sigBoxW - 6, curY + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("CPA SHARON BOWEN", tableX + sColW * 2.5, curY + 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text("Chief Finance Officer / Bursar", tableX + sColW * 2.5, curY + 27.5, { align: "center" });
  doc.text("Authorized for Invoice Booking", tableX + sColW * 2.5, curY + 30.5, { align: "center" });

  addEastportCollegeFooterToPdf(doc, profile.name);

  if (saveAtEnd) {
    doc.save(`GRN_${grn.id}_${grn.purchaseOrderId || "PO"}.pdf`);
  }

  return doc;
}

// -----------------------------------------------------------------------------
// 2. PAYMENT VOUCHER (PV) PDF GENERATOR
// -----------------------------------------------------------------------------

export interface GeneratePaymentVoucherPDFOptions {
  pv: ProcurementPaymentVoucher;
  invoice?: SupplierInvoice;
  profile?: SchoolProfile;
  saveAtEnd?: boolean;
}

export async function generateOfficialPaymentVoucherPDF(options: GeneratePaymentVoucherPDFOptions): Promise<jsPDF> {
  const { pv, invoice, saveAtEnd = true } = options;
  const profile = options.profile || getInstitutionProfile();

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 7;
  const contentWidth = pageWidth - margin * 2;

  // Frame
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.7);
  doc.rect(margin, margin, contentWidth, pageHeight - margin * 2);
  doc.setDrawColor(241, 245, 249);
  doc.setLineWidth(0.3);
  doc.rect(margin + 1.2, margin + 1.2, contentWidth - 2.4, pageHeight - margin * 2 - 2.4);

  // Watermark
  try {
    doc.saveGraphicsState?.();
    if ((doc as any).setGState) (doc as any).setGState(new (doc as any).GState({ opacity: 0.07 }));
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", 65, 110, 80, 80);
    doc.restoreGraphicsState?.();
  } catch {}

  // Ribbon
  const yStart = margin + 1.2;
  doc.setFillColor(15, 23, 42);
  doc.rect(margin + 1.2, yStart, contentWidth - 2.4, 1.2, "F");
  doc.setFillColor(217, 119, 6);
  doc.rect(margin + 1.2, yStart + 1.2, contentWidth - 2.4, 0.4, "F");

  // Letterhead
  const headerHeight = 25;
  const logoRadius = 7.5;
  const logoCenterX = margin + 12;
  const logoCenterY = yStart + 3 + (headerHeight / 2) - 1.5;

  doc.setFillColor(255, 255, 255);
  doc.circle(logoCenterX, logoCenterY, logoRadius, "F");
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.35);
  doc.circle(logoCenterX, logoCenterY, logoRadius, "S");

  try {
    const logoImgSize = logoRadius * 1.7;
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", logoCenterX - logoImgSize / 2, logoCenterY - logoImgSize / 2, logoImgSize, logoImgSize);
  } catch {}

  const textLeftX = logoCenterX + logoRadius + 4;
  const schName = (profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase();

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(schName, textLeftX, yStart + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.6);
  doc.setTextColor(180, 83, 9);
  doc.text(`"${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS, TECHNOLOGY & INNOVATION"}"`, textLeftX, yStart + 9.0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.0);
  doc.setTextColor(51, 65, 85);
  doc.text(`TVETA ACCREDITED  •  REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}  •  KNEC CENTRE: ${profile.knecCode || "401002"}`, textLeftX, yStart + 12.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Address: ${profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD"}`, textLeftX, yStart + 16.0);
  doc.text(`Tel: ${profile.phone || "0757 478 077 / 0787 185 959"}   |   KRA PIN: ${profile.kraPin || "P051892341Z"}`, textLeftX, yStart + 19.0);

  // Right Box
  const boxWidth = 62;
  const boxX = pageWidth - margin - 1.2 - boxWidth;
  const boxY = yStart + 2.5;

  doc.setFillColor(248, 250, 252);
  doc.rect(boxX, boxY, boxWidth, headerHeight - 3.5, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(boxX, boxY, boxWidth, headerHeight - 3.5, "S");

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text("SUPPLIER PAYMENT VOUCHER", boxX + boxWidth / 2, boxY + 5.0, { align: "center" });

  doc.setFontSize(5.2);
  doc.setTextColor(180, 83, 9);
  doc.text("ACCOUNTS PAYABLE DISBURSEMENT", boxX + boxWidth / 2, boxY + 8.5, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`PV NO: ${pv.id}`, boxX + boxWidth / 2, boxY + 12.0, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text(`INVOICE: ${pv.invoiceId || "INV-DIRECT"}`, boxX + boxWidth / 2, boxY + 15.5, { align: "center" });
  doc.text(`DATE: ${pv.paymentDate || new Date().toISOString().split("T")[0]}`, boxX + boxWidth / 2, boxY + 19.0, { align: "center" });

  let curY = yStart + headerHeight + 2;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(margin + 1.2, curY, pageWidth - margin - 1.2, curY);
  curY += 4;

  // Payee & Banking Details
  const colWidth = (contentWidth - 2.4 - 4) / 2;
  const cardHeight = 32;

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin + 1.2, curY, colWidth, cardHeight, 1.5, 1.5, "FD");
  doc.setFillColor(15, 23, 42);
  doc.rect(margin + 1.2, curY, colWidth, 5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("BENEFICIARY PAYEE DETAILS", margin + 5.2, curY + 3.6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(pv.supplierName || "Supplier Merchant", margin + 5.2, curY + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(71, 85, 105);
  doc.text(`Vendor ID: ${pv.supplierId || "SUP-01"}`, margin + 5.2, curY + 14.5);
  doc.text(`Invoice Reference: ${pv.invoiceId}`, margin + 5.2, curY + 18.5);
  doc.text(`Payment Channel: ${pv.paymentMethod || "Cheque / Bank Transfer"}`, margin + 5.2, curY + 22.5);
  doc.text(`Cheque / TX Reference: ${pv.referenceNo || "CHQ-AUTO"}`, margin + 5.2, curY + 26.5);

  const rightX = margin + 1.2 + colWidth + 4;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(rightX, curY, colWidth, cardHeight, 1.5, 1.5, "FD");
  doc.setFillColor(15, 23, 42);
  doc.rect(rightX, curY, colWidth, 5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("ACCOUNT DEBIT & CLEARANCE PARTICULARS", rightX + 4, curY + 3.6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(51, 65, 85);
  doc.text("Debit Source:", rightX + 4, curY + 10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(pv.paymentAccount || "CB-OPERATIONS (KCB Operations Account)", rightX + 24, curY + 10);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(51, 65, 85);
  doc.text("Cleared Date:", rightX + 4, curY + 15.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(15, 23, 42);
  doc.text(pv.paymentDate || new Date().toISOString().split("T")[0], rightX + 24, curY + 15.5);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(51, 65, 85);
  doc.text("Authorized By:", rightX + 4, curY + 21);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(15, 23, 42);
  doc.text(pv.approvedBy || "Bursar / Finance Officer", rightX + 24, curY + 21);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(51, 65, 85);
  doc.text("Disbursement Status:", rightX + 4, curY + 26.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(5, 150, 105);
  doc.text(pv.status || "Paid & Cleared", rightX + 30, curY + 26.5);

  curY += cardHeight + 5;

  // Breakdown Box
  const tableX = margin + 1.2;
  const tableWidth = contentWidth - 2.4;

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(tableX, curY, tableWidth, 38, 1.5, 1.5, "FD");

  doc.setFillColor(15, 23, 42);
  doc.rect(tableX, curY, tableWidth, 6, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("PAYMENT FINANCIAL DISBURSEMENT SCHEDULE", tableX + 4, curY + 4);

  let bY = curY + 11;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text("Gross Invoiced Claim Amount:", tableX + 6, bY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(`KES ${(pv.amount || 0).toLocaleString()}`, tableX + tableWidth - 6, bY, { align: "right" });

  bY += 6;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("KRA Withholding Tax (WHT) Retained (Agent):", tableX + 6, bY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(225, 29, 72);
  doc.text("KES 0 (Direct Clearance)", tableX + tableWidth - 6, bY, { align: "right" });

  bY += 6;
  doc.setFillColor(15, 23, 42);
  doc.rect(tableX + 4, bY - 4.5, tableWidth - 8, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text("NET DISBURSED SUM RELEASED:", tableX + 8, bY + 1);
  doc.setFontSize(8.5);
  doc.setTextColor(217, 119, 6);
  doc.text(`KES ${(pv.amount || 0).toLocaleString()}`, tableX + tableWidth - 8, bY + 1, { align: "right" });

  bY += 8;
  doc.setFont("helvetica", "bolditalic");
  doc.setFontSize(6.5);
  doc.setTextColor(51, 65, 85);
  const words = convertAmountToWords(pv.amount || 0);
  doc.text(`Amount in Words: ${words}`, tableX + 6, bY);

  curY += 44;

  // Signatures
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(tableX, curY, tableWidth, 34, 1.5, 1.5, "FD");

  const sColW = tableWidth / 3;
  // Signatory 1
  doc.setDrawColor(203, 213, 225);
  doc.line(tableX + 6, curY + 20, tableX + sColW - 6, curY + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("ACCOUNTANT", tableX + sColW / 2, curY + 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text("Voucher Prepared & Verified", tableX + sColW / 2, curY + 27.5, { align: "center" });

  // Signatory 2
  doc.line(tableX + sColW + 6, curY + 20, tableX + sColW * 2 - 6, curY + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("CPA SHARON BOWEN", tableX + sColW * 1.5, curY + 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text("Chief Finance Officer / Bursar", tableX + sColW * 1.5, curY + 27.5, { align: "center" });

  // Signatory 3
  doc.line(tableX + sColW * 2 + 6, curY + 20, tableX + tableWidth - 6, curY + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("M. K. BENJAMIN", tableX + sColW * 2.5, curY + 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text("Principal & Accounting Officer", tableX + sColW * 2.5, curY + 27.5, { align: "center" });

  addEastportCollegeFooterToPdf(doc, profile.name);

  if (saveAtEnd) {
    doc.save(`PV_${pv.id}_${(pv.supplierName || "SUPPLIER").replace(/[^a-zA-Z0-9]/g, "_")}.pdf`);
  }

  return doc;
}

// -----------------------------------------------------------------------------
// 3. VENDOR STATEMENT OF ACCOUNT PDF GENERATOR
// -----------------------------------------------------------------------------

export interface GenerateVendorStatementPDFOptions {
  supplier: {
    id: string;
    name: string;
    totalBilled: number;
    totalPaid: number;
    totalOutstanding: number;
    lposCount: number;
    invoicesCount?: number;
    pvsCount?: number;
  };
  timeline: Array<{
    id: string;
    date: string;
    title: string;
    description: string;
    type: "LPO" | "Invoice" | "Payment";
    amount: number;
    status: string;
  }>;
  profile?: SchoolProfile;
  saveAtEnd?: boolean;
}

export async function generateOfficialVendorStatementPDF(options: GenerateVendorStatementPDFOptions): Promise<jsPDF> {
  const { supplier, timeline, saveAtEnd = true } = options;
  const profile = options.profile || getInstitutionProfile();

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 7;
  const contentWidth = pageWidth - margin * 2;

  // Frame
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.7);
  doc.rect(margin, margin, contentWidth, pageHeight - margin * 2);

  // Watermark
  try {
    doc.saveGraphicsState?.();
    if ((doc as any).setGState) (doc as any).setGState(new (doc as any).GState({ opacity: 0.07 }));
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", 65, 110, 80, 80);
    doc.restoreGraphicsState?.();
  } catch {}

  // Ribbon
  const yStart = margin + 1.2;
  doc.setFillColor(15, 23, 42);
  doc.rect(margin + 1.2, yStart, contentWidth - 2.4, 1.2, "F");
  doc.setFillColor(217, 119, 6);
  doc.rect(margin + 1.2, yStart + 1.2, contentWidth - 2.4, 0.4, "F");

  // Header Letterhead
  const headerHeight = 25;
  const logoRadius = 7.5;
  const logoCenterX = margin + 12;
  const logoCenterY = yStart + 3 + (headerHeight / 2) - 1.5;

  doc.setFillColor(255, 255, 255);
  doc.circle(logoCenterX, logoCenterY, logoRadius, "F");
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.35);
  doc.circle(logoCenterX, logoCenterY, logoRadius, "S");

  try {
    const logoImgSize = logoRadius * 1.7;
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", logoCenterX - logoImgSize / 2, logoCenterY - logoImgSize / 2, logoImgSize, logoImgSize);
  } catch {}

  const textLeftX = logoCenterX + logoRadius + 4;
  const schName = (profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase();

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(schName, textLeftX, yStart + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.6);
  doc.setTextColor(180, 83, 9);
  doc.text(`"${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS, TECHNOLOGY & INNOVATION"}"`, textLeftX, yStart + 9.0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.0);
  doc.setTextColor(51, 65, 85);
  doc.text(`TVETA ACCREDITED  •  REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}  •  KNEC CENTRE: ${profile.knecCode || "401002"}`, textLeftX, yStart + 12.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Address: ${profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD"}`, textLeftX, yStart + 16.0);
  doc.text(`Tel: ${profile.phone || "0757 478 077 / 0787 185 959"}   |   Email: ${profile.email || "eastportinternationalcollege@gmail.com"}`, textLeftX, yStart + 19.0);

  // Right Box
  const boxWidth = 62;
  const boxX = pageWidth - margin - 1.2 - boxWidth;
  const boxY = yStart + 2.5;

  doc.setFillColor(248, 250, 252);
  doc.rect(boxX, boxY, boxWidth, headerHeight - 3.5, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(boxX, boxY, boxWidth, headerHeight - 3.5, "S");

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text("VENDOR STATEMENT OF ACCOUNT", boxX + boxWidth / 2, boxY + 5.0, { align: "center" });

  doc.setFontSize(5.2);
  doc.setTextColor(180, 83, 9);
  doc.text("ACCOUNTS PAYABLE FINANCIAL STATEMENT", boxX + boxWidth / 2, boxY + 8.5, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`VENDOR ID: ${supplier.id}`, boxX + boxWidth / 2, boxY + 12.0, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text(`STATEMENT AS OF: ${new Date().toLocaleDateString("en-KE")}`, boxX + boxWidth / 2, boxY + 15.5, { align: "center" });

  let curY = yStart + headerHeight + 2;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(margin + 1.2, curY, pageWidth - margin - 1.2, curY);
  curY += 4;

  // Supplier Summary Cards (4 stats)
  const statBoxW = (contentWidth - 2.4 - 9) / 4;
  const sY = curY;

  // Stat 1: LPOs
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin + 1.2, sY, statBoxW, 16, 1, 1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  doc.text("TOTAL LPOS PLACED", margin + 1.2 + 3, sY + 5);
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`${supplier.lposCount} Orders`, margin + 1.2 + 3, sY + 12);

  // Stat 2: Total Billed
  const s2X = margin + 1.2 + statBoxW + 3;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(s2X, sY, statBoxW, 16, 1, 1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  doc.text("TOTAL BILLED CLAIMS", s2X + 3, sY + 5);
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`KES ${supplier.totalBilled.toLocaleString()}`, s2X + 3, sY + 12);

  // Stat 3: Total Disbursed
  const s3X = s2X + statBoxW + 3;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(s3X, sY, statBoxW, 16, 1, 1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  doc.text("TOTAL DISBURSED", s3X + 3, sY + 5);
  doc.setFontSize(8);
  doc.setTextColor(5, 150, 105);
  doc.text(`KES ${supplier.totalPaid.toLocaleString()}`, s3X + 3, sY + 12);

  // Stat 4: Outstanding Balance
  const s4X = s3X + statBoxW + 3;
  doc.setFillColor(supplier.totalOutstanding > 0 ? 254 : 240, supplier.totalOutstanding > 0 ? 242 : 253, supplier.totalOutstanding > 0 ? 242 : 244);
  doc.roundedRect(s4X, sY, statBoxW, 16, 1, 1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(supplier.totalOutstanding > 0 ? 153 : 22, supplier.totalOutstanding > 0 ? 27 : 101, supplier.totalOutstanding > 0 ? 27 : 52);
  doc.text("OUTSTANDING BALANCE", s4X + 3, sY + 5);
  doc.setFontSize(8.5);
  doc.text(`KES ${supplier.totalOutstanding.toLocaleString()}`, s4X + 3, sY + 12);

  curY += 20;

  // Vendor Name Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`VENDOR ACCOUNT: ${supplier.name.toUpperCase()}`, margin + 1.2, curY + 2);
  curY += 5;

  // Transactions Ledger Table
  const tableX = margin + 1.2;
  const tableWidth = contentWidth - 2.4;

  doc.setFillColor(15, 23, 42);
  doc.rect(tableX, curY, tableWidth, 6, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.text("DATE", tableX + 3, curY + 4);
  doc.text("DOC REF", tableX + 24, curY + 4);
  doc.text("TRANSACTION NARRATION & DETAILS", tableX + 50, curY + 4);
  doc.text("BILLED / COMMITTED", tableX + 130, curY + 4, { align: "right" });
  doc.text("PAID / DISBURSED", tableX + 162, curY + 4, { align: "right" });
  doc.text("STATUS", tableX + 185, curY + 4, { align: "center" });

  curY += 6;

  timeline.forEach((evt, idx) => {
    const rowH = 7;
    const isEven = idx % 2 === 0;

    doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(tableX, curY, tableWidth, rowH, "F");

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(tableX, curY + rowH, tableX + tableWidth, curY + rowH);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.setTextColor(71, 85, 105);
    doc.text(evt.date, tableX + 3, curY + 4.8);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(evt.type === "LPO" ? 79 : evt.type === "Invoice" ? 180 : 5, evt.type === "LPO" ? 70 : evt.type === "Invoice" ? 83 : 150, evt.type === "LPO" ? 229 : evt.type === "Invoice" ? 9 : 105);
    doc.text(`${evt.type}: ${evt.id}`, tableX + 24, curY + 4.8);

    doc.setTextColor(15, 23, 42);
    doc.text(evt.title, tableX + 50, curY + 4.8, { maxWidth: 55 });

    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(evt.type !== "Payment" ? `KES ${evt.amount.toLocaleString()}` : "—", tableX + 130, curY + 4.8, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setTextColor(5, 150, 105);
    doc.text(evt.type === "Payment" ? `KES ${evt.amount.toLocaleString()}` : "—", tableX + 162, curY + 4.8, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.5);
    doc.setTextColor(15, 23, 42);
    doc.text(evt.status, tableX + 185, curY + 4.8, { align: "center" });

    curY += rowH;
  });

  addEastportCollegeFooterToPdf(doc, profile.name);

  if (saveAtEnd) {
    doc.save(`Vendor_Statement_${supplier.id}_${supplier.name.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`);
  }

  return doc;
}

// -----------------------------------------------------------------------------
// 4. GENERAL PROCUREMENT COMPLIANCE & AUDIT REPORT PDF GENERATOR
// -----------------------------------------------------------------------------

export interface GenerateProcurementReportPDFOptions {
  reportKey: string;
  reportTitle: string;
  subtitle?: string;
  role?: string;
  kpis?: Array<{ label: string; value: string }>;
  tableHeaders: string[];
  tableRows: Array<string[]>;
  columnAlignments?: Array<"left" | "center" | "right">;
  columnWidths?: number[];
  orientation?: "portrait" | "landscape";
  profile?: SchoolProfile;
  saveAtEnd?: boolean;
}

export async function generateOfficialProcurementReportPDF(options: GenerateProcurementReportPDFOptions): Promise<jsPDF> {
  const {
    reportKey,
    reportTitle,
    subtitle = "Official Institutional Procurement & Compliance Record",
    role = "Procurement / Audit Office",
    kpis = [],
    tableHeaders,
    tableRows,
    columnAlignments = [],
    columnWidths = [],
    orientation = "landscape",
    saveAtEnd = true
  } = options;

  const profile = options.profile || getInstitutionProfile();

  const isLandscape = orientation === "landscape";
  const pageWidth = isLandscape ? 297 : 210;
  const pageHeight = isLandscape ? 210 : 297;
  const margin = 8;
  const contentWidth = pageWidth - margin * 2;

  const doc = new jsPDF({ orientation, unit: "mm", format: "a4" });

  const drawPageDecorations = (pageNumber: number, totalPages: number) => {
    // Outer Frame
    doc.setDrawColor(30, 58, 138); // Navy
    doc.setLineWidth(0.6);
    doc.rect(margin, margin, contentWidth, pageHeight - margin * 2);

    // Inner Subtle Frame
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.rect(margin + 1.2, margin + 1.2, contentWidth - 2.4, pageHeight - margin * 2 - 2.4);

    // Header Band
    doc.setFillColor(30, 58, 138);
    doc.rect(margin + 1.2, margin + 1.2, contentWidth - 2.4, 18, "F");

    // Gold accent line under header
    doc.setFillColor(217, 119, 6);
    doc.rect(margin + 1.2, margin + 19.2, contentWidth - 2.4, 1, "F");

    // Logo / Crest
    try {
      doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", margin + 3, margin + 2.5, 15, 15);
    } catch {
      // Fallback crest
      doc.setFillColor(217, 119, 6);
      doc.circle(margin + 10, margin + 10, 6, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.text("EITC", margin + 10, margin + 11.5, { align: "center" });
    }

    // Title & Info in Header Band
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(profile.name.toUpperCase(), margin + 21, margin + 6.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(226, 232, 240);
    doc.text(
      `TVETA REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}  |  KNEC CENTRE: ${profile.knecCode || "401002"}  |  KRA PIN: ${profile.kraPin || "P051892341Z"}  |  ${profile.address || "P.O. Box 254-20200, Kericho, Kenya"}`,
      margin + 21,
      margin + 11
    );
    doc.text(
      `Contact: ${profile.phone || "+254 700 000 000"}  |  Email: ${profile.email || "info@eastportcollege.ac.ke"}  |  Website: www.eastportcollege.ac.ke`,
      margin + 21,
      margin + 15
    );

    // Document Badge Right
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(pageWidth - margin - 58, margin + 3.5, 55, 13, 1, 1, "F");
    doc.setTextColor(30, 58, 138);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.text("PROCUREMENT AUDIT & COMPLIANCE", pageWidth - margin - 30.5, margin + 7.5, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Doc Ref: EITC/PRC/${reportKey}/2026`, pageWidth - margin - 30.5, margin + 11, { align: "center" });
    doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - margin - 30.5, margin + 14.5, { align: "center" });
  };

  // Pre-calculate pages
  let curY = margin + 24;

  // Report Title Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin + 1.2, curY, contentWidth - 2.4, 11, 1, 1, "FD");

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(reportTitle.toUpperCase(), margin + 4, curY + 5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(subtitle, margin + 4, curY + 8.8);

  // Metadata pills on right of report title
  const dateStr = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.setTextColor(30, 58, 138);
  doc.text(`GENERATED: ${dateStr} ${timeStr}  |  OPERATOR: ${role.toUpperCase()}  |  STATUS: OFFICIAL`, pageWidth - margin - 4, curY + 6.8, { align: "right" });

  curY += 13.5;

  // KPI Metrics Boxes if present
  if (kpis.length > 0) {
    const kpiCount = kpis.length;
    const gap = 2;
    const boxW = (contentWidth - 2.4 - (kpiCount - 1) * gap) / kpiCount;
    const boxH = 10.5;

    kpis.forEach((kpi, idx) => {
      const bx = margin + 1.2 + idx * (boxW + gap);
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.roundedRect(bx, curY, boxW, boxH, 1, 1, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(5.5);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.label.toUpperCase(), bx + 3, curY + 3.8);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(kpi.value, bx + 3, curY + 8.2);
    });

    curY += 12.5;
  }

  // Calculate default column widths if not supplied
  const numCols = tableHeaders.length;
  const colWidths: number[] = [];
  if (columnWidths.length === numCols) {
    const totalSupplied = columnWidths.reduce((a, b) => a + b, 0);
    for (let i = 0; i < numCols; i++) {
      colWidths.push(((contentWidth - 2.4) * columnWidths[i]) / totalSupplied);
    }
  } else {
    const equalW = (contentWidth - 2.4) / numCols;
    for (let i = 0; i < numCols; i++) {
      colWidths.push(equalW);
    }
  }

  const tableX = margin + 1.2;
  const tableWidth = contentWidth - 2.4;
  const headerHeight = 6.5;
  const rowHeight = 6.2;

  // Table Header
  const drawTableHeader = (y: number) => {
    doc.setFillColor(30, 58, 138); // Navy header
    doc.rect(tableX, y, tableWidth, headerHeight, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.2);

    let curColX = tableX;
    for (let i = 0; i < numCols; i++) {
      const align = columnAlignments[i] || "left";
      const w = colWidths[i];
      let textX = curColX + 2;
      if (align === "right") textX = curColX + w - 2;
      if (align === "center") textX = curColX + w / 2;

      doc.text(tableHeaders[i].toUpperCase(), textX, y + 4.3, { align });
      curColX += w;
    }
  };

  drawTableHeader(curY);
  curY += headerHeight;

  // Draw Rows
  const maxTableY = pageHeight - margin - 26; // Reserve space for signatures and footer

  tableRows.forEach((row, rowIdx) => {
    if (curY + rowHeight > maxTableY) {
      doc.addPage();
      curY = margin + 24;
      drawTableHeader(curY);
      curY += headerHeight;
    }

    const isEven = rowIdx % 2 === 0;
    doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(tableX, curY, tableWidth, rowHeight, "F");

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(tableX, curY + rowHeight, tableX + tableWidth, curY + rowHeight);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.setTextColor(15, 23, 42);

    let curColX = tableX;
    for (let i = 0; i < numCols; i++) {
      const align = columnAlignments[i] || "left";
      const w = colWidths[i];
      let textX = curColX + 2;
      if (align === "right") textX = curColX + w - 2;
      if (align === "center") textX = curColX + w / 2;

      const cellText = row[i] || "—";
      doc.text(cellText, textX, curY + 4.2, { align, maxWidth: w - 4 });
      curColX += w;
    }

    curY += rowHeight;
  });

  // Stamp and Signatures section on final page
  curY = Math.max(curY + 3, pageHeight - margin - 22);

  // 3-box Signatory Block
  const sigW = (tableWidth - 8) / 3;
  const sigH = 14;

  const signatories = [
    { title: "PREPARED BY", role: "Procurement / Supplies Officer", name: "Head of Procurement" },
    { title: "VERIFIED & AUDITED BY", role: "Internal Auditor / Compliance", name: "Senior Auditor" },
    { title: "APPROVED BY", role: "Principal / Accounting Officer", name: "Principal & CEO" }
  ];

  signatories.forEach((sig, idx) => {
    const sx = tableX + idx * (sigW + 4);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.2);
    doc.roundedRect(sx, curY, sigW, sigH, 1, 1, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(5);
    doc.setTextColor(100, 116, 139);
    doc.text(sig.title, sx + 2.5, curY + 3.2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.5);
    doc.setTextColor(30, 58, 138);
    doc.text(sig.name, sx + 2.5, curY + 6.8);

    doc.setFontSize(4.8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Sign & Stamp: ______________________`, sx + 2.5, curY + 11.5);
  });

  // Apply headers and footers to all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawPageDecorations(p, totalPages);
    addEastportCollegeFooterToPdf(doc, profile.name);
  }

  if (saveAtEnd) {
    const safeTitle = reportKey.toLowerCase().replace(/[^a-z0-9]/g, "_");
    doc.save(`Eastport_Procurement_Report_${safeTitle}_${new Date().toISOString().substring(0, 10)}.pdf`);
  }

  return doc;
}

