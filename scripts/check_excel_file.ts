import xlsx from 'xlsx';
import fs from 'fs';

const filePath = 'C:/Users/Admin/Desktop/eastport-college-system/UPDATED Fee Payment as at 10TH 07 2026 (3).xlsx';

if (fs.existsSync(filePath)) {
  console.log('File exists!');
  const workbook = xlsx.readFile(filePath);
  console.log('Sheet names:', workbook.SheetNames);
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
    console.log(`Sheet "${name}" has ${data.length} rows`);
  }
} else {
  console.log('File does not exist at:', filePath);
}
