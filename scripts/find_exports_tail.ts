import fs from 'fs';

const content = fs.readFileSync('./src/db.ts', 'utf8');
const lines = content.split('\n');

for (let i = 94500; i < lines.length; i++) {
  if (lines[i].includes('export const ')) {
    console.log(`Line ${i + 1}: ${lines[i]}`);
  }
}
