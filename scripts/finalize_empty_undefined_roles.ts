import fs from 'fs';
import path from 'path';

// 1. Update src/db.ts initializeCanonicalStorage()
const dbPath = path.resolve(process.cwd(), 'src/db.ts');
let dbContent = fs.readFileSync(dbPath, 'utf8');

// Replace the Deputy Principal insertion block with Sharon Bowen check and purge of synthetic accounts
const depPrinStart = dbContent.indexOf('// Ensure Deputy Principal account is properly configured and active');
const liveStaffStart = dbContent.indexOf('// Pull and synchronize all remaining staff members from staff directory into user_accounts');

if (depPrinStart !== -1 && liveStaffStart !== -1) {
  const replacementSyncBlock = `// Ensure Sharon Bowen is strictly maintained as Head Accountant / Bursar
      let sharonIdx = newAccs.findIndex((acc: any) => acc.id === "USR-BURSAR-BOWEN" || acc.staffId === "ST-FIN" || (acc.email && acc.email.toLowerCase().includes("sharon@eastportcollege")) || (acc.fullName && acc.fullName.toLowerCase().includes("sharon bowen")));
      if (sharonIdx !== -1) {
        newAccs[sharonIdx] = {
          ...newAccs[sharonIdx],
          id: "USR-BURSAR-BOWEN",
          schoolId: "school-1",
          schoolName: "Eastport International College",
          fullName: "SHARON BOWEN",
          email: "sharon@eastportcollege.ac.ke",
          phone: "0722144252",
          employeeNo: "EITC/STF/FIN/001/026",
          role: UserRole.ACCOUNTANT,
          title: "Head Accountant / Bursar",
          staffId: "ST-FIN",
          isTeachingFaculty: false,
          financeAccess: "full",
          status: "Active"
        };
      } else {
        newAccs.push({
          id: "USR-BURSAR-BOWEN",
          schoolId: "school-1",
          schoolName: "Eastport International College",
          fullName: "SHARON BOWEN",
          email: "sharon@eastportcollege.ac.ke",
          phone: "0722144252",
          employeeNo: "EITC/STF/FIN/001/026",
          role: UserRole.ACCOUNTANT,
          title: "Head Accountant / Bursar",
          staffId: "ST-FIN",
          isTeachingFaculty: false,
          financeAccess: "full",
          password: "1234",
          passwordHash: "1234",
          rawPasswordHint: "1234",
          status: "Active",
          createdAt: "2026-01-01",
          isPhoneVerified: true,
          mustChangePassword: false,
          isFirstLogin: false
        });
      }

      // Purge all synthetic staff accounts so undefined roles remain empty
      const SYNTHETIC_USER_IDS = new Set([
        "USR-DEP-PRIN", "USR-DEAN-CHEROTICH", "USR-MARKETER-ERICK", "USR-REC", "USR-EXM",
        "USR-DK", "USR-BUS", "USR-JRN", "USR-LIB", "USR-STR", "USR-TRN", "USR-HST",
        "USR-NUR", "USR-SEC", "USR-REG", "USR-HLTH-1", "USR-HLTH-2", "USR-TECH-1",
        "USR-HOSP-1", "USR-BEAU-1", "USR-LANG-1", "USR-CPA-1", "USR-SEC-EXEC", "USR-CASH",
        "USR-LAB", "USR-CAT", "USR-CARE"
      ]);
      newAccs = newAccs.filter((acc: any) => !SYNTHETIC_USER_IDS.has(acc.id) && !SYNTHETIC_USER_IDS.has(acc.staffId));

      `;

  dbContent = dbContent.substring(0, depPrinStart) + replacementSyncBlock + dbContent.substring(liveStaffStart);
  console.log('Replaced depPrin block in src/db.ts successfully');
}

// Ensure liveStaff does not retain synthetic staff
const liveStaffCode = `const liveStaff = (this.get<Staff[]>("staff") || INITIAL_STAFF).filter(s => {
        const SYNTHETIC_STAFF_IDS = new Set([
          "ST-DEP-PRIN", "ST-DEAN", "ST-MKT", "ST-REC", "ST-EXM", "ST-DK", "ST-BUS",
          "ST-JRN", "ST-LIB", "ST-STR", "ST-TRN", "ST-HST", "ST-NUR", "ST-SEC",
          "ST-REG", "ST-HLTH-1", "ST-HLTH-2", "ST-TECH-1", "ST-HOSP-1", "ST-BEAU-1",
          "ST-LANG-1", "ST-CPA-1", "ST-SEC-EXEC", "ST-CASH", "ST-LAB", "ST-CAT", "ST-CARE"
        ]);
        return !SYNTHETIC_STAFF_IDS.has(s.id) && !s.fullName.includes("Vacant");
      });`;

dbContent = dbContent.replace('const liveStaff = this.get<Staff[]>("staff") || INITIAL_STAFF;', liveStaffCode);

fs.writeFileSync(dbPath, dbContent, 'utf8');
console.log('src/db.ts updated successfully.');

// 2. Update src/lib/accessControl.ts
const acPath = path.resolve(process.cwd(), 'src/lib/accessControl.ts');
let acContent = fs.readFileSync(acPath, 'utf8');

// Update isBursar to strictly check Sharon Bowen
acContent = acContent.replace(
  `((name.includes("sharon bowen") || name.includes("mercy jepkemoi")) && (email.includes("eastportcollege") || role.includes("accountant") || role.includes("bursar")))`,
  `(name.includes("sharon bowen") && (email.includes("eastportcollege") || role.includes("accountant") || role.includes("bursar")))`
);

// Update isPrincipalOrDeputy
acContent = acContent.replace(
  `    ((name.includes("emmanuel kibet") || name.includes("dr. kibet")) && (email.includes("emmanuel@eastportcollege") || email.includes("kibet@eastportcollege") || role.includes("deputy")))\n  );`,
  `    (role.includes("deputy") && email.includes("eastportcollege"))\n  );`
);

// Update isAcademicDean
acContent = acContent.replace(
  `    ((name.includes("jackline cherotich") || name.includes("austin kiprono")) && (email.includes("eastportcollege") || role.includes("dean")))`,
  `    (role.includes("dean") && email.includes("eastportcollege"))`
);

fs.writeFileSync(acPath, acContent, 'utf8');
console.log('src/lib/accessControl.ts updated successfully.');

// 3. Update src/lib/userProfileSync.ts default profiles for undefined roles
const upsPath = path.resolve(process.cwd(), 'src/lib/userProfileSync.ts');
let upsContent = fs.readFileSync(upsPath, 'utf8');

// Replace Dr. Emmanuel Kibet default profile with vacant profile
const depStart = upsContent.indexOf('case UserRole.DEPUTY_PRINCIPAL:\n      return {');
const depEnd = upsContent.indexOf('case UserRole.ACADEMIC_DEAN:\n      return {', depStart);
if (depStart !== -1 && depEnd !== -1) {
  const vacantDepProfile = `case UserRole.DEPUTY_PRINCIPAL:
      return {
        fullName: "[Vacant - Role Undefined]",
        title: "Deputy Principal (Academics & Administration)",
        email: "",
        phone: "",
        idNumber: "",
        tscNo: "",
        department: "Office of the Deputy Principal",
        joinDate: "",
        station: "Unassigned",
        accessLevel: "Level 4 - Operations & Academic Standards",
        bio: "This executive role is currently vacant and has not yet been appointed.",
        role: UserRole.DEPUTY_PRINCIPAL
      };
    `;
  upsContent = upsContent.substring(0, depStart) + vacantDepProfile + upsContent.substring(depEnd);
  console.log('Replaced Deputy Principal profile with Vacant');
}

// Replace Academic Dean Jackline Cherotich profile with vacant profile
const deanStart = upsContent.indexOf('case UserRole.ACADEMIC_DEAN:\n      return {');
const deanEnd = upsContent.indexOf('case UserRole.ACCOUNTANT:\n      return {', deanStart);
if (deanStart !== -1 && deanEnd !== -1) {
  const vacantDeanProfile = `case UserRole.ACADEMIC_DEAN:
      return {
        fullName: "[Vacant - Role Undefined]",
        title: "Academic Dean (Dean of Studies)",
        email: "",
        phone: "",
        idNumber: "",
        tscNo: "",
        department: "Academic & Curriculum Standards",
        joinDate: "",
        station: "Unassigned",
        accessLevel: "Level 3 - Academic & Modular Exam Governance",
        bio: "This academic leadership role is currently vacant and has not yet been appointed.",
        role: UserRole.ACADEMIC_DEAN
      };
    `;
  upsContent = upsContent.substring(0, deanStart) + vacantDeanProfile + upsContent.substring(deanEnd);
  console.log('Replaced Academic Dean profile with Vacant');
}

fs.writeFileSync(upsPath, upsContent, 'utf8');
console.log('src/lib/userProfileSync.ts updated successfully.');
