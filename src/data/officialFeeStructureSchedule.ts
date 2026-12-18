import { EastportCourse } from "../types";

export type FeeBillingBasis = "per_term" | "per_level" | "per_subject" | "full_course";

export interface OfficialFeeScheduleRow {
  id: string;
  programme: string;
  level: string;
  duration: string;
  qualification: string;
  feesDisplay: string;
  billingNote?: string;
  billingBasis: FeeBillingBasis;
  amountMin: number;
  amountMax?: number;
  examBody: string;
  applyCourseId: string;
}

export interface OfficialFeeScheduleSection {
  id: string;
  title: string;
  badge: string;
  subtitle: string;
  rows: OfficialFeeScheduleRow[];
}

export interface ResolvedCourseFeeInfo {
  billingBasis: FeeBillingBasis;
  headlineFee: number;
  perTermTuition: number;
  perSubjectRate?: number;
  amountMin: number;
  amountMax?: number;
  formattedPrice: string;
  unitLabel: string;
  compactBadge: string;
  subNote?: string;
}

/**
 * Additional courses present in the Official Eastport Fee Structure
 * so every listed programme can also be browsed on /courses and selected on /apply.
 */
export const ADDITIONAL_OFFICIAL_FEE_COURSES: EastportCourse[] = [
  {
    id: "HLTH-S-GEN",
    code: "HSSC",
    name: "Health Sciences Short Course (3-Month Specialised Module)",
    school: "1. SCHOOL OF HEALTH AND SOCIAL SCIENCES",
    level: "Short Course",
    duration: "3 Months",
    examBody: "EITC",
    kcsePrerequisite: "Open Entry",
    tuitionFee: 32000,
    hasSpecialDiscount: false
  },
  {
    id: "HLTH-S-EMT",
    code: "EMT",
    name: "Emergency and Trauma Care",
    school: "1. SCHOOL OF HEALTH AND SOCIAL SCIENCES",
    level: "Short Course",
    duration: "2 Months",
    examBody: "EITC",
    kcsePrerequisite: "Open Entry",
    tuitionFee: 30000,
    hasSpecialDiscount: false
  },
  {
    id: "HLTH-S-OFA",
    code: "OFA",
    name: "Occupational First Aid",
    school: "1. SCHOOL OF HEALTH AND SOCIAL SCIENCES",
    level: "Short Course",
    duration: "3 Weeks",
    examBody: "EITC",
    kcsePrerequisite: "Open Entry",
    tuitionFee: 15000,
    hasSpecialDiscount: false
  },
  {
    id: "BUS-S-PR",
    code: "PR-SC",
    name: "Public Relations (Short Course)",
    school: "3. SCHOOL OF BUSINESS STUDIES",
    level: "Short Course",
    duration: "3 Months",
    examBody: "EITC",
    kcsePrerequisite: "Open Entry",
    tuitionFee: 20000,
    hasSpecialDiscount: false
  },
  {
    id: "ADM-S-FOCC",
    code: "FOCC",
    name: "Front Office Management and Customer Care",
    school: "10. SCHOOL OF OFFICE ADMINISTRATION",
    level: "Short Course",
    duration: "3 Months",
    examBody: "EITC",
    kcsePrerequisite: "Open Entry",
    tuitionFee: 20000,
    hasSpecialDiscount: false
  },
  {
    id: "INT-ABMA-CE",
    code: "ABMA-CE",
    name: "ABMA / ICM / ABE: Computer Engineering (Levels 3, 4, 5 & 6)",
    school: "11. INTERNATIONAL COURSES (ABMA / ABE / ICM / ICDL)",
    level: "International Diploma",
    duration: "6 Months per Level",
    examBody: "ABMA / ICM / ABE",
    kcsePrerequisite: "Open Entry",
    tuitionFee: 13000,
    hasSpecialDiscount: false
  },
  {
    id: "INT-ABMA-SHIP",
    code: "ABMA-SHIP",
    name: "ABMA / ICM / ABE: Shipping and Logistics (Levels 4, 5 & 6)",
    school: "11. INTERNATIONAL COURSES (ABMA / ABE / ICM / ICDL)",
    level: "International Diploma",
    duration: "6 Months per Level",
    examBody: "ABMA / ICM / ABE",
    kcsePrerequisite: "Open Entry",
    tuitionFee: 13000,
    hasSpecialDiscount: false
  }
];

/**
 * Institutional Official Fee Structure (Clean structured schedule across all 8 faculties/tracks).
 */
export const OFFICIAL_FEE_STRUCTURE_SECTIONS: OfficialFeeScheduleSection[] = [
  {
    id: "business",
    title: "School of Business",
    badge: "KNEC / CDACC",
    subtitle: "Termly TVET Artisan, Certificate & Diploma Business Programmes",
    rows: [
      {
        id: "bus-artisan",
        programme: "Business Studies — Artisan",
        level: "Artisan / Level 4",
        duration: "3 Terms",
        qualification: "KCSE D- & Below",
        feesDisplay: "KES 16,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 16000,
        examBody: "KNEC / CDACC",
        applyCourseId: "BUS-A-SM"
      },
      {
        id: "bus-cert",
        programme: "Business Studies — Certificate",
        level: "Certificate / Level 5",
        duration: "6 Terms",
        qualification: "KCSE D & D+",
        feesDisplay: "KES 17,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 17000,
        examBody: "KNEC / CDACC",
        applyCourseId: "BUS-C-BM"
      },
      {
        id: "bus-dip",
        programme: "Business Studies — Diploma",
        level: "Diploma / Level 6",
        duration: "8 Terms",
        qualification: "KCSE C- & Above",
        feesDisplay: "KES 19,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 19000,
        examBody: "KNEC / CDACC",
        applyCourseId: "BUS-D-BM"
      }
    ]
  },
  {
    id: "ict",
    title: "School of ICT and Communication",
    badge: "KNEC / CDACC",
    subtitle: "Termly Computing, Information Science & ICT Programmes",
    rows: [
      {
        id: "ict-artisan",
        programme: "ICT & Communication — Artisan",
        level: "Artisan / Level 4",
        duration: "3 Terms",
        qualification: "KCSE D- & Below",
        feesDisplay: "KES 16,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 16000,
        examBody: "KNEC / CDACC",
        applyCourseId: "ICT-A-ICT"
      },
      {
        id: "ict-cert",
        programme: "ICT & Communication — Certificate",
        level: "Certificate / Level 5",
        duration: "6 Terms",
        qualification: "KCSE D & D+",
        feesDisplay: "KES 17,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 17000,
        examBody: "KNEC / CDACC",
        applyCourseId: "ICT-C-ICT"
      },
      {
        id: "ict-dip",
        programme: "ICT & Communication — Diploma",
        level: "Diploma / Level 6",
        duration: "8 Terms",
        qualification: "KCSE C- & Above",
        feesDisplay: "KES 19,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 19000,
        examBody: "KNEC / CDACC",
        applyCourseId: "ICT-D-ICT"
      }
    ]
  },
  {
    id: "technical",
    title: "Technical Courses",
    badge: "KNEC / CDACC",
    subtitle: "Electrical Installation, Building & Construction, and Plumbing",
    rows: [
      {
        id: "tech-artisan",
        programme: "Technical Studies — Artisan",
        level: "Artisan / Level 4",
        duration: "3 Terms",
        qualification: "KCSE D- & Below",
        feesDisplay: "KES 20,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 20000,
        examBody: "KNEC / CDACC",
        applyCourseId: "TECH-A-ELEC"
      },
      {
        id: "tech-cert",
        programme: "Technical Studies — Certificate",
        level: "Certificate / Level 5",
        duration: "6 Terms",
        qualification: "KCSE D & D+",
        feesDisplay: "KES 20,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 20000,
        examBody: "KNEC / CDACC",
        applyCourseId: "TECH-C-ELEC"
      },
      {
        id: "tech-dip",
        programme: "Technical Studies — Diploma",
        level: "Diploma / Level 6",
        duration: "8 Terms",
        qualification: "KCSE C- & Above",
        feesDisplay: "KES 22,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 22000,
        examBody: "KNEC / CDACC",
        applyCourseId: "TECH-D-ELEC"
      }
    ]
  },
  {
    id: "health",
    title: "School of Health",
    badge: "CDACC / EITC",
    subtitle: "Caregivers / CNA, Health Services, Community Health & Theatre Technology",
    rows: [
      {
        id: "hlth-cna",
        programme: "Caregivers / CNA",
        level: "Caregivers / CNA",
        duration: "6 Months",
        qualification: "KCSE D- & Above",
        feesDisplay: "KES 66,000",
        billingNote: "Full 6-Month Course (KES 33,000 / Term)",
        billingBasis: "full_course",
        amountMin: 66000,
        examBody: "CDACC / EITC",
        applyCourseId: "HLTH-C-CNA"
      },
      {
        id: "hlth-short",
        programme: "Health Short Courses (3-Month Track)",
        level: "Short Courses",
        duration: "3 Months",
        qualification: "Open",
        feesDisplay: "KES 32,000",
        billingNote: "Full Short Course",
        billingBasis: "full_course",
        amountMin: 32000,
        examBody: "EITC",
        applyCourseId: "HLTH-S-GEN"
      },
      {
        id: "hlth-artisan",
        programme: "School of Health — Artisan",
        level: "Artisan / Level 4",
        duration: "3 Terms",
        qualification: "KCSE D- & Below",
        feesDisplay: "KES 20,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 20000,
        examBody: "CDACC",
        applyCourseId: "HLTH-A-HSS"
      },
      {
        id: "hlth-cert",
        programme: "School of Health — Certificate",
        level: "Certificate / Level 5",
        duration: "6 Terms",
        qualification: "KCSE D & D+",
        feesDisplay: "KES 23,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 23000,
        examBody: "CDACC",
        applyCourseId: "HLTH-C-HSS"
      },
      {
        id: "hlth-dip",
        programme: "School of Health — Diploma",
        level: "Diploma / Level 6",
        duration: "8 Terms",
        qualification: "KCSE C- & Above",
        feesDisplay: "KES 23,000",
        billingNote: "Per Term",
        billingBasis: "per_term",
        amountMin: 23000,
        examBody: "CDACC",
        applyCourseId: "HLTH-D-PTT"
      }
    ]
  },
  {
    id: "professional",
    title: "Professional Courses",
    badge: "KASNEB / HRMPEB",
    subtitle: "Accountancy, Secretarial, Procurement & Certified Human Resource Qualifications",
    rows: [
      {
        id: "prof-cams",
        programme: "CAMS 1 and 2",
        level: "Certificate",
        duration: "4 Months per Level",
        qualification: "KCSE D Plain",
        feesDisplay: "KES 16,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 16000,
        examBody: "KASNEB",
        applyCourseId: "PROF-KAS-CAMS"
      },
      {
        id: "prof-atd",
        programme: "ATD 1, 2, and 3",
        level: "Diploma",
        duration: "4 Months per Level",
        qualification: "KCSE C- & Above",
        feesDisplay: "KES 20,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 20000,
        examBody: "KASNEB",
        applyCourseId: "PROF-KAS-ATD"
      },
      {
        id: "prof-cpa-fnd",
        programme: "CPA / CS / CPSP-K Foundation",
        level: "Foundation",
        duration: "4 Months per Level",
        qualification: "KCSE C+ / Diploma",
        feesDisplay: "KES 20,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 20000,
        examBody: "KASNEB / KISEB",
        applyCourseId: "PROF-KAS-CPA"
      },
      {
        id: "prof-cpa-int",
        programme: "CPA / CS / CPSP-K Intermediate",
        level: "Intermediate",
        duration: "4 Months per Level",
        qualification: "CPA Foundation / Degree",
        feesDisplay: "KES 22,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 22000,
        examBody: "KASNEB / KISEB",
        applyCourseId: "PROF-KAS-CPA"
      },
      {
        id: "prof-cpa-fin",
        programme: "CPA / CS / CPSP-K Final Stage",
        level: "Final Stage",
        duration: "4 Months per Level",
        qualification: "CPA Intermediate",
        feesDisplay: "KES 24,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 24000,
        examBody: "KASNEB / KISEB",
        applyCourseId: "PROF-KAS-CPA"
      },
      {
        id: "prof-cpa-post",
        programme: "CPA / CPSP-K Post Advance",
        level: "Post Advance",
        duration: "4 Months per Level",
        qualification: "CPA Finalist",
        feesDisplay: "KES 15,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 15000,
        examBody: "KASNEB / KISEB",
        applyCourseId: "PROF-KAS-CPA"
      },
      {
        id: "prof-chrp-1",
        programme: "CHRP Part One",
        level: "Part One",
        duration: "4 Months per Level",
        qualification: "KCSE C+, Diploma in HRM or Recognized University Degree",
        feesDisplay: "KES 30,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 30000,
        examBody: "CHRP (HRMPEB)",
        applyCourseId: "PROF-HR-CHRP"
      },
      {
        id: "prof-chrp-2",
        programme: "CHRP Part Two",
        level: "Part Two",
        duration: "4 Months per Level",
        qualification: "KCSE C+, Diploma in HRM or Recognized University Degree",
        feesDisplay: "KES 32,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 32000,
        examBody: "CHRP (HRMPEB)",
        applyCourseId: "PROF-HR-CHRP"
      },
      {
        id: "prof-chrp-3",
        programme: "CHRP Part Three",
        level: "Part Three",
        duration: "4 Months per Level",
        qualification: "KCSE C+, Diploma in HRM or Recognized University Degree",
        feesDisplay: "KES 34,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 34000,
        examBody: "CHRP (HRMPEB)",
        applyCourseId: "PROF-HR-CHRP"
      }
    ]
  },
  {
    id: "international",
    title: "International Courses",
    badge: "ABMA / ICM / ABE",
    subtitle: "UK Examining Body Qualifications Charged per Subject Module",
    rows: [
      {
        id: "int-bm",
        programme: "Business Management (Levels 3, 4, 5 & 6)",
        level: "Levels 3, 4, 5 & 6",
        duration: "6 Months per Level",
        qualification: "Open",
        feesDisplay: "KES 10,000 – 13,000",
        billingNote: "Per Subject",
        billingBasis: "per_subject",
        amountMin: 10000,
        amountMax: 13000,
        examBody: "ABMA / ICM / ABE",
        applyCourseId: "INT-ABMA-BUS"
      },
      {
        id: "int-ce",
        programme: "Computer Engineering (Levels 3, 4, 5 & 6)",
        level: "Levels 3, 4, 5 & 6",
        duration: "6 Months per Level",
        qualification: "Open",
        feesDisplay: "KES 10,000 – 13,000",
        billingNote: "Per Subject",
        billingBasis: "per_subject",
        amountMin: 10000,
        amountMax: 13000,
        examBody: "ABMA / ICM / ABE",
        applyCourseId: "INT-ABMA-CE"
      },
      {
        id: "int-pm",
        programme: "Project Management (Levels 4 & 5)",
        level: "Levels 4 & 5",
        duration: "6 Months per Level",
        qualification: "Open",
        feesDisplay: "KES 10,000 – 13,000",
        billingNote: "Per Subject",
        billingBasis: "per_subject",
        amountMin: 10000,
        amountMax: 13000,
        examBody: "ABMA / ICM / ABE",
        applyCourseId: "INT-ABMA-PM"
      },
      {
        id: "int-cis",
        programme: "Computing and Information Systems (Levels 4, 5 & 6)",
        level: "Levels 4, 5 & 6",
        duration: "6 Months per Level",
        qualification: "Open",
        feesDisplay: "KES 10,000 – 14,000",
        billingNote: "Per Subject",
        billingBasis: "per_subject",
        amountMin: 10000,
        amountMax: 14000,
        examBody: "ABMA / ICM / ABE",
        applyCourseId: "INT-ABMA-COMP"
      },
      {
        id: "int-ship",
        programme: "Shipping and Logistics (Levels 4, 5 & 6)",
        level: "Levels 4, 5 & 6",
        duration: "6 Months per Level (Flexible)",
        qualification: "Open",
        feesDisplay: "KES 10,000 – 13,000",
        billingNote: "Per Subject",
        billingBasis: "per_subject",
        amountMin: 10000,
        amountMax: 13000,
        examBody: "ABMA / ICM / ABE",
        applyCourseId: "INT-ABMA-SHIP"
      }
    ]
  },
  {
    id: "short_courses",
    title: "Short Courses",
    badge: "EITC / Practical Skills",
    subtitle: "Accelerated 3-Week to 3-Month Industry Competency Modules",
    rows: [
      {
        id: "sc-me",
        programme: "Monitoring and Evaluation",
        level: "Short Course",
        duration: "3 Months",
        qualification: "Open",
        feesDisplay: "KES 30,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 30000,
        examBody: "EITC",
        applyCourseId: "BUS-S-ME"
      },
      {
        id: "sc-pr",
        programme: "Public Relations",
        level: "Short Course",
        duration: "3 Months",
        qualification: "Open",
        feesDisplay: "KES 20,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 20000,
        examBody: "EITC",
        applyCourseId: "BUS-S-PR"
      },
      {
        id: "sc-bk",
        programme: "Bookkeeping",
        level: "Short Course",
        duration: "3 Months",
        qualification: "Open",
        feesDisplay: "KES 30,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 30000,
        examBody: "EITC",
        applyCourseId: "BUS-S-BK"
      },
      {
        id: "sc-fo",
        programme: "Front Office Management and Customer Care",
        level: "Short Course",
        duration: "3 Months",
        qualification: "Open",
        feesDisplay: "KES 20,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 20000,
        examBody: "EITC",
        applyCourseId: "ADM-S-FOCC"
      },
      {
        id: "sc-phleb",
        programme: "Phlebotomy",
        level: "Short Course",
        duration: "4 Weeks",
        qualification: "Open",
        feesDisplay: "KES 20,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 20000,
        examBody: "CDACC / EITC",
        applyCourseId: "HLTH-S-PHLEB"
      },
      {
        id: "sc-fa",
        programme: "First Aid",
        level: "Short Course",
        duration: "3 Weeks",
        qualification: "Open",
        feesDisplay: "KES 10,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 10000,
        examBody: "EITC",
        applyCourseId: "HLTH-S-FA"
      },
      {
        id: "sc-ofa",
        programme: "Occupational First Aid",
        level: "Short Course",
        duration: "3 Weeks",
        qualification: "Open",
        feesDisplay: "KES 15,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 15000,
        examBody: "EITC",
        applyCourseId: "HLTH-S-OFA"
      },
      {
        id: "sc-bls",
        programme: "Basic Life Support (BLS)",
        level: "Short Course",
        duration: "3 Weeks",
        qualification: "Open",
        feesDisplay: "KES 25,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 25000,
        examBody: "EITC",
        applyCourseId: "HLTH-S-BLS"
      },
      {
        id: "sc-emt",
        programme: "Emergency and Trauma",
        level: "Short Course",
        duration: "2 Months",
        qualification: "Open",
        feesDisplay: "KES 30,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 30000,
        examBody: "EITC",
        applyCourseId: "HLTH-S-EMT"
      },
      {
        id: "sc-acct-pkg",
        programme: "Accounting Packages",
        level: "Short Course",
        duration: "1 Month",
        qualification: "Open",
        feesDisplay: "KES 10,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 10000,
        examBody: "EITC",
        applyCourseId: "ICT-PKG"
      },
      {
        id: "sc-swd",
        programme: "Software Development",
        level: "Short Course",
        duration: "2 Months",
        qualification: "Open",
        feesDisplay: "KES 25,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 25000,
        examBody: "EITC",
        applyCourseId: "ICT-S-SWD"
      },
      {
        id: "sc-comp-pkg",
        programme: "Computer Application Packages",
        level: "Short Course",
        duration: "1 Month",
        qualification: "Open",
        feesDisplay: "KES 3,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 3000,
        examBody: "EITC",
        applyCourseId: "SPEC-COMP"
      },
      {
        id: "sc-dm",
        programme: "Digital Marketing",
        level: "Short Course",
        duration: "1 Month",
        qualification: "Open",
        feesDisplay: "KES 10,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 10000,
        examBody: "EITC",
        applyCourseId: "ICT-S-DM"
      }
    ]
  },
  {
    id: "languages",
    title: "Languages",
    badge: "External Certification",
    subtitle: "German, French & IELTS International Proficiency Tracks",
    rows: [
      {
        id: "lang-ger",
        programme: "German (A1, A2, B1, B2)",
        level: "A1 – B2",
        duration: "3 Months per Level",
        qualification: "Open",
        feesDisplay: "KES 25,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 25000,
        examBody: "External",
        applyCourseId: "LANG-GER-A1"
      },
      {
        id: "lang-fr",
        programme: "French",
        level: "A1 – B2",
        duration: "3 Months per Level",
        qualification: "Open",
        feesDisplay: "KES 20,000",
        billingNote: "Per Level",
        billingBasis: "per_level",
        amountMin: 20000,
        examBody: "External",
        applyCourseId: "LANG-FR-A1"
      },
      {
        id: "lang-ielts",
        programme: "IELTS",
        level: "Exam Prep",
        duration: "1 Month",
        qualification: "Open",
        feesDisplay: "KES 10,000",
        billingNote: "Full Course",
        billingBasis: "full_course",
        amountMin: 10000,
        examBody: "External",
        applyCourseId: "LANG-ENG-IELTS"
      }
    ]
  }
];

function isExplicitShortCourse(course: EastportCourse): boolean {
  const levelLower = (course.level || "").toLowerCase();
  const durLower = (course.duration || "").toLowerCase();
  const nameLower = (course.name || "").toLowerCase();
  const codeLower = (course.code || "").toLowerCase();
  if (nameLower.includes("caregiver") || codeLower.includes("cna")) return false;
  return (
    levelLower.includes("short") ||
    durLower.includes("week") ||
    durLower.includes("month")
  );
}

/**
 * Resolves the approved tuition and billing basis for any Eastport course
 * directly from the official college fee structure.
 */
export function resolveCourseApprovedFeeInfo(course: EastportCourse): ResolvedCourseFeeInfo {
  const idUpper = (course.id || "").toUpperCase();
  const codeUpper = (course.code || "").toUpperCase();
  const nameLower = (course.name || "").toLowerCase();
  const schoolLower = (course.school || "").toLowerCase();
  const levelLower = (course.level || "").toLowerCase();
  const examLower = (course.examBody || "").toLowerCase();

  // 1. Caregivers / CNA: 6 Months = KES 66,000 full course (KES 33,000 / term across 2 terms)
  if (idUpper === "HLTH-C-CNA" || codeUpper.includes("CNA") || nameLower.includes("caregiv")) {
    return {
      billingBasis: "full_course",
      headlineFee: 66000,
      perTermTuition: 33000,
      amountMin: 66000,
      formattedPrice: "KES 66,000",
      unitLabel: "Full 6-Month Course",
      compactBadge: "Full Course (6 Months)",
      subNote: "KES 33,000 per term across 2 terms"
    };
  }

  // 2. Named Short Courses from the official sheet
  if (idUpper === "SPEC-COMP" || nameLower.includes("computer application packages") || nameLower.includes("computer packages")) {
    return {
      billingBasis: "full_course",
      headlineFee: 3000,
      perTermTuition: 3000,
      amountMin: 3000,
      formattedPrice: "KES 3,000",
      unitLabel: "Full Course (1 Month)",
      compactBadge: "1 Month Full Course"
    };
  }
  if (idUpper === "ICT-PKG" || nameLower.includes("accounting packages")) {
    return {
      billingBasis: "full_course",
      headlineFee: 10000,
      perTermTuition: 10000,
      amountMin: 10000,
      formattedPrice: "KES 10,000",
      unitLabel: "Full Course (1 Month)",
      compactBadge: "1 Month Full Course"
    };
  }
  if (idUpper === "ICT-S-DM" || nameLower.includes("digital marketing")) {
    return {
      billingBasis: "full_course",
      headlineFee: 10000,
      perTermTuition: 10000,
      amountMin: 10000,
      formattedPrice: "KES 10,000",
      unitLabel: "Full Course (1 Month)",
      compactBadge: "1 Month Full Course"
    };
  }
  if (idUpper === "ICT-S-SWD" || (nameLower.includes("software") && nameLower.includes("development"))) {
    return {
      billingBasis: "full_course",
      headlineFee: 25000,
      perTermTuition: 25000,
      amountMin: 25000,
      formattedPrice: "KES 25,000",
      unitLabel: "Full Course (2 Months)",
      compactBadge: "2 Months Full Course"
    };
  }
  if (idUpper === "BUS-S-ME" || nameLower.includes("monitoring and evaluation") || nameLower.includes("monitoring & evaluation")) {
    return {
      billingBasis: "full_course",
      headlineFee: 30000,
      perTermTuition: 30000,
      amountMin: 30000,
      formattedPrice: "KES 30,000",
      unitLabel: "Full Course (3 Months)",
      compactBadge: "3 Months Full Course"
    };
  }
  if (idUpper === "BUS-S-BK" || nameLower.includes("bookkeeping") || nameLower.includes("book keeping")) {
    return {
      billingBasis: "full_course",
      headlineFee: 30000,
      perTermTuition: 30000,
      amountMin: 30000,
      formattedPrice: "KES 30,000",
      unitLabel: "Full Course (3 Months)",
      compactBadge: "3 Months Full Course"
    };
  }
  if (idUpper === "BUS-S-PR" || (nameLower.includes("public relation") && isExplicitShortCourse(course))) {
    return {
      billingBasis: "full_course",
      headlineFee: 20000,
      perTermTuition: 20000,
      amountMin: 20000,
      formattedPrice: "KES 20,000",
      unitLabel: "Full Course (3 Months)",
      compactBadge: "3 Months Full Course"
    };
  }
  if (
    idUpper === "ADM-S-FOCC" ||
    idUpper === "HOSP-S-FO" ||
    (nameLower.includes("front office") && isExplicitShortCourse(course))
  ) {
    return {
      billingBasis: "full_course",
      headlineFee: 20000,
      perTermTuition: 20000,
      amountMin: 20000,
      formattedPrice: "KES 20,000",
      unitLabel: "Full Course (3 Months)",
      compactBadge: "3 Months Full Course"
    };
  }
  if (idUpper === "HLTH-S-PHLEB" || nameLower.includes("phlebotomy")) {
    return {
      billingBasis: "full_course",
      headlineFee: 20000,
      perTermTuition: 20000,
      amountMin: 20000,
      formattedPrice: "KES 20,000",
      unitLabel: "Full Course (4 Weeks)",
      compactBadge: "4 Weeks Full Course"
    };
  }
  if (idUpper === "HLTH-S-OFA" || nameLower.includes("occupational first aid")) {
    return {
      billingBasis: "full_course",
      headlineFee: 15000,
      perTermTuition: 15000,
      amountMin: 15000,
      formattedPrice: "KES 15,000",
      unitLabel: "Full Course (3 Weeks)",
      compactBadge: "3 Weeks Full Course"
    };
  }
  if (idUpper === "HLTH-S-FA" || nameLower === "first aid training" || nameLower === "first aid") {
    return {
      billingBasis: "full_course",
      headlineFee: 10000,
      perTermTuition: 10000,
      amountMin: 10000,
      formattedPrice: "KES 10,000",
      unitLabel: "Full Course (3 Weeks)",
      compactBadge: "3 Weeks Full Course"
    };
  }
  if (idUpper === "HLTH-S-BLS" || nameLower.includes("basic life support")) {
    return {
      billingBasis: "full_course",
      headlineFee: 25000,
      perTermTuition: 25000,
      amountMin: 25000,
      formattedPrice: "KES 25,000",
      unitLabel: "Full Course (3 Weeks)",
      compactBadge: "3 Weeks Full Course"
    };
  }
  if (idUpper === "HLTH-S-EMT" || nameLower.includes("emergency and trauma") || nameLower.includes("trauma care")) {
    return {
      billingBasis: "full_course",
      headlineFee: 30000,
      perTermTuition: 30000,
      amountMin: 30000,
      formattedPrice: "KES 30,000",
      unitLabel: "Full Course (2 Months)",
      compactBadge: "2 Months Full Course"
    };
  }

  // 3. School of Languages (German 25k/level, French 20k/level, IELTS 10k)
  if (schoolLower.includes("languages") || idUpper.startsWith("LANG-")) {
    if (idUpper === "LANG-ENG-IELTS" || nameLower.includes("ielts")) {
      return {
        billingBasis: "full_course",
        headlineFee: 10000,
        perTermTuition: 10000,
        amountMin: 10000,
        formattedPrice: "KES 10,000",
        unitLabel: "Full Course (1 Month)",
        compactBadge: "1 Month Full Course"
      };
    }
    if (nameLower.includes("german")) {
      return {
        billingBasis: "per_level",
        headlineFee: 25000,
        perTermTuition: 25000,
        amountMin: 25000,
        formattedPrice: "KES 25,000",
        unitLabel: "/ Level",
        compactBadge: "Per Level (3 Months)"
      };
    }
    if (nameLower.includes("french")) {
      return {
        billingBasis: "per_level",
        headlineFee: 20000,
        perTermTuition: 20000,
        amountMin: 20000,
        formattedPrice: "KES 20,000",
        unitLabel: "/ Level",
        compactBadge: "Per Level (3 Months)"
      };
    }
  }

  // 4. International Courses (ABMA / ICM / ABE) -> Charged per Subject
  if (
    schoolLower.includes("international") ||
    idUpper.startsWith("INT-") ||
    examLower.includes("abma") ||
    examLower.includes("abe") ||
    examLower.includes("icm")
  ) {
    if (schoolLower.includes("international") || idUpper.startsWith("INT-")) {
      const isCis = nameLower.includes("computing") && nameLower.includes("information");
      const maxFee = isCis ? 14000 : 13000;
      return {
        billingBasis: "per_subject",
        headlineFee: maxFee,
        perTermTuition: maxFee,
        perSubjectRate: maxFee,
        amountMin: 10000,
        amountMax: maxFee,
        formattedPrice: `KES 10,000 – ${maxFee.toLocaleString()}`,
        unitLabel: "/ Subject",
        compactBadge: "Per Subject (6 Months / Level)",
        subNote: "ABMA / ICM / ABE — billed per subject sat"
      };
    }
  }

  // 5. Professional Courses (KASNEB & CHRP) -> 4 Months / Level
  if (schoolLower.includes("professional") || examLower.includes("kasneb") || examLower.includes("hrmpeb") || idUpper.startsWith("PROF-")) {
    if (nameLower.includes("cams") || idUpper === "PROF-KAS-CAMS") {
      return {
        billingBasis: "per_level",
        headlineFee: 16000,
        perTermTuition: 16000,
        perSubjectRate: 5300,
        amountMin: 16000,
        formattedPrice: "KES 16,000",
        unitLabel: "/ Level",
        compactBadge: "Per Level (4 Months)"
      };
    }
    if (nameLower.includes("atd") || idUpper === "PROF-KAS-ATD") {
      return {
        billingBasis: "per_level",
        headlineFee: 20000,
        perTermTuition: 20000,
        perSubjectRate: 6500,
        amountMin: 20000,
        formattedPrice: "KES 20,000",
        unitLabel: "/ Level",
        compactBadge: "Per Level (4 Months)"
      };
    }
    if (nameLower.includes("chrp") || idUpper.includes("CHRP")) {
      const part3 = nameLower.includes("three") || nameLower.includes("part 3");
      const part2 = nameLower.includes("two") || nameLower.includes("part 2");
      const fee = part3 ? 34000 : part2 ? 32000 : 30000;
      return {
        billingBasis: "per_level",
        headlineFee: fee,
        perTermTuition: fee,
        amountMin: 30000,
        amountMax: 34000,
        formattedPrice: idUpper === "PROF-HR-CHRP" ? "KES 30,000 – 34,000" : `KES ${fee.toLocaleString()}`,
        unitLabel: "/ Level",
        compactBadge: "Per Level (4 Months)",
        subNote: idUpper === "PROF-HR-CHRP" ? "Part I: 30,000 • Part II: 32,000 • Part III: 34,000" : undefined
      };
    }
    if (nameLower.includes("cpa") || nameLower.includes("cs ") || nameLower.includes("certified secretaries") || nameLower.includes("cpsp")) {
      if (nameLower.includes("post advance")) {
        return {
          billingBasis: "per_level",
          headlineFee: 15000,
          perTermTuition: 15000,
          amountMin: 15000,
          formattedPrice: "KES 15,000",
          unitLabel: "/ Level",
          compactBadge: "Post Advance (4 Months)"
        };
      }
      if (nameLower.includes("final")) {
        return {
          billingBasis: "per_level",
          headlineFee: 24000,
          perTermTuition: 24000,
          amountMin: 24000,
          formattedPrice: "KES 24,000",
          unitLabel: "/ Level",
          compactBadge: "Final Stage (4 Months)"
        };
      }
      if (nameLower.includes("intermediate")) {
        return {
          billingBasis: "per_level",
          headlineFee: 22000,
          perTermTuition: 22000,
          amountMin: 22000,
          formattedPrice: "KES 22,000",
          unitLabel: "/ Level",
          compactBadge: "Intermediate (4 Months)"
        };
      }
      return {
        billingBasis: "per_level",
        headlineFee: 20000,
        perTermTuition: 20000,
        amountMin: 20000,
        amountMax: 24000,
        formattedPrice: "KES 20,000 – 24,000",
        unitLabel: "/ Level",
        compactBadge: "Per Level (4 Months)",
        subNote: "Foundation: 20k • Intermediate: 22k • Final: 24k • Post-Adv: 15k"
      };
    }
    return {
      billingBasis: "per_level",
      headlineFee: 20000,
      perTermTuition: 20000,
      amountMin: 20000,
      formattedPrice: "KES 20,000",
      unitLabel: "/ Level",
      compactBadge: "Per Level (4 Months)"
    };
  }

  // 6. School of Health (Short 32k, Artisan 20k, Certificate 23k, Diploma 23k)
  if (schoolLower.includes("health") || idUpper.startsWith("HLTH-")) {
    if (isExplicitShortCourse(course)) {
      return {
        billingBasis: "full_course",
        headlineFee: 32000,
        perTermTuition: 32000,
        amountMin: 32000,
        formattedPrice: "KES 32,000",
        unitLabel: "Full Course (3 Months)",
        compactBadge: "3 Months Short Course"
      };
    }
    if (levelLower.includes("artisan") || levelLower.includes("level 4")) {
      return {
        billingBasis: "per_term",
        headlineFee: 20000,
        perTermTuition: 20000,
        amountMin: 20000,
        formattedPrice: "KES 20,000",
        unitLabel: "/ Term",
        compactBadge: "3 Terms"
      };
    }
    if (levelLower.includes("certificate") || levelLower.includes("level 5")) {
      return {
        billingBasis: "per_term",
        headlineFee: 23000,
        perTermTuition: 23000,
        amountMin: 23000,
        formattedPrice: "KES 23,000",
        unitLabel: "/ Term",
        compactBadge: "6 Terms"
      };
    }
    return {
      billingBasis: "per_term",
      headlineFee: 23000,
      perTermTuition: 23000,
      amountMin: 23000,
      formattedPrice: "KES 23,000",
      unitLabel: "/ Term",
      compactBadge: "8 Terms"
    };
  }

  // 7. Technical Courses (Artisan 20k, Certificate 20k, Diploma 22k)
  if (schoolLower.includes("technical") || idUpper.startsWith("TECH-")) {
    if (levelLower.includes("diploma") || levelLower.includes("level 6")) {
      return {
        billingBasis: "per_term",
        headlineFee: 22000,
        perTermTuition: 22000,
        amountMin: 22000,
        formattedPrice: "KES 22,000",
        unitLabel: "/ Term",
        compactBadge: "8 Terms"
      };
    }
    if (levelLower.includes("certificate") || levelLower.includes("level 5")) {
      return {
        billingBasis: "per_term",
        headlineFee: 20000,
        perTermTuition: 20000,
        amountMin: 20000,
        formattedPrice: "KES 20,000",
        unitLabel: "/ Term",
        compactBadge: "6 Terms"
      };
    }
    return {
      billingBasis: "per_term",
      headlineFee: 20000,
      perTermTuition: 20000,
      amountMin: 20000,
      formattedPrice: "KES 20,000",
      unitLabel: "/ Term",
      compactBadge: "3 Terms"
    };
  }

  // 8. School of ICT & Communication & School of Business (Artisan 16k, Certificate 17k, Diploma 19k)
  if (
    schoolLower.includes("ict") ||
    schoolLower.includes("information communication") ||
    schoolLower.includes("business") ||
    idUpper.startsWith("ICT-") ||
    idUpper.startsWith("BUS-")
  ) {
    if (isExplicitShortCourse(course)) {
      const amt = course.tuitionFee || 15000;
      return {
        billingBasis: "full_course",
        headlineFee: amt,
        perTermTuition: amt,
        amountMin: amt,
        formattedPrice: `KES ${amt.toLocaleString()}`,
        unitLabel: `Full Course (${course.duration || "Short Course"})`,
        compactBadge: "Short Course"
      };
    }
    if (levelLower.includes("higher diploma")) {
      const amt = course.tuitionFee || 30000;
      return {
        billingBasis: "per_term",
        headlineFee: amt,
        perTermTuition: amt,
        amountMin: amt,
        formattedPrice: `KES ${amt.toLocaleString()}`,
        unitLabel: "/ Term",
        compactBadge: "3 Terms"
      };
    }
    if (levelLower.includes("artisan") || levelLower.includes("level 4")) {
      return {
        billingBasis: "per_term",
        headlineFee: 16000,
        perTermTuition: 16000,
        amountMin: 16000,
        formattedPrice: "KES 16,000",
        unitLabel: "/ Term",
        compactBadge: "3 Terms"
      };
    }
    if (levelLower.includes("certificate") || levelLower.includes("level 5")) {
      return {
        billingBasis: "per_term",
        headlineFee: 17000,
        perTermTuition: 17000,
        amountMin: 17000,
        formattedPrice: "KES 17,000",
        unitLabel: "/ Term",
        compactBadge: "6 Terms"
      };
    }
    return {
      billingBasis: "per_term",
      headlineFee: 19000,
      perTermTuition: 19000,
      amountMin: 19000,
      formattedPrice: "KES 19,000",
      unitLabel: "/ Term",
      compactBadge: "8 Terms"
    };
  }

  // 9. Remaining Faculties (Hospitality, Journalism, Beauty, Office Admin)
  if (isExplicitShortCourse(course)) {
    const amt = course.tuitionFee || 15000;
    return {
      billingBasis: "full_course",
      headlineFee: amt,
      perTermTuition: amt,
      amountMin: amt,
      formattedPrice: `KES ${amt.toLocaleString()}`,
      unitLabel: `Full Course (${course.duration || "Short Course"})`,
      compactBadge: "Short Course"
    };
  }

  const fallbackAmt = course.tuitionFee || 20000;
  return {
    billingBasis: "per_term",
    headlineFee: fallbackAmt,
    perTermTuition: fallbackAmt,
    amountMin: fallbackAmt,
    formattedPrice: `KES ${fallbackAmt.toLocaleString()}`,
    unitLabel: "/ Term",
    compactBadge: course.duration || "Per Term"
  };
}

/**
 * Applies the official fee structure values (tuitionFee, durations, prerequisites)
 * directly to a catalog course entry while keeping ledger stability intact.
 */
export function applyOfficialFeeScheduleToCourse(course: EastportCourse): EastportCourse {
  const feeInfo = resolveCourseApprovedFeeInfo(course);
  const idUpper = (course.id || "").toUpperCase();
  const schoolLower = (course.school || "").toLowerCase();
  const levelLower = (course.level || "").toLowerCase();

  let updated: EastportCourse = {
    ...course,
    tuitionFee: feeInfo.perTermTuition
  };

  if (idUpper === "HLTH-C-CNA") {
    updated = {
      ...updated,
      name: "Caregivers / Certified Nurse Assistant (CNA)",
      duration: "6 Months",
      examBody: "CDACC / EITC",
      kcsePrerequisite: "KCSE D- & Above",
      tuitionFee: 33000,
      hasSpecialDiscount: false
    };
  } else if (idUpper === "SPEC-COMP") {
    updated = {
      ...updated,
      name: "Computer Application Packages",
      duration: "1 Month",
      examBody: "EITC",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 3000,
      hasSpecialDiscount: false
    };
  } else if (idUpper === "ICT-PKG") {
    updated = {
      ...updated,
      duration: "1 Month",
      examBody: "EITC",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 10000
    };
  } else if (idUpper === "ICT-S-SWD") {
    updated = {
      ...updated,
      duration: "2 Months",
      examBody: "EITC",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 25000
    };
  } else if (idUpper === "ICT-S-DM") {
    updated = {
      ...updated,
      duration: "1 Month",
      examBody: "EITC",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 10000
    };
  } else if (idUpper === "BUS-S-ME") {
    updated = {
      ...updated,
      duration: "3 Months",
      examBody: "EITC",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 30000
    };
  } else if (idUpper === "BUS-S-BK") {
    updated = {
      ...updated,
      duration: "3 Months",
      examBody: "EITC",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 30000
    };
  } else if (idUpper === "HLTH-S-PHLEB") {
    updated = {
      ...updated,
      duration: "4 Weeks",
      examBody: "CDACC / EITC",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 20000
    };
  } else if (idUpper === "HLTH-S-FA") {
    updated = {
      ...updated,
      duration: "3 Weeks",
      examBody: "EITC",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 10000
    };
  } else if (idUpper === "HLTH-S-BLS") {
    updated = {
      ...updated,
      duration: "3 Weeks",
      examBody: "EITC",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 25000
    };
  } else if (idUpper === "LANG-ENG-IELTS") {
    updated = {
      ...updated,
      duration: "1 Month",
      examBody: "External",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 10000
    };
  } else if (idUpper.startsWith("LANG-GER-")) {
    updated = {
      ...updated,
      duration: "3 Months per Level",
      examBody: "External (Goethe)",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 25000,
      hasSpecialDiscount: false
    };
  } else if (idUpper.startsWith("LANG-FR-")) {
    updated = {
      ...updated,
      duration: "3 Months per Level",
      examBody: "External (DELF)",
      kcsePrerequisite: "Open Entry",
      tuitionFee: 20000
    };
  } else if (idUpper === "PROF-KAS-CAMS") {
    updated = {
      ...updated,
      duration: "4 Months per Level",
      examBody: "KASNEB",
      kcsePrerequisite: "KCSE D Plain",
      tuitionFee: 16000
    };
  } else if (idUpper === "PROF-KAS-ATD") {
    updated = {
      ...updated,
      duration: "4 Months per Level",
      examBody: "KASNEB",
      kcsePrerequisite: "KCSE C- & Above",
      tuitionFee: 20000
    };
  } else if (idUpper === "PROF-HR-CHRP") {
    updated = {
      ...updated,
      duration: "4 Months per Level",
      examBody: "CHRP (HRMPEB)",
      kcsePrerequisite: "KCSE C+, Diploma in HRM or Degree",
      tuitionFee: 30000
    };
  } else if (
    (schoolLower.includes("business") ||
      schoolLower.includes("ict") ||
      schoolLower.includes("information communication") ||
      schoolLower.includes("technical") ||
      schoolLower.includes("health")) &&
    !isExplicitShortCourse(course)
  ) {
    if (levelLower.includes("artisan")) {
      updated = {
        ...updated,
        duration: "3 Terms",
        kcsePrerequisite: "KCSE D- & Below"
      };
    } else if (levelLower.includes("certificate")) {
      updated = {
        ...updated,
        duration: "6 Terms",
        kcsePrerequisite: "KCSE D & D+"
      };
    } else if (levelLower.includes("diploma") && !levelLower.includes("higher")) {
      updated = {
        ...updated,
        duration: "8 Terms",
        kcsePrerequisite: "KCSE C- & Above"
      };
    }
  }

  return updated;
}

/**
 * Merges cached course arrays with the latest official fee schedule courses & rates
 * so browsers with previously cached `localStorage` data immediately show current rates.
 */
export function syncCoursesWithOfficialFeeSchedule(courses: EastportCourse[]): EastportCourse[] {
  const existingIds = new Set(courses.map((c) => (c.id || "").toUpperCase()));
  const merged = courses.map(applyOfficialFeeScheduleToCourse);
  for (const extra of ADDITIONAL_OFFICIAL_FEE_COURSES) {
    if (!existingIds.has(extra.id.toUpperCase())) {
      merged.push(applyOfficialFeeScheduleToCourse(extra));
    }
  }
  return merged;
}
