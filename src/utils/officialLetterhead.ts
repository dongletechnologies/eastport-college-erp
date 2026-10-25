/**
 * Official Institutional Letterhead & Footer Generator for Eastport International College
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * Provides standard, unified HTML and jsPDF letterheads and footers across all downloadable & printable files.
 */

import { jsPDF } from "jspdf";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "../lib/eastportLogoBase64";
import { EastportCollegeDatabase } from "../db";
import { SchoolProfile } from "../types";
import { addEastportCollegeFooterToPdf } from "../lib/logoPresets";

export interface LetterheadOptions {
  docTitle: string;
  subtitle?: string;
  refNo?: string;
  dateStr?: string;
  statusBadge?: string;
  statusColor?: "emerald" | "amber" | "blue" | "indigo" | "rose";
  showContactBar?: boolean;
  showAccreditation?: boolean;
  watermarkText?: string;
  paperSize?: "a4" | "a5" | "80mm";
}

export function getInstitutionProfile(): SchoolProfile {
  try {
    const p = EastportCollegeDatabase.get<SchoolProfile>("profile");
    if (p && (p.name || p.moeRegNumber)) return p;
    if (typeof localStorage !== "undefined") {
      const local = localStorage.getItem("eastport_college_profile");
      if (local) {
        const parsed = JSON.parse(local);
        if (parsed && (parsed.name || parsed.moeRegNumber)) return parsed;
      }
    }
  } catch {}
  return {
    name: "Eastport International Training College",
    motto: "Excellence in Professional Skills, Technology & Innovation",
    address: "Chai Plaza 2nd Floor (Kipchimatt Building), Kenyatta Street, P.O. Box 2112 - 20200, Kericho CBD (Next to I&M Bank)",
    postalAddress: "P.O. Box 2112 - 20200, Kericho, Kenya",
    location: "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD",
    phone: "0757 478 077 / 0787 185 959",
    email: "Info@eastportinternationalcollege.ac.ke",
    website: "eastportinternationalcollege.ac.ke",
    currentYearId: "2026",
    currentTermId: "Y2026-T1",
    nemisCode: "TVET-COL-10023",
    moeRegNumber: "TVETA/REG/COLLEGE/00341",
    knecCode: "401002",
    kraPin: "P051892341Z",
    bankName: "NCBA Bank Kenya PLC",
    bankAccountNo: "1002938475",
    bankBranch: "Kericho CBD Branch - Chai Plaza / Nairobi",
    bankAccountName: "EASTPORT INTERNATIONAL TRAINING COLLEGE - MAIN TUITION COLLECTION",
    mpesaPaybill: "888880"
  };
}

/**
 * Generate standard HTML Letterhead for printable windows, statements, receipts, and reports
 */
export function getOfficialInstitutionLetterheadHtml(options: LetterheadOptions): string {
  const profile = getInstitutionProfile();
  const dateString = options.dateStr || new Date().toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" });
  const refCode = options.refNo || `EITC-DOC-${Date.now().toString().slice(-6)}`;

  if (options.paperSize === "80mm") {
    return `
      <div class="official-letterhead-container" style="border-bottom: 1.5px dashed #0f172a; padding-bottom: 6px; margin-bottom: 8px; font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; text-align: center; width: 100%; box-sizing: border-box;">
        <!-- Top Navy & Gold Accent Ribbon -->
        <div style="height: 3px; background: linear-gradient(90deg, #0f172a 0%, #1e1b4b 65%, #d97706 65%, #f59e0b 100%); border-radius: 2px; margin-bottom: 6px;"></div>
        
        <!-- Center Logo & Crest -->
        <div style="width: 44px; height: 44px; margin: 0 auto 4px auto; border-radius: 8px; border: 1.2px solid #d97706; padding: 2px; background: #ffffff; display: flex; align-items: center; justify-content: center;">
          <img src="${EASTPORT_OFFICIAL_LOGO_BASE64}" alt="Eastport College Logo" style="width: 100%; height: 100%; object-fit: contain;" />
        </div>
        
        <h1 style="margin: 0; font-size: 11px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.3px; line-height: 1.2;">
          ${profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE"}
        </h1>
        <div style="font-size: 7.5px; font-weight: 700; color: #b45309; text-transform: uppercase; letter-spacing: 0.4px; margin-top: 2px;">
          "${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS"}"
        </div>
        <div style="font-size: 7px; font-weight: 800; color: #334155; margin-top: 2px;">
          <span>TVETA ACCREDITED</span> • <span>REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}</span>
        </div>
        <div style="font-size: 7px; color: #64748b; margin-top: 2px; line-height: 1.25;">
          ${profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD"}<br/>
          <strong>Tel:</strong> ${profile.phone || "0757 478 077 / 0787 185 959"} | <strong>KRA PIN:</strong> ${profile.kraPin || "P051892341Z"}
        </div>

        <!-- Document Title Box -->
        <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px 6px; margin-top: 6px; text-align: center;">
          <div style="font-size: 9px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.3px;">
            ${options.docTitle}
          </div>
          ${options.subtitle ? `<div style="font-size: 7.5px; font-weight: 700; color: #b45309; margin-top: 1px;">${options.subtitle}</div>` : ""}
          <div style="font-size: 7.5px; font-family: monospace; font-weight: 800; color: #1e40af; margin-top: 2px;">
            REF: ${refCode}
          </div>
          <div style="font-size: 7px; color: #64748b; margin-top: 1px;">
            Date: ${dateString}
          </div>
          ${options.statusBadge ? `
            <div style="margin-top: 3px; display: inline-block; font-size: 7px; font-weight: 800; text-transform: uppercase; padding: 1.5px 5px; border-radius: 3px; background: ${options.statusColor === "emerald" ? "#dcfce7; color: #166534; border: 1px solid #86efac;" : options.statusColor === "amber" ? "#fef3c7; color: #92400e; border: 1px solid #fde68a;" : "#e0f2fe; color: #075985; border: 1px solid #7dd3fc;"}">
              ${options.statusBadge}
            </div>
          ` : ""}
        </div>
      </div>
    `;
  }

  return `
    <div class="official-letterhead-container" style="border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;">
      <!-- Top Navy & Gold Accent Ribbon -->
      <div style="height: 6px; background: linear-gradient(90deg, #0f172a 0%, #1e1b4b 65%, #d97706 65%, #f59e0b 100%); border-radius: 4px 4px 0 0; margin-bottom: 12px;"></div>
      
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 16px;">
        <!-- Left: Logo & Crest -->
        <div style="display: flex; align-items: center; gap: 14px; flex: 1;">
          <div style="width: 72px; height: 72px; min-width: 72px; border-radius: 12px; border: 1.5px solid #d97706; padding: 3px; background: #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.08); display: flex; align-items: center; justify-content: center;">
            <img src="${EASTPORT_OFFICIAL_LOGO_BASE64}" alt="Eastport International Training College Logo" style="width: 100%; height: 100%; object-fit: contain;" />
          </div>
          
          <div>
            <h1 style="margin: 0; font-size: 19px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; line-height: 1.15;">
              ${profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE"}
            </h1>
            <div style="font-size: 9.5px; font-weight: 700; color: #b45309; text-transform: uppercase; letter-spacing: 0.8px; margin-top: 2px;">
              "${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS, TECHNOLOGY & INNOVATION"}"
            </div>
            <div style="font-size: 9px; font-weight: 800; color: #334155; margin-top: 3px;">
              <span style="background: #e2e8f0; padding: 1px 5px; border-radius: 4px;">TVETA ACCREDITED</span>
              <span style="margin: 0 4px;">•</span>
              <span>REG NO: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}</span>
              <span style="margin: 0 4px;">•</span>
              <span>KNEC CENTRE NO: ${profile.knecCode || "401002"}</span>
            </div>
            <div style="font-size: 8.5px; color: #475569; margin-top: 4px; line-height: 1.55;">
              <div><strong>Campus:</strong> Chai Plaza 2nd Floor (Kipchimatt Building), Kenyatta Street, P.O. Box 2112 - 20200, Kericho CBD (Next to I&M Bank)</div>
              <div style="margin-top: 2px;"><strong>Tel:</strong> ${profile.phone || "0757 478 077 / 0787 185 959"} &nbsp;|&nbsp; <strong>Email:</strong> ${profile.email || "Info@eastportinternationalcollege.ac.ke"} &nbsp;|&nbsp; <strong>KRA PIN:</strong> ${profile.kraPin || "P051892341Z"}</div>
            </div>
          </div>
        </div>

        <!-- Right: Official Document Title Box -->
        <div style="background: rgba(248, 250, 252, 0.88); backdrop-filter: blur(2px); border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 8px 12px; text-align: center; min-width: 170px; max-width: 220px; box-shadow: 0 1px 2px rgba(0,0,0,0.04); position: relative; z-index: 2;">
          <div style="font-size: 10.5px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.4px; line-height: 1.2;">
            ${options.docTitle}
          </div>
          ${options.subtitle ? `<div style="font-size: 8.5px; font-weight: 700; color: #b45309; margin-top: 2px;">${options.subtitle}</div>` : ""}
          <div style="font-size: 8px; font-family: monospace; font-weight: 700; color: #475569; margin-top: 4px; border-top: 1px dashed #cbd5e1; padding-top: 3px;">
            REF: ${refCode}
          </div>
          <div style="font-size: 7.5px; color: #94a3b8; margin-top: 2px;">
            Date: ${dateString}
          </div>
          ${options.statusBadge ? `
            <div style="margin-top: 4px; display: inline-block; font-size: 8px; font-weight: 800; text-transform: uppercase; padding: 2px 6px; border-radius: 4px; background: ${options.statusColor === "emerald" ? "#dcfce7; color: #166534; border: 1px solid #86efac;" : options.statusColor === "amber" ? "#fef3c7; color: #92400e; border: 1px solid #fde68a;" : "#e0f2fe; color: #075985; border: 1px solid #7dd3fc;"}">
              ${options.statusBadge}
            </div>
          ` : ""}
        </div>
      </div>

      <!-- Watermark logo for the document body: clearly visible on top of cards without obscuring text -->
      <div class="watermark-container" style="position: absolute; top: 52%; left: 50%; transform: translate(-50%, -50%); width: 340px; height: 340px; opacity: 0.14; pointer-events: none; z-index: 10; display: flex; align-items: center; justify-content: center;">
        <img src="${EASTPORT_OFFICIAL_LOGO_BASE64}" alt="Eastport College Watermark" style="width: 100%; height: 100%; object-fit: contain;" />
      </div>
    </div>
  `;
}

/**
 * Standard HTML Footer for printable documents
 */
export function getOfficialInstitutionFooterHtml(paperSize?: "a4" | "a5" | "80mm"): string {
  const profile = getInstitutionProfile();
  if (paperSize === "80mm") {
    return `
      <div style="margin-top: 8px; border-top: 1px dashed #cbd5e1; padding-top: 4px; font-size: 6.8px; color: #64748b; text-align: center; font-family: 'Segoe UI', sans-serif; width: 100%; box-sizing: border-box;">
        <strong style="color: #0f172a;">${(profile.name || "Eastport International Training College").toUpperCase()}</strong><br/>
        Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD<br/>
        Tel: ${profile.phone || "0757 478 077 / 0787 185 959"} | TVETA: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}<br/>
        <span style="color: #1e3a8a; font-weight: 700;">Powered by Dongle Technologies</span>
      </div>
    `;
  }

  return `
    <div style="margin-top: 14px; border-top: 1.5px solid #cbd5e1; padding-top: 8px; font-size: 8px; color: #64748b; display: flex; justify-content: space-between; align-items: flex-end; font-family: 'Segoe UI', sans-serif;">
      <div style="line-height: 1.55;">
        <strong style="color: #0f172a;">${(profile.name || "Eastport International Training College").toUpperCase()}</strong> • Chai Plaza 2nd Floor (Kipchimatt Building), Kenyatta Street, P.O. Box 2112 - 20200, Kericho CBD (Next to I&M Bank)
        <br/>
        Tel: ${profile.phone || "0757 478 077 / 0787 185 959"} &nbsp;|&nbsp; Email: ${profile.email || "Info@eastportinternationalcollege.ac.ke"} &nbsp;|&nbsp; TVETA REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}
      </div>
      <div style="text-align: right; font-weight: 700; color: #1e3a8a;">
        Powered by Dongle Technologies
      </div>
    </div>
  `;
}

/**
 * Standard Print CSS Styles for official documents
 */
export function getOfficialDocumentStyles(format: "a4" | "a5" | "80mm" = "a4"): string {
  if (format === "80mm") {
    return `
      <style>
        @page {
          size: 80mm auto;
          margin: 2mm 3mm 3mm 3mm;
        }
        * {
          box-sizing: border-box;
        }
        body {
          font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
          color: #0f172a;
          background: #ffffff;
          margin: 0;
          padding: 0;
          font-size: 8.5px;
          line-height: 1.35;
          width: 100%;
          max-width: 74mm;
          word-break: break-word;
          overflow-wrap: break-word;
        }
        .page-container {
          width: 100%;
          max-width: 74mm;
          margin: 0 auto;
          padding: 1mm 0;
          background: #ffffff;
          word-break: break-word;
          overflow-wrap: break-word;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 4px;
          margin-bottom: 6px;
          font-size: 8px;
          table-layout: fixed;
        }
        th {
          background-color: #0f172a;
          color: #ffffff;
          font-weight: 800;
          text-transform: uppercase;
          font-size: 7.5px;
          letter-spacing: 0.3px;
          padding: 3px 4px;
          border: 1px solid #0f172a;
        }
        td {
          padding: 3px 4px;
          border: 1px solid #e2e8f0;
          font-size: 8px;
          word-break: break-word;
        }
        tr:nth-child(even) td {
          background-color: #f8fafc;
        }
        .section-heading {
          font-size: 8.5px;
          font-weight: 900;
          color: #0f172a;
          text-transform: uppercase;
          letter-spacing: 0.3px;
          border-bottom: 1.2px solid #0f172a;
          padding-bottom: 2px;
          margin-top: 6px;
          margin-bottom: 4px;
        }
        .badge-box {
          display: inline-block;
          padding: 1.5px 4px;
          border-radius: 3px;
          font-weight: 700;
          font-size: 7.5px;
          text-transform: uppercase;
        }
        .official-footer {
          margin-top: 8px;
          border-top: 1px dashed #cbd5e1;
          padding-top: 4px;
          font-size: 6.8px;
          color: #64748b;
          text-align: center;
        }
        @media print {
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            width: 74mm !important;
            max-width: 74mm !important;
          }
          .page-container {
            width: 74mm !important;
            max-width: 74mm !important;
            padding: 0 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      </style>
    `;
  }

  return `
    <style>
      @page {
        size: ${format === "a5" ? "A5 portrait" : "A4 portrait"};
        margin: 10mm 12mm 12mm 12mm;
      }
      * {
        box-sizing: border-box;
      }
      body {
        font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
        color: #0f172a;
        background: #ffffff;
        margin: 0;
        padding: 0;
        font-size: 11px;
        line-height: 1.45;
      }
      .page-container {
        position: relative;
        width: 100%;
        max-width: ${format === "a5" ? "148mm" : "210mm"};
        margin: 0 auto;
        background: #ffffff;
        overflow: hidden;
      }
      .watermark-container {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 350px;
        height: 350px;
        opacity: 0.14;
        pointer-events: none;
        z-index: 10;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .watermark-container img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 8px;
        margin-bottom: 12px;
        font-size: 10px;
        position: relative;
        z-index: 1;
      }
      th {
        background-color: #0f172a;
        color: #ffffff;
        font-weight: 800;
        text-transform: uppercase;
        font-size: 9px;
        letter-spacing: 0.5px;
        padding: 6px 8px;
        border: 1px solid #0f172a;
      }
      td {
        padding: 6px 8px;
        border: 1px solid #e2e8f0;
        background-color: rgba(255, 255, 255, 0.75);
      }
      tr:nth-child(even) td {
        background-color: rgba(248, 250, 252, 0.75);
      }
      .card-box, .stat-box, .meta-box, .info-box {
        background-color: rgba(248, 250, 252, 0.82) !important;
        backdrop-filter: blur(2px);
        position: relative;
        z-index: 1;
      }
      .section-heading {
        font-size: 11px;
        font-weight: 900;
        color: #0f172a;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        border-bottom: 1.5px solid #0f172a;
        padding-bottom: 3px;
        margin-top: 14px;
        margin-bottom: 6px;
      }
      .badge-box {
        display: inline-block;
        padding: 2px 6px;
        border-radius: 4px;
        font-weight: 700;
        font-size: 8.5px;
        text-transform: uppercase;
      }
      .official-footer {
        margin-top: 24px;
        border-top: 1.5px solid #cbd5e1;
        padding-top: 8px;
        font-size: 8.5px;
        color: #64748b;
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .no-print {
          display: none !important;
        }
      }
    </style>
  `;
}

/**
 * Draw the official institutional letterhead onto any portrait jsPDF document
 * @returns Y-coordinate where the content below the letterhead should start (in mm)
 */
export function renderOfficialPdfLetterhead(
  doc: jsPDF,
  title: string,
  subtitle?: string,
  refNo?: string,
  dateStr?: string,
  options: { yOffset?: number; compact?: boolean } = {}
): number {
  const profile = getInstitutionProfile();
  const yStart = options.yOffset || 8;
  const isCompact = options.compact || false;
  const height = isCompact ? 22 : 25;

  // 1. Double Outer Frame on Page
  doc.setDrawColor(203, 213, 225); // Slate-300
  doc.setLineWidth(0.7);
  doc.rect(7, 7, 196, 283);

  doc.setDrawColor(241, 245, 249); // Slate-100
  doc.setLineWidth(0.3);
  doc.rect(8.2, 8.2, 193.6, 280.6);

  // 2. Clear Watermark Logo (Center of Page)
  try {
    doc.saveGraphicsState?.();
    if ((doc as any).setGState) {
      (doc as any).setGState(new (doc as any).GState({ opacity: 0.12 }));
    }
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", 62, 105, 85, 85);
    doc.restoreGraphicsState?.();
  } catch {}

  // 3. Top Navy & Gold Accent Line
  doc.setFillColor(15, 23, 42); // Navy
  doc.rect(8.2, yStart, 193.6, 1.2, "F");
  doc.setFillColor(217, 119, 6); // Gold
  doc.rect(8.2, yStart + 1.2, 193.6, 0.4, "F");

  // 4. Logo Crest Circle (X=18, Y=yStart + 11)
  const logoCenterY = yStart + (height / 2);
  doc.setFillColor(255, 255, 255);
  doc.circle(18, logoCenterY, 7.5, "F");
  doc.setDrawColor(217, 119, 6); // Gold border
  doc.setLineWidth(0.35);
  doc.circle(18, logoCenterY, 7.5, "S");

  try {
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", 11.5, logoCenterY - 6.5, 13, 13);
  } catch {}

  // 5. Center Institution Details (X=28 to X=138)
  const instName = (profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase();
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(instName.length > 34 ? 9.5 : 10.5);
  doc.text(instName, 28, yStart + 5.0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(180, 83, 9); // Amber Gold motto
  doc.text(`"${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS, TECHNOLOGY & INNOVATION"}"`, 28, yStart + 8.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.0);
  doc.setTextColor(51, 65, 85); // Slate-700
  doc.text(`TVETA ACCREDITED  •  REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"}  •  KNEC CENTRE: ${profile.knecCode || "401002"}`, 28, yStart + 12.0);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.4);
  doc.setTextColor(100, 116, 139); // Slate-500
  doc.text(`Campus: ${profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD"}`, 28, yStart + 15.2, { maxWidth: 108 });
  doc.text(`Tel: ${profile.phone || "0757 478 077 / 0787 185 959"}   |   Email: ${profile.email || "Info@eastportinternationalcollege.ac.ke"}   |   KRA PIN: ${profile.kraPin || "P051892341Z"}`, 28, yStart + 18.6, { maxWidth: 108 });

  // 6. Right Document Title & Reference Box (X=140 to X=200, Width = 60mm)
  doc.setFillColor(248, 250, 252);
  doc.rect(140, yStart + 2.5, 60, height - 3.5, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(140, yStart + 2.5, 60, height - 3.5, "S");

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.text(title.toUpperCase(), 170, yStart + 7.5, { align: "center", maxWidth: 58 });

  if (subtitle) {
    doc.setFontSize(5.2);
    doc.setTextColor(180, 83, 9);
    doc.text(subtitle, 170, yStart + 11.0, { align: "center", maxWidth: 58 });
  }

  const effectiveRef = refNo || `REF: EITC-${Date.now().toString().slice(-6)}`;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(71, 85, 105);
  doc.text(effectiveRef, 170, yStart + (subtitle ? 14.5 : 12.0), { align: "center" });

  const effectiveDate = dateStr || new Date().toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" });
  doc.setFontSize(4.6);
  doc.setTextColor(100, 116, 139);
  doc.text(`Date: ${effectiveDate}`, 170, yStart + (subtitle ? 18.0 : 15.5), { align: "center" });

  // 7. Bottom Divider Rule
  const yEnd = yStart + height;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(8.2, yEnd, 201.8, yEnd);

  return yEnd + 3.5;
}

/**
 * Draw official institutional letterhead onto any landscape jsPDF document (e.g. Master Timetable, Transcripts)
 */
export function renderOfficialLandscapePdfLetterhead(
  doc: jsPDF,
  title: string,
  subtitle?: string,
  refNo?: string,
  dateStr?: string
): number {
  const profile = getInstitutionProfile();
  const width = doc.internal.pageSize.getWidth(); // 297mm for A4 landscape
  const yStart = 6;
  const height = 24;

  // Frame
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.6);
  doc.rect(6, 6, width - 12, 198);

  // Top Accent Bar
  doc.setFillColor(15, 23, 42); // Navy
  doc.rect(6, yStart, width - 12, 1.2, "F");
  doc.setFillColor(217, 119, 6); // Gold
  doc.rect(6, yStart + 1.2, width - 12, 0.4, "F");

  // Logo
  try {
    doc.addImage(EASTPORT_OFFICIAL_LOGO_BASE64, "PNG", 10, yStart + 3, 16, 16);
  } catch {}

  // Center Details
  const instName = (profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE").toUpperCase();
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(instName, 30, yStart + 7);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(180, 83, 9);
  doc.text(`"${profile.motto || "EXCELLENCE IN PROFESSIONAL SKILLS, TECHNOLOGY & INNOVATION"}"`, 30, yStart + 11.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(51, 65, 85);
  doc.text(`TVETA ACCREDITED • REG: ${profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"} • KNEC CENTRE: ${profile.knecCode || "401002"} • Address: ${profile.address || "Chai Plaza 2nd Floor, Kericho CBD"}`, 30, yStart + 15.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tel: ${profile.phone || "0757 478 077 / 0787 185 959"} | Email: ${profile.email || "Info@eastportinternationalcollege.ac.ke"} | KRA PIN: ${profile.kraPin || "P051892341Z"}`, 30, yStart + 19.5);

  // Right Title Box
  const rightX = width - 85;
  doc.setFillColor(248, 250, 252);
  doc.rect(rightX, yStart + 2.5, 77, height - 3.5, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(rightX, yStart + 2.5, 77, height - 3.5, "S");

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text(title.toUpperCase(), rightX + 38.5, yStart + 8, { align: "center", maxWidth: 74 });

  if (subtitle) {
    doc.setFontSize(6);
    doc.setTextColor(180, 83, 9);
    doc.text(subtitle, rightX + 38.5, yStart + 12.5, { align: "center", maxWidth: 74 });
  }

  const effectiveRef = refNo || `REF: EITC-TT-${Date.now().toString().slice(-6)}`;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.2);
  doc.setTextColor(71, 85, 105);
  doc.text(effectiveRef, rightX + 38.5, yStart + (subtitle ? 16.5 : 13.5), { align: "center" });

  const effectiveDate = dateStr || new Date().toLocaleDateString("en-KE");
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Date: ${effectiveDate}`, rightX + 38.5, yStart + (subtitle ? 20 : 17.5), { align: "center" });

  // Divider
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(6, yStart + height, width - 6, yStart + height);

  return yStart + height + 4;
}

/**
 * Attaches the official Eastport College footer to any jsPDF document (Portrait or Landscape)
 */
export function renderOfficialPdfFooter(doc: jsPDF): void {
  addEastportCollegeFooterToPdf(doc);
}
