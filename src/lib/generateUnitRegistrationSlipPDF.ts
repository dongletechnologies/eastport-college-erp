import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { Student, SchoolProfile, EastportCourse, CourseUnit } from "../types";
import { addEastportCollegeFooterToPdf } from "./logoPresets";
import { renderOfficialPdfLetterhead } from "../utils/officialLetterhead";
import { formatDate } from "./dateUtils";

export interface UnitRegistrationSlipOptions {
  student: Student;
  course: EastportCourse;
  enrolledUnits: CourseUnit[];
  profile: SchoolProfile;
  allocatedByRole?: string;
  allocatedByName?: string;
  semester?: string;
  academicYear?: string;
}

/**
 * Generates an official, highly styled PDF Semester Modular Unit Registration Slip
 */
export async function generateUnitRegistrationSlipPDF(options: UnitRegistrationSlipOptions): Promise<void> {
  const {
    student,
    course,
    enrolledUnits,
    profile,
    allocatedByRole = "Student Portal Self-Service",
    allocatedByName = student.fullName,
    semester = "Year 1 Term 1 (Jan - Apr 2026)",
    academicYear = "2026"
  } = options;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = doc.internal.pageSize.width; // 210mm
  const pageHeight = doc.internal.pageSize.height; // 297mm
  const leftMargin = 12;
  const rightMargin = pageWidth - 12;
  const contentWidth = pageWidth - 24;

  // 1. Official Institutional Header
  const dateStr = formatDate(new Date().toISOString());
  const refCode = `URS-${student.admissionNo.replace(/[^a-zA-Z0-9]/g, "")}-${academicYear}`;
  const startY = renderOfficialPdfLetterhead(
    doc,
    "UNIT REGISTRATION SLIP",
    "Office of the Academic Registrar & Student Records",
    `REF: ${refCode}`,
    dateStr
  );

  // 2. Student & Course Bio Matrix Box
  const bioBoxY = startY + 1.5;
  const bioBoxH = 34;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(leftMargin, bioBoxY, contentWidth, bioBoxH, 1.5, 1.5, "FD");

  const col1X = leftMargin + 3.5;
  const col2X = leftMargin + 112;

  let bioY = bioBoxY + 5.5;

  // Row 1
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text("STUDENT FULL NAME:", col1X, bioY);
  doc.setTextColor(15, 23, 42);
  doc.text(student.fullName.toUpperCase(), col1X + 32, bioY, { maxWidth: 74 });

  doc.setTextColor(71, 85, 105);
  doc.text("ADMISSION NO:", col2X, bioY);
  doc.setTextColor(30, 58, 138);
  doc.text(student.admissionNo, col2X + 26, bioY);

  // Row 2
  bioY += 6.0;
  doc.setTextColor(71, 85, 105);
  doc.text("PROGRAM / COURSE:", col1X, bioY);
  doc.setTextColor(15, 23, 42);
  const courseStr = `${course.name} (${course.code})`;
  doc.text(courseStr, col1X + 32, bioY, { maxWidth: 74 });

  doc.setTextColor(71, 85, 105);
  doc.text("QUALIFICATION:", col2X, bioY);
  doc.setTextColor(15, 23, 42);
  doc.text(course.level || "TVET Level 6", col2X + 26, bioY);

  // Row 3
  bioY += 6.0;
  doc.setTextColor(71, 85, 105);
  doc.text("SCHOOL / DEPT:", col1X, bioY);
  doc.setTextColor(15, 23, 42);
  doc.text(course.school || "School of Technical Studies", col1X + 32, bioY, { maxWidth: 74 });

  doc.setTextColor(71, 85, 105);
  doc.text("ACADEMIC STAGE:", col2X, bioY);
  doc.setTextColor(15, 23, 42);
  doc.text(semester.toUpperCase(), col2X + 26, bioY, { maxWidth: 44 });

  // Row 4
  bioY += 6.0;
  doc.setTextColor(71, 85, 105);
  doc.text("REGISTRATION MODE:", col1X, bioY);
  doc.setTextColor(5, 150, 105);
  doc.text(allocatedByRole, col1X + 32, bioY);

  doc.setTextColor(71, 85, 105);
  doc.text("CURRICULUM:", col2X, bioY);
  doc.setTextColor(15, 23, 42);
  doc.text("TVETA CDACC / KNEC", col2X + 26, bioY);

  // Row 5
  bioY += 6.0;
  doc.setTextColor(71, 85, 105);
  doc.text("REGISTERED BY:", col1X, bioY);
  doc.setTextColor(15, 23, 42);
  doc.text(allocatedByName, col1X + 32, bioY, { maxWidth: 74 });

  doc.setTextColor(71, 85, 105);
  doc.text("DATE ENROLLED:", col2X, bioY);
  doc.setTextColor(15, 23, 42);
  doc.text(dateStr, col2X + 26, bioY);

  // 3. Units Table
  const tableStartY = bioBoxY + bioBoxH + 3.5;
  const colWidths = [8, 24, 70, 26, 16, 24, 18];
  const colHeaders = ["#", "Unit Code", "Modular Unit Title & Competency", "Unit Type", "Hours", "Lecturer", "Status"];

  // Header row
  doc.setFillColor(15, 23, 42); // Navy
  doc.rect(leftMargin, tableStartY, contentWidth, 6.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.0);
  doc.setTextColor(255, 255, 255);

  let currentX = leftMargin;
  colHeaders.forEach((header, i) => {
    const width = colWidths[i];
    if (i === 0 || i === 4 || i === 6) {
      doc.text(header, currentX + width / 2, tableStartY + 4.5, { align: "center" });
    } else {
      doc.text(header, currentX + 2, tableStartY + 4.5);
    }
    currentX += width;
  });

  // Table rows
  let rowY = tableStartY + 6.5;
  const rowHeight = 6.2;

  enrolledUnits.forEach((unit, idx) => {
    // Alternating background
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(leftMargin, rowY, contentWidth, rowHeight, "F");
    } else {
      doc.setFillColor(255, 255, 255);
      doc.rect(leftMargin, rowY, contentWidth, rowHeight, "F");
    }

    // Row border
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.rect(leftMargin, rowY, contentWidth, rowHeight, "S");

    let cellX = leftMargin;

    // # Col
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.0);
    doc.setTextColor(100, 116, 139);
    doc.text(String(idx + 1), cellX + colWidths[0] / 2, rowY + 4.3, { align: "center" });
    cellX += colWidths[0];

    // Unit Code
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 58, 138);
    doc.text(unit.unitCode, cellX + 2, rowY + 4.3);
    cellX += colWidths[1];

    // Title
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(unit.unitTitle, cellX + 2, rowY + 4.3, { maxWidth: 66 });
    cellX += colWidths[2];

    // Unit Type
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    const typeText = unit.unitType || "Core Unit";
    doc.text(typeText, cellX + 2, rowY + 4.3, { maxWidth: 22 });
    cellX += colWidths[3];

    // Hours
    doc.setTextColor(51, 65, 85);
    doc.text(`${unit.creditHours || 60} Hrs`, cellX + colWidths[4] / 2, rowY + 4.3, { align: "center" });
    cellX += colWidths[4];

    // Lecturer
    doc.setTextColor(71, 85, 105);
    const lectText = unit.trainerLecturer || "Assigned Lect.";
    doc.text(lectText, cellX + 2, rowY + 4.3, { maxWidth: 20 });
    cellX += colWidths[5];

    // Status
    doc.setFont("helvetica", "bold");
    doc.setTextColor(5, 150, 105);
    doc.text("REGISTERED", cellX + colWidths[6] / 2, rowY + 4.3, { align: "center" });

    rowY += rowHeight;
  });

  const finalY = rowY;

  // 4. Summary & Units Metrics Bar
  const totalHours = enrolledUnits.reduce((sum, u) => sum + (u.creditHours || 60), 0);
  const totalCore = enrolledUnits.filter(u => (u.unitType || "").toLowerCase().includes("core")).length;
  const totalElectives = enrolledUnits.length - totalCore;

  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(leftMargin, finalY + 3.5, contentWidth, 14, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`TOTAL REGISTERED UNITS: ${enrolledUnits.length}`, leftMargin + 4, finalY + 8.5);
  doc.text(`CORE UNITS: ${totalCore}`, leftMargin + 52, finalY + 8.5);
  doc.text(`ELECTIVE / WORKSHOP: ${totalElectives}`, leftMargin + 90, finalY + 8.5);
  doc.text(`TOTAL CONTACT HOURS: ${totalHours} HRS`, leftMargin + 140, finalY + 8.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.2);
  doc.setTextColor(100, 116, 139);
  doc.text("All registered units conform with institutional syllabus minimum requirements (minimum 4 units / 240 contact hours per semester).", leftMargin + 4, finalY + 13.5);

  // 5. Security QR Code & Signatures
  const sigY = pageHeight - 34;

  // Verification QR Code
  try {
    const qrText = `https://eastportcollege.ac.ke/verify-enrollment?adm=${student.admissionNo}&units=${enrolledUnits.length}&year=${academicYear}&term=1`;
    const qrDataUrl = await QRCode.toDataURL(qrText, { margin: 1, width: 180, color: { dark: "#0f172a", light: "#ffffff" } });
    if (qrDataUrl) {
      doc.addImage(qrDataUrl, "PNG", leftMargin, sigY - 14, 18, 18);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(5);
      doc.setTextColor(100, 116, 139);
      doc.text("SCAN TO VERIFY", leftMargin + 9, sigY + 6, { align: "center" });
    }
  } catch (qrErr) {
    console.warn("QR code generation error in registration slip", qrErr);
  }

  // Student Undertaking
  doc.setFont("helvetica", "italic");
  doc.setFontSize(6.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `I hereby confirm that I have registered the modular units listed above for ${semester}. I commit to attending all lectures, laboratory practicals, and sitting for continuous assessment tests (CATs) and end-term TVETA/CDACC examinations.`,
    leftMargin + 22,
    sigY - 10,
    { maxWidth: contentWidth - 24 }
  );

  // Signatures Lines
  const sigLineY = sigY + 1;

  // Student Signature
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(leftMargin + 22, sigLineY, leftMargin + 66, sigLineY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text(student.fullName, leftMargin + 44, sigLineY + 3.5, { align: "center", maxWidth: 44 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Student Signature", leftMargin + 44, sigLineY + 6.5, { align: "center" });

  // Academic Dean / Registrar Signature
  doc.line(leftMargin + 78, sigLineY, leftMargin + 122, sigLineY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Jackline Cherotich", leftMargin + 100, sigLineY + 3.5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Academic Dean / Registrar", leftMargin + 100, sigLineY + 6.5, { align: "center" });

  // Principal / Official College Seal
  doc.line(leftMargin + 134, sigLineY, rightMargin, sigLineY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Dr. A. K. Cheruiyot", leftMargin + 158, sigLineY + 3.5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Principal / Official Stamp", leftMargin + 158, sigLineY + 6.5, { align: "center" });

  addEastportCollegeFooterToPdf(doc, profile.name);

  const fileName = `Unit_Registration_Slip_${student.admissionNo.replace(/[^a-zA-Z0-9]/g, "_")}_${student.fullName.replace(/\s+/g, "_")}.pdf`;
  doc.save(fileName);
}

