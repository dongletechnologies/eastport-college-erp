import xlsx from 'xlsx';
import fs from 'fs';

// Helper to normalize names for matching
export function normalizeName(name: string): string {
  if (!name) return '';
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Check if two names match (handles reversed first/last names)
export function isNameMatch(nameA: string, nameB: string): boolean {
  const normA = normalizeName(nameA);
  const normB = normalizeName(nameB);
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const partsA = normA.split(' ').filter(p => p.length > 1);
  const partsB = normB.split(' ').filter(p => p.length > 1);

  if (partsA.length === 0 || partsB.length === 0) return false;

  // Exact set match (e.g. "SALAMBA MARK WILLIAMSON" vs "MARK WILLIAMSON SALAMBA")
  const setA = new Set(partsA);
  const setB = new Set(partsB);
  if (partsA.every(p => setB.has(p)) && partsB.every(p => setA.has(p))) {
    return true;
  }

  // If at least 2 significant words match and one is a subset of the other
  const intersection = partsA.filter(p => setB.has(p));
  if (intersection.length >= 2) {
    if (intersection.length === Math.min(partsA.length, partsB.length)) {
      return true;
    }
  }

  return false;
}

// Normalize admission numbers for comparison
export function normalizeAdmNo(adm: string): string {
  if (!adm) return '';
  return adm
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/O/g, '0') // Letter O to zero
    .replace(/\/025/g, '/25')
    .replace(/\/026/g, '/26')
    .replace(/EICT/g, 'EITC')
    .replace(/ETIC/g, 'EITC')
    .replace(/[^A-Z0-9]/g, '');
}

// Convert Excel date number to YYYY-MM-DD
export function parseExcelDate(val: any, fallbackYear = 2026): string {
  if (!val) return `${fallbackYear}-01-15`;
  if (typeof val === 'number') {
    // Excel date epoch is Dec 30 1899
    const date = new Date((val - (25567 + 2)) * 86400 * 1000);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  // Format DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{2,4})$/);
  if (dmyMatch) {
    let day = parseInt(dmyMatch[1], 10);
    let month = parseInt(dmyMatch[2], 10);
    let year = parseInt(dmyMatch[3], 10);
    if (year < 100) year += 2000;
    // sanity check
    if (month > 12 && day <= 12) {
      const tmp = month;
      month = day;
      day = tmp;
    }
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  }
  return `${fallbackYear}-01-15`;
}

// Load DB
const dbPath = './database/backups/database-latest.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const dbStudents: any[] = db.tables.students;

console.log(`Loaded ${dbStudents.length} system students.`);

// Index DB students for ultra-fast lookup
const studentByNormAdm = new Map<string, any>();
const studentByNormName = new Map<string, any>();

dbStudents.forEach(s => {
  const normAdm = normalizeAdmNo(s.admissionNo);
  if (normAdm) studentByNormAdm.set(normAdm, s);

  const normName = normalizeName(s.fullName);
  if (normName) studentByNormName.set(normName, s);
});

export function findMatchingStudent(excelAdm: string, excelName: string): any {
  // Try exact normalized adm match
  if (excelAdm) {
    const normAdm = normalizeAdmNo(excelAdm);
    if (normAdm && studentByNormAdm.has(normAdm)) {
      return studentByNormAdm.get(normAdm);
    }
  }

  // Try exact normalized name match
  if (excelName) {
    const normName = normalizeName(excelName);
    if (normName && studentByNormName.has(normName)) {
      return studentByNormName.get(normName);
    }
    // Try fuzzy/reordered name match against all students
    for (const s of dbStudents) {
      if (isNameMatch(excelName, s.fullName)) {
        return s;
      }
    }
  }

  // Partial match on admission numbers if standard pattern
  if (excelAdm) {
    const digits = excelAdm.match(/\d+/g);
    if (digits && digits.length >= 2) {
      const serial = digits[digits.length - 2]; // e.g. 049 from EITC/CPTT/049/025
      const year = digits[digits.length - 1]; // e.g. 025 or 25
      const normYear = year.endsWith('25') ? '25' : (year.endsWith('26') ? '26' : year);
      for (const s of dbStudents) {
        const sNorm = normalizeAdmNo(s.admissionNo);
        if (sNorm.includes(serial) && (sNorm.endsWith(normYear) || sNorm.includes(normYear))) {
          // If name also matches partially, high confidence!
          if (excelName && isNameMatch(excelName, s.fullName)) {
            return s;
          }
        }
      }
    }
  }

  return null;
}

// Test matcher across all sheets in the Excel workbook
const filePath = 'C:/Users/Admin/Desktop/eastport-college-system/UPDATED Fee Payment as at 10TH 07 2026 (3).xlsx';
const workbook = xlsx.readFile(filePath);

let totalExcelRowsEvaluated = 0;
let matchedCount = 0;
let unmatchedCount = 0;
const matchedStudentsSet = new Set<string>();
const unmatchedRecords: any[] = [];

workbook.SheetNames.forEach(sheetName => {
  if (sheetName === 'TABULATION' || sheetName === 'DOUBTFUL DEBTS') return; // Skip summary/doubtful sheets

  const sheet = workbook.Sheets[sheetName];
  const rows: any[][] = xlsx.utils.sheet_to_json(sheet, { header: 1 });

  rows.forEach((r, rowIdx) => {
    if (!r || r.length < 2) return;
    // Check if row has a student name
    // Identify likely name column
    let nameCandidate = '';
    let admCandidate = '';

    for (let c = 0; c < Math.min(r.length, 5); c++) {
      const val = String(r[c] || '').trim();
      if (!val) continue;
      if (/EITC|PC\/|HSS\/|SCM\/|ADM/i.test(val)) {
        admCandidate = val;
      } else if (val.length > 4 && /^[A-Za-z\s\.\`\']+$/.test(val) && !/STUDENT|NAME|TOTAL|BALANCE|FEE|SERIES|KNEC|CDACC|TERM|INTAKE|COURSE|MAY|SEPT|JAN/i.test(val)) {
        if (!nameCandidate) nameCandidate = val;
      }
    }

    if (nameCandidate) {
      totalExcelRowsEvaluated++;
      const match = findMatchingStudent(admCandidate, nameCandidate);
      if (match) {
        matchedCount++;
        matchedStudentsSet.add(match.id);
      } else {
        unmatchedCount++;
        unmatchedRecords.push({
          sheet: sheetName,
          row: rowIdx,
          name: nameCandidate,
          adm: admCandidate,
          rowData: r.filter(x => x !== null && x !== undefined && x !== '')
        });
      }
    }
  });
});

console.log(`\n========================================`);
console.log(`MATCHING RESULTS SUMMARY:`);
console.log(`Total payment rows evaluated: ${totalExcelRowsEvaluated}`);
console.log(`Matched row records: ${matchedCount}`);
console.log(`Unique DB students matched: ${matchedStudentsSet.size} / ${dbStudents.length}`);
console.log(`Unmatched row records: ${unmatchedCount}`);
console.log(`========================================`);

console.log(`\nSample unmatched records (first 15):`);
unmatchedRecords.slice(0, 15).forEach(u => {
  console.log(`[${u.sheet}] Name: "${u.name}", Adm: "${u.adm}"`);
});
