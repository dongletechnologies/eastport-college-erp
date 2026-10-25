import fs from 'fs';
import { INITIAL_FEE_RECEIPTS } from '../src/db';

const dbTsPath = './src/db.ts';
let content = fs.readFileSync(dbTsPath, 'utf8');

console.log(`Current receipts count: ${INITIAL_FEE_RECEIPTS.length}`);

// Convert each receipt to EITC/26/0001 format
const updatedReceipts = INITIAL_FEE_RECEIPTS.map((r, idx) => {
  const seq = String(idx + 1).padStart(4, '0');
  const yr = r.date && r.date.startsWith('2025') ? '25' : '26';
  const newReceiptNo = `EITC/${yr}/${seq}`;

  return {
    ...r,
    id: newReceiptNo,
    receiptNumber: newReceiptNo,
    // Preserve physical receipt book number in manualReceiptNumber
    manualReceiptNumber: r.manualReceiptNumber || undefined,
  };
});

console.log('Sample 3 updated receipts:');
console.log(updatedReceipts.slice(0, 3).map(r => ({ id: r.id, receiptNumber: r.receiptNumber, manualReceiptNumber: r.manualReceiptNumber, date: r.date, amount: r.amountPaid })));
console.log('Last receipt:');
console.log({ id: updatedReceipts[updatedReceipts.length - 1].id, receiptNumber: updatedReceipts[updatedReceipts.length - 1].receiptNumber, date: updatedReceipts[updatedReceipts.length - 1].date });

// Replace INITIAL_FEE_RECEIPTS in src/db.ts
const receiptsMarker = 'export const INITIAL_FEE_RECEIPTS: FeeReceipt[] = [';
const expensesMarker = 'export const INITIAL_EXPENSES: SchoolExpense[] = [';

const recStart = content.indexOf(receiptsMarker);
const expStart = content.indexOf(expensesMarker, recStart);
const recEnd = content.lastIndexOf('];', expStart);

if (recStart === -1 || expStart === -1 || recEnd === -1) {
  throw new Error('Could not find INITIAL_FEE_RECEIPTS boundaries');
}

const newReceiptsCode = `export const INITIAL_FEE_RECEIPTS: FeeReceipt[] = ${JSON.stringify(updatedReceipts, null, 2)};`;

content = content.substring(0, recStart) + newReceiptsCode + content.substring(recEnd + 2);

fs.writeFileSync(dbTsPath, content, 'utf8');
console.log('Successfully updated src/db.ts with standardized EITC/{YR}/{SEQ} receipt numbers!');
