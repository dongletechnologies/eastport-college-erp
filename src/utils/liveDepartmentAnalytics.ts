import { EastportCourse, ExamMark, Staff, Student, StudentStatus, Subject, Term, TimetableEntry } from "../types";

export interface LiveSchoolDepartmentSummary {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: string;
  color: string;
  examBody: string;
  leadLecturer: string;
  assignedStaffNames: string[];
  deanOrHod: string;
  status: "Active Intake" | "Enrolled Cohort" | "Catalog Ready";
  activeCoursesCount: number;
  activeUnitsCount: number;
  enrolledStudentsCount: number;
  totalCurriculumHours: number;
  timetableLessonsCount: number;
  assessedMarksCount: number;
  averageExamScore: number | null;
  topCourses: Array<{ code: string; name: string; level: string; studentCount: number }>;
  sampleUnits: string[];
  schoolKey: string;
}

interface SchoolBlueprint {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: string;
  color: string;
  deanOrHod: string;
  defaultExamBody: string;
  schoolKeywords: string[];
  courseKeywords: string[];
  deptKeywords: string[];
}

const SCHOOL_BLUEPRINTS: SchoolBlueprint[] = [
  {
    id: "DEPT-HLTH",
    code: "HLTH",
    name: "1. School of Health and Social Sciences",
    shortName: "Health & Social Sciences",
    category: "Health",
    color: "#059669",
    deanOrHod: "Health Sciences Department",
    defaultExamBody: "TVET CDACC / KNEC",
    schoolKeywords: ["health", "social sciences", "hlth"],
    courseKeywords: ["caregiv", "cna", "nurse", "perioperative", "theatre", "phlebotomy", "health", "nutrition", "social work", "counselling", "community", "hss", "ptt"],
    deptKeywords: ["health", "nurse", "clinic", "caregiv", "medical", "theatre", "social"],
  },
  {
    id: "DEPT-ICT",
    code: "ICT",
    name: "2. School of Information Communication Technology (ICT)",
    shortName: "ICT & Computing",
    category: "ICT",
    color: "#2563eb",
    deanOrHod: "ICT & Computing Department",
    defaultExamBody: "KNEC / TVET CDACC",
    schoolKeywords: ["information communication", "ict", "computing"],
    courseKeywords: ["ict", "computer", "packages", "software", "graphic", "bbit", "cctv", "autocad", "archicad", "digital marketing", "networking", "web", "pc"],
    deptKeywords: ["ict", "computer", "computing", "software", "tech", "graphics"],
  },
  {
    id: "DEPT-BUS",
    code: "BUS",
    name: "3. School of Business Studies",
    shortName: "Business Studies",
    category: "Business",
    color: "#7c3aed",
    deanOrHod: "Business & Commerce Department",
    defaultExamBody: "KNEC / ICM",
    schoolKeywords: ["business studies", "bus"],
    courseKeywords: ["business", "supply chain", "procurement", "human resource", "hrm", "sales", "marketing", "project", "banking", "accounting packages", "quickbooks", "storekeeping", "credit"],
    deptKeywords: ["business", "commerce", "supply", "procurement", "marketing", "accounting"],
  },
  {
    id: "DEPT-PROF",
    code: "PROF",
    name: "4. School of Professional Studies (KASNEB / CHRP)",
    shortName: "Professional Studies",
    category: "Professional",
    color: "#d97706",
    deanOrHod: "Professional Examinations Department",
    defaultExamBody: "KASNEB / HRMPEB / KISEB",
    schoolKeywords: ["professional studies", "kasneb", "chrp", "prof"],
    courseKeywords: ["cpa", "atd", "cams", "cif", "ccp", "cisse", "chrp", "cpsp", "kasneb"],
    deptKeywords: ["kasneb", "professional", "finance", "accounts", "bursar", "chrp"],
  },
  {
    id: "DEPT-JRN",
    code: "JRN",
    name: "5. School of Journalism and Mass Media",
    shortName: "Journalism & Media",
    category: "Journalism",
    color: "#0284c7",
    deanOrHod: "Journalism & Broadcast Arts",
    defaultExamBody: "KNEC / Media Council",
    schoolKeywords: ["journalism", "mass media", "jrn"],
    courseKeywords: ["journalism", "mass media", "mass communication", "radio", "television", "broadcast", "film", "photography"],
    deptKeywords: ["journalism", "media", "broadcast"],
  },
  {
    id: "DEPT-LANG",
    code: "LANG",
    name: "6. School of Languages",
    shortName: "School of Languages",
    category: "Languages",
    color: "#10b981",
    deanOrHod: "Languages & Communication",
    defaultExamBody: "Goethe / Alliance / Internal",
    schoolKeywords: ["languages", "lang"],
    courseKeywords: ["german", "french", "english", "swahili", "italian", "arabic", "mandarin", "language", "ielts", "sign language"],
    deptKeywords: ["language", "german", "french", "english", "dean"],
  },
  {
    id: "DEPT-TECH",
    code: "TECH",
    name: "7. School of Technical Studies",
    shortName: "Technical Studies",
    category: "Technical",
    color: "#4f46e5",
    deanOrHod: "Technical & Engineering Studies",
    defaultExamBody: "KNEC / TVET CDACC",
    schoolKeywords: ["technical studies", "tech"],
    courseKeywords: ["electrical", "plumbing", "masonry", "carpentry", "welding", "motor vehicle", "automotive", "solar", "refrigeration", "artisan"],
    deptKeywords: ["technical", "engineering", "electrical", "plumbing", "workshop"],
  },
  {
    id: "DEPT-HOSP",
    code: "HOSP",
    name: "8. School of Hospitality & Institutional Management",
    shortName: "Hospitality & Tourism",
    category: "Hospitality",
    color: "#ea580c",
    deanOrHod: "Hospitality & Culinary Arts",
    defaultExamBody: "KNEC / NITA",
    schoolKeywords: ["hospitality", "institutional management", "hosp"],
    courseKeywords: ["hospitality", "food and beverage", "food & beverage", "catering", "housekeeping", "front office", "tour", "travel", "pastry", "culinary", "hotel"],
    deptKeywords: ["hospitality", "catering", "hotel", "kitchen", "tourism"],
  },
  {
    id: "DEPT-BTY",
    code: "BTY",
    name: "9. School of Beauty, Hairdressing and Personal Care",
    shortName: "Beauty & Cosmetology",
    category: "Beauty",
    color: "#db2777",
    deanOrHod: "Cosmetology & Personal Care",
    defaultExamBody: "NITA / TVET CDACC",
    schoolKeywords: ["beauty", "hairdressing", "personal care", "bty"],
    courseKeywords: ["beauty", "hairdressing", "cosmetology", "nail", "barbering", "makeup", "salon", "massage", "spa"],
    deptKeywords: ["beauty", "hair", "cosmetology", "salon"],
  },
  {
    id: "DEPT-ADM",
    code: "ADM",
    name: "10. School of Office Administration",
    shortName: "Office Administration",
    category: "Office",
    color: "#0891b2",
    deanOrHod: "Office Administration & Secretarial",
    defaultExamBody: "KNEC",
    schoolKeywords: ["office administration", "secretarial", "adm"],
    courseKeywords: ["secretarial", "office administration", "shorthand", "reception", "front desk", "records management"],
    deptKeywords: ["office", "secretarial", "reception", "administration"],
  },
  {
    id: "DEPT-INTL",
    code: "INTL",
    name: "11. International Courses (ABMA / ABE / ICM / ICDL)",
    shortName: "International Programs",
    category: "International",
    color: "#6366f1",
    deanOrHod: "International Certifications",
    defaultExamBody: "ABMA / ABE / ICM / ICDL",
    schoolKeywords: ["international", "abma", "abe", "icm", "icdl", "intl"],
    courseKeywords: ["abma", "abe", "icm", "icdl", "shipping", "international"],
    deptKeywords: ["international", "abma", "abe", "icm", "icdl", "principal"],
  },
];

function classifySchoolId(rawText: string | undefined, explicitIdPrefix?: string): string | null {
  const prefixUpper = (explicitIdPrefix || "").trim().toUpperCase();
  for (const bp of SCHOOL_BLUEPRINTS) {
    if (prefixUpper.startsWith(`${bp.code}-`)) return bp.id;
  }

  const text = (rawText || "").toLowerCase().trim();
  if (!text) return null;

  for (const bp of SCHOOL_BLUEPRINTS) {
    if (bp.schoolKeywords.some((kw) => text.includes(kw))) {
      return bp.id;
    }
  }
  for (const bp of SCHOOL_BLUEPRINTS) {
    if (bp.courseKeywords.some((kw) => text.includes(kw))) {
      return bp.id;
    }
  }
  return null;
}

export function getActiveAcademicTermSummary(terms: Term[] = []): {
  termLabel: string;
  progressLabel: string;
} {
  const activeTerm = terms.find((t) => t.isActive) || terms[0];
  if (!activeTerm) {
    return { termLabel: "Current Academic Semester", progressLabel: "Live Database Sync" };
  }
  const start = activeTerm.startDate ? new Date(activeTerm.startDate).getTime() : NaN;
  const end = activeTerm.endDate ? new Date(activeTerm.endDate).getTime() : NaN;
  if (!Number.isNaN(start) && !Number.isNaN(end) && end > start) {
    const now = Date.now();
    const totalWeeks = Math.max(1, Math.round((end - start) / (7 * 24 * 60 * 60 * 1000)));
    const elapsedMs = Math.min(Math.max(0, now - start), end - start);
    const currentWeek = Math.min(totalWeeks, Math.max(1, Math.ceil(elapsedMs / (7 * 24 * 60 * 60 * 1000)) || 1));
    const pct = Math.round((elapsedMs / (end - start)) * 100);
    return {
      termLabel: activeTerm.name,
      progressLabel: `Week ${currentWeek} of ${totalWeeks} (${pct}% Elapsed)`,
    };
  }
  return {
    termLabel: activeTerm.name,
    progressLabel: `${activeTerm.startDate || ""} – ${activeTerm.endDate || ""}`.trim() || "Live Schedule",
  };
}

/**
 * Computes realistic, live-synced metrics for each of Eastport's 11 Schools
 * directly from registered courses, syllabus subjects/units, enrolled students,
 * assigned staff, timetable entries, and recorded exam marks.
 */
export function buildLiveSchoolSummaries(params: {
  students: Student[];
  staff: Staff[];
  courses: EastportCourse[];
  subjects: Subject[];
  timetableEntries?: TimetableEntry[];
  examMarks?: ExamMark[];
  courseUnitsMap?: Record<string, any[]>;
}): LiveSchoolDepartmentSummary[] {
  const {
    students = [],
    staff = [],
    courses = [],
    subjects = [],
    timetableEntries = [],
    examMarks = [],
    courseUnitsMap = {},
  } = params;

  const deanStaff = staff.find(
    (st) =>
      st &&
      st.status !== "Inactive" &&
      st.status !== "Resigned" &&
      ((st.role || "").toLowerCase().includes("dean") ||
        (st.departmentId || "").toLowerCase().includes("academic"))
  );

  // Build quick course lookup by lowercase code or name
  const courseLookup = new Map<string, EastportCourse>();
  for (const c of courses) {
    if (!c) continue;
    if (c.id) courseLookup.set(c.id.toLowerCase(), c);
    if (c.code) courseLookup.set(c.code.toLowerCase(), c);
    if (c.name) courseLookup.set(c.name.toLowerCase(), c);
  }

  // Track student -> schoolId resolution once for both enrollment counts and exam mark attribution
  const studentSchoolById = new Map<string, string>();
  const studentCountByCourseName = new Map<string, number>();

  for (const st of students) {
    if (!st) continue;
    if ((st as any).canonicalBillingStudentId) continue;
    if (st.status === StudentStatus.TRANSFERRED || st.status === StudentStatus.INACTIVE) continue;

    const rawCourse = ((st as any).course || (st as any).courseName || st.classId || "").trim();
    const matchedCourse =
      (rawCourse ? courseLookup.get(rawCourse.toLowerCase()) : undefined) ||
      ((st as any).courseId ? courseLookup.get(String((st as any).courseId).toLowerCase()) : undefined);

    const schoolId =
      classifySchoolId(matchedCourse?.school || matchedCourse?.name || rawCourse, matchedCourse?.id) ||
      classifySchoolId(st.classId);

    if (schoolId) {
      studentSchoolById.set(st.id, schoolId);
    }

    if (rawCourse) {
      const k = rawCourse.toLowerCase();
      studentCountByCourseName.set(k, (studentCountByCourseName.get(k) || 0) + 1);
    }
  }

  const subjectSchoolById = new Map<string, string>();
  for (const sub of subjects) {
    if (!sub) continue;
    const sId = classifySchoolId(sub.schoolDepartment || sub.school || sub.name, sub.id);
    if (sId) subjectSchoolById.set(sub.id, sId);
  }

  return SCHOOL_BLUEPRINTS.map((bp) => {
    const schoolCourses = courses.filter(
      (c) => classifySchoolId(c.school || c.name, c.id) === bp.id
    );

    const schoolSubjects = subjects.filter(
      (sub) => subjectSchoolById.get(sub.id) === bp.id
    );

    // Count modular units attached in course_units store OR subject bank
    let attachedCustomUnits = 0;
    const customUnitLabels: string[] = [];
    for (const c of schoolCourses) {
      const attached = courseUnitsMap[c.id] || courseUnitsMap[c.code];
      if (Array.isArray(attached) && attached.length > 0) {
        attachedCustomUnits += attached.length;
        for (const u of attached) {
          if (customUnitLabels.length < 6 && u?.name) {
            customUnitLabels.push(`${u.code || c.code}: ${u.name}`);
          }
        }
      }
    }

    const activeUnitsCount = attachedCustomUnits > 0 ? attachedCustomUnits : schoolSubjects.length;
    const totalCurriculumHours = schoolSubjects.reduce((sum, sub) => sum + (Number(sub.hours) || 0), 0);

    const enrolledStudentsCount = Array.from(studentSchoolById.values()).filter((id) => id === bp.id).length;

    // Match live active staff members whose department, role, specializations, or units relate to this school
    const matchedFaculty = staff
      .filter((st) => {
        if (!st || !st.fullName) return false;
        const statusLower = String(st.status || "Active").toLowerCase();
        if (["resigned", "terminated", "inactive"].includes(statusLower)) return false;

        const deptLower = (st.departmentId || "").toLowerCase();
        const roleLower = (st.role || "").toLowerCase();
        const specsLower = Array.isArray(st.specializations) ? st.specializations.join(" ").toLowerCase() : "";
        const unitsLower = Array.isArray(st.assignedUnitCodes) ? st.assignedUnitCodes.join(" ").toLowerCase() : "";

        const inUnits = schoolSubjects.some(
          (sub) => unitsLower.includes(sub.id.toLowerCase()) || unitsLower.includes(sub.code.toLowerCase())
        );

        return (
          inUnits ||
          bp.deptKeywords.some((kw) => deptLower.includes(kw) || roleLower.includes(kw) || specsLower.includes(kw))
        );
      })
      .map((st) => st.fullName);

    const uniqueFaculty = Array.from(new Set(matchedFaculty));
    const leadLecturer =
      uniqueFaculty.length > 0
        ? uniqueFaculty.slice(0, 2).join(" / ")
        : deanStaff?.fullName || "HOD / Lecturer Unassigned";

    // Real exam body breakdown from courses in this school
    const examBodyCounts = new Map<string, number>();
    for (const c of schoolCourses) {
      if (!c.examBody) continue;
      const body = c.examBody.split("/")[0].trim();
      examBodyCounts.set(body, (examBodyCounts.get(body) || 0) + 1);
    }
    const topBodies = Array.from(examBodyCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([name]) => name);
    const examBody = topBodies.length > 0 ? topBodies.join(" / ") : bp.defaultExamBody;

    // Live timetable lessons for this school's subjects
    const subjectIdsSet = new Set(schoolSubjects.map((s) => s.id.toLowerCase()));
    const timetableLessonsCount = timetableEntries.filter(
      (entry) => entry && !entry.isDraft && entry.subjectId && subjectIdsSet.has(entry.subjectId.toLowerCase())
    ).length;

    // Live recorded exam marks for students or subjects in this school
    const matchingMarks = examMarks.filter(
      (m) =>
        m &&
        Number.isFinite(Number(m.marksObtained)) &&
        (studentSchoolById.get(m.studentId) === bp.id || subjectIdsSet.has(String(m.subjectId || "").toLowerCase()))
    );
    const assessedMarksCount = matchingMarks.length;
    const averageExamScore =
      assessedMarksCount > 0
        ? Math.round(matchingMarks.reduce((sum, m) => sum + Number(m.marksObtained || 0), 0) / assessedMarksCount)
        : null;

    // Top real courses in this school ordered by enrolled students first
    const topCourses = schoolCourses
      .map((c) => ({
        code: c.code,
        name: c.name,
        level: c.level,
        studentCount: studentCountByCourseName.get(c.name.toLowerCase()) || 0,
      }))
      .sort((a, b) => b.studentCount - a.studentCount || a.name.localeCompare(b.name))
      .slice(0, 5);

    const sampleUnits =
      customUnitLabels.length > 0
        ? customUnitLabels
        : schoolSubjects.length > 0
        ? schoolSubjects.slice(0, 6).map((sub) => `${sub.code}: ${sub.name}${sub.hours ? ` (${sub.hours}h)` : ""}`)
        : topCourses.map((c) => `${c.code}: ${c.name} (${c.level})`);

    const status: LiveSchoolDepartmentSummary["status"] =
      enrolledStudentsCount > 0 && timetableLessonsCount > 0
        ? "Active Intake"
        : enrolledStudentsCount > 0
        ? "Enrolled Cohort"
        : "Catalog Ready";

    return {
      id: bp.id,
      code: bp.code,
      name: bp.name,
      shortName: bp.shortName,
      category: bp.category,
      color: bp.color,
      examBody,
      leadLecturer,
      assignedStaffNames: uniqueFaculty,
      deanOrHod: bp.deanOrHod,
      status,
      activeCoursesCount: schoolCourses.length,
      activeUnitsCount,
      enrolledStudentsCount,
      totalCurriculumHours,
      timetableLessonsCount,
      assessedMarksCount,
      averageExamScore,
      topCourses,
      sampleUnits,
      schoolKey: bp.id,
    };
  });
}
