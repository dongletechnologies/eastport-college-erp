/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import {
  generateStudentAdmissionNo,
  getNextAdmissionNumber,
  generateStaffEmployeeNo,
  getNextStaffEmployeeNo,
  validateStaffEmployeeNo,
  formatAdmissionNo,
  formatStaffEmployeeNo,
  generateStaffEmail,
  getCourseCodeAbbreviation
} from "../utils/idFormatter";
import { EASTPORT_COURSES_CATALOG } from "../db";
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Database,
  Users,
  Award,
  CreditCard,
  Briefcase,
  UserPlus,
  Book,
  ArrowRight,
  FileCheck,
  Check,
  X,
  Filter,
  Info,
  Layers,
  Sparkles,
  HelpCircle
} from "lucide-react";
import {
  Student,
  ExamMark,
  StudentFeeBill,
  FeeReceipt,
  Staff,
  Applicant,
  Book as LibraryBook,
  Gender,
  StudentStatus
} from "../types";
import { EastportCollegeDatabase } from "../db";

// Helper: Normalize & Format Kenyan Phone Numbers
function cleanPhoneNumber(rawPhone?: string): string {
  if (!rawPhone) return "+254 700 000 000";
  let digits = String(rawPhone).replace(/[^\d+]/g, "");
  if (digits.startsWith("254")) digits = "+" + digits;
  else if (digits.startsWith("0")) digits = "+254" + digits.substring(1);
  else if (digits.startsWith("7") || digits.startsWith("1")) digits = "+254" + digits;
  
  if (digits.startsWith("+254") && digits.length === 13) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 10)} ${digits.slice(10)}`;
  }
  return digits || "+254 700 000 000";
}

// Helper: Clean Person Name into Proper Presentation Case & Strip Whitespace
function cleanPersonName(rawName?: string): string {
  if (!rawName) return "";
  const cleaned = String(rawName).trim().replace(/\s+/g, " ");
  // If all uppercase and more than 3 letters, convert to Title Case
  if (cleaned.length > 3 && cleaned === cleaned.toUpperCase()) {
    return cleaned
      .toLowerCase()
      .split(" ")
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }
  return cleaned;
}

// Comprehensive Kenyan Spreadsheet Column Aliases Dictionary
const FIELD_ALIASES: Record<string, string[]> = {
  fullName: [
    "name", "names", "student name", "student names", "learner name", "full name", "fullname", "jina",
    "candidate name", "student", "applicant name", "member name", "trainee name", "student's name"
  ],
  admissionNo: [
    "adm no", "adm no.", "adm", "adm.", "admission", "admission no", "admission number",
    "reg no", "registration no", "reg no.", "reg number", "student no", "student id", "index no", "index", "roll no"
  ],
  classId: [
    "course", "programme", "program", "course enrolled", "trade", "department", "faculty", "class", "grade",
    "course name", "qualification", "field", "area of study", "level"
  ],
  streamId: [
    "intake", "stream", "session", "mode", "study mode", "shift", "cohort", "intake term"
  ],
  gender: [
    "gender", "sex", "m/f"
  ],
  dob: [
    "dob", "d.o.b", "date of birth", "birth date", "birthdate"
  ],
  guardianPhone: [
    "phone", "phone no", "phone number", "tel", "tel no", "telephone", "mobile", "contact", "contacts",
    "parent phone", "guardian phone", "cell", "cellphone", "parent contact", "sms phone", "contact no"
  ],
  guardianName: [
    "guardian", "parent", "guardian name", "parent name", "father", "mother", "sponsor", "next of kin"
  ],
  guardianEmail: [
    "email", "email address", "guardian email", "parent email"
  ],
  // Fee Ledger aliases
  studentId: [
    "adm no", "adm", "admission no", "admission", "student id", "reg no", "adm no.", "s/no"
  ],
  receiptNumber: [
    "receipt", "receipt no", "receipt number", "rec no", "receipt #", "voucher", "receipts"
  ],
  paidAmount: [
    "fee paid", "amount paid", "paid", "amount", "fee received", "total paid", "receipt amount"
  ],
  totalBilled: [
    "tuition fee", "total billed", "total fee", "billed", "invoice amount", "term fee", "fees", "total"
  ],
  feeBalance: [
    "balance", "fee balance", "outstanding", "bal", "arrears", "pending balance"
  ],
  referenceNo: [
    "mpesa", "m-pesa", "ref no", "reference", "transaction code", "bank slip", "trans ref", "cheque no"
  ]
};

// Smart Header Row & Data Detection
function detectHeaderRowAndParse(worksheet: XLSX.WorkSheet) {
  const rawRows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
  if (rawRows.length === 0) {
    return { headers: [], rows: [], detectedRowIndex: 0 };
  }

  const headerKeywords = [
    "name", "student", "adm", "admission", "reg", "course", "programme", "program",
    "phone", "tel", "contact", "gender", "sex", "dob", "birth", "fee", "paid",
    "balance", "total", "amount", "intake", "stream", "s/no", "no", "sn"
  ];

  let bestRowIndex = 0;
  let maxScore = -1;

  // Scan first 15 rows to find the true column headers (skipping titles, empty rows, banners)
  const scanLimit = Math.min(rawRows.length, 15);
  for (let r = 0; r < scanLimit; r++) {
    const row = rawRows[r];
    if (!Array.isArray(row) || row.length === 0) continue;

    let score = 0;
    const nonEmptyCells = row.filter(cell => String(cell).trim() !== "");
    if (nonEmptyCells.length < 2) continue; // Skip single-cell banner titles

    nonEmptyCells.forEach(cell => {
      const lower = String(cell).toLowerCase().trim();
      const hasKeyword = headerKeywords.some(kw => lower === kw || lower.includes(kw));
      if (hasKeyword) score++;
    });

    if (score > maxScore) {
      maxScore = score;
      bestRowIndex = r;
    }
  }

  const headerRow = rawRows[bestRowIndex] || [];
  const headers: string[] = [];
  const usedHeaders = new Set<string>();

  headerRow.forEach((cell, colIdx) => {
    let title = String(cell || "").trim();
    if (!title) {
      title = `Column_${String.fromCharCode(65 + (colIdx % 26))}${colIdx >= 26 ? Math.floor(colIdx / 26) : ""}`;
    }
    let uniqueTitle = title;
    let counter = 1;
    while (usedHeaders.has(uniqueTitle.toLowerCase())) {
      uniqueTitle = `${title}_${counter}`;
      counter++;
    }
    usedHeaders.add(uniqueTitle.toLowerCase());
    headers.push(uniqueTitle);
  });

  const dataRows: Record<string, any>[] = [];
  for (let r = bestRowIndex + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!Array.isArray(row)) continue;

    const hasData = row.some(cell => String(cell).trim() !== "");
    if (!hasData) continue;

    // Filter out summary/total lines at bottom of sheet
    const firstFewCells = row.slice(0, 3).map(c => String(c).toUpperCase().trim());
    const isSummaryRow = firstFewCells.some(c => 
      c === "TOTAL" || c === "TOTALS" || c === "SUB TOTAL" || c === "SUB-TOTAL" || c === "GRAND TOTAL" || c === "AVERAGE"
    );
    if (isSummaryRow) continue;

    const rowObj: Record<string, any> = {};
    headers.forEach((h, colIdx) => {
      rowObj[h] = row[colIdx] !== undefined ? row[colIdx] : "";
    });

    dataRows.push(rowObj);
  }

  return { headers, rows: dataRows, detectedRowIndex: bestRowIndex };
}

export type ImportTargetType = "students" | "marks" | "fees" | "staff" | "applicants" | "books";

interface ExcelDataImporterProps {
  students: Student[];
  staff: Staff[];
  applicants: Applicant[];
  books: LibraryBook[];
  classes: any[];
  streams: any[];
  exams: any[];
  subjects: any[];
  onUpdateStudents: (v: Student[]) => void;
  onUpdateExamMarks: (v: ExamMark[]) => void;
  onUpdateFeeBills: (v: StudentFeeBill[]) => void;
  onUpdateFeeReceipts?: (v: FeeReceipt[]) => void;
  onUpdateStaff: (v: Staff[]) => void;
  onUpdateApplicants: (v: Applicant[]) => void;
  onUpdateBooks: (v: LibraryBook[]) => void;
  logAction: (action: string, details: string) => void;
}

export default function ExcelDataImporter({
  students,
  staff,
  applicants,
  books,
  classes,
  streams,
  exams,
  subjects,
  onUpdateStudents,
  onUpdateExamMarks,
  onUpdateFeeBills,
  onUpdateFeeReceipts,
  onUpdateStaff,
  onUpdateApplicants,
  onUpdateBooks,
  logAction
}: ExcelDataImporterProps) {
  const [activeImportTarget, setActiveImportTarget] = useState<ImportTargetType>("students");
  const [fileName, setFileName] = useState<string>("");
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [rawWorkbook, setRawWorkbook] = useState<XLSX.WorkBook | null>(null);
  
  // Raw parsed rows
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<Record<string, any>[]>([]);
  const [detectedHeaderRowIndex, setDetectedHeaderRowIndex] = useState<number>(0);
  const [isMultiSheetMode, setIsMultiSheetMode] = useState<boolean>(false);
  const [autoGenerateAdmissionNumbers, setAutoGenerateAdmissionNumbers] = useState<boolean>(true);
  
  // Custom column mapping: systemField -> excelHeader
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  
  // Status and feedback
  const [importStep, setImportStep] = useState<"upload" | "map" | "preview" | "complete">("upload");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [importedSuccessCount, setImportedSuccessCount] = useState<number>(0);
  const [importedErrorCount, setImportedErrorCount] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "info" | "error" } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (text: string, type: "success" | "info" | "error") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Field requirements mapping per target type
  const targetConfig = {
    students: {
      title: "Students Master Roster",
      icon: Users,
      color: "border-blue-500 bg-blue-50 text-blue-700",
      description: "Import enrolled students bio-data, class assignments, and guardian contacts.",
      systemFields: [
        { key: "fullName", label: "Full Name", required: true, sample: "John Mwangi" },
        { key: "admissionNo", label: "Admission Number", required: false, sample: "EITC/CBM/0241/026 (Auto-generated if blank)" },
        { key: "classId", label: "Class / Course Program", required: false, sample: "CNA / DBM / Health (Auto-inferred)" },
        { key: "streamId", label: "Intake / Mode of Study", required: false, sample: "January / May / Day" },
        { key: "gender", label: "Gender (Male/Female)", required: false, sample: "Male" },
        { key: "dob", label: "Date of Birth (YYYY-MM-DD)", required: false, sample: "2006-05-14" },
        { key: "guardianName", label: "Guardian / Parent Name", required: false, sample: "Peter Mwangi" },
        { key: "guardianPhone", label: "Guardian Phone Number", required: false, sample: "+254 712 345 678" },
        { key: "guardianEmail", label: "Guardian Email Address", required: false, sample: "mwangi@gmail.com" },
      ]
    },
    marks: {
      title: "Exam Marks & Grades Batch",
      icon: Award,
      color: "border-purple-500 bg-purple-50 text-purple-700",
      description: "Import examination score sheets for students across subjects and exam series.",
      systemFields: [
        { key: "examId", label: "Exam Code / ID", required: true, sample: "EX-01" },
        { key: "studentId", label: "Student ID or Admission No", required: true, sample: "S-01" },
        { key: "subjectId", label: "Subject Code", required: true, sample: "SUB-MAT" },
        { key: "marksObtained", label: "Score / Marks Obtained", required: true, sample: "85" },
        { key: "remarks", label: "Teacher Qualitative Remarks", required: false, sample: "Excellent performance" }
      ]
    },
    fees: {
      title: "Fee Bills & Invoices Ledger",
      icon: CreditCard,
      color: "border-emerald-500 bg-emerald-50 text-emerald-700",
      description: "Import termly student fee bill balances, manual receipt numbers, and historical fee standings.",
      systemFields: [
        { key: "studentId", label: "Student ID or Admission No", required: true, sample: "EITC/CBM/0241/026" },
        { key: "fullName", label: "Student Full Name (Alternative Match)", required: false, sample: "John Mwangi" },
        { key: "receiptNumber", label: "Manual Physical Receipt No (e.g. 0492, REC-2025-014)", required: false, sample: "REC-2025-014" },
        { key: "paidAmount", label: "Amount Paid / Current Receipt (KES)", required: false, sample: "20000" },
        { key: "totalBilled", label: "Total Fee Billed / Invoiced (KES)", required: false, sample: "35000" },
        { key: "feeBalance", label: "Outstanding Balance (KES)", required: false, sample: "15000" },
        { key: "paymentDate", label: "Payment Date (YYYY-MM-DD)", required: false, sample: "2026-02-15" },
        { key: "paymentMethod", label: "Payment Method (Cash/M-Pesa/Bank/Cheque)", required: false, sample: "Cash" },
        { key: "referenceNo", label: "Bank / M-Pesa Transaction Ref", required: false, sample: "QGH784129" },
        { key: "termId", label: "Academic Term Code", required: false, sample: "TERM_1_2026" },
        { key: "remarks", label: "Billing Remarks / Note", required: false, sample: "Historical Excel Ledger Migration" }
      ]
    },
    staff: {
      title: "Teaching & Support Staff Roster",
      icon: Briefcase,
      color: "border-amber-500 bg-amber-50 text-amber-700",
      description: "Import staff directory, employment numbers, roles, and contacts.",
      systemFields: [
        { key: "employeeNo", label: "Employee Number", required: true, sample: "EMP-2026-05" },
        { key: "fullName", label: "Staff Full Name", required: true, sample: "Jane Wambui" },
        { key: "email", label: "Email Address", required: true, sample: "j.wambui@school.ac.ke" },
        { key: "phone", label: "Phone Number", required: false, sample: "+254 722 999 888" },
        { key: "role", label: "Designation / Role", required: true, sample: "Mathematics Teacher" },
        { key: "salary", label: "Monthly Base Salary (KES)", required: false, sample: "65000" }
      ]
    },
    applicants: {
      title: "Admissions & Intake Pipeline",
      icon: UserPlus,
      color: "border-teal-500 bg-teal-50 text-teal-700",
      description: "Import new candidate applications and CRM leads directly into intake pipeline.",
      systemFields: [
        { key: "fullName", label: "Candidate Name", required: true, sample: "David Otieno" },
        { key: "gender", label: "Gender", required: false, sample: "Male" },
        { key: "intendedGrade", label: "Intended Course / Grade", required: true, sample: "NA: Certified Nurse Assistant Course / Caregivers (C12-CNA)" },
        { key: "guardianName", label: "Sponsor / Parent Name", required: true, sample: "Mary Otieno" },
        { key: "guardianPhone", label: "Guardian Phone Number", required: true, sample: "+254 701 222 333" },
        { key: "guardianEmail", label: "Guardian Email", required: false, sample: "mary@otieno.com" },
        { key: "kcseGrade", label: "KCSE Mean Grade / Qualification", required: false, sample: "C+" }
      ]
    },
    books: {
      title: "Library Catalog & Books Inventory",
      icon: Book,
      color: "border-indigo-500 bg-indigo-50 text-indigo-700",
      description: "Import textbook catalogue, ISBN references, author names, and copy counts.",
      systemFields: [
        { key: "isbn", label: "ISBN / Book Code", required: true, sample: "978-01984242" },
        { key: "title", label: "Book Title", required: true, sample: "KLB Secondary Mathematics Book 4" },
        { key: "author", label: "Author / Publisher", required: true, sample: "Kenya Literature Bureau" },
        { key: "category", label: "Subject / Category", required: false, sample: "Mathematics" },
        { key: "copiesTotal", label: "Total Copies Available", required: true, sample: "45" }
      ]
    }
  };

  const currentConfig = targetConfig[activeImportTarget];

  // Helper: Download Sample Excel Template (.xlsx)
  const handleDownloadTemplate = () => {
    const fields = currentConfig.systemFields;
    // Build header row and sample data row
    const headerRow: Record<string, string> = {};
    const sampleRow: Record<string, string> = {};

    fields.forEach(f => {
      headerRow[f.key] = f.label;
      sampleRow[f.key] = f.sample;
    });

    const worksheet = XLSX.utils.json_to_sheet([sampleRow], {
      header: fields.map(f => f.key)
    });

    // Rename header keys to human label titles
    XLSX.utils.sheet_add_aoa(worksheet, [fields.map(f => f.label)], { origin: "A1" });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Import_Template");

    const templateFileName = `${activeImportTarget.toUpperCase()}_Import_Template.xlsx`;
    XLSX.writeFile(workbook, templateFileName);
    showToast(`Downloaded Excel template: ${templateFileName}`, "success");
    logAction("Downloaded Import Template", `Downloaded Excel import template file for: [${activeImportTarget}]`);
  };

  // Read uploaded Excel file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        setRawWorkbook(wb);
        setSheetNames(wb.SheetNames);

        // Load first sheet by default
        const firstSheetName = wb.SheetNames[0];
        setSelectedSheet(firstSheetName);
        parseSheetData(wb, firstSheetName);
        showToast(`Loaded ${wb.SheetNames.length} sheet(s) from ${file.name}`, "info");
      } catch (err: any) {
        showToast(`Failed to parse Excel file: ${err.message || err}`, "error");
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Helper: Auto-Map Headers against System Fields & Kenyan Field Aliases
  const runAutoMap = (headers: string[]) => {
    const autoMap: Record<string, string> = {};

    currentConfig.systemFields.forEach(f => {
      // 1. Direct exact or label match
      let match = headers.find(
        h =>
          h.toLowerCase().trim() === f.key.toLowerCase().trim() ||
          h.toLowerCase().trim() === f.label.toLowerCase().trim()
      );

      // 2. Alias dictionary lookup
      if (!match) {
        const aliases = FIELD_ALIASES[f.key] || [];
        match = headers.find(h => {
          const cleanH = h.toLowerCase().replace(/[^a-z0-9]/g, "");
          return aliases.some(alias => {
            const cleanA = alias.toLowerCase().replace(/[^a-z0-9]/g, "");
            return cleanH === cleanA || cleanH.includes(cleanA) || (cleanA.length > 4 && cleanA.includes(cleanH));
          });
        });
      }

      // 3. Fallback partial inclusion match
      if (!match) {
        match = headers.find(
          h =>
            h.toLowerCase().includes(f.key.toLowerCase()) ||
            f.label.toLowerCase().includes(h.toLowerCase())
        );
      }

      autoMap[f.key] = match || "";
    });

    setColumnMapping(autoMap);
  };

  // Parse specified sheet from workbook (with optional multi-sheet merge)
  const parseSheetData = (wb: XLSX.WorkBook, sheetName: string, mergeAll = false) => {
    setIsMultiSheetMode(mergeAll);

    if (mergeAll) {
      const allHeadersSet = new Set<string>();
      const combinedRows: Record<string, any>[] = [];

      wb.SheetNames.forEach(sName => {
        const ws = wb.Sheets[sName];
        if (!ws) return;
        const { headers, rows } = detectHeaderRowAndParse(ws);
        if (rows.length === 0) return;

        headers.forEach(h => allHeadersSet.add(h));
        rows.forEach(r => {
          combinedRows.push({ ...r, _sheetName: sName });
        });
      });

      if (combinedRows.length === 0) {
        showToast("No readable student data rows found in workbook.", "error");
        return;
      }

      allHeadersSet.add("_sheetName");
      const headers = Array.from(allHeadersSet);
      setParsedHeaders(headers);
      setParsedRows(combinedRows);
      setSelectedSheet("All Combined Sheets");
      setDetectedHeaderRowIndex(0);

      runAutoMap(headers);
      showToast(`Merged ${wb.SheetNames.length} sheets! Staged ${combinedRows.length} student records.`, "success");
      setImportStep("map");
      return;
    }

    const worksheet = wb.Sheets[sheetName];
    if (!worksheet) return;

    const { headers, rows, detectedRowIndex } = detectHeaderRowAndParse(worksheet);

    if (rows.length === 0) {
      setParsedHeaders([]);
      setParsedRows([]);
      showToast("Selected worksheet is empty or has no readable data rows.", "error");
      return;
    }

    setParsedHeaders(headers);
    setParsedRows(rows.map(r => ({ ...r, _sheetName: sheetName })));
    setDetectedHeaderRowIndex(detectedRowIndex);

    runAutoMap(headers);
    setImportStep("map");
  };

  // Handle sheet switch
  const handleSheetChange = (sheetName: string) => {
    setSelectedSheet(sheetName);
    if (rawWorkbook) {
      parseSheetData(rawWorkbook, sheetName, false);
    }
  };

  // Validate parsed row data
  const validateRow = (row: Record<string, any>) => {
    const missingRequired: string[] = [];

    // Filter out rows that are summaries or completely blank
    const mappedNameCol = columnMapping["fullName"];
    const valName = mappedNameCol ? String(row[mappedNameCol] || "").trim() : "";
    if (activeImportTarget === "students" || activeImportTarget === "applicants") {
      if (!valName) {
        missingRequired.push("Full Name");
        return { isValid: false, missingRequired };
      }
      const upper = valName.toUpperCase();
      if (upper.includes("TOTAL") || upper.includes("SUB TOTAL") || upper.includes("BALANCE")) {
        missingRequired.push("Summary Row (Ignored)");
        return { isValid: false, missingRequired };
      }
    }

    currentConfig.systemFields.forEach(f => {
      if (f.required) {
        // For fees import: either studentId OR fullName is sufficient to match a learner
        if (activeImportTarget === "fees" && f.key === "studentId") {
          const sId = columnMapping["studentId"] ? row[columnMapping["studentId"]] : "";
          const fName = columnMapping["fullName"] ? row[columnMapping["fullName"]] : "";
          if ((!sId || String(sId).trim() === "") && (!fName || String(fName).trim() === "")) {
            missingRequired.push("Student ID or Full Name");
          }
          return;
        }

        const mappedExcelHeader = columnMapping[f.key];
        const val = mappedExcelHeader ? row[mappedExcelHeader] : "";
        if (val === undefined || val === null || String(val).trim() === "") {
          missingRequired.push(f.label);
        }
      }
    });

    return {
      isValid: missingRequired.length === 0,
      missingRequired
    };
  };

  // Execute Bulk Import into Live Database
  const handleExecuteImport = () => {
    if (parsedRows.length === 0) return;

    setIsProcessing(true);
    let successCount = 0;
    let errorCount = 0;

    try {
      if (activeImportTarget === "students") {
        const newStudentList: Student[] = [...students];

        parsedRows.forEach((row, idx) => {
          const { isValid } = validateRow(row);
          if (!isValid) {
            errorCount++;
            return;
          }

          const rawName = String(row[columnMapping["fullName"]] || "").trim();
          if (!rawName) {
            errorCount++;
            return;
          }

          // Skip summary lines
          const upperName = rawName.toUpperCase();
          if (upperName.includes("TOTAL") || upperName.includes("SUM") || upperName === "SUB TOTAL") {
            return;
          }

          const name = cleanPersonName(rawName);

          // Course and Department Resolution
          const rawCourse = String(row[columnMapping["classId"]] || row["_sheetName"] || "CBM").trim();
          const courseCode = getCourseCodeAbbreviation(rawCourse);
          const courseObj = EASTPORT_COURSES_CATALOG.find(
            c => c.code.toUpperCase() === courseCode || c.id.toUpperCase() === courseCode
          ) || EASTPORT_COURSES_CATALOG[0];
          const classId = courseObj ? courseObj.id : "CBM";

          // Stream / Intake Resolution
          const rawStream = String(row[columnMapping["streamId"]] || "").trim();
          let streamId = `${classId}-N`;
          if (rawStream) {
            const upperStream = rawStream.toUpperCase();
            if (upperStream.includes("JAN")) streamId = `${classId}-JAN`;
            else if (upperStream.includes("MAY")) streamId = `${classId}-MAY`;
            else if (upperStream.includes("SEP")) streamId = `${classId}-SEPT`;
            else streamId = `${classId}-${rawStream.replace(/\s+/g, "_")}`;
          }

          // Admission Number Resolution
          // If autoGenerateAdmissionNumbers is active (default), the system assumes (ignores)
          // whatever numbers are in the Excel sheet and generates clean, sequential official admission numbers.
          let admNo: string;
          if (autoGenerateAdmissionNumbers) {
            admNo = getNextAdmissionNumber(newStudentList, courseCode, 2026);
          } else {
            const rawAdm = String(row[columnMapping["admissionNo"]] || "").trim();
            const isPendingOrBlank = !rawAdm || rawAdm.toUpperCase().includes("PENDING") || rawAdm === "-";
            admNo = isPendingOrBlank
              ? getNextAdmissionNumber(newStudentList, courseCode, 2026)
              : formatAdmissionNo(rawAdm);
          }

          // Gender Resolution
          const genderRaw = String(row[columnMapping["gender"]] || "").toLowerCase();
          const gender = genderRaw.startsWith("f") ? Gender.FEMALE : Gender.MALE;

          // Date of Birth
          const rawDob = String(row[columnMapping["dob"]] || "").trim();
          const dob = rawDob && rawDob.length >= 4 ? rawDob : "2006-01-01";

          // Guardian / Phone
          const gName = cleanPersonName(String(row[columnMapping["guardianName"]] || "Parent / Guardian"));
          const gPhone = cleanPhoneNumber(String(row[columnMapping["guardianPhone"]] || ""));
          const gEmail = String(row[columnMapping["guardianEmail"]] || "").trim();

          const studentObj: Student = {
            id: `S-${Date.now()}-${idx}`,
            admissionNo: admNo,
            fullName: name,
            gender: gender,
            dateOfBirth: dob,
            classId: classId,
            streamId: streamId,
            guardianName: gName,
            guardianPhone: gPhone,
            guardianEmail: gEmail,
            status: StudentStatus.ACTIVE,
            admissionDate: new Date().toISOString().split("T")[0]
          };

          // Check if already exists by admissionNo or fullName
          const existingIdx = newStudentList.findIndex(
            s => (!autoGenerateAdmissionNumbers && s.admissionNo && admNo && s.admissionNo.toLowerCase() === admNo.toLowerCase()) ||
                 (s.fullName.toLowerCase() === name.toLowerCase() && s.classId === classId)
          );
          if (existingIdx >= 0) {
            newStudentList[existingIdx] = { ...newStudentList[existingIdx], ...studentObj };
          } else {
            newStudentList.unshift(studentObj);
          }
          successCount++;
        });

        EastportCollegeDatabase.save("students", newStudentList);
        onUpdateStudents(newStudentList);

      } else if (activeImportTarget === "marks") {
        const existingMarks = EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [];
        const newMarksList = [...existingMarks];

        parsedRows.forEach((row, idx) => {
          const { isValid } = validateRow(row);
          if (!isValid) {
            errorCount++;
            return;
          }

          const examId = String(row[columnMapping["examId"]] || "EX-01").trim();
          const studentId = String(row[columnMapping["studentId"]] || "").trim();
          const subjectId = String(row[columnMapping["subjectId"]] || "SUB-MAT").trim();
          const markVal = parseFloat(row[columnMapping["marksObtained"]] || "0");
          const remarks = String(row[columnMapping["remarks"]] || "Imported via Excel Batch").trim();

          const markObj: ExamMark = {
            id: `M-${studentId}-${examId}-${subjectId}`,
            examId,
            studentId,
            subjectId,
            marksObtained: isNaN(markVal) ? 0 : markVal,
            remarks
          };

          const existIdx = newMarksList.findIndex(m => m.examId === examId && m.studentId === studentId && m.subjectId === subjectId);
          if (existIdx >= 0) {
            newMarksList[existIdx] = markObj;
          } else {
            newMarksList.unshift(markObj);
          }
          successCount++;
        });

        EastportCollegeDatabase.save("exam_marks", newMarksList);
        onUpdateExamMarks(newMarksList);

      } else if (activeImportTarget === "fees") {
        const existingBills = EastportCollegeDatabase.get<StudentFeeBill[]>("fee_bills") || [];
        const existingReceipts = EastportCollegeDatabase.get<FeeReceipt[]>("fee_receipts") || [];
        const existingStudents = EastportCollegeDatabase.get<Student[]>("students") || [...students];
        const newBillsList = [...existingBills];
        const newReceiptsList = [...existingReceipts];
        const newStudentsList = [...existingStudents];

        parsedRows.forEach((row, idx) => {
          const { isValid } = validateRow(row);
          if (!isValid) {
            errorCount++;
            return;
          }

          const rawStudentId = String(row[columnMapping["studentId"]] || "").trim();
          const rawFullName = String(row[columnMapping["fullName"]] || "").trim();
          const billed = parseFloat(row[columnMapping["totalBilled"]] || "0");
          const paid = parseFloat(row[columnMapping["paidAmount"]] || "0");
          const rawBalance = row[columnMapping["feeBalance"]];
          const parsedBalance = rawBalance !== undefined && rawBalance !== "" ? parseFloat(rawBalance) : undefined;
          
          const receiptNumber = String(row[columnMapping["receiptNumber"]] || "").trim();
          const paymentDate = String(row[columnMapping["paymentDate"]] || new Date().toISOString().split("T")[0]).trim();
          const paymentMethod = (String(row[columnMapping["paymentMethod"]] || "Cash").trim()) as "Cash" | "Bank Transfer" | "M-Pesa" | "Cheque";
          const referenceNo = String(row[columnMapping["referenceNo"]] || receiptNumber || `EXCEL-REC-${Date.now()}-${idx}`).trim();
          const termId = String(row[columnMapping["termId"]] || "TERM_1_2026").trim();
          const remarks = String(row[columnMapping["remarks"]] || "Excel Historical Fee Standing Migration").trim();

          // Find student by ID or Admission Number or Name
          let matchedStudentIndex = newStudentsList.findIndex(s => 
            s.id.toLowerCase() === rawStudentId.toLowerCase() || 
            (s.admissionNo && s.admissionNo.toLowerCase() === rawStudentId.toLowerCase())
          );

          if (matchedStudentIndex === -1 && rawFullName) {
            matchedStudentIndex = newStudentsList.findIndex(s => 
              s.fullName.toLowerCase() === rawFullName.toLowerCase() ||
              s.fullName.toLowerCase().includes(rawFullName.toLowerCase())
            );
          }

          const matchedStudent = matchedStudentIndex >= 0 ? newStudentsList[matchedStudentIndex] : null;
          const effectiveStudentId = matchedStudent ? matchedStudent.id : rawStudentId;
          const defaultBilled = matchedStudent?.totalFeesCharged || 35000;
          const billedAmount = isNaN(billed) || billed === 0 ? defaultBilled : billed;
          const paidAmount = isNaN(paid) ? 0 : paid;
          const computedBalance = parsedBalance !== undefined && !isNaN(parsedBalance) 
            ? parsedBalance 
            : Math.max(0, billedAmount - paidAmount);

          // 1. Update or create fee bill
          const billObj: StudentFeeBill = {
            id: `BILL-${effectiveStudentId}-${termId}`,
            studentId: effectiveStudentId,
            academicYearId: "2026",
            termId,
            totalBilled: billedAmount,
            totalAmount: billedAmount,
            paidAmount: paidAmount,
            balance: computedBalance,
            status: computedBalance <= 0 ? "Paid" : "Pending",
            createdDate: paymentDate || new Date().toISOString().split("T")[0]
          };

          const existBillIdx = newBillsList.findIndex(b => b.studentId === effectiveStudentId && b.termId === termId);
          if (existBillIdx >= 0) {
            newBillsList[existBillIdx] = billObj;
          } else {
            newBillsList.unshift(billObj);
          }

          // 2. If payment or receipt number exists, create a FeeReceipt for historical continuity
          if (paidAmount > 0 || receiptNumber) {
            const receiptId = `rcpt-${effectiveStudentId}-${receiptNumber || Date.now()}-${idx}`;
            const existRcptIdx = newReceiptsList.findIndex(r => 
              (receiptNumber && r.receiptNumber === receiptNumber) || 
              (r.referenceNo === referenceNo && r.studentId === effectiveStudentId)
            );

            const receiptObj: FeeReceipt = {
              id: existRcptIdx >= 0 ? newReceiptsList[existRcptIdx].id : receiptId,
              studentId: effectiveStudentId,
              billId: billObj.id,
              amountPaid: paidAmount,
              paymentMethod: ["Cash", "Bank Transfer", "M-Pesa", "Cheque"].includes(paymentMethod) ? paymentMethod : "Cash",
              referenceNo,
              receiptNumber: receiptNumber || undefined,
              term: termId,
              date: paymentDate,
              receivedBy: "Accounts Desk (Excel Migration)",
              notes: remarks,
              paymentReason: "Tuition & Standard Fee (Excel Import)"
            };

            if (existRcptIdx >= 0) {
              newReceiptsList[existRcptIdx] = receiptObj;
            } else {
              newReceiptsList.unshift(receiptObj);
            }
          }

          // 3. Update student's fee standing if matched
          if (matchedStudentIndex >= 0) {
            const currentStudent = newStudentsList[matchedStudentIndex];
            newStudentsList[matchedStudentIndex] = {
              ...currentStudent,
              totalFeesCharged: billedAmount,
              totalPaid: paidAmount,
              balance: computedBalance
            };
          }

          successCount++;
        });

        EastportCollegeDatabase.save("fee_bills", newBillsList);
        EastportCollegeDatabase.save("fee_receipts", newReceiptsList);
        EastportCollegeDatabase.save("students", newStudentsList);
        
        onUpdateFeeBills(newBillsList);
        onUpdateFeeReceipts?.(newReceiptsList);
        onUpdateStudents(newStudentsList);
        
        logAction(
          "Excel Fee Standing Import",
          `Imported and synchronized ${successCount} student fee balances, invoices, and manual receipt numbers from Excel.`
        );

      } else if (activeImportTarget === "staff") {
        const newStaffList = [...staff];

        parsedRows.forEach((row, idx) => {
          const { isValid } = validateRow(row);
          if (!isValid) {
            errorCount++;
            return;
          }

          const role = String(row[columnMapping["role"]] || "Teacher").trim();
          const rawEmpNo = String(row[columnMapping["employeeNo"]] || "").trim();
          const empNo = rawEmpNo ? formatStaffEmployeeNo(rawEmpNo, role, 2026) : getNextStaffEmployeeNo(newStaffList, role, 2026);
          const name = String(row[columnMapping["fullName"]] || "").trim().toUpperCase();
          const email = String(row[columnMapping["email"]] || generateStaffEmail(name, newStaffList.map(s => s.email))).trim().toLowerCase();
          const phone = String(row[columnMapping["phone"]] || "+254 700 000 000").trim();
          const salary = parseFloat(row[columnMapping["salary"]] || "50000");

          const isTeaching = role.toLowerCase().includes("teach") || role.toLowerCase().includes("lecturer") || role.toLowerCase().includes("tutor") || role.toLowerCase().includes("faculty");

          const staffObj: Staff = {
            id: `STF-${Date.now()}-${idx}`,
            employeeNo: empNo,
            fullName: name,
            email,
            phone,
            gender: Gender.MALE,
            type: isTeaching ? ("Teaching" as any) : ("Non-Teaching" as any),
            departmentId: isTeaching ? "DEPT-ACAD" : "DEPT-ADMIN",
            role,
            salary: isNaN(salary) ? 50000 : salary,
            leaveBalance: 24,
            dateOfJoining: new Date().toISOString().split("T")[0],
            status: "Active"
          };

          const existIdx = newStaffList.findIndex(s => (s.employeeNo || "").toLowerCase() === empNo.toLowerCase() || (s.fullName || "").toLowerCase() === name.toLowerCase());
          if (existIdx >= 0) {
            newStaffList[existIdx] = { ...newStaffList[existIdx], ...staffObj, employeeNo: newStaffList[existIdx].employeeNo || empNo };
          } else {
            newStaffList.unshift(staffObj);
          }
          successCount++;
        });

        EastportCollegeDatabase.save("staff", newStaffList);
        onUpdateStaff(newStaffList);

      } else if (activeImportTarget === "applicants") {
        const newAppList = [...applicants];

        parsedRows.forEach((row, idx) => {
          const { isValid } = validateRow(row);
          if (!isValid) {
            errorCount++;
            return;
          }

          const name = String(row[columnMapping["fullName"]] || "").trim();
          const grade = String(row[columnMapping["intendedGrade"]] || "NA: Certified Nurse Assistant Course / Caregivers (C12-CNA)").trim();
          const gName = String(row[columnMapping["guardianName"]] || "Sponsor").trim();
          const gPhone = String(row[columnMapping["guardianPhone"]] || "+254 700 000 000").trim();
          const gEmail = String(row[columnMapping["guardianEmail"]] || "").trim();
          const kcse = String(row[columnMapping["kcseGrade"]] || "C+").trim();

          const appObj: Applicant = {
            id: `APP-EXCEL-${Date.now()}-${idx}`,
            fullName: name,
            gender: Gender.MALE,
            dateOfBirth: "2006-01-01",
            intendedGrade: grade,
            guardianName: gName,
            guardianPhone: gPhone,
            guardianEmail: gEmail,
            applicationDate: new Date().toISOString().split("T")[0],
            status: "New Application" as any,
            kcseGrade: kcse,
            documentsSubmitted: {
              birthCertificate: true,
              academicTranscripts: true,
              medicalConsent: true,
              parentIdCopy: true,
              passportPhoto: true,
              kcseCert: true,
              leavingCert: true,
              nationalIdCopy: true
            }
          };

          newAppList.unshift(appObj);
          successCount++;
        });

        EastportCollegeDatabase.save("applicants", newAppList);
        onUpdateApplicants(newAppList);

      } else if (activeImportTarget === "books") {
        const newBookList = [...books];

        parsedRows.forEach((row, idx) => {
          const { isValid } = validateRow(row);
          if (!isValid) {
            errorCount++;
            return;
          }

          const isbn = String(row[columnMapping["isbn"]] || `ISBN-${10000 + idx}`).trim();
          const title = String(row[columnMapping["title"]] || "").trim();
          const author = String(row[columnMapping["author"]] || "General").trim();
          const cat = String(row[columnMapping["category"]] || "General").trim();
          const copies = parseInt(row[columnMapping["copiesTotal"]] || "10", 10);

          const bookObj: LibraryBook = {
            id: `BK-${Date.now()}-${idx}`,
            isbn,
            title,
            author,
            category: cat,
            copiesTotal: isNaN(copies) ? 10 : copies,
            copiesAvailable: isNaN(copies) ? 10 : copies
          };

          const existIdx = newBookList.findIndex(b => b.isbn.toLowerCase() === isbn.toLowerCase());
          if (existIdx >= 0) {
            newBookList[existIdx] = { ...newBookList[existIdx], ...bookObj };
          } else {
            newBookList.unshift(bookObj);
          }
          successCount++;
        });

        EastportCollegeDatabase.save("books", newBookList);
        onUpdateBooks(newBookList);
      }

      setImportedSuccessCount(successCount);
      setImportedErrorCount(errorCount);
      setImportStep("complete");

      logAction(
        "Excel Batch Data Import Executed",
        `Imported ${successCount} record(s) into [${activeImportTarget}] database table from Excel file: ${fileName}`
      );
      showToast(`Batch import complete! Successfully committed ${successCount} records.`, "success");
    } catch (err: any) {
      showToast(`Error executing import: ${err.message || err}`, "error");
    } finally {
      setIsProcessing(false);
    }
  };

  // Reset importer wizard
  const handleReset = () => {
    setFileName("");
    setSheetNames([]);
    setSelectedSheet("");
    setRawWorkbook(null);
    setParsedHeaders([]);
    setParsedRows([]);
    setColumnMapping({});
    setImportStep("upload");
    setImportedSuccessCount(0);
    setImportedErrorCount(0);
  };

  return (
    <div className="space-y-6 font-sans animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-xl border text-xs font-bold flex items-center gap-2 transition-all ${
            toastMessage.type === "success"
              ? "bg-emerald-900 text-white border-emerald-700"
              : toastMessage.type === "error"
              ? "bg-rose-900 text-white border-rose-700"
              : "bg-slate-900 text-white border-slate-700"
          }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : toastMessage.type === "error" ? (
            <XCircle className="w-4 h-4 text-rose-400" />
          ) : (
            <Info className="w-4 h-4 text-sky-400" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl border border-indigo-900/60 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-400" />
                <span>SheetJS Engine Core</span>
              </span>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                Excel (.xlsx, .xls) &amp; CSV Data Importer
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white flex items-center gap-2 pt-1">
              <span>System Excel Data Import Submodule</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              Seamlessly batch-import spreadsheets kept in Excel files (.xlsx / .xls) or CSV into students, examination scorebooks, fee ledgers, staff rosters, and library catalogs.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Excel Template</span>
            </button>
          </div>
        </div>
      </div>

      {/* Target Module Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {(Object.keys(targetConfig) as ImportTargetType[]).map((key) => {
          const cfg = targetConfig[key];
          const Icon = cfg.icon;
          const isActive = activeImportTarget === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActiveImportTarget(key);
                handleReset();
              }}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                isActive
                  ? "bg-indigo-900 text-white border-indigo-500 shadow-md ring-2 ring-indigo-500/30"
                  : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-slate-50/80"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    isActive ? "bg-indigo-800 text-indigo-200" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                {isActive && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
              </div>
              <div>
                <p className={`text-xs font-bold ${isActive ? "text-white" : "text-slate-800"}`}>
                  {cfg.title.split(" ")[0]} {cfg.title.split(" ")[1] || ""}
                </p>
                <p className={`text-[10px] ${isActive ? "text-indigo-200" : "text-slate-400"} truncate`}>
                  {cfg.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Wizard Area */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-3xs space-y-6">
        
        {/* Wizard Stepper Bar */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 overflow-x-auto">
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                importStep === "upload" ? "bg-indigo-600 text-white" : "bg-emerald-100 text-emerald-800"
              }`}
            >
              1
            </span>
            <span className={`text-xs font-bold ${importStep === "upload" ? "text-indigo-900" : "text-slate-600"}`}>
              Select Excel File
            </span>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />

          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                importStep === "map"
                  ? "bg-indigo-600 text-white"
                  : ["preview", "complete"].includes(importStep)
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              2
            </span>
            <span
              className={`text-xs font-bold ${
                importStep === "map" ? "text-indigo-900" : ["preview", "complete"].includes(importStep) ? "text-slate-600" : "text-slate-400"
              }`}
            >
              Map Excel Columns
            </span>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />

          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                importStep === "preview"
                  ? "bg-indigo-600 text-white"
                  : importStep === "complete"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              3
            </span>
            <span
              className={`text-xs font-bold ${
                importStep === "preview" ? "text-indigo-900" : importStep === "complete" ? "text-slate-600" : "text-slate-400"
              }`}
            >
              Data Validation &amp; Preview
            </span>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />

          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                importStep === "complete" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-400"
              }`}
            >
              4
            </span>
            <span className={`text-xs font-bold ${importStep === "complete" ? "text-emerald-800" : "text-slate-400"}`}>
              Import Executed
            </span>
          </div>
        </div>

        {/* STEP 1: UPLOAD EXCEL FILE */}
        {importStep === "upload" && (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl p-8 text-center bg-slate-50/50 hover:bg-indigo-50/30 transition-all cursor-pointer">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileUpload}
                className="hidden"
                id="excel-file-upload-input"
              />
              <label htmlFor="excel-file-upload-input" className="cursor-pointer space-y-3 block">
                <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Click to select or drag and drop your Excel file (.xlsx, .xls, .csv)
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Maximum recommended batch size: 2,500 rows per spreadsheet.
                  </p>
                </div>
                <div className="pt-2">
                  <span className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-xs">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Browse Computer Files</span>
                  </span>
                </div>
              </label>
            </div>

            {/* Target Fields Reference Guide */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                <span>Expected Excel Template Column Structure for {currentConfig.title}</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                {currentConfig.systemFields.map((field) => (
                  <div key={field.key} className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{field.label}</span>
                      {field.required ? (
                        <span className="text-[9px] font-black bg-rose-100 text-rose-800 px-1.5 py-0.2 rounded">Required</span>
                      ) : (
                        <span className="text-[9px] font-bold bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded">Optional</span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 block font-mono">Sample: {field.sample}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: COLUMN MAPPING */}
        {importStep === "map" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-indigo-50 p-4 rounded-xl border border-indigo-200">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-6 h-6 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-xs font-black text-indigo-950">Active File: {fileName}</p>
                  <p className="text-[11px] text-indigo-800 font-mono">
                    Sheet: {selectedSheet} • {parsedRows.length} Rows Detected {isMultiSheetMode ? "(All Sheets Combined)" : ""}
                  </p>
                </div>
              </div>

              {sheetNames.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-indigo-900">Select Sheet:</span>
                  <select
                    value={selectedSheet}
                    onChange={(e) => handleSheetChange(e.target.value)}
                    className="bg-white text-slate-900 text-xs font-bold py-1.5 px-3 rounded-lg border border-indigo-300 focus:outline-hidden"
                  >
                    {sheetNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      if (rawWorkbook) {
                        parseSheetData(rawWorkbook, "", true);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>Merge All {sheetNames.length} Sheets</span>
                  </button>
                </div>
              )}
            </div>

            {/* Smart Scanner Quality Badge */}
            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex items-center justify-between gap-2 text-xs text-emerald-950">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>Smart Scanner Active:</strong> Auto-detected headers on{" "}
                  <span className="font-mono font-bold text-emerald-800">Row {detectedHeaderRowIndex + 1}</span>.
                  Title banners, merged rows, and Kenyan column variations were auto-resolved.
                </span>
              </div>
              <span className="text-[10px] font-black uppercase bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full shrink-0">
                Resilient Mode
              </span>
            </div>

            {/* System Auto-Generate Admission Numbers Policy Toggle */}
            {activeImportTarget === "students" && (
              <div className="bg-indigo-50/90 border border-indigo-200 p-3.5 rounded-xl flex items-center justify-between gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoGenerateAdmissionNumbers}
                    onChange={(e) => setAutoGenerateAdmissionNumbers(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-black text-indigo-950 flex items-center gap-2">
                      <span>System Auto-Generate Official Admission Numbers (Recommended)</span>
                      <span className="bg-indigo-200 text-indigo-800 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">Policy Active</span>
                    </span>
                    <span className="text-[11px] text-indigo-700 block mt-0.5">
                      Assumes (ignores) manual, inconsistent or legacy admission numbers in the Excel sheet and automatically generates sequential, collision-free institutional numbers (e.g. <code>EITC/COURSE/001/026</code>).
                    </span>
                  </div>
                </label>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>Map Excel Headers to System Database Fields</span>
              </h3>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 font-extrabold uppercase text-slate-500 text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">System Field</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Mapped Excel Header Column</th>
                      <th className="py-2.5 px-3">Sample Data Row 1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentConfig.systemFields.map((field) => {
                      const mappedHeader = columnMapping[field.key] || "";
                      const sampleVal = mappedHeader && parsedRows[0] ? parsedRows[0][mappedHeader] : "";

                      return (
                        <tr key={field.key} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-bold text-slate-900">
                            {field.label}
                            {field.required && <span className="text-rose-500 ml-1">*</span>}
                          </td>
                          <td className="py-2.5 px-3">
                            {field.required ? (
                              mappedHeader ? (
                                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Mapped
                                </span>
                              ) : (
                                <span className="bg-rose-100 text-rose-800 px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" /> Unmapped
                                </span>
                              )
                            ) : (
                              <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold">
                                Optional
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={mappedHeader}
                              onChange={(e) =>
                                setColumnMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              className="w-full max-w-xs bg-white text-slate-900 text-xs py-1.5 px-2.5 rounded-lg border border-slate-300 focus:border-indigo-500 outline-hidden font-bold"
                            >
                              <option value="">-- Do Not Import / Select Header --</option>
                              {parsedHeaders.map((h) => (
                                <option key={h} value={h}>
                                  {h}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-500 truncate max-w-xs">
                            {sampleVal ? String(sampleVal) : <span className="text-slate-300 italic">No value</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleReset}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
              >
                Cancel / Choose Another File
              </button>

              <button
                type="button"
                onClick={() => setImportStep("preview")}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <span>Proceed to Data Preview</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: PREVIEW & VALIDATE DATA */}
        {importStep === "preview" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  <span>Row-by-Row Excel Data Validation Table</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reviewing parsed data from sheet <span className="font-mono font-bold text-slate-800">{selectedSheet}</span> before committing to system database.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
                  Total Rows: {parsedRows.length}
                </span>
              </div>
            </div>

            {/* Preview Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase text-[10px]">
                    <th className="py-2.5 px-3"># Row</th>
                    <th className="py-2.5 px-3">Validation Status</th>
                    {currentConfig.systemFields.map((f) => (
                      <th key={f.key} className="py-2.5 px-3">
                        {f.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {parsedRows.slice(0, 50).map((row, idx) => {
                    const { isValid, missingRequired } = validateRow(row);

                    return (
                      <tr key={idx} className={`hover:bg-slate-50 ${!isValid ? "bg-amber-50/50" : ""}`}>
                        <td className="py-2.5 px-3 font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          {isValid ? (
                            <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 font-sans">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Valid
                            </span>
                          ) : (
                            <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 font-sans" title={`Missing: ${missingRequired.join(", ")}`}>
                              <AlertTriangle className="w-3 h-3 text-amber-600" /> Missing {missingRequired.length} field(s)
                            </span>
                          )}
                        </td>
                        {currentConfig.systemFields.map((f) => {
                          if (f.key === "admissionNo" && activeImportTarget === "students" && autoGenerateAdmissionNumbers) {
                            const rawCourse = String(row[columnMapping["classId"]] || row["_sheetName"] || "CBM").trim();
                            const courseCode = getCourseCodeAbbreviation(rawCourse);
                            const sampleAdm = `EITC/${courseCode}/${String(students.length + idx + 1).padStart(3, "0")}/026`;
                            return (
                              <td key={f.key} className="py-2.5 px-3 truncate max-w-xs">
                                <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded text-[10px] font-bold font-mono">
                                  {sampleAdm} (Auto)
                                </span>
                              </td>
                            );
                          }

                          const mappedCol = columnMapping[f.key];
                          const cellVal = mappedCol ? row[mappedCol] : "";

                          return (
                            <td key={f.key} className="py-2.5 px-3 text-slate-800 truncate max-w-xs">
                              {cellVal !== undefined && cellVal !== null && String(cellVal).trim() !== "" ? (
                                String(cellVal)
                              ) : (
                                <span className="text-slate-300 italic">--</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {parsedRows.length > 50 && (
                <div className="p-3 bg-slate-50 text-center text-xs text-slate-500 font-bold border-t border-slate-200">
                  Showing first 50 rows of {parsedRows.length} total rows...
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setImportStep("map")}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
              >
                Back to Column Mapping
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleExecuteImport}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-400 text-white font-black text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Importing Rows into Database...</span>
                  </>
                ) : (
                  <>
                    <Database className="w-4 h-4" />
                    <span>Commit &amp; Import {parsedRows.length} Records to System</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: IMPORT COMPLETED SUMMARY */}
        {importStep === "complete" && (
          <div className="p-8 text-center space-y-4 max-w-xl mx-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900">Excel Batch Data Import Successful!</h3>
              <p className="text-xs text-slate-500">
                Data records from file <span className="font-mono font-bold text-slate-800">{fileName}</span> have been committed to the live {currentConfig.title} database table.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 text-center">
                <span className="text-2xl font-black text-emerald-700 block">{importedSuccessCount}</span>
                <span className="text-[11px] font-bold text-emerald-800">Records Successfully Imported</span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                <span className="text-2xl font-black text-slate-600 block">{importedErrorCount}</span>
                <span className="text-[11px] font-bold text-slate-500">Rows Skipped (Validation Errors)</span>
              </div>
            </div>

            <div className="pt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Import Another Excel File</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
