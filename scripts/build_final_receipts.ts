import xlsx from 'xlsx';
import fs from 'fs';
import {
  findStudent,
  normalizeName,
  normalizeAdmNo,
  parseExcelDate,
  RawExtractedPayment
} from './master_finance_extractor';

const dbPath = './database/backups/database-latest.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const dbStudents: any[] = db.tables.students;
const dbBills: any[] = db.tables.fee_bills;

console.log(`Loaded ${dbStudents.length} students, ${dbBills.length} bills.`);

// Explicit manual alias map for verified close matches from the Excel sheets
const aliasStudentMap: Record<string, string> = {
  // S-043 IVYN CHEPNGETICH vs IVYNE CHEPNGETICH EITC/CG/043/025
  'EITC/CG/043/025': 'S-043',
  'EITC/AHSS/043/025': 'S-043',
  // S-093 MESHACK KIPROTICH BYEGON vs MESHACK KIPROTICH YEGON EITC/AITC/093/025
  'EITC/AITC/093/025': 'S-093',
  'EITC/AICT/093/025': 'S-093',
  // S-233 TERRY LYNN vs LYNNE TERRY EITC/CG/233/026
  'EITC/CG/233/026': 'S-233',
  'EITC/CHSS/233/026': 'S-233',
  // S-008 WYCLIFFE KIPYEGON
  'EITC/CG/008/025': 'S-008',
  'EITC/CHSS/008/025': 'S-008',
  'EITC/CG/004/025': 'S-008',
  // S-011 DORCAS NYAIGENDIA
  'EITC/CG/011/025': 'S-011',
  'EITC/HSS/011/027': 'S-011',
  // S-014 CHEPKOECH SHARON
  'EITC/CG/O14/2025': 'S-014',
  'EITC/CHSS/014/025': 'S-014',
  // S-016 ANGELA CHEPCHIRCHIR
  'EITC/CG/O16/025': 'S-016',
  'EITC/CHSS/016/025': 'S-016',
  // S-018 FELIX KIPRUTO
  'EITC/CG/O18/025': 'S-018',
  // S-019 HILLARY KIPTOO KOSGEI
  'EITC/CG/O19/025': 'S-019',
  // S-021 HELLEN CHELANGAT
  'EITC/CG/021/025': 'S-021',
  'EITC/CHSS/021/025': 'S-021',
  // S-024 SHYNIS CHERUTO
  'EITC/CG/024/025': 'S-024',
  'EITC/CHSS/024/025': 'S-024',
  // S-025 VICODY CHEPNGETICH
  'EITC/CG/025/025': 'S-025',
  'EITC/CHSS/O25/025': 'S-025',
  'EITC/CHSS/025/025': 'S-025',
  // S-031 MAUREEN CHEPKIRUI
  'EITC/CG/031/025': 'S-031',
  'EITC/CHSS/031/025': 'S-031',
  // S-039 SHEILA CHEPKIRUI
  'EITC/CG/039/025': 'S-039',
  'EITC/CHSS/020/025': 'S-039',
  // S-041 KIPROTICH SIMION NGENO
  'EITC/CG/041/025': 'S-041',
  // S-044 TABITHA CHEPKEMOI
  'EITC/CG/044/025': 'S-044',
  'EITC/HSS/044/025': 'S-044',
  // S-047 ABIGAEL CHEPKORIR
  'EITC/CPTT/047/025': 'S-047',
  'EITC/CPTT/047/25': 'S-047',
  // S-048 SALOME CHEPKEMOI
  'EITC/CG/048/025': 'S-048',
  'EITC/CHSS/048/025': 'S-048',
  // S-049 RODNEY KIPRONO
  'EITC/CPTT/049/025': 'S-049',
  'EICT/CPTT/O49/025': 'S-049',
  // S-052 FAITH CHEROTICH
  'EITC/CG/052/025': 'S-052',
  'EITC/CHSS/052/025': 'S-052',
  // S-053 IVINE CHEPKORIR
  'EITC/CG/053/025': 'S-053',
  'EITC/CHSS/053/025': 'S-053',
  // S-058 CHEPKORIR SHARON
  'EITC/CG/058/025': 'S-058',
  'EITC/CHSS/058/025': 'S-058',
  // S-063 SHANTEL CHELANGAT
  'EITC/DPTT/063/025': 'S-063',
  'EITC/CHSS/063/025': 'S-063',
  // S-065 BRIAN NYAKUNDI ONDIEK
  'EITC/DHSS/065/025': 'S-065',
  'EITC/CHSS/065/025': 'S-065',
  // S-070 NELLY CHELANGAT
  'EITC/CG/070/025': 'S-070',
  'EITC/CHSS/024/025': 'S-070',
  // S-074 EMMY CHEPKOECH
  'EITC/CG/074/025': 'S-074',
  'EITC/CHSS/073/025': 'S-074',
  // S-091 VLLARINE CHEPKOSGEI
  'EITC/DICT/091/025': 'S-091',
  // S-098 VICTOR KIPKOECH KIRUI
  'EITC/DPTT/098/025': 'S-098',
  // S-104 BRAYSON KIPNGENO MUTAI
  'EITC/DBM/104/025': 'S-104',
  // S-105 ROBERT KIMUTAI
  'EITC/CPTT/105/025': 'S-105',
  // S-113 LINET CHERONO
  'EITC/DPTT/113/025': 'S-113',
  // S-142 CHEBET WINNY
  'EITC/DPTT/142/026': 'S-142',
  // S-146 HILLARY KIPCHIRCHIR
  'EITC/DPTT/146/026': 'S-146',
  'EITC/CPTT/041/026': 'S-146',
  // S-147 MERYLINE CHEBET
  'EITC/ASM/147/026': 'S-147',
  // S-164 CHEPNGENO ABIGAEL
  'EITC/CPTT/164/026': 'S-164',
  // S-167 DIANA CHEPNGETICH
  'EITC/CPTT/167/026': 'S-167',
  // S-176 NAOMI CHEROTICH
  'EITC/CPTT/176/026': 'S-176',
  // S-186 LENNY KIPROP CHERUIYOT
  'EITC/DCM/186/026': 'S-186',
  // S-224 DAISY CHELANGAT
  'EITC/CPTT/224/026': 'S-224',
  // S-225 GIDEON CHERUIYOT
  'EITC/DPTT/225/026': 'S-225',
  // S-236 MIRIAM CHERONO
  'EITC/CHSS/236/026': 'S-236',
  'EITC/HSS/236/26': 'S-236',
  // S-237 MERCY CHELANGAT ROTICH
  'EITC/DPTT/237/026': 'S-237',
  'EITC/CPTT/237/26': 'S-237',
  // S-242 BRENDA CHEROTICH SANG
  'EITC/DPTT/242/026': 'S-242'
};

function enhancedFindStudent(adm: string, name: string): any {
  if (adm) {
    const trimmedAdm = adm.trim();
    if (aliasStudentMap[trimmedAdm]) {
      const sId = aliasStudentMap[trimmedAdm];
      return dbStudents.find(s => s.id === sId);
    }
  }
  return findStudent(adm, name);
}

// Re-read Master Extractor payments and attach enhanced alias mapping
const payments: RawExtractedPayment[] = JSON.parse(fs.readFileSync('./scripts/extracted_finance_payments.json', 'utf8'));
const unmatched: any[] = JSON.parse(fs.readFileSync('./scripts/unmatched_excel_finance_rows.json', 'utf8'));

// Re-evaluate unmatched rows with enhanced alias map
const rescuedPayments: any[] = [];
const remainingUnmatched: any[] = [];

unmatched.forEach(u => {
  const match = enhancedFindStudent(u.adm, u.name);
  if (match) {
    rescuedPayments.push({
      matchedStudentId: match.id,
      systemAdmissionNo: match.admissionNo,
      studentName: match.fullName,
      excelAdm: u.adm,
      sourceSheet: u.sheet,
      amount: u.amount || 0,
      voteheadAccount: u.sheet.includes('KNEC') ? 'KNEC Examination Fee' : (u.sheet.includes('CDACC') ? 'CDACC Examination Fee' : 'Tuition Fee'),
      term: 'Y2026-T1',
      date: u.date || '2026-02-15',
      offlineReceiptNo: u.receiptNo,
      notes: `Rescued Payment from ${u.sheet} (Receipt #${u.receiptNo || 'N/A'})`
    });
  } else {
    remainingUnmatched.push(u);
  }
});

console.log(`Rescued additional payments: ${rescuedPayments.length}`);
console.log(`Remaining unmatched external/walk-in rows: ${remainingUnmatched.length}`);

const allValidPayments = [...payments, ...rescuedPayments];
console.log(`Total valid system receipts to create: ${allValidPayments.length}`);

// Map student bills
const billByStudentId = new Map<string, any>();
dbBills.forEach(b => billByStudentId.set(b.studentId, b));

// Generate real FeeReceipt objects
let receiptCounter = 1;
const realFeeReceipts: any[] = [];

allValidPayments.forEach(p => {
  const bill = billByStudentId.get(p.matchedStudentId);
  const billId = bill ? bill.id : `FB-${p.matchedStudentId.replace('S-', '')}`;
  const recId = `REC-2026-${String(receiptCounter++).padStart(4, '0')}`;

  // Physical receipt number from Excel
  const offlineRec = p.offlineReceiptNo ? String(p.offlineReceiptNo).trim() : undefined;
  const manualNo = offlineRec || `OFFLINE-${p.sourceSheet.replace(/[^A-Z0-9]/gi, '')}-${receiptCounter}`;

  // Payment method logic
  let method = 'M-Pesa';
  if (offlineRec && /^\d+$/.test(offlineRec)) {
    // Physical receipt book numbers like 36, 17, 009, 106 etc. were issued in Cash / Bursar Office
    method = 'Cash';
  } else if (p.amount >= 20000) {
    method = 'Bank Transfer';
  }

  // Votehead code mapping
  let voteheadCode = 'TUI';
  if (p.voteheadAccount.includes('Admission')) voteheadCode = 'ADM';
  else if (p.voteheadAccount.includes('Examination')) voteheadCode = 'EXM';
  else if (p.voteheadAccount.includes('Practical') || p.voteheadAccount.includes('Short')) voteheadCode = 'PRAC';

  const receipt = {
    id: recId,
    studentId: p.matchedStudentId,
    billId: billId,
    amountPaid: p.amount,
    paymentMethod: method,
    manualReceiptNumber: manualNo,
    receiptNumber: manualNo,
    referenceNo: offlineRec ? `OFFLINE-BOOK-${offlineRec}` : `EXCEL-REF-${p.sourceSheet.substring(0, 4).toUpperCase()}-${receiptCounter}`,
    date: p.date,
    receivedBy: 'Sharon Bowen (College Bursar)',
    accountPaidTo: 'NCBA College Fee Collection Account',
    payerName: p.studentName,
    notes: `${p.notes} | Offline Receipt Book: ${manualNo}`,
    paymentReason: p.voteheadAccount,
    voteheadAccount: voteheadCode,
    term: p.term
  };

  realFeeReceipts.push(receipt);
});

// Now update StudentFeeBills with real receipts
const receiptsByStudent = new Map<string, any[]>();
realFeeReceipts.forEach(r => {
  if (!receiptsByStudent.has(r.studentId)) receiptsByStudent.set(r.studentId, []);
  receiptsByStudent.get(r.studentId)!.push(r);
});

const updatedFeeBills = dbBills.map(b => {
  const studentReceipts = receiptsByStudent.get(b.studentId) || [];
  const realPaidAmount = studentReceipts.reduce((sum, r) => sum + r.amountPaid, 0);
  const totalBilled = b.totalBilled || 42500;
  const balance = Math.max(0, totalBilled - realPaidAmount);

  let status = 'UNPAID';
  if (balance <= 0 && realPaidAmount > 0) {
    status = 'PAID';
  } else if (realPaidAmount > 0) {
    status = 'PARTIAL';
  }

  return {
    ...b,
    paidAmount: realPaidAmount,
    balance: balance,
    status: status
  };
});

console.log('\n--- FEE BILL STATUS RECAP ---');
const paidCount = updatedFeeBills.filter(b => b.status === 'PAID').length;
const partialCount = updatedFeeBills.filter(b => b.status === 'PARTIAL').length;
const unpaidCount = updatedFeeBills.filter(b => b.status === 'UNPAID').length;
console.log(`PAID: ${paidCount}`);
console.log(`PARTIAL: ${partialCount}`);
console.log(`UNPAID: ${unpaidCount}`);
console.log(`Total students billed: ${updatedFeeBills.length}`);

// Total collections
const totalCollected = realFeeReceipts.reduce((acc, r) => acc + r.amountPaid, 0);
console.log(`Total real collections populated: KES ${totalCollected.toLocaleString()}`);

// Sample 3 receipts
console.log('\nSample 3 generated real receipts:');
console.log(realFeeReceipts.slice(0, 3));

// Write output files
fs.writeFileSync('./scripts/final_real_fee_receipts.json', JSON.stringify(realFeeReceipts, null, 2));
fs.writeFileSync('./scripts/final_updated_fee_bills.json', JSON.stringify(updatedFeeBills, null, 2));
fs.writeFileSync('./scripts/final_unmatched_report.json', JSON.stringify(remainingUnmatched, null, 2));

console.log('\nWritten files:');
console.log('- ./scripts/final_real_fee_receipts.json');
console.log('- ./scripts/final_updated_fee_bills.json');
console.log('- ./scripts/final_unmatched_report.json');
