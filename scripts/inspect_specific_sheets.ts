import xlsx from 'xlsx';

const filePath = 'C:/Users/Admin/Desktop/eastport-college-system/UPDATED Fee Payment as at 10TH 07 2026 (3).xlsx';
const workbook = xlsx.readFile(filePath);

['MARCH 026 SERIES KNEC', 'CDACC MARCH SERIES 026', 'COMPUTER PACKAGES', 'ADMISSION ONLY'].forEach(sheetName => {
  const sheet = workbook.Sheets[sheetName];
  const rows: any[][] = xlsx.utils.sheet_to_json(sheet, { header: 1 });
  console.log(`\n--- ALL ROWS IN "${sheetName}" ---`);
  rows.slice(0, 15).forEach((r, idx) => console.log(`${idx}:`, JSON.stringify(r)));
});
