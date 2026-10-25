import { INITIAL_FEE_RECEIPTS } from '../src/db';
import { getNextReceiptNumber, generateReceiptNumber } from '../src/utils/idFormatter';

console.log('Testing getNextReceiptNumber:');
const nextRec = getNextReceiptNumber(INITIAL_FEE_RECEIPTS, 2026);
console.log('Next receipt number for 2026:', nextRec);

const nextRec2 = getNextReceiptNumber(INITIAL_FEE_RECEIPTS.slice(0, 10), 2026);
console.log('Test with 10 records:', nextRec2);
