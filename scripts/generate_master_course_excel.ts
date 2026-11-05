/**
 * Eastport International College - Master Course Intake Excel Generator
 * Builds the official comprehensive Master Excel Workbook (.xlsx) with:
 *  - Instructions & Column Guide Sheet
 *  - Course-by-course dedicated sheets for all accredited TVETA departments
 *  - Terms 1, 2, and 3 tabulations with fee billing, receipt numbers, and dates
 *  - Auto-generated admission number compatibility (leave blank for ERP generation)
 *  - Real-time Excel formulas for Term balances, cumulative totals, and exam clearance
 */

import xlsx from 'xlsx';
import fs from 'fs';
import path from 'path';

interface CourseSheetConfig {
  sheetName: string;
  courseCode: string;
  courseName: string;
  schoolName: string;
  level: string;
  examBody: string;
  duration: string;
  termFee: number;
  termsCount: number; // 1 for 3-month short course, 3 for 1-year certificate/diploma
  sampleStudents: Array<{
    name: string;
    gender: string;
    phone: string;
    idNo: string;
    dob: string;
    kcse: string;
    admDate: string;
    guardianName: string;
    guardianPhone: string;
    county: string;
    term1Paid: number;
    term1Ref: string;
    term1Date: string;
    term2Paid?: number;
    term2Ref?: string;
    term2Date?: string;
    term3Paid?: number;
    term3Ref?: string;
    term3Date?: string;
  }>;
}

const COURSES_CONFIG: CourseSheetConfig[] = [
  {
    sheetName: 'Phlebotomy',
    courseCode: 'PHLEB',
    courseName: 'Phlebotomy & Specimen Collection',
    school: 'School of Health and Social Sciences',
    level: 'Short Course / Professional',
    examBody: 'TVET-CDACC / Internal',
    duration: '3 Months (1 Term)',
    termFee: 25000,
    termsCount: 1,
    sampleStudents: [
      {
        name: 'Faith Chepkemoi Langat',
        gender: 'Female',
        phone: '0712345678',
        idNo: '38492011',
        dob: '14/05/2004',
        kcse: 'C-',
        admDate: '15/01/2026',
        guardianName: 'Peter Langat',
        guardianPhone: '0722112233',
        county: 'Kericho',
        term1Paid: 20000,
        term1Ref: 'QGH784129',
        term1Date: '18/01/2026'
      },
      {
        name: 'Brian Kiprotich Bett',
        gender: 'Male',
        phone: '0798765432',
        idNo: '39120485',
        dob: '20/11/2003',
        kcse: 'D+',
        admDate: '16/01/2026',
        guardianName: 'Grace Bett',
        guardianPhone: '0711998877',
        county: 'Bomet',
        term1Paid: 25000,
        term1Ref: 'QKD992381',
        term1Date: '20/01/2026'
      }
    ]
  },
  {
    sheetName: 'CNA_Nursing_Assistant',
    courseCode: 'CNA',
    courseName: 'Community Nursing Assistant (C.N.A) / Caregiver',
    school: 'School of Health and Social Sciences',
    level: 'Certificate / Professional',
    examBody: 'TVET-CDACC / Red Cross',
    duration: '6 Months (2 Terms)',
    termFee: 30000,
    termsCount: 2,
    sampleStudents: [
      {
        name: 'Mercy Chebet Korir',
        gender: 'Female',
        phone: '0723456789',
        idNo: '37849201',
        dob: '02/09/2002',
        kcse: 'C Plain',
        admDate: '10/01/2026',
        guardianName: 'Joseph Korir',
        guardianPhone: '0722556677',
        county: 'Kericho',
        term1Paid: 30000,
        term1Ref: 'QBA102938',
        term1Date: '12/01/2026',
        term2Paid: 15000,
        term2Ref: 'QEF493821',
        term2Date: '08/05/2026'
      }
    ]
  },
  {
    sheetName: 'Perioperative_Theatre',
    courseCode: 'DPTT',
    courseName: 'Diploma in Perioperative Theatre Technology',
    school: 'School of Health and Social Sciences',
    level: 'Diploma',
    examBody: 'TVET-CDACC',
    duration: '2 Years (6 Terms)',
    termFee: 32000,
    termsCount: 3,
    sampleStudents: [
      {
        name: 'Sharon Cherotich',
        gender: 'Female',
        phone: '0745678901',
        idNo: '36920182',
        dob: '18/03/2001',
        kcse: 'C Plain',
        admDate: '08/01/2026',
        guardianName: 'Francis Cheruiyot',
        guardianPhone: '0721334455',
        county: 'Nakuru',
        term1Paid: 32000,
        term1Ref: 'QMN948201',
        term1Date: '10/01/2026',
        term2Paid: 20000,
        term2Ref: 'QPL384910',
        term2Date: '15/05/2026',
        term3Paid: 0,
        term3Ref: '',
        term3Date: ''
      }
    ]
  },
  {
    sheetName: 'Computer_Packages',
    courseCode: 'PKG',
    courseName: 'Computer Packages & Digital Literacy',
    school: 'School of Information Communication Technology (ICT)',
    level: 'Certificate / Short Course',
    examBody: 'Internal / TVETA',
    duration: '1 Month',
    termFee: 5000,
    termsCount: 1,
    sampleStudents: [
      {
        name: 'Kelvin Kipkemoi',
        gender: 'Male',
        phone: '0701234567',
        idNo: '40192837',
        dob: '12/07/2005',
        kcse: 'D Plain',
        admDate: '05/02/2026',
        guardianName: 'Mary Kipkemoi',
        guardianPhone: '0723889900',
        county: 'Kericho',
        term1Paid: 5000,
        term1Ref: 'QRT583920',
        term1Date: '05/02/2026'
      }
    ]
  },
  {
    sheetName: 'Information_Tech_DICT',
    courseCode: 'DICT',
    courseName: 'Diploma in Information Communication Technology (DICT)',
    school: 'School of Information Communication Technology (ICT)',
    level: 'Diploma',
    examBody: 'KNEC / TVET-CDACC',
    duration: '2 Years (3 Terms/Year)',
    termFee: 22000,
    termsCount: 3,
    sampleStudents: [
      {
        name: 'Collins Kipruto Yegon',
        gender: 'Male',
        phone: '0715678901',
        idNo: '37281940',
        dob: '05/12/2002',
        kcse: 'C-',
        admDate: '12/01/2026',
        guardianName: 'Ezekiel Yegon',
        guardianPhone: '0722445566',
        county: 'Kericho',
        term1Paid: 22000,
        term1Ref: 'QZA394810',
        term1Date: '14/01/2026',
        term2Paid: 12000,
        term2Ref: 'QTR839201',
        term2Date: '10/05/2026',
        term3Paid: 0,
        term3Ref: '',
        term3Date: ''
      }
    ]
  },
  {
    sheetName: 'Business_Management',
    courseCode: 'DBM',
    courseName: 'Diploma in Business Management',
    school: 'School of Business Studies',
    level: 'Diploma',
    examBody: 'KNEC',
    duration: '2 Years (3 Terms/Year)',
    termFee: 20000,
    termsCount: 3,
    sampleStudents: [
      {
        name: 'Beatrice Jelagat',
        gender: 'Female',
        phone: '0726789012',
        idNo: '36819203',
        dob: '28/01/2001',
        kcse: 'C-',
        admDate: '15/01/2026',
        guardianName: 'Samuel Langat',
        guardianPhone: '0720112244',
        county: 'Bomet',
        term1Paid: 20000,
        term1Ref: 'QYU948201',
        term1Date: '16/01/2026',
        term2Paid: 20000,
        term2Ref: 'QXC748392',
        term2Date: '12/05/2026',
        term3Paid: 10000,
        term3Ref: 'QOP483920',
        term3Date: '15/09/2026'
      }
    ]
  },
  {
    sheetName: 'Secretarial_Studies',
    courseCode: 'DSEC',
    courseName: 'Diploma in Secretarial Studies',
    school: 'School of Business Studies',
    level: 'Diploma',
    examBody: 'KNEC',
    duration: '2 Years (3 Terms/Year)',
    termFee: 20000,
    termsCount: 3,
    sampleStudents: [
      {
        name: 'Gladys Cherono',
        gender: 'Female',
        phone: '0734567890',
        idNo: '35918273',
        dob: '15/06/2000',
        kcse: 'C-',
        admDate: '14/01/2026',
        guardianName: 'Paul Cherono',
        guardianPhone: '0721445588',
        county: 'Kericho',
        term1Paid: 20000,
        term1Ref: 'QBN384910',
        term1Date: '15/01/2026',
        term2Paid: 15000,
        term2Ref: 'QKL938472',
        term2Date: '18/05/2026',
        term3Paid: 0,
        term3Ref: '',
        term3Date: ''
      }
    ]
  },
  {
    sheetName: 'Accounting_CPA',
    courseCode: 'CPA',
    courseName: 'Certified Public Accountants (CPA Foundation/Intermediate)',
    school: 'School of Business Studies',
    level: 'Professional Qualification',
    examBody: 'KASNEB',
    duration: '6 Months per Part',
    termFee: 18000,
    termsCount: 2,
    sampleStudents: [
      {
        name: 'Geoffrey Kipngetich',
        gender: 'Male',
        phone: '0741234567',
        idNo: '34829104',
        dob: '10/10/1999',
        kcse: 'C+',
        admDate: '10/01/2026',
        guardianName: 'Self Sponsored',
        guardianPhone: '0741234567',
        county: 'Kericho',
        term1Paid: 18000,
        term1Ref: 'QER938402',
        term1Date: '11/01/2026',
        term2Paid: 18000,
        term2Ref: 'QVM849301',
        term2Date: '04/05/2026'
      }
    ]
  },
  {
    sheetName: 'Hospitality_Catering',
    courseCode: 'DCAT',
    courseName: 'Diploma in Catering and Accommodation Management',
    school: 'School of Hospitality and Institutional Management',
    level: 'Diploma',
    examBody: 'KNEC',
    duration: '2 Years (3 Terms/Year)',
    termFee: 22000,
    termsCount: 3,
    sampleStudents: [
      {
        name: 'Jackline Chepngetich',
        gender: 'Female',
        phone: '0752345678',
        idNo: '37482910',
        dob: '22/04/2003',
        kcse: 'C-',
        admDate: '15/01/2026',
        guardianName: 'Eunice Chepngetich',
        guardianPhone: '0722883344',
        county: 'Kericho',
        term1Paid: 22000,
        term1Ref: 'QHJ839201',
        term1Date: '16/01/2026',
        term2Paid: 10000,
        term2Ref: 'QWE483920',
        term2Date: '14/05/2026',
        term3Paid: 0,
        term3Ref: '',
        term3Date: ''
      }
    ]
  },
  {
    sheetName: 'Community_Health',
    courseCode: 'DCHD',
    courseName: 'Diploma in Community Health and Development',
    school: 'School of Health and Social Sciences',
    level: 'Diploma',
    examBody: 'KNEC / TVET-CDACC',
    duration: '2 Years (3 Terms/Year)',
    termFee: 26000,
    termsCount: 3,
    sampleStudents: [
      {
        name: 'Emmanuel Kipkoech',
        gender: 'Male',
        phone: '0763456789',
        idNo: '38192048',
        dob: '14/08/2002',
        kcse: 'C-',
        admDate: '12/01/2026',
        guardianName: 'David Koech',
        guardianPhone: '0723112233',
        county: 'Bomet',
        term1Paid: 26000,
        term1Ref: 'QTY493820',
        term1Date: '14/01/2026',
        term2Paid: 15000,
        term2Ref: 'QZX839201',
        term2Date: '10/05/2026',
        term3Paid: 0,
        term3Ref: '',
        term3Date: ''
      }
    ]
  },
  {
    sheetName: 'General_Course_Template',
    courseCode: 'GEN',
    courseName: 'Other Accredited Certificate / Diploma Course',
    school: 'Eastport International College',
    level: 'Certificate / Diploma',
    examBody: 'KNEC / CDACC / TVETA',
    duration: '1-2 Years',
    termFee: 22000,
    termsCount: 3,
    sampleStudents: []
  }
];

export function buildMasterWorkbook(): xlsx.WorkBook {
  const wb = xlsx.utils.book_new();

  // ---------------------------------------------------------------------------
  // 1. INSTRUCTIONS & COLUMN GUIDE SHEET
  // ---------------------------------------------------------------------------
  const guideRows = [
    ['🏛️ EASTPORT INTERNATIONAL COLLEGE — MASTER COURSE INTAKE & FINANCIAL LEDGER TEMPLATE'],
    ['TVETA Accredited Institution | Registration: TVETA/REG/COLLEGE/00341 | Kericho CBD Campus, Chai Plaza 2nd Floor'],
    [''],
    ['📋 INSTRUCTIONS FOR FILLING THIS WORKBOOK:'],
    ['1. Each Course has its own dedicated Tab/Sheet (e.g. Phlebotomy, CNA, Perioperative Theatre, Computer Packages, etc.).'],
    ['2. Enter all students enrolled in that course in the corresponding course sheet.'],
    ['3. ADMISSION NUMBERS: You do NOT have to invent or type admission numbers! If left blank, the ERP will automatically generate the official TVETA sequential admission number (e.g. EITC/PHLEB/001/026).'],
    ['   If a student already has an assigned historical admission number (e.g. EITC/042/025), you can type it in Column A, and the ERP will preserve it.'],
    ['4. ACADEMIC YEARS & TERMS: Specify the Academic Year (e.g. 2026 or 2025) and fill in payments for Term 1, Term 2, and Term 3 as applicable.'],
    ['5. DATES: All dates MUST follow the Day/Month/Year standard: DD/MM/YYYY (e.g. 15/01/2026).'],
    ['6. PAYMENT TABULATION: For each term paid, enter the Amount Paid (KES), the official Receipt Number / M-Pesa Transaction Code, and the Payment Date.'],
    ['7. AUTOMATIC FORMULAS: Columns for Term Balances, Cumulative Invoiced, Cumulative Paid, and Total Balance contain automatic Excel formulas.'],
    ['8. When finished, save this workbook and upload it via the ERP Admin Portal or run the automated ingestion script.'],
    [''],
    ['COLUMN DICTIONARY & FIELD SPECIFICATIONS:'],
    ['Col', 'Field Header', 'Required?', 'Description & Allowed Values', 'Example'],
    ['A', 'Admission No (Optional)', 'No', 'Leave BLANK for ERP auto-generation, or enter existing number', 'EITC/PHLEB/001/026 (or blank)'],
    ['B', 'Academic Year', 'Yes', 'The calendar academic year of study', '2026'],
    ['C', 'Intake Term', 'No', 'Term when student joined: Term 1 (Jan), Term 2 (May), Term 3 (Sep)', 'Term 1 (January)'],
    ['D', 'Admission Date', 'No', 'Date of admission in DD/MM/YYYY format', '15/01/2026'],
    ['E', 'Full Name', 'YES', 'Official student names (Surname Firstname Other)', 'Faith Chepkemoi Langat'],
    ['F', 'Gender', 'No', 'Male or Female', 'Female'],
    ['G', 'Student Phone Number', 'YES', 'Active mobile number (used for SMS OTP and student portal login)', '0712345678'],
    ['H', 'National ID / Birth Cert', 'No', 'Government identification number', '38492011'],
    ['I', 'Date of Birth', 'No', 'Date of birth in DD/MM/YYYY format', '14/05/2004'],
    ['J', 'KCSE / Entry Grade', 'No', 'Mean grade on admission (e.g. C-, D+, KCPE)', 'C-'],
    ['K', 'Study Mode', 'No', 'Regular / Full-time, Part-time / Evening, Weekend, Distance', 'Regular / Full-time'],
    ['L', 'County of Residence', 'No', 'Home county (e.g. Kericho, Bomet, Nakuru, Kisumu)', 'Kericho'],
    ['M', 'Hostel Required?', 'No', 'Yes or No', 'No'],
    ['N', 'Guardian / Sponsor Name', 'No', 'Parent or guardian full name', 'Peter Langat'],
    ['O', 'Guardian Phone Number', 'No', 'Parent or sponsor active telephone number', '0722112233'],
    ['P', 'Relationship', 'No', 'Parent, Guardian, Self, Sponsor, Employer', 'Parent'],
    ['Q', 'Term 1 Fee Invoiced (KES)', 'Yes', 'Term 1 tuition and mandatory fees (defaults to course standard)', '25000'],
    ['R', 'Term 1 Amount Paid (KES)', 'Yes', 'Total fees paid towards Term 1', '20000'],
    ['S', 'Term 1 Receipt / M-Pesa Ref', 'No', 'Official receipt number or M-Pesa code for Term 1 payment', 'QGH784129'],
    ['T', 'Term 1 Payment Date', 'No', 'Date of Term 1 payment in DD/MM/YYYY format', '18/01/2026'],
    ['U', 'Term 1 Payment Method', 'No', 'M-Pesa, NCBA Bank (888880), Cash, Cheque', 'M-Pesa'],
    ['V', 'Term 1 Balance (KES)', 'Calc', 'Excel formula: [Term 1 Invoiced] - [Term 1 Paid]', '=Q{row}-R{row}'],
    ['W', 'Term 2 Fee Invoiced (KES)', 'No', 'Term 2 tuition and fees (enter 0 if 1-term course)', '25000'],
    ['X', 'Term 2 Amount Paid (KES)', 'No', 'Total fees paid towards Term 2', '15000'],
    ['Y', 'Term 2 Receipt / M-Pesa Ref', 'No', 'Receipt number or M-Pesa code for Term 2 payment', 'QEF493821'],
    ['Z', 'Term 2 Payment Date', 'No', 'Date of Term 2 payment in DD/MM/YYYY format', '08/05/2026'],
    ['AA', 'Term 2 Payment Method', 'No', 'M-Pesa, NCBA Bank (888880), Cash, Cheque', 'M-Pesa'],
    ['AB', 'Term 2 Balance (KES)', 'Calc', 'Excel formula: [Term 2 Invoiced] - [Term 2 Paid]', '=W{row}-X{row}'],
    ['AC', 'Term 3 Fee Invoiced (KES)', 'No', 'Term 3 tuition and fees (enter 0 if not yet reached or 1-2 term course)', '25000'],
    ['AD', 'Term 3 Amount Paid (KES)', 'No', 'Total fees paid towards Term 3', '0'],
    ['AE', 'Term 3 Receipt / M-Pesa Ref', 'No', 'Receipt number or M-Pesa code for Term 3 payment', ''],
    ['AF', 'Term 3 Payment Date', 'No', 'Date of Term 3 payment in DD/MM/YYYY format', ''],
    ['AG', 'Term 3 Payment Method', 'No', 'M-Pesa, NCBA Bank (888880), Cash, Cheque', ''],
    ['AH', 'Term 3 Balance (KES)', 'Calc', 'Excel formula: [Term 3 Invoiced] - [Term 3 Paid]', '=AC{row}-AD{row}'],
    ['AI', 'Cumulative Total Invoiced', 'Calc', 'Excel formula: Total invoiced across all 3 terms', '=Q{row}+W{row}+AC{row}'],
    ['AJ', 'Cumulative Total Paid', 'Calc', 'Excel formula: Total paid across all 3 terms', '=R{row}+X{row}+AD{row}'],
    ['AK', 'Total Outstanding Balance', 'Calc', 'Excel formula: Net remaining balance', '=AI{row}-AJ{row}'],
    ['AL', 'Exam Clearance Status', 'Calc', 'Excel formula: CLEARED if balance <= 0, else BALANCE PENDING', '=IF(AK{row}<=0,"CLEARED","BALANCE PENDING")']
  ];

  const guideWs = xlsx.utils.aoa_to_sheet(guideRows);
  guideWs['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 12 },
    { wch: 65 },
    { wch: 30 }
  ];
  xlsx.utils.book_append_sheet(wb, guideWs, 'Instructions & Guide');

  // ---------------------------------------------------------------------------
  // 2. COURSE-BY-COURSE SHEETS
  // ---------------------------------------------------------------------------
  const headers = [
    'Admission No (Optional)',
    'Academic Year',
    'Intake Term',
    'Admission Date (DD/MM/YYYY)',
    'Full Name',
    'Gender',
    'Student Phone Number',
    'National ID / Birth Cert',
    'Date of Birth (DD/MM/YYYY)',
    'KCSE / Entry Grade',
    'Study Mode',
    'County of Residence',
    'Hostel Required?',
    'Guardian / Sponsor Name',
    'Guardian Phone Number',
    'Relationship',
    'Term 1 Fee Invoiced (KES)',
    'Term 1 Amount Paid (KES)',
    'Term 1 Receipt / M-Pesa Ref',
    'Term 1 Payment Date (DD/MM/YYYY)',
    'Term 1 Payment Method',
    'Term 1 Balance (KES)',
    'Term 2 Fee Invoiced (KES)',
    'Term 2 Amount Paid (KES)',
    'Term 2 Receipt / M-Pesa Ref',
    'Term 2 Payment Date (DD/MM/YYYY)',
    'Term 2 Payment Method',
    'Term 2 Balance (KES)',
    'Term 3 Fee Invoiced (KES)',
    'Term 3 Amount Paid (KES)',
    'Term 3 Receipt / M-Pesa Ref',
    'Term 3 Payment Date (DD/MM/YYYY)',
    'Term 3 Payment Method',
    'Term 3 Balance (KES)',
    'Cumulative Total Invoiced (KES)',
    'Cumulative Total Paid (KES)',
    'Total Outstanding Balance (KES)',
    'Exam Clearance Status'
  ];

  for (const cfg of COURSES_CONFIG) {
    const sheetData: any[][] = [];

    // Header metadata banner
    sheetData.push([`COURSE: ${cfg.courseName} (${cfg.courseCode})`]);
    sheetData.push([`DEPARTMENT: ${cfg.school} | LEVEL: ${cfg.level} | EXAM BODY: ${cfg.examBody} | DURATION: ${cfg.duration}`]);
    sheetData.push([`STANDARD TERMLY TUITION: KES ${cfg.termFee.toLocaleString()} | NOTE: Leave Admission No blank for ERP auto-generation.`]);
    sheetData.push([]); // Blank separator row
    sheetData.push(headers); // Row 5 is header row (Excel index 5, 1-based)

    // Add sample or placeholder rows
    const studentsToRender = cfg.sampleStudents.length > 0 ? cfg.sampleStudents : [
      {
        name: 'Sample Learner Name',
        gender: 'Female',
        phone: '0712000000',
        idNo: '39000000',
        dob: '01/01/2004',
        kcse: 'C-',
        admDate: '15/01/2026',
        guardianName: 'Sample Parent',
        guardianPhone: '0722000000',
        county: 'Kericho',
        term1Paid: cfg.termFee,
        term1Ref: 'MPESA-REF-SAMPLE',
        term1Date: '15/01/2026'
      }
    ];

    let rowNum = 6;
    for (const st of studentsToRender) {
      const term1Invoiced = cfg.termFee;
      const term1Paid = st.term1Paid ?? 0;
      const term1Ref = st.term1Ref ?? '';
      const term1Date = st.term1Date ?? '';
      const term1Method = term1Paid > 0 ? 'M-Pesa' : '';

      const term2Invoiced = cfg.termsCount >= 2 ? cfg.termFee : 0;
      const term2Paid = st.term2Paid ?? 0;
      const term2Ref = st.term2Ref ?? '';
      const term2Date = st.term2Date ?? '';
      const term2Method = term2Paid > 0 ? 'M-Pesa' : '';

      const term3Invoiced = cfg.termsCount >= 3 ? cfg.termFee : 0;
      const term3Paid = st.term3Paid ?? 0;
      const term3Ref = st.term3Ref ?? '';
      const term3Date = st.term3Date ?? '';
      const term3Method = term3Paid > 0 ? 'M-Pesa' : '';

      const row = [
        '', // A: Admission No (Blank for ERP auto-generation)
        2026, // B: Academic Year
        'Term 1 (January)', // C: Intake Term
        st.admDate || '15/01/2026', // D: Admission Date
        st.name, // E: Full Name
        st.gender || 'Female', // F: Gender
        st.phone || '', // G: Phone
        st.idNo || '', // H: National ID
        st.dob || '01/01/2004', // I: DOB
        st.kcse || 'C-', // J: Entry Grade
        'Regular / Full-time', // K: Study Mode
        st.county || 'Kericho', // L: County
        'No', // M: Hostel Required
        st.guardianName || '', // N: Guardian Name
        st.guardianPhone || '', // O: Guardian Phone
        'Parent', // P: Relationship
        term1Invoiced, // Q: Term 1 Invoiced
        term1Paid, // R: Term 1 Paid
        term1Ref, // S: Term 1 Ref
        term1Date, // T: Term 1 Date
        term1Method, // U: Term 1 Method
        { f: `Q${rowNum}-R${rowNum}` }, // V: Term 1 Balance
        term2Invoiced, // W: Term 2 Invoiced
        term2Paid, // X: Term 2 Paid
        term2Ref, // Y: Term 2 Ref
        term2Date, // Z: Term 2 Date
        term2Method, // AA: Term 2 Method
        { f: `W${rowNum}-X${rowNum}` }, // AB: Term 2 Balance
        term3Invoiced, // AC: Term 3 Invoiced
        term3Paid, // AD: Term 3 Paid
        term3Ref, // AE: Term 3 Ref
        term3Date, // AF: Term 3 Date
        term3Method, // AG: Term 3 Method
        { f: `AC${rowNum}-AD${rowNum}` }, // AH: Term 3 Balance
        { f: `Q${rowNum}+W${rowNum}+AC${rowNum}` }, // AI: Cumulative Total Invoiced
        { f: `R${rowNum}+X${rowNum}+AD${rowNum}` }, // AJ: Cumulative Total Paid
        { f: `AI${rowNum}-AJ${rowNum}` }, // AK: Total Outstanding Balance
        { f: `IF(AK${rowNum}<=0,"CLEARED","BALANCE PENDING")` } // AL: Exam Clearance Status
      ];

      sheetData.push(row);
      rowNum++;
    }

    // Add 10 blank formatted template rows for easy data entry
    for (let i = 0; i < 10; i++) {
      const term1Invoiced = cfg.termFee;
      const term2Invoiced = cfg.termsCount >= 2 ? cfg.termFee : 0;
      const term3Invoiced = cfg.termsCount >= 3 ? cfg.termFee : 0;

      const blankRow = [
        '', // A: Admission No (leave blank for ERP auto-generation)
        2026, // B: Academic Year
        'Term 1 (January)', // C: Intake Term
        '15/01/2026', // D: Admission Date
        '', // E: Full Name
        'Female', // F: Gender
        '', // G: Student Phone
        '', // H: National ID
        '', // I: Date of Birth
        'C-', // J: Entry Grade
        'Regular / Full-time', // K: Study Mode
        'Kericho', // L: County
        'No', // M: Hostel Required
        '', // N: Guardian Name
        '', // O: Guardian Phone
        'Parent', // P: Relationship
        term1Invoiced, // Q: Term 1 Invoiced
        0, // R: Term 1 Paid
        '', // S: Term 1 Ref
        '', // T: Term 1 Date
        'M-Pesa', // U: Term 1 Method
        { f: `Q${rowNum}-R${rowNum}` }, // V: Term 1 Balance
        term2Invoiced, // W: Term 2 Invoiced
        0, // X: Term 2 Paid
        '', // Y: Term 2 Ref
        '', // Z: Term 2 Date
        'M-Pesa', // AA: Term 2 Method
        { f: `W${rowNum}-X${rowNum}` }, // AB: Term 2 Balance
        term3Invoiced, // AC: Term 3 Invoiced
        0, // AD: Term 3 Paid
        '', // AE: Term 3 Ref
        '', // AF: Term 3 Date
        'M-Pesa', // AG: Term 3 Method
        { f: `AC${rowNum}-AD${rowNum}` }, // AH: Term 3 Balance
        { f: `Q${rowNum}+W${rowNum}+AC${rowNum}` }, // AI: Cumulative Total Invoiced
        { f: `R${rowNum}+X${rowNum}+AD${rowNum}` }, // AJ: Cumulative Total Paid
        { f: `AI${rowNum}-AJ${rowNum}` }, // AK: Total Outstanding Balance
        { f: `IF(AK${rowNum}<=0,"CLEARED","BALANCE PENDING")` } // AL: Exam Clearance Status
      ];

      sheetData.push(blankRow);
      rowNum++;
    }

    const ws = xlsx.utils.aoa_to_sheet(sheetData);

    // Set column widths
    ws['!cols'] = [
      { wch: 24 }, // A: Admission No
      { wch: 14 }, // B: Academic Year
      { wch: 18 }, // C: Intake Term
      { wch: 22 }, // D: Admission Date
      { wch: 28 }, // E: Full Name
      { wch: 10 }, // F: Gender
      { wch: 20 }, // G: Student Phone
      { wch: 18 }, // H: National ID
      { wch: 20 }, // I: Date of Birth
      { wch: 16 }, // J: Entry Grade
      { wch: 20 }, // K: Study Mode
      { wch: 16 }, // L: County
      { wch: 16 }, // M: Hostel Required
      { wch: 24 }, // N: Guardian Name
      { wch: 20 }, // O: Guardian Phone
      { wch: 14 }, // P: Relationship
      { wch: 20 }, // Q: Term 1 Invoiced
      { wch: 18 }, // R: Term 1 Paid
      { wch: 22 }, // S: Term 1 Ref
      { wch: 22 }, // T: Term 1 Date
      { wch: 18 }, // U: Term 1 Method
      { wch: 18 }, // V: Term 1 Balance
      { wch: 20 }, // W: Term 2 Invoiced
      { wch: 18 }, // X: Term 2 Paid
      { wch: 22 }, // Y: Term 2 Ref
      { wch: 22 }, // Z: Term 2 Date
      { wch: 18 }, // AA: Term 2 Method
      { wch: 18 }, // AB: Term 2 Balance
      { wch: 20 }, // AC: Term 3 Invoiced
      { wch: 18 }, // AD: Term 3 Paid
      { wch: 22 }, // AE: Term 3 Ref
      { wch: 22 }, // AF: Term 3 Date
      { wch: 18 }, // AG: Term 3 Method
      { wch: 18 }, // AH: Term 3 Balance
      { wch: 24 }, // AI: Cumulative Invoiced
      { wch: 22 }, // AJ: Cumulative Paid
      { wch: 24 }, // AK: Total Balance
      { wch: 22 }  // AL: Exam Clearance
    ];

    xlsx.utils.book_append_sheet(wb, ws, cfg.sheetName.slice(0, 31)); // Max sheet name length in Excel is 31
  }

  return wb;
}

// Generate the workbook and save to project root
const outputPath = path.resolve(process.cwd(), 'Eastport_Master_Course_Intake_2026.xlsx');
const wb = buildMasterWorkbook();
xlsx.writeFile(wb, outputPath);
console.log(`✅ Master Course Intake Workbook generated successfully at: ${outputPath}`);
console.log(`   Total Sheets: ${wb.SheetNames.length}`);
wb.SheetNames.forEach((name, idx) => console.log(`   ${idx + 1}. [${name}]`));
