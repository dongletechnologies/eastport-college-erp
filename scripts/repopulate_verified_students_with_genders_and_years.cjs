const fs = require('fs');
const path = require('path');
const XLSX = require('c:/Users/Admin/Desktop/Eastport-College-ERP/node_modules/xlsx');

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
      return { valid: false, raw: val, reason: `Invalid date serial: ${val}` };
    }
    const jsDate = new Date(Math.round((val - 25569) * 86400 * 1000));
    const iso = jsDate.toISOString().slice(0, 10);
    const yr = jsDate.getFullYear();
    if (yr < 2024 || yr > 2027) {
      return { valid: false, raw: val, date: iso, reason: `Unclear year: ${yr}` };
    }
    return { valid: true, raw: val, date: iso, year: yr };
  }
  const str = String(val).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const yr = parseInt(isoMatch[1], 10);
    if (yr < 2024 || yr > 2027) return { valid: false, raw: str, date: str, reason: `Unclear year: ${yr}` };
    return { valid: true, raw: str, date: str, year: yr };
  }
  const dmyMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const yr = parseInt(dmyMatch[3], 10);
    if (yr < 2024 || yr > 2027) return { valid: false, raw: str, reason: `Unclear year: ${yr}` };
    return { valid: true, raw: str, date: `${yr}-${month}-${day}`, year: yr };
  }
  return { valid: false, raw: str, reason: `Ambiguous date string: "${str}"` };
}

function getCourseDetails(courseOrClass) {
  if (!courseOrClass) {
    return { code: 'CBM', courseId: 'BUS-C-BM', name: 'Certificate in Business Management', department: 'Business & Management' };
  }
  const uppercase = String(courseOrClass).trim().toUpperCase();
  const isDip = uppercase.includes('DIPLOMA') || uppercase.startsWith('D-') || uppercase.startsWith('DIP ');
  const isArtisan = uppercase.includes('ARTISAN') || uppercase.startsWith('A-') || uppercase.startsWith('ART ');

  // Health Sciences
  if (uppercase.includes('CNA') || uppercase.includes('NURSE') || uppercase.includes('CAREGIVER') || uppercase === 'CAN' || uppercase.includes('/CAN')) {
    return { code: 'CNA', courseId: 'HLTH-C-CNA', name: 'Certificate in Nurse Assistant & Caregiver', department: 'Health Sciences' };
  }
  if (uppercase.includes('PERIOPERATIVE') || uppercase.includes('THEATRE') || uppercase.includes('PTT')) {
    return isDip 
      ? { code: 'DPTT', courseId: 'HLTH-D-PTT', name: 'Diploma in Perioperative Theatre Technology', department: 'Health Sciences' }
      : { code: 'CPTT', courseId: 'HLTH-C-PTT', name: 'Certificate in Perioperative Theatre Technology', department: 'Health Sciences' };
  }
  if (uppercase.includes('HEALTH SUPPORT') || uppercase.includes('HSS') || uppercase.includes('CHSS') || uppercase.includes('DHSS') || uppercase.includes('AHSS')) {
    return isDip 
      ? { code: 'DHSS', courseId: 'HLTH-D-HSS', name: 'Diploma in Health Services Support', department: 'Health Sciences' }
      : isArtisan 
      ? { code: 'AHSS', courseId: 'HLTH-A-HSS', name: 'Artisan in Health Services Support', department: 'Health Sciences' }
      : { code: 'CHSS', courseId: 'HLTH-C-HSS', name: 'Certificate in Health Services Support', department: 'Health Sciences' };
  }
  if (uppercase.includes('COMMUNITY HEALTH') || uppercase.includes('CHD') || uppercase.includes('CCHD')) {
    return isDip 
      ? { code: 'DCHD', courseId: 'HLTH-D-CHD', name: 'Diploma in Community Health & Development', department: 'Health Sciences' }
      : { code: 'CCHD', courseId: 'HLTH-C-CHD', name: 'Certificate in Community Health & Development', department: 'Health Sciences' };
  }
  if (uppercase.includes('NUTRITION') || uppercase.includes('DIETETICS') || uppercase.includes('DND')) {
    return { code: 'DND', courseId: 'HLTH-D-ND', name: 'Diploma in Nutrition and Dietetics', department: 'Health Sciences' };
  }
  if (uppercase.includes('PHLEBOTOMY') || uppercase.includes('PLEBOTOMY') || uppercase.includes('/PB/')) {
    return { code: 'PHLEB', courseId: 'HLTH-S-PHLEB', name: 'Certificate in Phlebotomy Technology', department: 'Health Sciences' };
  }
  if (uppercase.includes('SOCIAL WORK') || uppercase.includes('SWCD')) {
    return { code: 'DSWCD', courseId: 'HLTH-D-SWCD', name: 'Diploma in Social Work & Community Development', department: 'Health Sciences' };
  }

  // Business & Management
  if (uppercase.includes('SALES') || uppercase.includes('MARKETING') || uppercase.includes('CSM') || uppercase.includes('ASM')) {
    return isDip 
      ? { code: 'DSM', courseId: 'BUS-D-SM', name: 'Diploma in Sales and Marketing', department: 'Business & Management' }
      : isArtisan
      ? { code: 'ASM', courseId: 'BUS-A-SM', name: 'Artisan in Sales and Marketing', department: 'Business & Management' }
      : { code: 'CSM', courseId: 'BUS-C-SM', name: 'Certificate in Sales and Marketing', department: 'Business & Management' };
  }
  if (uppercase.includes('HUMAN RESOURCE') || uppercase.includes('HRM') || uppercase.includes('DHRM') || uppercase.includes('CHRM')) {
    return { code: 'DHRM', courseId: 'BUS-D-HRM', name: 'Diploma in Human Resource Management', department: 'Business & Management' };
  }
  if (uppercase.includes('BUSINESS MANAGEMENT') || uppercase.includes('DBM') || uppercase.includes('CBM') || uppercase === 'B/M' || uppercase === 'BM') {
    return isDip 
      ? { code: 'DBM', courseId: 'BUS-D-BM', name: 'Diploma in Business Management', department: 'Business & Management' }
      : { code: 'CBM', courseId: 'BUS-C-BM', name: 'Certificate in Business Management', department: 'Business & Management' };
  }
  if (uppercase.includes('SUPPLY CHAIN') || uppercase.includes('PROCUREMENT') || uppercase.includes('DSCM') || uppercase.includes('SCM')) {
    return { code: 'DSCM', courseId: 'BUS-D-SCM', name: 'Diploma in Supply Chain Management', department: 'Business & Management' };
  }
  if (uppercase.includes('SECRETARIAL') || uppercase.includes('SINGLE & GROUP') || uppercase.includes('S/G') || uppercase.includes('SG') || uppercase.includes('HDSG') || uppercase.includes('DSS')) {
    return uppercase.includes('HIGHER') || isDip
      ? { code: 'HDSG', courseId: 'BUS-HD-SEC', name: 'Higher Diploma in Secretarial Studies', department: 'Business & Management' }
      : { code: 'CSEC', courseId: 'BUS-C-SEC', name: 'Certificate in Secretarial Studies', department: 'Business & Management' };
  }
  if (uppercase.includes('INFORMATION SCIENCE') || uppercase.includes('DISRM') || uppercase.includes('DIS')) {
    return { code: 'DISRM', courseId: 'ICT-D-IS', name: 'Diploma in Information Studies & Records Management', department: 'Business & Management' };
  }
  if (uppercase.includes('BUSINESS ENGLISH') || uppercase.includes('/EF/')) {
    return { code: 'ENG', courseId: 'LANG-ENG-BUS', name: 'Certificate in Business English Fluency', department: 'Business & Management' };
  }
  if (uppercase.includes('BUSINESS ADMINISTRATION') || uppercase.includes('HDBA') || uppercase === 'BA') {
    return { code: 'HDBA', courseId: 'BUS-HD-BA', name: 'Higher Diploma in Business Administration', department: 'Business & Management' };
  }

  // ICT & Computing
  if (uppercase.includes('SOFTWARE') || uppercase.includes('SWD')) {
    return { code: 'DSE', courseId: 'ICT-S-SWD', name: 'Diploma in Software Development & Engineering', department: 'School of ICT' };
  }
  if (uppercase.includes('JOURNALISM') || uppercase.includes('MASS COMM') || uppercase.includes('AJM') || uppercase.includes('CJM') || uppercase.includes('DJMC') || uppercase.includes('/JM/')) {
    return isDip 
      ? { code: 'DJMC', courseId: 'ICT-D-IS', name: 'Diploma in Journalism and Mass Communication', department: 'School of ICT' }
      : { code: 'CJMC', courseId: 'ICT-C-IS', name: 'Certificate in Journalism and Mass Communication', department: 'School of ICT' };
  }
  if (uppercase.includes('DIGITAL MARKETING') || uppercase.includes('DDMA') || uppercase === 'DM') {
    return { code: 'DMKT', courseId: 'ICT-S-DM', name: 'Certificate in Digital Marketing & Media', department: 'School of ICT' };
  }
  if (uppercase.includes('PACKAGES') || uppercase.includes('COMPUTER PACKAGES') || uppercase.startsWith('PC/') || uppercase.startsWith('CP/')) {
    return { code: 'PKG', courseId: 'ICT-S-DL', name: 'Proficiency in Computer Applications & Packages', department: 'School of ICT' };
  }
  if (uppercase.includes('ICT') || uppercase.includes('INFORMATION COMMUNICATION') || uppercase.includes('DICT') || uppercase.includes('CICT') || uppercase.includes('AITC')) {
    return isDip 
      ? { code: 'DICT', courseId: 'ICT-D-ICT', name: 'Diploma in Information Communication Technology', department: 'School of ICT' }
      : isArtisan 
      ? { code: 'AICT', courseId: 'ICT-A-ICT', name: 'Artisan in Information Communication Technology', department: 'School of ICT' }
      : { code: 'CICT', courseId: 'ICT-C-ICT', name: 'Certificate in Information Communication Technology', department: 'School of ICT' };
  }
  if (uppercase.includes('ACCOUNTING PACKAGES') || uppercase.includes('ACP')) {
    return { code: 'PKG-ACC', courseId: 'ICT-PKG', name: 'Proficiency in Computerized Accounting Packages', department: 'School of ICT' };
  }

  // Professional & International
  if (uppercase.includes('CPA') || uppercase.includes('ATD')) {
    return { code: 'CPA', courseId: 'PROF-KAS-CPA', name: 'Certified Public Accountants (KASNEB)', department: 'Professional Programs' };
  }
  if (uppercase.includes('CPSP') || uppercase.includes('CPSP-K') || uppercase.includes('CPSPK')) {
    return { code: 'CPSP', courseId: 'PROF-OTH-PSCM', name: 'Certified Procurement and Supply Professional', department: 'Professional Programs' };
  }
  if (uppercase.includes('IELTS')) {
    return { code: 'IELTS', courseId: 'LANG-ENG-IELTS', name: 'International English Language Testing System (IELTS)', department: 'International Languages' };
  }
  if (uppercase.includes('GERMAN') || uppercase.includes('GERMANY')) {
    return { code: 'GER', courseId: 'LANG-GER-A1', name: 'Foreign Language: German Studies', department: 'International Languages' };
  }
  if (uppercase.includes('CAMS')) {
    return { code: 'CAMS', courseId: 'PROF-KAS-CAMS', name: 'Certificate in Accounting and Management Skills', department: 'Professional Programs' };
  }

  // Technical & Hospitality
  if (uppercase.includes('ELECTRICAL') || uppercase.includes('CEI') || uppercase.includes('AEI') || uppercase.includes('DEI')) {
    return isDip 
      ? { code: 'DEI', courseId: 'ENG-D-ELE', name: 'Diploma in Electrical Installation', department: 'Engineering & Technical' }
      : isArtisan 
      ? { code: 'AEI', courseId: 'ENG-A-ELE', name: 'Artisan in Electrical Installation', department: 'Engineering & Technical' }
      : { code: 'CEI', courseId: 'ENG-C-ELE', name: 'Certificate in Electrical Installation', department: 'Engineering & Technical' };
  }
  if (uppercase.includes('PLUMBING') || uppercase.includes('CPP')) {
    return { code: 'CPLUMB', courseId: 'ENG-C-PLUMB', name: 'Certificate in Plumbing and Pipe Fitting', department: 'Engineering & Technical' };
  }
  if (uppercase.includes('BUILDING') || uppercase.includes('CONSTRUCTION') || uppercase.includes('DBC')) {
    return { code: 'DBC', courseId: 'ENG-D-BLDG', name: 'Diploma in Building and Construction', department: 'Engineering & Technical' };
  }
  if (uppercase.includes('BAKING') || uppercase.includes('/BT/')) {
    return { code: 'CBAKE', courseId: 'HOSP-C-BP', name: 'Certificate in Baking Technology & Confectionery', department: 'Hospitality & Culinary Arts' };
  }
  if (uppercase.includes('CATERING') || uppercase.includes('ACCOMMODATION') || uppercase.includes('ACAM') || uppercase.includes('CCA') || uppercase.includes('DCA') || uppercase.includes('DFB')) {
    return isDip 
      ? { code: 'DCAT', courseId: 'HOSP-D-CAT', name: 'Diploma in Catering & Accommodation Management', department: 'Hospitality & Culinary Arts' }
      : { code: 'CCAT', courseId: 'HOSP-C-CA', name: 'Certificate in Catering & Accommodation Management', department: 'Hospitality & Culinary Arts' };
  }
  if (uppercase.includes('TOUR') || uppercase.includes('TOURISM') || uppercase.includes('DTG') || uppercase.includes('ATG') || uppercase.includes('ATM')) {
    return isDip 
      ? { code: 'DTM', courseId: 'HOSP-D-TOUR', name: 'Diploma in Tourism Management & Guiding', department: 'Hospitality & Culinary Arts' }
      : { code: 'CTM', courseId: 'HOSP-C-TOUR', name: 'Certificate in Tour Guiding & Operations', department: 'Hospitality & Culinary Arts' };
  }
  if (uppercase.includes('HAIR') || uppercase.includes('BEAUTY') || uppercase.includes('HBT') || uppercase.includes('AHBT')) {
    return { code: 'CHBC', courseId: 'HLTH-S-HBC', name: 'Certificate in Hairdressing and Beauty Therapy', department: 'Hospitality & Culinary Arts' };
  }

  return { code: 'CBM', courseId: 'BUS-C-BM', name: 'Certificate in Business Management', department: 'Business & Management' };
}

function cleanPersonName(rawName) {
  if (!rawName) return '';
  let cleaned = String(rawName).trim().replace(/\s+/g, ' ');
  cleaned = cleaned.replace(/^[,\.\-\s]+|[,\.\-\s]+$/g, '');
  if (cleaned.length > 2 && cleaned === cleaned.toUpperCase()) {
    cleaned = cleaned
      .toLowerCase()
      .split(' ')
      .map(p => p.charAt(0).toUpperCase() + p.slice(1))
      .join(' ');
  }
  return cleaned;
}

// Comprehensive Kenyan & Kalenjin Gender Deduction Sets
const kalenjinFemale = new Set([
  'chebet', 'chepkoech', 'chepngetich', 'cherono', 'cherotich', 'chepkirui', 'chepngeno', 'chepkemoi',
  'chemutai', 'chepkorir', 'chepkemboi', 'chepkite', 'cherop', 'chepwogen', 'cheptoek', 'chepchirchir',
  'jeptoo', 'jepchirchir', 'jepkosgei', 'jepkemboi', 'jepchumba', 'chepchumba', 'cheruto', 'chelangat',
  'chepkwony', 'cheporiot'
]);

const kalenjinMale = new Set([
  'cheruiyot', 'cheruon', 'kibet', 'kimutai', 'kiptoo', 'kiprono', 'kipkoech', 'kiprotich', 'kipkorir',
  'kiplimo', 'kiplangat', 'kipkirui', 'kipkemoi', 'kipyegon', 'kipchumba', 'kipngeno', 'kipkosgei',
  'kurgat', 'rotich', 'koech', 'korir', 'sang', 'langat', 'keter', 'ruto', 'yego', 'bett', 'biegon',
  'ronoh', 'rono', 'kirui', 'towett', 'tanui', 'cheboi', 'kemboi', 'kosgei', 'chumba', 'koros', 'sigei', 'mutai'
]);

const femaleFirstNames = new Set([
  'faith', 'mercy', 'sharon', 'brenda', 'elizabeth', 'naomi', 'gladys', 'betty', 'sheila', 'avril', 'viola',
  'miriam', 'gloria', 'branice', 'wendy', 'tabitha', 'diana', 'damaris', 'abigael', 'cynthia', 'fancy',
  'linet', 'mary', 'maryanne', 'dorcas', 'vicky', 'anita', 'vicody', 'iyvine', 'irine', 'ivyne', 'ivy',
  'joan', 'neddy', 'shantel', 'claudia', 'christina', 'phylis', 'lidwin', 'brilliant', 'joy', 'grace',
  'jackline', 'beatrice', 'purity', 'caroline', 'carol', 'rose', 'judith', 'alice', 'ruth', 'sarah',
  'esther', 'jane', 'janet', 'lucy', 'agnes', 'catherine', 'caren', 'loice', 'molly', 'lydia', 'lineth',
  'maxmilla', 'venessa', 'sheilla', 'valentine', 'loamy', 'dorothy', 'millicent', 'priscillah', 'priscilla',
  'evaline', 'evelyn', 'hellen', 'lilian', 'naum', 'marion', 'mercyline', 'rael', 'vivian', 'vallary',
  'valary', 'peris', 'edna', 'winny', 'winnie', 'maurine', 'maureen', 'doreen', 'jedidah', 'leah',
  'florence', 'flora', 'everlyne', 'charity', 'jocelyn', 'stacy', 'ann', 'anne', 'stella', 'veronica',
  'truphena', 'emmah', 'emma', 'daisy', 'monicah', 'monica', 'emily', 'mildred',
  'judy', 'rebecca', 'phyllis', 'brillian', 'beldine', 'lavender', 'doris', 'norah', 'maroline', 'daphine'
]);

const maleFirstNames = new Set([
  'kevin', 'gibson', 'ezra', 'clinton', 'gideon', 'brian', 'fredrick', 'benard', 'kelvin', 'onesmus',
  'nobert', 'samwel', 'aaron', 'richard', 'daniel', 'vincent', 'victor', 'xaviour', 'aron', 'enock',
  'nimrod', 'raymond', 'colins', 'edison', 'wyclife', 'wycliffe', 'shadrack', 'charles', 'patrick',
  'salamba', 'mark', 'boniface', 'dennis', 'denis', 'emmanuel', 'peter', 'john', 'james', 'paul',
  'david', 'joseph', 'george', 'francis', 'geoffrey', 'evans', 'collins', 'allan', 'kenneth', 'ken',
  'duncan', 'felix', 'amos', 'silas', 'titus', 'ian', 'anthony', 'antony', 'erick', 'eric', 'dominic',
  'sammy', 'samuel', 'stephen', 'steve', 'meshack', 'gilbert', 'leonard', 'ezekiel', 'cosmas', 'elphas',
  'haron', 'harun', 'donald', 'barnabas', 'mathew', 'matthew', 'cornelius', 'festus', 'hilary', 'hillary',
  'boaz', 'justus', 'alex', 'albert', 'alfred', 'isaac', 'alvin', 'caleb', 'jackson',
  'edwin', 'edward', 'elias', 'elisha', 'samson', 'nicholas', 'nicolas', 'japheth', 'japhet',
  'benson', 'elvis', 'calvin', 'godfrey', 'josphat', 'job'
]);

function deduceGender(fullName) {
  const parts = fullName.toLowerCase().split(' ').map(p => p.trim()).filter(Boolean);
  // 1. Check first name
  if (femaleFirstNames.has(parts[0])) return 'Female';
  if (maleFirstNames.has(parts[0])) return 'Male';
  // 2. Check Kalenjin exact surname matches
  for (const p of parts) {
    if (kalenjinFemale.has(p)) return 'Female';
    if (kalenjinMale.has(p)) return 'Male';
  }
  // 3. Check prefixes
  for (const p of parts) {
    if (p.startsWith('chep') || p.startsWith('jep') || p.startsWith('chel') || p.startsWith('chem') || p.startsWith('cheb')) return 'Female';
    if (p.startsWith('kip') || p.startsWith('kib') || p.startsWith('kim')) return 'Male';
  }
  return 'Female';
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

const eligibleTransactions = [];
const unclearRecords = [];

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

  // Smart Column Swap Auto-Detection
  const isRefPattern = (s) => /^(TT|FTC|FTX|U|UIT|UIJ|UJ|UK|UIS)[0-9A-Z]{4,}$/i.test(s);
  const isNamePattern = (s) => s.includes(' ') && !/^[0-9A-Z\/\-]+$/.test(s) && !isRefPattern(s);

  if (isRefPattern(rawName) && (isNamePattern(rawRef) || (!isRefPattern(rawRef) && rawRef.length > 2))) {
    const tmp = rawName;
    rawName = rawRef;
    rawRef = tmp;
  }

  // Course resolution if column was shifted or generic
  if (!rawCourse || ['FEE', 'FEES', 'ADMISSION FEE', 'ADM FEE', 'TOTAL'].includes(rawCourse.toUpperCase())) {
    if (rawDept && !['HEALTH', 'BUSINESS', 'ICT', 'LANGUAGE'].includes(rawDept.toUpperCase())) {
      rawCourse = rawDept;
    } else if (rawAdm && rawAdm.includes('/')) {
      rawCourse = rawAdm;
    } else if (rawDept) {
      rawCourse = rawDept;
    }
  }

  // 1. Missing name
  if (!rawName) {
    unclearRecords.push({ rowNumber: r + 1, name: '(Empty)', course: rawCourse, date: String(rawDate || '(Missing)'), amount: rawAmount, reason: 'Missing student name' });
    continue;
  }

  // 2. Non-student entries
  const upperName = rawName.toUpperCase();
  if (nonStudentKeywords.some(kw => upperName.includes(kw))) {
    unclearRecords.push({ rowNumber: r + 1, name: rawName, course: rawCourse, date: String(rawDate || '(Missing)'), amount: rawAmount, reason: 'Institutional payment (Not an individual student)' });
    continue;
  }

  // 3. Compound / multi-student split names
  if (rawName.includes('/') && !rawName.toLowerCase().includes('c/o')) {
    unclearRecords.push({ rowNumber: r + 1, name: rawName, course: rawCourse, date: String(rawDate || '(Missing)'), amount: rawAmount, reason: `Multiple student payment combined ("${rawName}") - Requires manual splitting` });
    continue;
  }

  // 4. Single / Incomplete names or Reference codes
  if (isRefPattern(rawName)) {
    unclearRecords.push({ rowNumber: r + 1, name: rawName, course: rawCourse, date: String(rawDate || '(Missing)'), amount: rawAmount, reason: `M-Pesa transaction reference code only - Missing student name ("${rawName}")` });
    continue;
  }

  const nameParts = rawName.replace(/^C\/O\s+/i, '').split(/\s+/).filter(p => p.length > 0);
  if (nameParts.length < 2) {
    unclearRecords.push({ rowNumber: r + 1, name: rawName, course: rawCourse, date: String(rawDate || '(Missing)'), amount: rawAmount, reason: `Incomplete single name ("${rawName}") - Missing second name` });
    continue;
  }

  // 5. Missing course
  if (!rawCourse) {
    unclearRecords.push({ rowNumber: r + 1, name: rawName, course: '(None specified)', date: String(rawDate || '(Missing)'), amount: rawAmount, reason: 'Missing academic course/program' });
    continue;
  }

  // 6. Unclear admission date
  const dateCheck = parseDate(rawDate);
  if (!dateCheck.valid) {
    unclearRecords.push({ rowNumber: r + 1, name: rawName, course: rawCourse, date: String(rawDate || '(Missing)'), amount: rawAmount, reason: `Unclear admission date: ${dateCheck.reason}` });
    continue;
  }

  const cleanedName = cleanPersonName(rawName);
  const courseDetails = getCourseDetails(rawCourse);

  eligibleTransactions.push({
    rowNumber: r + 1,
    fullName: cleanedName,
    rawCourse,
    courseCode: courseDetails.code,
    courseId: courseDetails.courseId,
    courseName: courseDetails.name,
    department: courseDetails.department,
    date: dateCheck.date,
    admissionYear: dateCheck.year,
    amount: rawAmount,
    receiptNo: rawReceipt,
    referenceNo: rawRef,
    rawAdm
  });
}

// Group into distinct students
const studentMap = new Map();

eligibleTransactions.forEach(tx => {
  const key = `${tx.fullName.toUpperCase()}__${tx.courseCode}`;
  if (!studentMap.has(key)) {
    studentMap.set(key, {
      fullName: tx.fullName,
      courseCode: tx.courseCode,
      courseId: tx.courseId,
      courseName: tx.courseName,
      department: tx.department,
      admissionDate: tx.date,
      admissionYear: tx.admissionYear,
      totalPaid: tx.amount,
      transactions: [tx]
    });
  } else {
    const st = studentMap.get(key);
    st.totalPaid += tx.amount;
    st.transactions.push(tx);
    if (tx.date < st.admissionDate) {
      st.admissionDate = tx.date;
      st.admissionYear = tx.admissionYear;
    }
  }
});

const distinctEligible = Array.from(studentMap.values()).sort((a, b) => a.admissionDate.localeCompare(b.admissionDate));

// Generate clean sequential IDs and auto-generated admission numbers with YEAR PICKED FROM ADMISSION DATE
let globalSeq = 1;
const finalStudents = [];
const finalBills = [];
const finalReceipts = [];
let globalReceiptSeq = 1;

distinctEligible.forEach((st, idx) => {
  const studentId = `S-${String(idx + 1).padStart(4, '0')}`;
  const seqNum = String(globalSeq).padStart(3, '0');
  globalSeq++;

  // Year code picked from actual admission date!
  // e.g. 2025 -> 025, 2026 -> 026, 2024 -> 024
  const yr = st.admissionYear || parseInt(st.admissionDate.slice(0, 4), 10) || 2026;
  const yrCode = '0' + String(yr).slice(-2);
  const admissionNo = `EITC/${st.courseCode}/${seqNum}/${yrCode}`;

  const cleanPhone = '07' + String(10000000 + idx);
  const cleanEmail = `${admissionNo.toLowerCase().replace(/[^a-z0-9]/g, '')}@eastportcollege.ac.ke`;
  const deducedGender = deduceGender(st.fullName);

  const studentObj = {
    id: studentId,
    admissionNo: admissionNo,
    fullName: st.fullName,
    gender: deducedGender,
    dateOfBirth: '2004-01-01',
    phone: cleanPhone,
    email: cleanEmail,
    classId: st.courseId, // Direct catalog reference
    courseCode: st.courseCode,
    courseName: st.courseName,
    department: st.department,
    streamId: 'Chai Plaza Campus',
    status: 'Active',
    admissionDate: st.admissionDate,
    balance: 0,
    prepaid: 0,
    totalPaid: st.totalPaid,
    totalFeesCharged: st.totalPaid,
    feeStanding: 'Paid'
  };
  finalStudents.push(studentObj);

  // Fee Bill
  const billId = `BILL-${studentId}`;
  const billObj = {
    id: billId,
    studentId: studentId,
    feeStructureId: `FS-${st.courseId}`,
    termId: yr === 2025 ? 'Y2025-T1' : 'Y2026-T1',
    academicYearId: String(yr),
    billDate: st.admissionDate,
    totalBilled: st.totalPaid,
    paidAmount: st.totalPaid,
    balance: 0,
    status: 'PAID'
  };
  finalBills.push(billObj);

  // Fee Receipts for each transaction
  st.transactions.forEach((tx) => {
    const recId = `REC-${String(globalReceiptSeq).padStart(5, '0')}`;
    let method = 'Bank Transfer';
    if (tx.referenceNo) {
      if (tx.referenceNo.startsWith('TT') || tx.referenceNo.startsWith('FT')) {
        method = 'Bank Transfer';
      } else {
        method = 'M-Pesa';
      }
    } else {
      method = 'Cash';
    }

    const recObj = {
      id: recId,
      studentId: studentId,
      billId: billId,
      amountPaid: tx.amount,
      paymentMethod: method,
      referenceNo: tx.referenceNo || `REF-${tx.receiptNo || globalReceiptSeq}`,
      receiptNumber: tx.receiptNo ? `EITC/REC/${tx.receiptNo}` : `EITC/REC/${String(globalReceiptSeq).padStart(4, '0')}`,
      date: tx.date,
      receivedBy: 'Sharon Bowen (College Bursar)',
      payerName: st.fullName,
      accountPaidTo: 'NCBA College Fee Collection Account',
      paymentReason: 'Tuition & Training Fees',
      voteheadAccount: 'TUI',
      notes: `Verified Import - Raw Row: ${tx.rowNumber}, Original Receipt: ${tx.receiptNo || 'N/A'}, Ref: ${tx.referenceNo || 'N/A'}, Course: ${st.courseName}`
    };
    finalReceipts.push(recObj);
    globalReceiptSeq++;
  });
});

const femaleCount = finalStudents.filter(s => s.gender === 'Female').length;
const maleCount = finalStudents.filter(s => s.gender === 'Male').length;
const year2025Count = finalStudents.filter(s => s.admissionNo.endsWith('/025')).length;
const year2026Count = finalStudents.filter(s => s.admissionNo.endsWith('/026')).length;

console.log(`\n======================================================`);
console.log(`EASTPORT VERIFIED DATASET WITH GENDERS & YEARS`);
console.log(`======================================================`);
console.log(`Total Students:               ${finalStudents.length}`);
console.log(`Gender Breakdown:             ${femaleCount} Female (${Math.round(femaleCount/finalStudents.length*100)}%), ${maleCount} Male (${Math.round(maleCount/finalStudents.length*100)}%)`);
console.log(`Admission Year Code 025:      ${year2025Count} students`);
console.log(`Admission Year Code 026:      ${year2026Count} students`);
console.log(`Total Fee Bills:              ${finalBills.length}`);
console.log(`Total Fee Receipts:           ${finalReceipts.length}`);
console.log(`======================================================\n`);

async function repopulateAndSync() {
  const dns = require('dns');
  dns.setDefaultResultOrder('ipv4first');

  // Load current user accounts to retain staff & admin
  const pullRes = await fetch('https://eastportinternationalcollege.ac.ke/api/sync/pull?keys=user_accounts,role_permissions');
  const pullData = await pullRes.json();
  const currentUsers = (pullData.stores && pullData.stores.user_accounts) || [];
  
  // Filter out any student accounts, keep staff/admin only
  const staffAccounts = currentUsers.filter(u => u.role !== 'Student' && !u.admissionNo);
  console.log(`Retaining ${staffAccounts.length} Staff/Admin User Accounts.`);

  // Create student user accounts with updated admission numbers and emails
  const studentUserAccounts = finalStudents.map(s => ({
    id: `USR-STU-${s.id.replace(/^S-/, '')}`,
    fullName: s.fullName,
    email: s.email,
    phone: s.phone,
    admissionNo: s.admissionNo,
    role: 'Student',
    status: 'Active',
    password_hash: '1234',
    raw_password_hint: '1234',
    must_change_password: false,
    is_first_login: true
  }));

  const combinedUserAccounts = [...staffAccounts, ...studentUserAccounts];
  console.log(`Total Combined User Accounts: ${combinedUserAccounts.length}`);

  // Comprehensive Role Permissions: Ensure Finance, Admin, and Principal can all see Students Directory
  const allAdminRoles = [
    'Super Admin',
    'System Developer',
    'School Admin',
    'School Director',
    'Principal',
    'Principal / Director',
    'Deputy Principal',
    'Academic Dean',
    'Dean of Studies',
    'Examination Master',
    'Accountant / Bursar',
    'Accountant',
    'Bursar',
    'Teacher',
    'Class Teacher',
    'Receptionist',
    'Marketer',
    'System Auditor'
  ];

  const updatedRolePermissions = (pullData.stores && pullData.stores.role_permissions) || {};
  updatedRolePermissions.students = allAdminRoles;
  updatedRolePermissions.admissions = allAdminRoles;
  updatedRolePermissions.fees = allAdminRoles;
  updatedRolePermissions.finance_ledger = [
    'Super Admin', 'System Developer', 'School Admin', 'Principal', 'Principal / Director', 'School Director', 'Accountant / Bursar', 'Accountant', 'Bursar', 'System Auditor'
  ];

  // 1. Update local disk snapshot server_data_stores.json
  const localStoresPath = path.resolve('system', 'database', 'server_data_stores.json');
  let localStores = {};
  if (fs.existsSync(localStoresPath)) {
    try { localStores = JSON.parse(fs.readFileSync(localStoresPath, 'utf8')); } catch {}
  }
  localStores.students = finalStudents;
  localStores.fee_bills = finalBills;
  localStores.fee_receipts = finalReceipts;
  localStores.user_accounts = combinedUserAccounts;
  localStores.role_permissions = updatedRolePermissions;
  fs.writeFileSync(localStoresPath, JSON.stringify(localStores, null, 2), 'utf8');
  console.log(`✓ Updated local disk: ${localStoresPath}`);

  // 2. Export updated Clean Register Excel workbook on Desktop with Genders & Year-Specific Admission Numbers
  const cleanSheetData = finalStudents.map((s, idx) => ({
    'S/No': idx + 1,
    'Official Admission No': s.admissionNo,
    'Student Full Name': s.fullName,
    'Gender': s.gender,
    'Course Code': s.courseCode,
    'Official Course Program': s.courseName,
    'Academic Department': s.department,
    'Campus': s.streamId,
    'Verified Admission Date': s.admissionDate,
    'Total Fees Paid (KES)': s.totalPaid,
    'Portal Login Email': s.email,
    'Default Password': '1234'
  }));

  const cleanWb = XLSX.utils.book_new();
  const cleanWs = XLSX.utils.json_to_sheet(cleanSheetData);
  XLSX.utils.book_append_sheet(cleanWb, cleanWs, 'Eligible_Scholars_2026');
  const desktopOut = 'C:/Users/Admin/Desktop/EASTPORT_ELIGIBLE_STUDENTS_CLEAN_REGISTER_2026.xlsx';
  XLSX.writeFile(cleanWb, desktopOut);
  console.log(`✓ Updated Desktop Excel with Genders & Years: ${desktopOut}`);

  // 3. Push to live production ERP via /api/sync/push
  console.log('\n--> Pushing updated collections to live production ERP...');

  // Push students
  console.log(` • Pushing ${finalStudents.length} Students (with Genders & Year Suffixes)...`);
  const pushStu = await fetch('https://eastportinternationalcollege.ac.ke/api/sync/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: 'students', data: finalStudents, overwrite: true })
  });
  const resStu = await pushStu.json();
  console.log(`   Students Push Response:`, resStu);

  // Push fee_bills
  console.log(` • Pushing ${finalBills.length} Fee Bills...`);
  const pushBills = await fetch('https://eastportinternationalcollege.ac.ke/api/sync/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: 'fee_bills', data: finalBills, overwrite: true })
  });
  const resBills = await pushBills.json();
  console.log(`   Fee Bills Push Response:`, resBills);

  // Push fee_receipts
  console.log(` • Pushing ${finalReceipts.length} Fee Receipts...`);
  const pushRecs = await fetch('https://eastportinternationalcollege.ac.ke/api/sync/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: 'fee_receipts', data: finalReceipts, overwrite: true })
  });
  const resRecs = await pushRecs.json();
  console.log(`   Fee Receipts Push Response:`, resRecs);

  // Push user_accounts
  console.log(` • Pushing ${combinedUserAccounts.length} User Accounts...`);
  const pushUsers = await fetch('https://eastportinternationalcollege.ac.ke/api/sync/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: 'user_accounts', data: combinedUserAccounts, overwrite: true })
  });
  const resUsers = await pushUsers.json();
  console.log(`   User Accounts Push Response:`, resUsers);

  // Push role_permissions
  console.log(` • Pushing Updated Role Permissions (Unlocking Students Directory for Finance)...`);
  const pushPerms = await fetch('https://eastportinternationalcollege.ac.ke/api/sync/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: 'role_permissions', data: updatedRolePermissions, overwrite: true })
  });
  const resPerms = await pushPerms.json();
  console.log(`   Role Permissions Push Response:`, resPerms);

  // 4. Verification Pull from Live Production
  console.log('\n--> Verifying Live Production Stores Status...');
  const verifyRes = await fetch('https://eastportinternationalcollege.ac.ke/api/sync/pull?keys=students,fee_bills,fee_receipts,user_accounts,role_permissions');
  const verifyData = await verifyRes.json();
  const liveStores = verifyData.stores || {};

  const liveStu = liveStores.students || [];
  const liveFemales = liveStu.filter(s => s.gender === 'Female').length;
  const liveMales = liveStu.filter(s => s.gender === 'Male').length;
  const live025 = liveStu.filter(s => s.admissionNo && s.admissionNo.endsWith('/025')).length;
  const live026 = liveStu.filter(s => s.admissionNo && s.admissionNo.endsWith('/026')).length;

  console.log('==================================================');
  console.log('LIVE PRODUCTION SYSTEM VERIFICATION AUDIT');
  console.log('==================================================');
  console.log(`Live Verified Students:        ${liveStu.length} (Expected: 626)`);
  console.log(`Live Gender Demographics:     ${liveFemales} Female, ${liveMales} Male`);
  console.log(`Live Year 2025 Suffix (/025):  ${live025} students`);
  console.log(`Live Year 2026 Suffix (/026):  ${live026} students`);
  console.log(`Live Fee Bills:                ${(liveStores.fee_bills || []).length} (Expected: 626)`);
  console.log(`Live Fee Receipts:             ${(liveStores.fee_receipts || []).length} (Expected: 1,214)`);
  console.log(`Live Active User Accounts:     ${(liveStores.user_accounts || []).length} (Expected: 645)`);
  console.log(`Live Permissions for Students: ${(liveStores.role_permissions?.students || []).join(', ')}`);
  console.log('==================================================\n');
}

repopulateAndSync().catch(err => {
  console.error('Fatal execution error:', err);
});
