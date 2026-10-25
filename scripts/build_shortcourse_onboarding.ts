import xlsx from 'xlsx';
import fs from 'fs';
import { parseExcelDate } from './master_finance_extractor';

const filePath = 'C:/Users/Admin/Desktop/eastport-college-system/UPDATED Fee Payment as at 10TH 07 2026 (3).xlsx';
const workbook = xlsx.readFile(filePath);

const dbPath = './database/backups/database-latest.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const existingStudents: any[] = db.tables.students;
const existingBills: any[] = db.tables.fee_bills;
const existingReceipts: any[] = db.tables.fee_receipts;

console.log(`Starting with ${existingStudents.length} existing students, ${existingBills.length} bills, ${existingReceipts.length} receipts.`);

// Set of matched student IDs and names
const existingStudentIds = new Set(existingStudents.map(s => s.id));
const existingNormNames = new Set(existingStudents.map(s => s.fullName.toUpperCase().replace(/[^A-Z]/g, '')));

// Distinct new learners map: key = normalizedName
interface NewLearner {
  tempKey: string;
  fullName: string;
  excelAdm?: string;
  sheet: string;
  courseId: string;
  courseName: string;
  classId: string;
  gender: 'Male' | 'Female';
  year: string;
  totalBilled: number;
  payments: Array<{
    amount: number;
    receiptNo?: string;
    date: string;
    notes?: string;
    votehead: string;
  }>;
}

const newLearnersMap = new Map<string, NewLearner>();

function parseNum(val: any): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val).replace(/[^0-9\.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

// 1. COMPUTER PACKAGES SHEET
const cpSheet = workbook.Sheets['COMPUTER PACKAGES'];
if (cpSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(cpSheet, { header: 1 });
  let curName = '';
  let curAdm = '';
  let curFee = 2800;

  rows.forEach((r, idx) => {
    if (!r || r.length < 4 || idx === 0) return;
    const nameVal = String(r[1] || '').trim();
    const admVal = String(r[2] || '').trim();
    const feeVal = parseNum(r[3]);
    const amtVal = parseNum(r[4]);
    const dateVal = r[6];
    const recVal = r[7] ? String(r[7]).trim() : undefined;

    if (nameVal && !/Student|TOTAL/i.test(nameVal)) {
      curName = nameVal;
      curAdm = admVal;
      curFee = feeVal > 0 ? feeVal : 2800;
    }

    if (curName) {
      const normName = curName.toUpperCase().replace(/[^A-Z]/g, '');
      // If not already in existing 307 students
      if (!existingNormNames.has(normName)) {
        if (!newLearnersMap.has(normName)) {
          // Infer gender heuristically
          const isFemale = /CHEP|CHER|CHEL|MARY|JOY|FAITH|GRACE|MERCY|DIANA|WINNY|ESTHER|SHARON|NAOMI|DAMARIS|BEATRICE|GLADYS|LUCY|VICKY|BRENDA|HELLEN|IVY|VERA|SARAH/i.test(curName);
          newLearnersMap.set(normName, {
            tempKey: normName,
            fullName: curName.toUpperCase(),
            excelAdm: curAdm,
            sheet: 'COMPUTER PACKAGES',
            courseId: 'SPEC-COMP',
            courseName: 'Computer Packages (Special Offer)',
            classId: 'SPEC-COMP',
            gender: isFemale ? 'Female' : 'Male',
            year: curAdm.includes('/25') || curAdm.includes('/025') ? '2025' : '2026',
            totalBilled: curFee,
            payments: []
          });
        }

        if (amtVal > 0) {
          const learner = newLearnersMap.get(normName)!;
          const dateStr = parseExcelDate(dateVal, learner.year === '2025' ? '2025-04-15' : '2026-03-15');
          learner.payments.push({
            amount: amtVal,
            receiptNo: recVal,
            date: dateStr,
            notes: `Computer Packages Payment (Offline Receipt #${recVal || 'N/A'}, Excel Adm: ${curAdm || 'N/A'})`,
            votehead: 'Short Course / Practical Fee'
          });
        }
      }
    }
  });
}

// 2. ADMISSION ONLY SHEET
const admSheet = workbook.Sheets['ADMISSION ONLY'];
if (admSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(admSheet, { header: 1 });
  let curName = '';
  let curAdm = '';
  let curCourse = '';

  rows.forEach((r, idx) => {
    if (!r || r.length < 4 || idx === 0) return;
    const nameVal = String(r[1] || '').trim();
    const admVal = String(r[2] || '').trim();
    const amtVal = parseNum(r[3]);
    const dateVal = r[4];
    const recVal = r[5] ? String(r[5]).trim() : undefined;
    const courseVal = r[6] ? String(r[6]).trim() : '';

    if (nameVal && !/Student|TOTAL/i.test(nameVal)) {
      curName = nameVal;
      curAdm = admVal;
      curCourse = courseVal;
    }

    if (curName) {
      const normName = curName.toUpperCase().replace(/[^A-Z]/g, '');
      if (!existingNormNames.has(normName)) {
        if (!newLearnersMap.has(normName)) {
          const isFemale = /CHEP|CHER|CHEL|MARY|JOY|FAITH|GRACE|MERCY|DIANA|WINNY|ESTHER|SHARON|NAOMI|DAMARIS|BEATRICE|GLADYS|LUCY|VICKY|BRENDA|HELLEN|IVY/i.test(curName);
          newLearnersMap.set(normName, {
            tempKey: normName,
            fullName: curName.toUpperCase(),
            excelAdm: curAdm,
            sheet: 'ADMISSION ONLY',
            courseId: 'SPEC-COMP',
            courseName: curCourse || 'Short Course Admission',
            classId: 'SPEC-COMP',
            gender: isFemale ? 'Female' : 'Male',
            year: '2025',
            totalBilled: 2500,
            payments: []
          });
        }

        if (amtVal > 0) {
          const learner = newLearnersMap.get(normName)!;
          const dateStr = parseExcelDate(dateVal, '2025-05-10');
          learner.payments.push({
            amount: amtVal,
            receiptNo: recVal,
            date: dateStr,
            notes: `Registration Fee (Offline Receipt #${recVal || 'N/A'}, Course: ${curCourse || 'N/A'})`,
            votehead: 'Admission & Registration'
          });
        }
      }
    }
  });
}

// 3. SHORT COURSES SHEET
const scSheet = workbook.Sheets['SHORT COURSES'];
if (scSheet) {
  const rows: any[][] = xlsx.utils.sheet_to_json(scSheet, { header: 1 });
  rows.forEach((r, idx) => {
    if (!r || r.length < 3 || idx === 0) return;
    const nameVal = String(r[1] || '').trim();
    const admVal = String(r[2] || '').trim();
    const paidVal = parseNum(r[7]);

    if (nameVal && !/Student|TOTAL/i.test(nameVal)) {
      const normName = nameVal.toUpperCase().replace(/[^A-Z]/g, '');
      if (!existingNormNames.has(normName)) {
        if (!newLearnersMap.has(normName)) {
          const isFemale = /CHEP|CHER|CHEL|MARY|JOY|FAITH|GRACE|MERCY|DIANA|WINNY|ESTHER|SHARON|NAOMI|DAMARIS|BEATRICE|GLADYS|LUCY|VICKY|BRENDA|HELLEN|IVY/i.test(nameVal);
          newLearnersMap.set(normName, {
            tempKey: normName,
            fullName: nameVal.toUpperCase(),
            excelAdm: admVal,
            sheet: 'SHORT COURSES',
            courseId: 'LANG-ENG-BUS',
            courseName: 'Short Courses (Languages / IELTS / Baking)',
            classId: 'LANG-ENG-BUS',
            gender: isFemale ? 'Female' : 'Male',
            year: '2026',
            totalBilled: parseNum(r[4]) || 10000,
            payments: []
          });
        }

        if (paidVal > 0) {
          const learner = newLearnersMap.get(normName)!;
          learner.payments.push({
            amount: paidVal,
            date: '2026-02-15',
            notes: `Short Course Tuition (Excel Adm: ${admVal || 'N/A'})`,
            votehead: 'Short Course / Practical Fee'
          });
        }
      }
    }
  });
}

console.log(`\nFound ${newLearnersMap.size} distinct external/short-course learners to onboard!`);

const newLearnersList = Array.from(newLearnersMap.values());
const totalNewPayments = newLearnersList.reduce((acc, l) => acc + l.payments.length, 0);
const totalNewRevenue = newLearnersList.reduce((acc, l) => acc + l.payments.reduce((s, p) => s + p.amount, 0), 0);

console.log(`Total new payments: ${totalNewPayments}`);
console.log(`Total new revenue collected: KES ${totalNewRevenue.toLocaleString()}`);

// Build new Student records starting at S-308
let studentIndex = 308;
let receiptCounter = existingReceipts.length + 1;

const newStudents: any[] = [];
const newBills: any[] = [];
const newReceipts: any[] = [];

newLearnersList.forEach((l, idx) => {
  const studentId = `S-${studentIndex}`;
  const serialPad = String(studentIndex).padStart(3, '0');
  const yearSuffix = l.year === '2025' ? '025' : '026';

  // Course prefix
  let prefix = 'PC';
  if (l.sheet === 'SHORT COURSES') prefix = 'SC';
  else if (l.sheet === 'ADMISSION ONLY') prefix = 'ADM';

  // Clean system admission number: e.g. EITC/PC/308/025
  const systemAdmNo = `EITC/${prefix}/${serialPad}/${yearSuffix}`;

  const studentObj = {
    id: studentId,
    admissionNo: systemAdmNo,
    fullName: l.fullName,
    gender: l.gender,
    dateOfBirth: l.year === '2025' ? '2004-05-14' : '2005-08-22',
    classId: l.classId,
    streamId: 'North',
    status: 'Active',
    upi: l.excelAdm ? `Offline Ref: ${l.excelAdm}` : undefined,
    phone: `07000${String(30000 + studentIndex).substring(0, 5)}`,
    email: `${l.fullName.toLowerCase().replace(/[^a-z]/g, '.')}@eastportcollege.ac.ke`
  };
  newStudents.push(studentObj);

  // Fee Bill
  const billId = `FB-${studentIndex}`;
  const paidTotal = l.payments.reduce((sum, p) => sum + p.amount, 0);
  const totalBilled = Math.max(l.totalBilled, paidTotal);
  const balance = Math.max(0, totalBilled - paidTotal);

  let status = 'UNPAID';
  if (balance <= 0 && paidTotal > 0) status = 'PAID';
  else if (paidTotal > 0) status = 'PARTIAL';

  const billObj = {
    id: billId,
    studentId: studentId,
    termId: l.year === '2025' ? 'Y2025-T1' : 'Y2026-T1',
    academicYearId: l.year,
    totalBilled: totalBilled,
    paidAmount: paidTotal,
    balance: balance,
    discount: 0,
    status: status,
    items: [
      {
        id: `item-sc-${studentId}`,
        feeCategory: 'Tuition',
        name: l.courseName,
        amount: totalBilled,
        votehead: prefix === 'PC' ? 'PRAC' : 'TUI'
      }
    ]
  };
  newBills.push(billObj);

  // Receipts
  l.payments.forEach((p, pIdx) => {
    const recId = `REC-2026-${String(receiptCounter++).padStart(4, '0')}`;
    const offlineNo = p.receiptNo || `OFFLINE-SC-${studentIndex}-${pIdx + 1}`;

    const receiptObj = {
      id: recId,
      studentId: studentId,
      billId: billId,
      amountPaid: p.amount,
      paymentMethod: p.receiptNo ? 'Cash' : 'M-Pesa',
      manualReceiptNumber: offlineNo,
      receiptNumber: offlineNo,
      referenceNo: p.receiptNo ? `OFFLINE-BOOK-${p.receiptNo}` : `SC-RECEIPT-${studentIndex}-${pIdx + 1}`,
      date: p.date,
      receivedBy: 'Sharon Bowen (College Bursar)',
      accountPaidTo: 'NCBA College Fee Collection Account',
      payerName: l.fullName,
      notes: `${p.notes} | Offline Receipt Book: ${offlineNo}`,
      paymentReason: p.votehead,
      voteheadAccount: p.votehead.includes('Admission') ? 'ADM' : 'PRAC',
      term: l.year === '2025' ? 'Y2025-T1' : 'Y2026-T1'
    };
    newReceipts.push(receiptObj);
  });

  studentIndex++;
});

console.log(`\n--- ONBOARDING PREPARATION COMPLETE ---`);
console.log(`New students prepared: ${newStudents.length} (IDs S-308 to S-${studentIndex - 1})`);
console.log(`New bills prepared: ${newBills.length}`);
console.log(`New receipts prepared: ${newReceipts.length}`);
console.log(`Total students in college after onboarding: ${existingStudents.length + newStudents.length}`);
console.log(`Total receipts in college after onboarding: ${existingReceipts.length + newReceipts.length}`);

// Write JSON files for verification
fs.writeFileSync('./scripts/onboarding_new_students.json', JSON.stringify(newStudents, null, 2));
fs.writeFileSync('./scripts/onboarding_new_bills.json', JSON.stringify(newBills, null, 2));
fs.writeFileSync('./scripts/onboarding_new_receipts.json', JSON.stringify(newReceipts, null, 2));
