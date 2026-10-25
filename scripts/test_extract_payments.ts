import xlsx from 'xlsx';
import fs from 'fs';
import {
  findMatchingStudent,
  normalizeAdmNo,
  normalizeName,
  isNameMatch,
  parseExcelDate
} from './parse_and_match_finance';

const filePath = 'C:/Users/Admin/Desktop/eastport-college-system/UPDATED Fee Payment as at 10TH 07 2026 (3).xlsx';
const workbook = xlsx.readFile(filePath);

const db = JSON.parse(fs.readFileSync('./database/backups/database-latest.json', 'utf8'));
const dbStudents: any[] = db.tables.students;

interface ExtractedPayment {
  matchedStudentId: string;
  systemAdmissionNo: string;
  studentName: string;
  sourceSheet: string;
  excelAdm?: string;
  amount: number;
  votehead: string; // "Tuition", "Admission", "Exam", "Practicals", "ShortCourse", "Packages"
  term: string; // "Y2025-T1", "Y2025-T2", "Y2025-T3", "Y2026-T1", "Y2026-T2", "Y2026-T3"
  date: string;
  manualReceiptNumber?: string;
  notes: string;
}

const extractedPayments: ExtractedPayment[] = [];
const unmatchedRows: any[] = [];

// Helper to push payment if amount > 0
function addPayment(p: ExtractedPayment) {
  if (p.amount > 0 && !isNaN(p.amount)) {
    extractedPayments.push(p);
  }
}

// 1. PROCESS COMPUTER PACKAGES
const cpSheet = workbook.Sheets['COMPUTER PACKAGES'];
if (cpSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(cpSheet, { header: 1 });
  let currentStudent: any = null;
  let currentExcelName = '';
  let currentExcelAdm = '';

  rows.forEach((r, idx) => {
    if (!r || r.length < 4 || idx === 0) return;
    const nameVal = String(r[1] || '').trim();
    const admVal = String(r[2] || '').trim();
    const amountVal = Number(r[4]);
    const dateVal = r[6];
    const recVal = r[7] ? String(r[7]).trim() : undefined;

    if (nameVal && !/Student|TOTAL|PAID/i.test(nameVal)) {
      currentExcelName = nameVal;
      currentExcelAdm = admVal;
      currentStudent = findMatchingStudent(admVal, nameVal);
    }

    if (amountVal > 0) {
      const dateStr = parseExcelDate(dateVal, 2025);
      if (currentStudent) {
        addPayment({
          matchedStudentId: currentStudent.id,
          systemAdmissionNo: currentStudent.admissionNo,
          studentName: currentStudent.fullName,
          sourceSheet: 'COMPUTER PACKAGES',
          excelAdm: currentExcelAdm,
          amount: amountVal,
          votehead: 'ShortCourse',
          term: dateStr.startsWith('2025') ? 'Y2025-T1' : 'Y2026-T1',
          date: dateStr,
          manualReceiptNumber: recVal,
          notes: `Computer Packages Payment (Receipt #${recVal || 'N/A'}, Excel Adm: ${currentExcelAdm || 'N/A'})`
        });
      } else {
        unmatchedRows.push({
          sheet: 'COMPUTER PACKAGES',
          name: currentExcelName,
          adm: currentExcelAdm,
          amount: amountVal,
          date: dateStr,
          receiptNo: recVal
        });
      }
    }
  });
}

// 2. PROCESS ADMISSION ONLY
const admSheet = workbook.Sheets['ADMISSION ONLY'];
if (admSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(admSheet, { header: 1 });
  let currentStudent: any = null;
  let currentExcelName = '';
  let currentExcelAdm = '';

  rows.forEach((r, idx) => {
    if (!r || r.length < 4 || idx === 0) return;
    const nameVal = String(r[1] || '').trim();
    const admVal = String(r[2] || '').trim();
    const amountVal = Number(r[3]);
    const dateVal = r[4];
    const recVal = r[5] ? String(r[5]).trim() : undefined;
    const courseVal = r[6] ? String(r[6]).trim() : '';

    if (nameVal && !/Student|TOTAL/i.test(nameVal)) {
      currentExcelName = nameVal;
      currentExcelAdm = admVal;
      currentStudent = findMatchingStudent(admVal, nameVal);
    }

    if (amountVal > 0) {
      const dateStr = parseExcelDate(dateVal, 2025);
      if (currentStudent) {
        addPayment({
          matchedStudentId: currentStudent.id,
          systemAdmissionNo: currentStudent.admissionNo,
          studentName: currentStudent.fullName,
          sourceSheet: 'ADMISSION ONLY',
          excelAdm: currentExcelAdm,
          amount: amountVal,
          votehead: 'Admission',
          term: dateStr.startsWith('2025') ? 'Y2025-T1' : 'Y2026-T1',
          date: dateStr,
          manualReceiptNumber: recVal,
          notes: `Registration & Admission Fee (Receipt #${recVal || 'N/A'}, Course: ${courseVal})`
        });
      } else {
        unmatchedRows.push({
          sheet: 'ADMISSION ONLY',
          name: currentExcelName,
          adm: currentExcelAdm,
          amount: amountVal,
          date: dateStr,
          receiptNo: recVal
        });
      }
    }
  });
}

console.log(`\nExtracted payments from CP & ADMISSION ONLY: ${extractedPayments.length}`);
console.log(`Unmatched rows from CP & ADMISSION ONLY: ${unmatchedRows.length}`);

// Sample extracted payments
console.log('\nSample 3 extracted payments:');
console.log(extractedPayments.slice(0, 3));
