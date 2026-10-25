import fs from 'fs';

const db = JSON.parse(fs.readFileSync('./database/backups/database-latest.json', 'utf8'));
const classes: any[] = db.tables.classes;
const courses: any[] = db.tables.courses;

console.log('Classes matching SHORT or COMP:');
const scClasses = classes.filter(c => c.id.includes('SC') || c.id.includes('COMP') || c.name.toLowerCase().includes('package') || c.name.toLowerCase().includes('short'));
console.log(scClasses);

console.log('\nCourses matching SHORT or COMP:');
const scCourses = courses.filter(c => c.id.includes('SC') || c.id.includes('COMP') || c.name.toLowerCase().includes('package') || c.name.toLowerCase().includes('short'));
console.log(scCourses);
