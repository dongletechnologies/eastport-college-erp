import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  EASTPORT_COURSES_CATALOG,
  INITIAL_FEE_STRUCTURES,
  getCourseFeeStructure
} from "../src/db";
import {
  OFFICIAL_FEE_STRUCTURE_SECTIONS,
  resolveCourseApprovedFeeInfo,
  syncCoursesWithOfficialFeeSchedule
} from "../src/data/officialFeeStructureSchedule";
import {
  CATALOG_FEE_RELEASE_VERSION,
  applyCatalogAndFeeChangesToStores
} from "../src/db/catalogUpgradeSync";

console.log("Running Official Fee Structure Schedule & Catalog Sync Test Suite...");

// 1. Validate all 8 official fee sections and link targets exist in catalog
assert.equal(OFFICIAL_FEE_STRUCTURE_SECTIONS.length, 8);
const catalogIds = new Set(EASTPORT_COURSES_CATALOG.map((c) => c.id));
for (const sec of OFFICIAL_FEE_STRUCTURE_SECTIONS) {
  assert.ok(sec.rows.length > 0, `Section ${sec.id} should have rows`);
  for (const row of sec.rows) {
    assert.ok(
      catalogIds.has(row.applyCourseId),
      `applyCourseId ${row.applyCourseId} for row "${row.programme}" must exist in EASTPORT_COURSES_CATALOG`
    );
  }
}

// 2. Verify exact fee figures per faculty / course
const byId = (id: string) => {
  const found = EASTPORT_COURSES_CATALOG.find((c) => c.id === id);
  assert.ok(found, `Missing catalog course ${id}`);
  return found!;
};

// Business & ICT: 16k Artisan, 17k Cert, 19k Diploma
assert.equal(byId("BUS-A-SM").tuitionFee, 16000);
assert.equal(byId("BUS-C-BM").tuitionFee, 17000);
assert.equal(byId("BUS-D-BM").tuitionFee, 19000);
assert.equal(byId("ICT-A-ICT").tuitionFee, 16000);
assert.equal(byId("ICT-C-ICT").tuitionFee, 17000);
assert.equal(byId("ICT-D-ICT").tuitionFee, 19000);

// Technical: 20k Artisan, 20k Cert, 22k Diploma
assert.equal(byId("TECH-A-ELEC").tuitionFee, 20000);
assert.equal(byId("TECH-C-ELEC").tuitionFee, 20000);
assert.equal(byId("TECH-D-ELEC").tuitionFee, 22000);

// Health: Caregivers 66k total (33k/term across 2 terms), Short 32k, Artisan 20k, Cert 23k, Dip 23k
const cna = byId("HLTH-C-CNA");
const cnaFee = resolveCourseApprovedFeeInfo(cna);
assert.equal(cnaFee.headlineFee, 66000);
assert.equal(cnaFee.perTermTuition, 33000);
assert.equal(cnaFee.billingBasis, "full_course");
assert.equal(byId("HLTH-S-GEN").tuitionFee, 32000);
assert.equal(byId("HLTH-A-HSS").tuitionFee, 20000);
assert.equal(byId("HLTH-C-HSS").tuitionFee, 23000);
assert.equal(byId("HLTH-D-PTT").tuitionFee, 23000);

// Generate FeeStructure check for CNA (2 terms * 33,000 = 66,000 annual tuition)
const cnaFs = getCourseFeeStructure("HLTH-C-CNA", INITIAL_FEE_STRUCTURES);
const cnaTuitionItem = cnaFs.voteheadItems?.find((v) => v.voteheadCode === "TUI");
assert.ok(cnaTuitionItem, "CNA fee structure should have TUI votehead");
assert.equal(cnaTuitionItem!.term1Amount, 33000);
assert.equal(cnaTuitionItem!.term2Amount, 33000);
assert.equal(cnaTuitionItem!.term3Amount, 0);
assert.equal(cnaTuitionItem!.totalAnnualAmount, 66000);

// Short Courses
assert.equal(byId("SPEC-COMP").tuitionFee, 3000);
assert.equal(byId("ICT-PKG").tuitionFee, 10000);
assert.equal(byId("ICT-S-DM").tuitionFee, 10000);
assert.equal(byId("ICT-S-SWD").tuitionFee, 25000);
assert.equal(byId("BUS-S-ME").tuitionFee, 30000);
assert.equal(byId("BUS-S-BK").tuitionFee, 30000);
assert.equal(byId("BUS-S-PR").tuitionFee, 20000);
assert.equal(byId("ADM-S-FOCC").tuitionFee, 20000);
assert.equal(byId("HLTH-S-PHLEB").tuitionFee, 20000);
assert.equal(byId("HLTH-S-FA").tuitionFee, 10000);
assert.equal(byId("HLTH-S-OFA").tuitionFee, 15000);
assert.equal(byId("HLTH-S-BLS").tuitionFee, 25000);
assert.equal(byId("HLTH-S-EMT").tuitionFee, 30000);

// Languages
const gerInfo = resolveCourseApprovedFeeInfo(byId("LANG-GER-A1"));
assert.equal(gerInfo.headlineFee, 25000);
assert.equal(gerInfo.billingBasis, "per_level");
const frInfo = resolveCourseApprovedFeeInfo(byId("LANG-FR-A1"));
assert.equal(frInfo.headlineFee, 20000);
assert.equal(frInfo.billingBasis, "per_level");
const ieltsInfo = resolveCourseApprovedFeeInfo(byId("LANG-ENG-IELTS"));
assert.equal(ieltsInfo.headlineFee, 10000);
assert.equal(ieltsInfo.billingBasis, "full_course");

// Professional (KASNEB / CHRP)
assert.equal(byId("PROF-KAS-CAMS").tuitionFee, 16000);
assert.equal(byId("PROF-KAS-ATD").tuitionFee, 20000);
assert.equal(byId("PROF-HR-CHRP").tuitionFee, 30000);

// International per-subject billing
const cisInfo = resolveCourseApprovedFeeInfo(byId("INT-ABMA-COMP"));
assert.equal(cisInfo.billingBasis, "per_subject");
assert.equal(cisInfo.amountMin, 10000);
assert.equal(cisInfo.amountMax, 14000);
const abmaBusInfo = resolveCourseApprovedFeeInfo(byId("INT-ABMA-BUS"));
assert.equal(abmaBusInfo.billingBasis, "per_subject");
assert.equal(abmaBusInfo.amountMin, 10000);
assert.equal(abmaBusInfo.amountMax, 13000);

// 3. Stale cache upgrade check (syncCoursesWithOfficialFeeSchedule)
const staleCache = [
  {
    id: "SPEC-COMP",
    code: "COMP-PKG",
    name: "Computer Packages (Special Offer)",
    school: "2. SCHOOL OF INFORMATION COMMUNICATION TECHNOLOGY",
    level: "Short Course",
    duration: "1-2 Months",
    examBody: "Eastport Internal Certificate",
    kcsePrerequisite: "Open to All",
    tuitionFee: 6000
  }
];
const synced = syncCoursesWithOfficialFeeSchedule(staleCache);
assert.equal(synced.find((c) => c.id === "SPEC-COMP")?.tuitionFee, 3000);
assert.ok(
  synced.some((c) => c.id === "HLTH-S-EMT"),
  "Should inject newly added official fee schedule courses into cached catalogs"
);

// 4. Verify UI wiring on public website & online application portal
const root = process.cwd();
const websiteSrc = fs.readFileSync(path.join(root, "src/components/PublicWebsiteView.tsx"), "utf8");
const applySrc = fs.readFileSync(path.join(root, "src/components/PublicOnlineApplicationPortal.tsx"), "utf8");
assert.ok(websiteSrc.includes("OFFICIAL_FEE_STRUCTURE_SECTIONS"));
assert.ok(websiteSrc.includes("resolveCourseApprovedFeeInfo"));
assert.ok(applySrc.includes("resolveCourseApprovedFeeInfo"));
assert.ok(applySrc.includes("syncCoursesWithOfficialFeeSchedule"));

// 5. Boot-time non-destructive DB catalog & fee population sync check
{
  const mockLiveStudents = [{ id: "STU-LIVE-835", admissionNo: "EITC/CNA/001/026", fullName: "Grace Chebet" }];
  const mockLiveBills = [{ id: "BILL-1", studentId: "STU-LIVE-835", totalBilled: 35000 }];
  const stores = new Map<string, any>([
    ["students", mockLiveStudents],
    ["fee_bills", mockLiveBills],
    ["courses", staleCache],
    ["classes", [{ id: "HLTH-C-CNA", name: "Caregiving / CNA", tuitionFee: 35000 }]],
    ["fee_structures", [getCourseFeeStructure("BUS-D-BM", INITIAL_FEE_STRUCTURES)]],
    ["subjects", [{ id: "SPEC-COMP", courseFeeAmount: 6000 }]]
  ]);

  const firstRun = applyCatalogAndFeeChangesToStores(stores);
  assert.equal(firstRun.applied, true);
  assert.equal(firstRun.version, CATALOG_FEE_RELEASE_VERSION);
  assert.equal(stores.get("catalog_sync_version"), CATALOG_FEE_RELEASE_VERSION);
  assert.equal(stores.get("courses").find((c: any) => c.id === "SPEC-COMP")?.tuitionFee, 3000);
  assert.equal(stores.get("classes").find((c: any) => c.id === "HLTH-C-CNA")?.tuitionFee, 33000);
  assert.equal(stores.get("subjects").find((s: any) => s.id === "SPEC-COMP")?.courseFeeAmount, 3000);
  assert.deepEqual(stores.get("students"), mockLiveStudents, "Must NEVER alter live students");
  assert.deepEqual(stores.get("fee_bills"), mockLiveBills, "Must NEVER alter live fee bills");

  // Second boot with same release version is an idempotent no-op
  const secondRun = applyCatalogAndFeeChangesToStores(stores);
  assert.equal(secondRun.applied, false);
}

console.log("✅ All Official Fee Structure Schedule & Catalog Sync tests PASSED!");
