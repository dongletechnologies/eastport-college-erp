import fs from 'fs';

const content = fs.readFileSync('./src/db.ts', 'utf8');
const lines = content.split('\n');

for (let i = 3500; i < 3560; i++) {
  if (lines[i]) {
    console.log(`Line ${i + 1}: ${lines[i].substring(0, 80)}`);
  }
}
