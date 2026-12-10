/**
 * Eastport International Training College - Live Website Events & Calendar Service
 *
 * Single source of truth connecting the ERP "events" database store (PostgreSQL)
 * with both the Calendar & Events Coordinator, the Website CMS module, and the
 * public college website (including the featured Graduation Ceremony banner).
 */

import { EastportCollegeDatabase } from "../db";
import { GraduationListEntry, GraduationPosting, SchoolEvent } from "../types";

export interface PublicGraduandItem {
  id: string;
  admissionNo: string;
  fullName: string;
  courseName: string;
  schoolDepartment?: string;
  awardLevel: GraduationListEntry["awardLevel"];
  classification: string;
  listStatus: GraduationListEntry["listStatus"];
}

export interface PublicGraduationListBundle {
  posting: GraduationPosting;
  graduands: PublicGraduandItem[];
  totalCount: number;
  approvedCount: number;
  provisionalCount: number;
  courses: string[];
}

export interface WebsiteEventItem {
  id: string;
  rawDate: string;
  displayDate: string;
  kenyanDate: string;
  date: string;
  month: string;
  dayNumber: string;
  monthShort: string;
  year: string;
  startTime?: string;
  endTime?: string;
  title: string;
  category: string;
  badgeColor: string;
  location: string;
  description: string;
  organizer?: string;
  featuredOnWebsite?: boolean;
  publishToWebsite?: boolean;
  ctaLabel?: string;
  daysUntil?: number | null;
  countdownLabel?: string | null;
}

export const EVENT_CATEGORIES: SchoolEvent["category"][] = [
  "Graduation",
  "Academic",
  "Admissions",
  "Exam",
  "Campus Life",
  "Sports",
  "Meeting",
  "Holiday",
  "Co-curricular"
];

/**
 * Official Eastport College default calendar events (used cleanly as fallback
 * when the live "events" store has not yet been populated, or when an admin
 * clicks "Load Official College Calendar" in the Events/CMS editor).
 */
export const DEFAULT_COLLEGE_SCHOOL_EVENTS: SchoolEvent[] = [
  {
    id: "EVT-GRAD-2026",
    title: "1st Annual Graduation & Valedictory Ceremony",
    description:
      "Historic 1st Annual Graduation Ceremony & conferment of Diplomas, Certificates, and Artisan Credentials to the Eastport International Training College Graduating Class of 2026 at Kericho Primary Grounds.",
    date: "2026-12-11",
    startTime: "08:30",
    endTime: "15:00",
    location: "Kericho Primary Grounds",
    category: "Graduation",
    audience: "All",
    organizer: "Office of the Registrar & Academic Dean",
    publishToWebsite: true,
    featuredOnWebsite: true,
    ctaLabel: "View Graduation & Events Calendar"
  },
  {
    id: "EVT-JAN-2027-INTAKE",
    title: "January 2027 Intake Reporting & Orientation Week",
    description:
      "Official reporting for newly admitted Diploma, Craft Certificate, Artisan, and Computer Packages students across all 11 faculties. Includes document verification, Student ID issuance, and clinical/ICT lab orientation.",
    date: "2027-01-11",
    startTime: "08:00",
    endTime: "16:30",
    location: "Chai Plaza 2nd Floor, Kericho CBD",
    category: "Admissions",
    audience: "All",
    organizer: "Admissions Office",
    publishToWebsite: true,
    featuredOnWebsite: false
  },
  {
    id: "EVT-KNEC-REG-2027",
    title: "KNEC March/July 2027 Examination Candidate Registration",
    description:
      "Candidate entry registration, index number verification, and assessment clearance for national KNEC and TVET-CDACC diploma and certificate examinations.",
    date: "2027-02-19",
    startTime: "08:30",
    endTime: "16:00",
    location: "KNEC Examination Desk, Centre 518112",
    category: "Exam",
    audience: "Students",
    organizer: "Examination Office",
    publishToWebsite: true,
    featuredOnWebsite: false
  },
  {
    id: "EVT-INNOVATION-2027",
    title: "Annual South Rift TVET Innovation & Clinical Science Exhibition",
    description:
      "Showcasing student-built clinical tools, software projects, culinary showpieces, and engineering prototypes with industry partners and employers.",
    date: "2027-06-18",
    startTime: "09:00",
    endTime: "16:00",
    location: "Eastport Computer Labs & Chai Plaza Exhibition Floor",
    category: "Campus Life",
    audience: "All",
    organizer: "Dean of Studies",
    publishToWebsite: true,
    featuredOnWebsite: false
  }
];

/**
 * Parse YYYY-MM-DD, DD/MM/YYYY, or natural date strings into a local Date object (midnight).
 */
export function parseEventDateObject(rawDate?: string): Date | null {
  if (!rawDate) return null;
  const trimmed = String(rawDate).trim();
  if (!trimmed) return null;

  // ISO YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10) - 1;
    const d = parseInt(isoMatch[3], 10);
    const dt = new Date(y, m, d);
    return isNaN(dt.getTime()) ? null : dt;
  }

  // Kenyan DD/MM/YYYY
  const keMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (keMatch) {
    const d = parseInt(keMatch[1], 10);
    const m = parseInt(keMatch[2], 10) - 1;
    const y = parseInt(keMatch[3], 10);
    const dt = new Date(y, m, d);
    return isNaN(dt.getTime()) ? null : dt;
  }

  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }
  return null;
}

export function getEventCategoryBadgeColor(category?: string): string {
  const cat = (category || "").toLowerCase();
  if (cat.includes("graduat")) {
    return "bg-amber-50 text-amber-900 border-amber-300";
  }
  if (cat.includes("exam")) {
    return "bg-rose-50 text-rose-800 border-rose-200";
  }
  if (cat.includes("admiss") || cat.includes("holiday") || cat.includes("meeting")) {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (cat.includes("sport") || cat.includes("co-curricular") || cat.includes("campus")) {
    return "bg-sky-50 text-sky-800 border-sky-200";
  }
  return "bg-[#1b2a6b]/8 text-[#1b2a6b] border-[#1b2a6b]/20";
}

export function formatSchoolEventForWebsite(ev: SchoolEvent, referenceNow: Date = new Date()): WebsiteEventItem {
  const parsedDate = parseEventDateObject(ev.date);
  let monthStr = "UPCOMING";
  let monthShort = "TBA";
  let dayNumber = "--";
  let year = "";
  let displayDate = ev.date || "Date TBA";
  let kenyanDate = ev.date || "";
  let daysUntil: number | null = null;
  let countdownLabel: string | null = null;

  if (parsedDate) {
    monthShort = parsedDate.toLocaleString("en-US", { month: "short" }).toUpperCase();
    year = String(parsedDate.getFullYear());
    monthStr = `${monthShort} ${year}`;
    dayNumber = String(parsedDate.getDate()).padStart(2, "0");
    const weekday = parsedDate.toLocaleString("en-US", { weekday: "long" });
    const monthLong = parsedDate.toLocaleString("en-US", { month: "long" });
    displayDate = `${weekday}, ${parsedDate.getDate()} ${monthLong} ${year}`;
    kenyanDate = `${dayNumber}/${String(parsedDate.getMonth() + 1).padStart(2, "0")}/${year}`;

    const todayMidnight = new Date(referenceNow.getFullYear(), referenceNow.getMonth(), referenceNow.getDate());
    const diffDays = Math.round((parsedDate.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
    daysUntil = diffDays;
    if (diffDays === 0) {
      countdownLabel = "Happening Today";
    } else if (diffDays === 1) {
      countdownLabel = "Tomorrow";
    } else if (diffDays > 1 && diffDays <= 90) {
      countdownLabel = `In ${diffDays} Days`;
    } else if (diffDays < 0) {
      countdownLabel = "Completed";
    }
  }

  const timeSuffix =
    ev.startTime && ev.endTime
      ? ` • ${ev.startTime} – ${ev.endTime}`
      : ev.startTime
        ? ` • ${ev.startTime}`
        : "";

  return {
    id: ev.id,
    rawDate: ev.date || "",
    displayDate,
    kenyanDate,
    date: `${displayDate}${timeSuffix}`,
    month: monthStr,
    dayNumber,
    monthShort,
    year,
    startTime: ev.startTime,
    endTime: ev.endTime,
    title: ev.title,
    category: ev.category || "Academic",
    badgeColor: getEventCategoryBadgeColor(ev.category),
    location: ev.location || "Chai Plaza 2nd Floor, Kericho CBD",
    description: ev.description || "",
    organizer: ev.organizer,
    featuredOnWebsite: Boolean(ev.featuredOnWebsite),
    publishToWebsite: ev.publishToWebsite !== false,
    ctaLabel: ev.ctaLabel,
    daysUntil,
    countdownLabel
  };
}

/**
 * Retrieve raw SchoolEvent records from the ERP database store without altering it.
 */
export function getStoredSchoolEvents(): SchoolEvent[] {
  try {
    const dbEvents = EastportCollegeDatabase.get<SchoolEvent[]>("events");
    if (Array.isArray(dbEvents)) {
      return dbEvents.filter((ev) => ev && typeof ev === "object" && ev.id && ev.title);
    }
  } catch (err) {
    console.warn("[WebsiteEvents] Failed to read stored events:", err);
  }
  return [];
}

/**
 * Sort events so featured/upcoming events appear first, followed by chronological upcoming,
 * then past events (most recent first).
 */
export function sortWebsiteEvents(items: WebsiteEventItem[]): WebsiteEventItem[] {
  return [...items].sort((a, b) => {
    const aFeaturedUpcoming = a.featuredOnWebsite && (a.daysUntil === null || a.daysUntil === undefined || a.daysUntil >= 0);
    const bFeaturedUpcoming = b.featuredOnWebsite && (b.daysUntil === null || b.daysUntil === undefined || b.daysUntil >= 0);
    if (aFeaturedUpcoming && !bFeaturedUpcoming) return -1;
    if (!aFeaturedUpcoming && bFeaturedUpcoming) return 1;

    const aUpcoming = a.daysUntil === null || a.daysUntil === undefined || a.daysUntil >= 0;
    const bUpcoming = b.daysUntil === null || b.daysUntil === undefined || b.daysUntil >= 0;
    if (aUpcoming && !bUpcoming) return -1;
    if (!aUpcoming && bUpcoming) return 1;

    const aTime = parseEventDateObject(a.rawDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const bTime = parseEventDateObject(b.rawDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    return aUpcoming ? aTime - bTime : bTime - aTime;
  });
}

/**
 * Load all published website events ready for rendering on PublicWebsiteView.
 * Uses authoritative DB events whenever present; falls back to official defaults
 * (including the 11/12/2026 Graduation Ceremony) when the DB has no events yet.
 */
export function loadPublicWebsiteEvents(
  overrideEvents?: SchoolEvent[] | null,
  referenceNow: Date = new Date()
): WebsiteEventItem[] {
  const source =
    Array.isArray(overrideEvents) && overrideEvents.length > 0
      ? overrideEvents
      : getStoredSchoolEvents();

  const validSource = source.filter((ev) => {
    if (!ev || !ev.title) return false;
    const d = String(ev.date || "").trim();
    if (d === "01/02/2001" || d.includes("2001")) return false;
    return true;
  });

  if (validSource.length > 0) {
    const published = validSource.filter((ev) => ev.publishToWebsite !== false);
    if (published.length > 0) {
      return sortWebsiteEvents(published.map((ev) => formatSchoolEventForWebsite(ev, referenceNow)));
    }
    return [];
  }

  // Fallback to official institutional defaults (includes Graduation Ceremony 11/12/2026)
  return sortWebsiteEvents(
    DEFAULT_COLLEGE_SCHOOL_EVENTS.filter((ev) => ev.publishToWebsite !== false).map((ev) =>
      formatSchoolEventForWebsite(ev, referenceNow)
    )
  );
}

/**
 * Determine the primary spotlight/featured event for the public website homepage banner.
 */
export function getFeaturedWebsiteEvent(events: WebsiteEventItem[]): WebsiteEventItem | null {
  if (!events || events.length === 0) return null;
  const featuredUpcoming = events.find(
    (ev) => ev.featuredOnWebsite && (ev.daysUntil === null || ev.daysUntil === undefined || ev.daysUntil >= 0)
  );
  if (featuredUpcoming) return featuredUpcoming;

  const graduationUpcoming = events.find(
    (ev) =>
      ev.category.toLowerCase().includes("graduat") &&
      (ev.daysUntil === null || ev.daysUntil === undefined || ev.daysUntil >= 0)
  );
  if (graduationUpcoming) return graduationUpcoming;

  const nextUpcoming = events.find(
    (ev) => ev.daysUntil === null || ev.daysUntil === undefined || ev.daysUntil >= 0
  );
  return nextUpcoming || events[0];
}

/**
 * Save events to the authoritative ERP database (PostgreSQL via /api/sync/push + localStorage)
 * and immediately broadcast to the live public website & CMS preview.
 */
export function saveAndPublishEventsToWebsite(
  events: SchoolEvent[],
  actor = "Administrator",
  actionNote?: string
): SchoolEvent[] {
  const stamped = events.map((ev) => ({
    ...ev,
    publishToWebsite: ev.publishToWebsite !== false,
    updatedAt: ev.updatedAt || new Date().toISOString(),
    updatedBy: ev.updatedBy || actor
  }));

  EastportCollegeDatabase.save("events", stamped);

  try {
    if (typeof localStorage !== "undefined") {
      const formatted = loadPublicWebsiteEvents(stamped);
      localStorage.setItem("eastport_events_catalog", JSON.stringify(formatted));
    }
  } catch {
    // Ignore storage quota notice
  }

  EastportCollegeDatabase.logAction(
    "Website Events Published",
    actor,
    actionNote || `Published ${stamped.filter((e) => e.publishToWebsite !== false).length} college events to live website.`,
    "Website & Events"
  );

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("eastport_events_updated", { detail: stamped }));
  }

  return stamped;
}

/**
 * Fetch authoritative public events, website CMS, and published graduation lists
 * directly from the live backend server so external visitors always see the latest ERP updates.
 */
export async function fetchLivePublicEventsAndCms(): Promise<{
  events?: SchoolEvent[];
  websiteCms?: any;
  graduationPostings?: GraduationPosting[];
  graduationListEntries?: GraduationListEntry[];
}> {
  try {
    const resp = await fetch("/api/sync/pull?keys=events,website_cms,graduation_postings,graduation_list_entries", {
      cache: "no-store"
    });
    if (!resp.ok) return {};
    const data = await resp.json();
    const stores = data?.stores || {};
    const result: {
      events?: SchoolEvent[];
      websiteCms?: any;
      graduationPostings?: GraduationPosting[];
      graduationListEntries?: GraduationListEntry[];
    } = {};

    if (Array.isArray(stores.events) && stores.events.length > 0) {
      result.events = stores.events;
      EastportCollegeDatabase.save("events", stores.events, { skipServerPush: true });
    }
    if (stores.website_cms && typeof stores.website_cms === "object" && Object.keys(stores.website_cms).length > 0) {
      result.websiteCms = stores.website_cms;
      EastportCollegeDatabase.save("website_cms", stores.website_cms, { skipServerPush: true });
      try {
        localStorage.setItem("eastport_website_cms", JSON.stringify(stores.website_cms));
      } catch {}
    }
    if (Array.isArray(stores.graduation_postings)) {
      result.graduationPostings = stores.graduation_postings;
      EastportCollegeDatabase.save("graduation_postings", stores.graduation_postings, { skipServerPush: true });
    }
    if (Array.isArray(stores.graduation_list_entries)) {
      result.graduationListEntries = stores.graduation_list_entries;
      EastportCollegeDatabase.save("graduation_list_entries", stores.graduation_list_entries, { skipServerPush: true });
    }
    return result;
  } catch (err) {
    console.warn("[WebsiteEvents] Live public fetch notice:", err);
    return {};
  }
}

export function formatPublicAwardLabel(awardLevel?: string): string {
  const val = String(awardLevel || "").trim();
  if (!val) return "Certificate";
  if (val.toLowerCase() === "craft certificate") return "Certificate";
  return val;
}

/**
 * Load all Graduation Postings that are authorized for public website display,
 * stripping private student fields (phone, email, national ID, fee balances) so
 * only official graduation booklet columns appear publicly.
 */
export function loadPublicGraduationLists(
  overridePostings?: GraduationPosting[] | null,
  overrideEntries?: GraduationListEntry[] | null
): PublicGraduationListBundle[] {
  try {
    const rawPostings =
      Array.isArray(overridePostings)
        ? overridePostings
        : EastportCollegeDatabase.get<GraduationPosting[]>("graduation_postings") || [];
    const rawEntries =
      Array.isArray(overrideEntries)
        ? overrideEntries
        : EastportCollegeDatabase.get<GraduationListEntry[]>("graduation_list_entries") || [];

    if (!Array.isArray(rawPostings) || rawPostings.length === 0) return [];

    const publicPostings = rawPostings
      .filter((p) => {
        if (!p || !p.id || p.status === "Draft") return false;
        if (p.publishToWebsite === true) return true;
        if (p.publishToWebsite === false) return false;
        // Default: Final List Published or Conferred postings are visible unless explicitly hidden
        return p.status === "Final List Published" || p.status === "Conferred";
      })
      .sort((a, b) => (b.graduationDate || "").localeCompare(a.graduationDate || ""));

    return publicPostings.map((posting) => {
      const scope =
        posting.publicListScope ||
        (posting.status === "Provisional List Open" ? "provisional_and_approved" : "approved_only");

      const matching = (Array.isArray(rawEntries) ? rawEntries : [])
        .filter((e) => {
          if (!e || e.postingId !== posting.id) return false;
          if (e.listStatus === "Deferred") return false;
          if (scope === "provisional_and_approved") {
            return (
              e.listStatus === "Provisional" ||
              e.listStatus === "Cleared & Approved" ||
              e.listStatus === "Conferred"
            );
          }
          return e.listStatus === "Cleared & Approved" || e.listStatus === "Conferred";
        })
        .map<PublicGraduandItem>((e) => ({
          id: e.id,
          admissionNo: e.admissionNo || "",
          fullName: e.fullName,
          courseName: e.courseName || "Graduating Class of 2026",
          schoolDepartment: e.schoolDepartment,
          awardLevel: e.awardLevel,
          classification: e.classification,
          listStatus: e.listStatus
        }))
        .sort(
          (a, b) =>
            (a.courseName || "").localeCompare(b.courseName || "") ||
            (a.fullName || "").localeCompare(b.fullName || "")
        );

      const courses = Array.from(new Set(matching.map((m) => m.courseName).filter(Boolean))).sort();
      const approvedCount = matching.filter(
        (m) => m.listStatus === "Cleared & Approved" || m.listStatus === "Conferred"
      ).length;
      const provisionalCount = matching.filter((m) => m.listStatus === "Provisional").length;

      return {
        posting,
        graduands: matching,
        totalCount: matching.length,
        approvedCount,
        provisionalCount,
        courses
      };
    });
  } catch (err) {
    console.warn("[WebsiteEvents] Failed to load public graduation lists:", err);
    return [];
  }
}
