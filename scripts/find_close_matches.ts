import fs from 'fs';
import { normalizeName, normalizeAdmNo } from './master_finance_extractor';

const dbPath = './database/backups/database-latest.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const dbStudents: any[] = db.tables.students;

const matchedPayments: any[] = JSON.parse(fs.readFileSync('./scripts/extracted_finance_payments.json', 'utf8'));
const unmatchedRows: any[] = JSON.parse(fs.readFileSync('./scripts/unmatched_excel_finance_rows.json', 'utf8'));

const matchedStudentIds = new Set(matchedPayments.map(p => p.matchedStudentId));
const unmatchedDbStudents = dbStudents.filter(s => !matchedStudentIds.has(s.id));

console.log(`Unmatched DB students: ${unmatchedDbStudents.length}`);
console.log(`Unmatched Excel rows: ${unmatchedRows.length}`);

// Check if any unmatched DB student shares an admission number digits or surname with an unmatched Excel row
console.log('\n--- CLOSE MATCH CANDIDATES ---');
let closeCandidatesFound = 0;

unmatchedDbStudents.forEach(s => {
  const sAdmDigits = (s.admissionNo.match(/\d{2,4}/g) || []).join('');
  const sParts = normalizeName(s.fullName).split(' ').filter(p => p.length > 2);

  unmatchedRows.forEach(u => {
    if (!u.name && !u.adm) return;
    const uAdmDigits = (String(u.adm || '').match(/\d{2,4}/g) || []).join('');
    const uParts = normalizeName(u.name || '').split(' ').filter(p => p.length > 2);

    let matchReason = '';
    // Check if 2 name parts match
    const commonParts = sParts.filter(p => uParts.includes(p));
    if (commonParts.length >= 2) {
      matchReason = `2 common name parts: ${commonParts.join(', ')}`;
    } else if (commonParts.length === 1 && sParts.length >= 1 && uParts.length >= 1) {
      // Check if admission number digits match
      if (sAdmDigits && uAdmDigits && (sAdmDigits.includes(uAdmDigits) || uAdmDigits.includes(sAdmDigits))) {
        matchReason = `1 name part (${commonParts[0]}) + matching adm digits (${sAdmDigits} vs ${uAdmDigits})`;
      }
    }

    if (matchReason) {
      closeCandidatesFound++;
      console.log(`DB Student [${s.id}] "${s.fullName}" (${s.admissionNo}) <---> Excel [${u.sheet}] "${u.name}" (${u.adm}) :: Reason: ${matchReason}`);
    }
  });
});

console.log(`Total close candidates found: ${closeCandidatesFound}`);
