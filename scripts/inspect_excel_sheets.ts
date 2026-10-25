import xlsx from 'xlsx';
import fs from 'fs';

const filePath = 'C:/Users/Admin/Desktop/eastport-college-system/UPDATED Fee Payment as at 10TH 07 2026 (3).xlsx';
const workbook = xlsx.readFile(filePath);

const db = JSON.parse(fs.readFileSync('./database/backups/database-latest.json', 'utf8'));
const dbStudents = db.tables.students;

console.log(`Total DB students: ${dbStudents.length}`);

// Inspect headers and sample rows for each sheet
workbook.SheetNames.forEach(sheetName => {
  const sheet = workbook.Sheets[sheetName];
  const rows: any[][] = xlsx.utils.sheet_to_json(sheet, { header: 1 });
  console.log(`\n========================================`);
  console.log(`SHEET: "${sheetName}" (${rows.length} rows)`);
  console.log(`========================================`);
  // Find top non-empty rows
  const sample = rows.filter(r => r && r.length > 0 && r.some(c => c !== undefined && c !== null && String(c).trim() !== '')).slice(0, 5);
  sample.forEach((r, idx) => console.log(`Row ${idx}:`, JSON.stringify(r)));
});
