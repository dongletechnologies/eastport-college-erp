/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Native jsPDF Double-Sided Staff ID Card & Mass Production Suite
 * Portrait CR80 ISO standard (54.0 mm × 85.6 mm) & A4 Duplex Sheets (9 Cards/Page).
 */

import jsPDF from "jspdf";
import QRCode from "qrcode";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "../lib/eastportLogoBase64";
import { resolveImageToDataUrl, getProfilePhotoUrl } from "../lib/avatarUtils";
import { formatTeacherName } from "../types";
import { formatDualRoleTitle } from "../lib/roleCapabilities";
import { saveOrOpenPdf, sanitizeExportFilename } from "./studentIdCardPdf";

export interface StaffIdCardOptions {
  staff: {
    id?: string;
    fullName: string;
    employeeNo?: string;
    role?: string;
    department?: string;
    departmentId?: string;
    type?: string;
    gender?: string;
    phone?: string;
    email?: string;
    nationalId?: string;
    tscNumber?: string;
    status?: string;
    photoUrl?: string;
    isTeachingStaff?: boolean;
    secondaryRoles?: string[];
    specializations?: string[];
    dateOfJoining?: string;
  };
  profile?: {
    name?: string;
    address?: string;
    phone?: string;
    email?: string;
    moeRegNumber?: string;
    cardTheme?: string;
    logoUrl?: string;
    knecCode?: string;
  };
  safePhotoDataUrl?: string;
  qrDataUrl?: string;
}

export { saveOrOpenPdf, sanitizeExportFilename };

function safeEmbedImage(
  doc: jsPDF,
  dataUri: string | undefined,
  x: number,
  y: number,
  w: number,
  h: number
): boolean {
  if (!dataUri || typeof dataUri !== "string" || !dataUri.startsWith("data:image")) {
    return false;
  }
  try {
    let format = "PNG";
    if (dataUri.startsWith("data:image/jpeg") || dataUri.startsWith("data:image/jpg")) {
      format = "JPEG";
    } else if (dataUri.startsWith("data:image/webp")) {
      format = "WEBP";
    }
    doc.addImage(dataUri, format, x, y, w, h, undefined, "NONE");
    return true;
  } catch (err) {
    console.warn("jsPDF safeEmbedImage warning:", err);
    return false;
  }
}

/**
 * Renders the FRONT side of a Portrait CR80 Staff ID card at (originX, originY)
 */
export function renderStaffCardFront(
  doc: jsPDF,
  options: StaffIdCardOptions,
  originX = 0,
  originY = 0
): void {
  const { staff, profile, safePhotoDataUrl } = options;

  const cardWidth = 54.0;
  const cardHeight = 85.6;

  const schoolName = profile?.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE";
  const phone = profile?.phone || "0757 478 077 / 0787 185 959";

  // Card Background (Deep Slate-900 / Navy)
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(originX + 0.8, originY + 0.8, cardWidth - 1.6, cardHeight - 1.6, 2.5, 2.5, "F");

  // Amber Border
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.4);
  doc.roundedRect(originX + 0.8, originY + 0.8, cardWidth - 1.6, cardHeight - 1.6, 2.5, 2.5, "S");

  // Header Bar
  doc.setFillColor(30, 41, 59);
  doc.rect(originX + 0.8, originY + 0.8, cardWidth - 1.6, 14, "F");
  doc.setFillColor(245, 158, 11);
  doc.rect(originX + 0.8, originY + 14.8, cardWidth - 1.6, 0.6, "F");

  // Official Logo (with crisp white circular backing badge)
  doc.setFillColor(255, 255, 255);
  doc.circle(originX + cardWidth / 2, originY + 6.2, 4.2, "F");
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.25);
  doc.circle(originX + cardWidth / 2, originY + 6.2, 4.2, "S");

  safeEmbedImage(doc, EASTPORT_OFFICIAL_LOGO_BASE64, originX + (cardWidth - 8) / 2, originY + 2.2, 8, 8);

  // Institution Title
  doc.setFont("helvetica", "bold");
  const staffTitleFontSize = schoolName.length > 34 ? 3.8 : schoolName.length > 25 ? 4.4 : 4.8;
  doc.setFontSize(staffTitleFontSize);
  doc.setTextColor(255, 255, 255);
  doc.text(schoolName.toUpperCase(), originX + cardWidth / 2, originY + 11.6, { align: "center", maxWidth: 50 });

  doc.setFontSize(3.2);
  doc.setTextColor(245, 158, 11);
  doc.text(`STAFF IDENTIFICATION BADGE`, originX + cardWidth / 2, originY + 14.0, { align: "center" });

  // Photo Container
  const photoW = 24;
  const photoH = 29;
  const photoX = originX + (cardWidth - photoW) / 2;
  const photoY = originY + 17.5;

  doc.setFillColor(30, 41, 59);
  doc.roundedRect(photoX, photoY, photoW, photoH, 1.5, 1.5, "F");

  const photoSuccess = safeEmbedImage(doc, safePhotoDataUrl, photoX, photoY, photoW, photoH);
  if (!photoSuccess) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(photoX + 3, photoY + 5.5, 18, 18, 1.5, 1.5, "F");
    safeEmbedImage(doc, EASTPORT_OFFICIAL_LOGO_BASE64, photoX + 3, photoY + 5.5, 18, 18);
  }

  // Golden photo frame (round-cornered)
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.4);
  doc.roundedRect(photoX, photoY, photoW, photoH, 1.5, 1.5, "S");

  // Staff Full Name
  const formattedName = formatTeacherName(staff.fullName || "FACULTY / STAFF", staff.gender);
  doc.setFont("helvetica", "bold");
  const nameFontSize = formattedName.length > 24 ? 6.2 : formattedName.length > 18 ? 7.0 : 7.6;
  doc.setFontSize(nameFontSize);
  doc.setTextColor(255, 255, 255);
  doc.text(formattedName.toUpperCase(), originX + cardWidth / 2, originY + 50.5, { align: "center", maxWidth: 50 });

  // Role / Dual Role
  const cleanRole = formatDualRoleTitle(staff as any, (staff.role || "Faculty Lecturer").replace(/\s*Teacher$/i, ""));
  doc.setFontSize(5.2);
  doc.setTextColor(245, 158, 11);
  doc.text(cleanRole.toUpperCase(), originX + cardWidth / 2, originY + 54.5, { align: "center", maxWidth: 50 });

  // Department
  const deptName = staff.department || (staff.departmentId ? staff.departmentId.replace("DEPT-", "") : "Academic Faculty");
  doc.setFontSize(4.3);
  doc.setTextColor(148, 163, 184);
  doc.text(`DEPT: ${deptName.toUpperCase()}`, originX + cardWidth / 2, originY + 58.5, { align: "center", maxWidth: 50 });

  // Employee Number & National ID
  doc.setFont("courier", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(251, 191, 36);
  doc.text(`EMP NO: ${staff.employeeNo || staff.id || "STAFF-001"}`, originX + cardWidth / 2, originY + 62.5, { align: "center" });

  // Footer / Status Banner
  doc.setFillColor(30, 41, 59);
  doc.rect(originX + 0.8, originY + 66.5, cardWidth - 1.6, 18, "F");
  doc.setFillColor(245, 158, 11);
  doc.rect(originX + 0.8, originY + 66.5, cardWidth - 1.6, 0.4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(3.6);
  doc.setTextColor(16, 185, 129);
  const statusLabel = staff.type === "Non-Teaching" ? "OFFICIAL SUPPORT STAFF" : "OFFICIAL REGISTERED FACULTY";
  doc.text(statusLabel, originX + cardWidth / 2, originY + 70.5, { align: "center" });

  doc.setFontSize(3.1);
  doc.setTextColor(203, 213, 225);
  doc.text(`TEL: ${phone}`, originX + cardWidth / 2, originY + 74, { align: "center" });

  doc.setFontSize(2.6);
  doc.setTextColor(100, 116, 139);
  doc.text(`${schoolName.toUpperCase()} • POWERED BY DONGLE TECHNOLOGIES LTD.`, originX + cardWidth / 2, originY + 77.2, { align: "center", maxWidth: 50 });

  // Authorized signature line
  doc.setDrawColor(96, 165, 250);
  doc.setLineWidth(0.3);
  doc.line(originX + 15, originY + 80, originX + 39, originY + 80);
  doc.setFontSize(2.6);
  doc.setTextColor(148, 163, 184);
  doc.text("PRINCIPAL / REGISTRAR", originX + cardWidth / 2, originY + 82.5, { align: "center" });

  // Outer Golden Frame (Round-Cornered)
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.45);
  doc.roundedRect(originX + 0.8, originY + 0.8, cardWidth - 1.6, cardHeight - 1.6, 2.5, 2.5, "S");
}

/**
 * Renders the BACK side of a Portrait CR80 Staff ID card at (originX, originY)
 */
export function renderStaffCardBack(
  doc: jsPDF,
  options: StaffIdCardOptions,
  originX = 0,
  originY = 0
): void {
  const { staff, profile, qrDataUrl } = options;

  const cardWidth = 54.0;
  const cardHeight = 85.6;

  const schoolName = profile?.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE";
  const phone = profile?.phone || "0757 478 077 / 0787 185 959";
  const email = profile?.email || "info@eastportinternationalcollege.ac.ke";
  const cleanAddress = profile?.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD";

  // Card Background
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(originX + 0.8, originY + 0.8, cardWidth - 1.6, cardHeight - 1.6, 2.5, 2.5, "F");

  // Header Bar
  doc.setFillColor(30, 41, 59);
  doc.roundedRect(originX + 0.8, originY + 0.8, cardWidth - 1.6, 7.5, 2.5, 2.5, "F");
  doc.rect(originX + 0.8, originY + 4.5, cardWidth - 1.6, 3.0, "F");
  doc.setFillColor(245, 158, 11);
  doc.rect(originX + 0.8, originY + 7.5, cardWidth - 1.6, 0.4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(3.6);
  doc.setTextColor(255, 255, 255);
  doc.text("TERMS & CONDITIONS", originX + cardWidth / 2, originY + 5.5, { align: "center" });

  // Regulations / 5 Official Conditions
  doc.setFont("helvetica", "normal");
  doc.setFontSize(2.3);
  doc.setTextColor(203, 213, 225);

  const textLeft = originX + 2.8;
  const maxWidth = cardWidth - 5.6;

  let curY = originY + 10.0;
  doc.text(`• This non-transferable card remains the official property of ${schoolName}.`, textLeft, curY, { maxWidth });
  curY += 4.5;
  doc.text("• It must be presented upon request to authorized school administrators or security personnel.", textLeft, curY, { maxWidth });
  curY += 4.5;
  doc.text("• Alteration, forgery, or misuse of this card leads to immediate disciplinary action & privilege suspension.", textLeft, curY, { maxWidth });
  curY += 4.5;
  doc.text("• In case of damage or loss, report to the School Registrar or Human Resources Department immediately.", textLeft, curY, { maxWidth });
  curY += 4.5;
  doc.text(`• If found, please return to ${schoolName} or hand it over directly to the nearest police station.`, textLeft, curY, { maxWidth });

  // Return Notice Box (Golden rounded rectangle)
  doc.setFillColor(30, 41, 59);
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.25);
  doc.roundedRect(originX + 2.8, originY + 33.5, cardWidth - 5.6, 9.0, 1.2, 1.2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(2.2);
  doc.setTextColor(245, 158, 11);
  doc.text("IF FOUND, HAND TO NEAREST POLICE OR DELIVER TO:", originX + cardWidth / 2, originY + 36.0, { align: "center" });

  doc.setFontSize(2.8);
  doc.setTextColor(255, 255, 255);
  doc.text(schoolName.toUpperCase(), originX + cardWidth / 2, originY + 38.8, { align: "center", maxWidth: 46 });

  doc.setFontSize(2.1);
  doc.setTextColor(203, 213, 225);
  doc.text(cleanAddress.toUpperCase(), originX + cardWidth / 2, originY + 41.3, { align: "center", maxWidth: 46 });

  // QR Code Pass Box (Golden rounded frame with white background)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.35);
  doc.roundedRect(originX + 17.0, originY + 44.5, 20.0, 20.0, 1.5, 1.5, "FD");

  const qrSuccess = safeEmbedImage(doc, qrDataUrl, originX + 18.0, originY + 45.5, 18.0, 18.0);
  if (!qrSuccess) {
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(originX + 18.0, originY + 45.5, 18.0, 18.0, 1, 1, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(2.8);
    doc.setTextColor(100, 116, 139);
    doc.text("STAFF QR PASS", originX + cardWidth / 2, originY + 55.0, { align: "center" });
  }

  // Employee Identifier (No stars!)
  doc.setFont("courier", "bold");
  doc.setFontSize(4.0);
  doc.setTextColor(251, 191, 36);
  doc.text(`${staff.employeeNo || staff.id || "STAFF"}`, originX + cardWidth / 2, originY + 68.0, { align: "center" });

  // Scan instruction
  doc.setFont("helvetica", "bold");
  doc.setFontSize(2.8);
  doc.setTextColor(245, 158, 11);
  doc.text("SCAN TO VERIFY STAFF CREDENTIALS", originX + cardWidth / 2, originY + 71.3, { align: "center" });

  // Helpline
  doc.setFontSize(2.6);
  doc.setTextColor(203, 213, 225);
  doc.text(`HELP: ${phone} • ${email}`, originX + cardWidth / 2, originY + 74.8, { align: "center", maxWidth: 50 });

  // Bottom Institution & Dongle Technologies branding
  doc.setFontSize(2.4);
  doc.setTextColor(148, 163, 184);
  doc.text(`${schoolName.toUpperCase()} • Powered by Dongle Technologies Ltd.`, originX + cardWidth / 2, originY + 78.5, { align: "center", maxWidth: 50 });

  // Outer Golden Frame (Round-Cornered)
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.45);
  doc.roundedRect(originX + 0.8, originY + 0.8, cardWidth - 1.6, cardHeight - 1.6, 2.5, 2.5, "S");
}

/**
 * Prepares async photo Data URLs & verification QR codes for a staff member
 */
export async function prepareStaffCardOptions(
  staff: any,
  profile?: any
): Promise<StaffIdCardOptions> {
  const photoUrl = getProfilePhotoUrl(staff.fullName, staff.gender, "staff", staff.photoUrl);
  let safePhotoDataUrl: string | undefined;
  try {
    safePhotoDataUrl = await resolveImageToDataUrl(photoUrl);
  } catch (err) {
    console.warn("Staff photo resolve failed:", err);
  }

  const qrPayload = JSON.stringify({
    institution: profile?.name || "Eastport International Training College",
    staffId: staff.id || staff.employeeNo,
    employeeNo: staff.employeeNo,
    fullName: staff.fullName,
    role: staff.role,
    department: staff.department || staff.departmentId,
    type: staff.type,
    nationalId: staff.nationalId,
    status: staff.status,
    verifiedAt: new Date().toISOString()
  });

  let qrDataUrl: string | undefined;
  try {
    qrDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 1,
      width: 250,
      color: {
        dark: "#0f172a",
        light: "#ffffff"
      }
    });
  } catch (err) {
    console.warn("Staff QR generation failed:", err);
  }

  return {
    staff,
    profile,
    safePhotoDataUrl,
    qrDataUrl
  };
}

/**
 * Single Staff ID Card PDF generator (Portrait CR80 ISO 54.0 mm × 85.6 mm)
 */
export function generateStaffIdCardPdf(options: StaffIdCardOptions): jsPDF {
  const cardWidth = 54.0;
  const cardHeight = 85.6;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [cardWidth, cardHeight]
  });

  // Page 1: Front
  renderStaffCardFront(doc, options, 0, 0);

  // Page 2: Back
  doc.addPage([cardWidth, cardHeight], "portrait");
  renderStaffCardBack(doc, options, 0, 0);

  return doc;
}

/**
 * Mass Staff ID Cards PDF Generator
 * Supports:
 * - "cr80": Continuous 2 pages per staff (Front, Back) in CR80 portrait dimensions
 * - "a4_sheet": Standard A4 printable sheets (3 columns × 3 rows = 9 cards per page)
 *   with horizontal column mirroring on reverse pages for duplex double-sided printing.
 */
export async function generateMassStaffIdCardsPdf(
  optionsList: StaffIdCardOptions[],
  layout: "cr80" | "a4_sheet" = "cr80",
  onProgress?: (completed: number, total: number, currentName: string) => void
): Promise<jsPDF> {
  const cardWidth = 54.0;
  const cardHeight = 85.6;

  if (layout === "cr80") {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [cardWidth, cardHeight]
    });

    for (let i = 0; i < optionsList.length; i++) {
      const opt = optionsList[i];
      if (onProgress) {
        onProgress(i, optionsList.length, opt.staff.fullName);
        await new Promise((r) => setTimeout(r, 0));
      }

      if (i > 0) {
        doc.addPage([cardWidth, cardHeight], "portrait");
      }
      renderStaffCardFront(doc, opt, 0, 0);

      doc.addPage([cardWidth, cardHeight], "portrait");
      renderStaffCardBack(doc, opt, 0, 0);
    }

    if (onProgress) {
      onProgress(optionsList.length, optionsList.length, "Complete");
    }
    return doc;
  }

  // -------------------------------------------------------------
  // LAYOUT: A4 PRINTABLE SHEETS (3 COLUMNS × 3 ROWS = 9 CARDS / PAGE)
  // Page Size: 210 mm × 297 mm
  // -------------------------------------------------------------
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const cardsPerPage = 9;
  const cols = 3;
  const rows = 3;
  const gapX = 4.0;
  const gapY = 4.0;

  const totalWidth = cols * cardWidth + (cols - 1) * gapX; // 3 * 54 + 2 * 4 = 170 mm
  const totalHeight = rows * cardHeight + (rows - 1) * gapY; // 3 * 85.6 + 2 * 4 = 264.8 mm

  const leftMargin = (210 - totalWidth) / 2; // 20.0 mm
  const topMargin = (297 - totalHeight) / 2; // 16.1 mm

  const totalBatches = Math.ceil(optionsList.length / cardsPerPage);

  for (let b = 0; b < totalBatches; b++) {
    const batchStart = b * cardsPerPage;
    const batchCards = optionsList.slice(batchStart, batchStart + cardsPerPage);

    if (b > 0) {
      doc.addPage("a4", "portrait");
    }

    // -----------------------------------------------------------
    // BATCH SHEET FRONT (ODD PAGE)
    // -----------------------------------------------------------
    // Sheet Header Info
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `EASTPORT INTERNATIONAL TRAINING COLLEGE • OFFICIAL STAFF ID CARDS • BATCH SHEET ${b + 1} OF ${totalBatches} (FRONT SIDES)`,
      105,
      9,
      { align: "center" }
    );

    for (let slot = 0; slot < batchCards.length; slot++) {
      const opt = batchCards[slot];
      const col = slot % cols;
      const row = Math.floor(slot / cols);

      const x = leftMargin + col * (cardWidth + gapX);
      const y = topMargin + row * (cardHeight + gapY);

      // Render fine dashed cutting guideline
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.setLineDashPattern([1.5, 1.5], 0);
      doc.rect(x - 0.5, y - 0.5, cardWidth + 1.0, cardHeight + 1.0, "S");
      doc.setLineDashPattern([], 0);

      renderStaffCardFront(doc, opt, x, y);

      if (onProgress) {
        onProgress(batchStart + slot + 1, optionsList.length, opt.staff.fullName);
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    // -----------------------------------------------------------
    // BATCH SHEET BACK / DUPLEX REVERSE (EVEN PAGE)
    // Long-edge duplex mirroring: colBack = (cols - 1) - (slot % cols)
    // -----------------------------------------------------------
    doc.addPage("a4", "portrait");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `EASTPORT INTERNATIONAL TRAINING COLLEGE • OFFICIAL STAFF ID CARDS • BATCH SHEET ${b + 1} OF ${totalBatches} (REVERSE SIDES - DUPLEX ALIGNED)`,
      105,
      9,
      { align: "center" }
    );

    for (let slot = 0; slot < batchCards.length; slot++) {
      const opt = batchCards[slot];
      const colBack = (cols - 1) - (slot % cols);
      const rowBack = Math.floor(slot / cols);

      const x = leftMargin + colBack * (cardWidth + gapX);
      const y = topMargin + rowBack * (cardHeight + gapY);

      // Render fine dashed cutting guideline
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.setLineDashPattern([1.5, 1.5], 0);
      doc.rect(x - 0.5, y - 0.5, cardWidth + 1.0, cardHeight + 1.0, "S");
      doc.setLineDashPattern([], 0);

      renderStaffCardBack(doc, opt, x, y);
    }
  }

  if (onProgress) {
    onProgress(optionsList.length, optionsList.length, "Complete");
  }
  return doc;
}
