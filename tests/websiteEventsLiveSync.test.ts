import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { EastportCollegeDatabase } from "../src/db";
import {
  DEFAULT_COLLEGE_SCHOOL_EVENTS,
  formatSchoolEventForWebsite,
  getFeaturedWebsiteEvent,
  loadPublicGraduationLists,
  loadPublicWebsiteEvents,
  saveAndPublishEventsToWebsite
} from "../src/services/websiteEventsService";
import { GraduationListEntry, GraduationPosting, SchoolEvent } from "../src/types";

const ROOT = path.resolve(process.cwd());

describe("Live Website Events & 11/12/2026 Graduation Ceremony Sync", () => {
  it("1. Official default calendar features the 11/12/2026 Graduation Ceremony as the homepage spotlight", () => {
    const grad = DEFAULT_COLLEGE_SCHOOL_EVENTS.find((ev) => ev.id === "EVT-GRAD-2026");
    assert.ok(grad, "Default events must include EVT-GRAD-2026");
    assert.equal(grad.date, "2026-12-11", "Graduation Ceremony date must be 2026-12-11 (11/12/2026)");
    assert.match(grad.title, /1st Annual Graduation/i, "Must identify this as the 1st Annual Graduation Ceremony");
    assert.equal(grad.location, "Kericho Primary Grounds", "Graduation venue must be Kericho Primary Grounds");
    assert.equal(grad.category, "Graduation");
    assert.equal(grad.publishToWebsite, true);
    assert.equal(grad.featuredOnWebsite, true);

    // Format relative to 2026-12-08 (3 days before ceremony)
    const refDate = new Date(2026, 11, 8);
    const formatted = formatSchoolEventForWebsite(grad, refDate);
    assert.equal(formatted.kenyanDate, "11/12/2026");
    assert.equal(formatted.dayNumber, "11");
    assert.equal(formatted.monthShort, "DEC");
    assert.equal(formatted.year, "2026");
    assert.equal(formatted.daysUntil, 3);
    assert.equal(formatted.countdownLabel, "In 3 Days");

    const publicList = loadPublicWebsiteEvents(null, refDate);
    const featured = getFeaturedWebsiteEvent(publicList);
    assert.ok(featured, "Featured website event must be resolved");
    assert.equal(featured.id, "EVT-GRAD-2026");
    assert.equal(featured.kenyanDate, "11/12/2026");
  });

  it("2. Editing, hiding, and pinning events in ERP publishes directly to website events store", () => {
    const refDate = new Date(2026, 11, 8);
    const customEvents: SchoolEvent[] = [
      {
        id: "EVT-GRAD-2026",
        title: "1st Annual Graduation Ceremony (Updated)",
        description: "Updated gown collection and ceremony arrival time: 07:30 AM.",
        date: "2026-12-11",
        startTime: "08:00",
        endTime: "15:30",
        location: "Kericho Primary Grounds",
        category: "Graduation",
        audience: "All",
        organizer: "Academic Registrar",
        publishToWebsite: true,
        featuredOnWebsite: true
      },
      {
        id: "EVT-INTERNAL-STAFF",
        title: "Internal Senate Moderation Meeting",
        description: "Staff-only internal moderation session.",
        date: "2026-12-09",
        startTime: "14:00",
        endTime: "16:00",
        location: "Boardroom 2nd Floor",
        category: "Meeting",
        audience: "Staff",
        organizer: "Principal",
        publishToWebsite: false,
        featuredOnWebsite: false
      }
    ];

    const saved = saveAndPublishEventsToWebsite(customEvents, "Test Admin");
    assert.equal(saved.length, 2);

    const dbEvents = EastportCollegeDatabase.get<SchoolEvent[]>("events");
    assert.equal(dbEvents.length, 2);
    assert.equal(dbEvents[0].location, "Kericho Primary Grounds");

    // Public website should only receive published events (publishToWebsite !== false)
    const websiteList = loadPublicWebsiteEvents(undefined, refDate);
    assert.equal(websiteList.length, 1, "Internal-only events must be excluded from public website");
    assert.equal(websiteList[0].title, "1st Annual Graduation Ceremony (Updated)");
    assert.equal(websiteList[0].location, "Kericho Primary Grounds");
    assert.equal(websiteList[0].kenyanDate, "11/12/2026");

    // Clean up test memory state
    EastportCollegeDatabase.save("events", [], { skipServerPush: true });
  });

  it("3. PublicWebsiteView, WebsiteCmsModuleView, ModuleViewsController, and App.tsx wire live event sync", () => {
    const publicWebsite = fs.readFileSync(path.join(ROOT, "src/components/PublicWebsiteView.tsx"), "utf8");
    const cmsView = fs.readFileSync(path.join(ROOT, "src/components/WebsiteCmsModuleView.tsx"), "utf8");
    const controller = fs.readFileSync(path.join(ROOT, "src/components/ModuleViewsController.tsx"), "utf8");
    const appTsx = fs.readFileSync(path.join(ROOT, "src/App.tsx"), "utf8");

    assert.match(publicWebsite, /fetchLivePublicEventsAndCms/, "PublicWebsiteView must fetch live events & CMS from backend");
    assert.match(publicWebsite, /featuredWebsiteEvent/, "PublicWebsiteView must render featured upcoming event spotlight");
    assert.ok(!publicWebsite.includes("December 4, 2026"), "Outdated December 4, 2026 graduation date must not remain");

    assert.match(cmsView, /events_calendar/, "WebsiteCmsModuleView must include Tab 7 Events & Graduation editor");
    assert.match(cmsView, /saveAndPublishEventsToWebsite/, "WebsiteCmsModuleView must publish events directly");

    assert.match(controller, /saveAndPublishEventsToWebsite/, "ModuleViewsController must publish edited events directly to website");
    assert.match(controller, /handleToggleEventWebsitePublish/, "ModuleViewsController must allow toggling website visibility per event");
    assert.match(controller, /handleToggleEventWebsiteFeatured/, "ModuleViewsController must allow pinning featured website banner");

    assert.match(appTsx, /eastport_events_updated/, "App.tsx must dispatch eastport_events_updated on server/socket sync");
    assert.match(appTsx, /eastport_website_cms_updated/, "App.tsx must dispatch eastport_website_cms_updated on server/socket sync");
  });

  it("4. Public Graduation List publishes approved/provisional graduands cleanly while stripping private student fields", () => {
    const postings: GraduationPosting[] = [
      {
        id: "GRAD-2026-DEC11",
        title: "1st Annual Graduation & Valedictory Ceremony - Class of 2026",
        graduationYear: 2026,
        graduationDate: "2026-12-11",
        venue: "Kericho Primary Grounds",
        status: "Final List Published",
        publishToWebsite: true,
        publicListScope: "approved_only",
        createdAt: "2026-12-08T10:00:00Z",
        updatedAt: "2026-12-08T10:00:00Z"
      },
      {
        id: "GRAD-DRAFT-HIDDEN",
        title: "Draft Internal Only",
        graduationYear: 2027,
        graduationDate: "2027-12-10",
        venue: "Kericho",
        status: "Draft",
        publishToWebsite: true,
        createdAt: "2026-12-08T10:00:00Z",
        updatedAt: "2026-12-08T10:00:00Z"
      }
    ];

    const entries: GraduationListEntry[] = [
      {
        id: "GLE-1",
        postingId: "GRAD-2026-DEC11",
        studentId: "ST-1",
        admissionNo: "EITC/CNA/001/26",
        fullName: "Faith Chepkemoi",
        gender: "Female",
        phone: "0712345678",
        email: "faith@example.com",
        nationalId: "39123456",
        courseName: "Certified Nurse Assistant (CNA)",
        awardLevel: "Craft Certificate",
        classification: "Distinction",
        feeBalanceSnapshot: 0,
        feeCleared: true,
        listStatus: "Cleared & Approved",
        postedAt: "2026-12-08"
      },
      {
        id: "GLE-2",
        postingId: "GRAD-2026-DEC11",
        studentId: "ST-2",
        admissionNo: "EITC/CNA/002/26",
        fullName: "Deferred Candidate",
        gender: "Male",
        phone: "0799999999",
        courseName: "Certified Nurse Assistant (CNA)",
        awardLevel: "Craft Certificate",
        classification: "Pass",
        feeBalanceSnapshot: 15000,
        feeCleared: false,
        listStatus: "Deferred",
        postedAt: "2026-12-08"
      }
    ];

    const bundles = loadPublicGraduationLists(postings, entries);
    assert.equal(bundles.length, 1, "Draft postings must never appear publicly");
    assert.equal(bundles[0].posting.graduationDate, "2026-12-11");
    assert.equal(bundles[0].totalCount, 1, "Deferred students must never appear on public graduation list");

    const publicGrad = bundles[0].graduands[0] as any;
    assert.equal(publicGrad.fullName, "Faith Chepkemoi");
    assert.equal(publicGrad.admissionNo, "EITC/CNA/001/26");
    assert.equal(publicGrad.phone, undefined, "Private phone number must be stripped from public graduation list");
    assert.equal(publicGrad.email, undefined, "Private email must be stripped from public graduation list");
    assert.equal(publicGrad.nationalId, undefined, "Private nationalId must be stripped from public graduation list");
    assert.equal(publicGrad.feeBalanceSnapshot, undefined, "Private fee balance must be stripped from public graduation list");

    const gradSection = fs.readFileSync(path.join(ROOT, "src/components/GraduationPostingAndListSection.tsx"), "utf8");
    const publicWebsite = fs.readFileSync(path.join(ROOT, "src/components/PublicWebsiteView.tsx"), "utf8");
    assert.match(gradSection, /2026-12-11/, "GraduationPostingAndListSection must default to 2026-12-11");
    assert.match(gradSection, /handleTogglePostingWebsite/, "GraduationPostingAndListSection must wire website publish toggle");
    assert.match(publicWebsite, /graduationListModalOpen/, "PublicWebsiteView must render Official Graduation List modal");
  });
});
