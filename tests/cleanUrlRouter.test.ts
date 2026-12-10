import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ROUTE_CHANGE_EVENT,
  normalizePathname,
  getCurrentRoutePath,
  getCurrentRouteQuery,
  normalizeLegacyHashUrl,
  navigateToCleanRoute,
  matchesPathPrefix,
  resolveAppRouteKind
} from "../src/utils/cleanUrlRouter";

console.log("Running Clean URL Router & Hash-Free Navigation Test Suite...");

// 1. normalizePathname tests
assert.equal(normalizePathname(""), "/");
assert.equal(normalizePathname("/"), "/");
assert.equal(normalizePathname("/about/"), "/about");
assert.equal(normalizePathname("fees"), "/fees");
assert.equal(normalizePathname("#/portal"), "/portal");
assert.equal(normalizePathname("#/apply?courseId=DCH-01"), "/apply");
assert.equal(normalizePathname("/graduation-list?cohort=2026"), "/graduation-list");

// 2. getCurrentRouteQuery tests (clean search + legacy hash search fallback)
assert.deepEqual(getCurrentRouteQuery("?erp_preview=true&tab=finance"), {
  erp_preview: "true",
  tab: "finance"
});
assert.deepEqual(getCurrentRouteQuery("#/apply?courseId=CERT-02&intake=May"), {
  courseId: "CERT-02",
  intake: "May"
});
assert.deepEqual(getCurrentRouteQuery("/marks-audit?studentId=STU-1&examId=EX-9"), {
  studentId: "STU-1",
  examId: "EX-9"
});

// 3. matchesPathPrefix tests
assert.equal(matchesPathPrefix("/courses", ["/courses"]), true);
assert.equal(matchesPathPrefix("/courses/123", ["/courses"]), true);
assert.equal(matchesPathPrefix("/coursework", ["/courses"]), false);

// 4. resolveAppRouteKind tests — Public Browser
assert.equal(resolveAppRouteKind("/", false, false), "website");
assert.equal(resolveAppRouteKind("/about", false, false), "website");
assert.equal(resolveAppRouteKind("/courses", true, false), "website");
assert.equal(resolveAppRouteKind("/graduation-list", false, false), "website");
assert.equal(resolveAppRouteKind("/graduation", true, false), "website");
assert.equal(resolveAppRouteKind("/blog", false, false), "website");

assert.equal(resolveAppRouteKind("/apply", false, false), "apply");
assert.equal(resolveAppRouteKind("/apply", true, false), "apply");
assert.equal(resolveAppRouteKind("/admissions/apply", false, false), "apply");

assert.equal(resolveAppRouteKind("/transcript", false, false), "transcript");
assert.equal(resolveAppRouteKind("/report-card", true, false), "transcript");
assert.equal(resolveAppRouteKind("/marks-audit", true, false), "marks_audit");

assert.equal(resolveAppRouteKind("/portal", false, false), "portal_login");
assert.equal(resolveAppRouteKind("/portal", true, false), "erp_workspace");
assert.equal(resolveAppRouteKind("/login", false, false), "portal_login");
assert.equal(resolveAppRouteKind("/academics", false, false), "portal_login");
assert.equal(resolveAppRouteKind("/academics", true, false), "erp_workspace");
assert.equal(resolveAppRouteKind("/unknown-page", false, false), "website");
assert.equal(resolveAppRouteKind("/unknown-page", true, false), "erp_workspace");

// 5. resolveAppRouteKind tests — Android APK WebView mode
assert.equal(resolveAppRouteKind("/", false, true), "portal_login");
assert.equal(resolveAppRouteKind("/", true, true), "erp_workspace");
assert.equal(resolveAppRouteKind("/portal", false, true), "portal_login");
assert.equal(resolveAppRouteKind("/apply", false, true), "apply");

// 6. Browser History API normalization & navigation round-trip
{
  const originalWindow = (globalThis as any).window;
  const originalCustomEvent = (globalThis as any).CustomEvent;
  const dispatchedEvents: string[] = [];

  class MockCustomEvent {
    type: string;
    detail: any;
    constructor(type: string, init?: { detail?: any }) {
      this.type = type;
      this.detail = init?.detail;
    }
  }

  const mockLocation = {
    pathname: "/",
    search: "",
    hash: "#/apply?courseId=CNA-01",
    assign(url: string) {
      this.pathname = url;
    }
  };

  const historyCalls: Array<{ mode: string; url: string }> = [];
  const applyUrlToMock = (mode: string, url: string) => {
    historyCalls.push({ mode, url });
    const qIdx = url.indexOf("?");
    mockLocation.pathname = qIdx >= 0 ? url.slice(0, qIdx) : url;
    mockLocation.search = qIdx >= 0 ? url.slice(qIdx) : "";
    mockLocation.hash = "";
  };

  (globalThis as any).CustomEvent = MockCustomEvent;
  (globalThis as any).window = {
    location: mockLocation,
    history: {
      replaceState(_state: any, _title: string, url: string) {
        applyUrlToMock("replace", url);
      },
      pushState(_state: any, _title: string, url: string) {
        applyUrlToMock("push", url);
      }
    },
    dispatchEvent(ev: { type: string }) {
      dispatchedEvents.push(ev.type);
      return true;
    }
  };

  try {
    assert.equal(normalizeLegacyHashUrl(), true);
    assert.equal(mockLocation.pathname, "/apply");
    assert.equal(mockLocation.search, "?courseId=CNA-01");
    assert.equal(mockLocation.hash, "");
    assert.equal(getCurrentRoutePath(), "/apply");
    assert.deepEqual(getCurrentRouteQuery(), { courseId: "CNA-01" });

    // Duplicate call returns false once already normalized
    assert.equal(normalizeLegacyHashUrl(), false);

    // Navigating to a clean route updates pathname without hash and fires event
    const dest = navigateToCleanRoute("/graduation-list");
    assert.equal(dest, "/graduation-list");
    assert.equal(mockLocation.pathname, "/graduation-list");
    assert.equal(mockLocation.hash, "");
    assert.ok(dispatchedEvents.includes(ROUTE_CHANGE_EVENT));

    // Navigating with a legacy hash string automatically strips "#" before pushState
    const portalDest = navigateToCleanRoute("#/portal?erp_preview=true&tab=finance");
    assert.equal(portalDest, "/portal");
    assert.equal(mockLocation.pathname, "/portal");
    assert.equal(mockLocation.search, "?erp_preview=true&tab=finance");
    assert.equal(mockLocation.hash, "");
    assert.ok(historyCalls.every((c) => !c.url.includes("#")));
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as any).window;
    } else {
      (globalThis as any).window = originalWindow;
    }
    if (originalCustomEvent === undefined) {
      delete (globalThis as any).CustomEvent;
    } else {
      (globalThis as any).CustomEvent = originalCustomEvent;
    }
  }
}

// 7. Static source regression checks (no active "#/" routes left in UI or build config)
const root = path.resolve(process.cwd());
const cleanSrcFiles = [
  "src/App.tsx",
  "src/components/PublicWebsiteView.tsx",
  "src/components/LoginView.tsx",
  "src/components/WebsiteCmsModuleView.tsx",
  "src/components/WebsiteCmsModal.tsx",
  "src/components/TranscriptStandalonePage.tsx",
  "src/components/ErpScreenViewModal.tsx",
  "src/components/ModuleViewsController.tsx"
];

for (const rel of cleanSrcFiles) {
  const full = path.join(root, rel);
  const content = fs.readFileSync(full, "utf8");
  const codeLines = content
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("//") && !line.trim().startsWith("*"));
  const activeHashLine = codeLines.find((line) => line.includes("#/"));
  assert.equal(
    activeHashLine,
    undefined,
    `Unexpected active "#/" route found in ${rel}: ${activeHashLine}`
  );
}

const gradleContent = fs.readFileSync(
  path.join(root, "android-app/app/build.gradle"),
  "utf8"
);
assert.ok(
  gradleContent.includes("https://eastportinternationalcollege.ac.ke/portal"),
  "Android PORTAL_URL must point to clean /portal route"
);
assert.ok(
  !gradleContent.includes("#/portal"),
  "Android build.gradle must not use legacy #/portal"
);
assert.ok(
  gradleContent.includes('versionName "1.0.2"'),
  "Android versionName should be updated to 1.0.2"
);

const serverContent = fs.readFileSync(path.join(root, "server.ts"), "utf8");
assert.ok(
  serverContent.includes('app.get("*"'),
  "server.ts must keep SPA catch-all app.get(\"*\", ...) for clean client routes"
);

console.log("✅ All Clean URL Router & Hash-Free Navigation tests PASSED!");
