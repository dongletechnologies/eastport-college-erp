/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Official Local Purchase Order (LPO) PDF Generator
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Generates unified, high-definition official Local Purchase Orders (LPO)
 * for procurement, vendor supply contracts, and institutional purchasing.
 */

import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { PurchaseOrder, PurchaseOrderItem, SchoolProfile } from "../types";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "./eastportLogoBase64";
import { addEastportCollegeFooterToPdf } from "./logoPresets";
import { getInstitutionProfile } from "../utils/officialLetterhead";
import { convertAmountToWords } from "./generateReceiptPDF";

export interface GenerateLPOPDFOptions {
  lpo: PurchaseOrder;
  items: PurchaseOrderItem[];
  profile?: SchoolProfile;
  saveAtEnd?: boolean;
}

/**
 * Generates an official, highly styled PDF Local Purchase Order (LPO)
 */
export async function generateOfficialLPOPDF(options: GenerateLPOPDFOptions): Promise<jsPDF> {
  const { lpo, items, saveAtEnd = true } = options;
  const profile = options.profile || getInstitutionProfile();

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 7;
  const contentWidth = pageWidth - margin * 2; // 196mm

  // 1. Double Outer Frame (Exact match to standard institutional docs)
  doc.setDrawColor(203, 213, 225); // Slate-300
  doc.setLineWidth(0.7);
  doc.rect(margin, margin, contentWidth, pageHeight - margin * 2);

  doc.setDrawColor(241, 245, 249); // Slate-100
  doc.setLineWidth(0.3);
  doc.rect(margin + 1.2, margin + 1.2, contentWidth - 2.4, pageHeight - margin * 2 - 2.4);

  // 2. Faint Center Watermark Logo (Eastport Crest @ 7% opacity)
  try {
    doc.saveGraphicsState?.();
    if ((doc as any).setGState) {
      (doc as any).setGState(new (doc as any).GState({ opacity: 0.07 }));
    }
    const wmSize = 80;
    const wmX = (pageWidth - wmSize) / 2;
    const wmY = (pageHeight - wmSize) / 2;
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", wmX, wmY, wmSize, wmSize);
    doc.restoreGraphicsState?.();
  } catch {}

  // 3. Top Institutional Navy & Gold Accent Ribbon
  const yStart = margin + 1.2;
  doc.setFillColor(15, 23, 42); // Navy #0f172a
  doc.rect(margin + 1.2, yStart, contentWidth - 2.4, 1.2, "F");
  doc.setFillColor(217, 119, 6); // Gold #d97706
  doc.rect(margin + 1.2, yStart + 1.2, contentWidth - 2.4, 0.4, "F");

  // 4. Header Letterhead Container
  const headerHeight = 25;
  const logoRadius = 7.5;
  const logoCenterX = margin + 12;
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
  const textLeftX = logoCenterX + logoRadius + 4;
  const schName = (profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase();

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(schName, textLeftX, yStart + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.6);
  doc.setTextColor(180, 83, 9); // Amber gold motto
  doc.text(`"${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS, TECHNOLOGY & INNOVATION"}"`, textLeftX, yStart + 9.0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.0);
  doc.setTextColor(51, 65, 85); // Slate-700
  doc.text(`TVETA ACCREDITED  •  REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}  •  KNEC CENTRE: ${profile.knecCode || "401002"}`, textLeftX, yStart + 12.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139); // Slate-500
  doc.text(`Address: ${profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD"}`, textLeftX, yStart + 16.0);
  doc.text(
    `Tel: ${profile.phone || "0757 478 077 / 0787 185 959"}   |   Email: ${profile.email || "eastportinternationalcollege@gmail.com"}   |   KRA PIN: ${profile.kraPin || "P051892341Z"}`,
    textLeftX,
    yStart + 19.0
  );

  // Right Document Title & Reference Box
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
  doc.text("LOCAL PURCHASE ORDER", boxX + boxWidth / 2, boxY + 5.0, { align: "center" });

  doc.setFontSize(5.2);
  doc.setTextColor(180, 83, 9);
  doc.text("CENTRAL PROCUREMENT & SUPPLY CHAIN", boxX + boxWidth / 2, boxY + 8.5, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`LPO NO: ${lpo.id}`, boxX + boxWidth / 2, boxY + 12.0, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  const reqRef = lpo.requisitionId ? `REQ REF: ${lpo.requisitionId}` : "DIRECT REQ";
  doc.text(`${reqRef}  |  STATUS: ${(lpo.status || "APPROVED").toUpperCase()}`, boxX + boxWidth / 2, boxY + 15.5, { align: "center" });
  doc.text(`ISSUE DATE: ${lpo.orderDate || new Date().toISOString().split("T")[0]}`, boxX + boxWidth / 2, boxY + 19.0, { align: "center" });

  // Divider line under letterhead
  let curY = yStart + headerHeight + 2;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(margin + 1.2, curY, pageWidth - margin - 1.2, curY);
  curY += 4;

  // 5. Vendor & Logistics Two-Column Cards
  const colWidth = (contentWidth - 2.4 - 4) / 2; // ~95mm each
  const cardHeight = 32;

  // Left Card: Supplier / Merchant Partner Details
  const leftCardX = margin + 1.2;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(leftCardX, curY, colWidth, cardHeight, 1.5, 1.5, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(leftCardX, curY, colWidth, cardHeight, 1.5, 1.5, "S");

  doc.setFillColor(15, 23, 42);
  doc.rect(leftCardX, curY, colWidth, 5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("SUPPLIER MERCHANT / CONTRACTOR PARTNER", leftCardX + 4, curY + 3.6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(lpo.supplierName || "Crown Laboratory Supplies Ltd", leftCardX + 4, curY + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(71, 85, 105);
  doc.text(`Vendor ID: ${lpo.supplierId || "SUP-VERIFIED-01"}`, leftCardX + 4, curY + 14.5);
  doc.text(`KRA PIN: ${lpo.supplierPin || "P051283741X"}   |   Tel: ${lpo.supplierPhone || "+254 722 112 233"}`, leftCardX + 4, curY + 18.5);
  doc.text(`Email: ${lpo.supplierEmail || "sales@supplierexample.com"}`, leftCardX + 4, curY + 22.5);
  doc.text("Verified Approved Institutional Vendor", leftCardX + 4, curY + 26.5);

  // Right Card: Delivery Logistics & Terms
  const rightCardX = leftCardX + colWidth + 4;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(rightCardX, curY, colWidth, cardHeight, 1.5, 1.5, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(rightCardX, curY, colWidth, cardHeight, 1.5, 1.5, "S");

  doc.setFillColor(15, 23, 42);
  doc.rect(rightCardX, curY, colWidth, 5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("DELIVERY DESTINATION & CONTRACTUAL TERMS", rightCardX + 4, curY + 3.6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(51, 65, 85);
  doc.text("Deliver To:", rightCardX + 4, curY + 10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(15, 23, 42);
  doc.text(lpo.deliveryLocation || "Eastport Main Academic Stores & Central Inventory (Kericho CBD)", rightCardX + 22, curY + 10, { maxWidth: colWidth - 25 });

  doc.setFont("helvetica", "bold");
  doc.setTextColor(51, 65, 85);
  doc.text("Required By:", rightCardX + 4, curY + 16.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(180, 83, 9);
  doc.text(lpo.deliveryDueDate || "14 Days from Issue", rightCardX + 22, curY + 16.5);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(51, 65, 85);
  doc.text("VAT Status:", rightCardX + 4, curY + 21.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(15, 23, 42);
  doc.text(lpo.vatTreatment || "Standard 16% (VAT Taxable)", rightCardX + 22, curY + 21.5);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(51, 65, 85);
  doc.text("Payment Terms:", rightCardX + 4, curY + 26.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(15, 23, 42);
  doc.text(lpo.paymentTerms || "Net 30 Days after certified Goods Received Note (GRN)", rightCardX + 22, curY + 26.5, { maxWidth: colWidth - 25 });

  curY += cardHeight + 4;

  // 6. Itemized Order Table
  const tableX = margin + 1.2;
  const tableWidth = contentWidth - 2.4;
  const colPositions = {
    num: { x: tableX, w: 10 },
    desc: { x: tableX + 10, w: 90 },
    uom: { x: tableX + 100, w: 22 },
    qty: { x: tableX + 122, w: 16 },
    unitPrice: { x: tableX + 138, w: 26 },
    total: { x: tableX + 164, w: 29.6 }
  };

  // Table Header Row
  doc.setFillColor(15, 23, 42);
  doc.rect(tableX, curY, tableWidth, 6, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.text("ITEM #", colPositions.num.x + colPositions.num.w / 2, curY + 4, { align: "center" });
  doc.text("DETAILED MATERIAL SPECIFICATIONS", colPositions.desc.x + 3, curY + 4);
  doc.text("UNIT", colPositions.uom.x + colPositions.uom.w / 2, curY + 4, { align: "center" });
  doc.text("QTY", colPositions.qty.x + colPositions.qty.w / 2, curY + 4, { align: "center" });
  doc.text("UNIT PRICE (KES)", colPositions.unitPrice.x + colPositions.unitPrice.w - 3, curY + 4, { align: "right" });
  doc.text("TOTAL SUM (KES)", colPositions.total.x + colPositions.total.w - 3, curY + 4, { align: "right" });

  curY += 6;

  // Render Line Items
  const displayItems = items && items.length > 0 ? items : [
    {
      id: "item-1",
      purchaseOrderId: lpo.id,
      description: "Standard Academic Consumables & Lab Reagents",
      unitOfMeasure: "Units",
      quantity: 1,
      unitPrice: lpo.totalAmount || 50000,
      totalPrice: lpo.totalAmount || 50000,
      isTaxable: true
    }
  ];

  let taxableSum = 0;
  let nonTaxableSum = 0;

  displayItems.forEach((item, idx) => {
    const rowHeight = 7;
    const isEven = idx % 2 === 0;

    // Background
    doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(tableX, curY, tableWidth, rowHeight, "F");

    // Grid border
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(tableX, curY + rowHeight, tableX + tableWidth, curY + rowHeight);

    // Text values
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(71, 85, 105);
    doc.text((idx + 1).toString(), colPositions.num.x + colPositions.num.w / 2, curY + 4.8, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(item.description || "Supply Material", colPositions.desc.x + 3, curY + 4.8, { maxWidth: colPositions.desc.w - 6 });

    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(item.unitOfMeasure || "Pcs", colPositions.uom.x + colPositions.uom.w / 2, curY + 4.8, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text((item.quantity || 1).toString(), colPositions.qty.x + colPositions.qty.w / 2, curY + 4.8, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(`KES ${(item.unitPrice || 0).toLocaleString()}`, colPositions.unitPrice.x + colPositions.unitPrice.w - 3, curY + 4.8, { align: "right" });

    const lineTotal = item.totalPrice || ((item.quantity || 1) * (item.unitPrice || 0));
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`KES ${lineTotal.toLocaleString()}`, colPositions.total.x + colPositions.total.w - 3, curY + 4.8, { align: "right" });

    if (item.isTaxable !== false) {
      taxableSum += lineTotal;
    } else {
      nonTaxableSum += lineTotal;
    }

    curY += rowHeight;
  });

  // Calculate VAT
  const vatRate = lpo.vatTreatment === "Zero Rated 0%" || lpo.vatTreatment === "Exempt / Non-Taxable" ? 0 : 0.16;
  const vatAmount = lpo.vatAmount !== undefined ? lpo.vatAmount : Math.round(taxableSum * vatRate);
  const grossTotal = lpo.totalAmount || (taxableSum + nonTaxableSum + vatAmount);

  curY += 2;

  // 7. Amount in Words Box + Totals Calculation Summary Box (Two Columns)
  const totalsBoxWidth = 72;
  const wordsBoxWidth = tableWidth - totalsBoxWidth - 3;
  const totalsBoxX = tableX + tableWidth - totalsBoxWidth;
  const wordsBoxX = tableX;
  const boxH = 34;

  // Left Box: Amount in English Words & Official Notes
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(wordsBoxX, curY, wordsBoxWidth, boxH, 1.5, 1.5, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(wordsBoxX, curY, wordsBoxWidth, boxH, 1.5, 1.5, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.setTextColor(71, 85, 105);
  doc.text("COMMITTED SUM IN WORDS:", wordsBoxX + 4, curY + 5);

  doc.setFont("helvetica", "bolditalic");
  doc.setFontSize(7);
  doc.setTextColor(15, 23, 42);
  const amountWords = convertAmountToWords(grossTotal);
  doc.text(amountWords, wordsBoxX + 4, curY + 10, { maxWidth: wordsBoxWidth - 8 });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(180, 83, 9);
  doc.text("Official Procurement Instructions:", wordsBoxX + 4, curY + 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.2);
  doc.setTextColor(100, 116, 139);
  const legalNote = "Please supply the materials detailed above subject to institutional procurement policies. Consignments must be delivered in pristine condition and accompanied by original Delivery Notes, matching Invoices, and signed GRN vouchers.";
  doc.text(legalNote, wordsBoxX + 4, curY + 23, { maxWidth: wordsBoxWidth - 8 });

  // Right Box: Totals Matrix
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(totalsBoxX, curY, totalsBoxWidth, boxH, 1.5, 1.5, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(totalsBoxX, curY, totalsBoxWidth, boxH, 1.5, 1.5, "S");

  let tY = curY + 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Taxable Base Subtotal:", totalsBoxX + 4, tY);
  doc.setFont("helvetica", "bold");
  doc.text(`KES ${taxableSum.toLocaleString()}`, totalsBoxX + totalsBoxWidth - 4, tY, { align: "right" });

  tY += 6;
  doc.setFont("helvetica", "normal");
  doc.text(`Value Added Tax (${vatRate === 0 ? "0% Exempt" : "16%"}):`, totalsBoxX + 4, tY);
  doc.setFont("helvetica", "bold");
  doc.text(`KES ${vatAmount.toLocaleString()}`, totalsBoxX + totalsBoxWidth - 4, tY, { align: "right" });

  if (nonTaxableSum > 0) {
    tY += 6;
    doc.setFont("helvetica", "normal");
    doc.text("Zero-Rated / Exempt Sum:", totalsBoxX + 4, tY);
    doc.setFont("helvetica", "bold");
    doc.text(`KES ${nonTaxableSum.toLocaleString()}`, totalsBoxX + totalsBoxWidth - 4, tY, { align: "right" });
  }

  tY += 6;
  doc.setFillColor(15, 23, 42);
  doc.rect(totalsBoxX, tY - 4.5, totalsBoxWidth, 9, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text("GROSS COMMITTED TOTAL:", totalsBoxX + 4, tY + 1.2);
  doc.setFontSize(8.5);
  doc.setTextColor(217, 119, 6); // Amber Gold
  doc.text(`KES ${grossTotal.toLocaleString()}`, totalsBoxX + totalsBoxWidth - 4, tY + 1.2, { align: "right" });

  curY += boxH + 4;

  // 8. Verification QR Code & Official Signatory / Stamp Section
  const qrSectionWidth = 38;
  const sigSectionWidth = tableWidth - qrSectionWidth - 3;
  const qrX = tableX;
  const sigX = tableX + qrSectionWidth + 3;
  const bottomH = 34;

  // Left: Verification QR Box
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(qrX, curY, qrSectionWidth, bottomH, 1.5, 1.5, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(qrX, curY, qrSectionWidth, bottomH, 1.5, 1.5, "S");

  try {
    const qrUrl = `https://eastportcollege.ac.ke/verify-lpo?ref=${encodeURIComponent(lpo.id)}&supplier=${encodeURIComponent(lpo.supplierName)}&amount=${grossTotal}`;
    const qrDataUrl = await QRCode.toDataURL(qrUrl, { margin: 1, width: 140, color: { dark: "#0f172a", light: "#ffffff" } });
    doc.addImage(qrDataUrl, "PNG", qrX + 7, curY + 2, 24, 24);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5);
    doc.setTextColor(71, 85, 105);
    doc.text("DIGITAL AUDIT VERIFIER", qrX + qrSectionWidth / 2, curY + 28, { align: "center" });
    doc.setFontSize(4.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`SECURE REF: ${lpo.id}`, qrX + qrSectionWidth / 2, curY + 31.5, { align: "center" });
  } catch {}

  // Right: 3 Signatory Columns (Procurement Controller, Finance Officer, Principal)
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(sigX, curY, sigSectionWidth, bottomH, 1.5, 1.5, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(sigX, curY, sigSectionWidth, bottomH, 1.5, 1.5, "S");

  const sigColW = sigSectionWidth / 3;

  // Signatory 1: Procurement Controller
  const sig1X = sigX;
  doc.setDrawColor(203, 213, 225);
  doc.line(sig1X + 4, curY + 20, sig1X + sigColW - 4, curY + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("MR. DAVID KIPROP", sig1X + sigColW / 2, curY + 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text("Procurement & Stores Controller", sig1X + sigColW / 2, curY + 27.5, { align: "center" });
  doc.text("Authorized Signatory & Seal", sig1X + sigColW / 2, curY + 30.5, { align: "center" });

  // Signatory 2: Finance Officer / Bursar
  const sig2X = sigX + sigColW;
  doc.line(sig2X + 4, curY + 20, sig2X + sigColW - 4, curY + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("CPA SHARON BOWEN", sig2X + sigColW / 2, curY + 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text("Chief Finance Officer / Bursar", sig2X + sigColW / 2, curY + 27.5, { align: "center" });
  doc.text("Budget Ceiling Verified", sig2X + sigColW / 2, curY + 30.5, { align: "center" });

  // Signatory 3: Principal / Accounting Officer
  const sig3X = sigX + sigColW * 2;
  doc.line(sig3X + 4, curY + 20, sig3X + sigColW - 4, curY + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("M. K. BENJAMIN", sig3X + sigColW / 2, curY + 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text("College Principal & Accounting Officer", sig3X + sigColW / 2, curY + 27.5, { align: "center" });
  doc.text("Approved & Issued Board Signatory", sig3X + sigColW / 2, curY + 30.5, { align: "center" });

  // 9. Attach Unified Footer
  addEastportCollegeFooterToPdf(doc, profile.name);

  // 10. Auto-Save PDF if requested
  if (saveAtEnd) {
    const cleanSupplierName = (lpo.supplierName || "SUPPLIER").replace(/[^a-zA-Z0-9]/g, "_");
    const filename = `LPO_${lpo.id}_${cleanSupplierName}.pdf`;
    doc.save(filename);
  }

  return doc;
}
