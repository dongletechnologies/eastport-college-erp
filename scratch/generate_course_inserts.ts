import fs from 'fs';
import path from 'path';
import { EASTPORT_COURSES_CATALOG } from '../src/db';
import { DEFAULT_WEBSITE_CMS } from '../src/services/websiteCmsService';

console.log(`Generating SQL for ${EASTPORT_COURSES_CATALOG.length} courses...`);

function escapeSql(str: string | undefined): string {
  if (!str) return "''";
  return `'${str.replace(/'/g, "''")}'`;
}

let sql = `-- =============================================================================\n`;
sql += `-- EASTPORT INTERNATIONAL TRAINING COLLEGE - 253 APPROVED COURSES & WEBSITE CMS SEED\n`;
sql += `-- =============================================================================\n\n`;

sql += `INSERT INTO eastport_courses (id, code, name, school, level, duration, exam_body, kcse_prerequisite) VALUES\n`;

const courseRows = EASTPORT_COURSES_CATALOG.map((c, index) => {
  const isLast = index === EASTPORT_COURSES_CATALOG.length - 1;
  return `  (${escapeSql(c.id)}, ${escapeSql(c.code)}, ${escapeSql(c.name)}, ${escapeSql(c.school)}, ${escapeSql(c.level)}, ${escapeSql(c.duration)}, ${escapeSql(c.examBody)}, ${escapeSql(c.kcsePrerequisite)})${isLast ? '' : ','}`;
}).join('\n');

sql += courseRows;
sql += `\nON CONFLICT (id) DO UPDATE SET\n`;
sql += `  code = EXCLUDED.code,\n`;
sql += `  name = EXCLUDED.name,\n`;
sql += `  school = EXCLUDED.school,\n`;
sql += `  level = EXCLUDED.level,\n`;
sql += `  duration = EXCLUDED.duration,\n`;
sql += `  exam_body = EXCLUDED.exam_body,\n`;
sql += `  kcse_prerequisite = EXCLUDED.kcse_prerequisite;\n\n`;

// Also seed website_cms into app_data_stores
const cmsJson = JSON.stringify(DEFAULT_WEBSITE_CMS).replace(/'/g, "''");
sql += `-- Default Website CMS Seed in app_data_stores\n`;
sql += `INSERT INTO app_data_stores (key, value, updated_at) VALUES\n`;
sql += `  ('website_cms', '${cmsJson}'::jsonb, CURRENT_TIMESTAMP)\n`;
sql += `ON CONFLICT (key) DO NOTHING;\n\n`;

// Also seed courses catalog into app_data_stores
const coursesJson = JSON.stringify(EASTPORT_COURSES_CATALOG).replace(/'/g, "''");
sql += `-- Default Courses Catalog in app_data_stores\n`;
sql += `INSERT INTO app_data_stores (key, value, updated_at) VALUES\n`;
sql += `  ('courses', '${coursesJson}'::jsonb, CURRENT_TIMESTAMP)\n`;
sql += `ON CONFLICT (key) DO NOTHING;\n`;

const outPath = path.resolve(process.cwd(), 'database', 'seeds', '002_courses_and_website_cms.sql');
fs.writeFileSync(outPath, sql, 'utf8');
console.log(`Saved generated SQL to: ${outPath} (${(sql.length / 1024).toFixed(1)} KB)`);
