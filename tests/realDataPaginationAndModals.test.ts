import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { paginateItems } from "../src/components/PaginationBar";

console.log("Running Real-Data, Pagination & Modal Layout Regression Checks...");

const root = process.cwd();
const indexCss = fs.readFileSync(path.join(root, "src/index.css"), "utf8");
const controllerSrc = fs.readFileSync(path.join(root, "src/components/ModuleViewsController.tsx"), "utf8");
const receptionSrc = fs.readFileSync(path.join(root, "src/components/ReceptionVisitorView.tsx"), "utf8");
const financeSrc = fs.readFileSync(path.join(root, "src/components/SchoolFinanceView.tsx"), "utf8");
const alumniSrc = fs.readFileSync(path.join(root, "src/components/AlumniClearanceView.tsx"), "utf8");
const feeConfigSrc = fs.readFileSync(path.join(root, "src/components/FeeStructureConfigSuite.tsx"), "utf8");
const gradSrc = fs.readFileSync(path.join(root, "src/components/GraduationPostingAndListSection.tsx"), "utf8");
const websiteSrc = fs.readFileSync(path.join(root, "src/components/PublicWebsiteView.tsx"), "utf8");
const dossierSrc = fs.readFileSync(path.join(root, "src/components/StudentDossierModal.tsx"), "utf8");
const massIdSrc = fs.readFileSync(path.join(root, "src/components/MassStudentIdDownloadModal.tsx"), "utf8");

// 1. Real data enforcement: no hardcoded fake inquiry/visitor/call/appointment arrays
assert.ok(!controllerSrc.includes('parentName: "Phyllis Kerubo"'), "Fake INQ-201 fallback must not exist in ModuleViewsController");
assert.ok(!controllerSrc.includes('studentName: "Alex Wambua"'), "Fake INQ-203 fallback must not exist in ModuleViewsController");
assert.ok(!controllerSrc.includes("Nairobi Rural Region"), "Legacy fake Nairobi region placeholder must not exist");
assert.ok(controllerSrc.includes("LEGACY_MOCK_INQUIRY_IDS"), "ModuleViewsController must strip cached legacy mock inquiries");

assert.ok(!receptionSrc.includes('parentName: "Phyllis Kerubo"'), "Fake INQ-201 fallback must not exist in ReceptionVisitorView");
assert.ok(!receptionSrc.includes('callerName: "Mama Chelsea"'), "Fake CALL-302 fallback must not exist in ReceptionVisitorView");
assert.ok(!receptionSrc.includes('fullName: "Erick Otieno"'), "Fake V-101 fallback must not exist in ReceptionVisitorView");
assert.ok(receptionSrc.includes("LEGACY_MOCK_VISITOR_IDS"), "ReceptionVisitorView must strip legacy mock visitor IDs");
assert.ok(receptionSrc.includes("LEGACY_MOCK_APPOINTMENT_IDS"), "ReceptionVisitorView must strip legacy mock appointment IDs");

// 2. Modal centering & sizing: fadeIn must not retain transform+forwards (which breaks position:fixed viewport anchoring)
const fadeInKeyframeBlock = indexCss.match(/@keyframes fadeIn\s*\{[\s\S]*?\}\s*\}/)?.[0] || "";
assert.ok(!fadeInKeyframeBlock.includes("translateY"), "@keyframes fadeIn must not translate elements and trap fixed overlays");
const utilitySection = indexCss.slice(indexCss.indexOf("/* Utility Animation Classes"));
assert.ok(!utilitySection.includes("animate-fadeIn {\n  animation: fadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;"), "animate-fadeIn must not retain animation fill-mode forwards");
assert.ok(!/(^|[\s"'])h-\[90vh\]/.test(controllerSrc), "Report/Marks modals must use max-h-[90vh] instead of fixed h-[90vh]");
assert.ok(!/(^|[\s"'])h-\[93vh\]/.test(websiteSrc), "Public graduation modal must use max-h-[92vh] instead of fixed h-[93vh]");
assert.ok(!/(^|[\s"'])h-\[92vh\]/.test(dossierSrc), "StudentDossierModal must use max-h-[92vh] instead of fixed h-[92vh]");
assert.ok(!/(^|[\s"'])h-\[90vh\]/.test(massIdSrc), "MassStudentIdDownloadModal must use max-h-[90vh] instead of fixed h-[90vh]");

// 3. Pagination unit behavior
const sample = Array.from({ length: 62 }, (_, idx) => idx + 1);
const page1 = paginateItems(sample, 1, 25);
assert.equal(page1.totalPages, 3);
assert.equal(page1.pageItems.length, 25);
assert.equal(page1.startIndex, 1);
assert.equal(page1.endIndex, 25);

const page3 = paginateItems(sample, 3, 25);
assert.equal(page3.pageItems.length, 12);
assert.equal(page3.startIndex, 51);
assert.equal(page3.endIndex, 62);

const clamped = paginateItems(sample, 99, 25);
assert.equal(clamped.currentPage, 3);

const empty = paginateItems([], 2, 25);
assert.equal(empty.currentPage, 1);
assert.equal(empty.totalPages, 1);
assert.equal(empty.startIndex, 0);
assert.equal(empty.endIndex, 0);

// 4. All long tables integrate PaginationBar & paginateItems
assert.ok(controllerSrc.includes("<PaginationBar"), "ModuleViewsController must render PaginationBar");
assert.ok(financeSrc.includes("<PaginationBar"), "SchoolFinanceView must render PaginationBar");
assert.ok(feeConfigSrc.includes("<PaginationBar"), "FeeStructureConfigSuite must render PaginationBar");
assert.ok(feeConfigSrc.includes("<FeeStructureActionsModal"), "FeeStructureConfigSuite must render FeeStructureActionsModal with inline editing");
assert.ok(controllerSrc.includes("paginateItems(filteredAcademicCourses"), "ModuleViewsController must paginate Academic Programmes Catalog");
assert.ok(alumniSrc.includes("<PaginationBar"), "AlumniClearanceView must render PaginationBar");
assert.ok(gradSrc.includes("<PaginationBar"), "GraduationPostingAndListSection must render PaginationBar");
assert.ok(websiteSrc.includes("<PaginationBar"), "PublicWebsiteView graduation table must render PaginationBar");

console.log("✅ All real-data, pagination, and modal sizing checks passed!");
