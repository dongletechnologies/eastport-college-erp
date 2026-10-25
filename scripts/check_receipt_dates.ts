import { INITIAL_FEE_RECEIPTS } from '../src/db';

console.log(`Total receipts: ${INITIAL_FEE_RECEIPTS.length}`);

let count2025 = 0;
let count2026 = 0;
let countOther = 0;

INITIAL_FEE_RECEIPTS.forEach(r => {
  if (r.date.startsWith('2025')) count2025++;
  else if (r.date.startsWith('2026')) count2026++;
  else countOther++;
});

console.log(`2025 receipts: ${count2025}`);
console.log(`2026 receipts: ${count2026}`);
console.log(`Other dates: ${countOther}`);
