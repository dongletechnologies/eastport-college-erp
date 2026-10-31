const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

// 1. Define Photo Checklist Data
const photoSlots = [
  {
    slotId: "SLOT-01",
    priority: "CRITICAL (ERP)",
    sectionName: "ERP Login Screen Background",
    placement: "ERP Student & Staff Login Portal (/login)",
    subjectMatter: "Chai Plaza campus building exterior, college entrance, reception lobby, or wide campus hallway with institutional signage.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 1080 px",
    suggestedFilename: "login-campus-bg.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "/eastport_campus_bg.jpg",
    designNotes: "A dark navy/blue translucent overlay is applied automatically. Clear, well-lit architectural or entrance shots look exceptional."
  },
  {
    slotId: "SLOT-02",
    priority: "HIGH (Website)",
    sectionName: "Home Page Hero Banner — Slide 1 (Welcome)",
    placement: "Public Website: Home Page Top Carousel (/)",
    subjectMatter: "Flagship photo: Happy students smiling in lecture hall, active learning session, or front reception at Chai Plaza 2nd Floor.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 1080 px",
    suggestedFilename: "home-hero-welcome.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "homeHeroBg (Slide 1)",
    designNotes: "Headline copy sits on the left side. Best when main subject/people are positioned center or right-of-center."
  },
  {
    slotId: "SLOT-03",
    priority: "HIGH (Website)",
    sectionName: "Home Page Hero Banner — Slide 2 (Health Sciences)",
    placement: "Public Website: Home Page Top Carousel (/)",
    subjectMatter: "Nursing, community health, or clinical medicine students in clean white coats/scrubs demonstrating clinical skills.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 1080 px",
    suggestedFilename: "home-hero-health.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "homeHeroPhotos (Slide 2)",
    designNotes: "Auto-transitions every 5 seconds. Captures practical competency in health training."
  },
  {
    slotId: "SLOT-04",
    priority: "HIGH (Website)",
    sectionName: "Home Page Hero Banner — Slide 3 (ICT & Computing)",
    placement: "Public Website: Home Page Top Carousel (/)",
    subjectMatter: "Eastport computer lab with monitors, laptops, students engaged in programming, software design, or networking.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 1080 px",
    suggestedFilename: "home-hero-ict.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "homeHeroPhotos (Slide 3)",
    designNotes: "Highlights Eastport's modern computing equipment and tech training mandate."
  },
  {
    slotId: "SLOT-05",
    priority: "HIGH (Website)",
    sectionName: "Home Page Hero Banner — Slide 4 (Hospitality)",
    placement: "Public Website: Home Page Top Carousel (/)",
    subjectMatter: "Hospitality students in chef uniforms, commercial kitchen food production, pastry/baking, or dining room setup.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 1080 px",
    suggestedFilename: "home-hero-hospitality.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "homeHeroPhotos (Slide 4)",
    designNotes: "Demonstrates practical culinary artistry and hospitality excellence."
  },
  {
    slotId: "SLOT-06",
    priority: "HIGH (Website)",
    sectionName: "Home Page Hero Banner — Slide 5 (Graduation / Success)",
    placement: "Public Website: Home Page Top Carousel (/)",
    subjectMatter: "Graduation ceremony, graduates in gowns, student award presentations, or alumni success celebrations.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 1080 px",
    suggestedFilename: "home-hero-graduation.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "homeHeroPhotos (Slide 5)",
    designNotes: "Instills prestige and proven graduation/attachment track record for prospective applicants."
  },
  {
    slotId: "SLOT-07",
    priority: "HIGH (Department)",
    sectionName: "School of Health Sciences Facility Card",
    placement: "Public Website: Campus Facilities Section (/)",
    subjectMatter: "Clinical skills lab, practical equipment, anatomical models, diagnostic stations, or nursing demonstration ward.",
    orientation: "Landscape (4:3 or 16:9)",
    minResolution: "1280 x 720 px",
    suggestedFilename: "facility-health-sciences.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "facilityHealthBg",
    designNotes: "Appears in the 3-column interactive department showcase grid."
  },
  {
    slotId: "SLOT-08",
    priority: "HIGH (Department)",
    sectionName: "School of ICT & Software Development Facility Card",
    placement: "Public Website: Campus Facilities Section (/)",
    subjectMatter: "Dedicated ICT laboratory, rows of working computer workstations, high-speed networking setup.",
    orientation: "Landscape (4:3 or 16:9)",
    minResolution: "1280 x 720 px",
    suggestedFilename: "facility-ict-lab.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "facilityIctBg",
    designNotes: "Appears in the 3-column interactive department showcase grid."
  },
  {
    slotId: "SLOT-09",
    priority: "HIGH (Department)",
    sectionName: "School of Hospitality & Tourism Facility Card",
    placement: "Public Website: Campus Facilities Section (/)",
    subjectMatter: "Commercial training kitchen, stainless steel cooking stations, baking ovens, or restaurant service counter.",
    orientation: "Landscape (4:3 or 16:9)",
    minResolution: "1280 x 720 px",
    suggestedFilename: "facility-hospitality.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "facilityHospitalityBg",
    designNotes: "Appears in the 3-column interactive department showcase grid."
  },
  {
    slotId: "SLOT-10",
    priority: "MEDIUM (Page Banner)",
    sectionName: "About Us Page Hero Banner",
    placement: "Public Website: About Us Page (/about)",
    subjectMatter: "Campus environment, governance desk, faculty staff group photo, or Chai Plaza 2nd Floor premises.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 800 px",
    suggestedFilename: "page-banner-about.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "aboutHeroBg",
    designNotes: "Accompanies institutional history, TVETA accreditation credentials, and executive governance."
  },
  {
    slotId: "SLOT-11",
    priority: "MEDIUM (Page Banner)",
    sectionName: "Admissions & Intake Page Hero Banner",
    placement: "Public Website: Admissions & Requirements (/admissions)",
    subjectMatter: "Students in lecture, registration desk, student library study group, or faculty orientation session.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 800 px",
    suggestedFilename: "page-banner-admissions.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "admissionsHeroBg",
    designNotes: "Frames the 4-step admission roadmap (Application, Review, Offer, Enrollment)."
  },
  {
    slotId: "SLOT-12",
    priority: "MEDIUM (Page Banner)",
    sectionName: "Fees Structure & Sponsorships Page Hero Banner",
    placement: "Public Website: Fees & Financial Aid (/fees)",
    subjectMatter: "Finance desk, administrative reception, or academic consultation with advisors.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 800 px",
    suggestedFilename: "page-banner-fees.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "feesHeroBg",
    designNotes: "Displays above the M-Pesa Paybill guide (Business No: 400200) and fee payment terms."
  },
  {
    slotId: "SLOT-13",
    priority: "MEDIUM (Page Banner)",
    sectionName: "Contact Us & Campus Location Page Hero Banner",
    placement: "Public Website: Contact Us (/contact)",
    subjectMatter: "Chai Plaza building, Kericho CBD street perspective, or front reception desk at Eastport College.",
    orientation: "Landscape (16:9)",
    minResolution: "1920 x 800 px",
    suggestedFilename: "page-banner-contact.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "contactHeroBg",
    designNotes: "Provides visual location context for prospective students and visitors visiting Chai Plaza 2nd Floor."
  },
  {
    slotId: "SLOT-14",
    priority: "MEDIUM (Newsletter)",
    sectionName: "Academic Gazette & Newsletter Banner",
    placement: "Public Website: Home Page Bottom Banner (/)",
    subjectMatter: "Wide panoramic photo of Eastport College students, campus hall, or library reading floor.",
    orientation: "Wide Panoramic (21:9 or 16:9)",
    minResolution: "1920 x 600 px",
    suggestedFilename: "banner-newsletter-gazette.jpg",
    status: "Pending Photo",
    schoolProvidedFile: "",
    cmsKey: "newsletterSectionBg",
    designNotes: "Full-width background with dark overlay for the monthly academic circular and newsletter signup."
  }
];

// 2. Guidelines Data
const photoGuidelines = [
  { topic: "File Formats", recommendation: "JPG / JPEG or PNG", details: "Standard JPG/JPEG is recommended for fast loading. PNG is also supported." },
  { topic: "Orientation", recommendation: "Landscape (Horizontal)", details: "Almost all website hero banners and cards are wide horizontal rectangles. Avoid portrait/vertical smartphone photos for banners as heads/feet will get cropped." },
  { topic: "Minimum Resolution", recommendation: "1920 x 1080 (Full HD)", details: "Higher resolution (up to 4K or 10-15 MB) is accepted and will be automatically scaled and optimized for web delivery." },
  { topic: "Lighting & Clarity", recommendation: "Bright & Sharp", details: "Natural daylight or well-lit indoor practical labs look crispest on retina and mobile displays." },
  { topic: "Subject Positioning", recommendation: "Right or Center-Weighted", details: "On website banners, headlines and buttons sit on the left. Keeping the focal action (students, machines) centered or slightly right produces the cleanest layout." },
  { topic: "Institutional Branding", recommendation: "Show Logos & Uniforms", details: "Photos showing the Eastport College signage, uniforms, lab coats, and Chai Plaza location reinforce institutional credibility and TVETA authority." },
  { topic: "Student & Staff Consent", recommendation: "Institutional Compliance", details: "Ensure all learners and faculty photographed for the public website have provided standard educational media consent." }
];

// 3. Status Summary Data
const statusSummary = [
  { category: "Total Target Photo Slots", count: photoSlots.length, note: "Full coverage across ERP Login & Public Website" },
  { category: "Priority 1: Critical (ERP Login)", count: photoSlots.filter(s => s.priority.includes("CRITICAL")).length, note: "Replaces /eastport_campus_bg.jpg on Portal Login" },
  { category: "Priority 2: High (Website Carousel & Facilities)", count: photoSlots.filter(s => s.priority.includes("HIGH")).length, note: "5 Home Carousel Slides + 3 Key TVET Department Labs" },
  { category: "Priority 3: Medium (Page Banners & Gazette)", count: photoSlots.filter(s => s.priority.includes("MEDIUM")).length, note: "About, Admissions, Fees, Contact & Gazette Banners" },
  { category: "Target Delivery Format", count: "14 Real Photos", note: "Can be uploaded in batches or all at once" }
];

// Create Workbook
const wb = XLSX.utils.book_new();

// Sheet 1: Photo Checklist
const wsChecklistData = [
  ["EASTPORT INTERNATIONAL TRAINING COLLEGE — OFFICIAL PHOTO ASSET CHECKLIST & MAPPING"],
  ["Generated for Controlled System Deployment • Campus: Chai Plaza 2nd Floor, Kericho • Website: eastportinternationalcollege.ac.ke"],
  [],
  [
    "Slot ID",
    "Priority Level",
    "Photo Section / Target",
    "System Placement",
    "Recommended Subject Matter",
    "Orientation & Aspect",
    "Min Resolution",
    "Suggested Filename",
    "Status",
    "School Photo Filename Provided",
    "CMS Variable / File Path",
    "Design & Composition Notes"
  ],
  ...photoSlots.map(s => [
    s.slotId,
    s.priority,
    s.sectionName,
    s.placement,
    s.subjectMatter,
    s.orientation,
    s.minResolution,
    s.suggestedFilename,
    s.status,
    s.schoolProvidedFile,
    s.cmsKey,
    s.designNotes
  ])
];

const wsChecklist = XLSX.utils.aoa_to_sheet(wsChecklistData);

// Set column widths for Sheet 1
wsChecklist['!cols'] = [
  { wch: 10 }, // Slot ID
  { wch: 18 }, // Priority
  { wch: 38 }, // Photo Section
  { wch: 40 }, // System Placement
  { wch: 65 }, // Recommended Subject
  { wch: 22 }, // Orientation
  { wch: 18 }, // Min Resolution
  { wch: 28 }, // Suggested Filename
  { wch: 16 }, // Status
  { wch: 35 }, // School Filename Provided
  { wch: 28 }, // CMS Key
  { wch: 65 }  // Design Notes
];

// Sheet 2: Technical Specifications & Photography Tips
const wsGuidelinesData = [
  ["EASTPORT INTERNATIONAL TRAINING COLLEGE — PHOTOGRAPHY SPECIFICATIONS & GUIDELINES"],
  ["Best practices for high-impact campus and department photography"],
  [],
  ["Topic / Dimension", "Recommended Standard", "Detailed Implementation Guidance"],
  ...photoGuidelines.map(g => [g.topic, g.recommendation, g.details])
];

const wsGuidelines = XLSX.utils.aoa_to_sheet(wsGuidelinesData);
wsGuidelines['!cols'] = [
  { wch: 25 },
  { wch: 32 },
  { wch: 75 }
];

// Sheet 3: Deployment Progress Tracker
const wsSummaryData = [
  ["EASTPORT INTERNATIONAL TRAINING COLLEGE — PHOTO ASSET DEPLOYMENT TRACKER"],
  ["Summary of slots required for 100% genuine institutional imagery"],
  [],
  ["Category / Requirement", "Slot Count / Value", "Operational Scope & Purpose"],
  ...statusSummary.map(s => [s.category, s.count, s.note]),
  [],
  ["INSTRUCTIONS FOR SCHOOL TEAM:"],
  ["1. Use the 'Photo Checklist' worksheet to assign your photo files to each Slot ID."],
  ["2. In the 'School Photo Filename Provided' column, type the name of the file you have (e.g. IMG_20261031_001.jpg)."],
  ["3. Either send the photos with their Slot IDs, or drag-and-drop them together into the Antigravity assistant."],
  ["4. All uploaded photos will be placed into the project's public repository and linked immediately to the live system."]
];

const wsSummary = XLSX.utils.aoa_to_sheet(wsSummaryData);
wsSummary['!cols'] = [
  { wch: 38 },
  { wch: 22 },
  { wch: 65 }
];

// Append sheets to workbook
XLSX.utils.book_append_sheet(wb, wsChecklist, "Photo Checklist & Mapping");
XLSX.utils.book_append_sheet(wb, wsGuidelines, "Photo Specs & Guidelines");
XLSX.utils.book_append_sheet(wb, wsSummary, "Deployment Tracker");

// Output paths
const brainDir = "C:\\Users\\Admin\\.gemini\\antigravity\\brain\\0ecfd3dd-c495-4779-9b83-79bd1cb1f84a";
const artifactPath = path.join(brainDir, "EASTPORT_COLLEGE_PHOTO_CHECKLIST_2026.xlsx");
const desktopPath = "C:\\Users\\Admin\\Desktop\\EASTPORT_COLLEGE_PHOTO_CHECKLIST_2026.xlsx";
const projectPath = path.join(process.cwd(), "EASTPORT_COLLEGE_PHOTO_CHECKLIST_2026.xlsx");

// Write files
XLSX.writeFile(wb, artifactPath);
XLSX.writeFile(wb, desktopPath);
XLSX.writeFile(wb, projectPath);

console.log("Successfully generated Photo Checklist Excel:");
console.log("- Artifact Path:", artifactPath);
console.log("- Desktop Path:", desktopPath);
console.log("- Project Path:", projectPath);
