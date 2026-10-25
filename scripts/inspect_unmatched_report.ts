import fs from 'fs';

const unmatched = JSON.parse(fs.readFileSync('./scripts/final_unmatched_report.json', 'utf8'));
console.log(`Total unmatched records: ${unmatched.length}`);

// Inspect sheets breakdown
const bySheet: Record<string, number> = {};
unmatched.forEach((u: any) => {
  bySheet[u.sheet] = (bySheet[u.sheet] || 0) + 1;
});
console.log('Breakdown by sheet:');
console.table(bySheet);

// Distinct names
const distinctNames = new Set(unmatched.map((u: any) => u.name?.trim()).filter(Boolean));
console.log(`Distinct student names: ${distinctNames.size}`);

// Sample 15 records
console.log('\nSample 15 unmatched records:');
console.log(unmatched.slice(0, 15));
