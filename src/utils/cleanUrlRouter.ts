/**
 * Eastport International Training College — Clean URL History Router
 *
 * Eliminates "#" hash fragments from all public website, portal, admissions,
 * graduation list, and standalone routes while automatically normalizing any
 * legacy "#/..." URLs (from older bookmarks, WhatsApp shares, or v1.0.1 APKs)
 * so nothing ever breaks.
 */

export const ROUTE_CHANGE_EVENT = "eastport_route_change";

const WEBSITE_PATH_PREFIXES = [
  "/website",
  "/courses",
  "/about",
  "/admissions",
  "/fees",
  "/campus",
  "/blog",
  "/news",
  "/gazette",
  "/contact",
  "/home",
  "/graduation-list",
  "/graduation"
];

const PORTAL_PATH_PREFIXES = ["/portal", "/login", "/signin", "/erp", "/academics"];

const APPLY_PATH_PREFIXES = [
  "/apply",
  "/online-application",
  "/admissions-portal",
  "/admissions/apply"
];

export function normalizePathname(rawPath: string): string {
  let clean = String(rawPath || "/").trim();
  if (!clean) return "/";
  const hashIdx = clean.indexOf("#");
  if (hashIdx >= 0) {
    const afterHash = clean.slice(hashIdx + 1);
    clean = afterHash.startsWith("/") ? afterHash : clean.slice(0, hashIdx) || "/";
  }
  const queryIdx = clean.indexOf("?");
  if (queryIdx >= 0) {
    clean = clean.slice(0, queryIdx) || "/";
  }
  if (!clean.startsWith("/")) {
    clean = `/${clean}`;
  }
  if (clean.length > 1) {
    clean = clean.replace(/\/+$/, "");
  }
  return clean || "/";
}

/**
 * Extracts normalized pathname from current window location, giving precedence to
 * legacy "#/..." fragments if a user opens an old bookmarked/shared URL.
 */
export function getCurrentRoutePath(): string {
  if (typeof window === "undefined") return "/";
  const hash = window.location.hash || "";
  if (hash.startsWith("#/")) {
    return normalizePathname(hash.slice(1));
  }
  return normalizePathname(window.location.pathname || "/");
}

/**
 * Extracts query string parameters from both `location.search` and any legacy `#/...?...` hash.
 */
export function getCurrentRouteQuery(
  rawUrlOrSearch?: string
): Record<string, string> {
  const params: Record<string, string> = {};
  const parseQueryStr = (qStr: string) => {
    if (!qStr) return;
    const clean = qStr.startsWith("?") ? qStr.slice(1) : qStr;
    clean.split("&").forEach((pair) => {
      if (!pair) return;
      const eqIdx = pair.indexOf("=");
      const rawKey = eqIdx >= 0 ? pair.slice(0, eqIdx) : pair;
      const rawVal = eqIdx >= 0 ? pair.slice(eqIdx + 1) : "";
      if (rawKey) {
        try {
          params[decodeURIComponent(rawKey)] = decodeURIComponent(rawVal);
        } catch {
          params[rawKey] = rawVal;
        }
      }
    });
  };

  if (rawUrlOrSearch !== undefined) {
    const qIdx = rawUrlOrSearch.indexOf("?");
    if (qIdx >= 0) {
      parseQueryStr(rawUrlOrSearch.slice(qIdx + 1));
    }
    return params;
  }

  if (typeof window === "undefined") return params;
  if (window.location.search) {
    parseQueryStr(window.location.search);
  }
  const hash = window.location.hash || "";
  if (hash.startsWith("#/")) {
    const qIdx = hash.indexOf("?");
    if (qIdx >= 0) {
      parseQueryStr(hash.slice(qIdx + 1));
    }
  }
  return params;
}

/**
 * Converts legacy "#/route?query=..." URLs in the browser address bar to clean "/route?query=..."
 * using `history.replaceState` without reloading the page.
 */
export function normalizeLegacyHashUrl(): boolean {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash || "";
  if (!hash.startsWith("#/")) return false;

  const rawTarget = hash.slice(1); // e.g. "/portal" or "/apply?courseId=ABC" or "/website"
  const [rawPath, rawQuery] = rawTarget.split("?");
  let cleanPath = normalizePathname(rawPath);
  if (cleanPath === "/home" || cleanPath === "/website") {
    cleanPath = "/";
  }
  const searchStr = window.location.search
    ? window.location.search
    : rawQuery
      ? `?${rawQuery}`
      : "";
  const nextUrl = `${cleanPath}${searchStr}`;

  try {
    window.history.replaceState({}, "", nextUrl);
    window.dispatchEvent(new CustomEvent(ROUTE_CHANGE_EVENT, { detail: cleanPath }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Navigate cleanly without "#" hash fragments using the HTML5 History API.
 */
export function navigateToCleanRoute(
  targetUrl: string,
  options: { replace?: boolean } = {}
): string {
  let clean = String(targetUrl || "/").trim();
  if (clean.startsWith("#/")) {
    clean = clean.slice(1);
  } else if (clean.startsWith("#")) {
    clean = `/${clean.slice(1)}`;
  }
  const [rawPath, rawQuery] = clean.split("?");
  const normalizedPath = normalizePathname(rawPath);
  const fullTarget = rawQuery ? `${normalizedPath}?${rawQuery}` : normalizedPath;

  if (typeof window !== "undefined") {
    const currentFull = `${normalizePathname(window.location.pathname)}${window.location.search || ""}`;
    if (currentFull !== fullTarget || (window.location.hash && window.location.hash.startsWith("#/"))) {
      try {
        if (options.replace) {
          window.history.replaceState({}, "", fullTarget);
        } else {
          window.history.pushState({}, "", fullTarget);
        }
      } catch {
        // Fallback only in restricted environments
        window.location.assign(fullTarget);
        return normalizedPath;
      }
    }
    window.dispatchEvent(new CustomEvent(ROUTE_CHANGE_EVENT, { detail: normalizedPath }));
  }

  return normalizedPath;
}

export function matchesPathPrefix(path: string, prefixes: string[]): boolean {
  const norm = normalizePathname(path).toLowerCase();
  return prefixes.some((prefix) => norm === prefix || norm.startsWith(`${prefix}/`));
}

export type AppResolvedRoute =
  | "transcript"
  | "marks_audit"
  | "apply"
  | "website"
  | "portal_login"
  | "erp_workspace";

/**
 * Pure route classifier for Eastport College ERP & Public Website.
 */
export function resolveAppRouteKind(
  rawPath: string,
  isLoggedIn: boolean,
  isMobileApkApp: boolean
): AppResolvedRoute {
  const p = normalizePathname(rawPath).toLowerCase();

  if (p === "/report-card" || p.startsWith("/report-card/") || p === "/transcript" || p.startsWith("/transcript/")) {
    return "transcript";
  }

  if (p === "/marks-audit" || p.startsWith("/marks-audit/")) {
    return "marks_audit";
  }

  if (matchesPathPrefix(p, APPLY_PATH_PREFIXES)) {
    return "apply";
  }

  const isExplicitPortalRoute = isMobileApkApp || matchesPathPrefix(p, PORTAL_PATH_PREFIXES);
  const isWebsitePath =
    p === "/" || matchesPathPrefix(p, WEBSITE_PATH_PREFIXES);

  if (!isExplicitPortalRoute && (!isLoggedIn || isWebsitePath)) {
    return "website";
  }

  if (!isLoggedIn) {
    return "portal_login";
  }

  return "erp_workspace";
}
