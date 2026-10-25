import fs from 'fs';

const dbTsPath = './src/db.ts';
const content = fs.readFileSync(dbTsPath, 'utf8');

const updatedBills = JSON.parse(fs.readFileSync('./scripts/final_updated_fee_bills.json', 'utf8'));
const realReceipts = JSON.parse(fs.readFileSync('./scripts/final_real_fee_receipts.json', 'utf8'));

console.log(`Loaded ${updatedBills.length} updated bills.`);
console.log(`Loaded ${realReceipts.length} real receipts.`);

// Find start and end of INITIAL_FEE_BILLS
const billsStartMarker = 'export const INITIAL_FEE_BILLS: StudentFeeBill[] = [';
const receiptsStartMarker = 'export const INITIAL_FEE_RECEIPTS: FeeReceipt[] = [';
const expensesStartMarker = 'export const INITIAL_EXPENSES: SchoolExpense[] = [';

const billsStartIndex = content.indexOf(billsStartMarker);
if (billsStartIndex === -1) {
  throw new Error('Could not find INITIAL_FEE_BILLS in src/db.ts');
}

const receiptsStartIndex = content.indexOf(receiptsStartMarker, billsStartIndex);
if (receiptsStartIndex === -1) {
  throw new Error('Could not find INITIAL_FEE_RECEIPTS in src/db.ts');
}

const expensesStartIndex = content.indexOf(expensesStartMarker, receiptsStartIndex);
if (expensesStartIndex === -1) {
  throw new Error('Could not find INITIAL_EXPENSES in src/db.ts');
}

// Find the closing bracket before receiptsStartIndex
const billsEndIndex = content.lastIndexOf('];', receiptsStartIndex);
if (billsEndIndex === -1 || billsEndIndex <= billsStartIndex) {
  throw new Error('Could not find end of INITIAL_FEE_BILLS');
}

// Find the closing bracket before expensesStartIndex
const receiptsEndIndex = content.lastIndexOf('];', expensesStartIndex);
if (receiptsEndIndex === -1 || receiptsEndIndex <= receiptsStartIndex) {
  throw new Error('Could not find end of INITIAL_FEE_RECEIPTS');
}

console.log(`INITIAL_FEE_BILLS slice: ${billsStartIndex} to ${billsEndIndex + 2}`);
console.log(`INITIAL_FEE_RECEIPTS slice: ${receiptsStartIndex} to ${receiptsEndIndex + 2}`);

const billsCode = `export const INITIAL_FEE_BILLS: StudentFeeBill[] = ${JSON.stringify(updatedBills, null, 2)};`;
const receiptsCode = `export const INITIAL_FEE_RECEIPTS: FeeReceipt[] = ${JSON.stringify(realReceipts, null, 2)};`;

// Construct new content:
// part1: content up to billsStartIndex
// part2: billsCode
// part3: content between (billsEndIndex + 2) and receiptsStartIndex
// part4: receiptsCode
// part5: content from (receiptsEndIndex + 2) onwards

const part1 = content.substring(0, billsStartIndex);
const part3 = content.substring(billsEndIndex + 2, receiptsStartIndex);
const part5 = content.substring(receiptsEndIndex + 2);

const newContent = part1 + billsCode + part3 + receiptsCode + part5;

// Safety backup before write
fs.writeFileSync('./src/db.ts.bak', content, 'utf8');
fs.writeFileSync(dbTsPath, newContent, 'utf8');

console.log('Successfully updated src/db.ts with real finance records!');
