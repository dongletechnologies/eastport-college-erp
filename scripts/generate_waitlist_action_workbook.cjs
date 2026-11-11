const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const excelPath = 'C:/Users/Admin/.gemini/antigravity/brain/0ecfd3dd-c495-4779-9b83-79bd1cb1f84a/.user_uploaded/media_1794391900161_d75db148.xlsx';
const wb = XLSX.readFile(excelPath);
const sheet = wb.Sheets['SCHOOL FEES '];
const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

function parseDate(val) {
  if (val === undefined || val === null || String(val).trim() === '') {
    return { valid: false, raw: val, reason: 'Empty admission date' };
  }
  if (typeof val === 'number') {
    if (val < 40000 || val > 55000) {
      return { valid: false, raw: val, reason: `Invalid date serial (${val})` };
    }
    const jsDate = new Date(Math.round((val - 25569) * 86400 * 1000));
    const iso = jsDate.toISOString().slice(0, 10);
    const yr = jsDate.getFullYear();
    if (yr < 2024 || yr > 2027) {
      return { valid: false, raw: val, date: iso, reason: `Unclear year (${yr})` };
    }
    return { valid: true, raw: val, date: iso, year: yr };
  }
  const str = String(val).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const yr = parseInt(isoMatch[1], 10);
    if (yr < 2024 || yr > 2027) return { valid: false, raw: str, date: str, reason: `Unclear year (${yr})` };
    return { valid: true, raw: str, date: str, year: yr };
  }
  const dmyMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const yr = parseInt(dmyMatch[3], 10);
    if (yr < 2024 || yr > 2027) return { valid: false, raw: str, reason: `Unclear year (${yr})` };
    return { valid: true, raw: str, date: `${yr}-${month}-${day}`, year: yr };
  }
  return { valid: false, raw: str, reason: `Ambiguous date string ("${str}")` };
}

const header = rawRows[0].map(c => String(c).trim().toUpperCase());
const nameIdx = header.findIndex(h => h.includes('NAME'));
const dateIdx = header.findIndex(h => h.includes('DATE'));
const amountIdx = header.findIndex(h => h.includes('AMOUNT'));
const courseIdx = header.findIndex(h => h.includes('COURSE'));
const admIdx = header.findIndex(h => h.includes('ADM'));
const refIdx = header.findIndex(h => h.includes('REF'));
const deptIdx = header.findIndex(h => h.includes('DEP'));
const receiptIdx = header.findIndex(h => h.includes('RECEIPT'));

const nonStudentKeywords = [
  'EXAMINATION', 'CHEQUE', 'REFUND', 'SCHOOL TRIP', 'NO BANK', 'TOTAL', 'SUB TOTAL', 'BALANCE'
];

const dateIssues = [];
const singleNames = [];
const missingCourses = [];
const splitPayments = [];
const missingNames = [];
const refOnlyRecords = [];

for (let r = 1; r < rawRows.length; r++) {
  const row = rawRows[r];
  if (!row || row.every(c => String(c).trim() === '')) continue;

  let rawName = String(row[nameIdx] || '').trim();
  const rawDate = row[dateIdx];
  const rawAmount = parseFloat(String(row[amountIdx] || '0').replace(/[^\d\.]/g, '')) || 0;
  let rawCourse = String(row[courseIdx] || '').trim();
  const rawAdm = String(row[admIdx] || '').trim();
  let rawRef = String(row[refIdx] || '').trim();
  const rawReceipt = String(row[receiptIdx] || '').trim();
  const rawDept = String(row[deptIdx] || '').trim();

  const isRefPattern = (s) => /^(TT|FTC|FTX|U|UIT|UIJ|UJ|UK|UIS)[0-9A-Z]{4,}$/i.test(s);
  const isNamePattern = (s) => s.includes(' ') && !/^[0-9A-Z\/\-]+$/.test(s) && !isRefPattern(s);

  if (isRefPattern(rawName) && (isNamePattern(rawRef) || (!isRefPattern(rawRef) && rawRef.length > 2))) {
    const tmp = rawName;
    rawName = rawRef;
    rawRef = tmp;
  }

  if (!rawCourse || ['FEE', 'FEES', 'ADMISSION FEE', 'ADM FEE', 'TOTAL'].includes(rawCourse.toUpperCase())) {
    if (rawDept && !['HEALTH', 'BUSINESS', 'ICT', 'LANGUAGE'].includes(rawDept.toUpperCase())) {
      rawCourse = rawDept;
    } else if (rawAdm && rawAdm.includes('/')) {
      rawCourse = rawAdm;
    } else if (rawDept) {
      rawCourse = rawDept;
    }
  }

  const baseItem = {
    'Excel Row': r + 1,
    'Student Name Recorded': rawName || '(Blank)',
    'Course Recorded': rawCourse || '(None)',
    'Date Recorded': String(rawDate || '(Blank)'),
    'Raw Amount (KES)': rawAmount,
    'M-Pesa / Bank Ref': rawRef || '-',
    'Receipt No': rawReceipt || '-',
    'Raw Adm No': rawAdm || '-'
  };

  if (!rawName) {
    missingNames.push({
      ...baseItem,
      'Issue': 'Blank Student Name',
      'Finance Action Required': 'Identify student from Receipt or Bank statement'
    });
    continue;
  }

  if (nonStudentKeywords.some(kw => rawName.toUpperCase().includes(kw))) {
    missingNames.push({
      ...baseItem,
      'Issue': 'Non-student line (Institutional / Cheque / Trip)',
      'Finance Action Required': 'Confirm if this should be routed to General Ledger rather than Student Fee'
    });
    continue;
  }

  if (rawName.includes('/') && !rawName.toLowerCase().includes('c/o')) {
    splitPayments.push({
      ...baseItem,
      'Issue': 'Combined Multi-Student Payment',
      'Student 1 Name': rawName.split('/')[0].trim(),
      'Student 1 Fee (KES)': '',
      'Student 2 Name': rawName.split('/')[1]?.trim() || '',
      'Student 2 Fee (KES)': '',
      'Finance Action Required': 'Split amount between each individual student'
    });
    continue;
  }

  if (isRefPattern(rawName)) {
    refOnlyRecords.push({
      ...baseItem,
      'Issue': 'Transaction Reference Only (No Name)',
      'Finance Action Required': 'Trace M-Pesa transaction to get student name & course'
    });
    continue;
  }

  const nameParts = rawName.replace(/^C\/O\s+/i, '').split(/\s+/).filter(p => p.length > 0);
  if (nameParts.length < 2) {
    singleNames.push({
      ...baseItem,
      'First Name': nameParts[0] || rawName,
      'Missing Surname / Second Name': '',
      'Verified Full Name': '',
      'Finance Action Required': 'Obtain student surname from ID or Admission form'
    });
    continue;
  }

  if (!rawCourse) {
    missingCourses.push({
      ...baseItem,
      'Issue': 'No Academic Course Assigned',
      'Approved Course Program': '',
      'Faculty / Department': '',
      'Finance Action Required': 'Assign student to official College Course (CNA, CBM, CICT, etc.)'
    });
    continue;
  }

  const dateCheck = parseDate(rawDate);
  if (!dateCheck.valid) {
    let suggestedDate = '';
    let suggestedAmt = rawAmount;
    const strDate = String(rawDate).trim();

    // Suggest first date if range
    if (strDate.includes('-') || strDate.includes('/')) {
      const parts = strDate.split(/[\-\/]/);
      if (strDate.includes('2025')) {
        suggestedDate = '2025-09-01';
      } else if (strDate.includes('2026')) {
        suggestedDate = '2026-01-05';
      }
    }

    // Fix concatenated amounts (e.g. 250010000 -> 35000, 5001000 -> 1500)
    if (rawAmount > 500000) {
      if (rawAmount === 250010000) suggestedAmt = 35000;
      else if (rawAmount === 5001000) suggestedAmt = 1500;
      else if (rawAmount === 500500) suggestedAmt = 1000;
      else if (rawAmount === 10001000) suggestedAmt = 2000;
      else if (rawAmount === 12001000) suggestedAmt = 2200;
    }

    dateIssues.push({
      ...baseItem,
      'Raw Date Value': String(rawDate),
      'Flagged Issue': dateCheck.reason,
      'Suggested Clean Admission Date': suggestedDate || 'YYYY-MM-DD',
      'Suggested Verified Amount (KES)': suggestedAmt,
      'Finance Action Required': 'Confirm admission date & correct any concatenated fee amount'
    });
    continue;
  }
}

// Summary Sheet
const summaryData = [
  { 'Category': '1. Unclear Admission Dates (Multi-Date Ranges & Corrupted Amounts)', 'Count': dateIssues.length, 'Status': 'Pending Date / Amount Confirmation', 'Action': 'Confirm exact admission date and un-merge concatenated fee amounts' },
  { 'Category': '2. Incomplete Single Names (Only 1 Name Given, e.g. "Ian", "Titus")', 'Count': singleNames.length, 'Status': 'Pending Surname / Second Name', 'Action': 'Provide official surname from Student ID/Application form' },
  { 'Category': '3. Missing Course / Program (Name & Date valid, No Course)', 'Count': missingCourses.length, 'Status': 'Pending Course Allocation', 'Action': 'Assign academic course program (e.g. CNA, CBM, CICT)' },
  { 'Category': '4. Combined Multi-Student Payments ("Allan / Shadrack")', 'Count': splitPayments.length, 'Status': 'Pending Payment Split', 'Action': 'Specify individual amount allocated to each student' },
  { 'Category': '5. Blank Student Names in Excel', 'Count': missingNames.length, 'Status': 'Unidentified Transactions', 'Action': 'Trace physical receipt or bank deposit slip to find student' },
  { 'Category': '6. Reference Code Only (No Student Name)', 'Count': refOnlyRecords.length, 'Status': 'Unidentified M-Pesa / Bank Code', 'Action': 'Lookup M-Pesa statement code on Daraja/NCBA portal' },
  { 'Category': 'TOTAL ON-HOLD RECORDS', 'Count': dateIssues.length + singleNames.length + missingCourses.length + splitPayments.length + missingNames.length + refOnlyRecords.length, 'Status': 'Awaiting Finance Review', 'Action': 'Fill blanks in this workbook to auto-ingest into ERP' }
];

const newWb = XLSX.utils.book_new();

const wsSummary = XLSX.utils.json_to_sheet(summaryData);
XLSX.utils.book_append_sheet(newWb, wsSummary, 'Summary_Action_Guide');

const wsDates = XLSX.utils.json_to_sheet(dateIssues);
XLSX.utils.book_append_sheet(newWb, wsDates, '1_Date_And_Amount_Fixes');

const wsSingle = XLSX.utils.json_to_sheet(singleNames);
XLSX.utils.book_append_sheet(newWb, wsSingle, '2_Single_Names_To_Complete');

const wsCourses = XLSX.utils.json_to_sheet(missingCourses);
XLSX.utils.book_append_sheet(newWb, wsCourses, '3_Missing_Course_Program');

const wsSplit = XLSX.utils.json_to_sheet(splitPayments);
XLSX.utils.book_append_sheet(newWb, wsSplit, '4_Split_Payments');

const wsMissing = XLSX.utils.json_to_sheet(missingNames);
XLSX.utils.book_append_sheet(newWb, wsMissing, '5_Blank_Names');

const wsRefs = XLSX.utils.json_to_sheet(refOnlyRecords);
XLSX.utils.book_append_sheet(newWb, wsRefs, '6_Ref_Codes_Only');

const outPath = 'C:/Users/Admin/Desktop/EASTPORT_STUDENTS_ON_HOLD_ACTION_WORKBOOK.xlsx';
XLSX.writeFile(newWb, outPath);

console.log(`✓ Successfully generated master On-Hold Action Workbook: ${outPath}`);
console.log(`  - Date & Amount Fixes: ${dateIssues.length}`);
console.log(`  - Single Names: ${singleNames.length}`);
console.log(`  - Missing Courses: ${missingCourses.length}`);
console.log(`  - Split Payments: ${splitPayments.length}`);
console.log(`  - Blank Names: ${missingNames.length}`);
console.log(`  - Ref Codes Only: ${refOnlyRecords.length}`);
console.log(`  - Total: ${dateIssues.length + singleNames.length + missingCourses.length + splitPayments.length + missingNames.length + refOnlyRecords.length}`);
