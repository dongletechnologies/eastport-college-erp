import fs from 'fs';

const content = fs.readFileSync('./src/db.ts', 'utf8');
const lines = content.split('\n');

console.log('Searching for exports around students:');
lines.forEach((l, idx) => {
  if (l.startsWith('export const ')) {
    if (idx < 25000) {
      console.log(`Line ${idx + 1}: ${l}`);
    }
  }
});
