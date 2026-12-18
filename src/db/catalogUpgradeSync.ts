import {
  ADDITIONAL_OFFICIAL_FEE_COURSES,
  applyOfficialFeeScheduleToCourse,
  resolveCourseApprovedFeeInfo,
  syncCoursesWithOfficialFeeSchedule
} from "../data/officialFeeStructureSchedule";
import type { EastportCourse } from "../types";

export const CATALOG_FEE_RELEASE_VERSION = "2026.12.19-official-fees-apply-v1";

const SUBJECT_FEE_UPDATES: Record<string, { courseFeeAmount: number; curriculumType?: string }> = {
  "HLTH-CNA": { courseFeeAmount: 66000 },
  "HLTH-PHLEB": { courseFeeAmount: 20000 },
  "SPEC-COMP": { courseFeeAmount: 3000, curriculumType: "EITC" },
  "ICT-DIGI": { courseFeeAmount: 10000, curriculumType: "EITC" },
  "ICT-PKG": { courseFeeAmount: 10000, curriculumType: "EITC" },
  "PROF-ATD": { courseFeeAmount: 20000 },
  "PROF-CAMS": { courseFeeAmount: 16000 },
  "PROF-CHRP": { courseFeeAmount: 30000 },
  "LANG-GER": { courseFeeAmount: 25000 },
  "LANG-FRE": { courseFeeAmount: 20000 },
  "LANG-IELTS": { courseFeeAmount: 10000 }
};

/**
 * Safely reconciles reference catalog & fee stores inside `storesMap` when a new code release ships,
 * updating courses, classes, subjects, and canonical fee structures while preserving custom items
 * and strictly leaving live student, billing, receipt, staff, user, and graduation records untouched.
 */
export function applyCatalogAndFeeChangesToStores(storesMap: Map<string, any>): {
  applied: boolean;
  changedKeys: string[];
  version: string;
} {
  const allowPopulate = String(process.env.ALLOW_DB_POPULATE_ON_CHANGES || "true").toLowerCase() !== "false";
  if (!allowPopulate) {
    return { applied: false, changedKeys: [], version: CATALOG_FEE_RELEASE_VERSION };
  }

  const currentVersion = storesMap.get("catalog_sync_version");
  if (currentVersion === CATALOG_FEE_RELEASE_VERSION) {
    return { applied: false, changedKeys: [], version: CATALOG_FEE_RELEASE_VERSION };
  }

  const changedKeys: string[] = [];

  // 1. Update / populate courses & eastport_courses if present (or leave client default if never overridden)
  const existingCourses = storesMap.get("courses");
  if (Array.isArray(existingCourses) && existingCourses.length > 0) {
    const syncedCourses = syncCoursesWithOfficialFeeSchedule(existingCourses as EastportCourse[]);
    storesMap.set("courses", syncedCourses);
    changedKeys.push("courses");

    if (storesMap.has("eastport_courses")) {
      storesMap.set("eastport_courses", syncedCourses);
      changedKeys.push("eastport_courses");
    }
  } else {
    const existingEastportCourses = storesMap.get("eastport_courses");
    if (Array.isArray(existingEastportCourses) && existingEastportCourses.length > 0) {
      const syncedCourses = syncCoursesWithOfficialFeeSchedule(existingEastportCourses as EastportCourse[]);
      storesMap.set("eastport_courses", syncedCourses);
      changedKeys.push("eastport_courses");
    }
  }

  // 2. Update / populate classes (preserving any custom classes while updating fees & adding new official courses)
  const existingClasses = storesMap.get("classes");
  if (Array.isArray(existingClasses) && existingClasses.length > 0) {
    const updatedClasses = existingClasses.map((cls: any) => {
      if (!cls || !cls.id) return cls;
      const synced = applyOfficialFeeScheduleToCourse({
        id: cls.id,
        code: cls.code || cls.id,
        name: cls.name || cls.id,
        school: cls.school || "",
        level: cls.level || "Diploma",
        duration: cls.duration || "8 Terms",
        examBody: cls.examBody || "KNEC / CDACC",
        kcsePrerequisite: cls.kcsePrerequisite || "KCSE C- & Above",
        tuitionFee: Number(cls.tuitionFee) || 20000
      });
      return {
        ...cls,
        name: synced.name,
        duration: synced.duration,
        examBody: synced.examBody,
        tuitionFee: synced.tuitionFee
      };
    });
    const classIds = new Set(updatedClasses.map((c: any) => String(c?.id || "").toUpperCase()));
    for (const extra of ADDITIONAL_OFFICIAL_FEE_COURSES) {
      if (!classIds.has(extra.id.toUpperCase())) {
        updatedClasses.push({
          id: extra.id,
          name: extra.name,
          code: extra.code,
          school: extra.school,
          level: extra.level,
          duration: extra.duration,
          examBody: extra.examBody,
          tuitionFee: extra.tuitionFee,
          academicYearId: "2026"
        });
      }
    }
    storesMap.set("classes", updatedClasses);
    changedKeys.push("classes");
  }

  // 3. Update canonical subjects fee overrides
  const existingSubjects = storesMap.get("subjects");
  if (Array.isArray(existingSubjects) && existingSubjects.length > 0) {
    const updatedSubjects = existingSubjects.map((sub: any) => {
      const patch = sub?.id ? SUBJECT_FEE_UPDATES[sub.id] : undefined;
      if (!patch) return sub;
      return {
        ...sub,
        courseFeeAmount: patch.courseFeeAmount,
        ...(patch.curriculumType ? { curriculumType: patch.curriculumType } : {}),
        ...(sub.id === "SPEC-COMP" || sub.id === "HLTH-CNA" ? { hasSpecialOffer: false } : {})
      };
    });
    storesMap.set("subjects", updatedSubjects);
    changedKeys.push("subjects");
  }

  // 4. Update existing fee_structures tuition voteheads & totals safely (preserving custom voteheads)
  const existingFeeStructures = storesMap.get("fee_structures");
  if (Array.isArray(existingFeeStructures) && existingFeeStructures.length > 0) {
    const courseList: EastportCourse[] = Array.isArray(storesMap.get("courses"))
      ? (storesMap.get("courses") as EastportCourse[])
      : ADDITIONAL_OFFICIAL_FEE_COURSES;
    const courseById = new Map<string, EastportCourse>();
    for (const c of courseList) {
      if (c?.id) courseById.set(c.id.toUpperCase(), c);
    }

    const updatedFeeStructures = existingFeeStructures.map((fs: any) => {
      if (!fs) return fs;
      const cid = String(fs.courseId || fs.classId || "").toUpperCase();
      const matchedCourse =
        courseById.get(cid) ||
        applyOfficialFeeScheduleToCourse({
          id: cid || fs.id || "GEN",
          code: fs.courseCode || fs.code || "GEN",
          name: fs.title || "Programme",
          school: fs.facultyDepartment || "",
          level: fs.level || "Diploma",
          duration: fs.durationTerms || "8 Terms",
          examBody: fs.examBody || "KNEC / CDACC",
          kcsePrerequisite: fs.entryRequirement || "KCSE C- & Above",
          tuitionFee: 20000
        });
      const feeInfo = resolveCourseApprovedFeeInfo(matchedCourse);
      const tuiRate = feeInfo.perTermTuition;

      if (!Array.isArray(fs.voteheadItems) || fs.voteheadItems.length === 0) {
        return {
          ...fs,
          perSubjectRate: feeInfo.perSubjectRate,
          examBody: matchedCourse.examBody || fs.examBody
        };
      }

      const nextVoteheads = fs.voteheadItems.map((vh: any) => {
        if (!vh || vh.voteheadCode !== "TUI") return vh;
        const hasT2 = Number(vh.term2Amount || 0) > 0;
        const hasT3 = Number(vh.term3Amount || 0) > 0;
        const t1 = tuiRate;
        const t2 = hasT2 ? tuiRate : 0;
        const t3 = hasT3 ? tuiRate : 0;
        return {
          ...vh,
          term1Amount: t1,
          term2Amount: t2,
          term3Amount: t3,
          totalAnnualAmount: t1 + t2 + t3
        };
      });

      const term1Total = nextVoteheads.reduce((s: number, v: any) => s + (Number(v.term1Amount) || 0), 0);
      const term2Total = nextVoteheads.reduce((s: number, v: any) => s + (Number(v.term2Amount) || 0), 0);
      const term3Total = nextVoteheads.reduce((s: number, v: any) => s + (Number(v.term3Amount) || 0), 0);
      const totalAmount = nextVoteheads.reduce((s: number, v: any) => s + (Number(v.totalAnnualAmount) || 0), 0);

      return {
        ...fs,
        examBody: matchedCourse.examBody || fs.examBody,
        perSubjectRate: feeInfo.perSubjectRate,
        voteheadItems: nextVoteheads,
        term1Total,
        term2Total,
        term3Total,
        totalAmount,
        lastUpdated: new Date().toISOString()
      };
    });

    storesMap.set("fee_structures", updatedFeeStructures);
    changedKeys.push("fee_structures");
  }

  // 5. Ensure inquiry / lead pipeline collections exist cleanly without altering existing entries
  if (!storesMap.has("inquiries")) {
    storesMap.set("inquiries", []);
    changedKeys.push("inquiries");
  }
  if (!storesMap.has("leads")) {
    storesMap.set("leads", []);
    changedKeys.push("leads");
  }

  storesMap.set("catalog_sync_version", CATALOG_FEE_RELEASE_VERSION);
  changedKeys.push("catalog_sync_version");

  return {
    applied: true,
    changedKeys,
    version: CATALOG_FEE_RELEASE_VERSION
  };
}
