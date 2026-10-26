/**
 * Native jsPDF Double-Sided Student ID Card Generator
 * Complies with ISO/IEC 7810 ID-1 / CR80 standard card specifications (85.60 mm × 53.98 mm).
 * 
 * Generates vector graphics and sharp embedded images directly without HTML5 canvas tainting
 * or browser permission errors.
 * 
 * Supports:
 * - Single CR80 Dual-Sided PDF
 * - Mass / Batch Continuous CR80 Dual-Sided PDF (Direct PVC Card Printers)
 * - Mass / Batch A4 Printable Sheets PDF (8 Cards per Sheet with Cut Lines & Duplex Alignment)
 */

import jsPDF from "jspdf";
import QRCode from "qrcode";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "../lib/eastportLogoBase64";
import { EASTPORT_COURSES_CATALOG } from "../db";
import { resolveImageToDataUrl } from "../lib/avatarUtils";

export interface StudentIdCardOptions {
  student: {
    id?: string;
    fullName: string;
    admissionNo: string;
    gender?: string;
    status?: string;
    photoUrl?: string;
    nationalId?: string;
    nemisNumber?: string;
    classId?: string;
    schoolDepartment?: string;
  };
  courseName?: string;
  streamName?: string;
  schoolDepartment?: string;
  issueDate?: string;
  expiryDate?: string;
  profile?: {
    name?: string;
    address?: string;
    phone?: string;
    email?: string;
    moeRegNumber?: string;
    knecCode?: string;
    cardTheme?: string;
    logoUrl?: string;
  };
  safePhotoDataUrl?: string;
  qrDataUrl?: string;
}

export const CR80_WIDTH = 85.6;
export const CR80_HEIGHT = 54.0;

/**
 * Sanitizes any raw string for safe use in file downloads across all operating systems.
 * Removes slashes, backslashes, colons, and characters forbidden on Windows/macOS/Linux.
 */
export function sanitizeExportFilename(raw: string, fallback = "DOCUMENT"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const cleaned = raw
    .replace(/[/\\?%*:|"<>#]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_{2,}/g, "_")
    .trim();
  return cleaned || fallback;
}

/**
 * Safely embeds a base64 / data-URI image into a jsPDF document with auto-detected format
 * and comprehensive error trapping.
 */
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
 * Robust multi-tier PDF saving / downloading utility that prevents download blocks,
 * invalid filename exceptions, and permission errors.
 */
export function saveOrOpenPdf(doc: jsPDF, rawFileName: string): void {
  const cleanName = sanitizeExportFilename(rawFileName, "DOCUMENT.pdf");
  const finalFileName = cleanName.toLowerCase().endsWith(".pdf") ? cleanName : `${cleanName}.pdf`;

  try {
    doc.save(finalFileName);
  } catch (saveErr) {
    console.warn("Direct doc.save failed, trying Blob download fallback:", saveErr);
    try {
      const blob = doc.output("blob");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = finalFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (blobErr) {
      console.warn("Blob trigger failed, opening data URI in browser window:", blobErr);
      const dataUri = doc.output("datauristring");
      const newWin = window.open();
      if (newWin) {
        newWin.document.write(
          `<iframe src="${dataUri}" frameborder="0" style="border:0; position:fixed; top:0; left:0; right:0; bottom:0; width:100%; height:100%;" allowfullscreen></iframe>`
        );
      }
    }
  }
}

/**
 * Resolves the faculty / school department name for a student card.
 */
export function resolveSchoolDepartment(options: StudentIdCardOptions): string {
  const { student, courseName } = options;
  let resolvedSchool = options.schoolDepartment || student.schoolDepartment || "";
  if (!resolvedSchool && (courseName || student.classId)) {
    const searchTarget = (courseName || student.classId || "").toLowerCase();
    const matched = EASTPORT_COURSES_CATALOG.find(
      c => c.name.toLowerCase() === searchTarget ||
           c.id.toLowerCase() === searchTarget ||
           c.code.toLowerCase() === searchTarget ||
           searchTarget.includes(c.name.toLowerCase()) ||
           c.name.toLowerCase().includes(searchTarget)
    );
    if (matched?.school) {
      resolvedSchool = matched.school.replace(/^\d+\.\s*/, "");
    }
  }
  return resolvedSchool || "SCHOOL OF TECHNICAL & VOCATIONAL STUDIES";
}

/**
 * Renders the FRONT side of a single CR80 Student ID Card onto a jsPDF document at (originX, originY).
 */
export function renderStudentCardFront(
  doc: jsPDF,
  options: StudentIdCardOptions,
  originX = 0,
  originY = 0
): void {
  const { student, courseName, streamName, profile, safePhotoDataUrl } = options;
  const cardWidth = CR80_WIDTH;
  const cardHeight = CR80_HEIGHT;

  const schoolName = profile?.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE";
  const tvetaReg = profile?.moeRegNumber || "TVETA/REG/COLLEGE/00341";
  const phone = profile?.phone || "0757 478 077 / 0787 185 959";
  const expiryDate = options.expiryDate || "DEC 2027";
  const resolvedSchool = resolveSchoolDepartment(options);

  // 1. Dark Slate-900 Card Background
  doc.setFillColor(15, 23, 42); // slate-900
  doc.roundedRect(originX + 1, originY + 1, cardWidth - 2, cardHeight - 2, 2.5, 2.5, "F");

  // Outer border
  doc.setDrawColor(245, 158, 11); // amber-500
  doc.setLineWidth(0.4);
  doc.roundedRect(originX + 1, originY + 1, cardWidth - 2, cardHeight - 2, 2.5, 2.5, "S");

  // 2. Header Bar
  doc.setFillColor(30, 41, 59); // slate-800
  doc.rect(originX + 1, originY + 1, cardWidth - 2, 11.5, "F");
  
  // Gold accent header line
  doc.setFillColor(245, 158, 11);
  doc.rect(originX + 1, originY + 12.5, cardWidth - 2, 0.6, "F");

  // 3. Institution Logo (with crisp white circular backing badge)
  doc.setFillColor(255, 255, 255);
  doc.circle(originX + 7.05, originY + 6.25, 4.4, "F");
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.25);
  doc.circle(originX + 7.05, originY + 6.25, 4.4, "S");

  const logoSuccess = safeEmbedImage(doc, EASTPORT_OFFICIAL_LOGO_BASE64, originX + 2.8, originY + 2.0, 8.5, 8.5);
  if (!logoSuccess) {
    doc.setFillColor(245, 158, 11);
    doc.circle(originX + 7.05, originY + 6.25, 3.8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5);
    doc.setTextColor(15, 23, 42);
    doc.text(schoolName.charAt(0) || "E", originX + 7.05, originY + 7.6, { align: "center" });
  }

  // 4. Header Titles
  doc.setFont("helvetica", "bold");
  const titleFontSize = schoolName.length > 34 ? 4.8 : schoolName.length > 25 ? 5.3 : 6.0;
  doc.setFontSize(titleFontSize);
  doc.setTextColor(255, 255, 255);
  doc.text(schoolName.toUpperCase(), originX + 12.5, originY + 5.8, { maxWidth: 54 });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(3.6);
  doc.setTextColor(245, 158, 11);
  doc.text(`TVETA ACCREDITED • ${tvetaReg}`, originX + 12.5, originY + 9.8, { maxWidth: 54 });

  // 5. Chip Badge on Top Right
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.2);
  doc.roundedRect(originX + 68, originY + 3, 14.5, 6, 1, 1, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(4.2);
  doc.setTextColor(255, 255, 255);
  doc.text("STUDENT ID", originX + 75.25, originY + 7.2, { align: "center" });

  // 6. Student Photo Frame
  const photoX = originX + 3.5;
  const photoY = originY + 14.5;
  const photoW = 20;
  const photoH = 25;

  doc.setFillColor(30, 41, 59);
  doc.rect(photoX, photoY, photoW, photoH, "F");

  const photoSuccess = safeEmbedImage(doc, safePhotoDataUrl, photoX, photoY, photoW, photoH);
  if (!photoSuccess) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(photoX + 2.5, photoY + 5, 15, 15, 2, 2, "F");
    const fallbackLogoSuccess = safeEmbedImage(doc, EASTPORT_OFFICIAL_LOGO_BASE64, photoX + 2.5, photoY + 5, 15, 15);
    if (!fallbackLogoSuccess) {
      doc.setFillColor(51, 65, 85);
      doc.roundedRect(photoX + 2.5, photoY + 5, 15, 15, 2, 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(245, 158, 11);
      const initials = (student.fullName || "STUDENT")
        .split(" ")
        .map(n => n.charAt(0))
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase() || "ST";
      doc.text(initials, photoX + 10, photoY + 14.5, { align: "center" });
    }
  }

  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.4);
  doc.rect(photoX, photoY, photoW, photoH, "S");

  // 7. Student Details
  const textX = originX + 25.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(255, 255, 255);
  doc.text((student.fullName || "STUDENT").toUpperCase(), textX, originY + 17.0, { maxWidth: 57.5 });

  // Admission No
  doc.setFont("helvetica", "bold");
  doc.setFontSize(4.4);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text("ADMISSION NO:", textX, originY + 20.3);
  doc.setFont("courier", "bold");
  doc.setFontSize(6.0);
  doc.setTextColor(251, 191, 36); // amber-400
  doc.text(student.admissionNo || "N/A", textX + 18, originY + 20.3);

  // ID No / UPI
  doc.setFont("helvetica", "bold");
  doc.setFontSize(4.4);
  doc.setTextColor(148, 163, 184);
  doc.text("ID NO:", textX, originY + 23.3);
  doc.setFont("courier", "bold");
  doc.setFontSize(5.2);
  doc.setTextColor(226, 232, 240);
  doc.text(student.nationalId || student.nemisNumber || "N/A", textX + 18, originY + 23.3);

  // School
  doc.setFont("helvetica", "bold");
  doc.setFontSize(4.4);
  doc.setTextColor(148, 163, 184);
  doc.text("SCHOOL:", textX, originY + 26.3);
  doc.setFontSize(4.5);
  doc.setTextColor(203, 213, 225);
  doc.text(resolvedSchool.toUpperCase(), textX, originY + 29.2, { maxWidth: 57.5 });

  // Course / Program
  doc.setFont("helvetica", "bold");
  doc.setFontSize(4.4);
  doc.setTextColor(148, 163, 184);
  doc.text("COURSE / PROGRAM:", textX, originY + 32.3);
  doc.setFontSize(4.8);
  doc.setTextColor(255, 255, 255);
  doc.text((courseName || student.classId || "TVETA Certificate").toUpperCase(), textX, originY + 35.2, { maxWidth: 57.5 });

  // Mode of Study & Status
  doc.setFont("helvetica", "bold");
  doc.setFontSize(4.4);
  doc.setTextColor(148, 163, 184);
  doc.text("MODE OF STUDY:", textX, originY + 38.6);
  doc.setFontSize(4.6);
  doc.setTextColor(16, 185, 129); // emerald-500
  doc.text(`${streamName || "Full Time"} • ${student.status || "Active"}`, textX + 21, originY + 38.6);

  // 8. Footer Area
  doc.setFillColor(15, 23, 42);
  doc.rect(originX + 1, originY + 41.5, cardWidth - 2, 11.5, "F");
  doc.setFillColor(245, 158, 11);
  doc.rect(originX + 1, originY + 41.5, cardWidth - 2, 0.4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(4);
  doc.setTextColor(148, 163, 184);
  doc.text("EMERGENCY LINE:", originX + 3.5, originY + 45);
  doc.setTextColor(255, 255, 255);
  doc.text(`TEL: ${phone}`, originX + 20, originY + 45);

  doc.setFontSize(3.6);
  doc.setTextColor(148, 163, 184);
  doc.text(`EXP: ${expiryDate} • OFFICIAL BIOMETRIC BADGE`, originX + 3.5, originY + 48);

  doc.setFontSize(3.3);
  doc.setTextColor(100, 116, 139);
  doc.text(`${schoolName.toUpperCase()} • POWERED BY DONGLE TECHNOLOGIES LTD.`, originX + 3.5, originY + 51);

  // Authorized Signature Box
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.15);
  doc.roundedRect(originX + 60, originY + 42.5, 23, 9.5, 1, 1, "S");
  doc.setFontSize(3);
  doc.setTextColor(148, 163, 184);
  doc.text("AUTHORIZED SIGNATURE", originX + 71.5, originY + 44.5, { align: "center" });

  doc.setDrawColor(96, 165, 250); // blue-400
  doc.setLineWidth(0.35);
  doc.line(originX + 63, originY + 47.5, originX + 79, originY + 47.5);

  doc.setFontSize(3.2);
  doc.setTextColor(226, 232, 240);
  doc.text("ACADEMIC REGISTRAR", originX + 71.5, originY + 50.5, { align: "center" });
}

/**
 * Renders the BACK side of a single CR80 Student ID Card onto a jsPDF document at (originX, originY).
 */
export function renderStudentCardBack(
  doc: jsPDF,
  options: StudentIdCardOptions,
  originX = 0,
  originY = 0
): void {
  const { profile, qrDataUrl } = options;
  const cardWidth = CR80_WIDTH;
  const cardHeight = CR80_HEIGHT;

  const schoolName = profile?.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE";
  const phone = profile?.phone || "0757 478 077 / 0787 185 959";
  const email = profile?.email || "info@eastportinternationalcollege.ac.ke";
  const cleanAddress = profile?.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD";

  // Background
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(originX + 1, originY + 1, cardWidth - 2, cardHeight - 2, 2.5, 2.5, "F");
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.4);
  doc.roundedRect(originX + 1, originY + 1, cardWidth - 2, cardHeight - 2, 2.5, 2.5, "S");

  // Header
  doc.setFillColor(30, 41, 59);
  doc.rect(originX + 1, originY + 1, cardWidth - 2, 8, "F");
  doc.setFillColor(245, 158, 11);
  doc.rect(originX + 1, originY + 9, cardWidth - 2, 0.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5);
  doc.setTextColor(255, 255, 255);
  doc.text("TERMS & CONDITIONS OF MEMBERSHIP", originX + cardWidth / 2, originY + 5.8, { align: "center" });

  // Conditions & Disclaimer
  doc.setTextColor(226, 232, 240);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(3.4);
  doc.text(
    `1. This Card is for personal identification when need to be and not for any business transaction of ${schoolName}.`,
    originX + 3.5,
    originY + 14.2,
    { maxWidth: cardWidth - 7 }
  );
  doc.text(
    "2. The same should be surrendered by the STUDENT UPON CLEARANCE OR EXPIRY DATE.",
    originX + 3.5,
    originY + 20.5,
    { maxWidth: cardWidth - 7 }
  );

  // Return Notice Box
  doc.setFillColor(30, 41, 59);
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.25);
  doc.roundedRect(originX + 3.5, originY + 26.2, cardWidth - 7, 9.5, 1, 1, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(3);
  doc.setTextColor(245, 158, 11);
  doc.text("IF FOUND, RETURN TO NEAREST POLICE STATION OR DELIVER TO:", originX + cardWidth / 2, originY + 28.5, { align: "center" });

  doc.setFontSize(4.2);
  doc.setTextColor(255, 255, 255);
  doc.text(schoolName.toUpperCase(), originX + cardWidth / 2, originY + 31.5, { align: "center" });

  doc.setFontSize(3.2);
  doc.setTextColor(203, 213, 225);
  doc.text(cleanAddress.toUpperCase(), originX + cardWidth / 2, originY + 34.0, { align: "center" });

  // Bottom QR Box (Left)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(originX + 3.5, originY + 37.5, 33, 14, 1, 1, "FD");

  const qrSuccess = safeEmbedImage(doc, qrDataUrl, originX + 4.5, originY + 38.2, 12.5, 12.5);
  if (!qrSuccess) {
    doc.setFillColor(241, 245, 249);
    doc.rect(originX + 4.5, originY + 38.2, 12.5, 12.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(3);
    doc.setTextColor(100, 116, 139);
    doc.text("QR PASS", originX + 10.75, originY + 45, { align: "center" });
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(3.3);
  doc.setTextColor(100, 116, 139);
  doc.text("SCAN TO VERIFY", originX + 18.5, originY + 41);

  doc.setFontSize(4.2);
  doc.setTextColor(15, 23, 42);
  doc.text("DIGITAL PASS", originX + 18.5, originY + 44.5);

  doc.setFontSize(3.5);
  doc.setTextColor(5, 150, 105); // emerald-600
  doc.text("✓ AUTHENTIC", originX + 18.5, originY + 47.5);

  doc.setFontSize(3);
  doc.setTextColor(100, 116, 139);
  doc.text("TVETA ACCREDITED", originX + 18.5, originY + 50);

  // Bottom Contacts Box (Right)
  doc.setFillColor(30, 41, 59);
  doc.setDrawColor(51, 65, 85);
  doc.roundedRect(originX + 38.5, originY + 37.5, cardWidth - 42, 14, 1, 1, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(3.5);
  doc.setTextColor(245, 158, 11);
  doc.text("REGISTRY HELPLINE:", originX + 40.5, originY + 41);

  doc.setFontSize(4.2);
  doc.setTextColor(255, 255, 255);
  doc.text(`TEL: ${phone}`, originX + 40.5, originY + 44.5);

  doc.setFontSize(3.5);
  doc.setTextColor(96, 165, 250);
  doc.text(email, originX + 40.5, originY + 47.5);

  doc.setFontSize(3);
  doc.setTextColor(148, 163, 184);
  doc.text(`KNEC: ${profile?.knecCode || "518112"} • CDACC: ${profile?.cdaccCode || "0350007"} • Powered by Dongle Technologies Ltd.`, originX + 40.5, originY + 50);
}

/**
 * Generates a single student ID Card PDF (2 pages: Front & Back).
 */
export function generateStudentIdCardPdf(options: StudentIdCardOptions): jsPDF {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [CR80_WIDTH, CR80_HEIGHT]
  });

  renderStudentCardFront(doc, options, 0, 0);
  doc.addPage([CR80_WIDTH, CR80_HEIGHT], "landscape");
  renderStudentCardBack(doc, options, 0, 0);

  return doc;
}

/**
 * Prepares complete StudentIdCardOptions asynchronously including high-quality photo data URL and QR code.
 */
export async function prepareStudentCardOptions(
  student: any,
  classes: any[] = [],
  streams: any[] = [],
  profile: any = {}
): Promise<StudentIdCardOptions> {
  const cls = classes.find(c => c.id === student.classId);
  const strm = streams.find(s => s.id === student.streamId);

  // 1. Resolve photo to base64
  let safePhotoDataUrl: string | undefined;
  try {
    const studentPhoto = student.photoUrl || (student as any).passportPhoto;
    if (studentPhoto) {
      safePhotoDataUrl = await resolveImageToDataUrl(studentPhoto);
    }
  } catch (err) {
    console.warn("Error resolving photo data URL:", err);
  }

  // 2. Generate QR code
  let qrDataUrl: string | undefined;
  try {
    const qrPayload = JSON.stringify({
      adm: student.admissionNo,
      name: student.fullName,
      id: student.nationalId || student.nemisNumber || "N/A",
      course: cls?.name || student.classId || "TVET Course",
      school: profile?.name || "Eastport International College",
      type: "STUDENT_ID_CARD",
      ts: Date.now()
    });
    qrDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 1,
      width: 160,
      color: { dark: "#0f172a", light: "#ffffff" }
    });
  } catch (err) {
    console.warn("Error generating QR code:", err);
  }

  return {
    student,
    courseName: cls?.name || student.classId,
    streamName: strm?.name || "Full Time",
    schoolDepartment: student.schoolDepartment,
    profile,
    safePhotoDataUrl,
    qrDataUrl
  };
}

/**
 * Generates a Mass / Batch Student ID Cards PDF.
 * 
 * @param optionsList Array of StudentIdCardOptions for all students to include.
 * @param layout "cr80" for continuous individual CR80 pages (for PVC badge printers),
 *               or "a4_sheet" for 8 cards per A4 page with duplex crop marks (for paper/laminator printing).
 * @param onProgress Optional callback notifying percentage progress (0 to 100).
 */
export async function generateMassStudentIdCardsPdf(
  optionsList: StudentIdCardOptions[],
  layout: "cr80" | "a4_sheet" = "cr80",
  onProgress?: (current: number, total: number) => void
): Promise<jsPDF> {
  const total = optionsList.length;
  if (total === 0) {
    throw new Error("No student ID cards to generate.");
  }

  if (layout === "cr80") {
    // -------------------------------------------------------------
    // FORMAT 1: CONTINUOUS CR80 PAGES (2 Pages per Student: Front & Back)
    // -------------------------------------------------------------
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: [CR80_WIDTH, CR80_HEIGHT]
    });

    for (let i = 0; i < total; i++) {
      const opt = optionsList[i];
      if (i > 0) {
        doc.addPage([CR80_WIDTH, CR80_HEIGHT], "landscape");
      }
      renderStudentCardFront(doc, opt, 0, 0);

      doc.addPage([CR80_WIDTH, CR80_HEIGHT], "landscape");
      renderStudentCardBack(doc, opt, 0, 0);

      if (onProgress) {
        onProgress(i + 1, total);
      }
    }

    return doc;
  }

  // -------------------------------------------------------------
  // FORMAT 2: A4 PRINTABLE SHEETS (8 CARDS PER SHEET • DUPLEX ALIGNED)
  // -------------------------------------------------------------
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4" // 210 mm × 297 mm
  });

  const cardsPerSheet = 8;
  const numBatches = Math.ceil(total / cardsPerSheet);

  // A4 Layout Grid Geometry
  const x0 = 12.0; // Left margin
  const gapX = 6.8; // Column gap
  const y0 = 20.0; // Top margin
  const gapY = 7.0; // Row gap

  const colPositions = [x0, x0 + CR80_WIDTH + gapX];
  const rowPositions = [
    y0,
    y0 + CR80_HEIGHT + gapY,
    y0 + (CR80_HEIGHT + gapY) * 2,
    y0 + (CR80_HEIGHT + gapY) * 3
  ];

  for (let batchIdx = 0; batchIdx < numBatches; batchIdx++) {
    const batchStudents = optionsList.slice(batchIdx * cardsPerSheet, (batchIdx + 1) * cardsPerSheet);
    
    if (batchIdx > 0) {
      doc.addPage("a4", "portrait");
    }

    // --- FRONT PAGE OF BATCH ---
    // 1. Sheet Header Guide
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 210, 12, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(
      `EASTPORT INTERNATIONAL TRAINING COLLEGE • BATCH STUDENT ID PRINT SHEET (SHEET ${batchIdx + 1} OF ${numBatches})`,
      105,
      6.2,
      { align: "center" }
    );
    doc.setFontSize(5.5);
    doc.setTextColor(245, 158, 11);
    doc.text(
      `FRONT SIDES • 8 CARDS PER A4 SHEET • ALIGNED FOR CR80 LAMINATION & CUTTING`,
      105,
      9.8,
      { align: "center" }
    );

    // 2. Render Fronts
    for (let slot = 0; slot < batchStudents.length; slot++) {
      const opt = batchStudents[slot];
      const col = slot % 2;
      const row = Math.floor(slot / 2);
      const posX = colPositions[col];
      const posY = rowPositions[row];

      // Outer crop cut outline
      doc.setDrawColor(203, 213, 225); // slate-300
      doc.setLineWidth(0.15);
      doc.rect(posX - 0.4, posY - 0.4, CR80_WIDTH + 0.8, CR80_HEIGHT + 0.8, "S");

      renderStudentCardFront(doc, opt, posX, posY);
    }

    // --- BACK PAGE OF BATCH (DUPLEX MIRRORED) ---
    doc.addPage("a4", "portrait");

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 12, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(
      `EASTPORT INTERNATIONAL TRAINING COLLEGE • BATCH STUDENT ID REVERSE SHEET (SHEET ${batchIdx + 1} OF ${numBatches})`,
      105,
      6.2,
      { align: "center" }
    );
    doc.setFontSize(5.5);
    doc.setTextColor(245, 158, 11);
    doc.text(
      `REVERSE SIDES • DUPLEX MIRRORED HORIZONTALLY (FLIP ON LONG EDGE TO MATCH FRONTS)`,
      105,
      9.8,
      { align: "center" }
    );

    // Render Backs with horizontal column mirroring so duplex printing aligns with front
    for (let slot = 0; slot < batchStudents.length; slot++) {
      const opt = batchStudents[slot];
      const colFront = slot % 2;
      const colBack = 1 - colFront; // Mirror column horizontally
      const row = Math.floor(slot / 2);
      const posX = colPositions[colBack];
      const posY = rowPositions[row];

      // Outer crop cut outline
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.15);
      doc.rect(posX - 0.4, posY - 0.4, CR80_WIDTH + 0.8, CR80_HEIGHT + 0.8, "S");

      renderStudentCardBack(doc, opt, posX, posY);

      if (onProgress) {
        const currentCount = Math.min(total, batchIdx * cardsPerSheet + slot + 1);
        onProgress(currentCount, total);
      }
    }
  }

  return doc;
}
