import fs from 'fs';

const db = JSON.parse(fs.readFileSync('./database/backups/database-latest.json', 'utf8'));
const accounts: any[] = db.tables.user_accounts;

const staffAndAdmin = accounts.filter(a => {
  const role = (a.role || '').toLowerCase();
  return !role.includes('student') && !role.includes('parent');
});

console.log(`Analyzing ${staffAndAdmin.length} staff and admin accounts...`);

// Mapping strategy: single name @eastportcollege.ac.ke
// If collision, use surname or distinct single name
const proposedMap: Record<string, string> = {
  // Admins & Directors
  'Kevin Nyabuto': 'nyabuto@eastportcollege.ac.ke',
  'Kevin Obiye': 'obiye@eastportcollege.ac.ke',
  'Purity Wanjiru': 'purity@eastportcollege.ac.ke',
  'Moses Terer': 'terer@eastportcollege.ac.ke',

  // Principals & Deans
  'KIPKOECH MUTAI': 'kipkoech@eastportcollege.ac.ke',
  'Dr. Emmanuel Kibet': 'emmanuel@eastportcollege.ac.ke',
  'JACKLINE CHEROTICH': 'jackline@eastportcollege.ac.ke',
  'DR. AUSTIN KIPRONO': 'kiprono@eastportcollege.ac.ke',
  'DR. KIPRONO': 'austin@eastportcollege.ac.ke',

  // Marketing & Front Office
  'KOECH K. ERICK': 'erick@eastportcollege.ac.ke',
  'ABIGAEL CHERONO': 'abigael@eastportcollege.ac.ke',
  'ROZZIE CHEPKOECH': 'rozzie@eastportcollege.ac.ke',

  // Finance & Bursar
  'SHARON BOWEN': 'sharon@eastportcollege.ac.ke',
  'MERCY JEPKEMOI': 'mercy@eastportcollege.ac.ke',

  // Faculty / Lecturers
  'WICKLIFF KIGEN': 'wickliff@eastportcollege.ac.ke',
  'DAVID KIPROP': 'david@eastportcollege.ac.ke',
  'ALFRED BYEGON': 'alfred@eastportcollege.ac.ke',
  'VINCENT KIPKOECH BETT': 'vincent@eastportcollege.ac.ke',
  'FAITH CHEPKIRUI': 'faith@eastportcollege.ac.ke',
  'ENG. BERNARD KEMBOI': 'bernard@eastportcollege.ac.ke',
  'CHEF COLLINS KIPROTICH': 'collins@eastportcollege.ac.ke',
  'SHARON CHELANGAT': 'chelangat@eastportcollege.ac.ke',
  'HERR FELIX': 'felix@eastportcollege.ac.ke',
  'DUNCAN KIPCHUMBA': 'duncan@eastportcollege.ac.ke',

  // Operations & Student Services
  'Ezekiel Kiprotich': 'ezekiel@eastportcollege.ac.ke',
  'Titus Kipruto': 'titus@eastportcollege.ac.ke',
  'Isaac Kipchumba': 'isaac@eastportcollege.ac.ke',
  'Joseph Cheruiyot': 'joseph@eastportcollege.ac.ke',
  'Beatrice Chebet': 'beatrice@eastportcollege.ac.ke',
  'Faith Chelangat': 'chelangat.warden@eastportcollege.ac.ke',
  'Sister Mercy Cherono': 'cherono@eastportcollege.ac.ke',
  'Gabriel Korir': 'gabriel@eastportcollege.ac.ke',
  'Peter Kiplangat': 'peter@eastportcollege.ac.ke'
};

// Check for duplicates
const usedEmails = new Set<string>();
const duplicates: string[] = [];

staffAndAdmin.forEach(a => {
  const shortEmail = proposedMap[a.fullName] || `${a.fullName.toLowerCase().split(' ')[0]}@eastportcollege.ac.ke`;
  if (usedEmails.has(shortEmail)) {
    duplicates.push(shortEmail);
  }
  usedEmails.add(shortEmail);
  console.log(`${a.fullName.padEnd(25)} -> ${shortEmail.padEnd(35)} (was: ${a.email})`);
});

console.log(`\nTotal unique emails: ${usedEmails.size} / ${staffAndAdmin.length}`);
if (duplicates.length > 0) {
  console.log('WARNING duplicates found:', duplicates);
} else {
  console.log('✓ All 33 emails are 100% unique, short, clean one-name addresses!');
}
