import fs from 'fs';

const unmatched: any[] = JSON.parse(fs.readFileSync('./scripts/final_unmatched_report.json', 'utf8'));

// Group by normalized name + adm
interface GroupedLearner {
  name: string;
  excelAdm: string;
  sheet: string;
  courseId: string;
  courseName: string;
  payments: Array<{
    amount: number;
    receiptNo?: string;
    date: string;
    notes?: string;
  }>;
}

const learnersMap = new Map<string, GroupedLearner>();

unmatched.forEach((u: any) => {
  const name = String(u.name || '').trim();
  if (!name || /TOTAL|BALANCE|FEE|UNITS|NAME/i.test(name)) return;

  const adm = String(u.adm || '').trim();
  const key = `${name.toUpperCase()}||${adm.toUpperCase()}`;

  let courseId = 'SPEC-COMP';
  let courseName = 'Computer Packages (Short Course)';

  if (u.sheet === 'CNA ALL') {
    courseId = 'HLTH-C-CNA';
    courseName = 'Community Nursing Assistant (C.N.A)';
  } else if (u.sheet === 'BUSINESS') {
    courseId = 'BUS-C-SEC';
    courseName = 'Secretarial Studies';
  } else if (u.sheet === 'PROFESSIONAL') {
    courseId = 'PROF-KAS-CPA';
    courseName = 'Certified Public Accountants (CPA)';
  } else if (u.sheet === 'SHORT COURSES') {
    courseId = 'LANG-ENG-BUS';
    courseName = 'Short Courses / English / IELTS';
  } else if (u.sheet.includes('KNEC') || u.sheet.includes('CDACC')) {
    courseId = 'SPEC-COMP';
    courseName = 'Examination Candidate Registration';
  }

  if (!learnersMap.has(key)) {
    learnersMap.set(key, {
      name: name,
      excelAdm: adm,
      sheet: u.sheet,
      courseId: courseId,
      courseName: courseName,
      payments: []
    });
  }

  const learner = learnersMap.get(key)!;
  if (u.amount > 0) {
    learner.payments.push({
      amount: u.amount,
      receiptNo: u.receiptNo,
      date: u.date || '2025-06-15',
      notes: `${learner.courseName} | Receipt #${u.receiptNo || 'N/A'}`
    });
  }
});

console.log(`Unique short course / external learners to onboard: ${learnersMap.size}`);

const learners = Array.from(learnersMap.values());
const totalRevenue = learners.reduce((sum, l) => sum + l.payments.reduce((pSum, p) => pSum + p.amount, 0), 0);
console.log(`Total payments for these learners: KES ${totalRevenue.toLocaleString()}`);

// Sample 5 learners
console.log('\nSample 5 learners:');
console.log(learners.slice(0, 5));
