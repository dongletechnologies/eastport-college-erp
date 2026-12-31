import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { EastportCollegeDatabase, INITIAL_ROLE_PERMISSIONS } from "../src/db";
import { SchoolProfile, UserAccount, UserRole } from "../src/types";
import {
  ACCREDITATION_PRESETS,
  canManageAccreditations,
  DEFAULT_ACCREDITATIONS,
  removeAccreditationFromProfile,
  resolveAccreditationsFromProfile,
  syncAccreditationsToProfile,
  upsertAccreditationInProfile,
} from "../src/utils/accreditationRegistry";

test("College Settings Accreditation Module — Hydration, Role Access, CRUD & Two-Way Sync", async (t) => {
  EastportCollegeDatabase.initialize();
  const baseProfile = EastportCollegeDatabase.get<SchoolProfile>("profile")!;
  assert.ok(baseProfile && baseProfile.name, "profile must be initialized");

  await t.test("1. Hydrates core TVETA/MoE, KNEC, KUCCPS, and CDACC defaults from SchoolProfile", () => {
    const resolved = resolveAccreditationsFromProfile(baseProfile);
    assert.equal(resolved.length, DEFAULT_ACCREDITATIONS.length);

    const byId = Object.fromEntries(resolved.map((r) => [r.id, r]));
    assert.equal(byId["ACC-TVETA-REG"]?.code, baseProfile.moeRegNumber);
    assert.equal(byId["ACC-KNEC-CENTRE"]?.code, baseProfile.knecCode);
    assert.equal(byId["ACC-KUCCPS-CODE"]?.code, baseProfile.nemisCode);
    assert.equal(byId["ACC-CDACC-CODE"]?.code, baseProfile.cdaccCode);
    assert.ok(ACCREDITATION_PRESETS.some((p) => p.id === "preset-nita"));

    // Legacy profile without `accreditations` array still resolves customized scalar fields
    const legacyProfile: Partial<SchoolProfile> = {
      ...baseProfile,
      accreditations: undefined,
      moeRegNumber: "TVETA/REG/COLLEGE/99999",
      knecCode: "998877",
      nemisCode: "TVET-COL-99999",
      cdaccCode: "0998877",
    };
    const legacyResolved = resolveAccreditationsFromProfile(legacyProfile);
    assert.equal(legacyResolved.find((r) => r.systemField === "moeRegNumber")?.code, "TVETA/REG/COLLEGE/99999");
    assert.equal(legacyResolved.find((r) => r.systemField === "knecCode")?.code, "998877");
    assert.equal(legacyResolved.find((r) => r.systemField === "nemisCode")?.code, "TVET-COL-99999");
    assert.equal(legacyResolved.find((r) => r.systemField === "cdaccCode")?.code, "0998877");
  });

  await t.test("2. Authorizes School Admins & Principal while restricting non-admin roles", () => {
    const principal: UserAccount = {
      id: "USR-PRINCIPAL",
      schoolId: "SCH-001",
      schoolName: baseProfile.name,
      fullName: "Dr. Kipkoech Mutai",
      email: "principal@eastportcollege.ac.ke",
      employeeNo: "ADM-001",
      role: UserRole.PRINCIPAL,
      status: "Active",
    };
    const schoolAdmin: UserAccount = {
      id: "USR-SCH-ADMIN",
      schoolId: "SCH-001",
      schoolName: baseProfile.name,
      fullName: "Academic Registrar",
      email: "registrar@eastportcollege.ac.ke",
      employeeNo: "ADM-002",
      role: UserRole.ADMIN,
      status: "Active",
    };
    const director: UserAccount = {
      id: "USR-DIRECTOR",
      schoolId: "SCH-001",
      schoolName: baseProfile.name,
      fullName: "Director Eastport",
      email: "director@eastportcollege.ac.ke",
      employeeNo: "DIR-001",
      role: UserRole.DIRECTOR,
      status: "Active",
    };
    const superAdmin: UserAccount = {
      id: "USR-SUPERADMIN",
      schoolId: "SCH-001",
      schoolName: baseProfile.name,
      fullName: "Kevin Obiye",
      email: "kevin.obiye@eastportcollege.ac.ke",
      employeeNo: "ADM-OBIYE-001",
      role: UserRole.SUPER_ADMIN,
      status: "Active",
    };
    const developer: UserAccount = {
      id: "USR-DEV",
      schoolId: "SCH-001",
      schoolName: baseProfile.name,
      fullName: "Kevin Nyabuto",
      email: "nyabuto@eastportcollege.ac.ke",
      employeeNo: "DEV-001",
      role: UserRole.SYSTEM_DEVELOPER,
      status: "Active",
    };

    assert.equal(canManageAccreditations(principal, principal.role), true);
    assert.equal(canManageAccreditations(schoolAdmin, schoolAdmin.role), true);
    assert.equal(canManageAccreditations(director, director.role), true);
    assert.equal(canManageAccreditations(superAdmin, superAdmin.role), true);
    assert.equal(canManageAccreditations(developer, developer.role), true);

    for (const restrictedRole of [
      UserRole.TEACHER,
      UserRole.STUDENT,
      UserRole.PARENT,
      UserRole.RECEPTIONIST,
      UserRole.BURSAR,
      UserRole.AUDITOR,
    ]) {
      const restrictedUser: UserAccount = {
        id: `USR-${restrictedRole}`,
        schoolId: "SCH-001",
        schoolName: baseProfile.name,
        fullName: "Restricted User",
        email: "user@eastportcollege.ac.ke",
        employeeNo: "EMP-999",
        role: restrictedRole,
        status: "Active",
      };
      assert.equal(
        canManageAccreditations(restrictedUser, restrictedRole),
        false,
        `${restrictedRole} must not manage accreditations`
      );
    }

    assert.ok(INITIAL_ROLE_PERMISSIONS.accreditation.includes(UserRole.PRINCIPAL));
    assert.ok(INITIAL_ROLE_PERMISSIONS.accreditation.includes(UserRole.ADMIN));
    assert.ok(INITIAL_ROLE_PERMISSIONS.accreditation.includes(UserRole.DIRECTOR));
    assert.ok(INITIAL_ROLE_PERMISSIONS.accreditation.includes(UserRole.SUPER_ADMIN));
    assert.ok(INITIAL_ROLE_PERMISSIONS.accreditation.includes(UserRole.SYSTEM_DEVELOPER));
  });

  await t.test("3. Supports Add, Edit, Remove and Two-Way Sync onto SchoolProfile fields", () => {
    let profile: SchoolProfile = { ...baseProfile };

    // Add custom statutory accreditation (NITA)
    profile = upsertAccreditationInProfile(
      profile,
      {
        body: "National Industrial Training Authority (NITA)",
        label: "NITA Registration No.",
        code: "NITA/TRN/2026/009",
        category: "Statutory License",
        status: "Active / Accredited",
        notes: "Industrial training accreditation",
      },
      "Dr. Kipkoech Mutai"
    );
    assert.equal(profile.accreditations?.length, 5);
    const nita = profile.accreditations?.find((a) => a.code === "NITA/TRN/2026/009");
    assert.ok(nita);
    assert.equal(nita.updatedBy, "Dr. Kipkoech Mutai");
    assert.equal(profile.moeRegNumber, baseProfile.moeRegNumber);

    // Edit KNEC Centre Code & TVETA/MoE Reg No. and verify linked scalar fields update
    profile = upsertAccreditationInProfile(
      profile,
      {
        id: "ACC-KNEC-CENTRE",
        body: "Kenya National Examinations Council (KNEC)",
        label: "KNEC Centre Code",
        code: "518999",
        category: "Examination Body",
        status: "Active / Accredited",
        systemField: "knecCode",
        isPrimary: true,
      },
      "Dr. Kipkoech Mutai"
    );
    assert.equal(profile.knecCode, "518999");

    profile = upsertAccreditationInProfile(
      profile,
      {
        id: "ACC-TVETA-REG",
        body: "TVETA / Ministry of Education",
        label: "TVETA / MoE Registration No.",
        code: "TVETA/REG/COLLEGE/00888",
        category: "Regulatory Registration",
        status: "Active / Accredited",
        systemField: "moeRegNumber",
        isPrimary: true,
      },
      "Academic Registrar"
    );
    assert.equal(profile.moeRegNumber, "TVETA/REG/COLLEGE/00888");

    // Edit KUCCPS Code
    profile = upsertAccreditationInProfile(
      profile,
      {
        id: "ACC-KUCCPS-CODE",
        body: "KUCCPS / TVETA National Portal",
        label: "TVETA / KUCCPS Code",
        code: "TVET-COL-88888",
        category: "Placement & Funding",
        status: "Active / Accredited",
        systemField: "nemisCode",
        isPrimary: true,
      },
      "Academic Registrar"
    );
    assert.equal(profile.nemisCode, "TVET-COL-88888");

    // Verify db.ts initialize() preserves customized cdaccCode & accreditations across reloads
    const customCdaccProfile = upsertAccreditationInProfile(
      profile,
      {
        id: "ACC-CDACC-CODE",
        body: "TVET CDACC Council",
        label: "TVET CDACC Centre Code",
        code: "0359999",
        category: "Examination Body",
        status: "Active / Accredited",
        systemField: "cdaccCode",
        isPrimary: true,
      },
      "Dr. Kipkoech Mutai"
    );
    EastportCollegeDatabase.save("profile", customCdaccProfile);
    EastportCollegeDatabase.initialize();
    const persisted = EastportCollegeDatabase.get<SchoolProfile>("profile")!;
    assert.equal(persisted.cdaccCode, "0359999");
    assert.equal(persisted.accreditations?.find((a) => a.id === "ACC-CDACC-CODE")?.code, "0359999");

    // Restore base profile cleanly after persistence check
    EastportCollegeDatabase.save("profile", baseProfile);

    // Remove TVET CDACC accreditation cleanly and verify linked scalar field clears
    profile = removeAccreditationFromProfile(profile, "ACC-CDACC-CODE");
    assert.equal(profile.accreditations?.some((a) => a.id === "ACC-CDACC-CODE"), false);
    assert.equal(profile.cdaccCode, "");

    // Archiving a linked accreditation clears its scalar banner code without deleting history
    const withArchivedKnec = (profile.accreditations || []).map((rec) =>
      rec.id === "ACC-KNEC-CENTRE" ? { ...rec, status: "Archived" as const } : rec
    );
    const archivedSynced = syncAccreditationsToProfile(profile, withArchivedKnec);
    assert.equal(archivedSynced.knecCode, "");
    assert.ok(archivedSynced.accreditations?.some((r) => r.id === "ACC-KNEC-CENTRE" && r.status === "Archived"));
  });

  await t.test("4. Wires standalone Accreditation module below College Engine Settings and removes it from College Settings sub-tabs", () => {
    const mvcPath = path.resolve(process.cwd(), "src/components/ModuleViewsController.tsx");
    const sidebarPath = path.resolve(process.cwd(), "src/components/Sidebar.tsx");
    const appPath = path.resolve(process.cwd(), "src/App.tsx");
    const mvcSrc = fs.readFileSync(mvcPath, "utf8");
    const sidebarSrc = fs.readFileSync(sidebarPath, "utf8");
    const appSrc = fs.readFileSync(appPath, "utf8");

    assert.ok(mvcSrc.includes("AccreditationManagerPanel"), "ModuleViewsController must import and render AccreditationManagerPanel");
    assert.ok(mvcSrc.includes('currentTab === "accreditation"'), "Accreditation must render as a top-level module");
    assert.equal(mvcSrc.includes('effectiveSubTab === "accreditation"'), false, "Accreditation must NOT be inside College Settings sub-tabs");
    assert.equal(mvcSrc.includes('setSettingsSubTab("accreditation")'), false, "College Settings must NOT switch to accreditation sub-tab");
    assert.ok(mvcSrc.includes('"settings", "accreditation"'), "Fallback directory exclusion list must include accreditation");
    assert.ok(mvcSrc.includes("canManageSchoolSettings"), "ModuleViewsController must use canManageSchoolSettings for School Admin / Principal saves");

    // Sidebar places Accreditation directly below College Engine Settings / College Settings across groups
    assert.match(
      sidebarSrc,
      /\{ id: "settings", name: "College Engine Settings"[\s\S]{1,120}\{ id: "accreditation", name: "Accreditation & Licensing"/
    );
    assert.match(
      sidebarSrc,
      /\{ id: "settings", name: "College Settings"[\s\S]{1,160}\{ id: "accreditation", name: "Accreditation & Licensing"/
    );
    assert.ok(appSrc.includes('case "accreditation": return "Accreditation & Licensing";'));

    const saveProfileIdx = mvcSrc.indexOf("const handleExplicitSaveProfile");
    const saveSettingsIdx = mvcSrc.indexOf("const handleSaveSettings");
    assert.ok(saveProfileIdx > 0 && saveSettingsIdx > saveProfileIdx);
    const saveProfileSlice = mvcSrc.slice(saveProfileIdx, saveProfileIdx + 700);
    const saveSettingsSlice = mvcSrc.slice(saveSettingsIdx, saveSettingsIdx + 700);

    assert.ok(
      saveProfileSlice.includes("canManageSchoolSettings"),
      "handleExplicitSaveProfile must allow School Admin / Principal via canManageSchoolSettings"
    );
    assert.ok(
      saveSettingsSlice.includes("canManageSchoolSettings"),
      "handleSaveSettings must allow School Admin / Principal via canManageSchoolSettings"
    );
  });
});
