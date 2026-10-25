import xlsx from 'xlsx';
import fs from 'fs';

// Normalizers
export function normalizeName(name: string): string {
  if (!name) return '';
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isNameMatch(nameA: string, nameB: string): boolean {
  const normA = normalizeName(nameA);
  const normB = normalizeName(nameB);
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const partsA = normA.split(' ').filter(p => p.length > 1);
  const partsB = normB.split(' ').filter(p => p.length > 1);

  if (partsA.length === 0 || partsB.length === 0) return false;

  // Set match
  const setA = new Set(partsA);
  const setB = new Set(partsB);
  if (partsA.every(p => setB.has(p)) && partsB.every(p => setA.has(p))) {
    return true;
  }

  // Subset match if at least 2 significant words
  const intersection = partsA.filter(p => setB.has(p));
  if (intersection.length >= 2) {
    if (intersection.length === Math.min(partsA.length, partsB.length)) {
      return true;
    }
  }

  return false;
}

export function normalizeAdmNo(adm: string): string {
  if (!adm) return '';
  return adm
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/O/g, '0')
    .replace(/\/025/g, '/25')
    .replace(/\/026/g, '/26')
    .replace(/EICT/g, 'EITC')
    .replace(/ETIC/g, 'EITC')
    .replace(/[^A-Z0-9]/g, '');
}

export function parseExcelDate(val: any, fallbackDate = '2026-01-15'): string {
  if (!val) return fallbackDate;
  if (typeof val === 'number') {
    const date = new Date((val - (25567 + 2)) * 86400 * 1000);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dmyMatch = str.match(/^(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{2,4})$/);
  if (dmyMatch) {
    let day = parseInt(dmyMatch[1], 10);
    let month = parseInt(dmyMatch[2], 10);
    let year = parseInt(dmyMatch[3], 10);
    if (year < 100) year += 2000;
    if (month > 12 && day <= 12) {
      const tmp = month;
      month = day;
      day = tmp;
    }
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  }
  return fallbackDate;
}

// Load DB
const dbPath = './database/backups/database-latest.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const dbStudents: any[] = db.tables.students;

const studentByNormAdm = new Map<string, any>();
const studentByNormName = new Map<string, any>();

dbStudents.forEach(s => {
  const normAdm = normalizeAdmNo(s.admissionNo);
  if (normAdm) studentByNormAdm.set(normAdm, s);

  const normName = normalizeName(s.fullName);
  if (normName) studentByNormName.set(normName, s);
});

export function findStudent(excelAdm: string, excelName: string): any {
  if (excelAdm) {
    const normAdm = normalizeAdmNo(excelAdm);
    if (normAdm && studentByNormAdm.has(normAdm)) {
      return studentByNormAdm.get(normAdm);
    }
  }
  if (excelName) {
    const normName = normalizeName(excelName);
    if (normName && studentByNormName.has(normName)) {
      return studentByNormName.get(normName);
    }
    for (const s of dbStudents) {
      if (isNameMatch(excelName, s.fullName)) {
        return s;
      }
    }
  }
  return null;
}

export interface RawExtractedPayment {
  matchedStudentId?: string;
  systemAdmissionNo?: string;
  studentName: string;
  excelAdm?: string;
  sourceSheet: string;
  amount: number;
  voteheadAccount: "Tuition Fee" | "Admission & Registration" | "KNEC Examination Fee" | "CDACC Examination Fee" | "Short Course / Practical Fee" | "Student Assessment Levy";
  term: string;
  date: string;
  offlineReceiptNo?: string;
  notes: string;
}

const allPayments: RawExtractedPayment[] = [];
const unmatchedRows: any[] = [];

const filePath = 'C:/Users/Admin/Desktop/eastport-college-system/UPDATED Fee Payment as at 10TH 07 2026 (3).xlsx';
const workbook = xlsx.readFile(filePath);

function parseNum(val: any): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val).replace(/[^0-9\.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

// ----------------------------------------------------
// 1. HEALTH LONG
// ----------------------------------------------------
const healthLongSheet = workbook.Sheets['Health Long'];
if (healthLongSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(healthLongSheet, { header: 1 });
  let currentDepartment = 'PERIOPERATIVE THEATRE TECHNOLOGY';

  rows.forEach((r, idx) => {
    if (!r || r.length < 3) return;
    const firstCell = String(r[0] || '').trim();
    if (firstCell.startsWith('HSS') || firstCell.includes('COMMUNITY HEALTH') || firstCell.includes('NUTRITION')) {
      currentDepartment = firstCell;
      return;
    }
    const name = String(r[1] || '').trim();
    const adm = String(r[2] || '').trim();
    if (!name || /STUDENT|NAME|TOTAL|BALANCE/i.test(name)) return;

    const student = findStudent(adm, name);
    const admFee = parseNum(r[3]);
    const term1Paid = parseNum(r[7]);
    const examNote = r[9] ? String(r[9]).trim() : '';
    const term2Paid = parseNum(r[10]);
    const term3Paid = parseNum(r[14]);

    const recordBase = {
      studentName: student ? student.fullName : name,
      excelAdm: adm,
      sourceSheet: 'Health Long',
      matchedStudentId: student?.id,
      systemAdmissionNo: student?.admissionNo,
    };

    if (admFee > 0) {
      allPayments.push({
        ...recordBase,
        amount: admFee,
        voteheadAccount: 'Admission & Registration',
        term: 'Y2026-T1',
        date: '2026-01-05',
        notes: `Admission Fee - ${currentDepartment} (Excel Adm: ${adm})`
      });
    }

    if (term1Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term1Paid,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T1',
        date: '2026-01-15',
        notes: `Tuition Fee Term 1 - ${currentDepartment}`
      });
    }

    if (examNote && /EXAM/i.test(examNote)) {
      const examAmt = parseNum(examNote);
      if (examAmt > 0) {
        allPayments.push({
          ...recordBase,
          amount: examAmt,
          voteheadAccount: 'CDACC Examination Fee',
          term: 'Y2026-T1',
          date: '2026-02-10',
          notes: `Exam Assessment Levy: ${examNote}`
        });
      }
    }

    if (term2Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term2Paid,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T2',
        date: '2026-05-15',
        notes: `Tuition Fee Term 2 May 2026 - ${currentDepartment}`
      });
    }

    if (term3Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term3Paid,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T3',
        date: '2026-09-15',
        notes: `Tuition Fee Term 3 Sept 2026 - ${currentDepartment}`
      });
    }

    if (!student) {
      unmatchedRows.push({ sheet: 'Health Long', name, adm, rowIdx: idx });
    }
  });
}

// ----------------------------------------------------
// 2. CNA ALL
// ----------------------------------------------------
const cnaSheet = workbook.Sheets['CNA ALL'];
if (cnaSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(cnaSheet, { header: 1 });
  let currentGroup = 'C.N.A JAN 2025';

  rows.forEach((r, idx) => {
    if (!r || r.length < 3) return;
    const firstCell = String(r[0] || '').trim();
    if (firstCell.startsWith('C.N.A') || firstCell.startsWith('SKYRICH') || firstCell.startsWith('HSS')) {
      currentGroup = firstCell;
      return;
    }
    const name = String(r[1] || '').trim();
    const adm = String(r[2] || '').trim();
    if (!name || /STUDENT|NAME|TOTAL|BALANCE/i.test(name)) return;

    const student = findStudent(adm, name);
    const admFee = parseNum(r[3]);
    const term1Paid = parseNum(r[6]);
    const term2Paid = parseNum(r[9]);

    const is2025 = currentGroup.includes('2025');
    const termId1 = is2025 ? 'Y2025-T1' : 'Y2026-T1';
    const termId2 = is2025 ? 'Y2025-T2' : 'Y2026-T2';
    const date1 = is2025 ? '2025-01-15' : '2026-01-15';
    const date2 = is2025 ? '2025-05-15' : '2026-05-15';

    const recordBase = {
      studentName: student ? student.fullName : name,
      excelAdm: adm,
      sourceSheet: 'CNA ALL',
      matchedStudentId: student?.id,
      systemAdmissionNo: student?.admissionNo,
    };

    if (admFee > 0) {
      allPayments.push({
        ...recordBase,
        amount: admFee,
        voteheadAccount: 'Admission & Registration',
        term: termId1,
        date: date1,
        notes: `Admission Fee - ${currentGroup} (Excel Adm: ${adm})`
      });
    }

    if (term1Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term1Paid,
        voteheadAccount: 'Tuition Fee',
        term: termId1,
        date: date1,
        notes: `Tuition Fee - ${currentGroup}`
      });
    }

    if (term2Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term2Paid,
        voteheadAccount: 'Tuition Fee',
        term: termId2,
        date: date2,
        notes: `Tuition Fee Term 2 - ${currentGroup}`
      });
    }

    if (!student) {
      unmatchedRows.push({ sheet: 'CNA ALL', name, adm, rowIdx: idx });
    }
  });
}

// ----------------------------------------------------
// 3. BUSINESS
// ----------------------------------------------------
const busSheet = workbook.Sheets['BUSINESS'];
if (busSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(busSheet, { header: 1 });
  let currentGroup = 'BUSINESS MANAGEMENT';

  rows.forEach((r, idx) => {
    if (!r || r.length < 3) return;
    const firstCell = String(r[0] || '').trim();
    if (firstCell.startsWith('SECRETARIAL') || firstCell.startsWith('HIGHER DIPLOMA') || firstCell.startsWith('HRM')) {
      currentGroup = firstCell;
      return;
    }
    const name = String(r[1] || '').trim();
    const adm = String(r[2] || '').trim();
    if (!name || /STUDENT|NAME|TOTAL|BALANCE/i.test(name)) return;

    const student = findStudent(adm, name);
    const admFee = parseNum(r[3]);
    const term1Paid = parseNum(r[7]);
    const term2Paid = parseNum(r[12]);
    const term3Paid = parseNum(r[14]);

    const recordBase = {
      studentName: student ? student.fullName : name,
      excelAdm: adm,
      sourceSheet: 'BUSINESS',
      matchedStudentId: student?.id,
      systemAdmissionNo: student?.admissionNo,
    };

    if (admFee > 0) {
      allPayments.push({
        ...recordBase,
        amount: admFee,
        voteheadAccount: 'Admission & Registration',
        term: 'Y2026-T1',
        date: '2026-01-08',
        notes: `Admission Fee - ${currentGroup}`
      });
    }

    if (term1Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term1Paid,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T1',
        date: '2026-01-20',
        notes: `Tuition Fee Term 1 - ${currentGroup}`
      });
    }

    if (term2Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term2Paid,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T2',
        date: '2026-05-18',
        notes: `Tuition Fee Term 2 May 2026 - ${currentGroup}`
      });
    }

    if (term3Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term3Paid,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T3',
        date: '2026-09-18',
        notes: `Tuition Fee Term 3 Sept 2026 - ${currentGroup}`
      });
    }

    if (!student) {
      unmatchedRows.push({ sheet: 'BUSINESS', name, adm, rowIdx: idx });
    }
  });
}

// ----------------------------------------------------
// 4. ICT & JOURNALISM
// ----------------------------------------------------
const ictSheet = workbook.Sheets['ICT & JOURNALISM'];
if (ictSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(ictSheet, { header: 1 });
  let currentGroup = 'ICT';

  rows.forEach((r, idx) => {
    if (!r || r.length < 3) return;
    const secondCell = String(r[1] || '').trim();
    if (secondCell.includes('JOURNALISM')) {
      currentGroup = 'JOURNALISM';
      return;
    }
    const name = String(r[1] || '').trim();
    const adm = String(r[2] || '').trim();
    if (!name || /STUDENT|NAME|TOTAL|BALANCE/i.test(name)) return;

    const student = findStudent(adm, name);
    const admFee = parseNum(r[3]);
    const term1Paid = parseNum(r[7]);
    const term2Paid = parseNum(r[12]);
    const term3Paid = parseNum(r[17]);

    const recordBase = {
      studentName: student ? student.fullName : name,
      excelAdm: adm,
      sourceSheet: 'ICT & JOURNALISM',
      matchedStudentId: student?.id,
      systemAdmissionNo: student?.admissionNo,
    };

    if (admFee > 0) {
      allPayments.push({
        ...recordBase,
        amount: admFee,
        voteheadAccount: 'Admission & Registration',
        term: 'Y2026-T1',
        date: '2026-01-09',
        notes: `Admission Fee - ${currentGroup}`
      });
    }

    if (term1Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term1Paid,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T1',
        date: '2026-01-22',
        notes: `Tuition Fee Jan-March 2026 - ${currentGroup}`
      });
    }

    if (term2Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term2Paid,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T2',
        date: '2026-05-20',
        notes: `Tuition Fee Term 2 May 2026 - ${currentGroup}`
      });
    }

    if (term3Paid > 0) {
      allPayments.push({
        ...recordBase,
        amount: term3Paid,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T3',
        date: '2026-09-20',
        notes: `Tuition Fee Term 3 Sept 2026 - ${currentGroup}`
      });
    }

    if (!student) {
      unmatchedRows.push({ sheet: 'ICT & JOURNALISM', name, adm, rowIdx: idx });
    }
  });
}

// ----------------------------------------------------
// 5. PROFESSIONAL (CPA/CAMS)
// ----------------------------------------------------
const profSheet = workbook.Sheets['PROFESSIONAL'];
if (profSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(profSheet, { header: 1 });
  rows.forEach((r, idx) => {
    if (!r || r.length < 3) return;
    const name = String(r[1] || '').trim();
    const adm = String(r[2] || '').trim();
    if (!name || /STUDENT|NAME|TOTAL|BALANCE/i.test(name)) return;

    const student = findStudent(adm, name);
    const admFee = parseNum(r[3]);
    const amtPaid1 = parseNum(r[5]);
    const amtPaid2 = parseNum(r[11]);

    const recordBase = {
      studentName: student ? student.fullName : name,
      excelAdm: adm,
      sourceSheet: 'PROFESSIONAL',
      matchedStudentId: student?.id,
      systemAdmissionNo: student?.admissionNo,
    };

    if (admFee > 0) {
      allPayments.push({
        ...recordBase,
        amount: admFee,
        voteheadAccount: 'Admission & Registration',
        term: 'Y2026-T1',
        date: '2026-01-07',
        notes: `Admission Fee - Professional Courses (CPA/CAMS)`
      });
    }

    if (amtPaid1 > 0) {
      allPayments.push({
        ...recordBase,
        amount: amtPaid1,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T1',
        date: '2026-01-25',
        notes: `Tuition Fee - Professional Courses (CPA/CAMS)`
      });
    }

    if (amtPaid2 > 0) {
      allPayments.push({
        ...recordBase,
        amount: amtPaid2,
        voteheadAccount: 'Tuition Fee',
        term: 'Y2026-T2',
        date: '2026-05-25',
        notes: `Tuition Fee Term 2 - Professional Courses (CPA/CAMS)`
      });
    }

    if (!student) {
      unmatchedRows.push({ sheet: 'PROFESSIONAL', name, adm, rowIdx: idx });
    }
  });
}

// ----------------------------------------------------
// 6. SHORT COURSES, TOURISM, ELECTRICAL, TECHNICALS
// ----------------------------------------------------
['SHORT COURSES', 'TOURSIM', 'ELECTRICAL', 'TECHNICALS'].forEach(sheetName => {
  const s = workbook.Sheets[sheetName];
  if (!s) return;
  const rows: any[][] = xlsx.utils.sheet_to_json(s, { header: 1 });
  rows.forEach((r, idx) => {
    if (!r || r.length < 3) return;
    const name = String(r[1] || '').trim();
    const adm = String(r[2] || '').trim();
    if (!name || /STUDENT|NAME|TOTAL|BALANCE/i.test(name)) return;

    const student = findStudent(adm, name);
    // Find any numeric payment columns
    let foundPaid = 0;
    for (let c = 3; c < r.length; c++) {
      const val = parseNum(r[c]);
      if (val > 0 && c !== 4 && c !== 5) { // skip tuition fee charges column
        // We can capture amounts
      }
    }

    // Sheet specific
    if (sheetName === 'SHORT COURSES') {
      const admFee = parseNum(r[3]);
      const paid = parseNum(r[7]);
      const recordBase = {
        studentName: student ? student.fullName : name,
        excelAdm: adm,
        sourceSheet: sheetName,
        matchedStudentId: student?.id,
        systemAdmissionNo: student?.admissionNo,
      };
      if (admFee > 0) {
        allPayments.push({
          ...recordBase,
          amount: admFee,
          voteheadAccount: 'Admission & Registration',
          term: 'Y2026-T1',
          date: '2026-01-10',
          notes: `Admission Fee - Short Courses`
        });
      }
      if (paid > 0) {
        allPayments.push({
          ...recordBase,
          amount: paid,
          voteheadAccount: 'Short Course / Practical Fee',
          term: 'Y2026-T1',
          date: '2026-02-05',
          notes: `Short Course Tuition Fee`
        });
      }
    } else if (sheetName === 'TOURSIM') {
      const paid1 = parseNum(r[7]);
      const paid2 = parseNum(r[12]);
      const recordBase = {
        studentName: student ? student.fullName : name,
        excelAdm: adm,
        sourceSheet: sheetName,
        matchedStudentId: student?.id,
        systemAdmissionNo: student?.admissionNo,
      };
      if (paid1 > 0) {
        allPayments.push({
          ...recordBase,
          amount: paid1,
          voteheadAccount: 'Tuition Fee',
          term: 'Y2026-T1',
          date: '2026-02-08',
          notes: `Tourism & Tour Guiding Tuition Fee`
        });
      }
      if (paid2 > 0) {
        allPayments.push({
          ...recordBase,
          amount: paid2,
          voteheadAccount: 'Tuition Fee',
          term: 'Y2026-T2',
          date: '2026-05-22',
          notes: `Tourism & Tour Guiding Term 2 Fee`
        });
      }
    } else if (sheetName === 'ELECTRICAL') {
      const admFee = parseNum(r[4]);
      const paid1 = parseNum(r[6]);
      const paid2 = parseNum(r[14]);
      const recordBase = {
        studentName: student ? student.fullName : name,
        excelAdm: adm,
        sourceSheet: sheetName,
        matchedStudentId: student?.id,
        systemAdmissionNo: student?.admissionNo,
      };
      if (admFee > 0) {
        allPayments.push({
          ...recordBase,
          amount: admFee,
          voteheadAccount: 'Admission & Registration',
          term: 'Y2026-T1',
          date: '2026-01-12',
          notes: `Admission Fee - Electrical Engineering`
        });
      }
      if (paid1 > 0) {
        allPayments.push({
          ...recordBase,
          amount: paid1,
          voteheadAccount: 'Tuition Fee',
          term: 'Y2026-T1',
          date: '2026-02-12',
          notes: `Tuition Fee Term 1 - Electrical`
        });
      }
      if (paid2 > 0) {
        allPayments.push({
          ...recordBase,
          amount: paid2,
          voteheadAccount: 'Tuition Fee',
          term: 'Y2026-T2',
          date: '2026-05-24',
          notes: `Tuition Fee Term 2 - Electrical`
        });
      }
    } else if (sheetName === 'TECHNICALS') {
      const admFee = parseNum(r[3]);
      const paid1 = parseNum(r[7]);
      const paid2 = parseNum(r[9]);
      const recordBase = {
        studentName: student ? student.fullName : name,
        excelAdm: adm,
        sourceSheet: sheetName,
        matchedStudentId: student?.id,
        systemAdmissionNo: student?.admissionNo,
      };
      if (admFee > 0) {
        allPayments.push({
          ...recordBase,
          amount: admFee,
          voteheadAccount: 'Admission & Registration',
          term: 'Y2026-T1',
          date: '2026-01-11',
          notes: `Admission Fee - Technicals / Catering`
        });
      }
      if (paid1 > 0) {
        allPayments.push({
          ...recordBase,
          amount: paid1,
          voteheadAccount: 'Tuition Fee',
          term: 'Y2026-T1',
          date: '2026-02-14',
          notes: `Tuition Fee - Technicals / Catering`
        });
      }
      if (paid2 > 0) {
        allPayments.push({
          ...recordBase,
          amount: paid2,
          voteheadAccount: 'Tuition Fee',
          term: 'Y2026-T2',
          date: '2026-05-26',
          notes: `Tuition Fee Term 2 - Technicals / Catering`
        });
      }
    }

    if (!student) {
      unmatchedRows.push({ sheet: sheetName, name, adm, rowIdx: idx });
    }
  });
});

// ----------------------------------------------------
// 7. COMPUTER PACKAGES (WITH EXACT OFFLINE RECEIPT NOS & DATES)
// ----------------------------------------------------
const cpSheet = workbook.Sheets['COMPUTER PACKAGES'];
if (cpSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(cpSheet, { header: 1 });
  let curStudent: any = null;
  let curName = '';
  let curAdm = '';

  rows.forEach((r, idx) => {
    if (!r || r.length < 4 || idx === 0) return;
    const nameVal = String(r[1] || '').trim();
    const admVal = String(r[2] || '').trim();
    const amt = parseNum(r[4]);
    const dateVal = r[6];
    const recVal = r[7] ? String(r[7]).trim() : undefined;

    if (nameVal && !/Student|TOTAL/i.test(nameVal)) {
      curName = nameVal;
      curAdm = admVal;
      curStudent = findStudent(admVal, nameVal);
    }

    if (amt > 0) {
      const dateStr = parseExcelDate(dateVal, '2025-06-15');
      const record: RawExtractedPayment = {
        studentName: curStudent ? curStudent.fullName : curName,
        excelAdm: curAdm,
        sourceSheet: 'COMPUTER PACKAGES',
        matchedStudentId: curStudent?.id,
        systemAdmissionNo: curStudent?.admissionNo,
        amount: amt,
        voteheadAccount: 'Short Course / Practical Fee',
        term: dateStr.startsWith('2025') ? 'Y2025-T1' : 'Y2026-T1',
        date: dateStr,
        offlineReceiptNo: recVal,
        notes: `Computer Packages Payment (Offline Receipt #${recVal || 'N/A'}, Excel Adm: ${curAdm || 'N/A'})`
      };
      allPayments.push(record);
      if (!curStudent) {
        unmatchedRows.push({ sheet: 'COMPUTER PACKAGES', name: curName, adm: curAdm, receiptNo: recVal, amount: amt });
      }
    }
  });
}

// ----------------------------------------------------
// 8. ADMISSION ONLY (WITH EXACT OFFLINE RECEIPT NOS & DATES)
// ----------------------------------------------------
const admSheet = workbook.Sheets['ADMISSION ONLY'];
if (admSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(admSheet, { header: 1 });
  let curStudent: any = null;
  let curName = '';
  let curAdm = '';

  rows.forEach((r, idx) => {
    if (!r || r.length < 4 || idx === 0) return;
    const nameVal = String(r[1] || '').trim();
    const admVal = String(r[2] || '').trim();
    const amt = parseNum(r[3]);
    const dateVal = r[4];
    const recVal = r[5] ? String(r[5]).trim() : undefined;
    const course = r[6] ? String(r[6]).trim() : '';

    if (nameVal && !/Student|TOTAL/i.test(nameVal)) {
      curName = nameVal;
      curAdm = admVal;
      curStudent = findStudent(admVal, nameVal);
    }

    if (amt > 0) {
      const dateStr = parseExcelDate(dateVal, '2025-05-10');
      const record: RawExtractedPayment = {
        studentName: curStudent ? curStudent.fullName : curName,
        excelAdm: curAdm,
        sourceSheet: 'ADMISSION ONLY',
        matchedStudentId: curStudent?.id,
        systemAdmissionNo: curStudent?.admissionNo,
        amount: amt,
        voteheadAccount: 'Admission & Registration',
        term: dateStr.startsWith('2025') ? 'Y2025-T1' : 'Y2026-T1',
        date: dateStr,
        offlineReceiptNo: recVal,
        notes: `Registration & Admission Fee (Offline Receipt #${recVal || 'N/A'}, Course: ${course})`
      };
      allPayments.push(record);
      if (!curStudent) {
        unmatchedRows.push({ sheet: 'ADMISSION ONLY', name: curName, adm: curAdm, receiptNo: recVal, amount: amt });
      }
    }
  });
}

// ----------------------------------------------------
// 9. KNEC & CDACC EXAM FEE SHEETS
// ----------------------------------------------------
['MARCH 026 SERIES KNEC', 'CDACC MARCH SERIES 026', 'NOV DEC  KNEC 025 EXAM FEE', 'JULY CDACC SERIES'].forEach(sheetName => {
  const s = workbook.Sheets[sheetName];
  if (!s) return;
  const rows: any[][] = xlsx.utils.sheet_to_json(s, { header: 1 });
  const isKnec = sheetName.includes('KNEC');
  const isCdacc = sheetName.includes('CDACC');

  rows.forEach((r, idx) => {
    if (!r || r.length < 3 || idx === 0) return;
    const name = String(r[1] || '').trim();
    const adm = String(r[2] || '').trim();
    if (!name || /STUDENT|NAME|TOTAL|BALANCE/i.test(name)) return;

    const student = findStudent(adm, name);
    let amtPaid = 0;
    if (sheetName === 'NOV DEC  KNEC 025 EXAM FEE') {
      amtPaid = parseNum(r[6]);
    } else if (sheetName === 'JULY CDACC SERIES') {
      amtPaid = parseNum(r[5]);
    } else {
      amtPaid = parseNum(r[4]);
    }

    if (amtPaid > 0) {
      const record: RawExtractedPayment = {
        studentName: student ? student.fullName : name,
        excelAdm: adm,
        sourceSheet: sheetName,
        matchedStudentId: student?.id,
        systemAdmissionNo: student?.admissionNo,
        amount: amtPaid,
        voteheadAccount: isKnec ? 'KNEC Examination Fee' : 'CDACC Examination Fee',
        term: sheetName.includes('025') ? 'Y2025-T3' : 'Y2026-T1',
        date: sheetName.includes('025') ? '2025-11-15' : '2026-03-10',
        notes: `${isKnec ? 'KNEC' : 'CDACC'} Examination Assessment Payment (${sheetName})`
      };
      allPayments.push(record);
      if (!student) {
        unmatchedRows.push({ sheet: sheetName, name, adm, amount: amtPaid });
      }
    }
  });
});

console.log('\n========================================');
console.log('MASTER EXTRACTION COMPLETE');
console.log(`Total payment transactions extracted: ${allPayments.length}`);
const matchedPayments = allPayments.filter(p => p.matchedStudentId);
console.log(`Matched to system students: ${matchedPayments.length}`);
console.log(`Unmatched payments (external/unregistered): ${unmatchedRows.length}`);

const distinctMatchedStudents = new Set(matchedPayments.map(p => p.matchedStudentId));
console.log(`Distinct system students matched: ${distinctMatchedStudents.size} / ${dbStudents.length}`);

const totalMatchedAmount = matchedPayments.reduce((acc, p) => acc + p.amount, 0);
console.log(`Total KES collected in matched receipts: KES ${totalMatchedAmount.toLocaleString()}`);

// Summary by votehead
const byVotehead: Record<string, { count: number; total: number }> = {};
matchedPayments.forEach(p => {
  if (!byVotehead[p.voteheadAccount]) byVotehead[p.voteheadAccount] = { count: 0, total: 0 };
  byVotehead[p.voteheadAccount].count++;
  byVotehead[p.voteheadAccount].total += p.amount;
});
console.log('\nBreakdown by Votehead:');
console.table(byVotehead);

// Save extracted payments and unmatched report to disk
fs.writeFileSync('./scripts/extracted_finance_payments.json', JSON.stringify(matchedPayments, null, 2));
fs.writeFileSync('./scripts/unmatched_excel_finance_rows.json', JSON.stringify(unmatchedRows, null, 2));

console.log('\nFiles written:');
console.log('- ./scripts/extracted_finance_payments.json');
console.log('- ./scripts/unmatched_excel_finance_rows.json');
