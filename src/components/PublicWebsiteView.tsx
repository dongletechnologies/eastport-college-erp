/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Eastport International Training College (EITC) - Official Institutional Public Website
 * TVETA Accredited Institution | Reg: TVETA/REG/COLLEGE/00341
 * Official KNEC Examination Centre: 518112 | CDACC Assessment Centre: 0350007
 * Location: Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD, Kenya
 * 
 * Multi-Page Academic Web Portal:
 * - Standalone dedicated views with photographic backgrounds: Home, About Us, Courses & Faculties (253), Admissions, Fees & Aid, Campus Life, Contact Us
 * - Clean user-friendly navigation with active tab indicators
 * - Dedicated Contact Us page with full working inquiry/message form
 * - Strictly NO 3D emojis (crisp SVG iconography & institutional typography)
 * - Isolated from portal redirects: NEVER redirects to ERP portal until user clicks "Portal Login"
 */

import React, { useState, useMemo, useEffect } from "react";
import { paginateItems, PaginationBar } from "./PaginationBar";
import {
  GraduationCap,
  BookOpen,
  Building,
  Building2,
  ShieldCheck,
  Award,
  Star,
  Calendar,
  Clock,
  Phone,
  Mail,
  MapPin,
  Search,
  Filter,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ExternalLink,
  Download,
  Users,
  Briefcase,
  Compass,
  FileText,
  Lock,
  Menu,
  X,
  CreditCard,
  Laptop,
  HeartPulse,
  Sparkles,
  HelpCircle,
  Check,
  Send,
  MessageCircle,
  Layers,
  Globe,
  Target,
  Home,
  Info,
  LifeBuoy,
  ArrowLeft,
  AlertCircle,
  Camera,
  Key,
  Maximize2,
  Navigation,
  Newspaper,
  Share2
} from "lucide-react";
import { EASTPORT_COURSES_CATALOG, EASTPORT_SCHOOLS, EastportCollegeDatabase } from "../db";
import { EastportCourse, SchoolEvent, SchoolProfile, UserAccount, UserRole } from "../types";
import { PublicOnlineApplicationPortal } from "./PublicOnlineApplicationPortal";
import { getWebsiteCmsContent, WebsiteCmsContent } from "../services/websiteCmsService";
import {
  WebsiteEventItem,
  PublicGraduationListBundle,
  formatPublicAwardLabel,
  loadPublicWebsiteEvents,
  loadPublicGraduationLists,
  getFeaturedWebsiteEvent,
  fetchLivePublicEventsAndCms
} from "../services/websiteEventsService";
import { WebsiteCmsModal } from "./WebsiteCmsModal";
import { EASTPORT_BLOG_POSTS, EastportBlogPost } from "../data/eastportBlogData";
import {
  OFFICIAL_FEE_STRUCTURE_SECTIONS,
  resolveCourseApprovedFeeInfo,
  syncCoursesWithOfficialFeeSchedule
} from "../data/officialFeeStructureSchedule";
import { getCurrentRoutePath, navigateToCleanRoute, ROUTE_CHANGE_EVENT } from "../utils/cleanUrlRouter";

export type WebsitePageTab =
  | "home"
  | "about"
  | "courses"
  | "admissions"
  | "fees"
  | "campus"
  | "contact"
  | "apply"
  | "blog";

interface PublicWebsiteViewProps {
  onOpenPortalLogin: () => void;
  onOpenApplication?: (courseId?: string) => void;
  currentUser?: UserAccount | null;
  role?: UserRole | string;
}

// Explicitly blocked leadership (College Director Moses Terer & Principal Kipkoech Mutai MUST NOT SEE or edit the CMS)
export const isUserBlockedFromCms = (user?: UserAccount | null, userRole?: UserRole | string): boolean => {
  if (!user && !userRole) return false;
  const name = ((user as any)?.fullName || (user as any)?.full_name || (user as any)?.name || "").toString().toLowerCase().trim();
  const email = (user?.email || "").toString().toLowerCase().trim();
  const id = (user?.id || (user as any)?.userId || "").toString().toUpperCase().trim();
  const r = (user?.role || userRole || "").toString().toLowerCase().trim();

  // Block Director Moses Terer
  if (
    id.includes("TERER") ||
    email.includes("mosestere") ||
    name.includes("terer") ||
    r.includes("director")
  ) {
    return true;
  }

  // Block Principal Kipkoech Mutai
  if (
    id === "USR-ADMIN-MUTAI" ||
    id === "ST-PRIN" ||
    id.includes("MUTAI") ||
    email.includes("benjamin.mutai") ||
    email.includes("kipkoech@") ||
    (name.includes("kipkoech") && name.includes("mutai")) ||
    (name.includes("mutai") && r.includes("principal")) ||
    r.includes("principal")
  ) {
    return true;
  }

  return false;
};

// Website CMS is strictly restricted to the 3 designated Technical Administrators:
// 1. Kevin Obiye (Super Admin)
// 2. Kevin Nyabuto (System Developer / Dongle Technologies)
// 3. Purity Wanjiru (Super Admin / School Admin)
export const isUserAuthorizedForCms = (user?: UserAccount | null, userRole?: UserRole | string): boolean => {
  if (isUserBlockedFromCms(user, userRole)) return false;
  if (!user && !userRole) return false;

  const name = ((user as any)?.fullName || (user as any)?.full_name || (user as any)?.name || "").toString().toLowerCase().trim();
  const email = (user?.email || "").toString().toLowerCase().trim();
  const id = (user?.id || (user as any)?.userId || "").toString().toUpperCase().trim();
  const empNo = ((user as any)?.employeeNo || (user as any)?.staffId || "").toString().toUpperCase().trim();
  const phone = (user?.phone || "").toString().replace(/[^0-9]/g, "");
  const role = (userRole || user?.role || "").toString().toLowerCase().trim();

  // 1. Kevin Nyabuto (System Developer / Dongle Technologies)
  const isKevinNyabuto =
    id === "USR-SUPERADMIN" ||
    id === "DEV-001" ||
    empNo === "DEV-001" ||
    email.includes("dongletechnologies@gmail.com") ||
    email.includes("nyabuto@eastportcollege") ||
    (phone.length >= 8 && "0704247729".includes(phone.slice(-8))) ||
    name.includes("nyabuto") ||
    role === "system developer" ||
    role === UserRole.SYSTEM_DEVELOPER.toLowerCase();

  // 2. Kevin Obiye (Super Admin)
  const isKevinObiye =
    id === "USR-ADMIN-OBIYE" ||
    id === "ADM-OBIYE-001" ||
    empNo === "ADM-OBIYE-001" ||
    email.includes("kevin.obiye") ||
    email.includes("obiye@eastportcollege") ||
    email.includes("admin@eastportcollege") ||
    (phone.length >= 8 && "0701863116".includes(phone.slice(-8))) ||
    name.includes("obiye") ||
    name.includes("obie") ||
    role === "super admin" ||
    role === UserRole.SUPER_ADMIN.toLowerCase();

  // 3. Purity Wanjiru (Super Admin / School Admin)
  const isPurityWanjiru =
    id === "USR-ADMIN-PURITY" ||
    id === "DNG-ADM-002" ||
    empNo === "DNG-ADM-002" ||
    email.includes("purity.wanjiru") ||
    email.includes("purity@eastportcollege") ||
    (phone.length >= 8 && "0795227216".includes(phone.slice(-8))) ||
    (name.includes("purity") && name.includes("wanjiru")) ||
    name === "purity wanjiru";

  return isKevinNyabuto || isKevinObiye || isPurityWanjiru;
};

const loadWebsiteCourses = (): EastportCourse[] => {
  try {
    const dbCourses = EastportCollegeDatabase.get<EastportCourse[]>("courses");
    if (dbCourses && Array.isArray(dbCourses) && dbCourses.length > 0) {
      return syncCoursesWithOfficialFeeSchedule(dbCourses);
    }
    const stored = localStorage.getItem("eastport_courses_catalog");
    if (stored) return syncCoursesWithOfficialFeeSchedule(JSON.parse(stored));
  } catch {}
  return syncCoursesWithOfficialFeeSchedule(EASTPORT_COURSES_CATALOG);
};

export interface CourseAccreditationInfo {
  type: "approved_tvet" | "short_course" | "international";
  badgeLabel: string;
  badgeClass: string;
  fullDesc: string;
}

export const getCourseAccreditationCategory = (course: EastportCourse): CourseAccreditationInfo => {
  const body = (course.examBody || "").toUpperCase();
  const isInternal = body.includes("INTERNAL") || body.includes("EASTPORT") || body.includes("EITC") || body.includes("PROPOSED");
  const isIntl = body.includes("ABMA") || body.includes("ABE") || body.includes("ICM") || body.includes("IELTS") || body.includes("DELF") || body.includes("GOETHE");

  if ((body.includes("KNEC") || body.includes("CDACC") || body.includes("KASNEB") || body.includes("NITA") || body.includes("HRMPEB")) && !isInternal) {
    return {
      type: "approved_tvet",
      badgeLabel: "Approved TVET Qualification",
      badgeClass: "text-emerald-800 bg-emerald-50 border-emerald-300",
      fullDesc: "Accredited National Curriculum examined by KNEC / TVET-CDACC / KASNEB / NITA"
    };
  }
  if (isIntl) {
    return {
      type: "international",
      badgeLabel: "International Certification",
      badgeClass: "text-[#1b2a6b] bg-[#1b2a6b]/8 border-[#1b2a6b]/25",
      fullDesc: "UK / International examining board curriculum (ABMA / ABE / ICM / European Framework)"
    };
  }
  return {
    type: "short_course",
    badgeLabel: "Career Short Course",
    badgeClass: "text-amber-800 bg-amber-50 border-amber-300",
    fullDesc: "Practical Industry Short Course & Institutional Certificate"
  };
};

export type { WebsiteEventItem };
export const loadWebsiteEvents = (): WebsiteEventItem[] => loadPublicWebsiteEvents();

export const PublicWebsiteView: React.FC<PublicWebsiteViewProps> = ({
  onOpenPortalLogin,
  onOpenApplication,
  currentUser,
  role
}) => {
  // Institutional Profile State
  const profile: SchoolProfile = useMemo(() => {
    try {
      const p = EastportCollegeDatabase.get<SchoolProfile>("profile");
      if (p && p.name) return p;
    } catch {}
    return {
      name: "Eastport International Training College",
      motto: "Excellence in Professional Skills, Technology & Innovation",
      address: "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD",
      phone: "0757 478 077 / 0787 185 959",
      email: "admissions@eastportinternationalcollege.ac.ke",
      website: "eastportinternationalcollege.ac.ke",
      moeRegNumber: "TVETA/REG/COLLEGE/00341"
    } as SchoolProfile;
  }, []);

  // Real-time synchronized course catalog (Auto-syncs with College ERP system)
  const [allCourses, setAllCourses] = useState<EastportCourse[]>(() => loadWebsiteCourses());

  useEffect(() => {
    const handleCoursesSync = (e: any) => {
      if (e?.detail && Array.isArray(e.detail) && e.detail.length > 0) {
        setAllCourses(e.detail);
      } else {
        setAllCourses(loadWebsiteCourses());
      }
    };
    window.addEventListener("eastport_courses_updated", handleCoursesSync);
    window.addEventListener("storage", handleCoursesSync);
    return () => {
      window.removeEventListener("eastport_courses_updated", handleCoursesSync);
      window.removeEventListener("storage", handleCoursesSync);
    };
  }, []);

  // CMS Technical Authorization State:
  // Strictly restricted to the Top 3 Administrators:
  // 1. Kevin Nyabuto (System Developer / Dongle Technologies)
  // 2. Kevin Obiye (Super Admin)
  // 3. Purity Wanjiru (Super Admin / School Admin)
  //
  // CRITICAL SECURITY RULE:
  // "Edit Photos & Copy" button MUST ONLY BE VISIBLE TO THE TOP 3 ADMINS AFTER THEY LOG IN.
  // All other people accessing the site (unauthenticated visitors/guests, students, teachers,
  // parents, staff, Director Moses Terer, Principal Kipkoech Mutai) MUST NOT SEE THIS AT ALL!
  const isBlockedExecutive = isUserBlockedFromCms(currentUser, role);
  const isCmsAuthorizedUser = isUserAuthorizedForCms(currentUser, role);

  // Must be logged in (currentUser exists), must be authorized top 3 admin, and must NOT be blocked executive
  const isTop3AdminLoggedIn = Boolean(currentUser) && isCmsAuthorizedUser && !isBlockedExecutive;
  const canShowCmsButtons = isTop3AdminLoggedIn;
  const isCmsEditorActive = isTop3AdminLoggedIn;

  // Website Dynamic CMS Content & Photos State
  const [cmsContent, setCmsContent] = useState<WebsiteCmsContent>(() => getWebsiteCmsContent());
  const [cmsModalOpen, setCmsModalOpen] = useState(false);
  const [topAdminAuthModalOpen, setTopAdminAuthModalOpen] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState("");
  const [adminAuthError, setAdminAuthError] = useState("");

  const handleOpenCmsModal = () => {
    if (!isTop3AdminLoggedIn) {
      alert("Access Denied: Website CMS editing is strictly restricted to authorized system administrators.");
      return;
    }
    setCmsModalOpen(true);
  };

  const handleVerifyTopAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBlockedExecutive) {
      setAdminAuthError("Access Denied: This console is reserved for authorized system administrators.");
      return;
    }
    const code = adminPasscode.trim();
    if (code === "Dongle2026!" || code === "1234" || code.toLowerCase() === "eastport2026" || code === "518112" || code === "0350007" || code === "401002") {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("eastport_cms_authorized_authenticated", "true");
      }
      setTopAdminAuthModalOpen(false);
      setAdminPasscode("");
      setAdminAuthError("");
      setCmsModalOpen(true);
    } else {
      setAdminAuthError("Invalid Administrator Passcode. Website editing is restricted to authorized system administrators.");
    }
  };

  // Active Multi-Page Navigation State (Clean Path Routing — Zero "#")
  const [activePage, setActivePage] = useState<WebsitePageTab>(() => {
    if (typeof window !== "undefined") {
      const p = getCurrentRoutePath().toLowerCase();
      if (p.includes("about") || p.includes("course") || p.includes("facult")) return "about";
      if (p.includes("admission") || p.includes("apply-guide")) return "admissions";
      if (p.includes("fee") || p.includes("aid")) return "fees";
      if (p.includes("campus") || p.includes("life")) return "campus";
      if (p.includes("blog") || p.includes("news") || p.includes("gazette")) return "blog";
      if (p.includes("contact")) return "contact";
      if (p.includes("apply") && !p.includes("guide")) return "apply";
    }
    return "home";
  });

  // Sync Clean Browser Path without "#" fragments or page reloads
  const navigateToPage = (page: WebsitePageTab | "courses" | "campus", sectionId?: string) => {
    if (page === "courses" || page === "campus") {
      setActivePage("about");
      if (typeof window !== "undefined") {
        navigateToCleanRoute(page === "courses" ? "/courses" : "/campus");
      }
      const targetId = page === "courses" ? "courses-catalog" : "campus-life";
      const scrollToTarget = (attemptsLeft = 8) => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        } else if (attemptsLeft > 0) {
          setTimeout(() => scrollToTarget(attemptsLeft - 1), 50);
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      };
      setTimeout(() => scrollToTarget(8), 50);
    } else {
      setActivePage(page as WebsitePageTab);
      if (typeof window !== "undefined") {
        navigateToCleanRoute(page === "home" ? "/" : `/${page}`);
      }
      if (sectionId) {
        const scrollToTarget = (attemptsLeft = 8) => {
          const el = document.getElementById(sectionId);
          if (el) {
            el.scrollIntoView({ behavior: "smooth" });
          } else if (attemptsLeft > 0) {
            setTimeout(() => scrollToTarget(attemptsLeft - 1), 50);
          } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        };
        setTimeout(() => scrollToTarget(8), 50);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
    setMobileMenuOpen(false);
  };

  // Listen to browser back/forward and clean route changes while on the website
  useEffect(() => {
    const handleRouteSync = () => {
      const p = getCurrentRoutePath().toLowerCase();
      if (p.includes("graduation-list") || p === "/graduation") {
        setActivePage("home");
        setGraduationListModalOpen(true);
        return;
      }
      if (p.includes("about") || p.includes("course") || p.includes("facult") || p.includes("campus") || p.includes("profile") || p.includes("vision") || p.includes("mission")) {
        setActivePage("about");
        if (p.includes("course") || p.includes("facult")) {
          setTimeout(() => {
            document.getElementById("courses-catalog")?.scrollIntoView({ behavior: "smooth" });
          }, 100);
        } else if (p.includes("campus") || p.includes("life") || p.includes("hostel")) {
          setTimeout(() => {
            document.getElementById("campus-life")?.scrollIntoView({ behavior: "smooth" });
          }, 100);
        }
      }
      else if (p.includes("admission")) setActivePage("admissions");
      else if (p.includes("fee") || p.includes("aid")) setActivePage("fees");
      else if (p.includes("blog") || p.includes("news") || p.includes("gazette")) setActivePage("blog");
      else if (p.includes("contact")) setActivePage("contact");
      else if (p.includes("apply")) setActivePage("apply");
      else if (p.includes("home") || p.includes("website") || p === "/" || p === "") setActivePage("home");
    };
    window.addEventListener("popstate", handleRouteSync);
    window.addEventListener("hashchange", handleRouteSync);
    window.addEventListener(ROUTE_CHANGE_EVENT, handleRouteSync);
    return () => {
      window.removeEventListener("popstate", handleRouteSync);
      window.removeEventListener("hashchange", handleRouteSync);
      window.removeEventListener(ROUTE_CHANGE_EVENT, handleRouteSync);
    };
  }, []);

  // Mobile Menu Drawer State
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Course Details Modal State
  const [selectedCourseForModal, setSelectedCourseForModal] = useState<EastportCourse | null>(null);

  // Application Portal Direct Course Pre-selection
  const [applicationInitialCourseId, setApplicationInitialCourseId] = useState<string>("");

  // Course Directory Filter States
  const [selectedSchool, setSelectedSchool] = useState<string>("All");
  const [selectedLevel, setSelectedLevel] = useState<string>("All");
  const [selectedExamBody, setSelectedExamBody] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 12;

  // Home Page 5-Photo Carousel State (Automatic Smooth Crossfade)
  const [currentHomeHeroIndex, setCurrentHomeHeroIndex] = useState(0);

  const homeHeroPhotos = useMemo(() => [
    {
      url: cmsContent.homeHeroBg || "/photos/home-hero-welcome.jpg",
      tag: "Main Campus",
      title: "Chai Plaza Kericho Campus",
      desc: "Institutional Headquarters, TVETA Centre 00341 & Admissions Desk"
    },
    {
      url: "/photos/home-hero-health.jpg",
      tag: "Health Sciences",
      title: "Clinical Simulation & Skills Laboratories",
      desc: "Perioperative Theatre Technology, Phlebotomy & Caregiver Wards"
    },
    {
      url: "/photos/home-hero-ict.jpg",
      tag: "School of ICT",
      title: "High-Speed Computing Suites & Network Labs",
      desc: "Software Engineering, Cybersecurity, Data Science & Mass Communication"
    },
    {
      url: "/photos/home-hero-hospitality.jpg",
      tag: "Hospitality",
      title: "Commercial Culinary Studio & Bakery Production",
      desc: "Food & Beverage Production, Pastry Arts & International Tourism"
    },
    {
      url: "/photos/home-hero-graduation.jpg",
      tag: "Graduation",
      title: "100% TVETA & KNEC Examination Certification",
      desc: "Mandatory 3-Month Industry Placements with Corporate & Clinical Partners"
    }
  ], [cmsContent.homeHeroBg]);

  // Proactively preload all hero photos into memory on mount for instant zero-lag transitions
  useEffect(() => {
    homeHeroPhotos.forEach((photo) => {
      const img = new Image();
      img.src = photo.url;
    });
  }, [homeHeroPhotos]);

  // Auto-advance Home Hero photos every 6 seconds continuously unless paused by user
  useEffect(() => {
    if (activePage !== "home") return;
    const timer = setInterval(() => {
      setCurrentHomeHeroIndex((prev) => (prev + 1) % homeHeroPhotos.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [activePage, homeHeroPhotos.length]);

  // Contact Us Page Interactive Form State
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactCounty, setContactCounty] = useState("Kericho");
  const [contactCourseInterest, setContactCourseInterest] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(0);

  // Blog & Gazette States
  const [selectedBlogPost, setSelectedBlogPost] = useState<EastportBlogPost | null>(null);
  const [blogCategoryFilter, setBlogCategoryFilter] = useState<string>("All");
  const [blogSearchQuery, setBlogSearchQuery] = useState<string>("");

  // Official Fee Structure Filter States (/fees)
  const [feeScheduleCategory, setFeeScheduleCategory] = useState<string>("all");
  const [feeScheduleSearch, setFeeScheduleSearch] = useState<string>("");

  // Synchronize CMS updates across components
  useEffect(() => {
    const handleCmsUpdate = (e: Event) => {
      const customEv = e as CustomEvent<WebsiteCmsContent>;
      if (customEv.detail) {
        setCmsContent(customEv.detail);
      } else {
        setCmsContent(getWebsiteCmsContent());
      }
    };
    window.addEventListener("eastport_website_cms_updated", handleCmsUpdate);
    return () => window.removeEventListener("eastport_website_cms_updated", handleCmsUpdate);
  }, []);

  // Calendar of Events Modal State
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [calendarCategoryFilter, setCalendarCategoryFilter] = useState<string>("all");

  // Official Public Graduation List Modal State (Live-synced from ERP Graduation Module & /graduation-list route)
  const [graduationListModalOpen, setGraduationListModalOpen] = useState(() => {
    if (typeof window !== "undefined") {
      const p = getCurrentRoutePath().toLowerCase();
      return p === "/graduation-list" || p === "/graduation";
    }
    return false;
  });
  const openGraduationListModal = () => {
    setPublicGradSearch("");
    setPublicGradCourseFilter("All");
    setGraduationListModalOpen(true);
    if (typeof window !== "undefined") {
      navigateToCleanRoute("/graduation-list");
    }
  };
  const closeGraduationListModal = () => {
    setGraduationListModalOpen(false);
    if (typeof window !== "undefined") {
      const p = getCurrentRoutePath().toLowerCase();
      if (p === "/graduation-list" || p === "/graduation") {
        navigateToCleanRoute("/");
      }
    }
  };
  const [publicGraduationLists, setPublicGraduationLists] = useState<PublicGraduationListBundle[]>(() =>
    loadPublicGraduationLists()
  );
  const [selectedPublicGradPostingId, setSelectedPublicGradPostingId] = useState<string>("");
  const [publicGradSearch, setPublicGradSearch] = useState<string>("");
  const [publicGradCourseFilter, setPublicGradCourseFilter] = useState<string>("All");
  const [publicGradViewMode, setPublicGradViewMode] = useState<"table" | "grouped">("grouped");
  const [publicGradPage, setPublicGradPage] = useState<number>(1);
  const [publicGradPageSize, setPublicGradPageSize] = useState<number>(25);
  const [showPublicGradDetails, setShowPublicGradDetails] = useState<boolean>(false);

  useEffect(() => {
    setPublicGradPage(1);
  }, [publicGradSearch, publicGradCourseFilter, selectedPublicGradPostingId, publicGradViewMode]);

  // Newsletter Subscription State
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterRole, setNewsletterRole] = useState("Prospective Student");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [isGazetteFullScreen, setIsGazetteFullScreen] = useState(false);

  // Dynamic College Academic Calendar (Synchronized live from Eastport ERP events database)
  const [websiteEvents, setWebsiteEvents] = useState<WebsiteEventItem[]>(() => loadPublicWebsiteEvents());

  useEffect(() => {
    let active = true;
    const handleEventsSync = (e?: Event) => {
      const customEv = e as CustomEvent<SchoolEvent[]> | undefined;
      if (customEv?.detail && Array.isArray(customEv.detail)) {
        setWebsiteEvents(loadPublicWebsiteEvents(customEv.detail));
      } else {
        setWebsiteEvents(loadPublicWebsiteEvents());
      }
    };
    const handleGraduationSync = () => {
      setPublicGraduationLists(loadPublicGraduationLists());
    };

    // Hydrate directly from live backend server so external visitors always get the latest ERP-published events, CMS & graduation lists
    fetchLivePublicEventsAndCms().then(({ events: liveEvents, websiteCms, graduationPostings, graduationListEntries }) => {
      if (!active) return;
      if (liveEvents && liveEvents.length > 0) {
        setWebsiteEvents(loadPublicWebsiteEvents(liveEvents));
      }
      if (websiteCms) {
        setCmsContent(getWebsiteCmsContent());
      }
      if (graduationPostings || graduationListEntries) {
        setPublicGraduationLists(loadPublicGraduationLists(graduationPostings, graduationListEntries));
      }
    });

    window.addEventListener("eastport_events_updated", handleEventsSync);
    window.addEventListener("eastport_graduation_synced", handleGraduationSync);
    window.addEventListener("storage", handleEventsSync);
    window.addEventListener("storage", handleGraduationSync);
    return () => {
      active = false;
      window.removeEventListener("eastport_events_updated", handleEventsSync);
      window.removeEventListener("eastport_graduation_synced", handleGraduationSync);
      window.removeEventListener("storage", handleEventsSync);
      window.removeEventListener("storage", handleGraduationSync);
    };
  }, []);

  const activePublicGradBundle = useMemo(() => {
    if (publicGraduationLists.length === 0) return null;
    if (selectedPublicGradPostingId) {
      const match = publicGraduationLists.find((b) => b.posting.id === selectedPublicGradPostingId);
      if (match) return match;
    }
    return publicGraduationLists[0];
  }, [publicGraduationLists, selectedPublicGradPostingId]);

  const filteredPublicGraduands = useMemo(() => {
    if (!activePublicGradBundle) return [];
    const q = publicGradSearch.trim().toLowerCase();
    return activePublicGradBundle.graduands.filter((g) => {
      const matchSearch =
        !q ||
        g.fullName.toLowerCase().includes(q) ||
        g.admissionNo.toLowerCase().includes(q) ||
        g.courseName.toLowerCase().includes(q);
      const matchCourse = publicGradCourseFilter === "All" || g.courseName === publicGradCourseFilter;
      return matchSearch && matchCourse;
    });
  }, [activePublicGradBundle, publicGradSearch, publicGradCourseFilter]);

  const groupedPublicGraduands = useMemo(() => {
    const map = new Map<string, typeof filteredPublicGraduands>();
    filteredPublicGraduands.forEach((g) => {
      const key = g.courseName || "General Program";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(g);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredPublicGraduands]);

  // Featured homepage spotlight event (e.g. Upcoming Graduation Ceremony on 11/12/2026)
  const featuredWebsiteEvent = useMemo(() => getFeaturedWebsiteEvent(websiteEvents), [websiteEvents]);

  // Dynamically derived event categories for category pills
  const availableEventCategories = useMemo(() => {
    const cats = Array.from(new Set(websiteEvents.map(e => e.category).filter(Boolean)));
    return ["all", ...cats];
  }, [websiteEvents]);

  // Handle Newsletter Submission
  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes("@")) {
      alert("Please provide a valid email address to subscribe.");
      return;
    }
    try {
      const existing = JSON.parse(localStorage.getItem("eastport_newsletter_subscribers") || "[]");
      existing.push({
        email: newsletterEmail.trim(),
        role: newsletterRole,
        date: new Date().toISOString()
      });
      localStorage.setItem("eastport_newsletter_subscribers", JSON.stringify(existing));
    } catch {
      // Ignore storage errors
    }
    setNewsletterSubscribed(true);
  };

  // Filtered Courses Calculation
  const filteredCourses = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allCourses.filter((course) => {
      if (selectedSchool !== "All" && course.school !== selectedSchool) return false;

      if (selectedLevel !== "All") {
        const lvl = (course.level || "").toLowerCase();
        if (selectedLevel === "Diploma" && !lvl.includes("diploma")) return false;
        if (selectedLevel === "Certificate" && !lvl.includes("certificate") && !lvl.includes("craft")) return false;
        if (selectedLevel === "Artisan" && !lvl.includes("artisan")) return false;
        if (selectedLevel === "Short Course" && !lvl.includes("short") && !lvl.includes("professional")) return false;
      }

      if (selectedExamBody !== "All") {
        const body = (course.examBody || "").toLowerCase();
        const acc = getCourseAccreditationCategory(course);
        if (selectedExamBody === "Approved" && acc.type !== "approved_tvet") return false;
        if (selectedExamBody === "Short Course" && acc.type !== "short_course") return false;
        if (selectedExamBody === "International" && acc.type !== "international") return false;
        if (selectedExamBody === "TVET-CDACC" && !body.includes("cdacc")) return false;
        if (selectedExamBody === "KNEC" && !body.includes("knec")) return false;
        if (selectedExamBody === "KASNEB" && !body.includes("kasneb")) return false;
        if (selectedExamBody === "NITA" && !body.includes("nita")) return false;
      }

      if (q) {
        const matchTitle = (course.name || "").toLowerCase().includes(q);
        const matchCode = (course.code || "").toLowerCase().includes(q);
        const matchSchool = (course.school || "").toLowerCase().includes(q);
        const matchReq = (course.kcsePrerequisite || "").toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchSchool && !matchReq) return false;
      }

      return true;
    });
  }, [allCourses, selectedSchool, selectedLevel, selectedExamBody, searchQuery]);

  // Pagination Slice
  const totalPages = Math.ceil(filteredCourses.length / pageSize) || 1;
  const paginatedCourses = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCourses.slice(start, start + pageSize);
  }, [filteredCourses, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedSchool, selectedLevel, selectedExamBody, searchQuery]);

  // Launch Application Form with pre-selected course
  const handleLaunchApplication = (courseId?: string) => {
    if (onOpenApplication) {
      onOpenApplication(courseId);
    } else {
      setApplicationInitialCourseId(courseId || "");
      navigateToPage("apply");
    }
  };

  // Handle Contact Page Form Submission (Persists directly to live VPS PostgreSQL via POST /api/public/apply)
  const handleContactFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = contactName.trim();
    const cleanPhone = contactPhone.trim();
    if (!cleanName || cleanPhone.replace(/\D/g, "").length < 9) {
      alert("Please provide your full legal name and a valid Kenyan mobile phone number (e.g. 0712 345 678).");
      return;
    }

    const inqId = `WEB-INQ-${Date.now().toString().slice(-6)}`;
    const todayIso = new Date().toISOString().split("T")[0];
    const submittedAt = new Date().toISOString();

    const inquiryRecord = {
      id: inqId,
      studentName: cleanName,
      parentName: cleanName,
      phone: cleanPhone,
      email: contactEmail.trim() || "not_provided@portal.com",
      intendedGrade: contactCourseInterest || "General Admissions Inquiry",
      status: "New",
      source: "Website",
      notes: `${contactMessage.trim() || "Online inquiry from Contact Us page."} | County: ${contactCounty}`,
      dateCreated: todayIso,
      submittedAt
    };

    const newLead = {
      id: inqId,
      studentName: cleanName,
      parentName: cleanName,
      phone: cleanPhone,
      email: contactEmail.trim(),
      county: contactCounty,
      gradeApplying: contactCourseInterest || "General Inquiry",
      message: contactMessage.trim(),
      source: "Website Contact Us Page",
      stage: "website_inquiry",
      leadScore: 90,
      createdDate: new Date().toLocaleDateString("en-GB"),
      submittedAt
    };

    try {
      const resp = await fetch("/api/public/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "contact_inquiry",
          inquiry: inquiryRecord,
          lead: newLead
        })
      });
      if (!resp.ok) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson.error || `Server returned HTTP ${resp.status}`);
      }
    } catch (err: any) {
      alert(
        `Unable to send your message to Eastport Admissions right now (${err?.message || "Network error"}). Please check your internet connection or call 0757 478 077.`
      );
      return;
    }

    try {
      const existingInq = EastportCollegeDatabase.get<any[]>("inquiries" as any) || [];
      EastportCollegeDatabase.save("inquiries" as any, [inquiryRecord, ...existingInq.filter((i: any) => i?.id !== inqId)], {
        skipServerPush: true
      });
      const existingLeads = EastportCollegeDatabase.get<any[]>("leads" as any) || [];
      EastportCollegeDatabase.save("leads" as any, [newLead, ...existingLeads.filter((l: any) => l?.id !== inqId)], {
        skipServerPush: true
      });
      window.dispatchEvent(new CustomEvent("admissions_application_submitted", {
        detail: { inquiry: inquiryRecord, lead: newLead }
      }));
    } catch {}

    setContactSubmitted(true);
    setTimeout(() => {
      setContactName("");
      setContactPhone("");
      setContactEmail("");
      setContactCourseInterest("");
      setContactMessage("");
      setContactSubmitted(false);
    }, 6000);
  };

  // FAQ Items for Contact Page
  const faqItems = [
    {
      q: "Can I apply with my KCSE result slip if my certificate is not yet issued?",
      a: "Yes! Eastport accepts official KCSE Result Slips certified by your secondary school principal for immediate provisional admission and registration into our January 2027 and May 2027 cohorts."
    },
    {
      q: "Is Eastport International Training College fully accredited by TVETA and KNEC?",
      a: "Yes. Eastport is legally registered and licensed under the TVET Act by the Technical and Vocational Education and Training Authority (TVETA/REG/COLLEGE/00341), serves as an official KNEC Examination Centre (Centre No. 518112), and an accredited TVET-CDACC Assessment Centre (Centre No. 0350007)."
    },
    {
      q: "Can I pay my tuition fees in monthly or termly installments?",
      a: "Yes. We offer a flexible 3-milestone termly installment policy (50% on reporting, 30% before mid-term assessments, and 20% before final exam access cards). We also accept Kericho County and NG-CDF bursary cheques."
    },
    {
      q: "Are hostel accommodations available for students coming from outside Kericho?",
      a: "Yes. Our student welfare office coordinates verified, secure student hostels located within 5 to 10 minutes walking distance of Chai Plaza in Kericho CBD."
    },
    {
      q: "What study modes are offered for working professionals?",
      a: "We offer Full-Time Day Regular classes, Evening Classes (5:30 PM - 8:00 PM), Saturday Intensives, and Distance Blended E-Learning across all business, ICT, and management qualifications."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-[#1b2a6b] selection:text-white flex flex-col">
      {/* 1. TOP OFFICIAL CONTACT & UTILITY STRIP (LIGHT, CLEAN & RESPONSIVE) */}
      <div className="bg-slate-50 text-slate-700 text-xs py-1.5 sm:py-2 px-3 sm:px-4 border-b border-slate-200 shrink-0">
        <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto flex items-center justify-end gap-2 sm:gap-3 text-[11px] flex-wrap px-4 sm:px-6 lg:px-10 2xl:px-16">
          {/* Quick Actions, Hotlines & Portal Login */}
          <div className="flex items-center gap-2 sm:gap-3 text-[11px] flex-wrap justify-end w-full sm:w-auto">
            {/* Social Media Integration */}
            <div className="hidden sm:flex items-center gap-2 pr-2 border-r border-slate-200 text-slate-500">
              <a href={cmsContent.facebookUrl || "https://facebook.com/EastportCollegeKericho"} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors p-1" title="Facebook" aria-label="Facebook">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </a>
              <a href={cmsContent.twitterUrl || "https://twitter.com/EastportCollege"} target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 transition-colors p-1" title="Twitter / X" aria-label="X">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href={cmsContent.instagramUrl || "https://instagram.com/eastportcollege"} target="_blank" rel="noopener noreferrer" className="hover:text-pink-600 transition-colors p-1" title="Instagram" aria-label="Instagram">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
              </a>
              <a href={cmsContent.linkedinUrl || "https://linkedin.com/company/eastport-college"} target="_blank" rel="noopener noreferrer" className="hover:text-blue-700 transition-colors p-1" title="LinkedIn" aria-label="LinkedIn">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
              </a>
              <a href={cmsContent.youtubeUrl || "https://youtube.com/@EastportCollege"} target="_blank" rel="noopener noreferrer" className="hover:text-rose-600 transition-colors p-1" title="YouTube" aria-label="YouTube">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </a>
              <a href={cmsContent.tiktokUrl || "https://tiktok.com/@eastportcollege"} target="_blank" rel="noopener noreferrer" className="hover:text-slate-950 transition-colors p-1" title="TikTok" aria-label="TikTok">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
              </a>
            </div>

            {/* Admissions Direct Call */}
            <a
              href={`tel:${(cmsContent.hotline1 || "0757478077").replace(/\s+/g, '')}`}
              className="text-slate-800 hover:text-[#1b2a6b] transition-colors flex items-center gap-1 font-bold text-[11px]"
              title="Call Admissions Hotline"
            >
              <Phone className="w-3 h-3 text-emerald-600" />
              <span>{cmsContent.hotline1 || "0757 478 077"}</span>
            </a>

            {/* WhatsApp Icon */}
            <a
              href={`https://wa.me/${(cmsContent.whatsappNumber || "254757478077").replace(/[^0-9]/g, '')}?text=Hello%20Eastport%20College%20Admissions`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-700 hover:text-emerald-600 transition-colors p-1"
              title="WhatsApp Admissions"
              aria-label="WhatsApp"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg>
            </a>

            <span className="text-slate-300 hidden sm:inline">|</span>

            {/* Portal Login */}
            <button
              type="button"
              onClick={onOpenPortalLogin}
              className="text-[#1b2a6b] hover:text-[#001133] font-bold flex items-center gap-1 transition-colors cursor-pointer bg-white px-2 sm:px-2.5 py-0.5 rounded-lg border border-slate-200 hover:bg-slate-100 shadow-3xs"
            >
              <Lock className="w-3 h-3 text-[#1b2a6b]" />
              <span>Portal Login</span>
            </button>

            {/* CMS Edit Trigger Button (Restricted to Authorized Technical Admins: Kevin Obiye, Kevin Nyabuto, Purity Wanjiru) */}
            {canShowCmsButtons && (
              <button
                type="button"
                onClick={() => handleOpenCmsModal()}
                className="text-amber-800 hover:text-amber-950 font-bold flex items-center gap-1 transition-colors cursor-pointer bg-amber-50 hover:bg-amber-100 px-2 sm:px-2.5 py-0.5 rounded-lg border border-amber-300 shadow-3xs"
                title="Admin Website CMS: Change photos, intake announcements, and copy"
              >
                <Camera className="w-3 h-3 text-amber-600" />
                <span className="hidden xs:inline sm:inline">Edit Photos &amp; Copy</span>
                <span className="inline xs:hidden sm:hidden">CMS</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. USER-FRIENDLY STREAMLINED STICKY NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs shrink-0">
        <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 h-16 sm:h-20 flex items-center justify-between gap-3 sm:gap-4">
          {/* Institutional Brand Seal & Titles */}
          <button
            type="button"
            onClick={() => navigateToPage("home")}
            className="flex items-center gap-2.5 sm:gap-3.5 text-left cursor-pointer focus:outline-none group shrink-0"
          >
            <div className="w-10 h-10 sm:w-13 sm:h-13 rounded-xl sm:rounded-2xl bg-white border border-slate-200 p-0.5 sm:p-1 flex items-center justify-center shadow-xs shrink-0 overflow-hidden group-hover:border-[#1b2a6b]/40 transition-colors">
              <img
                src="/eastport_sidebar_logo.png"
                alt="Eastport International Training College"
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                }}
              />
            </div>
            <div className="flex flex-col justify-center">
              <span className="text-sm sm:text-base lg:text-lg font-black text-slate-950 tracking-tight leading-tight uppercase font-serif block">
                Eastport International
              </span>
              <span className="text-xs sm:text-sm lg:text-[15px] font-extrabold text-slate-800 tracking-normal leading-tight uppercase font-serif block mt-0.5">
                Training College
              </span>
            </div>
          </button>

          {/* Desktop User-Friendly Nav Links (Streamlined 5 Primary Items) */}
          <nav className="hidden xl:flex items-center gap-1.5 text-xs lg:text-sm font-bold text-slate-700">
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => navigateToPage("home")}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center hover-lift font-bold ${
                activePage === "home"
                  ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold border-b-2 border-[#1b2a6b] shadow-3xs"
                  : "hover:bg-slate-100 hover:text-slate-900 text-slate-700"
              }`}
            >
              <span className="font-bold">Home</span>
            </button>

            {/* 2. About Us */}
            <button
              type="button"
              onClick={() => navigateToPage("about")}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center hover-lift font-bold ${
                activePage === "about" || activePage === "courses" || activePage === "campus"
                  ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold border-b-2 border-[#1b2a6b] shadow-3xs"
                  : "hover:bg-slate-100 hover:text-slate-900 text-slate-700"
              }`}
            >
              <span className="font-bold">About Us</span>
            </button>

            {/* 3. Admissions */}
            <button
              type="button"
              onClick={() => navigateToPage("admissions")}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center hover-lift font-bold ${
                activePage === "admissions"
                  ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold border-b-2 border-[#1b2a6b] shadow-3xs"
                  : "hover:bg-slate-100 hover:text-slate-900 text-slate-700"
              }`}
            >
              <span className="font-bold">Admissions</span>
            </button>

            {/* 4. Fees & Aid */}
            <button
              type="button"
              onClick={() => navigateToPage("fees")}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center hover-lift font-bold ${
                activePage === "fees"
                  ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold border-b-2 border-[#1b2a6b] shadow-3xs"
                  : "hover:bg-slate-100 hover:text-slate-900 text-slate-700"
              }`}
            >
              <span className="font-bold">Fees &amp; Aid</span>
            </button>

            {/* 5. News & Blog */}
            <button
              type="button"
              onClick={() => navigateToPage("blog")}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center hover-lift font-bold ${
                activePage === "blog"
                  ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold border-b-2 border-[#1b2a6b] shadow-3xs"
                  : "hover:bg-slate-100 hover:text-slate-900 text-slate-700"
              }`}
            >
              <span className="font-bold">News &amp; Blog</span>
            </button>

            {/* 6. Contact Us */}
            <button
              type="button"
              onClick={() => navigateToPage("contact")}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center hover-lift font-bold ${
                activePage === "contact"
                  ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold border-b-2 border-[#1b2a6b] shadow-3xs"
                  : "hover:bg-slate-100 hover:text-slate-900 text-slate-700"
              }`}
            >
              <span className="font-bold">Contact Us</span>
            </button>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleLaunchApplication()}
              className="px-4 py-2 bg-gradient-to-r from-[#1b2a6b] to-[#001133] hover:from-[#152052] hover:to-[#1b2a6b] text-white text-xs lg:text-sm font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center active:scale-95 hover-lift"
            >
              <span className="font-bold">Apply Online</span>
            </button>

            {/* Mobile Menu Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 text-slate-700 hover:text-[#1b2a6b] hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 sm:w-6 sm:h-6 transition-transform rotate-90" />
              ) : (
                <Menu className="w-5 h-5 sm:w-6 sm:h-6 transition-transform hover:scale-105" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-3 animate-slideDown shadow-lg">
            <div className="grid grid-cols-2 gap-2 pb-3 border-b border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLaunchApplication();
                }}
                className="w-full py-2.5 bg-[#1b2a6b] text-white text-xs font-bold rounded-xl text-center flex items-center justify-center shadow-xs active:scale-95 transition-all hover-lift"
              >
                <span className="font-bold">Apply Online</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenPortalLogin();
                }}
                className="w-full py-2.5 bg-[#1b2a6b]/8 hover:bg-[#1b2a6b]/12 text-[#001133] border border-[#1b2a6b]/20 text-xs font-bold rounded-xl text-center flex items-center justify-center gap-1.5 shadow-3xs transition-colors cursor-pointer hover-lift"
              >
                <Lock className="w-3.5 h-3.5 text-[#1b2a6b]" />
                <span className="font-bold">Portal Sign-in</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1 text-xs font-bold text-slate-700">
              <button
                type="button"
                onClick={() => navigateToPage("home")}
                className={`p-2.5 rounded-xl text-left flex items-center justify-between cursor-pointer transition-colors ${
                  activePage === "home" ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold" : "hover:bg-slate-50 font-bold"
                }`}
              >
                <span className="font-bold">Home</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => navigateToPage("about")}
                className={`p-2.5 rounded-xl text-left flex items-center justify-between cursor-pointer transition-colors ${
                  activePage === "about" || activePage === "courses" || activePage === "campus"
                    ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold"
                    : "hover:bg-slate-50 font-bold"
                }`}
              >
                <span className="font-bold">About Us</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => navigateToPage("admissions")}
                className={`p-2.5 rounded-xl text-left flex items-center justify-between cursor-pointer transition-colors ${
                  activePage === "admissions" ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold" : "hover:bg-slate-50 font-bold"
                }`}
              >
                <span className="font-bold">Admissions</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => navigateToPage("fees")}
                className={`p-2.5 rounded-xl text-left flex items-center justify-between cursor-pointer transition-colors ${
                  activePage === "fees" ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold" : "hover:bg-slate-50 font-bold"
                }`}
              >
                <span className="font-bold">Fees &amp; Aid</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => navigateToPage("blog")}
                className={`p-2.5 rounded-xl text-left flex items-center justify-between cursor-pointer transition-colors ${
                  activePage === "blog" ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold" : "hover:bg-slate-50 font-bold"
                }`}
              >
                <span className="font-bold">News &amp; Blog</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => navigateToPage("contact")}
                className={`p-2.5 rounded-xl text-left flex items-center justify-between cursor-pointer transition-colors ${
                  activePage === "contact" ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-extrabold" : "hover:bg-slate-50 font-bold"
                }`}
              >
                <span className="font-bold">Contact Us</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>

            {/* Mobile Drawer Quick Links: Events Calendar & WhatsApp */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCalendarModalOpen(true);
                }}
                className="flex-1 py-2 px-2.5 bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl font-bold flex items-center justify-center gap-1.5 border border-slate-200 transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 text-[#1b2a6b]" />
                <span>Events Calendar</span>
              </button>

              <a
                href={`https://wa.me/${(cmsContent.whatsappNumber || "254757478077").replace(/[^0-9]/g, '')}?text=Hello%20Eastport%20College%20Admissions`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl font-bold flex items-center justify-center gap-1.5 border border-emerald-200 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        )}
      </header>

      {/* 3. DYNAMIC MULTI-PAGE ROUTE BODY */}
      <main className="flex-1">
        {/* ========================================================================= */}
        {/* PAGE 1: HOME PAGE */}
        {/* ========================================================================= */}
        {activePage === "home" && (
          <div className="animate-fadeIn">
            {/* Hero Section with 5 Auto-Sliding High-Resolution Campus Photos & Protective Gradient */}
            <section
              className="relative py-14 lg:py-20 border-b border-slate-200 overflow-hidden group select-none"
            >
              {/* 5 Crossfading High-Resolution Background Photos */}
              {homeHeroPhotos.map((photo, idx) => (
                <div
                  key={idx}
                  className={`absolute inset-0 bg-cover bg-center transition-all duration-1000 ease-in-out ${
                    idx === currentHomeHeroIndex
                      ? "opacity-100 scale-100 z-1"
                      : "opacity-0 scale-102 pointer-events-none z-0"
                  }`}
                  style={{
                    backgroundImage: `url('${photo.url}')`
                  }}
                />
              ))}

              {/* Protective Soft Left Gradient for crisp typography while keeping center and right 100% open */}
              <div
                className="absolute inset-0 pointer-events-none z-2 bg-gradient-to-r from-white/95 via-white/70 to-transparent lg:from-white/92 lg:via-white/35 lg:to-transparent"
              />

              {/* Admin Quick Photo Edit Button */}
              {isCmsEditorActive && (
                <button
                  type="button"
                  onClick={() => handleOpenCmsModal()}
                  className="absolute top-4 right-4 z-20 px-3 py-1.5 bg-white/90 hover:bg-white text-slate-800 border border-slate-200/90 rounded-xl font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer backdrop-blur-xs transition-all hover:scale-102"
                  title="Change homepage background photo or headline"
                >
                  <Camera className="w-3.5 h-3.5 text-[#1b2a6b]" />
                  <span>Change Photo</span>
                </button>
              )}

              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 relative z-10">
                {/* Hero Content: Focused cleanly on the left, leaving the middle and right wide open for clear background photo visibility */}
                <div className="max-w-2xl lg:max-w-3xl space-y-6 text-center lg:text-left py-6 sm:py-8 lg:py-14">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#1b2a6b]/8 text-[#1b2a6b] border border-[#1b2a6b]/20 rounded-full text-xs font-bold font-mono">
                    <GraduationCap className="w-4 h-4 text-amber-500" />
                    <span>{cmsContent.intakeBadgeText || "NOW ENROLLING: JANUARY 2027 INTAKE"}</span>
                  </div>

                  <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight font-serif text-slate-950">
                    {cmsContent.heroHeadline || "Empowering Careers through Practical Skills & Innovation."}
                  </h1>

                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl mx-auto lg:mx-0 font-medium">
                    {cmsContent.heroSubtitle || "Eastport International Training College is an accredited TVETA institution, official KNEC Examination Centre (518112), and CDACC Assessment Centre (0350007) at Chai Plaza, Kericho CBD. Offering 250+ technical and professional qualifications."}
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleLaunchApplication()}
                      className="px-6 py-3.5 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-sm rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 w-full sm:w-auto hover-lift"
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span>Apply for January 2027 Intake</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateToPage("about", "courses-catalog")}
                      className="px-6 py-3.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 w-full sm:w-auto hover-lift"
                    >
                      <BookOpen className="w-4 h-4 text-slate-950" />
                      <span>Official Academic Catalog &amp; Training Programs &rarr;</span>
                    </button>
                  </div>

                  <div className="pt-6 border-t border-slate-300/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center lg:text-left">
                    <div className="p-3 bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-2xs">
                      <div className="text-2xl font-black text-slate-950 font-mono">{allCourses.length}+</div>
                      <div className="text-[11px] text-slate-600 font-bold">Approved Courses</div>
                    </div>
                    <div className="p-3 bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-2xs">
                      <div className="text-2xl font-black text-emerald-600 font-mono">{cmsContent.statCertificationRate || "100%"}</div>
                      <div className="text-[11px] text-slate-600 font-bold">TVETA &amp; KNEC Certified</div>
                    </div>
                    <div className="p-3 bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-2xs">
                      <div className="text-2xl font-black text-amber-600 font-mono">{cmsContent.statFacultiesCount || "11"}</div>
                      <div className="text-[11px] text-slate-600 font-bold">Specialized Faculties</div>
                    </div>
                    <div className="p-3 bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-2xs">
                      <div className="text-2xl font-black text-[#1b2a6b] font-mono">{cmsContent.statAttachmentPlacementRate || "98%"}</div>
                      <div className="text-[11px] text-slate-600 font-bold">Attachment Placement</div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* LIVE FEATURED EVENT & UPCOMING COLLEGE EVENTS SPOTLIGHT (Synced Directly from ERP) */}
            {websiteEvents.length > 0 && (
              <section className="py-12 bg-slate-50 border-b border-slate-200">
                <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-6">
                  {featuredWebsiteEvent && (
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1b2a6b] via-[#172359] to-slate-950 text-white p-6 sm:p-8 shadow-xl border border-[#1b2a6b]/40">
                      <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-amber-400/15 blur-2xl pointer-events-none" />
                      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="space-y-3 max-w-3xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wider shadow-xs">
                              <GraduationCap className="w-3.5 h-3.5" />
                              <span>Upcoming {featuredWebsiteEvent.category} Highlight</span>
                            </span>
                            {featuredWebsiteEvent.countdownLabel && (
                              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[11px] font-mono font-black uppercase">
                                {featuredWebsiteEvent.countdownLabel}
                              </span>
                            )}
                            {featuredWebsiteEvent.kenyanDate && (
                              <span className="px-2.5 py-1 rounded-full bg-white/10 text-amber-200 border border-white/15 text-[11px] font-mono font-bold">
                                {featuredWebsiteEvent.kenyanDate}
                              </span>
                            )}
                          </div>

                          <h2 className="text-2xl sm:text-3xl font-black font-serif tracking-tight text-white">
                            {featuredWebsiteEvent.title}
                          </h2>

                          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                            {featuredWebsiteEvent.description}
                          </p>

                          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-amber-100 font-medium">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                              <strong className="text-white">{featuredWebsiteEvent.date}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                              <span>{featuredWebsiteEvent.location}</span>
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                          <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl px-5 py-3 text-center min-w-[140px]">
                            <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
                              {featuredWebsiteEvent.monthShort} {featuredWebsiteEvent.year}
                            </div>
                            <div className="text-3xl font-black font-mono text-white leading-none my-1">
                              {featuredWebsiteEvent.dayNumber}
                            </div>
                            <div className="text-[10px] font-mono text-slate-300">
                              {featuredWebsiteEvent.startTime ? `${featuredWebsiteEvent.startTime} EAT` : "Official Date"}
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={openGraduationListModal}
                              className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <GraduationCap className="w-4 h-4" />
                              <span>
                                Official Graduation List
                                {activePublicGradBundle && activePublicGradBundle.totalCount > 0
                                  ? ` (${activePublicGradBundle.totalCount})`
                                  : ""}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setCalendarCategoryFilter("all");
                                setCalendarModalOpen(true);
                              }}
                              className="px-5 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/25 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <Calendar className="w-3.5 h-3.5 text-amber-300" />
                              <span>{featuredWebsiteEvent.ctaLabel || "View Full Events Calendar"}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Upcoming Events Strip */}
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono font-bold text-[#1b2a6b] uppercase tracking-widest">
                          Official College Almanac
                        </p>
                        <h3 className="text-xl sm:text-2xl font-black text-slate-950 font-serif">
                          Upcoming College Events &amp; Key Dates
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCalendarCategoryFilter("all");
                          setCalendarModalOpen(true);
                        }}
                        className="text-xs font-extrabold text-[#1b2a6b] hover:text-amber-700 inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <span>View All {websiteEvents.length} College Events</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                      {websiteEvents.slice(0, 4).map((ev) => (
                        <div
                          key={ev.id}
                          onClick={() => {
                            setCalendarCategoryFilter("all");
                            setCalendarModalOpen(true);
                          }}
                          className={`rounded-2xl bg-white border p-4 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                            ev.featuredOnWebsite ? "border-amber-300 ring-1 ring-amber-200/70" : "border-slate-200 hover:border-[#1b2a6b]/30"
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="px-2.5 py-1.5 rounded-xl bg-[#1b2a6b]/8 border border-[#1b2a6b]/15 text-center min-w-[52px]">
                                <div className="text-base font-black font-mono text-[#1b2a6b] leading-none">
                                  {ev.dayNumber}
                                </div>
                                <div className="text-[9px] font-mono font-bold text-slate-600 uppercase mt-0.5">
                                  {ev.monthShort} {ev.year}
                                </div>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${ev.badgeColor}`}>
                                  {ev.category}
                                </span>
                                {ev.countdownLabel && (
                                  <span className="text-[10px] font-bold text-emerald-700">
                                    {ev.countdownLabel}
                                  </span>
                                )}
                              </div>
                            </div>

                            <h4 className="text-sm font-black text-slate-900 leading-snug line-clamp-2">
                              {ev.title}
                            </h4>
                            <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                              {ev.description}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-500">
                            <MapPin className="w-3.5 h-3.5 text-[#1b2a6b] shrink-0" />
                            <span className="truncate">{ev.location}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Photographic Campus Facilities Carousel / Grid */}
            <section className="py-16 bg-white border-b border-slate-200">
              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-10">
                <div className="text-center max-w-2xl mx-auto space-y-2">
                  <p className="text-xs font-mono font-bold text-[#1b2a6b] uppercase tracking-widest">
                    World-Class Training Environment
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-950 font-serif">
                    Experience Practical Learning at Eastport
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    70% of curriculum time is dedicated to clinical simulation, practical computer labs, and engineering workshops.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Photo Card 1 */}
                  <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-white flex flex-col group relative">
                    <div className="h-48 overflow-hidden relative">
                      <img
                        src={cmsContent.facilityHealthBg}
                        alt="Health Sciences and Phlebotomy Laboratory"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs text-slate-900 border border-slate-200/90 shadow-xs text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold">
                        School of Health Sciences
                      </span>
                      {isCmsEditorActive && (
                        <button
                          type="button"
                          onClick={() => handleOpenCmsModal()}
                          className="absolute top-2.5 right-2.5 bg-white/90 hover:bg-white text-slate-700 hover:text-[#1b2a6b] px-2.5 py-1 rounded-full text-[10px] font-bold shadow-xs border border-slate-200/80 backdrop-blur-xs flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Change Health Lab Photo"
                        >
                          <Camera className="w-3 h-3 text-[#1b2a6b]" />
                          <span>Change</span>
                        </button>
                      )}
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="text-sm font-black text-slate-900">Clinical Simulation &amp; Phlebotomy Labs</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          Equipped with diagnostic centrifuges, sterile draw stations, and simulation mannequins for hands-on nursing and phlebotomy practice.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSchool("1. SCHOOL OF HEALTH AND SOCIAL SCIENCES");
                          navigateToPage("courses");
                        }}
                        className="text-xs font-bold text-[#1b2a6b] hover:text-[#152052] flex items-center gap-1 pt-2"
                      >
                        <span>View Health Courses</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Photo Card 2 */}
                  <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-white flex flex-col group relative">
                    <div className="h-48 overflow-hidden relative">
                      <img
                        src={cmsContent.facilityIctBg}
                        alt="ICT Computing Suite"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs text-slate-900 border border-slate-200/90 shadow-xs text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold">
                        School of ICT &amp; Computing
                      </span>
                      {isCmsEditorActive && (
                        <button
                          type="button"
                          onClick={() => handleOpenCmsModal()}
                          className="absolute top-2.5 right-2.5 bg-white/90 hover:bg-white text-slate-700 hover:text-[#1b2a6b] px-2.5 py-1 rounded-full text-[10px] font-bold shadow-xs border border-slate-200/80 backdrop-blur-xs flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Change ICT Suite Photo"
                        >
                          <Camera className="w-3 h-3 text-[#1b2a6b]" />
                          <span>Change</span>
                        </button>
                      )}
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="text-sm font-black text-slate-900">Advanced ICT &amp; Software Development Labs</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          High-speed fiber connectivity, programming environments, and cybersecurity testbeds for software engineering and networking students.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSchool("2. SCHOOL OF INFORMATION COMMUNICATION TECHNOLOGY");
                          navigateToPage("courses");
                        }}
                        className="text-xs font-bold text-[#1b2a6b] hover:text-[#152052] flex items-center gap-1 pt-2"
                      >
                        <span>View ICT Programmes</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Photo Card 3 */}
                  <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-white flex flex-col group relative">
                    <div className="h-48 overflow-hidden relative">
                      <img
                        src={cmsContent.facilityHospitalityBg}
                        alt="Commercial Hospitality and Culinary Training Hub"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs text-slate-900 border border-slate-200/90 shadow-xs text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold">
                        Hospitality &amp; Tourism
                      </span>
                      {isCmsEditorActive && (
                        <button
                          type="button"
                          onClick={() => handleOpenCmsModal()}
                          className="absolute top-2.5 right-2.5 bg-white/90 hover:bg-white text-slate-700 hover:text-[#1b2a6b] px-2.5 py-1 rounded-full text-[10px] font-bold shadow-xs border border-slate-200/80 backdrop-blur-xs flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Change Hospitality Kitchen Photo"
                        >
                          <Camera className="w-3 h-3 text-[#1b2a6b]" />
                          <span>Change</span>
                        </button>
                      )}
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="text-sm font-black text-slate-900">Commercial Kitchen &amp; Food Production Hub</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          Professional stainless steel kitchens, pastry ovens, and front-office simulation stations for hotel and catering professionals.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSchool("8. SCHOOL OF HOSPITALITY AND INSTITUTIONAL MANAGEMENT");
                          navigateToPage("courses");
                        }}
                        className="text-xs font-bold text-[#1b2a6b] hover:text-[#152052] flex items-center gap-1 pt-2"
                      >
                        <span>View Hospitality Courses</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ========================================================================= */}
            {/* SECTION: VOICES OF EASTPORT - REAL STUDENT & ALUMNI SUCCESS STORIES */}
            {/* ========================================================================= */}
            <section className="py-16 sm:py-20 bg-slate-50/70 border-b border-slate-200">
              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-12">
                <div className="text-center max-w-2xl mx-auto space-y-3">
                  <span className="text-[11px] font-mono font-black text-[#1b2a6b] uppercase tracking-widest bg-[#1b2a6b]/8 border border-[#1b2a6b]/20 px-3 py-1 rounded-full inline-block">
                    Student &amp; Alumni Journeys
                  </span>
                  <h2 className="text-2xl sm:text-4xl font-black text-slate-950 font-serif tracking-tight">
                    Real People. Real Practical Competencies.
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                    Meet students and graduates from Kericho and across the South Rift who turned practical training into thriving careers and independent enterprises.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Story 1: Faith Cherotich - Culinary Arts */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 hover:-translate-y-1">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3.5">
                        <img
                          src="/photos/home-hero-hospitality.jpg"
                          alt="Faith Cherotich"
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-300 shadow-xs"
                        />
                        <div>
                          <h4 className="text-sm font-black text-slate-900 leading-tight">Faith Cherotich</h4>
                          <span className="text-[11px] text-amber-700 font-bold block mt-0.5">Diploma in Food &amp; Beverage</span>
                          <span className="text-[10px] text-slate-400 font-mono">Graduated 2025 • Head Pastry Chef</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-amber-500">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed italic font-serif">
                        "When I joined Eastport at Chai Plaza, I had never touched a commercial bakery oven. My lecturers guided me patiently through pastry production, hygiene standards, and kitchen management. Today I head pastry at a leading tea estate resort in Kericho."
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
                      <span className="text-emerald-700 flex items-center gap-1 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        KNEC Certified
                      </span>
                      <span>Kericho Campus</span>
                    </div>
                  </div>

                  {/* Story 2: Brian Kipkorir - ICT & Software */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 hover:-translate-y-1">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3.5">
                        <img
                          src="/photos/home-hero-ict.jpg"
                          alt="Brian Kipkorir"
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-[#1b2a6b]/30 shadow-xs"
                        />
                        <div>
                          <h4 className="text-sm font-black text-slate-900 leading-tight">Brian Kipkorir</h4>
                          <span className="text-[11px] text-[#1b2a6b] font-bold block mt-0.5">Diploma in ICT &amp; Networking</span>
                          <span className="text-[10px] text-slate-400 font-mono">Class of 2025 • Network Specialist</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-amber-500">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed italic font-serif">
                        "Our tutors don't just lecture from slides. In the computer suites, we configure actual switches, write code, and troubleshoot real networks. That hands-on confidence helped me launch my own IT support firm serving businesses in Kericho CBD."
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
                      <span className="text-emerald-700 flex items-center gap-1 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        CDACC Assessed
                      </span>
                      <span>Chai Plaza 2nd Flr</span>
                    </div>
                  </div>

                  {/* Story 3: Mercy Chelangat - Perioperative Theatre Technology */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 hover:-translate-y-1">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3.5">
                        <img
                          src="/photos/home-hero-health.jpg"
                          alt="Mercy Chelangat"
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-300 shadow-xs"
                        />
                        <div>
                          <h4 className="text-sm font-black text-slate-900 leading-tight">Mercy Chelangat</h4>
                          <span className="text-[11px] text-emerald-700 font-bold block mt-0.5">Theatre Technology</span>
                          <span className="text-[10px] text-slate-400 font-mono">Class of 2026 • Clinical Intern</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-amber-500">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed italic font-serif">
                        "The surgical simulation lab mirrors the exact hospital theatre layout. When I started my clinical attachment at Kericho County Referral Hospital, maintaining the sterile field and instrument handling felt completely natural."
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
                      <span className="text-emerald-700 flex items-center gap-1 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Hospital Attachment
                      </span>
                      <span>Health Sciences</span>
                    </div>
                  </div>

                  {/* Story 4: Dennis Rotich - Electrical Engineering */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 hover:-translate-y-1">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3.5">
                        <img
                          src="/photos/home-hero-graduation.jpg"
                          alt="Dennis Rotich"
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-blue-300 shadow-xs"
                        />
                        <div>
                          <h4 className="text-sm font-black text-slate-900 leading-tight">Dennis Rotich</h4>
                          <span className="text-[11px] text-blue-700 font-bold block mt-0.5">Electrical Engineering</span>
                          <span className="text-[10px] text-slate-400 font-mono">Class of 2025 • Solar Contractor</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-amber-500">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed italic font-serif">
                        "From single-phase conduit piping to solar inverters and industrial motors, the workshop practice prepared me to pass my EPRA and KNEC certifications on the very first sitting. Today, my firm handles wiring across Rift Valley."
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
                      <span className="text-emerald-700 flex items-center gap-1 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        EPRA &amp; KNEC
                      </span>
                      <span>Engineering Lab</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ========================================================================= */}
            {/* SECTION: PERSONAL WELCOME FROM CAMPUS LEADERSHIP */}
            {/* ========================================================================= */}
            <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-12">
                <div className="text-center max-w-2xl mx-auto space-y-2">
                  <span className="text-[11px] font-mono font-black text-amber-700 uppercase tracking-widest bg-amber-50 border border-amber-200 px-3 py-1 rounded-full inline-block">
                    Institutional Leadership
                  </span>
                  <h2 className="text-2xl sm:text-4xl font-black text-slate-950 font-serif tracking-tight">
                    A Personal Welcome to Eastport College
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium">
                    Behind our accreditation and modern labs are leaders dedicated to mentorship, student dignity, and lifelong career growth.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
                  {/* Card 1: Principal Kipkoech Mutai */}
                  <div className="bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 rounded-3xl p-8 border border-slate-200/90 shadow-sm flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-[#1b2a6b]/12 text-[#1b2a6b] flex items-center justify-center font-bold text-xl border-2 border-[#1b2a6b]/20 shadow-xs shrink-0">
                          <GraduationCap className="w-8 h-8 text-[#1b2a6b]" />
                        </div>
                        <div>
                          <span className="text-[10px] font-mono font-black text-[#1b2a6b] uppercase tracking-wider block">Academic Leadership</span>
                          <h3 className="text-lg font-black text-slate-950 font-serif">Mr. Kipkoech Mutai</h3>
                          <p className="text-xs text-slate-500 font-bold">College Principal &amp; Senior Lecturer</p>
                        </div>
                      </div>

                      <blockquote className="text-xs sm:text-sm text-slate-700 leading-relaxed font-serif italic border-l-3 border-[#1b2a6b]/40 pl-4 py-1">
                        "{cmsContent.principalMessage || "When a student joins Eastport, we see their potential from day one. Our lecturers do not just teach from books; they walk with you patiently, build your practical confidence in the lab, and ensure you pass your national examinations with pride."}"
                      </blockquote>
                    </div>

                    <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span className="flex items-center gap-1.5 text-[#1b2a6b]">
                        <Award className="w-4 h-4 text-[#1b2a6b]" />
                        <span>Academic Excellence &amp; TVET Rigor</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">Office: Chai Plaza 2nd Flr</span>
                    </div>
                  </div>

                  {/* Card 2: Director Moses Terer */}
                  <div className="bg-gradient-to-br from-slate-50 via-white to-amber-50/40 rounded-3xl p-8 border border-slate-200/90 shadow-sm flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xl border-2 border-amber-200 shadow-xs shrink-0">
                          <Building className="w-8 h-8 text-amber-600" />
                        </div>
                        <div>
                          <span className="text-[10px] font-mono font-black text-amber-700 uppercase tracking-wider block">Vision &amp; Governance</span>
                          <h3 className="text-lg font-black text-slate-950 font-serif">Mr. Moses Terer</h3>
                          <p className="text-xs text-slate-500 font-bold">College Director &amp; Founder</p>
                        </div>
                      </div>

                      <blockquote className="text-xs sm:text-sm text-slate-700 leading-relaxed font-serif italic border-l-3 border-amber-400 pl-4 py-1">
                        "{cmsContent.directorMessage || "We established Eastport in Kericho CBD to make world-class, market-driven technical education accessible to every family. 70% of your time here is spent practicing on real equipment so you can step straight into employment or build your own enterprise."}"
                      </blockquote>
                    </div>

                    <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span className="flex items-center gap-1.5 text-amber-800">
                        <ShieldCheck className="w-4 h-4 text-amber-600" />
                        <span>Institutional Patronage &amp; Industry Links</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">Kericho CBD Campus</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ========================================================================= */}
            {/* SECTION: TALK TO A REAL PERSON AT ADMISSIONS */}
            {/* ========================================================================= */}
            <section className="py-16 sm:py-20 bg-slate-900 text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-cover bg-center opacity-10 pointer-events-none" style={{ backgroundImage: "url('/photos/home-hero-welcome.jpg')" }} />
              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 relative z-10">
                <div className="bg-gradient-to-r from-slate-900 via-[#0b192c] to-slate-900 rounded-3xl p-8 sm:p-12 border border-indigo-500/30 shadow-2xl">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-8 space-y-4">
                      <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 border border-emerald-400/40 rounded-full text-emerald-300 text-xs font-bold">
                        <Users className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Talk with Real Humans — Not an Automated Bot</span>
                      </div>
                      <h3 className="text-2xl sm:text-4xl font-black font-serif text-white tracking-tight">
                        Need Guidance on Courses, Grades or Fees?
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed font-medium">
                        Whether you are asking about minimum KCSE entry grades (C-, D plain, D- or KCPE), applying for the Kericho County Bursary Fund, or setting up a flexible 3-part fee installment, Sharon and our admissions team are ready to sit with you or chat directly.
                      </p>
                      
                      <div className="pt-2 flex flex-wrap items-center gap-6 text-xs text-slate-300 font-medium">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>Chai Plaza 2nd Floor, Kenyatta St, Kericho</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Mon–Fri: 8:00 AM – 5:00 PM | Sat: 8:30 AM – 1:00 PM</span>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-4 flex flex-col gap-3 justify-center">
                      <a
                        href={`https://wa.me/${(cmsContent.whatsappNumber || "254757478077").replace(/[^0-9]/g, '')}?text=Hello%20Sharon%20and%20Eastport%20Admissions%20Desk%2C%20I%20would%20like%20to%20inquire%20about%20courses`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-3.5 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Chat with Admissions on WhatsApp</span>
                      </a>

                      <a
                        href={`tel:${(cmsContent.hotline1 || "0757478077").replace(/\s+/g, '')}`}
                        className="py-3.5 px-6 bg-white hover:bg-slate-100 text-slate-900 font-black text-xs rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                      >
                        <Phone className="w-4 h-4 text-[#1b2a6b]" />
                        <span>Call Hotline: {cmsContent.hotline1 || "0757 478 077"}</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleLaunchApplication()}
                        className="py-3 px-6 bg-[#1b2a6b]/30 hover:bg-[#1b2a6b]/50 text-indigo-200 border border-[#1b2a6b]/40/30 font-bold text-xs rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <GraduationCap className="w-4 h-4" />
                        <span>Start Your Online Application</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Google Reviews & Authentic Trainee Testimonials Section */}
            {cmsContent.googleReviewsConfig?.enabled !== false && (
              <section className="py-16 bg-gradient-to-b from-white to-slate-50 border-t border-slate-200">
                <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-10">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-6">
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-black uppercase text-amber-900 bg-amber-50 border border-amber-300 px-3 py-1 rounded-full flex items-center gap-1.5 shadow-2xs">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>Google Business Rating</span>
                        </span>
                        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-3 py-1 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Verified Trainee &amp; Parent Reviews</span>
                        </span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-black text-slate-900 font-serif tracking-tight">
                        What Our Scholars &amp; Guardians Say About Eastport
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        Authentic feedback from enrolled scholars, parents, and alumni experiencing hands-on TVET education at Chai Plaza 2nd Floor in Kericho CBD.
                      </p>
                    </div>

                    <div className="flex items-center gap-4 bg-white p-4 rounded-3xl border border-slate-200 shadow-md shrink-0">
                      <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center font-black text-xl text-amber-950 font-mono">
                        {cmsContent.googleReviewsConfig?.averageRating || 4.9}
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-amber-500 text-base">
                          {"★".repeat(Math.round(cmsContent.googleReviewsConfig?.averageRating || 5))}
                        </div>
                        <div className="text-xs font-bold text-slate-800">
                          {cmsContent.googleReviewsConfig?.totalReviewsCount || 52}+ Google Reviews
                        </div>
                        <a
                          href={cmsContent.googleReviewsConfig?.googleMapsReviewUrl || "https://maps.google.com/?q=Chai+Plaza+Kenyatta+Street+Kericho+Kenya"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#1b2a6b] font-bold hover:underline flex items-center gap-1 mt-0.5"
                        >
                          <span>Review us on Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Reviews Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {((cmsContent.googleReviews && cmsContent.googleReviews.length > 0)
                      ? cmsContent.googleReviews
                      : [
                          {
                            id: "g-rev-1",
                            authorName: "Faith Chepkemoi",
                            authorPhotoUrl: "",
                            rating: 5,
                            relativeTimeDescription: "2 weeks ago",
                            text: "Eastport International Training College is the best TVET institution in Kericho! The Clinical Medicine and Nursing labs at Chai Plaza 2nd Floor are world-class with modern patient simulation equipment."
                          },
                          {
                            id: "g-rev-2",
                            authorName: "Brian Kiprotich",
                            authorPhotoUrl: "",
                            rating: 5,
                            relativeTimeDescription: "1 month ago",
                            text: "Studying Diploma in Information Communication Technology (DICT) here. The fiber internet connection and hands-on coding labs helped me pass my KNEC practical assessments with distinction."
                          },
                          {
                            id: "g-rev-3",
                            authorName: "Mercy Cherotich",
                            authorPhotoUrl: "",
                            rating: 5,
                            relativeTimeDescription: "3 weeks ago",
                            text: "The Bursar and Registrar were so supportive with my Kericho County Bursary application. Very transparent 3-milestone fee payment structure. Highly recommended!"
                          },
                          {
                            id: "g-rev-4",
                            authorName: "Dennis Kiprono",
                            authorPhotoUrl: "",
                            rating: 5,
                            relativeTimeDescription: "2 months ago",
                            text: "Hospitality and Food & Beverage trainees get real commercial kitchen experience. Accredited TVETA Centre and KNEC Examination Centre 518112 right in Kericho CBD."
                          }
                        ]
                    ).map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between space-y-4 group"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {rev.authorPhotoUrl ? (
                                <img
                                  src={rev.authorPhotoUrl}
                                  alt={rev.authorName}
                                  className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-2xs"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-600 to-[#1b2a6b] text-white font-black text-sm flex items-center justify-center shadow-2xs">
                                  {rev.authorName.charAt(0)}
                                </div>
                              )}
                              <div>
                                <h4 className="text-xs font-black text-slate-900 group-hover:text-[#1b2a6b] transition-colors leading-tight">
                                  {rev.authorName}
                                </h4>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {rev.relativeTimeDescription}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 text-amber-400 text-xs">
                            {"★".repeat(rev.rating)}
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed italic">
                            &ldquo;{rev.text}&rdquo;
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Verified Review</span>
                          </span>
                          <span>Chai Plaza Kericho</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* PAGE 2: ABOUT US & ACADEMIC CATALOG (INTEGRATED SINGLE-PAGE DESIGN) */}
        {/* ========================================================================= */}
        {(activePage === "about" || activePage === "courses" || activePage === "campus") && (
          <div className="animate-fadeIn">
            {/* Header Hero Banner with High-Resolution Relevant Photo Clearly Visible */}
            <div className="relative py-16 lg:py-20 border-b border-slate-200 overflow-hidden group">
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-100 transition-all duration-700"
                style={{
                  backgroundImage: `url('${cmsContent.aboutHeroBg || '/photos/page-banner-about.jpg'}')`
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/60 to-white/20 lg:from-white/88 lg:via-white/50 lg:to-transparent pointer-events-none" />

              {/* Admin Quick Photo Edit Button */}
              {isCmsEditorActive && (
                <button
                  type="button"
                  onClick={() => handleOpenCmsModal()}
                  className="absolute top-4 right-4 z-20 px-3 py-1.5 bg-white/90 hover:bg-white text-slate-800 border border-slate-200/90 rounded-xl font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer backdrop-blur-xs transition-all hover:scale-102"
                  title="Change About Us background photo"
                >
                  <Camera className="w-3.5 h-3.5 text-[#1b2a6b]" />
                  <span>Change Photo</span>
                </button>
              )}

              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-6 relative z-10">
                <div className="space-y-3 max-w-4xl">
                  <h1 className="text-3xl sm:text-5xl font-black font-serif text-slate-950 tracking-tight leading-tight">
                    About Eastport International Training College
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                    Eastport International Training College (EITC) is an accredited TVETA tertiary institution, official KNEC Examination Centre (518112), and CDACC Assessment Centre (0350007) situated on the 2nd Floor of Chai Plaza, Kenyatta Street, Kericho CBD. We empower individuals through {allCourses.length} approved competency-based technical and vocational qualifications across 11 faculties.
                  </p>
                </div>

                {/* 4 Quick Stat Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 max-w-4xl text-left">
                  <div className="p-3.5 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-2xs">
                    <span className="text-amber-600 font-mono text-xl sm:text-2xl font-black block">{allCourses.length}+</span>
                    <span className="text-slate-700 text-[11px] font-bold">Approved TVET Courses</span>
                  </div>
                  <div className="p-3.5 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-2xs">
                    <span className="text-emerald-600 font-mono text-xl sm:text-2xl font-black block">11</span>
                    <span className="text-slate-700 text-[11px] font-bold">Specialized Faculties</span>
                  </div>
                  <div className="p-3.5 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-2xs">
                    <span className="text-[#1b2a6b] font-mono text-sm sm:text-base font-black block truncate">TVETA/00341</span>
                    <span className="text-slate-700 text-[11px] font-bold">Statutory TVET License</span>
                  </div>
                  <div className="p-3.5 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-2xs">
                    <span className="text-amber-600 font-mono text-xl sm:text-2xl font-black block">518112</span>
                    <span className="text-slate-700 text-[11px] font-bold">KNEC National Centre</span>
                  </div>
                </div>

                {/* Smooth Anchor Navigational Pills */}
                <div className="flex items-center gap-2 pt-2 flex-wrap overflow-x-auto pb-1.5 scrollbar-thin touch-pan-x">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1 whitespace-nowrap">Jump to section:</span>
                  <a
                    href="#vision-mission"
                    className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 whitespace-nowrap hover-lift"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#1b2a6b]" />
                    <span>1. Vision &amp; Mission</span>
                  </a>
                  <a
                    href="#campus-profile"
                    className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 whitespace-nowrap hover-lift"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>2. Campus Profile &amp; Accreditations</span>
                  </a>
                  <a
                    href="#courses-catalog"
                    className="px-3 py-1.5 bg-[#1b2a6b]/8 hover:bg-[#1b2a6b]/12 border border-[#1b2a6b]/20 text-[#001133] rounded-xl text-xs font-black transition-all shadow-2xs flex items-center gap-1.5 whitespace-nowrap hover-lift"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#1b2a6b]" />
                    <span>3. {allCourses.length} Courses Catalog</span>
                  </a>
                  <a
                    href="#campus-life"
                    className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 whitespace-nowrap hover-lift"
                  >
                    <Building className="w-3.5 h-3.5 text-amber-600" />
                    <span>4. Campus Life &amp; Facilities</span>
                  </a>
                </div>
              </div>
            </div>

            {/* =================================================================== */}
            {/* SECTION 1: VISION, MISSION, CORE VALUES & LEADERSHIP */}
            {/* =================================================================== */}
            <section id="vision-mission" className="py-16 bg-white border-b border-slate-200 scroll-mt-20">
              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-12">
                <div className="text-center max-w-2xl mx-auto space-y-2">
                  <p className="text-xs font-mono font-bold text-[#1b2a6b] uppercase tracking-widest">
                    Strategic Direction &amp; Philosophy
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-950 font-serif">
                    Our Vision, Mission &amp; Core Values
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Founded with a singular commitment: delivering market-responsive competency-based education that equips youth for sustainable careers.
                  </p>
                </div>

                {/* Vision, Mission, Core Values Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-3 shadow-3xs">
                    <div className="w-12 h-12 rounded-2xl bg-[#1b2a6b]/12 text-[#1b2a6b] flex items-center justify-center font-bold">
                      <Compass className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-slate-900">Our Vision</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {cmsContent.visionText || "To be the leading tertiary centre of excellence in practical technical training, applied health sciences, digital innovation, and ethical entrepreneurship across East Africa."}
                    </p>
                  </div>

                  <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-3 shadow-3xs">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                      <Target className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-slate-900">Our Mission</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {cmsContent.missionText || "To deliver market-responsive, hands-on competencies through modern clinical and computer simulation, skilled instruction, and holistic mentoring for global employability."}
                    </p>
                  </div>

                  <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-3 shadow-3xs">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                      <Award className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-slate-900">Core Values</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {cmsContent.coreValuesText || "Integrity & Discipline: Uncompromising ethical conduct. | Innovation: Contemporary tools and digital methods. | Practical Competence: 70% hands-on training. | Inclusivity: Accessible education for all backgrounds."}
                    </p>
                  </div>
                </div>

                {/* Directorate Message */}
                <div className="p-8 rounded-3xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row items-center gap-6 shadow-3xs">
                  <div className="w-16 h-16 rounded-full bg-[#1b2a6b]/8 border-2 border-[#1b2a6b]/20 text-[#1b2a6b] flex items-center justify-center shrink-0 font-bold shadow-2xs">
                    <Building2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1 text-center md:text-left">
                    <span className="text-[10px] font-mono font-bold uppercase text-[#1b2a6b]">Message from Directorate</span>
                    <h4 className="text-base font-black text-slate-900">Commitment to Practical Employability</h4>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                      "{cmsContent.directorMessage || "At Eastport College, our curriculum is shaped around what industry leaders demand. We ensure every learner completes intensive laboratory simulations and verified attachments with hospitals, financial institutions, and corporate employers before graduation."}"
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* =================================================================== */}
            {/* SECTION 2: CAMPUS PROFILE & STATUTORY ACCREDITATIONS */}
            {/* =================================================================== */}
            <section id="campus-profile" className="py-16 bg-slate-50/60 border-b border-slate-200 scroll-mt-20">
              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <p className="text-xs font-mono font-bold text-[#1b2a6b] uppercase tracking-widest">
                      Our Heritage &amp; Mandate
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black text-slate-950 font-serif">
                      Pioneering Competency-Based Technical Education in Kericho CBD
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {cmsContent.campusProfileIntro || "Eastport International Training College (EITC) was founded on the conviction that practical technical expertise is the cornerstone of economic empowerment and industrial transformation. Headquartered on the 2nd Floor of Chai Plaza along Kenyatta Street in Kericho CBD, the institution operates under the regulatory mandate of the Technical and Vocational Education and Training Authority (TVETA/REG/COLLEGE/00341)."}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {cmsContent.accreditationMandateText || "As an official KNEC Examination Centre (Centre No. 518112) and CDACC Assessment Centre (Centre No. 0350007), Eastport prepares candidates for national KNEC diploma and certificate examinations, TVET-CDACC competency assessments, KASNEB professional credentials, and international certifications."}
                    </p>
                    <div className="pt-2">
                      <a
                        href="#courses-catalog"
                        className="px-5 py-2.5 bg-[#1b2a6b] text-white text-xs font-black rounded-xl hover:bg-[#152052] transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Browse All {allCourses.length} Accredited Courses Below</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  <div className="lg:col-span-5 bg-white text-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 space-y-4 shadow-sm">
                    <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-[#1b2a6b]" />
                      <span>Statutory Accreditations &amp; Registrations</span>
                    </h3>
                    <div className="space-y-3 text-xs">
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">Licensing Regulatory Body</span>
                        <strong className="text-slate-900 text-xs">TVETA Kenya (TVET Act 2013)</strong>
                        <span className="text-emerald-700 text-[11px] font-mono block mt-0.5 font-bold">Reg: TVETA/REG/COLLEGE/00341</span>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">National Examination Centre</span>
                        <strong className="text-slate-900 text-xs">Kenya National Examinations Council (KNEC)</strong>
                        <span className="text-amber-700 text-[11px] font-mono block mt-0.5 font-bold">Centre Code: 518112</span>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">Curriculum &amp; Certification Partners</span>
                        <strong className="text-slate-900 text-xs">TVET-CDACC Assessment Centre (0350007), KASNEB &amp; NITA</strong>
                        <span className="text-slate-600 text-[11px] block mt-0.5">Competency-Based Education &amp; Training (CBET)</span>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">County Government Linkage</span>
                        <strong className="text-slate-900 text-xs">Kericho County &amp; Regional Constituencies</strong>
                        <span className="text-slate-600 text-[11px] block mt-0.5">Accepted for Kericho County Bursary Fund &amp; NG-CDF</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* =================================================================== */}
            {/* SECTION 3: ACADEMIC CATALOG - QUALIFICATIONS & SHORT COURSES */}
            {/* =================================================================== */}
            <section id="courses-catalog" className="py-16 bg-white border-b border-slate-200 scroll-mt-20">
              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-8">
                <div className="text-center max-w-3xl mx-auto space-y-2">
                  <p className="text-xs font-mono font-bold text-[#1b2a6b] uppercase tracking-widest">
                    Official Academic Catalog &amp; Training Programs
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-950 font-serif">
                    Explore {allCourses.length} Qualifications &amp; Skills Programs
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Featuring <strong className="text-emerald-700 font-bold">135 TVETA / KNEC / CDACC Accredited National Qualifications</strong>, alongside <strong className="text-amber-700 font-bold">85 Industry Short Courses &amp; Practical Skills</strong>, and <strong className="text-[#1b2a6b] font-bold">33 International Certifications</strong> across 11 faculties.
                  </p>
                </div>

                {/* Faculty Horizontal Scroll Filter */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin touch-pan-x">
                  <button
                    type="button"
                    onClick={() => setSelectedSchool("All")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                      selectedSchool === "All"
                        ? "bg-[#1b2a6b] text-white shadow-xs"
                        : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                    }`}
                  >
                    <span>All Faculties</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-mono ${selectedSchool === "All" ? "bg-white/20" : "bg-slate-100 text-slate-600"}`}>
                      {allCourses.length}
                    </span>
                  </button>

                  {EASTPORT_SCHOOLS.map((sch) => {
                    const count = allCourses.filter((c) => c.school === sch).length;
                    const isSelected = selectedSchool === sch;
                    const shortName = sch.replace(/^\d+\.\s*SCHOOL OF\s*/i, "").trim();
                    return (
                      <button
                        key={sch}
                        type="button"
                        onClick={() => setSelectedSchool(sch)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                          isSelected
                            ? "bg-[#1b2a6b] text-white shadow-xs"
                            : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                        }`}
                      >
                        <span>{shortName}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-mono ${isSelected ? "bg-white/20" : "bg-slate-100 text-slate-600"}`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search & Sub-Filter Bar */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-6 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search by title, code (PHLEB, MED, CPA, ICT), or KCSE grade..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1b2a6b]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="sm:col-span-3">
                    <select
                      value={selectedLevel}
                      onChange={(e) => setSelectedLevel(e.target.value)}
                      aria-label="Filter courses by academic level"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-bold focus:outline-none focus:border-[#1b2a6b]"
                    >
                      <option value="All">All Study Levels</option>
                      <option value="Diploma">Diploma Courses</option>
                      <option value="Certificate">Certificate Courses</option>
                      <option value="Artisan">Artisan Courses</option>
                      <option value="Short Course">Short Courses / Certifications</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <select
                      value={selectedExamBody}
                      onChange={(e) => setSelectedExamBody(e.target.value)}
                      aria-label="Filter courses by examining body"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-bold focus:outline-none focus:border-[#1b2a6b]"
                    >
                      <option value="All">All Examining Bodies &amp; Types</option>
                      <option value="Approved">Approved TVET (KNEC / CDACC / KASNEB)</option>
                      <option value="Short Course">Short Courses &amp; Skills</option>
                      <option value="International">International (ABMA / ABE / ICM)</option>
                      <option value="KNEC">KNEC Only</option>
                      <option value="TVET-CDACC">TVET-CDACC Only</option>
                      <option value="KASNEB">KASNEB Only</option>
                      <option value="NITA">NITA Only</option>
                    </select>
                  </div>
                </div>

                {/* Course Cards Grid */}
                {paginatedCourses.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-3">
                    <Search className="w-8 h-8 text-amber-500 mx-auto" />
                    <h4 className="text-base font-black text-slate-800">No courses match your filter</h4>
                    <p className="text-xs text-slate-500">
                      Try clearing your search query or selecting 'All Faculties'.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSchool("All");
                        setSelectedLevel("All");
                        setSelectedExamBody("All");
                        setSearchQuery("");
                      }}
                      className="px-4 py-2 bg-[#1b2a6b] text-white text-xs font-bold rounded-xl cursor-pointer"
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5 2xl:gap-6">
                    {paginatedCourses.map((c) => {
                      const cleanSchool = c.school.replace(/^\d+\.\s*SCHOOL OF\s*/i, "").trim();
                      const acc = getCourseAccreditationCategory(c);
                      return (
                        <div
                          key={c.id}
                          className="bg-white border border-slate-200 hover:border-[#1b2a6b]/40 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md hover-lift transition-all flex flex-col justify-between group"
                        >
                          <div className="space-y-3">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="text-[10px] font-mono font-black text-[#1b2a6b] bg-[#1b2a6b]/8 border border-[#1b2a6b]/20 px-2 py-0.5 rounded">
                                  {c.code}
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                                    {c.level || "Diploma"}
                                  </span>
                                  <span className={`text-[10px] font-bold border px-2 py-0.5 rounded ${acc.badgeClass}`}>
                                    {c.examBody || "Internal"}
                                  </span>
                                </div>
                              </div>
                              <div className="text-[10px] font-semibold text-slate-500 flex items-center gap-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${acc.type === "approved_tvet" ? "bg-emerald-500" : acc.type === "international" ? "bg-[#1b2a6b]/80" : "bg-amber-500"}`} />
                                <span>{acc.badgeLabel}</span>
                              </div>
                            </div>

                            <div>
                              <h4 className="text-sm font-black text-slate-900 group-hover:text-[#1b2a6b] transition-colors line-clamp-2">
                                {c.name}
                              </h4>
                              <span className="text-[11px] text-slate-500 font-medium block mt-1">
                                {cleanSchool}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                              <div>
                                <span className="text-slate-400 text-[10px] font-bold block uppercase">Requirement</span>
                                <strong className="text-slate-700 font-semibold">{c.kcsePrerequisite || "KCSE D"}</strong>
                              </div>
                              <div>
                                <span className="text-slate-400 text-[10px] font-bold block uppercase">Duration</span>
                                <strong className="text-slate-700 font-semibold">{c.duration || "2 Years"}</strong>
                              </div>
                              {(() => {
                                const feeInfo = resolveCourseApprovedFeeInfo(c);
                                return (
                                  <div className="col-span-2 pt-1">
                                    <span className="text-slate-400 text-[10px] font-bold block uppercase">
                                      Tuition Fee ({feeInfo.compactBadge})
                                    </span>
                                    <span className="text-xs font-black text-emerald-700 font-mono">
                                      {feeInfo.formattedPrice} {feeInfo.unitLabel}
                                    </span>
                                    {feeInfo.subNote && (
                                      <span className="block text-[10px] text-slate-500 font-medium mt-0.5">
                                        {feeInfo.subNote}
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-2 mt-4">
                            <button
                              type="button"
                              onClick={() => setSelectedCourseForModal(c)}
                              className="py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 transition-colors text-center cursor-pointer"
                            >
                              Details
                            </button>

                            <button
                              type="button"
                              onClick={() => handleLaunchApplication(c.id)}
                              className="py-2 px-3 bg-[#1b2a6b] hover:bg-[#152052] text-white text-xs font-black rounded-xl transition-all shadow-xs text-center cursor-pointer flex items-center justify-center gap-1 active:scale-95"
                            >
                              <span>Apply</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-slate-200 text-xs">
                    <span className="text-slate-500 font-medium">
                      Page <strong className="text-slate-800">{currentPage}</strong> of <strong className="text-slate-800">{totalPages}</strong> ({filteredCourses.length} Total Programmes)
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Previous
                      </button>

                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum = i + 1;
                        if (totalPages > 5 && currentPage > 3) {
                          pageNum = currentPage - 2 + i;
                          if (pageNum > totalPages) pageNum = totalPages - (4 - i);
                        }
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-8 h-8 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                              currentPage === pageNum
                                ? "bg-[#1b2a6b] text-white"
                                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* =================================================================== */}
            {/* SECTION 4: CAMPUS LIFE, TRAINING FACILITIES & HOSTELS */}
            {/* =================================================================== */}
            <section id="campus-life" className="py-16 bg-slate-50/50 border-b border-slate-200 scroll-mt-20">
              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-12">
                <div className="text-center max-w-2xl mx-auto space-y-2">
                  <p className="text-xs font-mono font-bold text-[#1b2a6b] uppercase tracking-widest">
                    World-Class Training Environment
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-950 font-serif">
                    Campus Life &amp; Facilities at Chai Plaza Kericho
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Over 70% of study time is conducted through practical clinical simulations, modern computer suites, and commercial kitchens.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-3 shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-[#1b2a6b]/12 text-[#1b2a6b] flex items-center justify-center font-bold">
                      <Laptop className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-slate-900">Modern ICT Computer Labs</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Equipped with high-performance desktop workstations, dual-redundant high-speed fiber internet, and industry software development tools.
                    </p>
                  </div>

                  <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-3 shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                      <HeartPulse className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-slate-900">Health Sciences Clinical Skills Lab</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Dedicated training mannequins, phlebotomy draw chairs, diagnostic kits, and sterile prep stations for perioperative and nursing students.
                    </p>
                  </div>

                  <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-3 shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                      <Briefcase className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-slate-900">Hospital &amp; Corporate Linkages</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Structured attachment partnerships with Kericho County Referral Hospital, sub-county clinics, regional banks, and hospitality resorts.
                    </p>
                  </div>
                </div>

                {/* Real Photographic Facility Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                  <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-white flex flex-col group relative">
                    <div className="h-48 overflow-hidden relative">
                      <img
                        src={cmsContent.facilityHealthBg}
                        alt="Health Sciences and Phlebotomy Laboratory"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs text-slate-900 border border-slate-200/90 shadow-xs text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold">
                        School of Health Sciences
                      </span>
                      {isCmsEditorActive && (
                        <button
                          type="button"
                          onClick={() => handleOpenCmsModal()}
                          className="absolute top-2.5 right-2.5 bg-white/90 hover:bg-white text-slate-700 hover:text-[#1b2a6b] px-2.5 py-1 rounded-full text-[10px] font-bold shadow-xs border border-slate-200/80 backdrop-blur-xs flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Change Health Lab Photo"
                        >
                          <Camera className="w-3 h-3 text-[#1b2a6b]" />
                          <span>Change</span>
                        </button>
                      )}
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="text-sm font-black text-slate-900">Clinical Simulation &amp; Phlebotomy Labs</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          Equipped with diagnostic centrifuges, sterile draw stations, and simulation mannequins for hands-on nursing practice.
                        </p>
                      </div>
                      <a
                        href="#courses-catalog"
                        onClick={() => setSelectedSchool("1. SCHOOL OF HEALTH AND SOCIAL SCIENCES")}
                        className="text-xs font-bold text-[#1b2a6b] hover:text-[#152052] flex items-center gap-1 pt-2 cursor-pointer"
                      >
                        <span>View Health Courses</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-white flex flex-col group relative">
                    <div className="h-48 overflow-hidden relative">
                      <img
                        src={cmsContent.facilityIctBg}
                        alt="ICT Computing Suite"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs text-slate-900 border border-slate-200/90 shadow-xs text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold">
                        School of ICT &amp; Computing
                      </span>
                      {isCmsEditorActive && (
                        <button
                          type="button"
                          onClick={() => handleOpenCmsModal()}
                          className="absolute top-2.5 right-2.5 bg-white/90 hover:bg-white text-slate-700 hover:text-[#1b2a6b] px-2.5 py-1 rounded-full text-[10px] font-bold shadow-xs border border-slate-200/80 backdrop-blur-xs flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Change ICT Suite Photo"
                        >
                          <Camera className="w-3 h-3 text-[#1b2a6b]" />
                          <span>Change</span>
                        </button>
                      )}
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="text-sm font-black text-slate-900">Advanced ICT &amp; Software Development Labs</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          High-speed fiber connectivity, programming environments, and cybersecurity testbeds for software engineering students.
                        </p>
                      </div>
                      <a
                        href="#courses-catalog"
                        onClick={() => setSelectedSchool("2. SCHOOL OF COMPUTING AND INFORMATION TECHNOLOGY")}
                        className="text-xs font-bold text-[#1b2a6b] hover:text-[#152052] flex items-center gap-1 pt-2 cursor-pointer"
                      >
                        <span>View ICT Courses</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-white flex flex-col group relative">
                    <div className="h-48 overflow-hidden relative">
                      <img
                        src={cmsContent.facilityHospitalityBg}
                        alt="Hospitality and Culinary Arts Hub"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs text-slate-900 border border-slate-200/90 shadow-xs text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold">
                        School of Hospitality
                      </span>
                      {isCmsEditorActive && (
                        <button
                          type="button"
                          onClick={() => handleOpenCmsModal()}
                          className="absolute top-2.5 right-2.5 bg-white/90 hover:bg-white text-slate-700 hover:text-[#1b2a6b] px-2.5 py-1 rounded-full text-[10px] font-bold shadow-xs border border-slate-200/80 backdrop-blur-xs flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Change Hospitality Kitchen Photo"
                        >
                          <Camera className="w-3 h-3 text-[#1b2a6b]" />
                          <span>Change</span>
                        </button>
                      )}
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="text-sm font-black text-slate-900">Commercial Kitchen &amp; Food Production Hub</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          Professional stainless steel kitchens, pastry ovens, and front-office simulation stations for hotel management.
                        </p>
                      </div>
                      <a
                        href="#courses-catalog"
                        onClick={() => setSelectedSchool("8. SCHOOL OF HOSPITALITY AND INSTITUTIONAL MANAGEMENT")}
                        className="text-xs font-bold text-[#1b2a6b] hover:text-[#152052] flex items-center gap-1 pt-2 cursor-pointer"
                      >
                        <span>View Hospitality Courses</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Student Support & Hostels */}
                <div className="bg-white text-slate-900 p-8 rounded-3xl border border-slate-200 space-y-4 shadow-xs">
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <Building className="w-5 h-5 text-[#1b2a6b]" />
                    <span>Student Accommodation &amp; Welfare Desk</span>
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                    Our student welfare desk coordinates verified, secure private student hostels located within 5 to 10 minutes walking distance of Chai Plaza in Kericho CBD. All accommodations include clean water, electricity, study areas, and security.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ========================================================================= */}
        {/* PAGE 4: ADMISSIONS GUIDE */}
        {/* ========================================================================= */}
        {activePage === "admissions" && (
          <div className="animate-fadeIn">
            {/* Header Hero Banner with Relevant Background Photo Clearly Visible */}
            <div className="relative py-16 lg:py-20 border-b border-slate-200 overflow-hidden">
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-100 transition-all duration-700"
                style={{
                  backgroundImage: `url('${cmsContent.admissionsHeroBg}')`
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/60 to-white/20 lg:from-white/88 lg:via-white/50 lg:to-transparent pointer-events-none" />

              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-4 relative z-10">
                <div className="flex items-center justify-end gap-2 flex-wrap">
                  {isCmsEditorActive && (
                    <button
                      type="button"
                      onClick={() => handleOpenCmsModal()}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 hover:bg-white text-slate-800 text-xs font-semibold shadow-xs border border-slate-300/80 transition-all backdrop-blur-xs cursor-pointer ml-auto"
                      title="Change Admissions Hero Photo"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#1b2a6b]" />
                      <span>Change Photo</span>
                    </button>
                  )}
                </div>
                <h1 className="text-3xl sm:text-5xl font-black font-serif text-slate-950 tracking-tight leading-tight">
                  Admissions &amp; Enrolment Guide
                </h1>
                <p className="text-xs sm:text-sm text-slate-700 max-w-3xl leading-relaxed font-medium">
                  Join our upcoming cohort. Follow our clear 4-step admissions roadmap to enroll in January 2027, May 2027, or September 2027 intakes. Direct qualification from KCSE Mean Grade C-, D plain, D minus, or KCPE.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleLaunchApplication()}
                    className="px-5 py-2.5 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2 hover-lift"
                  >
                    <span>Start Online Application</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`tel:${cmsContent.hotline1.replace(/\s+/g, '')}`}
                    className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold text-xs rounded-xl shadow-2xs transition-all flex items-center justify-center gap-1.5 hover-lift"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Call Admissions: {cmsContent.hotline1}</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 py-16 space-y-16">
              {/* 4 Steps */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="text-3xl font-black text-[#00a2e8] font-mono">01</span>
                  <h3 className="text-base font-black text-slate-900">{cmsContent.admissionStep1Title || "Select Qualification"}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {cmsContent.admissionStep1Desc || `Review our ${allCourses.length} courses and verify the minimum KCSE entry grades (Diploma: C-, Certificate: D, Artisan: D- or KCPE).`}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="text-3xl font-black text-[#00a2e8] font-mono">02</span>
                  <h3 className="text-base font-black text-slate-900">{cmsContent.admissionStep2Title || "Complete Application"}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {cmsContent.admissionStep2Desc || "Submit the online application form with your KCSE index number, bio-data, and sponsor contacts."}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="text-3xl font-black text-[#00a2e8] font-mono">03</span>
                  <h3 className="text-base font-black text-slate-900">{cmsContent.admissionStep3Title || "Official Letter"}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {cmsContent.admissionStep3Desc || "Receive your admission slip and tracking reference code (e.g. EITC/2026/APP-4821) with itemized fee schedules."}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="text-3xl font-black text-[#00a2e8] font-mono">04</span>
                  <h3 className="text-base font-black text-slate-900">{cmsContent.admissionStep4Title || "Campus Orientation"}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {cmsContent.admissionStep4Desc || "Report to Chai Plaza 2nd Floor in Kericho CBD for orientation, student ID issuance, and lab allocation."}
                  </p>
                </div>
              </div>

              {/* Minimum Requirements Table */}
              <div className="bg-white border border-slate-200 text-slate-900 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
                <h3 className="text-lg font-black text-slate-950">General Minimum Entry Criteria</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                    <span className="text-[#1b2a6b] font-mono font-bold uppercase text-[10px]">Diploma Programmes</span>
                    <div className="text-base font-bold text-slate-900">KCSE Mean Grade C- (Minus)</div>
                    <p className="text-slate-600 text-[11px]">{cmsContent.reqDiplomaText || "Or Certificate qualification in relevant field. Duration: 2 to 3 Years."}</p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                    <span className="text-emerald-700 font-mono font-bold uppercase text-[10px]">Craft Certificate</span>
                    <div className="text-base font-bold text-slate-900">KCSE Mean Grade D (Plain)</div>
                    <p className="text-slate-600 text-[11px]">{cmsContent.reqCertificateText || "Or Artisan Certificate from an accredited centre. Duration: 1 to 2 Years."}</p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                    <span className="text-amber-700 font-mono font-bold uppercase text-[10px]">Artisan &amp; Skills</span>
                    <div className="text-base font-bold text-slate-900">KCSE Mean Grade D- or KCPE</div>
                    <p className="text-slate-600 text-[11px]">{cmsContent.reqArtisanText || "Open to all learners desiring hands-on technical or beauty skills."}</p>
                  </div>
                </div>
              </div>

              {/* Required Documents Checklist */}
              <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200 space-y-4">
                <h3 className="text-base font-black text-slate-900">Mandatory Registration Documents Checklist</h3>
                <p className="text-xs text-slate-600">Please prepare copies of the following when reporting to campus:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center gap-2 p-3 bg-white rounded-xl border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Copy of KCSE Certificate or Certified Result Slip</span>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-white rounded-xl border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Copy of National ID Card or Birth Certificate</span>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-white rounded-xl border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Two (2) recent passport-sized color photographs</span>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-white rounded-xl border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>School Leaving Certificate from secondary school</span>
                  </div>
                </div>

                <div className="pt-4 text-center">
                  <button
                    type="button"
                    onClick={() => handleLaunchApplication()}
                    className="px-6 py-3 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-xs rounded-xl shadow cursor-pointer"
                  >
                    Start Online Application Now &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* PAGE 5: FEES & FINANCIAL AID */}
        {/* ========================================================================= */}
        {activePage === "fees" && (
          <div className="animate-fadeIn">
            {/* Header Hero Banner with Relevant Background Photo Clearly Visible */}
            <div className="relative py-16 lg:py-20 border-b border-slate-200 overflow-hidden">
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-100 transition-all duration-700"
                style={{
                  backgroundImage: `url('${cmsContent.feesHeroBg}')`
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/60 to-white/20 lg:from-white/88 lg:via-white/50 lg:to-transparent pointer-events-none" />

              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-4 relative z-10">
                <div className="flex items-center justify-end gap-2 flex-wrap">
                  {isCmsEditorActive && (
                    <button
                      type="button"
                      onClick={() => handleOpenCmsModal()}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 hover:bg-white text-slate-800 text-xs font-semibold shadow-xs border border-slate-300/80 transition-all backdrop-blur-xs cursor-pointer ml-auto"
                      title="Change Fees Hero Photo"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#1b2a6b]" />
                      <span>Change Photo</span>
                    </button>
                  )}
                </div>
                <h1 className="text-3xl sm:text-5xl font-black font-serif text-slate-950 tracking-tight leading-tight">
                  Fee Structure &amp; Financial Support
                </h1>
                <p className="text-xs sm:text-sm text-slate-700 max-w-3xl leading-relaxed font-medium">
                  Transparent fee structures, manageable 3-stage termly installment schedules, official M-Pesa Paybill integration, and full acceptance of Kericho County and NG-CDF education bursary cheques.
                </p>
              </div>
            </div>

            <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 py-16 space-y-12">
              {/* Official Approved College Fee Structure Table */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1b2a6b]/8 text-[#1b2a6b] text-[10px] font-black uppercase tracking-wider">
                      Official College Fee Schedule
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                      Eastport Approved Programmes Fee Structure
                    </h2>
                    <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
                      Clear tuition rates across all accredited TVET, Health Sciences, Professional (KASNEB / HRMPEB), International (ABMA / ICM / ABE), Short Course, and Foreign Language tracks. External exam registration &amp; personal practical kits are billed separately where applicable.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Print Fee Schedule</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLaunchApplication()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1b2a6b] hover:bg-[#152052] text-white text-xs font-black rounded-xl transition-colors cursor-pointer shadow-xs"
                    >
                      <span>Apply Online</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Faculty Filter Pills & Quick Search */}
                <div className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFeeScheduleCategory("all")}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                        feeScheduleCategory === "all"
                          ? "bg-[#1b2a6b] text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      All Faculties
                    </button>
                    {OFFICIAL_FEE_STRUCTURE_SECTIONS.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setFeeScheduleCategory(sec.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                          feeScheduleCategory === sec.id
                            ? "bg-[#1b2a6b] text-white shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {sec.title}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full md:w-64 shrink-0">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={feeScheduleSearch}
                      onChange={(e) => setFeeScheduleSearch(e.target.value)}
                      placeholder="Search course, level or exam body..."
                      className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1b2a6b]/20 focus:border-[#1b2a6b]"
                    />
                  </div>
                </div>

                {/* Categorized Tables */}
                <div className="space-y-6">
                  {OFFICIAL_FEE_STRUCTURE_SECTIONS.filter(
                    (sec) => feeScheduleCategory === "all" || sec.id === feeScheduleCategory
                  )
                    .map((sec) => {
                      const q = feeScheduleSearch.trim().toLowerCase();
                      const filteredRows = q
                        ? sec.rows.filter(
                            (r) =>
                              sec.title.toLowerCase().includes(q) ||
                              r.programme.toLowerCase().includes(q) ||
                              r.level.toLowerCase().includes(q) ||
                              r.examBody.toLowerCase().includes(q) ||
                              r.qualification.toLowerCase().includes(q)
                          )
                        : sec.rows;
                      return { ...sec, rows: filteredRows };
                    })
                    .filter((sec) => sec.rows.length > 0)
                    .map((sec) => (
                      <div key={sec.id} className="border border-slate-200 rounded-2xl overflow-hidden">
                        <div className="bg-slate-900 text-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <div>
                            <h3 className="text-sm font-black uppercase tracking-wide">{sec.title}</h3>
                            <p className="text-[11px] text-slate-300">{sec.subtitle}</p>
                          </div>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider self-start sm:self-center">
                            {sec.badge}
                          </span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500 font-black">
                              <tr>
                                <th className="px-4 py-3">Course / Programme</th>
                                <th className="px-3 py-3">Level</th>
                                <th className="px-3 py-3">Duration</th>
                                <th className="px-3 py-3">Qualification</th>
                                <th className="px-3 py-3">Fees (KES)</th>
                                <th className="px-3 py-3">Exam Body</th>
                                <th className="px-4 py-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {sec.rows.map((row) => (
                                <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                                  <td className="px-4 py-3 font-bold text-slate-900">{row.programme}</td>
                                  <td className="px-3 py-3 font-semibold text-slate-700">{row.level}</td>
                                  <td className="px-3 py-3 text-slate-600">{row.duration}</td>
                                  <td className="px-3 py-3 text-slate-600">{row.qualification}</td>
                                  <td className="px-3 py-3">
                                    <span className="font-mono font-black text-emerald-800 block">
                                      {row.feesDisplay}
                                    </span>
                                    {row.billingNote && (
                                      <span className="text-[10px] font-semibold text-slate-500 block">
                                        {row.billingNote}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-3">
                                    <span className="inline-block px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700">
                                      {row.examBody}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleLaunchApplication(row.applyCourseId)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1b2a6b]/10 hover:bg-[#1b2a6b] text-[#1b2a6b] hover:text-white text-[11px] font-black transition-colors cursor-pointer"
                                    >
                                      <span>Apply</span>
                                      <ChevronRight className="w-3 h-3" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                {/* Paybill Card */}
                <div className="bg-white border-2 border-emerald-500/40 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900">Official College M-Pesa Paybill</h3>
                      <p className="text-xs text-slate-500">Instant digital receipting to your student account ledger</p>
                    </div>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                      <span className="font-bold text-emerald-950">Paybill Business Number:</span>
                      <strong className="text-lg font-mono font-black text-emerald-900">{cmsContent.paybillBusinessNumber || "Contact Finance Desk"}</strong>
                    </div>
                    <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                      <span className="font-bold text-emerald-950">Account Number:</span>
                      <strong className="font-mono text-emerald-900">{cmsContent.paybillAccountExample || "EITC-[AdmissionNo or RefNo]"}</strong>
                    </div>
                    <p className="text-[11px] text-emerald-700 leading-relaxed font-medium">
                      Example: If your Admission Number is <span className="font-mono font-bold">EITC/CG/001/025</span>, enter that as the account number.
                    </p>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    <h4 className="font-black text-slate-800 uppercase text-[11px] tracking-wide">Accepted Bursaries &amp; Cheques:</h4>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span><strong>Bursary Clearance:</strong> {cmsContent.bursaryAcceptedInfo || "Kericho County Bursary Fund & NG-CDF bursaries accepted."}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span><strong>NG-CDF Bursaries:</strong> Constituencies across South Rift and nationwide accepted</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Installment Schedule */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
                  <h3 className="text-base font-black text-slate-900">Termly Installment Policy</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Tuition is divided into 3 manageable milestones per term so no student is locked out of technical education:
                  </p>

                  <div className="space-y-3">
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
                      <div>
                        <span className="font-black text-slate-900 block">{cmsContent.feeMilestone1Title || "Milestone 1: Reporting & Registration"}</span>
                        <span className="text-[11px] text-slate-500">{cmsContent.feeMilestone1Desc || "Paid upon reporting for the new academic term"}</span>
                      </div>
                      <span className="font-mono font-black text-[#1b2a6b] bg-[#1b2a6b]/8 px-2.5 py-1 rounded-lg">{cmsContent.feeMilestone1Pct || "50%"}</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
                      <div>
                        <span className="font-black text-slate-900 block">{cmsContent.feeMilestone2Title || "Milestone 2: Mid-Term Assessments"}</span>
                        <span className="text-[11px] text-slate-500">{cmsContent.feeMilestone2Desc || "Paid prior to continuous assessment tests (CATs)"}</span>
                      </div>
                      <span className="font-mono font-black text-[#1b2a6b] bg-[#1b2a6b]/8 px-2.5 py-1 rounded-lg">{cmsContent.feeMilestone2Pct || "30%"}</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
                      <div>
                        <span className="font-black text-slate-900 block">{cmsContent.feeMilestone3Title || "Milestone 3: Final Examination Clearance"}</span>
                        <span className="text-[11px] text-slate-500">{cmsContent.feeMilestone3Desc || "Paid before issuance of KNEC / CDACC exam card"}</span>
                      </div>
                      <span className="font-mono font-black text-[#1b2a6b] bg-[#1b2a6b]/8 px-2.5 py-1 rounded-lg">{cmsContent.feeMilestone3Pct || "20%"}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}



        {/* ========================================================================= */}
        {/* PAGE 7: CONTACT US (DEDICATED PAGE WITH WORKING INTERACTIVE FORM) */}
        {/* ========================================================================= */}
        {activePage === "contact" && (
          <div className="animate-fadeIn">
            {/* Header Hero Banner with Relevant Background Photo Clearly Visible */}
            <div className="relative py-16 lg:py-20 border-b border-slate-200 overflow-hidden">
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-100 transition-all duration-700"
                style={{
                  backgroundImage: `url('${cmsContent.contactHeroBg}')`
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/60 to-white/20 lg:from-white/88 lg:via-white/50 lg:to-transparent pointer-events-none" />

              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-4 relative z-10">
                <div className="flex items-center justify-end gap-2 flex-wrap">
                  {isCmsEditorActive && (
                    <button
                      type="button"
                      onClick={() => handleOpenCmsModal()}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 hover:bg-white text-slate-800 text-xs font-semibold shadow-xs border border-slate-300/80 transition-all backdrop-blur-xs cursor-pointer ml-auto"
                      title="Change Contact Hero Photo"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#1b2a6b]" />
                      <span>Change Photo</span>
                    </button>
                  )}
                </div>
                <h1 className="text-3xl sm:text-5xl font-black font-serif text-slate-950 tracking-tight leading-tight">
                  Contact Us &amp; Visit Campus
                </h1>
                <p className="text-xs sm:text-sm text-slate-700 max-w-3xl leading-relaxed font-medium">
                  Have questions about courses, minimum entry requirements, fees, or intake schedules? Call our admissions team directly, send an inquiry below, or visit our administration desk on Chai Plaza 2nd Floor in Kericho CBD.
                </p>
              </div>
            </div>

            <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 py-16 space-y-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                {/* Left: Contact Info */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-2.5">
                    <div className="flex items-center gap-2 text-[#1b2a6b] text-xs font-bold uppercase">
                      <MapPin className="w-4 h-4" />
                      <span>Campus Physical Address</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900">Chai Plaza 2nd Floor (Kipchimatt Building)</div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {cmsContent.campusAddress}<br />
                      P.O. Box 2112 - 20200, Kericho.
                    </p>
                  </div>

                  <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase">
                      <Phone className="w-4 h-4" />
                      <span>Direct Admissions Hotlines</span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Admissions Line 1:</span>
                        <a href={`tel:${cmsContent.hotline1.replace(/\s+/g, '')}`} className="font-mono font-bold text-slate-900 hover:text-[#1b2a6b]">
                          {cmsContent.hotline1}
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Admissions Line 2:</span>
                        <a href={`tel:${cmsContent.hotline2.replace(/\s+/g, '')}`} className="font-mono font-bold text-slate-900 hover:text-[#1b2a6b]">
                          {cmsContent.hotline2}
                        </a>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="text-slate-500">Admissions Email:</span>
                        <a href="mailto:admissions@eastportinternationalcollege.ac.ke" className="font-bold text-slate-800 hover:text-[#1b2a6b]">
                          admissions@eastport...
                        </a>
                      </div>
                      <div className="pt-2 border-t border-slate-100">
                        <a
                          href={`https://wa.me/${cmsContent.whatsappNumber.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Chat with Admissions on WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-2.5">
                    <div className="flex items-center gap-2 text-amber-700 text-xs font-bold uppercase">
                      <Clock className="w-4 h-4" />
                      <span>Office &amp; Enrolment Hours</span>
                    </div>
                    <div className="text-xs text-slate-600 space-y-1">
                      <div className="flex items-center justify-between">
                        <span>Monday &ndash; Friday:</span>
                        <strong className="text-slate-900">{cmsContent.officeHoursWeekday || "8:00 AM – 5:00 PM"}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Saturday:</span>
                        <strong className="text-slate-900">{cmsContent.officeHoursSaturday || "8:30 AM – 1:00 PM"}</strong>
                      </div>
                      <div className="flex items-center justify-between text-slate-400">
                        <span>Sunday &amp; Public Holidays:</span>
                        <span>Closed</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Working Interactive Contact Form */}
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm space-y-5">
                  <div>
                    <span className="text-xs font-mono font-bold text-[#1b2a6b] uppercase tracking-widest">
                      Inquiry Desk
                    </span>
                    <h3 className="text-xl font-black text-slate-950 font-serif">Send Us an Inquiry</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Fill out your details and our admissions officer will respond via phone call or SMS within 2 hours.
                    </p>
                  </div>

                  {contactSubmitted ? (
                    <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                      <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                      <h4 className="text-base font-bold text-emerald-950">Inquiry Received Successfully!</h4>
                      <p className="text-xs text-emerald-700 max-w-md mx-auto">
                        Thank you, <strong>{contactName}</strong>. Our Senior Admissions Counselor has received your request and will call you on <strong>{contactPhone}</strong> shortly.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleContactFormSubmit} className="space-y-4 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="font-bold text-slate-700 block mb-1">
                            Full Legal Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Kiprono Cheruiyot"
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1b2a6b]"
                          />
                        </div>

                        <div>
                          <label className="font-bold text-slate-700 block mb-1">
                            Mobile Phone Number *
                          </label>
                          <input
                            type="tel"
                            required
                            placeholder="e.g. 0712 345 678"
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1b2a6b]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="font-bold text-slate-700 block mb-1">
                            Email Address (Optional)
                          </label>
                          <input
                            type="email"
                            placeholder="kiprono@example.com"
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1b2a6b]"
                          />
                        </div>

                        <div>
                          <label className="font-bold text-slate-700 block mb-1">
                            County of Residence
                          </label>
                          <select
                            value={contactCounty}
                            onChange={(e) => setContactCounty(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:border-[#1b2a6b]"
                          >
                            <option value="Kericho">Kericho</option>
                            <option value="Bomet">Bomet</option>
                            <option value="Nakuru">Nakuru</option>
                            <option value="Kisumu">Kisumu</option>
                            <option value="Nandi">Nandi</option>
                            <option value="Uasin Gishu">Uasin Gishu</option>
                            <option value="Narok">Narok</option>
                            <option value="Nairobi">Nairobi</option>
                            <option value="Other">Other County</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-1">
                          Programme or Faculty of Interest
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Phlebotomy, ICT Software Dev, KASNEB CPA, Catering"
                          value={contactCourseInterest}
                          onChange={(e) => setContactCourseInterest(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1b2a6b]"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-1">
                          Your Specific Question or Request
                        </label>
                        <textarea
                          rows={4}
                          placeholder="Please let us know how we can assist you with your admissions journey..."
                          value={contactMessage}
                          onChange={(e) => setContactMessage(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1b2a6b]"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3.5 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98 hover-lift"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Inquiry to Admissions Office</span>
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Exact Campus Location Interactive Google Maps Section */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6 overflow-hidden animate-fadeIn">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-[#1b2a6b] text-xs font-bold uppercase tracking-widest font-mono">
                      <MapPin className="w-4 h-4 text-[#1b2a6b]" />
                      <span>Exact Campus Location &amp; Directions</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-950 font-serif mt-1">
                      Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Located in the heart of Kericho Central Business District (Kipchimatt Building), directly accessible via stairs and elevator.
                    </p>
                  </div>

                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Chai+Plaza+Kericho+Kenya"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1b2a6b] hover:bg-[#152052] text-white font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Google Maps</span>
                  </a>
                </div>

                {/* Google Maps Responsive Embed */}
                <div className="w-full h-80 sm:h-96 rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100 relative">
                  <iframe
                    title="Eastport International Training College Campus Location Map"
                    src="https://maps.google.com/maps?q=Chai+Plaza,+Kenyatta+Street,+Kericho,+Kenya&t=&z=16&ie=UTF8&iwloc=&output=embed"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen={false}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-full"
                  />
                </div>

                {/* Directions & Building Landmarks */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <span className="font-extrabold text-slate-900 block flex items-center gap-1.5">
                      <Navigation className="w-3.5 h-3.5 text-[#1b2a6b]" />
                      <span>By Public Transit (Matatu)</span>
                    </span>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      Alight at the Kericho CBD Main Stage. Chai Plaza is a 2-minute walk along Kenyatta Street.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <span className="font-extrabold text-slate-900 block flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Building Landmark</span>
                    </span>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      Chai Plaza houses Kipchimatt Supermarket. Take the main lobby stairs or elevator directly to the 2nd Floor.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <span className="font-extrabold text-slate-900 block flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Admissions Desk Hours</span>
                    </span>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      Open Monday to Friday: 8:00 AM &ndash; 5:00 PM | Saturday: 8:30 AM &ndash; 1:00 PM.
                    </p>
                  </div>
                </div>
              </div>

              {/* FAQ Accordion */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-10 space-y-6">
                <div>
                  <span className="text-xs font-mono font-bold text-[#1b2a6b] uppercase tracking-widest">
                    Common Inquiries
                  </span>
                  <h3 className="text-xl font-black text-slate-950 font-serif">Frequently Asked Questions</h3>
                </div>

                <div className="space-y-3">
                  {faqItems.map((faq, idx) => {
                    const isExpanded = expandedFaqIndex === idx;
                    return (
                      <div
                        key={idx}
                        className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-all shadow-3xs"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedFaqIndex(isExpanded ? null : idx)}
                          className="w-full p-4 text-left flex items-center justify-between gap-3 text-xs font-bold text-slate-900 cursor-pointer hover:text-[#1b2a6b]"
                        >
                          <span>{faq.q}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-[#1b2a6b] shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </button>
                        {isExpanded && (
                          <div className="px-4 pb-4 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* PAGE 7: TVET ACADEMIC GAZETTE & NEWS BLOG */}
        {/* ========================================================================= */}
        {activePage === "blog" && (
          <div className="animate-fadeIn">
            {/* Blog Hero Banner with High-Resolution Relevant Photo Clearly Visible */}
            <section className="relative py-16 lg:py-20 border-b border-slate-200 overflow-hidden group">
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-100 transition-all duration-700"
                style={{
                  backgroundImage: `url('${cmsContent.blogHeroBg || '/photos/banner-newsletter-gazette.jpg'}')`
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/60 to-white/20 lg:from-white/88 lg:via-white/50 lg:to-transparent pointer-events-none" />

              <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-4 relative z-10">
                <div className="flex items-center justify-end gap-2 flex-wrap">
                  {isCmsEditorActive && (
                    <button
                      type="button"
                      onClick={() => handleOpenCmsModal()}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 hover:bg-white text-slate-800 text-xs font-semibold shadow-xs border border-slate-300/80 transition-all backdrop-blur-xs cursor-pointer ml-auto"
                      title="Change Blog Hero Photo"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#1b2a6b]" />
                      <span>Change Photo</span>
                    </button>
                  )}
                </div>

                <div className="space-y-3 max-w-4xl">
                  <h1 className="text-3xl sm:text-5xl font-black font-serif text-slate-950 tracking-tight leading-tight">
                    Eastport Academic Gazette &amp; Campus Dispatch
                  </h1>

                  <p className="text-xs sm:text-sm text-slate-700 max-w-3xl leading-relaxed font-medium">
                    Authoritative circulars, KNEC examination timetables, CDACC assessment guidelines, Kericho County &amp; NG-CDF bursary application schedules, clinical lab innovations, and TVET career placement insights straight from our Chai Plaza 2nd Floor campus.
                  </p>
                </div>
              </div>
            </section>

            {/* Blog Main Content & Filters */}
            <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 py-12 space-y-10">
              {/* Category Filter Pills & Search */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 border border-slate-200 p-4 rounded-3xl shadow-3xs">
                {/* Categories */}
                <div className="flex items-center gap-1.5 flex-wrap text-xs">
                  {["All", "Examinations & KNEC", "Admissions & Intakes", "Bursaries & Aid", "Labs & Clinical", "Career & Placement"].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBlogCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                        blogCategoryFilter === cat
                          ? "bg-[#1b2a6b] text-white shadow-3xs"
                          : "bg-white text-slate-700 hover:bg-slate-200/80 border border-slate-200"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Search Input */}
                <div className="relative min-w-[260px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={blogSearchQuery}
                    onChange={(e) => setBlogSearchQuery(e.target.value)}
                    placeholder="Search circulars, bursaries, exams..."
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1b2a6b] shadow-3xs font-medium"
                  />
                  {blogSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setBlogSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                      &times;
                    </button>
                  )}
                </div>
              </div>

              {/* Blog Articles Grid */}
              {(() => {
                const activeBlogList = (cmsContent.blogs && cmsContent.blogs.length > 0) ? cmsContent.blogs : EASTPORT_BLOG_POSTS;
                const filteredPosts = activeBlogList.filter((post) => {
                  const matchCategory = blogCategoryFilter === "All" || post.category === blogCategoryFilter;
                  const query = blogSearchQuery.toLowerCase().trim();
                  const matchQuery =
                    !query ||
                    (post.title || "").toLowerCase().includes(query) ||
                    (post.summary || "").toLowerCase().includes(query) ||
                    (Array.isArray(post.tags) ? post.tags : []).some((t) => (t || "").toLowerCase().includes(query));
                  return matchCategory && matchQuery;
                });

                if (filteredPosts.length === 0) {
                  return (
                    <div className="text-center py-16 bg-slate-50 border border-slate-200 rounded-3xl p-8 space-y-3">
                      <Newspaper className="w-10 h-10 text-slate-400 mx-auto" />
                      <h4 className="font-extrabold text-slate-800 text-sm">No Bulletins Found</h4>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        No articles match &ldquo;{blogSearchQuery}&rdquo; in {blogCategoryFilter}. Try resetting filters or searching with another keyword.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setBlogCategoryFilter("All");
                          setBlogSearchQuery("");
                        }}
                        className="px-4 py-2 bg-[#1b2a6b] text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                      >
                        Reset All Filters
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {filteredPosts.map((post) => (
                      <article
                        key={post.id}
                        className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1"
                      >
                        <div>
                          {/* Image & Category Badge */}
                          <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                            <img
                              src={post.featuredImage}
                              alt={post.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = "/photos/banner-newsletter-gazette.jpg";
                              }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                            <div className="absolute top-3 left-3">
                              <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-white/95 text-[#001133] shadow-sm backdrop-blur-xs">
                                {post.category}
                              </span>
                            </div>
                            <div className="absolute bottom-2.5 right-3 text-[10px] font-mono text-white/90">
                              {post.readTime}
                            </div>
                          </div>

                          {/* Content */}
                          <div className="p-6 space-y-3">
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{post.publishDate}</span>
                              <span>&bull;</span>
                              <span className="truncate">{post.author}</span>
                            </div>

                            <h3 className="text-base sm:text-lg font-black text-slate-950 font-serif leading-snug group-hover:text-[#1b2a6b] transition-colors">
                              {post.title}
                            </h3>

                            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                              {post.summary}
                            </p>

                            {/* Tags */}
                            <div className="flex items-center gap-1.5 flex-wrap pt-1">
                              {post.tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[10px] font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Action Footer */}
                        <div className="p-6 pt-0 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => setSelectedBlogPost(post)}
                            className="font-black text-[#1b2a6b] hover:text-[#152052] transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <span>Read Full Article</span>
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                          </button>

                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(`${post.title} — Read on Eastport College Gazette: https://eastportinternationalcollege.ac.ke/blog`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer"
                            title="Share on WhatsApp"
                          >
                            <Share2 className="w-4 h-4" />
                          </a>
                        </div>
                      </article>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Read Single Blog Post Modal */}
            {selectedBlogPost && (
              <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
                <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
                  {/* Modal Header */}
                  <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-[#1b2a6b]/8 text-[#1b2a6b] border border-[#1b2a6b]/20">
                        {selectedBlogPost.category}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {selectedBlogPost.publishDate} &bull; {selectedBlogPost.readTime}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedBlogPost(null)}
                      className="w-8 h-8 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center transition-colors cursor-pointer text-base font-bold"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Modal Content */}
                  <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
                    {/* Header Details */}
                    <div className="space-y-2">
                      <h2 className="text-xl sm:text-2xl font-black font-serif text-slate-950 leading-tight">
                        {selectedBlogPost.title}
                      </h2>
                      <div className="text-xs text-slate-600 flex items-center gap-2 font-medium">
                        <strong>By {selectedBlogPost.author}</strong>
                        <span>&bull;</span>
                        <span className="text-slate-500">{selectedBlogPost.authorRole}</span>
                      </div>
                    </div>

                    {/* Featured Image */}
                    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-inner">
                      <img
                        src={selectedBlogPost.featuredImage}
                        alt={selectedBlogPost.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = "/photos/banner-newsletter-gazette.jpg";
                        }}
                      />
                    </div>

                    {/* Key Highlights Banner */}
                    <div className="bg-amber-50/90 border border-amber-300/80 rounded-2xl p-5 space-y-2.5">
                      <h4 className="text-xs font-black text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-600" />
                        <span>Key Directive Highlights &amp; Takeaways</span>
                      </h4>
                      <ul className="space-y-1.5 text-xs text-amber-900 leading-relaxed font-medium">
                        {selectedBlogPost.keyHighlights.map((hl, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Article Paragraphs */}
                    <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {selectedBlogPost.content.map((paragraph, idx) => (
                        <p key={idx} className="leading-relaxed">
                          {paragraph}
                        </p>
                      ))}
                    </div>

                    {/* Campus Location Attribution */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs flex-wrap">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#1b2a6b] shrink-0" />
                        <span className="font-bold text-slate-800">
                          Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">
                        KNEC: 518112 &bull; CDACC: 0350007
                      </span>
                    </div>
                  </div>

                  {/* Modal Footer Actions */}
                  <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBlogPost(null);
                        navigateToPage("apply");
                      }}
                      className="px-5 py-2.5 bg-[#1b2a6b] hover:bg-[#152052] text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                    >
                      Apply for January 2027 Intake &rarr;
                    </button>

                    <div className="flex items-center gap-2">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`${selectedBlogPost.title} — Read on Eastport College: https://eastportinternationalcollege.ac.ke/blog`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-3xs"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share Article</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => setSelectedBlogPost(null)}
                        className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* PAGE 8: EMBEDDED ONLINE APPLICATION FORM */}
        {/* ========================================================================= */}
        {activePage === "apply" && (
          <div className="animate-fadeIn">
            <PublicOnlineApplicationPortal
              initialCourseId={applicationInitialCourseId}
              onClose={() => navigateToPage("home")}
              isEmbedded={true}
            />
          </div>
        )}
      </main>

      {/* 4. NEWSLETTER / ACADEMIC GAZETTE SECTION - Full Width with Background Photography */}
      <section
        className="relative w-full py-20 px-4 sm:px-6 lg:px-8 bg-cover bg-center overflow-hidden border-t border-slate-200"
        style={{
          backgroundImage: `url('/photos/banner-newsletter-gazette.jpg')`
        }}
      >
        {/* Deep Slate / Indigo overlay with high photography visibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/70 to-[#001133]/60 pointer-events-none" />

        <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 relative z-10 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/10">
            <div className="space-y-3 max-w-2xl text-white">
              <p className="text-xs font-mono font-black text-amber-300 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span>Stay Informed &bull; Admissions &amp; Academic Gazette</span>
              </p>
              <h2 className="text-2xl sm:text-4xl font-black font-serif text-white tracking-tight leading-tight">
                Subscribe to Eastport Admissions &amp; Academic Gazette
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                Receive official intake deadlines, KNEC exam timetables, county bursary application notices, and campus innovations straight to your inbox.
              </p>
            </div>

            <div className="shrink-0 flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-3.5 py-2 rounded-xl backdrop-blur-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Bi-Weekly Updates</span>
              </div>
              <button
                type="button"
                onClick={() => setIsGazetteFullScreen(true)}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer backdrop-blur-xs shadow-xs"
                title="Expand Eastport Admissions & Academic Gazette to Full Screen"
              >
                <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
                <span>Full Screen Gazette</span>
              </button>
            </div>
          </div>

          {newsletterSubscribed ? (
            <div className="p-6 rounded-2xl bg-emerald-900/80 border border-emerald-500 text-white text-xs flex items-center gap-3 backdrop-blur-sm max-w-2xl">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <strong className="text-sm font-bold block text-white">Thank you for subscribing!</strong>
                <span className="text-emerald-200">You will receive our next academic release, intake bulletin, and exam timetables.</span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleNewsletterSubmit} className="space-y-6 max-w-3xl">
              {/* Persona selector tabs (Clean, non-pill style) */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                  Select Your Profile:
                </label>
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  {["Prospective Student", "Current Student", "Guardian / Parent", "Alumni / Employer"].map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setNewsletterRole(role)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        newsletterRole === role
                          ? "bg-amber-400 text-slate-950 font-black shadow-md scale-102"
                          : "bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10"
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 max-w-2xl">
                <input
                  type="email"
                  required
                  placeholder="Enter your personal or official email address..."
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="w-full flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400 focus:bg-white/15 transition-all backdrop-blur-xs"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-3.5 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer shrink-0 flex items-center justify-center gap-2"
                >
                  <span>Subscribe to Newsletter</span>
                  <Send className="w-3.5 h-3.5 text-amber-300" />
                </button>
              </div>
              <p className="text-[11px] text-slate-400 flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>We respect your privacy. Unsubscribe anytime. Official TVET institutional communications only.</span>
              </p>
            </form>
          )}
        </div>
      </section>

      {/* 5. ACADEMIC FOOTER - Clean White Dominant Palette */}
      <footer className="bg-white text-slate-600 py-14 border-t border-slate-200 text-xs shrink-0">
        <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-3">
              <div>
                <span className="text-sm font-black text-slate-950 uppercase font-serif tracking-tight block">
                  Eastport International Training College
                </span>
              </div>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Registered by TVETA (TVETA/REG/COLLEGE/00341). KNEC Examination Centre No. 518112. CDACC Assessment Centre No. 0350007. Offering practical competency-based qualifications in Kericho CBD.
              </p>
              <div className="text-[11px] text-amber-700 font-mono font-bold bg-amber-50 border border-amber-200/80 p-2.5 rounded-xl">
                Chai Plaza 2nd Floor, Kenyatta Street, Kericho
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-slate-950 font-black text-xs uppercase tracking-wider">Navigation</h4>
              <ul className="space-y-2 text-[11px]">
                <li>
                  <button type="button" onClick={() => navigateToPage("home")} className="text-slate-600 hover:text-[#1b2a6b] transition-colors cursor-pointer">
                    Home Overview
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigateToPage("about", "vision-mission")} className="text-slate-600 hover:text-[#1b2a6b] transition-colors cursor-pointer">
                    About Eastport (Vision &amp; Mission)
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigateToPage("about", "courses-catalog")} className="text-slate-600 hover:text-[#1b2a6b] transition-colors cursor-pointer">
                    {allCourses.length} Accredited Courses
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigateToPage("about", "campus-life")} className="text-slate-600 hover:text-[#1b2a6b] transition-colors cursor-pointer">
                    Campus Life &amp; Hostels
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigateToPage("admissions")} className="text-slate-600 hover:text-[#1b2a6b] transition-colors cursor-pointer">
                    Admissions Guide
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigateToPage("fees")} className="text-slate-600 hover:text-[#1b2a6b] transition-colors cursor-pointer">
                    Fees &amp; M-Pesa Paybill
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigateToPage("blog")} className="text-slate-600 hover:text-[#1b2a6b] transition-colors cursor-pointer">
                    News &amp; Academic Gazette
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigateToPage("contact")} className="text-slate-600 hover:text-[#1b2a6b] transition-colors cursor-pointer">
                    Contact Us &amp; Map
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-slate-950 font-black text-xs uppercase tracking-wider">Leading Faculties</h4>
              <ul className="space-y-2 text-[11px] text-slate-600">
                <li>Health &amp; Social Sciences (Phlebotomy, Nursing)</li>
                <li>Computing &amp; Information Technology</li>
                <li>Business Studies &amp; KASNEB CPA/ATD</li>
                <li>Hospitality, Tourism &amp; Culinary Arts</li>
                <li>Technical Studies &amp; Electrical Engineering</li>
                <li>Beauty Therapy, Hairdressing &amp; Cosmetology</li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-slate-950 font-black text-xs uppercase tracking-wider">College Portals &amp; Almanacs</h4>
              <p className="text-[11px] text-slate-600">
                Staff, enrolled students, and guardians can sign into the central college ERP management workspace.
              </p>
              <button
                type="button"
                onClick={onOpenPortalLogin}
                className="w-full py-2.5 px-3 bg-[#1b2a6b] hover:bg-[#152052] text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>Sign Into School Portal</span>
              </button>

              {/* Calendar of Events Button directly below portal button */}
              <button
                type="button"
                onClick={() => setCalendarModalOpen(true)}
                className="w-full py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-xl border border-slate-200 shadow-2xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-[#1b2a6b]" />
                <span>Calendar of Events 2026/2027</span>
              </button>
            </div>
          </div>

          {/* Unified Bottom Footer Bar: Copyright, Social Icons, and Powered By Attribution */}
          <div className="pt-6 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-sans">
            {/* Left: Copyright */}
            <div className="font-sans text-xs text-slate-500 font-medium text-center md:text-left order-1">
              &copy; {new Date().getFullYear()} Eastport International Training College (EITC). All Rights Reserved.
            </div>

            {/* Center: Social Icons */}
            <div className="flex items-center gap-2 justify-center order-2">
              <a
                href={cmsContent.facebookUrl || "https://facebook.com/EastportCollegeKericho"}
                target="_blank"
                rel="noreferrer"
                title="Eastport on Facebook"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-[#1b2a6b] hover:text-white text-slate-600 border border-slate-200 flex items-center justify-center transition-all hover:scale-110 shadow-3xs"
                aria-label="Facebook"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </a>
              <a
                href={cmsContent.twitterUrl || "https://twitter.com/EastportCollege"}
                target="_blank"
                rel="noreferrer"
                title="Eastport on Twitter / X"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-600 border border-slate-200 flex items-center justify-center transition-all hover:scale-110 shadow-3xs"
                aria-label="Twitter / X"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a
                href={cmsContent.instagramUrl || "https://instagram.com/EastportCollege"}
                target="_blank"
                rel="noreferrer"
                title="Eastport on Instagram"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-pink-500 hover:to-purple-600 hover:text-white text-slate-600 border border-slate-200 flex items-center justify-center transition-all hover:scale-110 shadow-3xs"
                aria-label="Instagram"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
              </a>
              <a
                href={cmsContent.linkedinUrl || "https://linkedin.com/company/eastport-college-kericho"}
                target="_blank"
                rel="noreferrer"
                title="Eastport on LinkedIn"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-[#0077b5] hover:text-white text-slate-600 border border-slate-200 flex items-center justify-center transition-all hover:scale-110 shadow-3xs"
                aria-label="LinkedIn"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
              </a>
              <a
                href={cmsContent.youtubeUrl || "https://youtube.com/@EastportCollege"}
                target="_blank"
                rel="noreferrer"
                title="Eastport on YouTube"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-[#ff0000] hover:text-white text-slate-600 border border-slate-200 flex items-center justify-center transition-all hover:scale-110 shadow-3xs"
                aria-label="YouTube"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </a>
              <a
                href={cmsContent.tiktokUrl || "https://tiktok.com/@eastportcollege"}
                target="_blank"
                rel="noreferrer"
                title="Eastport on TikTok"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-950 hover:text-white text-slate-600 border border-slate-200 flex items-center justify-center transition-all hover:scale-110 shadow-3xs"
                aria-label="TikTok"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
              </a>
              <a
                href={`https://wa.me/${(cmsContent.whatsappNumber || "254757478077").replace(/[^0-9]/g, '')}?text=Hello%20Eastport%20College`}
                target="_blank"
                rel="noreferrer"
                title="Admissions WhatsApp"
                className="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 border border-emerald-200 flex items-center justify-center transition-all hover:scale-110 shadow-3xs"
                aria-label="WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>

            {/* Right: Powered by Dongle Technologies Limited (consistent font-sans, NO underline) */}
            <div className="font-sans text-xs text-slate-500 font-medium flex items-center gap-1.5 flex-wrap justify-center md:justify-end order-3">
              <span>Powered by</span>
              <a
                href={cmsContent.footerPoweredByUrl || "https://dongle-technologies.co.ke"}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-800 hover:text-[#1b2a6b] font-bold no-underline hover:no-underline transition-colors inline-flex items-center gap-1 group"
                title="Dongle Technologies Limited — https://dongle-technologies.co.ke"
              >
                <span>{(cmsContent.footerPoweredByText || "Dongle Technologies Limited").replace(/^Powered by\s*/i, "")}</span>
                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-[#1b2a6b] transition-colors inline-block" />
              </a>
              {isCmsEditorActive && (
                <button
                  type="button"
                  onClick={() => handleOpenCmsModal()}
                  className="ml-2 text-[10px] text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-2 py-0.5 rounded font-sans font-bold cursor-pointer transition-colors"
                >
                  Edit Footer
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* 6. COURSE SYLLABUS & DETAILS MODAL */}
      {selectedCourseForModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCourseForModal(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full text-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-slideUp border border-slate-200 cursor-default"
          >
            <div className="p-6 bg-slate-50 text-slate-900 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-black text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                    {selectedCourseForModal.code}
                  </span>
                  <span className="text-[10px] font-black uppercase text-[#1b2a6b] bg-[#1b2a6b]/8 border border-[#1b2a6b]/20 px-2 py-0.5 rounded">
                    {selectedCourseForModal.level}
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900">{selectedCourseForModal.name}</h3>
                <p className="text-xs text-slate-600">{selectedCourseForModal.school}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCourseForModal(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Examining Body</span>
                  <strong className="text-slate-800">{selectedCourseForModal.examBody || "TVET-CDACC / KNEC"}</strong>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Minimum Entry Requirement</span>
                  <strong className="text-slate-800">{selectedCourseForModal.kcsePrerequisite || "KCSE D"}</strong>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Duration</span>
                  <strong className="text-slate-800">{selectedCourseForModal.duration || "2 Years"}</strong>
                </div>
                {(() => {
                  const modalFeeInfo = resolveCourseApprovedFeeInfo(selectedCourseForModal);
                  return (
                    <div>
                      <span className="text-slate-400 uppercase text-[10px] font-bold block">
                        Tuition Fee ({modalFeeInfo.compactBadge})
                      </span>
                      <strong className="text-emerald-700 font-mono text-sm">
                        {modalFeeInfo.formattedPrice} {modalFeeInfo.unitLabel}
                      </strong>
                      {modalFeeInfo.subNote && (
                        <span className="block text-[10px] text-slate-500 font-medium mt-0.5">
                          {modalFeeInfo.subNote}
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wide">Study Modes Available:</h4>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-medium">Full-time Regular (Day)</span>
                  <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-medium">Evening Classes (Working Professionals)</span>
                  <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-medium">Saturday Intensive</span>
                  <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-medium">Distance Learning</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wide">Included in Programme:</h4>
                <ul className="space-y-1.5 text-slate-600">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Hands-on practical laboratory simulation at Chai Plaza campus</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Structured clinical / industrial attachment placement support</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Official TVETA / KNEC accredited certification</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedCourseForModal(null)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl border border-slate-200 text-xs cursor-pointer"
              >
                Close
              </button>

              <button
                type="button"
                onClick={() => {
                  const courseId = selectedCourseForModal.id;
                  setSelectedCourseForModal(null);
                  handleLaunchApplication(courseId);
                }}
                className="px-5 py-2 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black rounded-xl text-xs shadow transition-all cursor-pointer flex items-center gap-1.5"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Apply for this Course Now</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7a. OFFICIAL PUBLIC GRADUATION LIST LOOKUP MODAL (Max-Visibility Names-First Design) */}
      {graduationListModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) closeGraduationListModal();
          }}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl sm:rounded-3xl max-w-6xl w-full max-h-[92vh] text-slate-800 shadow-2xl overflow-hidden flex flex-col animate-slideUp border border-slate-200 cursor-default"
          >
            {/* Compact Single-Row Header */}
            <div className="px-4 sm:px-6 py-3 bg-gradient-to-r from-[#1b2a6b] to-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-amber-400/20 border border-amber-400/40 shrink-0 hidden sm:flex">
                  <GraduationCap className="w-5 h-5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-lg font-black font-serif text-white truncate">
                      {activePublicGradBundle?.posting.title || "1st Annual Graduation & Valedictory Ceremony — Class of 2026"}
                    </h3>
                    {activePublicGradBundle && (
                      <span className="text-[10px] font-mono font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full shrink-0">
                        {activePublicGradBundle.totalCount} Graduands
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-200 mt-0.5">
                    <span className="font-mono text-amber-200 font-bold">
                      {activePublicGradBundle?.posting.graduationDate || "2026-12-11"} (11/12/2026)
                    </span>
                    <span>&bull;</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-300" />
                      <span>{activePublicGradBundle?.posting.venue || "Kericho Primary Grounds"}</span>
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={closeGraduationListModal}
                className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer transition-colors shrink-0"
                title="Close Graduation List"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activePublicGradBundle && activePublicGradBundle.totalCount > 0 ? (
              <>
                {/* Ultra-Compact Single-Line Sticky Search, Course Filter, Layout Toggle & Collapsible Info */}
                <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 shrink-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={publicGradSearch}
                        onChange={(e) => setPublicGradSearch(e.target.value)}
                        placeholder="Search by Graduand Name or Admission Number..."
                        className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#1b2a6b]"
                      />
                    </div>

                    <select
                      value={publicGradCourseFilter}
                      onChange={(e) => setPublicGradCourseFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 max-w-[230px]"
                    >
                      <option value="All">All Courses ({activePublicGradBundle.courses.length})</option>
                      {activePublicGradBundle.courses.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    {/* Layout Switcher: By Course vs Full Roster Table */}
                    <div className="flex items-center gap-0.5 bg-slate-200/80 p-0.5 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setPublicGradViewMode("grouped")}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          publicGradViewMode === "grouped"
                            ? "bg-[#1b2a6b] text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        By Course
                      </button>
                      <button
                        type="button"
                        onClick={() => setPublicGradViewMode("table")}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          publicGradViewMode === "table"
                            ? "bg-[#1b2a6b] text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Full Roster ({filteredPublicGraduands.length})
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowPublicGradDetails(!showPublicGradDetails)}
                      className="px-2.5 py-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      {showPublicGradDetails ? "Hide Ceremony Info" : "Ceremony Details"}
                    </button>
                  </div>

                  {/* Collapsible Ceremony Info & Registrar Notice (Collapsed by default so names fill the screen!) */}
                  {showPublicGradDetails && (
                    <div className="pt-2 border-t border-slate-200 space-y-2 animate-fadeIn">
                      {publicGraduationLists.length > 1 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-500 uppercase">Congregation:</span>
                          <select
                            value={activePublicGradBundle.posting.id}
                            onChange={(e) => {
                              setSelectedPublicGradPostingId(e.target.value);
                              setPublicGradCourseFilter("All");
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900"
                          >
                            {publicGraduationLists.map((b) => (
                              <option key={b.posting.id} value={b.posting.id}>
                                {b.posting.title} ({b.posting.graduationDate}) — {b.totalCount} Graduands
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="bg-white rounded-xl p-2 border border-slate-200">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Date</span>
                          <span className="font-mono font-black text-[#1b2a6b]">{activePublicGradBundle.posting.graduationDate}</span>
                        </div>
                        <div className="bg-white rounded-xl p-2 border border-slate-200">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Venue</span>
                          <span className="font-bold text-slate-800">{activePublicGradBundle.posting.venue}</span>
                        </div>
                        <div className="bg-white rounded-xl p-2 border border-slate-200">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Rehearsal</span>
                          <span className="font-mono font-bold text-slate-700">{activePublicGradBundle.posting.rehearsalDate || "2026-12-10"}</span>
                        </div>
                        <div className="bg-white rounded-xl p-2 border border-slate-200">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Gown Collection</span>
                          <span className="font-bold text-slate-700">{activePublicGradBundle.posting.gownCollectionDates || "Main Office"}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Maximized Scrollable Graduands Roster (~85% of viewport!) */}
                <div className="p-4 sm:p-5 overflow-y-auto flex-1 bg-slate-50/40 space-y-4">
                  {filteredPublicGraduands.length === 0 ? (
                    <div className="py-12 text-center space-y-2">
                      <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-700">No graduand matched "{publicGradSearch}"</p>
                      <p className="text-xs text-slate-500">
                        Check the spelling of your name or admission number, or contact the Academic Registrar desk.
                      </p>
                    </div>
                  ) : publicGradViewMode === "table" ? (
                    (() => {
                      const pagedGraduands = paginateItems(
                        filteredPublicGraduands,
                        publicGradPage,
                        publicGradPageSize
                      );
                      return (
                        <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-xs">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead className="bg-slate-900 text-white text-[11px] uppercase tracking-wider sticky top-0 z-10">
                                <tr>
                                  <th className="py-2.5 px-3.5 w-12 font-mono">#</th>
                                  <th className="py-2.5 px-3.5">Graduand Full Name</th>
                                  <th className="py-2.5 px-3.5">Admission Number</th>
                                  <th className="py-2.5 px-3.5">Course / Program</th>
                                  <th className="py-2.5 px-3.5">Award</th>
                                  <th className="py-2.5 px-3.5 text-right">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {pagedGraduands.pageItems.map((g, idx) => (
                                  <tr key={g.id} className="odd:bg-white even:bg-slate-50/70 hover:bg-indigo-50/50 transition-colors">
                                    <td className="py-2.5 px-3.5 font-mono text-xs font-bold text-slate-400">
                                      {String(pagedGraduands.startIndex + idx).padStart(2, "0")}
                                    </td>
                                    <td className="py-2.5 px-3.5">
                                      <span className="text-[13px] sm:text-sm font-black text-slate-950 tracking-tight uppercase">
                                        {g.fullName}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3.5 font-mono text-xs font-bold text-[#1b2a6b] whitespace-nowrap">
                                      {g.admissionNo || "—"}
                                    </td>
                                    <td className="py-2.5 px-3.5 text-xs font-semibold text-slate-800">
                                      {g.courseName}
                                    </td>
                                    <td className="py-2.5 px-3.5 text-xs text-slate-600 whitespace-nowrap">
                                      {formatPublicAwardLabel(g.awardLevel)}
                                    </td>
                                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                      <span
                                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                          g.listStatus === "Cleared & Approved" || g.listStatus === "Conferred"
                                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                            : "bg-amber-50 text-amber-800 border-amber-200"
                                        }`}
                                      >
                                        {g.listStatus === "Cleared & Approved" ? "Approved" : g.listStatus}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <PaginationBar
                            currentPage={pagedGraduands.currentPage}
                            totalItems={pagedGraduands.totalItems}
                            pageSize={pagedGraduands.pageSize}
                            onPageChange={setPublicGradPage}
                            onPageSizeChange={(nextSize) => {
                              setPublicGradPageSize(nextSize);
                              setPublicGradPage(1);
                            }}
                            itemLabel="graduands"
                          />
                        </div>
                      );
                    })()
                  ) : (
                    groupedPublicGraduands.map(([courseName, list]) => (
                      <div key={courseName} className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-xs">
                        <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2">
                          <h4 className="text-xs sm:text-sm font-black tracking-wide uppercase">{courseName}</h4>
                          <span className="text-[11px] font-mono font-black bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full shrink-0">
                            {list.length} {list.length === 1 ? "Graduand" : "Graduands"}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-slate-100">
                          {list.map((g, idx) => (
                            <div
                              key={g.id}
                              className="px-4 py-3 bg-white hover:bg-indigo-50/40 flex items-center justify-between gap-3 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-7 h-7 rounded-lg bg-[#1b2a6b]/8 border border-[#1b2a6b]/15 text-[#1b2a6b] font-mono text-xs font-black flex items-center justify-center shrink-0">
                                  {String(idx + 1).padStart(2, "0")}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-[13px] sm:text-sm font-black text-slate-950 tracking-tight uppercase truncate">
                                    {g.fullName}
                                  </div>
                                  <div className="text-[11px] font-mono font-bold text-[#1b2a6b] mt-0.5 truncate">
                                    {g.admissionNo ? `${g.admissionNo} \u2022 ` : ""}{formatPublicAwardLabel(g.awardLevel)}
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${
                                  g.listStatus === "Cleared & Approved" || g.listStatus === "Conferred"
                                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                    : "bg-amber-50 text-amber-800 border-amber-200"
                                }`}
                              >
                                {g.listStatus === "Cleared & Approved" ? "Approved" : g.listStatus}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="p-8 sm:p-10 text-center space-y-4 flex-1 flex flex-col items-center justify-center">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                  <GraduationCap className="w-8 h-8 text-amber-600" />
                </div>
                <div className="space-y-1.5 max-w-xl mx-auto">
                  <h4 className="text-lg font-black text-slate-900 font-serif">
                    1st Annual Graduation Ceremony — Friday, 11 December 2026 (Kericho Primary Grounds)
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    The Office of the Academic Registrar is finalizing clearance verification for the inaugural Class of 2026. Once published from the ERP Graduation Office, all approved graduands will appear live and searchable here by Name, Admission Number, and Course.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGraduationListModalOpen(false);
                      onOpenPortalLogin();
                    }}
                    className="px-5 py-2.5 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-xs rounded-xl shadow-xs cursor-pointer"
                  >
                    Student Portal Login (Check Clearance)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGraduationListModalOpen(false);
                      navigateToPage("contact");
                    }}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Contact Registrar Desk
                  </button>
                </div>
              </div>
            )}

            {/* Slim Footer */}
            <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <span className="text-[11px] text-slate-500 font-mono truncate">
                1st Annual Graduation &bull; Kericho Primary Grounds &bull; Showing {filteredPublicGraduands.length} of {activePublicGradBundle?.totalCount || 0}
              </span>
              <button
                type="button"
                onClick={closeGraduationListModal}
                className="px-4 py-1.5 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-xs rounded-xl shadow-xs cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. CALENDAR OF EVENTS MODAL */}
      {calendarModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setCalendarModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full text-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-slideUp border border-slate-200 cursor-default"
          >
            <div className="p-6 bg-slate-50 text-slate-900 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-black text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                    Official College Almanac
                  </span>
                  <span className="text-[10px] font-black uppercase text-[#1b2a6b] bg-[#1b2a6b]/8 border border-[#1b2a6b]/20 px-2 py-0.5 rounded-md">
                    Academic Year 2026 / 2027
                  </span>
                </div>
                <h3 className="text-xl font-black text-slate-900 font-serif">
                  Calendar of Academic Events &amp; Milestones
                </h3>
                <p className="text-xs text-slate-600">
                  Key dates for admissions, KNEC &amp; KASNEB examinations, student innovation fairs, and graduation ceremonies.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCalendarModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="px-6 py-3 bg-white border-b border-slate-200 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {availableEventCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCalendarCategoryFilter(cat)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    calendarCategoryFilter === cat
                      ? "bg-[#1b2a6b] text-white shadow-2xs"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  }`}
                >
                  {cat === "all" ? `All Events (${websiteEvents.length})` : cat}
                </button>
              ))}
            </div>

            {/* Events List */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {websiteEvents.filter(
                (ev) => calendarCategoryFilter === "all" || ev.category.toLowerCase() === calendarCategoryFilter.toLowerCase()
              ).map((ev) => (
                <div
                  key={ev.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#1b2a6b]/30 transition-all space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${ev.badgeColor}`}>
                        {ev.category}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-500">
                        {ev.month}
                      </span>
                    </div>
                    <div className="text-xs font-mono font-black text-[#1b2a6b]">
                      {ev.date}
                    </div>
                  </div>

                  <h4 className="text-sm font-black text-slate-900">{ev.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{ev.description}</p>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                    <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span>{ev.location}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500 font-mono">
                KNEC: 518112 | CDACC: 0350007 | TVETA/REG/COLLEGE/00341
              </span>
              <button
                type="button"
                onClick={() => setCalendarModalOpen(false)}
                className="px-5 py-2 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-xs rounded-xl shadow-xs cursor-pointer transition-colors"
              >
                Close Calendar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7b. FULL SCREEN ACADEMIC GAZETTE & BULLETIN MODAL */}
      {isGazetteFullScreen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsGazetteFullScreen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 animate-fadeIn cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-5xl w-full text-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[95vh] border border-slate-200 cursor-default"
          >
            {/* Modal Top Header */}
            <div className="p-6 bg-gradient-to-r from-slate-900 via-[#0b192c] to-slate-900 text-white flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-black uppercase text-amber-300 bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 rounded-md">
                    Official Institutional Gazette
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                    KNEC: 518112 &bull; CDACC: 0350007
                  </span>
                  <span className="text-[10px] font-mono text-indigo-300">
                    Bi-Weekly Circular No. 24/2026
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black font-serif text-white tracking-tight">
                  Eastport Admissions &amp; Academic Gazette
                </h3>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  Authoritative announcements on January 2027 intake deadlines, TVETA-CDACC competencies, KNEC modular timetables, and Kericho County bursary application frameworks.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsGazetteFullScreen(false)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Close Full Screen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 scrollbar-thin">
              {/* Subscription Bar inside Full Screen */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Subscribe for Instant Gazette Dispatch</h4>
                    <p className="text-xs text-slate-600">Get bulletins automatically delivered to your inbox upon publication.</p>
                  </div>
                  {newsletterSubscribed && (
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-3 py-1 rounded-full flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Subscribed &amp; Active</span>
                    </span>
                  )}
                </div>

                {!newsletterSubscribed && (
                  <form onSubmit={handleNewsletterSubmit} className="space-y-3">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="text-[11px] font-bold text-slate-500 uppercase mr-1">I am a:</span>
                      {["Prospective Student", "Current Student", "Guardian / Parent", "Alumni / Employer"].map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setNewsletterRole(role)}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            newsletterRole === role
                              ? "bg-[#1b2a6b] text-white shadow-2xs"
                              : "bg-white hover:bg-slate-200 text-slate-700 border border-slate-200"
                          }`}
                        >
                          {role}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3">
                      <input
                        type="email"
                        required
                        placeholder="Enter your personal or official email address..."
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        className="w-full flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1b2a6b]"
                      />
                      <button
                        type="submit"
                        className="w-full sm:w-auto px-6 py-2.5 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-xs rounded-xl shadow-xs transition-all cursor-pointer shrink-0 flex items-center justify-center gap-2"
                      >
                        <span>Subscribe to Newsletter</span>
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Published Gazette Circulars Grid */}
              <div className="space-y-4">
                <h4 className="text-xs font-mono font-bold uppercase text-slate-500 tracking-wider">
                  Latest Gazette Releases &amp; Academic Directives
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Bulletin 1 */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-3xs space-y-3 hover:border-[#1b2a6b]/20 transition-all">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-[#1b2a6b] bg-[#1b2a6b]/8 border border-[#1b2a6b]/20 px-2 py-0.5 rounded">
                        ADMISSIONS NOTICE
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">Oct 2026</span>
                    </div>
                    <h5 className="text-sm font-bold text-slate-900 leading-snug">
                      January 2027 Main Intake Admissions &amp; Enrolment Directive
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Official portal registration is now active for diploma and certificate qualifications across 11 faculties. Certified KCSE result slips accepted for provisional placement. Early orientation begins January 4, 2027.
                    </p>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-emerald-700 font-bold">Status: Open &amp; Accepting</span>
                      <span className="font-mono text-slate-500">Chai Plaza 2nd Flr</span>
                    </div>
                  </div>

                  {/* Bulletin 2 */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-3xs space-y-3 hover:border-[#1b2a6b]/20 transition-all">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                        EXAMINATIONS DESK
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">KNEC 518112</span>
                    </div>
                    <h5 className="text-sm font-bold text-slate-900 leading-snug">
                      KNEC Centre 518112 &amp; CDACC Centre 0350007 Assessment Guidelines
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      National theory and practical examination series rules released. Candidates must maintain 100% financial clearance to unlock tamper-proof digital Examination Access Cards before sitting modular series.
                    </p>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-[#1b2a6b] font-bold">Exam Centre: 518112</span>
                      <span className="font-mono text-slate-500">CDACC: 0350007</span>
                    </div>
                  </div>

                  {/* Bulletin 3 */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-3xs space-y-3 hover:border-[#1b2a6b]/20 transition-all">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        FINANCE &amp; AID
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">BURSARIES</span>
                    </div>
                    <h5 className="text-sm font-bold text-slate-900 leading-snug">
                      Kericho County &amp; NG-CDF Bursary Application Framework
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Eastport accepts verified constituency CDF, County Government bursary cheques, and Kuccps TVET funding allocations. Flexible 3-stage termly installment schedule (50% on reporting, 30% mid-term, 20% finals).
                    </p>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-emerald-700 font-bold">Paybill: 888880</span>
                      <span className="font-mono text-slate-500">NCBA Main Tuition</span>
                    </div>
                  </div>

                  {/* Bulletin 4 */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-3xs space-y-3 hover:border-[#1b2a6b]/20 transition-all">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-purple-800 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded">
                        CAMPUS INNOVATIONS
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">LAB SIMULATION</span>
                    </div>
                    <h5 className="text-sm font-bold text-slate-900 leading-snug">
                      Campus Modernization: Simulation Labs &amp; Clinical Mannequins
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Upgrade of Chai Plaza 2nd Floor technical laboratories complete. Includes 60-seat dual-display computer programming terminal, high-frequency ECG clinical simulators, and commercial baking convection ovens.
                    </p>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-purple-700 font-bold">70% Practical Ratio</span>
                      <span className="font-mono text-slate-500">Kericho CBD Campus</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Bottom Strip */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-500 font-mono text-[11px]">
                Eastport International Training College Gazette • Chai Plaza, Kericho CBD
              </span>
              <button
                type="button"
                onClick={() => setIsGazetteFullScreen(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-[#152052] text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Close Gazette
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. FLOATING WHATSAPP ADMISSIONS HOTLINE BUTTON */}
      <a
        href={`https://wa.me/${(cmsContent.whatsappNumber || "254757478077").replace(/[^0-9]/g, '')}?text=Hello%20Eastport%20Admissions%2C%20I%20would%20like%20inquiries%20about%20January%202027%20intake%20courses`}
        target="_blank"
        rel="noreferrer"
        title="Chat with Admissions on WhatsApp"
        className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 bg-emerald-600 hover:bg-emerald-500 text-white p-3 sm:p-3.5 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 flex items-center gap-2 group active:scale-95 animate-float hover-lift"
      >
        <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />
        <span className="text-xs font-bold max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs transition-all duration-300 hidden sm:inline-block">
          Admissions Chat
        </span>
      </a>

      {/* 9. FLOATING CMS & PHOTO EDITOR QUICK ACCESS BUTTON (Restricted to Authorized Technical Admins) */}
      {canShowCmsButtons && (
        <button
          type="button"
          onClick={() => handleOpenCmsModal()}
          title="Admin Website CMS: Change Photos & Copy"
          className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-40 bg-slate-900/95 hover:bg-[#1b2a6b] text-white p-3 sm:px-4 sm:py-3 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 flex items-center gap-2 group active:scale-95 border border-white/20 backdrop-blur-md cursor-pointer hover-lift"
        >
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-amber-400/20 text-amber-300 flex items-center justify-center">
            <Camera className="w-3.5 h-3.5 group-hover:rotate-12 transition-transform" />
          </div>
          <span className="text-xs font-bold tracking-wide hidden sm:inline-block">
            Edit Photos &amp; Copy
          </span>
        </button>
      )}

      {/* 10. WEBSITE PHOTO & CONTENT CMS MODAL */}
      <WebsiteCmsModal
        isOpen={cmsModalOpen}
        onClose={() => setCmsModalOpen(false)}
        onSaved={(updated) => setCmsContent(updated)}
      />

      {/* 11. TECHNICAL ADMINISTRATOR SECURITY VERIFICATION MODAL */}
      {topAdminAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 via-[#0b192c] to-slate-900 text-white p-6 space-y-2 border-b border-indigo-900/40">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Lock className="w-3 h-3" />
                  <span>Security Clearance</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTopAdminAuthModalOpen(false);
                    setAdminPasscode("");
                    setAdminAuthError("");
                  }}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <span>Technical Administrators Only</span>
              </h3>
              <p className="text-xs text-indigo-200/80 leading-relaxed">
                Website editing (photography, hero banners, intake copy, and admissions hotlines) is reserved for authorized system administrators.
              </p>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Authorized System Administration</span>
                </div>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Please verify your administrator passcode to open the visual photo and copy editor. All updates reflect live on the public website immediately.
                </p>
              </div>

              {adminAuthError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{adminAuthError}</span>
                </div>
              )}

              <form onSubmit={handleVerifyTopAdmin} className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Enter Technical Administrator Passcode
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      autoFocus
                      required
                      placeholder="Enter administrator passcode..."
                      value={adminPasscode}
                      onChange={(e) => setAdminPasscode(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1b2a6b] font-mono"
                    />
                    <Key className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Passcode verified against Eastport College Executive Security Key.
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 bg-[#1b2a6b] hover:bg-[#152052] text-white font-black text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    Authenticate &amp; Open CMS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTopAdminAuthModalOpen(false);
                      onOpenPortalLogin();
                    }}
                    className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Portal Login
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
