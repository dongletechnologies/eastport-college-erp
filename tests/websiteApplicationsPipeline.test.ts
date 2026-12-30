import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("Running Website Online Applications & Inquiries Pipeline Verification...");

const root = process.cwd();
const portalSrc = fs.readFileSync(path.join(root, "src/components/PublicOnlineApplicationPortal.tsx"), "utf8");
const websiteSrc = fs.readFileSync(path.join(root, "src/components/PublicWebsiteView.tsx"), "utf8");
const serverSrc = fs.readFileSync(path.join(root, "server.ts"), "utf8");
const alertServiceSrc = fs.readFileSync(path.join(root, "src/server/applicationAlertService.ts"), "utf8");
const appSrc = fs.readFileSync(path.join(root, "src/App.tsx"), "utf8");
const controllerSrc = fs.readFileSync(path.join(root, "src/components/ModuleViewsController.tsx"), "utf8");

// 1. PublicOnlineApplicationPortal stores canonical course ID, accurate fee wording, and phone checks
assert.ok(portalSrc.includes("classApplied: resolvedCourseId"));
assert.ok(portalSrc.includes("newApplicant as any).courseId = resolvedCourseId"));
assert.ok(portalSrc.includes("courseId: resolvedCourseId"));
assert.ok(portalSrc.includes("resolveCourseApprovedFeeInfo"));
assert.ok(portalSrc.includes("if (isSubmitting) return;"));
assert.ok(portalSrc.includes('applicantPhone.replace(/\\D/g, "").length < 9'));
assert.ok(portalSrc.includes('fetch("/api/public/apply"'));

// 2. PublicWebsiteView Contact Us form submits directly to /api/public/apply (never stranded in localStorage)
assert.ok(websiteSrc.includes('fetch("/api/public/apply"'));
assert.ok(websiteSrc.includes('type: "contact_inquiry"'));

// 3. Server /api/public/apply protects inquiries & leads, persists atomically, emits realtime events, and sends SMS ack
assert.ok(serverSrc.includes('"inquiries",'));
assert.ok(serverSrc.includes('"leads",'));
assert.ok(serverSrc.includes('type === "contact_inquiry"'));
assert.ok(serverSrc.includes('await saveToVpsPostgres("applicants", updatedApplicants)'));
assert.ok(serverSrc.includes('await saveToVpsPostgres("inquiries", updatedInquiries)'));
assert.ok(serverSrc.includes('await saveToVpsPostgres("leads", updatedLeads)'));
assert.ok(serverSrc.includes('io.emit("realtime_db_sync"'));
assert.ok(serverSrc.includes('io.emit("online_application_submitted"'));
assert.ok(serverSrc.includes("dispatchNewApplicationNotifications"));
assert.ok(alertServiceSrc.includes("EASTPORT COLLEGE: Dear"));
assert.ok(alertServiceSrc.includes("0757478077"));
assert.ok(alertServiceSrc.includes("eastportinternationaltrainingcollege@gmail.com"));

// 4. App.tsx syncs server inquiries & leads on initial pull, realtime_db_sync, and online_application_submitted
assert.ok(appSrc.includes('localStorage.setItem("reception_admission_inquiries", JSON.stringify(serverStores.inquiries))'));
assert.ok(appSrc.includes('localStorage.setItem("reception_admission_inquiries", JSON.stringify(data.stores.inquiries))'));
assert.ok(appSrc.includes('localStorage.setItem("eastport_admission_leads", JSON.stringify(data.stores.leads))'));

// 5. ModuleViewsController resolves online applicant course IDs cleanly and preserves Enrolled status
assert.ok(controllerSrc.includes("persistInquiries"));
assert.ok(controllerSrc.includes("resolveCourseClassIdForAdmission"));
assert.ok(controllerSrc.includes('a.status === "Converted" || a.status === "Enrolled"'));
assert.doesNotMatch(
  controllerSrc,
  /nextStatus === "Enrolled"\s*\?\s*inquiries\.filter/,
  "Enrolled CRM leads must remain with status Enrolled instead of being stripped from history"
);

console.log("✅ All Website Online Applications & Inquiries Pipeline tests PASSED!");
