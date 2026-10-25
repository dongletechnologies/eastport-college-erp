import fs from 'fs';

const content = fs.readFileSync('./src/db.ts', 'utf8');
const lines = content.split('\n');

for (let i = 99300; i < lines.length; i++) {
  if (lines[i].startsWith('export const ') || lines[i].startsWith('export class ')) {
    console.log(`Line ${i + 1}: ${lines[i]}`);
  }
}
