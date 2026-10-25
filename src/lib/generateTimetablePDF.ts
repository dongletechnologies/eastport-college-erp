/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Official Master & Program Timetable PDF Generator Suite
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Generates unified, high-definition official landscape PDF documents for:
 * 1. Single Program Weekly Timetables (All 39 Programs)
 * 2. Departmental Consolidated Timetable Bundles (8 Academic Schools)
 * 3. Comprehensive Master Institutional Timetable Booklet (Dynamic Executive Index + Program Pages)
 * 4. Individual Lecturer Weekly Teaching Timetables (17 Core Faculty Members)
 * 5. Master Timetable CSV / Excel Spreadsheet Export
 */

import { jsPDF } from "jspdf";
import {
  ProgramTimetable,
  OFFICIAL_TIMETABLES,
  TIMETABLE_DAYS,
  CORE_FACULTY_MEMBERS,
  ALL_COLLEGE_DEPARTMENTS,
  isLunchBreakSlotIndex,
  getTimetableById,
  getTimetablesByDepartment
} from "../data/officialTimetablesData";
import { renderOfficialLandscapePdfLetterhead, getInstitutionProfile } from "../utils/officialLetterhead";
import { addEastportCollegeFooterToPdf } from "./logoPresets";
import { SchoolProfile } from "../types";

/**
 * Draws a single program timetable grid on the current page of a landscape jsPDF doc
 */
function drawProgramTimetablePage(
  doc: jsPDF,
  program: ProgramTimetable,
  profile: SchoolProfile,
  pageIndex?: number,
  totalBookletPages?: number
): void {
  const pageWidth = 297;
  const pageHeight = 210;
  const margin = 8;
  const contentWidth = pageWidth - margin * 2; // 281mm

  // 1. Official Landscape Letterhead
  const startY = renderOfficialLandscapePdfLetterhead(
    doc,
    "OFFICIAL MASTER TIMETABLE",
    `${program.department.toUpperCase()} • ${program.title.toUpperCase()}`,
    `COHORT: ${program.intakeOrCohort.toUpperCase()} | MODE: ${program.studyMode?.toUpperCase() || "REGULAR"}`,
    new Date().toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" }),
    profile
  );

  // 2. Program Identification Bar
  const badgeY = startY + 1;
  const badgeHeight = 8;
  doc.setFillColor(15, 23, 42); // Navy #0f172a
  doc.rect(margin, badgeY, contentWidth, badgeHeight, "F");

  // Gold left indicator line
  doc.setFillColor(217, 119, 6); // Gold #d97706
  doc.rect(margin, badgeY, 2.5, badgeHeight, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(
    `${program.title.toUpperCase()} — ${program.intakeOrCohort.toUpperCase()}`,
    margin + 6,
    badgeY + 5.5
  );

  doc.setFontSize(7.2);
  doc.setTextColor(251, 191, 36); // Amber-400
  doc.text(
    `FACULTY: ${program.department.toUpperCase()} | LEVEL: ${program.academicLevel.toUpperCase()} | VENUE: ${program.primaryVenue || "CAMPUS"}`,
    pageWidth - margin - 4,
    badgeY + 5.5,
    { align: "right" }
  );

  // 3. Timetable Grid Geometry with Lunch Break
  const tableTopY = badgeY + badgeHeight + 2.5;
  const dayColWidth = 24;
  const isIct = program.timeFormat === "ict_extended";
  const lunchBreakIdx = isIct ? 1 : 2;
  const lunchBreakTime = isIct ? "12:30-2:00" : "1:00-2:00";
  const lunchColWidth = isIct ? 20 : 16;
  const numSlots = program.slots.length;
  const remainingWidth = contentWidth - dayColWidth - lunchColWidth;
  const slotColWidth = remainingWidth / numSlots;
  const headerHeight = 7.5;
  const rowHeight = 23.5; // 5 days * 23.5 = 117.5mm

  // Table Header Row
  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(margin, tableTopY, contentWidth, headerHeight, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.rect(margin, tableTopY, contentWidth, headerHeight, "S");

  // Top Left Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(15, 23, 42);
  doc.text("DAY / TIME", margin + dayColWidth / 2, tableTopY + 5.0, { align: "center" });

  // Slot Headers + Lunch Break Header
  program.slots.forEach((slot, sIdx) => {
    const slotX = margin + dayColWidth + sIdx * slotColWidth + (sIdx > lunchBreakIdx ? lunchColWidth : 0);
    doc.setDrawColor(203, 213, 225);
    doc.line(slotX, tableTopY, slotX, tableTopY + headerHeight);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(30, 58, 138); // Navy blue
    doc.text(slot, slotX + slotColWidth / 2, tableTopY + 5.0, { align: "center" });

    // Draw Lunch Break Header
    if (sIdx === lunchBreakIdx) {
      const lunchX = slotX + slotColWidth;
      doc.setFillColor(254, 243, 199); // amber-100
      doc.rect(lunchX, tableTopY, lunchColWidth, headerHeight, "F");
      doc.setDrawColor(245, 158, 11); // amber-500
      doc.rect(lunchX, tableTopY, lunchColWidth, headerHeight, "S");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(5.8);
      doc.setTextColor(180, 83, 9); // amber-700
      doc.text("LUNCH BREAK", lunchX + lunchColWidth / 2, tableTopY + 3.6, { align: "center" });
      doc.setFontSize(5.0);
      doc.text(lunchBreakTime, lunchX + lunchColWidth / 2, tableTopY + 6.4, { align: "center" });
    }
  });

  // 4. Rows for Monday to Friday
  let curY = tableTopY + headerHeight;

  TIMETABLE_DAYS.forEach((day, dIdx) => {
    const isEven = dIdx % 2 === 0;

    // Day label cell background
    doc.setFillColor(isEven ? 248 : 241, isEven ? 250 : 245, isEven ? 252 : 249);
    doc.rect(margin, curY, dayColWidth, rowHeight, "F");
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, curY, dayColWidth, rowHeight, "S");

    // Day Name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(day.name.toUpperCase(), margin + dayColWidth / 2, curY + rowHeight / 2 + 1.5, { align: "center" });

    // Each Slot Cell
    program.slots.forEach((slot, sIdx) => {
      const cellX = margin + dayColWidth + sIdx * slotColWidth + (sIdx > lunchBreakIdx ? lunchColWidth : 0);
      const slotItem = program.schedule[day.id]?.[slot];

      // Cell border & background
      if (slotItem?.isWorship) {
        // High-contrast Worship slot styling
        doc.setFillColor(245, 243, 255); // purple-50
        doc.rect(cellX, curY, slotColWidth, rowHeight, "F");
        doc.setDrawColor(196, 181, 253); // purple-300
        doc.rect(cellX, curY, slotColWidth, rowHeight, "S");

        // Worship badge in center
        const badgeW = slotColWidth - 6;
        const badgeH = 15;
        const badgeBX = cellX + 3;
        const badgeBY = curY + (rowHeight - badgeH) / 2;

        doc.setFillColor(109, 40, 217); // Purple #6d28d9
        doc.roundedRect(badgeBX, badgeBY, badgeW, badgeH, 1.5, 1.5, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.setTextColor(255, 255, 255);
        doc.text("ALL-COLLEGE WORSHIP", badgeBX + badgeW / 2, badgeBY + 6.0, { align: "center" });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.5);
        doc.setTextColor(233, 213, 255);
        doc.text("Main Campus Assembly", badgeBX + badgeW / 2, badgeBY + 10.8, { align: "center" });
      } else if (slotItem) {
        // Standard Lesson Cell
        doc.setFillColor(255, 255, 255);
        doc.rect(cellX, curY, slotColWidth, rowHeight, "F");
        doc.setDrawColor(226, 232, 240);
        doc.rect(cellX, curY, slotColWidth, rowHeight, "S");

        // Top accent line
        doc.setFillColor(30, 58, 138); // Navy accent
        doc.rect(cellX, curY, slotColWidth, 0.8, "F");

        // Unit Name (Bold)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.6);
        doc.setTextColor(15, 23, 42); // slate-900
        const allTitleLines = doc.splitTextToSize(slotItem.unitName, slotColWidth - 5);
        const titleLines = allTitleLines.slice(0, 2);
        doc.text(titleLines, cellX + 2.5, curY + 4.2);

        const titleBottomY = curY + 4.2 + (titleLines.length * 3.0);

        // Lecturer / Tutor Row (Spaced & Prominent)
        if (slotItem.lecturer) {
          const tutorText = `Tutor: ${slotItem.lecturer}`;
          doc.setFont("helvetica", "bold");
          doc.setFontSize(5.8);
          doc.setTextColor(30, 58, 138); // Blue-900
          
          // Subtle pill background
          doc.setFillColor(238, 242, 255); // indigo-50
          const pillW = Math.min(doc.getTextWidth(tutorText) + 3, slotColWidth - 5);
          doc.roundedRect(cellX + 2.0, titleBottomY + 0.8, pillW, 4.0, 0.8, 0.8, "F");
          doc.text(tutorText, cellX + 3.5, titleBottomY + 3.8, { maxWidth: slotColWidth - 6 });
        }

        // Room & Cohort row
        const subDetails: string[] = [];
        if (slotItem.room) subDetails.push(`Venue: ${slotItem.room}`);
        if (slotItem.cohort) subDetails.push(`(${slotItem.cohort})`);

        if (subDetails.length > 0) {
          const roomY = titleBottomY + (slotItem.lecturer ? 8.2 : 4.0);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(5.2);
          doc.setTextColor(100, 116, 139); // Slate-500
          doc.text(subDetails.join(" • "), cellX + 2.5, Math.min(roomY, curY + rowHeight - 2.0), { maxWidth: slotColWidth - 5 });
        }
      } else {
        // Empty / Free slot
        doc.setFillColor(255, 255, 255);
        doc.rect(cellX, curY, slotColWidth, rowHeight, "F");
        doc.setDrawColor(241, 245, 249);
        doc.rect(cellX, curY, slotColWidth, rowHeight, "S");

        doc.setFont("helvetica", "italic");
        doc.setFontSize(5.5);
        doc.setTextColor(203, 213, 225);
        doc.text("Self Study / Practical", cellX + slotColWidth / 2, curY + rowHeight / 2 + 1, { align: "center" });
      }

      // Draw Lunch Break Cell in Body
      if (sIdx === lunchBreakIdx) {
        const lunchX = cellX + slotColWidth;
        doc.setFillColor(255, 251, 235); // amber-50
        doc.rect(lunchX, curY, lunchColWidth, rowHeight, "F");
        doc.setDrawColor(253, 230, 138); // amber-200
        doc.rect(lunchX, curY, lunchColWidth, rowHeight, "S");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(5.6);
        doc.setTextColor(146, 64, 14); // amber-800
        doc.text("LUNCH", lunchX + lunchColWidth / 2, curY + rowHeight / 2 - 2, { align: "center" });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(4.8);
        doc.setTextColor(180, 83, 9);
        doc.text("Cafeteria", lunchX + lunchColWidth / 2, curY + rowHeight / 2 + 2, { align: "center" });
      }
    });

    curY += rowHeight;
  });

  // 5. Bottom Summary & TVETA Notice Box
  const noticeY = curY + 2.5;
  const noticeH = 12;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, noticeY, contentWidth, noticeH, 1, 1, "F");
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, noticeY, contentWidth, noticeH, 1, 1, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.0);
  doc.setTextColor(15, 23, 42);
  doc.text("IMPORTANT ACADEMIC & INSTITUTIONAL GUIDELINES:", margin + 3.5, noticeY + 4.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    "1. All inter-departmental common units (Communication Skills, Work Ethics, Digital Literacy, Entrepreneurship) convene in Lecture Hall 1 (LH1).",
    margin + 3.5,
    noticeY + 7.8
  );
  doc.text(
    "2. Wednesday 11:30 AM – 01:00 PM is reserved for All-College Worship. Attendance is mandatory for all resident and day scholars.",
    margin + 3.5,
    noticeY + 10.5
  );

  // Verification stamp text on right
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(30, 58, 138);
  doc.text("ACCREDITED TVETA SYLLABUS", pageWidth - margin - 4, noticeY + 5.0, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text("OFFICIALLY APPROVED BY ACADEMIC REGISTRAR", pageWidth - margin - 4, noticeY + 8.5, { align: "right" });

  if (pageIndex && totalBookletPages) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    doc.setTextColor(100, 116, 139);
    doc.text(`Page ${pageIndex} of ${totalBookletPages}`, pageWidth - margin - 4, pageHeight - 6, { align: "right" });
  }
}


/**
 * Generates a Departmental Bundle Timetable PDF
 */
export function generateSingleProgramTimetablePDF(
  programId: string,
  profile: SchoolProfile = getInstitutionProfile(),
  saveAtEnd: boolean = true,
  programsList?: ProgramTimetable[]
): jsPDF {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4"
  });

  const program = (programsList && programsList.find(p => p.id === programId)) || getTimetableById(programId) || OFFICIAL_TIMETABLES[0];

  drawProgramTimetablePage(doc, program, profile);
  addEastportCollegeFooterToPdf(doc, profile.name);

  if (saveAtEnd) {
    const filename = `Timetable_${program.code}_${program.title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
    doc.save(filename);
  }

  return doc;
}

/**
 * Generates a Departmental Bundle Timetable PDF
 */
export function generateDepartmentBundleTimetablePDF(
  departmentId: string,
  profile: SchoolProfile = getInstitutionProfile(),
  saveAtEnd: boolean = true,
  programsList?: ProgramTimetable[]
): jsPDF {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4"
  });

  const deptPrograms = programsList
    ? (departmentId === "all" ? programsList : programsList.filter(p => p.departmentId === departmentId))
    : getTimetablesByDepartment(departmentId);
  if (deptPrograms.length === 0) {
    alert("No timetables found for this department.");
    return doc;
  }

  deptPrograms.forEach((program, idx) => {
    if (idx > 0) {
      doc.addPage("a4", "landscape");
    }
    drawProgramTimetablePage(doc, program, profile, idx + 1, deptPrograms.length);
  });

  addEastportCollegeFooterToPdf(doc, profile.name);

  if (saveAtEnd) {
    const deptInfo = ALL_COLLEGE_DEPARTMENTS.find(d => d.id === departmentId);
    const filename = `Timetable_Bundle_${deptInfo?.code || departmentId.toUpperCase()}_2026.pdf`;
    doc.save(filename);
  }

  return doc;
}

/**
 * Generates the Comprehensive Master Timetable Booklet PDF
 */
export function generateMasterTimetableBookletPDF(
  profile: SchoolProfile = getInstitutionProfile(),
  saveAtEnd: boolean = true,
  programsList: ProgramTimetable[] = OFFICIAL_TIMETABLES
): jsPDF {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = 297;
  const margin = 8;
  const contentWidth = pageWidth - margin * 2;
  const totalPrograms = programsList.length;
  const totalPages = totalPrograms + 1; // 1 Cover + Program Pages

  // -------------------------------------------------------------
  // PAGE 1: OFFICIAL COVER & MASTER EXECUTIVE INDEX
  // -------------------------------------------------------------
  const startY = renderOfficialLandscapePdfLetterhead(
    doc,
    "MASTER INSTITUTIONAL TIMETABLE BOOKLET",
    `COMPLETE ACADEMIC SCHEDULE MATRIX • ALL ${totalPrograms} SEPARATED PROGRAMS`,
    "TERM 1 / 2026 ACADEMIC SESSION",
    new Date().toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" }),
    profile
  );

  // Executive Summary Banner
  const bannerY = startY + 1;
  const bannerH = 10;
  doc.setFillColor(15, 23, 42); // Navy
  doc.rect(margin, bannerY, contentWidth, bannerH, "F");

  doc.setFillColor(217, 119, 6); // Gold
  doc.rect(margin, bannerY, 3, bannerH, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("EXECUTIVE MASTER TIMETABLE DIRECTORY & INDEX", margin + 6, bannerY + 6.5);

  doc.setFontSize(7.5);
  doc.setTextColor(251, 191, 36);
  doc.text(
    `TOTAL ENROLLED PROGRAMS: ${totalPrograms} | ACADEMIC SCHOOLS: 9 | CORE FACULTY: 17`,
    pageWidth - margin - 4,
    bannerY + 6.5,
    { align: "right" }
  );

  // Department Grid on Index Page (3 Columns x 3 Rows for 9 Schools)
  const startGridY = bannerY + bannerH + 2.5;
  const numCols = 3;
  const colW = (contentWidth - (numCols - 1) * 3) / numCols; // ~91.6mm
  const cardH = 34.5; // 3 rows * 35.5 = ~106.5mm

  const deptsToDisplay = ALL_COLLEGE_DEPARTMENTS.filter(d => d.id !== "all");

  let currentPageCounter = 2;

  deptsToDisplay.forEach((dept, dIdx) => {
    const colIdx = dIdx % numCols;
    const rowIdx = Math.floor(dIdx / numCols);
    const cardX = margin + colIdx * (colW + 3);
    const cardY = startGridY + rowIdx * (cardH + 2.0);

    const deptProgs = programsList.filter(p => p.departmentId === dept.id);

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(cardX, cardY, colW, cardH, 1.2, 1.2, "F");
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(cardX, cardY, colW, cardH, 1.2, 1.2, "S");

    // Header strip for School
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(cardX, cardY, colW, 5.5, 1.2, 1.2, "F");
    doc.rect(cardX, cardY + 2.5, colW, 3, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.8);
    doc.setTextColor(255, 255, 255);
    doc.text(`${dept.code}: ${dept.name.substring(0, 36)} (${deptProgs.length})`, cardX + 2.5, cardY + 3.8);

    let progY = cardY + 8.5;
    deptProgs.forEach((p, pIdx) => {
      if (progY < cardY + cardH - 2) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(5.0);
        doc.setTextColor(15, 23, 42);
        doc.text(`${pIdx + 1}. ${p.title}`, cardX + 2.5, progY, { maxWidth: colW - 14 });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(4.8);
        doc.setTextColor(30, 58, 138);
        doc.text(`P.${currentPageCounter}`, cardX + colW - 2.5, progY, { align: "right" });

        progY += 5.2;
      }
      currentPageCounter++;
    });
  });

  // Signatures on Index Page
  const sigY = startGridY + 3 * (cardH + 2.0) + 1.5;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin + 10, sigY + 6, margin + 80, sigY + 6);
  doc.line(pageWidth - margin - 80, sigY + 6, pageWidth - margin - 10, sigY + 6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(15, 23, 42);
  doc.text("DR. ACADEMIC REGISTRAR", margin + 45, sigY + 9, { align: "center" });
  doc.text("DEAN OF ACADEMIC AFFAIRS & TIMETABLING", pageWidth - margin - 45, sigY + 9, { align: "center" });

  // -------------------------------------------------------------
  // PAGES 2 to N: ALL PROGRAM TIMETABLES
  // -------------------------------------------------------------
  programsList.forEach((prog, index) => {
    doc.addPage("a4", "landscape");
    drawProgramTimetablePage(doc, prog, profile, index + 2, totalPages);
  });

  addEastportCollegeFooterToPdf(doc, profile.name);

  if (saveAtEnd) {
    const filename = `Eastport_Master_Timetable_Booklet_2026.pdf`;
    doc.save(filename);
  }

  return doc;
}

/**
 * Generates an individual lecturer weekly timetable PDF
 */
export function generateLecturerTimetablePDF(
  lecturerNameOrId: string,
  profile: SchoolProfile = getInstitutionProfile(),
  saveAtEnd: boolean = true,
  programsList: ProgramTimetable[] = OFFICIAL_TIMETABLES
): jsPDF {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = 297;
  const margin = 8;
  const contentWidth = pageWidth - margin * 2;

  // Resolve matching faculty member
  const faculty = CORE_FACULTY_MEMBERS.find(
    f => f.id === lecturerNameOrId || f.name.toLowerCase() === lecturerNameOrId.toLowerCase() || f.name.toLowerCase().includes(lecturerNameOrId.toLowerCase())
  ) || { id: "lecturer", name: lecturerNameOrId, department: "Academic Faculty", roles: ["Lecturer"] };

  const startY = renderOfficialLandscapePdfLetterhead(
    doc,
    "FACULTY TEACHING TIMETABLE",
    `LECTURER: ${faculty.name.toUpperCase()} • ${faculty.department.toUpperCase()}`,
    `DISCIPLINES: ${faculty.roles.slice(0, 3).join(", ").toUpperCase()}`,
    new Date().toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" }),
    profile
  );

  // Badge
  const badgeY = startY + 1;
  const badgeHeight = 8;
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, badgeY, contentWidth, badgeHeight, "F");

  doc.setFillColor(217, 119, 6);
  doc.rect(margin, badgeY, 2.5, badgeHeight, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`TEACHING SCHEDULE — ${faculty.name.toUpperCase()}`, margin + 6, badgeY + 5.5);

  doc.setFontSize(7.5);
  doc.setTextColor(251, 191, 36);
  doc.text(`${faculty.department.toUpperCase()} | EASTPORT FACULTY`, pageWidth - margin - 4, badgeY + 5.5, { align: "right" });

  // Grid for Lecturer
  const tableTopY = badgeY + badgeHeight + 2.5;
  const colW = contentWidth / 5; // 5 days

  TIMETABLE_DAYS.forEach((day, dIdx) => {
    const dayX = margin + dIdx * colW;
    const dayH = 120;

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(dayX, tableTopY, colW - 2, dayH, 1, 1, "F");
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(dayX, tableTopY, colW - 2, dayH, 1, 1, "S");

    // Header
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(dayX, tableTopY, colW - 2, 7, 1, 1, "F");
    doc.rect(dayX, tableTopY + 4, colW - 2, 3, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(day.name.toUpperCase(), dayX + (colW - 2) / 2, tableTopY + 5, { align: "center" });

    // Aggregate slots for this lecturer on this day
    const facultyClean = faculty.name.toLowerCase().replace(/^(mr\.|md\.|dr\.|prof\.)\s*/, "").trim();
    let slotCardY = tableTopY + 9;

    programsList.forEach(prog => {
      Object.entries(prog.schedule[day.id] || {}).forEach(([slotTime, item]) => {
        if (item && item.lecturer) {
          const lName = item.lecturer.toLowerCase();
          if (lName.includes(facultyClean) || facultyClean.includes(lName.replace(/^(mr\.|md\.|dr\.|prof\.)\s*/, "").trim())) {
            if (slotCardY < tableTopY + dayH - 18) {
              doc.setFillColor(255, 255, 255);
              doc.roundedRect(dayX + 2, slotCardY, colW - 6, 17, 1, 1, "F");
              doc.setDrawColor(203, 213, 225);
              doc.roundedRect(dayX + 2, slotCardY, colW - 6, 17, 1, 1, "S");

              doc.setFont("helvetica", "bold");
              doc.setFontSize(5.5);
              doc.setTextColor(30, 58, 138);
              doc.text(slotTime, dayX + 3.5, slotCardY + 4);

              if (item.room) {
                doc.setTextColor(217, 119, 6);
                doc.text(item.room, dayX + colW - 8, slotCardY + 4, { align: "right" });
              }

              doc.setFont("helvetica", "bold");
              doc.setFontSize(5.8);
              doc.setTextColor(15, 23, 42);
              doc.text(item.unitName, dayX + 3.5, slotCardY + 8.5, { maxWidth: colW - 10 });

              doc.setFont("helvetica", "normal");
              doc.setFontSize(4.8);
              doc.setTextColor(100, 116, 139);
              doc.text(`${prog.title.substring(0, 22)}...`, dayX + 3.5, slotCardY + 14);

              slotCardY += 19;
            }
          }
        }
      });
    });
  });

  addEastportCollegeFooterToPdf(doc, profile.name);

  if (saveAtEnd) {
    const filename = `Faculty_Timetable_${faculty.name.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
    doc.save(filename);
  }

  return doc;
}

/**
 * Generates and downloads the entire Master Timetable Matrix as a clean CSV Spreadsheet
 */
export function downloadMasterTimetableCsv(programsList: ProgramTimetable[] = OFFICIAL_TIMETABLES): void {
  const headers = [
    "Department",
    "Program Title",
    "Program Code",
    "Academic Level",
    "Mode of Study",
    "Intake / Cohort",
    "Primary Venue",
    "Day",
    "Time Slot",
    "Course Unit Title",
    "Assigned Lecturer",
    "Room / Venue",
    "Worship Slot"
  ];

  const rows: string[][] = [];

  programsList.forEach(prog => {
    TIMETABLE_DAYS.forEach(day => {
      prog.slots.forEach(slot => {
        const item = prog.schedule[day.id]?.[slot];
        if (item) {
          rows.push([
            `"${prog.department.replace(/"/g, '""')}"`,
            `"${prog.title.replace(/"/g, '""')}"`,
            `"${prog.code.replace(/"/g, '""')}"`,
            `"${prog.academicLevel.replace(/"/g, '""')}"`,
            `"${(prog.studyMode || "Full Time / Regular").replace(/"/g, '""')}"`,
            `"${prog.intakeOrCohort.replace(/"/g, '""')}"`,
            `"${(prog.primaryVenue || "LH1").replace(/"/g, '""')}"`,
            `"${day.name}"`,
            `"${slot}"`,
            `"${item.unitName.replace(/"/g, '""')}"`,
            `"${(item.lecturer || "Faculty Assigned").replace(/"/g, '""')}"`,
            `"${(item.room || prog.primaryVenue || "Main Campus").replace(/"/g, '""')}"`,
            `"${item.isWorship ? "Yes" : "No"}"`
          ]);
        }
      });
    });
  });

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Eastport_Master_Timetable_Matrix_${new Date().toISOString().split("T")[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
