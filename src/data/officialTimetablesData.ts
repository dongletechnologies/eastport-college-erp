/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Official Comprehensive Academic Timetables Dataset
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Complete collegiate timetable coverage across all 9 Academic Schools:
 * 1. School of Journalism & Mass Media (2 Programs)
 * 2. School of Business & Management Sciences (10 Programs)
 * 3. School of Professional Studies & Accountancy (KASNEB / CPA) (2 Programs)
 * 4. School of ICT & Computing Technologies (7 Programs)
 * 5. School of Health & Applied Sciences (4 Programs)
 * 6. School of Hospitality & Tourism Management (4 Programs)
 * 7. School of Cosmetology & Beauty Therapy (3 Programs)
 * 8. School of Technical & Engineering Studies (4 Programs)
 * 9. School of Foreign Languages & Global Studies (3 Programs)
 * Total: 39 Separated Programs | 17 Core Faculty Lecturers
 */

export interface TimetableSlotItem {
  day: "MON" | "TUE" | "WED" | "THUR" | "FRI";
  timeSlot: string;
  slotIndex: number;
  unitName: string;
  lecturer?: string;
  room?: string;
  cohort?: string;
  isWorship?: boolean;
  notes?: string;
}

export interface ProgramTimetable {
  id: string;
  code: string;
  title: string;
  department: string;
  departmentId: "journalism" | "business" | "professional" | "ict" | "health" | "hospitality" | "beauty" | "technical" | "languages";
  academicLevel: "Artisan" | "Certificate" | "Diploma" | "Professional (KASNEB/CPA)" | "Short Course";
  intakeOrCohort: string; // e.g. "September 2026 Intake", "January 2026 Intake", "Module 1", "Module 2", "Module 3", "Continuing Students"
  studyMode: "Full Time / Regular" | "Part Time / Evening" | "Weekend / Distance";
  primaryVenue: string; // e.g. "LH1", "ICT Lab 1", "Clinical Skills Lab", "Training Restaurant", "Salon Clinic", "Engineering Workshop"
  timeFormat: "business_standard" | "ict_extended"; // 1.5hr slots vs 2hr slots
  slots: string[];
  schedule: Record<string, Record<string, TimetableSlotItem | null>>; // Day -> Slot -> Item
}

export const BUSINESS_TIME_SLOTS = [
  "08:00 – 09:30 am",
  "09:45 – 11:15 am",
  "11:30 – 01:00 pm",
  "02:00 – 03:30 pm",
  "03:45 – 05:15 pm"
];

export const ICT_TIME_SLOTS = [
  "08:00 - 10:00 AM",
  "10:30 - 12:30 PM",
  "02:00 - 04:00 PM"
];

export interface InstitutionalActivity {
  id: string;
  name: string;
  shortName: string;
  timeFormat: "business_standard" | "ict_extended" | "both";
  timeSlot: string;
  category: "lunch" | "tea" | "worship" | "assembly";
  location: string;
  description: string;
  icon: string;
}

export const INSTITUTIONAL_ACTIVITIES: InstitutionalActivity[] = [
  {
    id: "lunch-standard",
    name: "Lunch Break & Midday Community Recess",
    shortName: "Lunch Break",
    timeFormat: "business_standard",
    timeSlot: "01:00 – 02:00 pm",
    category: "lunch",
    location: "College Cafeteria & Student Center",
    description: "Institutional dining, student recreation, social connection & midday recharge.",
    icon: ""
  },
  {
    id: "lunch-ict",
    name: "Lunch Break & Practical Lab Maintenance",
    shortName: "Lunch Break",
    timeFormat: "ict_extended",
    timeSlot: "12:30 – 02:00 PM",
    category: "lunch",
    location: "College Cafeteria & Student Lounge",
    description: "Extended lunch, practical lab maintenance & afternoon workshop prep.",
    icon: ""
  },
  {
    id: "tea-break-standard",
    name: "Morning Health & Tea Break",
    shortName: "Tea Break",
    timeFormat: "business_standard",
    timeSlot: "11:15 – 11:30 am",
    category: "tea",
    location: "Campus Common Grounds & Refreshment Pavilion",
    description: "Brief transition & morning tea refreshment.",
    icon: ""
  },
  {
    id: "tea-break-ict",
    name: "Morning Tea & System Refresh",
    shortName: "Tea Break",
    timeFormat: "ict_extended",
    timeSlot: "10:00 – 10:30 AM",
    category: "tea",
    location: "Cafeteria & ICT Quadrangle",
    description: "Morning refreshments, lab transition & device cool-down.",
    icon: ""
  },
  {
    id: "all-college-worship",
    name: "All-College Worship & Pastoral Assembly",
    shortName: "College Worship",
    timeFormat: "both",
    timeSlot: "Wednesday 08:00 – 09:30 am",
    category: "worship",
    location: "Lecture Hall 1 (Main Campus Auditorium)",
    description: "Weekly institution-wide spiritual devotion, mentorship & collegiate announcements.",
    icon: ""
  }
];

export function getLunchBreakInfo(timeFormat: "business_standard" | "ict_extended" = "business_standard"): InstitutionalActivity {
  return timeFormat === "ict_extended" ? INSTITUTIONAL_ACTIVITIES[1] : INSTITUTIONAL_ACTIVITIES[0];
}

export function isLunchBreakSlotIndex(index: number, timeFormat: "business_standard" | "ict_extended" = "business_standard"): boolean {
  // In 5-slot standard timetable, lunch break is after slot index 2 (11:30-01:00)
  // In 3-slot ICT timetable, lunch break is after slot index 1 (10:30-12:30)
  return timeFormat === "ict_extended" ? index === 1 : index === 2;
}


export interface InstitutionalCommonUnit {
  id: string;
  code: string;
  name: string;
  category: "General TVETA Foundation" | "Life Skills & Ethics" | "Digital Literacy" | "Quantitative & Business" | "Spiritual & Assembly" | "Languages" | "Occupational Health & Safety";
  scope: "all" | string[]; // "all" = All 9 Academic Schools, or array of department IDs
  targetLevels: string[]; // ["Certificate", "Diploma", "Artisan", "Professional (KASNEB/CPA)", "Short Course"]
  defaultLecturer: string;
  defaultVenue: string;
  day: "MON" | "TUE" | "WED" | "THUR" | "FRI";
  timeSlot: string;
  timeFormat: "business_standard" | "ict_extended";
  creditHours: number;
  description: string;
  isMandatory: boolean;
  isActive: boolean;
  isCustom?: boolean;
}

export const DEFAULT_COMMON_UNITS: InstitutionalCommonUnit[] = [
  {
    id: "com-communication-skills",
    code: "COM-101",
    name: "Communication Skills",
    category: "General TVETA Foundation",
    scope: "all",
    targetLevels: ["Artisan", "Certificate", "Diploma", "Short Course"],
    defaultLecturer: "Md. Mercy",
    defaultVenue: "LH1",
    day: "TUE",
    timeSlot: "02:00 – 03:30 pm",
    timeFormat: "business_standard",
    creditHours: 3,
    description: "Core TVETA communication, business correspondence, presentation and professional reporting techniques.",
    isMandatory: true,
    isActive: true
  },
  {
    id: "com-work-ethics",
    code: "ETH-102",
    name: "Work Ethics & Life Skills",
    category: "Life Skills & Ethics",
    scope: "all",
    targetLevels: ["Artisan", "Certificate", "Diploma", "Short Course"],
    defaultLecturer: "Md. Mercy",
    defaultVenue: "LH1",
    day: "WED",
    timeSlot: "09:45 – 11:15 am",
    timeFormat: "business_standard",
    creditHours: 3,
    description: "Workplace ethics, integrity, conflict management, interpersonal human relations and career adaptability.",
    isMandatory: true,
    isActive: true
  },
  {
    id: "com-digital-literacy",
    code: "ICT-103",
    name: "Digital Literacy & Computing Applications",
    category: "Digital Literacy",
    scope: ["journalism", "business", "professional", "health", "hospitality", "beauty", "technical", "languages"],
    targetLevels: ["Artisan", "Certificate", "Diploma", "Short Course"],
    defaultLecturer: "Mr. Wickliffe",
    defaultVenue: "LH1",
    day: "THUR",
    timeSlot: "02:00 – 03:30 pm",
    timeFormat: "business_standard",
    creditHours: 3,
    description: "Foundations of computing, cloud tools, digital productivity, cybersecurity awareness and office suites.",
    isMandatory: true,
    isActive: true
  },
  {
    id: "com-all-college-worship",
    code: "WOR-100",
    name: "All-College Worship & Pastoral Assembly",
    category: "Spiritual & Assembly",
    scope: "all",
    targetLevels: ["Artisan", "Certificate", "Diploma", "Professional (KASNEB/CPA)", "Short Course"],
    defaultLecturer: "College Chaplaincy & Deans",
    defaultVenue: "Main Campus Grounds / LH1",
    day: "WED",
    timeSlot: "08:00 – 09:30 am",
    timeFormat: "both" as any,
    creditHours: 1,
    description: "Collegiate spiritual enrichment, moral mentorship, executive address and institutional community building.",
    isMandatory: true,
    isActive: true
  },
  {
    id: "com-entrepreneurship",
    code: "ENT-104",
    name: "Entrepreneurship Education & Business Incubation",
    category: "Quantitative & Business",
    scope: "all",
    targetLevels: ["Certificate", "Diploma"],
    defaultLecturer: "Mr. Byegon",
    defaultVenue: "LH1",
    day: "MON",
    timeSlot: "02:00 – 03:30 pm",
    timeFormat: "business_standard",
    creditHours: 3,
    description: "Business model generation, small enterprise startup planning, financial literacy and market feasibility.",
    isMandatory: true,
    isActive: true
  },
  {
    id: "com-occupational-health",
    code: "OSH-105",
    name: "Occupational Safety, Health & Environmental Studies",
    category: "Occupational Health & Safety",
    scope: ["health", "beauty", "hospitality", "technical", "ict"],
    targetLevels: ["Artisan", "Certificate", "Diploma"],
    defaultLecturer: "Dr. Kiprono",
    defaultVenue: "Clinical Skills / LH1",
    day: "FRI",
    timeSlot: "08:00 – 09:30 am",
    timeFormat: "business_standard",
    creditHours: 2,
    description: "Workplace hazard prevention, OSHA statutory compliance, emergency first-aid and environmental conservation.",
    isMandatory: true,
    isActive: true
  },
  {
    id: "com-quantitative-techniques",
    code: "QT-106",
    name: "Business Calculations & Quantitative Techniques (QT)",
    category: "Quantitative & Business",
    scope: ["business", "professional", "hospitality", "journalism"],
    targetLevels: ["Certificate", "Diploma"],
    defaultLecturer: "Mr. Duncan",
    defaultVenue: "LH1 / Room 101",
    day: "THUR",
    timeSlot: "08:00 – 09:30 am",
    timeFormat: "business_standard",
    creditHours: 3,
    description: "Commercial mathematics, statistical analysis, interest calculations and quantitative decision making.",
    isMandatory: false,
    isActive: true
  }
];

export const TIMETABLE_DAYS = [
  { id: "MON", name: "Monday" },
  { id: "TUE", name: "Tuesday" },
  { id: "WED", name: "Wednesday" },
  { id: "THUR", name: "Thursday" },
  { id: "FRI", name: "Friday" }
];

export const ALL_COLLEGE_DEPARTMENTS = [
  { id: "all", name: "All Academic Schools", code: "ALL", shortName: "All Schools", count: 39 },
  { id: "journalism", name: "School of Journalism & Mass Media", code: "JRN", shortName: "Journalism", count: 2 },
  { id: "business", name: "School of Business & Management Sciences", code: "BUS", shortName: "Business & Mgmt", count: 10 },
  { id: "professional", name: "School of Professional Studies & Accountancy (KASNEB/CPA)", code: "KAS", shortName: "Professional (KASNEB)", count: 2 },
  { id: "ict", name: "School of ICT & Computing Technologies", code: "ICT", shortName: "ICT & Computing", count: 7 },
  { id: "health", name: "School of Health & Applied Sciences", code: "HLT", shortName: "Health Sciences", count: 4 },
  { id: "hospitality", name: "School of Hospitality & Tourism Management", code: "HOSP", shortName: "Hospitality & Tourism", count: 4 },
  { id: "beauty", name: "School of Cosmetology & Beauty Therapy", code: "BEAU", shortName: "Cosmetology & Beauty", count: 3 },
  { id: "technical", name: "School of Technical & Engineering Studies", code: "TECH", shortName: "Engineering & Tech", count: 4 },
  { id: "languages", name: "School of Foreign Languages & Global Studies", code: "LANG", shortName: "Foreign Languages", count: 3 }
];

export const CORE_FACULTY_MEMBERS = [
  { id: "mr_vincent", name: "Mr. Vincent", department: "School of Journalism & Mass Media", roles: ["Introduction to Journalism", "News Writing & Reporting", "Advertising Techniques", "Broadcast Production"] },
  { id: "md_mercy", name: "Md. Mercy", department: "School of Business & General Studies", roles: ["Communication Skills (LH1)", "Work Ethics (LH1)", "Management & Entrepreneurship", "Customer Care"] },
  { id: "mr_wickliffe", name: "Mr. Wickliffe", department: "School of ICT & Digital Sciences", roles: ["Digital Literacy (LH1)", "Binary Calculations", "Introduction to ICT", "Network Security"] },
  { id: "mr_duncan", name: "Mr. Duncan", department: "School of Finance & Quantitative Studies", roles: ["Financial Accounting", "Quantitative Analysis", "Business Calculations/QT", "Economics"] },
  { id: "mr_byegon", name: "Mr. Byegon", department: "School of Business & Management", roles: ["Commerce", "Human Resource Management", "Supply & Transport", "Organization Theory"] },
  { id: "md_rozzie", name: "Md. Rozzie", department: "School of Secretarial & Office Admin", roles: ["Clerical Duties / Office Procedures", "Office Admin & Management", "Shorthand"] },
  { id: "md_emmah", name: "Md. Emmah", department: "School of Marketing & Sales", roles: ["Salesmanship", "Marketing Management", "Sales Management", "Principles of Selling"] },
  { id: "mr_mutai", name: "Mr. Mutai", department: "School of Law & Corporate Governance", roles: ["Law & Governance", "Labour & Industrial Relations", "Commercial & Business Law"] },
  { id: "md_rose", name: "Md. Rose", department: "School of Secretarial Studies", roles: ["Shorthand 1 Instructor", "Secretarial Studies Specialist", "Communication Skills"] },
  { id: "mr_adam", name: "Mr. Adam", department: "School of ICT & Hardware Engineering", roles: ["Basic Electronics & Hardware", "Computer Maintenance & Troubleshooting"] },
  { id: "dr_kiprono", name: "Dr. Kiprono", department: "School of Health & Applied Sciences", roles: ["Community Health & Epidemiology", "Maternal & Child Health", "Clinical Medicine"] },
  { id: "md_faith", name: "Md. Faith", department: "School of Health Sciences", roles: ["Nursing Care Principles", "Health Records & ICD-11", "Nutrition & Diet Therapy"] },
  { id: "chef_collins", name: "Chef Collins", department: "School of Hospitality & Culinary Arts", roles: ["Food Production & Pastry", "Food & Beverage Operations", "Hotel Management"] },
  { id: "md_sharon", name: "Md. Sharon", department: "School of Cosmetology & Hair Design", roles: ["Hairdressing & Chemical Styling", "Beauty Therapy & Skin Aesthetics", "Barbering & Grooming"] },
  { id: "eng_bernard", name: "Eng. Bernard", department: "School of Technical & Engineering Studies", roles: ["Electrical Power Systems & Solar PV", "Building Construction & AutoCAD", "Plumbing Technology"] },
  { id: "herr_felix", name: "Herr Felix", department: "School of Foreign Languages", roles: ["German Language A1/A2/B1", "IELTS Academic & English Studies"] },
  { id: "mme_claire", name: "Mme. Claire", department: "School of Foreign Languages", roles: ["French Language & DELF Studies", "Business French & International Relations"] }
];

function makeEmptySchedule(timeSlots: string[]): Record<string, Record<string, TimetableSlotItem | null>> {
  const schedule: Record<string, Record<string, TimetableSlotItem | null>> = {};
  TIMETABLE_DAYS.forEach(day => {
    schedule[day.id] = {};
    timeSlots.forEach(slot => {
      schedule[day.id][slot] = null;
    });
  });
  return schedule;
}

export const OFFICIAL_TIMETABLES: ProgramTimetable[] = [
  // ===========================================================================
  // 1. SCHOOL OF JOURNALISM & MASS MEDIA (2 Programs)
  // ===========================================================================
  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Introduction to Journalism", lecturer: "Mr. Vincent", room: "Studio A" };
    schedule["MON"][timeSlots[2]] = { day: "MON", timeSlot: timeSlots[2], slotIndex: 2, unitName: "Advertising", lecturer: "Mr. Vincent", room: "Studio A" };
    schedule["TUE"][timeSlots[2]] = { day: "TUE", timeSlot: timeSlots[2], slotIndex: 2, unitName: "Broadcast Production", lecturer: "Mr. Vincent", room: "Studio A" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "News Writing & Reporting", lecturer: "Mr. Vincent", room: "Studio A" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };

    return {
      id: "jrn-mass-media",
      code: "JRN-MM",
      title: "Journalism and Mass Media (Sep 2026 & Jan 2026)",
      department: "School of Journalism & Mass Media",
      departmentId: "journalism",
      academicLevel: "Diploma",
      intakeOrCohort: "Sep 2026 & Jan 2026",
      studyMode: "Full Time / Regular",
      primaryVenue: "Studio A & LH1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Broadcast News Editing", lecturer: "Mr. Vincent", room: "Media Studio" };
    schedule["MON"][timeSlots[3]] = { day: "MON", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Investigative Journalism", lecturer: "Mr. Vincent", room: "Media Studio" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Digital Podcasting & Audio Production", lecturer: "Mr. Wickliffe", room: "Audio Lab" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Media Law & Public Policy", lecturer: "Mr. Mutai", room: "LH1" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "TV Documentaries & Cinematography", lecturer: "Mr. Vincent", room: "Studio A" };
    schedule["FRI"][timeSlots[2]] = { day: "FRI", timeSlot: timeSlots[2], slotIndex: 2, unitName: "Public Relations Strategy", lecturer: "Md. Emmah", room: "Room 102" };

    return {
      id: "jrn-broadcast-mod2",
      code: "JRN-DIP-M2",
      title: "Diploma in Broadcast Journalism & Digital Media (Module 2)",
      department: "School of Journalism & Mass Media",
      departmentId: "journalism",
      academicLevel: "Diploma",
      intakeOrCohort: "Module 2",
      studyMode: "Full Time / Regular",
      primaryVenue: "Broadcast Lab & Studio A",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  // ===========================================================================
  // 2. SCHOOL OF BUSINESS & MANAGEMENT SCIENCES (10 Programs)
  // ===========================================================================
  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Introduction to Business Management", lecturer: "Mr. Vincent", room: "Room 101" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Commerce", lecturer: "Mr. Byegon", room: "Room 101" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Business Calculation / QT", lecturer: "Mr. Duncan", room: "Room 101" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[1]] = { day: "FRI", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Financial Accounting", lecturer: "Mr. Duncan", room: "Room 101" };

    return {
      id: "bus-cert-mgmt-sep2026",
      code: "BUS-CBM",
      title: "Certificate in Business Management (September 2026)",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Room 101 & LH1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[2]] = { day: "MON", timeSlot: timeSlots[2], slotIndex: 2, unitName: "Tour Guiding Techniques & Leadership", lecturer: "Mr. Duncan", room: "Room 102" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Wildlife, Flora & Fauna Identification", lecturer: "Mr. Byegon", room: "Room 102" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Tourism Geography & National Parks", lecturer: "Mr. Duncan", room: "Room 102" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[3]] = { day: "FRI", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Customer Service & Tour Operations", lecturer: "Md. Emmah", room: "Room 102" };

    return {
      id: "bus-artisan-tour-sep2026",
      code: "BUS-ATT",
      title: "Artisan in Tour Guide & Tourism Management (September 2026)",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Artisan",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Room 102 & LH1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Financial Management", lecturer: "Mr. Duncan", room: "Room 103" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Organization Theory & Behaviour", lecturer: "Mr. Byegon", room: "Room 103" };
    schedule["MON"][timeSlots[3]] = { day: "MON", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Cost Accounting", lecturer: "Mr. Vincent", room: "Room 103" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Labour & Industrial Relations", lecturer: "Mr. Mutai", room: "Room 103" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Strategic Management", lecturer: "Mr. Byegon", room: "Room 103" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Marketing Management", lecturer: "Md. Emmah", room: "Room 103" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Commercial Law", lecturer: "Mr. Mutai", room: "Room 103" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Purchasing & Supplies Management", lecturer: "Md. Emmah", room: "Room 103" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Principles & Practices of Management", lecturer: "Mr. Vincent", room: "Room 103" };

    return {
      id: "bus-dip-mgmt-mod3",
      code: "BUS-DBM3",
      title: "Diploma in Business Management (Module 3)",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Diploma",
      intakeOrCohort: "Module 3",
      studyMode: "Full Time / Regular",
      primaryVenue: "Room 103",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Cost Accounting", lecturer: "Mr. Vincent", room: "Room 104" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Organization Theory & Behaviour", lecturer: "Mr. Byegon", room: "Room 104" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Labour & Industrial Relations", lecturer: "Mr. Mutai", room: "Room 104" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Business Law", lecturer: "Mr. Mutai", room: "Room 104" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Marketing Management", lecturer: "Md. Emmah", room: "Room 104" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Commercial Law", lecturer: "Mr. Mutai", room: "Room 104" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Purchasing & Supplies Management", lecturer: "Md. Emmah", room: "Room 104" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Principles & Practices of Management", lecturer: "Mr. Vincent", room: "Room 104" };

    return {
      id: "bus-dip-mgmt-mod2",
      code: "BUS-DBM2",
      title: "Diploma in Business Management (Module 2)",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Diploma",
      intakeOrCohort: "Module 2",
      studyMode: "Full Time / Regular",
      primaryVenue: "Room 104",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Cost Accounting", lecturer: "Mr. Vincent", room: "Room 105" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Salesmanship & Personal Selling", lecturer: "Md. Emmah", room: "Room 105" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Quantitative Methods in Marketing", lecturer: "Mr. Duncan", room: "Room 105" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Sales Management", lecturer: "Md. Emmah", room: "Room 105" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Marketing Communications & Advertising", lecturer: "Md. Emmah", room: "Room 105" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Commercial Law", lecturer: "Mr. Mutai", room: "Room 105" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Principles & Practices of Management", lecturer: "Mr. Vincent", room: "Room 105" };

    return {
      id: "bus-sales-mkt-dip-mod2",
      code: "BUS-DSM2",
      title: "Sales & Marketing Diploma (Module 2)",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Diploma",
      intakeOrCohort: "Module 2",
      studyMode: "Full Time / Regular",
      primaryVenue: "Room 105",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[2]] = { day: "MON", timeSlot: timeSlots[2], slotIndex: 2, unitName: "Customer Service & Telephone Etiquette", lecturer: "Md. Mercy", room: "Room 106" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy & CRM Softwares", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Client Retention & Dispute Resolution", lecturer: "Md. Emmah", room: "Room 106" };

    return {
      id: "bus-customer-care",
      code: "BUS-CC",
      title: "Customer Care Professional Certificate",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Short Course",
      intakeOrCohort: "All Cohorts",
      studyMode: "Full Time / Regular",
      primaryVenue: "Room 106 & LH1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Clerical Duties & Registry Procedures", lecturer: "Md. Rozzie", room: "Secretarial Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Commerce", lecturer: "Mr. Byegon", room: "Secretarial Lab" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Shorthand 1 Theory & Dictation", lecturer: "Md. Rose", room: "Secretarial Lab" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy & Word Processing", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Typewriting Speed & Accuracy", lecturer: "Md. Rozzie", room: "Secretarial Lab" };

    return {
      id: "bus-secretarial-sep2026",
      code: "BUS-SEC-SEP",
      title: "Secretarial Studies (September 2026)",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Secretarial Lab & LH1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Clerical Duties & Office Management", lecturer: "Md. Rozzie", room: "Secretarial Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Office Administration & Supervisory Skills", lecturer: "Md. Rozzie", room: "Secretarial Lab" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Advanced Shorthand & Transcription", lecturer: "Md. Rozzie", room: "Secretarial Lab" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Computer Applications in Business", lecturer: "Mr. Wickliffe", room: "ICT Lab 2" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Business Economics", lecturer: "Mr. Duncan", room: "Room 107" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Advanced Typewriting & Secretarial Duties", lecturer: "Md. Rozzie", room: "Secretarial Lab" };

    return {
      id: "bus-secretarial-continuing",
      code: "BUS-SEC-CONT",
      title: "Secretarial Studies (Continuing Students)",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Diploma",
      intakeOrCohort: "Continuing Students",
      studyMode: "Full Time / Regular",
      primaryVenue: "Secretarial Lab & ICT Lab 2",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Cost Accounting", lecturer: "Mr. Vincent", room: "Room 108" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Human Resource Management", lecturer: "Mr. Byegon", room: "Room 108" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Labour & Industrial Relations", lecturer: "Mr. Mutai", room: "Room 108" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Employee Resourcing & Development", lecturer: "Mr. Byegon", room: "Room 108" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Marketing Management", lecturer: "Md. Emmah", room: "Room 108" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Commercial & Employment Law", lecturer: "Mr. Mutai", room: "Room 108" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Principles & Practices of Management", lecturer: "Mr. Vincent", room: "Room 108" };

    return {
      id: "bus-hrm-dip-mod3",
      code: "BUS-DHRM3",
      title: "Diploma in Human Resource Management (Module 3)",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Diploma",
      intakeOrCohort: "Module 3",
      studyMode: "Full Time / Regular",
      primaryVenue: "Room 108",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Supply & Transport Logistics", lecturer: "Mr. Byegon", room: "Room 109" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Purchasing Planning & Procurement", lecturer: "Md. Emmah", room: "Room 109" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Costing & Inventory Valuation", lecturer: "Mr. Duncan", room: "Room 109" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Warehousing & Stores Operations", lecturer: "Mr. Byegon", room: "Room 109" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Business Law in Supply Chain", lecturer: "Mr. Mutai", room: "Room 109" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Office Organization & Records", lecturer: "Md. Rozzie", room: "Room 109" };

    return {
      id: "bus-supply-chain-cert-mod2",
      code: "BUS-CSCM2",
      title: "Certificate in Supply Chain Management (Module 2)",
      department: "School of Business & Management Sciences",
      departmentId: "business",
      academicLevel: "Certificate",
      intakeOrCohort: "Module 2",
      studyMode: "Full Time / Regular",
      primaryVenue: "Room 109",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  // ===========================================================================
  // 3. SCHOOL OF PROFESSIONAL STUDIES & ACCOUNTANCY (KASNEB/CPA) (2 Programs)
  // ===========================================================================
  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Financial Accounting (CPA 11)", lecturer: "Mr. Duncan", room: "CPA Hall" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Management Accounting (CPA 22)", lecturer: "Mr. Vincent", room: "CPA Hall" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Quantitative Analysis (CPA 21)", lecturer: "Mr. Byegon", room: "CPA Hall" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Public Finance & Taxation (CPA 24)", lecturer: "Mr. Mutai", room: "CPA Hall" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Economics (CPA 14)", lecturer: "Mr. Duncan", room: "CPA Hall" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Auditing & Assurance (CPA 23)", lecturer: "Mr. Vincent", room: "CPA Hall" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Business Law (CPA 12)", lecturer: "Mr. Mutai", room: "CPA Hall" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Company Law (CPA 25)", lecturer: "Mr. Mutai", room: "CPA Hall" };
    schedule["FRI"][timeSlots[1]] = { day: "FRI", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Financial Management (CPA 26)", lecturer: "Mr. Duncan", room: "CPA Hall" };

    return {
      id: "bus-cpa-sep2026",
      code: "BUS-CPA",
      title: "CPA (KASNEB Professional - September 2026)",
      department: "School of Professional Studies & Accountancy (KASNEB/CPA)",
      departmentId: "professional",
      academicLevel: "Professional (KASNEB/CPA)",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "CPA Executive Hall",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Financial Accounting Principles", lecturer: "Mr. Duncan", room: "Room 110" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Cost & Management Accounting", lecturer: "Mr. Vincent", room: "Room 110" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Business Calculation / QT", lecturer: "Mr. Duncan", room: "Room 110" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Commercial & Tax Law", lecturer: "Mr. Mutai", room: "Room 110" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy & Accounting Softwares", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Business Economics", lecturer: "Mr. Duncan", room: "Room 110" };
    schedule["FRI"][timeSlots[1]] = { day: "FRI", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Public Finance & Auditing Basics", lecturer: "Mr. Vincent", room: "Room 110" };

    return {
      id: "bus-dip-accountancy-sep2026",
      code: "BUS-DAC",
      title: "Diploma in Accountancy (September 2026)",
      department: "School of Professional Studies & Accountancy (KASNEB/CPA)",
      departmentId: "professional",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Room 110 & LH1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  // ===========================================================================
  // 4. SCHOOL OF ICT & COMPUTING TECHNOLOGIES (7 Programs)
  // ===========================================================================
  (() => {
    const timeSlots = ICT_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Introduction to ICT & Ethics", lecturer: "Mr. Wickliffe", room: "ICT Lab 1" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Computer Applications 1 (Practical)", lecturer: "Md. Mercy", room: "ICT Lab 1" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Basic Electronics & Hardware", lecturer: "Mr. Adam", room: "Hardware Lab" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Structured Programming (C/C++)", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Binary Calculations / Math", lecturer: "Mr. Wickliffe", room: "ICT Lab 1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Operating Systems Installation", lecturer: "Mr. Adam", room: "ICT Lab 1" };
    schedule["FRI"][timeSlots[1]] = { day: "FRI", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Entrepreneurship Education", lecturer: "Md. Mercy", room: "LH1" };

    return {
      id: "ict-mod1-all",
      code: "ICT-MOD1",
      title: "ICT Module 1 All (September 2026)",
      department: "School of ICT & Computing Technologies",
      departmentId: "ict",
      academicLevel: "Certificate",
      intakeOrCohort: "Module 1 (September 2026)",
      studyMode: "Full Time / Regular",
      primaryVenue: "ICT Lab 1 & Hardware Lab",
      timeFormat: "ict_extended",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = ICT_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Management Information Systems (MIS)", lecturer: "Mr. Wickliffe", room: "ICT Lab 2" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Principles & Practice of Management", lecturer: "Mr. Vincent", room: "ICT Lab 2" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Quantitative Methods in IT", lecturer: "Mr. Duncan", room: "ICT Lab 2" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "System Analysis & Design", lecturer: "Mr. Wickliffe", room: "ICT Lab 2" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Data Communication & Networking", lecturer: "Mr. Adam", room: "Networking Lab" };

    return {
      id: "ict-dip-mod3",
      code: "ICT-DIP-M3",
      title: "Diploma in ICT (Module 3)",
      department: "School of ICT & Computing Technologies",
      departmentId: "ict",
      academicLevel: "Diploma",
      intakeOrCohort: "Module 3",
      studyMode: "Full Time / Regular",
      primaryVenue: "ICT Lab 2 & Networking Lab",
      timeFormat: "ict_extended",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = ICT_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Graphics Design (Photoshop & Illustrator)", lecturer: "Mr. Wickliffe", room: "Multimedia Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "2D & 3D Animation (Blender & Maya)", lecturer: "Mr. Wickliffe", room: "Multimedia Lab" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Video Editing & Motion Graphics", lecturer: "Mr. Vincent", room: "Multimedia Lab" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Relational Database Systems (SQL)", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Web Design & Frontend Development", lecturer: "Mr. Wickliffe", room: "Software Lab" };

    return {
      id: "ict-ddma",
      code: "ICT-DDMA",
      title: "DDMA (Diploma in Database & Multimedia / Digital Animation)",
      department: "School of ICT & Computing Technologies",
      departmentId: "ict",
      academicLevel: "Diploma",
      intakeOrCohort: "All Cohorts",
      studyMode: "Full Time / Regular",
      primaryVenue: "Multimedia Lab",
      timeFormat: "ict_extended",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = ICT_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Visual Programming (VB.NET / C#)", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Database Management Systems (SQL)", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "System Analysis & Design", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Object Oriented Programming (Java/Python)", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Computer Applications 2 Practical", lecturer: "Md. Mercy", room: "ICT Lab 1" };

    return {
      id: "ict-cert-mod2",
      code: "ICT-CERT-M2",
      title: "Certificate in ICT (Module 2)",
      department: "School of ICT & Computing Technologies",
      departmentId: "ict",
      academicLevel: "Certificate",
      intakeOrCohort: "Module 2",
      studyMode: "Full Time / Regular",
      primaryVenue: "Software Lab & ICT Lab 1",
      timeFormat: "ict_extended",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = ICT_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Visual Programming (GUI Applications)", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Database Management Systems (Oracle / MySQL)", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "System Analysis & Design", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Object Oriented Programming (Java)", lecturer: "Mr. Wickliffe", room: "Software Lab" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Quantitative Techniques", lecturer: "Mr. Duncan", room: "ICT Lab 2" };

    return {
      id: "ict-dip-mod2",
      code: "ICT-DIP-M2",
      title: "Diploma in ICT (Module 2)",
      department: "School of ICT & Computing Technologies",
      departmentId: "ict",
      academicLevel: "Diploma",
      intakeOrCohort: "Module 2",
      studyMode: "Full Time / Regular",
      primaryVenue: "Software Lab & ICT Lab 2",
      timeFormat: "ict_extended",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = ICT_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Full-Stack Web Engineering (React / Node)", lecturer: "Mr. Wickliffe", room: "Dev Lab" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Data Structures & Algorithms", lecturer: "Mr. Wickliffe", room: "Dev Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Mobile App Development (Flutter/Android)", lecturer: "Mr. Wickliffe", room: "Dev Lab" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Software Testing & CI/CD DevOps", lecturer: "Mr. Wickliffe", room: "Dev Lab" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Cloud Computing & REST API Design", lecturer: "Mr. Wickliffe", room: "Dev Lab" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Agile Software Project Capstone", lecturer: "Mr. Wickliffe", room: "Dev Lab" };

    return {
      id: "ict-software-engineering",
      code: "ICT-SE",
      title: "Diploma in Software Engineering & Web Development (September 2026)",
      department: "School of ICT & Computing Technologies",
      departmentId: "ict",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Developer Lab",
      timeFormat: "ict_extended",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = ICT_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Network Security & Cryptography", lecturer: "Mr. Wickliffe", room: "Cyber Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Ethical Hacking & Penetration Testing", lecturer: "Mr. Wickliffe", room: "Cyber Lab" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Cisco Routing & Switching (CCNA Prep)", lecturer: "Mr. Adam", room: "Cyber Lab" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Cyber Defense & Threat Intelligence", lecturer: "Mr. Wickliffe", room: "Cyber Lab" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Hardware Diagnostics & Recovery", lecturer: "Mr. Adam", room: "Hardware Lab" };

    return {
      id: "ict-cyber-security",
      code: "ICT-CS",
      title: "Certificate in Cybersecurity & Network Administration (September 2026)",
      department: "School of ICT & Computing Technologies",
      departmentId: "ict",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Cyber Security Lab",
      timeFormat: "ict_extended",
      slots: timeSlots,
      schedule
    };
  })(),

  // ===========================================================================
  // 5. SCHOOL OF HEALTH & APPLIED SCIENCES (4 Programs)
  // ===========================================================================
  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Primary Healthcare & Epidemiology", lecturer: "Dr. Kiprono", room: "Clinical Lab" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Maternal & Child Health Care", lecturer: "Dr. Kiprono", room: "Clinical Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Communicable & Non-Communicable Diseases", lecturer: "Md. Faith", room: "Health Room 1" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Community Health Assessment & Diagnosis", lecturer: "Dr. Kiprono", room: "Clinical Lab" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Health Education & Promotion", lecturer: "Md. Faith", room: "Health Room 1" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Environmental Sanitation & Hygiene", lecturer: "Md. Faith", room: "Clinical Lab" };
    schedule["FRI"][timeSlots[1]] = { day: "FRI", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Practical Community Clinical Skills", lecturer: "Dr. Kiprono", room: "Clinical Lab" };

    return {
      id: "hlt-community-health-dip",
      code: "HLT-CHD",
      title: "Diploma in Community Health & Development (September 2026)",
      department: "School of Health & Applied Sciences",
      departmentId: "health",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Clinical Skills Lab & LH1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Medical Classification & Coding (ICD-11)", lecturer: "Md. Faith", room: "ICT Lab 2" };
    schedule["MON"][timeSlots[2]] = { day: "MON", timeSlot: timeSlots[2], slotIndex: 2, unitName: "Health Statistics & Epidemiology", lecturer: "Dr. Kiprono", room: "Health Room 2" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Electronic Health Records (EHR) Systems", lecturer: "Md. Faith", room: "ICT Lab 2" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Medico-Legal Principles & Health Law", lecturer: "Mr. Mutai", room: "Health Room 2" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Health Information Management", lecturer: "Md. Faith", room: "ICT Lab 2" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Hospital Administration & Records Archiving", lecturer: "Md. Faith", room: "Health Room 2" };

    return {
      id: "hlt-records-cert",
      code: "HLT-HRI",
      title: "Certificate in Health Records & Information Technology (September 2026)",
      department: "School of Health & Applied Sciences",
      departmentId: "health",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "ICT Lab 2 & Health Room 2",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Clinical Nutrition & Diet Therapy", lecturer: "Dr. Kiprono", room: "Nutrition Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Food Science & Nutrient Analysis", lecturer: "Md. Faith", room: "Nutrition Lab" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Community Nutrition Assessment", lecturer: "Dr. Kiprono", room: "Health Room 1" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Nutrition in Life Cycle Stages", lecturer: "Md. Faith", room: "Nutrition Lab" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Dietary Formulation & Meal Planning", lecturer: "Dr. Kiprono", room: "Nutrition Lab" };

    return {
      id: "hlt-nutrition-dip",
      code: "HLT-NDT",
      title: "Diploma in Nutrition & Dietetics (September 2026)",
      department: "School of Health & Applied Sciences",
      departmentId: "health",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Nutrition & Dietetics Lab",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Fundamentals of Patient Nursing Care", lecturer: "Md. Faith", room: "Clinical Skills Ward" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "First Aid, CPR & Emergency Life Support", lecturer: "Dr. Kiprono", room: "Clinical Skills Ward" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Human Anatomy & Medical Physiology", lecturer: "Dr. Kiprono", room: "Clinical Skills Ward" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Infection Prevention & Control (IPC)", lecturer: "Md. Faith", room: "Clinical Skills Ward" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Pharmacology & Medication Administration", lecturer: "Dr. Kiprono", room: "Clinical Skills Ward" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Clinical Ward Practical Rotation", lecturer: "Md. Faith", room: "Clinical Skills Ward" };

    return {
      id: "hlt-nursing-care-cert",
      code: "HLT-NUR",
      title: "Certificate in Nursing & Patient Care Assistant (September 2026)",
      department: "School of Health & Applied Sciences",
      departmentId: "health",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Clinical Skills Ward Lab",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  // ===========================================================================
  // 6. SCHOOL OF HOSPITALITY & TOURISM MANAGEMENT (4 Programs)
  // ===========================================================================
  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Front Office Operations & Reservations", lecturer: "Chef Collins", room: "Training Restaurant" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Housekeeping & Accommodation Studies", lecturer: "Chef Collins", room: "Training Suite" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Hospitality Financial Accounting", lecturer: "Mr. Duncan", room: "Room 101" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Food & Beverage Service Principles", lecturer: "Chef Collins", room: "Training Restaurant" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Customer Care in Tourism & Hotels", lecturer: "Md. Mercy", room: "Training Restaurant" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Food Production Theory & Culinary Art", lecturer: "Chef Collins", room: "Commercial Kitchen" };

    return {
      id: "hosp-hospitality-dip",
      code: "HOSP-DHM",
      title: "Diploma in Hospitality & Hotel Management (September 2026)",
      department: "School of Hospitality & Tourism Management",
      departmentId: "hospitality",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Training Restaurant & Kitchen",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Food Production Practical Masterclass", lecturer: "Chef Collins", room: "Commercial Kitchen" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Culinary Art & Gourmet Plating", lecturer: "Chef Collins", room: "Commercial Kitchen" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Beverage Sales & Bar Operations", lecturer: "Chef Collins", room: "Training Bar" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Menu Planning, Costing & Purchasing", lecturer: "Chef Collins", room: "Room 102" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Food Hygiene & HACCP Safety Standards", lecturer: "Chef Collins", room: "Commercial Kitchen" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Catering Event Management Practical", lecturer: "Chef Collins", room: "Training Restaurant" };

    return {
      id: "hosp-catering-fb-dip",
      code: "HOSP-DFB",
      title: "Diploma in Food & Beverage Management / Catering (September 2026)",
      department: "School of Hospitality & Tourism Management",
      departmentId: "hospitality",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Commercial Training Kitchen",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Artisan Bread Baking & Yeast Doughs", lecturer: "Chef Collins", room: "Bakery Workshop" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "French Pastry, Tarts & Laminated Doughs", lecturer: "Chef Collins", room: "Bakery Workshop" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Cake Decoration & Royal Icing", lecturer: "Chef Collins", room: "Bakery Workshop" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Confectionery, Chocolates & Desserts", lecturer: "Chef Collins", room: "Bakery Workshop" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Commercial Bakery Costing & Retail", lecturer: "Chef Collins", room: "Room 102" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Wedding Cakes & Advanced Sugar Craft", lecturer: "Chef Collins", room: "Bakery Workshop" };

    return {
      id: "hosp-bakery-pastry-cert",
      code: "HOSP-CBP",
      title: "Certificate in Bakery & Pastry Arts (September 2026)",
      department: "School of Hospitality & Tourism Management",
      departmentId: "hospitality",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Bakery & Pastry Workshop",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Travel Agency Operations & E-Ticketing", lecturer: "Mr. Byegon", room: "Room 105" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "East Africa Wildlife, Parks & Flora", lecturer: "Mr. Duncan", room: "Room 105" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Tour Guiding & Leadership Dynamics", lecturer: "Mr. Byegon", room: "Room 105" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Tourism Economics & Marketing", lecturer: "Md. Emmah", room: "Room 105" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[1]] = { day: "FRI", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Geography of Tourism & Eco-Travel", lecturer: "Mr. Duncan", room: "Room 105" };

    return {
      id: "hosp-tourism-travel-dip",
      code: "HOSP-DTT",
      title: "Diploma in Tourism & Travel Operations (September 2026)",
      department: "School of Hospitality & Tourism Management",
      departmentId: "hospitality",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Tourism Resource Room & LH1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  // ===========================================================================
  // 7. SCHOOL OF COSMETOLOGY & BEAUTY THERAPY (3 Programs)
  // ===========================================================================
  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Hair Cutting, Scissoring & Styling", lecturer: "Md. Sharon", room: "Salon Practical Clinic" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Chemical Relaxing, Perming & Colouring", lecturer: "Md. Sharon", room: "Salon Practical Clinic" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Braiding, Weaving & Dreadlocks Art", lecturer: "Md. Sharon", room: "Salon Practical Clinic" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Trichology & Scalp Disorders Treatment", lecturer: "Md. Sharon", room: "Salon Practical Clinic" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Salon Health, Sanitation & OSHA", lecturer: "Md. Sharon", room: "Salon Practical Clinic" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Salon Business Management & Client Care", lecturer: "Md. Sharon", room: "Salon Practical Clinic" };

    return {
      id: "beau-hairdressing-cert",
      code: "BEAU-HAIR",
      title: "Certificate & Diploma in Hairdressing & Hair Design (September 2026)",
      department: "School of Cosmetology & Beauty Therapy",
      departmentId: "beauty",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Salon Practical Clinic",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Facial Therapy & Dermatological Skin Care", lecturer: "Md. Sharon", room: "Beauty Clinic" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Body Massage, Reflexology & Spa Therapy", lecturer: "Md. Sharon", room: "Beauty Clinic" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Manicure, Pedicure & Nail Artistry", lecturer: "Md. Sharon", room: "Beauty Clinic" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Professional Makeup & Bridal Aesthetics", lecturer: "Md. Sharon", room: "Beauty Clinic" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Electrolysis, Waxing & Hair Removal", lecturer: "Md. Sharon", room: "Beauty Clinic" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[1]] = { day: "FRI", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Spa Operations & Cosmetics Marketing", lecturer: "Md. Emmah", room: "Room 103" };

    return {
      id: "beau-beauty-therapy-dip",
      code: "BEAU-BT",
      title: "Certificate & Diploma in Beauty Therapy & Cosmetology (September 2026)",
      department: "School of Cosmetology & Beauty Therapy",
      departmentId: "beauty",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Beauty Therapy Clinic",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Barbering Techniques & Clipper Fades", lecturer: "Md. Sharon", room: "Grooming Bay" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Beard Shaping, Trimming & Hot Towel Shave", lecturer: "Md. Sharon", room: "Grooming Bay" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Scalp Massage & Hair Dyeing for Men", lecturer: "Md. Sharon", room: "Grooming Bay" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Tool Sterilization, Sanitization & Hygiene", lecturer: "Md. Sharon", room: "Grooming Bay" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Barbershop Commercial Setup & Client Retention", lecturer: "Md. Sharon", room: "Grooming Bay" };

    return {
      id: "beau-barbering-cert",
      code: "BEAU-BARBER",
      title: "Certificate in Professional Barbering & Men's Grooming (September 2026)",
      department: "School of Cosmetology & Beauty Therapy",
      departmentId: "beauty",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Barbershop & Grooming Bay",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  // ===========================================================================
  // 8. SCHOOL OF TECHNICAL & ENGINEERING STUDIES (4 Programs)
  // ===========================================================================
  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Electrical Power Generation & Transmission", lecturer: "Eng. Bernard", room: "Electrical Lab" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Circuit Theory & Network Analysis", lecturer: "Eng. Bernard", room: "Electrical Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Analog & Digital Electronics", lecturer: "Mr. Adam", room: "Electronics Lab" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Electrical Machines & Transformers", lecturer: "Eng. Bernard", room: "Electrical Lab" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Engineering Mathematics & Calculus", lecturer: "Mr. Duncan", room: "Room 107" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Microprocessor Systems & PLC Automation", lecturer: "Mr. Adam", room: "Electronics Lab" };

    return {
      id: "tech-electrical-dip",
      code: "TECH-DEE",
      title: "Diploma in Electrical & Electronics Engineering (September 2026)",
      department: "School of Technical & Engineering Studies",
      departmentId: "technical",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Electrical & Electronics Lab",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Domestic & Industrial Electrical Wiring", lecturer: "Eng. Bernard", room: "Engineering Workshop" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Electrical Machine Drives & Controls", lecturer: "Eng. Bernard", room: "Engineering Workshop" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Solar PV Sizing, Inverters & Battery Storage", lecturer: "Eng. Bernard", room: "Solar Lab" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Electrical Testing, Safety & Earthing Systems", lecturer: "Eng. Bernard", room: "Engineering Workshop" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Electrical Estimating, Tendering & Contracts", lecturer: "Eng. Bernard", room: "Room 108" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Solar Photovoltaic Rooftop Practical Installation", lecturer: "Eng. Bernard", room: "Solar Lab" };

    return {
      id: "tech-electrical-solar-cert",
      code: "TECH-SOLAR",
      title: "Certificate in Electrical Installation & Solar PV (September 2026)",
      department: "School of Technical & Engineering Studies",
      departmentId: "technical",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Engineering Workshop & Solar Lab",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Building Construction Materials & Mechanics", lecturer: "Eng. Bernard", room: "Building Workshop" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Architectural Drawing & AutoCAD (2D/3D)", lecturer: "Eng. Bernard", room: "CAD Lab" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Structural Design (Concrete & Steel)", lecturer: "Eng. Bernard", room: "Building Workshop" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Quantity Surveying, Estimating & Costing", lecturer: "Mr. Duncan", room: "Room 107" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Site Surveying, Levelling & Soil Mechanics", lecturer: "Eng. Bernard", room: "Field Station" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Construction Project Management & Safety", lecturer: "Eng. Bernard", room: "Building Workshop" };

    return {
      id: "tech-building-construction-dip",
      code: "TECH-DBC",
      title: "Diploma in Building Construction & Civil Technology (September 2026)",
      department: "School of Technical & Engineering Studies",
      departmentId: "technical",
      academicLevel: "Diploma",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Building Workshop & CAD Lab",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Water Supply Systems & Pipe Jointing", lecturer: "Eng. Bernard", room: "Plumbing Workshop" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Drainage, Vents & Waste Water Systems", lecturer: "Eng. Bernard", room: "Plumbing Workshop" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Sanitation, Drainage & Sewage Layouts", lecturer: "Eng. Bernard", room: "Plumbing Workshop" };
    schedule["TUE"][timeSlots[3]] = { day: "TUE", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Communication Skills", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Plumbing Blueprints & Architectural Schematics", lecturer: "Eng. Bernard", room: "Plumbing Workshop" };
    schedule["WED"][timeSlots[1]] = { day: "WED", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Work Ethics", lecturer: "Md. Mercy", room: "LH1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Hot & Cold Water Installations", lecturer: "Eng. Bernard", room: "Plumbing Workshop" };
    schedule["THUR"][timeSlots[3]] = { day: "THUR", timeSlot: timeSlots[3], slotIndex: 3, unitName: "Digital Literacy", lecturer: "Mr. Wickliffe", room: "LH1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Pumps, Valves & Tank Maintenance Practical", lecturer: "Eng. Bernard", room: "Plumbing Workshop" };

    return {
      id: "tech-plumbing-cert",
      code: "TECH-PLUMB",
      title: "Certificate in Plumbing & Pipe Fitting (September 2026)",
      department: "School of Technical & Engineering Studies",
      departmentId: "technical",
      academicLevel: "Certificate",
      intakeOrCohort: "September 2026 Intake",
      studyMode: "Full Time / Regular",
      primaryVenue: "Plumbing Technology Workshop",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  // ===========================================================================
  // 9. SCHOOL OF FOREIGN LANGUAGES & GLOBAL STUDIES (3 Programs)
  // ===========================================================================
  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "German Grammar & Sentence Patterns", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "German Listening Comprehension (Hören)", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Conversational German & Pronunciation (Sprechen)", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "German Reading Comprehension (Lesen)", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Goethe-Zertifikat Exam Preparation & Mock", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "German Written Expression (Schreiben)", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "German for Healthcare & Nursing in Germany", lecturer: "Herr Felix", room: "Language Lab 1" };

    return {
      id: "lang-german-cert",
      code: "LANG-GER",
      title: "German Language Certificate (A1 / A2 / B1 - Goethe Prep)",
      department: "School of Foreign Languages & Global Studies",
      departmentId: "languages",
      academicLevel: "Certificate",
      intakeOrCohort: "All Cohorts (September 2026)",
      studyMode: "Full Time / Regular",
      primaryVenue: "Digital Language Lab 1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[0]] = { day: "MON", timeSlot: timeSlots[0], slotIndex: 0, unitName: "French Phonetics, Pronunciation & Vocabulary", lecturer: "Mme. Claire", room: "Language Lab 2" };
    schedule["TUE"][timeSlots[0]] = { day: "TUE", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Oral Communication & Conversation Practice", lecturer: "Mme. Claire", room: "Language Lab 2" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "French Grammar, Tenses & Conjugation", lecturer: "Mme. Claire", room: "Language Lab 2" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[0]] = { day: "THUR", timeSlot: timeSlots[0], slotIndex: 0, unitName: "DELF Examination Simulations (A1/A2)", lecturer: "Mme. Claire", room: "Language Lab 2" };
    schedule["FRI"][timeSlots[0]] = { day: "FRI", timeSlot: timeSlots[0], slotIndex: 0, unitName: "Business French for International Careers", lecturer: "Mme. Claire", room: "Language Lab 2" };

    return {
      id: "lang-french-cert",
      code: "LANG-FR",
      title: "French Language & DELF Studies (A1 / A2 Proficiency)",
      department: "School of Foreign Languages & Global Studies",
      departmentId: "languages",
      academicLevel: "Certificate",
      intakeOrCohort: "All Cohorts",
      studyMode: "Full Time / Regular",
      primaryVenue: "Digital Language Lab 2",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })(),

  (() => {
    const timeSlots = BUSINESS_TIME_SLOTS;
    const schedule = makeEmptySchedule(timeSlots);
    schedule["MON"][timeSlots[1]] = { day: "MON", timeSlot: timeSlots[1], slotIndex: 1, unitName: "IELTS Academic Writing (Task 1 & Task 2)", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["TUE"][timeSlots[1]] = { day: "TUE", timeSlot: timeSlots[1], slotIndex: 1, unitName: "IELTS Academic Reading & Skimming Strategies", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["WED"][timeSlots[0]] = { day: "WED", timeSlot: timeSlots[0], slotIndex: 0, unitName: "IELTS Listening Simulations & Audio Accents", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["WED"][timeSlots[2]] = { day: "WED", timeSlot: timeSlots[2], slotIndex: 2, unitName: "ALL-COLLEGE WORSHIP", isWorship: true, room: "Main Campus" };
    schedule["THUR"][timeSlots[1]] = { day: "THUR", timeSlot: timeSlots[1], slotIndex: 1, unitName: "IELTS Speaking Interview & Fluency Practice", lecturer: "Herr Felix", room: "Language Lab 1" };
    schedule["FRI"][timeSlots[1]] = { day: "FRI", timeSlot: timeSlots[1], slotIndex: 1, unitName: "Professional English for Global Careers", lecturer: "Md. Mercy", room: "Language Lab 1" };

    return {
      id: "lang-ielts-prep",
      code: "LANG-IELTS",
      title: "IELTS Academic & English for Global Careers",
      department: "School of Foreign Languages & Global Studies",
      departmentId: "languages",
      academicLevel: "Short Course",
      intakeOrCohort: "All Cohorts",
      studyMode: "Full Time / Regular",
      primaryVenue: "Digital Language Lab 1",
      timeFormat: "business_standard",
      slots: timeSlots,
      schedule
    };
  })()
];

// Lookup helpers
export function getTimetableById(id: string): ProgramTimetable | undefined {
  return OFFICIAL_TIMETABLES.find(t => t.id === id);
}

export function getTimetablesByDepartment(departmentId: string): ProgramTimetable[] {
  if (departmentId === "all") return OFFICIAL_TIMETABLES;
  return OFFICIAL_TIMETABLES.filter(t => t.departmentId === departmentId);
}
