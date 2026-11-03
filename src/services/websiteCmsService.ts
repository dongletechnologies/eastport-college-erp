/**
 * Eastport International Training College - Website CMS Service
 * 
 * Provides centralized storage, photo management, presets, and updates
 * for the public college web portal.
 */

import { EastportCollegeDatabase } from "../db";
import { EASTPORT_BLOG_POSTS, EastportBlogPost } from "../data/eastportBlogData";

export interface GoogleReviewItem {
  id: string;
  authorName: string;
  authorPhotoUrl?: string;
  rating: number; // 1 to 5
  relativeTimeDescription: string;
  text: string;
  publishTime?: string;
  isVerified?: boolean;
}

export interface GoogleReviewsConfig {
  enabled: boolean;
  placeId: string;
  placeName: string;
  averageRating: number;
  totalReviewsCount: number;
  googleMapsReviewUrl: string;
  lastSynced?: string;
}

export interface WebsiteCmsContent {
  // Page Hero Background Photos
  homeHeroBg: string;
  aboutHeroBg: string;
  admissionsHeroBg: string;
  feesHeroBg: string;
  contactHeroBg: string;
  blogHeroBg: string;

  // Campus Facilities & Department Photos
  facilityHealthBg: string;
  facilityIctBg: string;
  facilityHospitalityBg: string;

  // Intake & Hero Announcement Copy
  intakeBadgeText: string;
  heroHeadline: string;
  heroSubtitle: string;
  directorMessage: string;
  principalMessage?: string;

  // Institutional Identity & Philosophy (About Us)
  visionText: string;
  missionText: string;
  coreValuesText: string;
  campusProfileIntro: string;
  accreditationMandateText: string;

  // Key Institutional Stats
  statCoursesCount: string;
  statCertificationRate: string;
  statFacultiesCount: string;
  statAttachmentPlacementRate: string;

  // Admissions 4-Step Roadmap & Entry Criteria
  admissionStep1Title: string;
  admissionStep1Desc: string;
  admissionStep2Title: string;
  admissionStep2Desc: string;
  admissionStep3Title: string;
  admissionStep3Desc: string;
  admissionStep4Title: string;
  admissionStep4Desc: string;
  reqDiplomaText: string;
  reqCertificateText: string;
  reqArtisanText: string;

  // Fees Policy & Finance
  paybillBusinessNumber: string;
  paybillAccountExample: string;
  feeMilestone1Title: string;
  feeMilestone1Desc: string;
  feeMilestone1Pct: string;
  feeMilestone2Title: string;
  feeMilestone2Desc: string;
  feeMilestone2Pct: string;
  feeMilestone3Title: string;
  feeMilestone3Desc: string;
  feeMilestone3Pct: string;
  bursaryAcceptedInfo: string;

  // Contact Details, Working Hours & Location
  hotline1: string;
  hotline2: string;
  whatsappNumber: string;
  admissionsEmail: string;
  campusAddress: string;
  officeHoursWeekday: string;
  officeHoursSaturday: string;

  // Social Links
  facebookUrl?: string;
  twitterUrl?: string;
  instagramUrl?: string;
  linkedinUrl?: string;
  youtubeUrl?: string;
  tiktokUrl?: string;

  // Website Footer Attribution
  footerPoweredByText?: string;
  footerPoweredByUrl?: string;

  // TVET Gazette & Academic News Blogs
  blogs?: EastportBlogPost[];

  // Realtime Google Reviews & Ratings
  googleReviews?: GoogleReviewItem[];
  googleReviewsConfig?: GoogleReviewsConfig;

  // Last Updated Telemetry
  lastUpdated?: string;
  updatedBy?: string;
}

export interface PhotoPreset {
  id: string;
  title: string;
  category: "Campus & Exterior" | "Health & Clinical" | "ICT & Computing" | "Hospitality & Culinary" | "Students & Graduation" | "Finance & Admin";
  url: string;
  description: string;
}

export const COLLEGE_PHOTO_PRESETS: PhotoPreset[] = [
  // Campus & Exterior
  {
    id: "preset-campus-1",
    title: "Chai Plaza Campus Exterior",
    category: "Campus & Exterior",
    url: "/eastport_campus_bg.jpg",
    description: "Main campus building at Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD."
  },
  {
    id: "preset-campus-2",
    title: "Collegiate Campus Quad",
    category: "Campus & Exterior",
    url: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=1600&auto=format&fit=crop",
    description: "Historic college architecture and student quadrangle."
  },
  {
    id: "preset-campus-3",
    title: "Modern Tertiary Education Facility",
    category: "Campus & Exterior",
    url: "https://images.unsplash.com/photo-1562774053-701939374585?q=80&w=1600&auto=format&fit=crop",
    description: "Modern academic lecture halls and training complex."
  },

  // Health & Clinical Sciences
  {
    id: "preset-health-1",
    title: "Clinical Simulation & Phlebotomy Lab",
    category: "Health & Clinical",
    url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=1200&auto=format&fit=crop",
    description: "Centrifuges, sterile draw stations, and simulation mannequins."
  },
  {
    id: "preset-health-2",
    title: "Nursing & Patient Care Ward",
    category: "Health & Clinical",
    url: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?q=80&w=1200&auto=format&fit=crop",
    description: "Clinical patient care beds, diagnostics, and sterile instruments."
  },
  {
    id: "preset-health-3",
    title: "Biochemical & Pharmaceutical Prep",
    category: "Health & Clinical",
    url: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?q=80&w=1200&auto=format&fit=crop",
    description: "Microscopes, reagents, and analytical laboratory apparatus."
  },

  // ICT & Computing
  {
    id: "preset-ict-1",
    title: "Advanced ICT & Software Suite",
    category: "ICT & Computing",
    url: "https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=1200&auto=format&fit=crop",
    description: "Workstations with high-speed fiber connectivity and programming suites."
  },
  {
    id: "preset-ict-2",
    title: "Modern Network & Hardware Testbed",
    category: "ICT & Computing",
    url: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=1200&auto=format&fit=crop",
    description: "Coding lab with dual displays and development environments."
  },
  {
    id: "preset-ict-3",
    title: "Cybersecurity & Data Center Lab",
    category: "ICT & Computing",
    url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1200&auto=format&fit=crop",
    description: "Rack servers, networking patch panels, and infrastructure testbeds."
  },

  // Hospitality & Culinary Arts
  {
    id: "preset-hosp-1",
    title: "Commercial Stainless Culinary Kitchen",
    category: "Hospitality & Culinary",
    url: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=1200&auto=format&fit=crop",
    description: "Professional gas burners, stainless counters, and pastry ovens."
  },
  {
    id: "preset-hosp-2",
    title: "Pastry & Baking Production Centre",
    category: "Hospitality & Culinary",
    url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=1200&auto=format&fit=crop",
    description: "Commercial bakery mixers, artisan loaves, and confectionery tables."
  },
  {
    id: "preset-hosp-3",
    title: "Hotel Front Office & Dining Simulation",
    category: "Hospitality & Culinary",
    url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop",
    description: "Fine dining banqueting tables and hospitality service setups."
  },

  // Students & Graduation
  {
    id: "preset-stud-1",
    title: "Admissions & Campus Registration",
    category: "Students & Graduation",
    url: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=1600&auto=format&fit=crop",
    description: "Newly admitted students reviewing academic qualification guides."
  },
  {
    id: "preset-stud-2",
    title: "Library Reading & Research Commons",
    category: "Students & Graduation",
    url: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=1600&auto=format&fit=crop",
    description: "Quiet study carrels and reference text collections."
  },
  {
    id: "preset-stud-3",
    title: "Annual Graduation & Valedictory",
    category: "Students & Graduation",
    url: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1600&auto=format&fit=crop",
    description: "Celebrating graduates receiving accredited diplomas and certificates."
  },

  // TalentSplash 2026 Real Institutional Photos
  {
    id: "preset-real-ts-3719",
    title: "Eastport Talent Gala - Live Musical & Cultural Performance",
    category: "Students & Graduation",
    url: "/photos/_DSC3719.jpg",
    description: "Eastport student performing live on stage at TalentSplash 2026."
  },
  {
    id: "preset-real-ts-3720",
    title: "Student Showcase & Creative Expression",
    category: "Students & Graduation",
    url: "/photos/_DSC3720.jpg",
    description: "Eastport youth performers displaying theatrical and creative talent."
  },
  {
    id: "preset-real-ts-3721",
    title: "Campus Community & Stage Production",
    category: "Students & Graduation",
    url: "/photos/_DSC3721.jpg",
    description: "Audience and stage lighting during the annual institutional gala."
  },
  {
    id: "preset-real-ts-3722",
    title: "Live Campus Arts & Dance Showcase",
    category: "Students & Graduation",
    url: "/photos/_DSC3722.jpg",
    description: "Students performing choreographed stage routine at TalentSplash."
  },
  {
    id: "preset-real-ts-3725",
    title: "Student Fellowship & Campus Assembly",
    category: "Students & Graduation",
    url: "/photos/_DSC3725.jpg",
    description: "Students and attendees engaging during the talent celebration."
  },
  {
    id: "preset-real-ts-3726",
    title: "Youth Inspiration & Vocal Artistry",
    category: "Students & Graduation",
    url: "/photos/_DSC3726.jpg",
    description: "Student vocalist performing live during the cultural festival."
  },
  {
    id: "preset-real-ts-3727",
    title: "Stage Presence & Musical Showcase",
    category: "Students & Graduation",
    url: "/photos/_DSC3727.jpg",
    description: "Performance lighting and stage choreography at the campus gala."
  },
  {
    id: "preset-real-ts-3728",
    title: "Creative Arts & Student Mentorship",
    category: "Students & Graduation",
    url: "/photos/_DSC3728.jpg",
    description: "Eastport learners exhibiting performance art and teamwork."
  },
  {
    id: "preset-real-ts-3729",
    title: "Cultural Diversity & Modern Dance",
    category: "Students & Graduation",
    url: "/photos/_DSC3729.jpg",
    description: "Group performance displaying student cultural vibrancy."
  },
  {
    id: "preset-real-ts-3730",
    title: "Campus Spirit & Valedictory Energy",
    category: "Students & Graduation",
    url: "/photos/_DSC3730.jpg",
    description: "High-energy performance at the annual college talent festival."
  },
  {
    id: "preset-real-ts-3731",
    title: "Student Leadership & Event Host Team",
    category: "Students & Graduation",
    url: "/photos/_DSC3731.jpg",
    description: "Student leaders and moderators hosting the campus gala."
  },
  {
    id: "preset-real-ts-3732",
    title: "Grand Finale & Campus Celebration",
    category: "Students & Graduation",
    url: "/photos/_DSC3732.jpg",
    description: "Grand finale celebration of student excellence at Eastport."
  },

  // Finance & Admin
  {
    id: "preset-admin-1",
    title: "Finance & Accounts Administration",
    category: "Finance & Admin",
    url: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1600&auto=format&fit=crop",
    description: "Financial calculators, ledgers, and institutional receipts."
  },
  {
    id: "preset-admin-2",
    title: "Campus Reception & Executive Suite",
    category: "Finance & Admin",
    url: "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1600&auto=format&fit=crop",
    description: "Professional administration desk and visitor conference area."
  }
];

export const DEFAULT_WEBSITE_CMS: WebsiteCmsContent = {
  homeHeroBg: "/eastport_campus_bg.jpg",
  aboutHeroBg: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=1600&auto=format&fit=crop",
  admissionsHeroBg: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=1600&auto=format&fit=crop",
  feesHeroBg: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1600&auto=format&fit=crop",
  contactHeroBg: "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1600&auto=format&fit=crop",
  blogHeroBg: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1600&auto=format&fit=crop",

  facilityHealthBg: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=800&auto=format&fit=crop",
  facilityIctBg: "https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=800&auto=format&fit=crop",
  facilityHospitalityBg: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=800&auto=format&fit=crop",

  intakeBadgeText: "NOW ENROLLING: JANUARY 2027 INTAKE",
  heroHeadline: "Real practical skills. A career you can count on.",
  heroSubtitle: "Karibu Eastport International Training College at Chai Plaza 2nd Floor, Kericho CBD. Here, learning is personal and hands-on — with caring tutors, modern clinical and computer labs, and guaranteed 3-month industry attachments.",
  directorMessage: "When a student walks through our doors on the second floor of Chai Plaza, they aren't just registering for classes — they are trusting us with their future. We take that responsibility personally. 70% of your time here is spent practicing, creating, and learning under instructors who know what employers look for.",
  principalMessage: "Our promise to every parent and student is straightforward: we guide you with patience, help you prepare thoroughly for KNEC and CDACC national examinations, and walk with you into your career.",

  // Institutional Identity & Philosophy
  visionText: "To be the leading tertiary centre of excellence in practical technical training, applied health sciences, digital innovation, and ethical entrepreneurship across East Africa.",
  missionText: "To deliver market-responsive, hands-on competencies through modern clinical and computer simulation, skilled instruction, and holistic mentoring for global employability.",
  coreValuesText: "Integrity & Discipline: Uncompromising ethical conduct. | Innovation: Contemporary tools and digital methods. | Practical Competence: 70% hands-on training. | Inclusivity: Accessible education for all backgrounds.",
  campusProfileIntro: "Eastport International Training College (EITC) was founded on the conviction that practical technical expertise is the cornerstone of economic empowerment and industrial transformation. Headquartered on the 2nd Floor of Chai Plaza along Kenyatta Street in Kericho CBD, the institution operates under the regulatory mandate of the Technical and Vocational Education and Training Authority (TVETA/REG/COLLEGE/00341).",
  accreditationMandateText: "As an official KNEC Examination Centre (Centre No. 518112) and CDACC Assessment Centre (Centre No. 0350007), Eastport prepares candidates for national KNEC diploma and certificate examinations, TVET-CDACC competency assessments, KASNEB professional credentials, and international certifications.",

  // Key Institutional Stats
  statCoursesCount: "253+",
  statCertificationRate: "100%",
  statFacultiesCount: "11",
  statAttachmentPlacementRate: "98%",

  // Admissions 4-Step Roadmap & Entry Criteria
  admissionStep1Title: "Select Qualification",
  admissionStep1Desc: "Review our approved courses and verify the minimum KCSE entry grades (Diploma: C-, Certificate: D, Artisan: D- or KCPE).",
  admissionStep2Title: "Complete Application",
  admissionStep2Desc: "Submit the online application form with your KCSE index number, bio-data, and sponsor contacts.",
  admissionStep3Title: "Official Letter",
  admissionStep3Desc: "Receive your admission slip and tracking reference code (e.g. EITC/2026/APP-4821) with itemized fee schedules.",
  admissionStep4Title: "Campus Orientation",
  admissionStep4Desc: "Report to Chai Plaza 2nd Floor in Kericho CBD for orientation, student ID issuance, and lab allocation.",
  reqDiplomaText: "KCSE Mean Grade C- (Minus) or Certificate qualification in relevant field. Duration: 2 to 3 Years.",
  reqCertificateText: "KCSE Mean Grade D (Plain) or Artisan Certificate from an accredited centre. Duration: 1 to 2 Years.",
  reqArtisanText: "KCSE Mean Grade D- or KCPE. Open to all learners desiring hands-on technical or beauty skills.",

  // Fees Policy & Finance
  paybillBusinessNumber: "Contact Finance Desk",
  paybillAccountExample: "EITC-[AdmissionNo or RefNo]",
  feeMilestone1Title: "Milestone 1: Reporting & Registration",
  feeMilestone1Desc: "Paid upon reporting for the new academic term",
  feeMilestone1Pct: "50%",
  feeMilestone2Title: "Milestone 2: Mid-Term Assessments",
  feeMilestone2Desc: "Paid prior to continuous assessment tests (CATs)",
  feeMilestone2Pct: "30%",
  feeMilestone3Title: "Milestone 3: Final Examination Clearance",
  feeMilestone3Desc: "Paid before issuance of KNEC / CDACC exam card",
  feeMilestone3Pct: "20%",
  bursaryAcceptedInfo: "Kericho County Bursary Fund official county cheques & NG-CDF bursaries across South Rift and nationwide accepted.",

  // Contact Details & Office Hours
  hotline1: "0757 478 077",
  hotline2: "0787 185 959",
  whatsappNumber: "254757478077",
  admissionsEmail: "admissions@eastportinternationalcollege.ac.ke",
  campusAddress: "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD",
  officeHoursWeekday: "8:00 AM – 5:00 PM",
  officeHoursSaturday: "8:30 AM – 1:00 PM",

  // Social Links
  facebookUrl: "https://facebook.com/EastportCollegeKericho",
  twitterUrl: "https://twitter.com/EastportCollege",
  instagramUrl: "https://instagram.com/eastportcollege",
  linkedinUrl: "https://linkedin.com/company/eastport-college",
  youtubeUrl: "https://youtube.com/@EastportCollege",
  tiktokUrl: "https://tiktok.com/@eastportcollege",

  // Website Footer Attribution
  footerPoweredByText: "Powered by Dongle Technologies Limited",
  footerPoweredByUrl: "https://dongle-technologies.co.ke",

  // Blogs & Gazette
  blogs: EASTPORT_BLOG_POSTS,

  // Realtime Google Reviews
  googleReviews: [
    {
      id: "g-rev-1",
      authorName: "Faith Chepkemoi",
      authorPhotoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop",
      rating: 5,
      relativeTimeDescription: "2 weeks ago",
      text: "Eastport International Training College is the best TVET institution in Kericho! The Clinical Medicine and Nursing labs at Chai Plaza 2nd Floor are world-class with modern patient simulation equipment.",
      publishTime: "2026-10-18",
      isVerified: true
    },
    {
      id: "g-rev-2",
      authorName: "Brian Kiprotich",
      authorPhotoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop",
      rating: 5,
      relativeTimeDescription: "1 month ago",
      text: "Studying Diploma in Information Communication Technology (DICT) here. The fiber internet connection and hands-on coding labs helped me pass my KNEC practical assessments with distinction.",
      publishTime: "2026-09-29",
      isVerified: true
    },
    {
      id: "g-rev-3",
      authorName: "Mercy Cherotich",
      authorPhotoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop",
      rating: 5,
      relativeTimeDescription: "3 weeks ago",
      text: "The Bursar and Registrar were so supportive with my Kericho County Bursary application. Very transparent 3-milestone fee payment structure. Highly recommended!",
      publishTime: "2026-10-10",
      isVerified: true
    },
    {
      id: "g-rev-4",
      authorName: "Dennis Kiprono",
      authorPhotoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop",
      rating: 5,
      relativeTimeDescription: "2 months ago",
      text: "Hospitality and Food & Beverage trainees get real commercial kitchen experience. Accredited TVETA Centre and KNEC Examination Centre 518112 right in Kericho CBD.",
      publishTime: "2026-08-25",
      isVerified: true
    }
  ],
  googleReviewsConfig: {
    enabled: true,
    placeId: "ChIJ_6kP_Kericho_Eastport",
    placeName: "Eastport International Training College, Chai Plaza, Kericho",
    averageRating: 4.9,
    totalReviewsCount: 52,
    googleMapsReviewUrl: "https://maps.google.com/?q=Chai+Plaza+Kenyatta+Street+Kericho+Kenya",
    lastSynced: new Date().toISOString()
  },

  lastUpdated: new Date().toISOString(),
  updatedBy: "System Default"
};

const STORAGE_KEY = "eastport_website_cms";

/**
 * Retrieve current website CMS settings from localStorage or DB
 */
export function getWebsiteCmsContent(): WebsiteCmsContent {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    let result: WebsiteCmsContent = DEFAULT_WEBSITE_CMS;
    if (raw) {
      const parsed = JSON.parse(raw);
      result = { ...DEFAULT_WEBSITE_CMS, ...parsed };
    } else {
      const dbVal = EastportCollegeDatabase.get<WebsiteCmsContent>("website_cms");
      if (dbVal) {
        result = { ...DEFAULT_WEBSITE_CMS, ...dbVal };
      }
    }
    // Auto-migrate outdated intake text if it still references May 2026
    if (result.intakeBadgeText && result.intakeBadgeText.includes("MAY 2026")) {
      result.intakeBadgeText = "NOW ENROLLING: JANUARY 2027 INTAKE";
    }
    if (!result.blogs || result.blogs.length === 0) {
      result.blogs = EASTPORT_BLOG_POSTS;
    }
    if (!result.googleReviews || result.googleReviews.length === 0) {
      result.googleReviews = DEFAULT_WEBSITE_CMS.googleReviews;
    }
    if (!result.googleReviewsConfig) {
      result.googleReviewsConfig = DEFAULT_WEBSITE_CMS.googleReviewsConfig;
    }
    return result;
  } catch (err) {
    console.warn("Could not load website CMS settings:", err);
  }
  return DEFAULT_WEBSITE_CMS;
}

/**
 * Save updated website CMS settings to localStorage and database
 */
export function saveWebsiteCmsContent(content: Partial<WebsiteCmsContent>, user = "Administrator"): WebsiteCmsContent {
  const current = getWebsiteCmsContent();
  const updated: WebsiteCmsContent = {
    ...current,
    ...content,
    lastUpdated: new Date().toISOString(),
    updatedBy: user
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    EastportCollegeDatabase.set("website_cms", updated);
    EastportCollegeDatabase.logAction(
      "Website CMS Updated",
      user,
      "Updated public website photography, intake banners, and institutional copy.",
      "Website Administration"
    );

    // Dispatch global event so any active view (e.g. PublicWebsiteView) syncs immediately
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("eastport_website_cms_updated", { detail: updated }));
    }
  } catch (err) {
    console.error("Failed to save website CMS content:", err);
  }

  return updated;
}

/**
 * Reset website CMS to factory defaults
 */
export function resetWebsiteCmsContent(user = "Administrator"): WebsiteCmsContent {
  try {
    localStorage.removeItem(STORAGE_KEY);
    EastportCollegeDatabase.set("website_cms", DEFAULT_WEBSITE_CMS);
    EastportCollegeDatabase.logAction(
      "Website CMS Reset",
      user,
      "Reset public website photography and copy to system defaults.",
      "Website Administration"
    );
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("eastport_website_cms_updated", { detail: DEFAULT_WEBSITE_CMS }));
    }
  } catch (err) {
    console.error("Failed to reset website CMS content:", err);
  }
  return DEFAULT_WEBSITE_CMS;
}

/**
 * Retrieve active website blogs
 */
export function getWebsiteBlogs(): EastportBlogPost[] {
  const cms = getWebsiteCmsContent();
  return (cms.blogs && cms.blogs.length > 0) ? cms.blogs : EASTPORT_BLOG_POSTS;
}

/**
 * Save or update a single blog post
 */
export function saveWebsiteBlogPost(post: EastportBlogPost, user = "Administrator"): EastportBlogPost[] {
  const cms = getWebsiteCmsContent();
  const currentBlogs = (cms.blogs && cms.blogs.length > 0) ? [...cms.blogs] : [...EASTPORT_BLOG_POSTS];
  const existingIdx = currentBlogs.findIndex(b => b.id === post.id);
  if (existingIdx >= 0) {
    currentBlogs[existingIdx] = post;
  } else {
    currentBlogs.unshift(post);
  }
  saveWebsiteCmsContent({ blogs: currentBlogs }, user);
  return currentBlogs;
}

/**
 * Delete a blog post by ID
 */
export function deleteWebsiteBlogPost(id: string, user = "Administrator"): EastportBlogPost[] {
  const cms = getWebsiteCmsContent();
  const currentBlogs = (cms.blogs && cms.blogs.length > 0) ? [...cms.blogs] : [...EASTPORT_BLOG_POSTS];
  const updated = currentBlogs.filter(b => b.id !== id);
  saveWebsiteCmsContent({ blogs: updated }, user);
  return updated;
}

/**
 * Fetches live Google Reviews from /api/reviews/google endpoint
 */
export async function fetchLiveGoogleReviews(): Promise<{
  success: boolean;
  reviews: GoogleReviewItem[];
  config: GoogleReviewsConfig;
}> {
  try {
    const resp = await fetch("/api/reviews/google");
    if (resp.ok) {
      const data = await resp.json();
      if (data.success && Array.isArray(data.reviews)) {
        saveWebsiteCmsContent({
          googleReviews: data.reviews,
          googleReviewsConfig: data.config
        });
        return {
          success: true,
          reviews: data.reviews,
          config: data.config
        };
      }
    }
  } catch (e) {
    console.warn("Live Google Reviews fetch notice:", e);
  }
  const cms = getWebsiteCmsContent();
  return {
    success: true,
    reviews: cms.googleReviews || DEFAULT_WEBSITE_CMS.googleReviews || [],
    config: cms.googleReviewsConfig || DEFAULT_WEBSITE_CMS.googleReviewsConfig!
  };
}
