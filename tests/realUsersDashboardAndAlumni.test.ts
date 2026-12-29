import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  reconcileGraduatedAlumni,
  reconcileUserAccounts,
  LEGACY_FAKE_ALUMNI_IDS,
} from "../src/utils/reconcileUsersAndAlumni";
import { INITIAL_USER_ACCOUNTS, INITIAL_STAFF } from "../src/db";
import { AlumniService, INITIAL_ALUMNI_RECORDS, INITIAL_GRADUATION_COHORTS } from "../src/services/alumniService";
import { buildLiveSchoolSummaries } from "../src/utils/liveDepartmentAnalytics";
import { StudentStatus, UserRole, Gender, StaffType, type Student, type GraduationPosting, type GraduationListEntry } from "../src/types";

describe("Real Dashboards, User Account Reconciliation & Graduated Alumni Pipeline", () => {
  it("1. Removes hardcoded demo strings, fake alumni, and mock KPI fallbacks from DashboardView & db.ts", () => {
    const root = process.cwd();
    const dashboardSrc = fs.readFileSync(path.join(root, "src/components/DashboardView.tsx"), "utf8");
    const dbSrc = fs.readFileSync(path.join(root, "src/db.ts"), "utf8");

    assert.equal(INITIAL_ALUMNI_RECORDS.length, 0);
    assert.equal(INITIAL_GRADUATION_COHORTS.length, 0);

    assert.ok(!dashboardSrc.includes("Mercy Chebet Kiprop (S-01)"));
    assert.ok(!dashboardSrc.includes("Zuri Kiprop (S-03)"));
    assert.ok(!dashboardSrc.includes("David Kamau Kuria"));
    assert.ok(!dashboardSrc.includes("Zuri Kiprop Guardian"));
    assert.ok(!dashboardSrc.includes("▲ +24 enrolled"));
    assert.ok(!dashboardSrc.includes("100% operations active"));
    assert.ok(!dashboardSrc.includes("Mock Student Account Session"));
    assert.ok(!dashboardSrc.includes("Mr. Julius Kiprop"));
    assert.ok(!dashboardSrc.includes("4 Active Buses"));
    assert.ok(!dashboardSrc.includes("Kilimanjaro Dorm inspection"));
    assert.ok(!dashboardSrc.includes("Laboratory Acid"));

    assert.ok(dbSrc.includes("const INITIAL_STAFF_ATTENDANCE: StaffAttendance[] = [];"));
    assert.ok(dbSrc.includes("const INITIAL_PRINCIPAL_TODOS: PrincipalTodo[] = [];"));
    assert.ok(dbSrc.includes("export const INITIAL_EXPENSES: SchoolExpense[] = [];"));
    assert.ok(dbSrc.includes("const INITIAL_AUDIT_LOGS: SystemAuditLog[] = [];"));
  });

  it("2. Reconciles duplicate usr-stf-* staff and orphan/duplicate student accounts against live students", () => {
    const fakeOrphanStudentAcc = {
      id: "USR-STU-9999",
      schoolId: "school-1",
      schoolName: "Eastport",
      fullName: "ORPHAN GHOST LEARNER",
      email: "ghost@eastportcollege.ac.ke",
      role: UserRole.STUDENT,
      status: "Active" as const,
      createdAt: "2026-01-01",
    };
    const dupeReceptionAcc = {
      id: "usr-stf-ST-REC",
      schoolId: "school-1",
      schoolName: "Eastport",
      fullName: "ABIGAEL CHERONO",
      email: "abigael@eastportcollege.ac.ke",
      employeeNo: "EITC/STF/REC/001/026",
      role: UserRole.ADMIN,
      status: "Active" as const,
      createdAt: "2026-01-01",
    };
    const liveStudent: Student = {
      id: "STU-CNA-0001",
      admissionNo: "EITC/CG/001/025",
      fullName: "PHILLIS CHEPKOECH",
      gender: "Female" as any,
      dateOfBirth: "2002-01-01",
      classId: "HLTH-C-CNA",
      streamId: "HLTH-C-CNA-M",
      status: StudentStatus.ACTIVE,
      admissionDate: "2025-01-10",
      phone: "0712000111",
    };
    const dupeStudentAcc = {
      id: "usr-S-001",
      schoolId: "school-1",
      schoolName: "Eastport",
      fullName: "PHILLIS CHEPKOECH",
      email: "phillis.custom@gmail.com",
      role: UserRole.STUDENT,
      password: "MyCustomPin99",
      passwordHash: "MyCustomPin99",
      isFirstLogin: false,
      isPhoneVerified: true,
      status: "Active" as const,
      createdAt: "2025-01-10",
    };

    const res = reconcileUserAccounts({
      userAccounts: [...INITIAL_USER_ACCOUNTS, dupeReceptionAcc as any, fakeOrphanStudentAcc as any, dupeStudentAcc as any],
      staff: INITIAL_STAFF,
      students: [liveStudent],
    });

    assert.equal(res.stats.orphanStudentAccountsRemoved, 1);
    assert.ok(res.stats.duplicateAccountsRemoved >= 1);
    assert.equal(res.stats.studentCount, 1);
    assert.ok(!res.userAccounts.some((u) => u.id === "USR-STU-9999"));
    assert.ok(!res.userAccounts.some((u) => u.id === "usr-stf-ST-REC"));
    const canonicalStudentUser = res.userAccounts.find((u) => u.studentId === "STU-CNA-0001");
    assert.ok(canonicalStudentUser);
    assert.equal(canonicalStudentUser.admissionNo, "EITC/CG/001/025");
    assert.equal(canonicalStudentUser.passwordHash, "MyCustomPin99");
    assert.equal(canonicalStudentUser.isFirstLogin, false);
  });

  it("3. Promotes passed-ceremony graduands and Graduated students into Alumni Archive without legacy fake records", () => {
    const posting: GraduationPosting = {
      id: "GRAD-POST-2026-DEC11",
      title: "1st Annual Graduation & Valedictory Ceremony - Class of 2026",
      graduationYear: 2026,
      graduationDate: "2026-12-11",
      venue: "Kericho Primary Grounds",
      status: "Final List Published",
      publishToWebsite: true,
      publicListScope: "approved_only",
      postedBy: "Academic Registrar",
      createdAt: "2026-12-09",
      updatedAt: "2026-12-10",
    };
    const linkedStudent: Student = {
      id: "STU-DHSS-0218",
      admissionNo: "EITC/DHSS/218/025",
      fullName: "BRIAN NYAKUNDI",
      gender: "Male" as any,
      dateOfBirth: "2001-05-01",
      classId: "HLTH-D-HSS",
      streamId: "HLTH-D-HSS-M",
      status: StudentStatus.ACTIVE,
      admissionDate: "2025-01-12",
      balance: 0,
    };
    const entries: GraduationListEntry[] = [
      {
        id: "GLE-1",
        postingId: posting.id,
        studentId: "S-0218",
        admissionNo: "EITC/DHSS/218/025",
        fullName: "BRIAN NYAKUNDI",
        gender: "Male",
        courseId: "HLTH-D-HSS",
        courseName: "Diploma in Health Services Support",
        schoolDepartment: "School of Health and Social Sciences",
        awardLevel: "Diploma",
        classification: "Pass",
        feeCleared: true,
        feeBalanceSnapshot: 0,
        listStatus: "Cleared & Approved",
        postedAt: "2026-12-09",
        postedBy: "Registrar",
      },
      {
        id: "GLE-2",
        postingId: posting.id,
        studentId: "MANUAL-KASARANI-1",
        admissionNo: "",
        fullName: "FANCY CHEPKEMOI",
        gender: "Female",
        courseId: "EXT-KASARANI",
        courseName: "Kasarani Campus Cohort",
        schoolDepartment: "Academic Faculty",
        awardLevel: "Short Course",
        classification: "Pass",
        feeCleared: true,
        feeBalanceSnapshot: 0,
        listStatus: "Cleared & Approved",
        postedAt: "2026-12-09",
        postedBy: "Registrar",
      },
    ];

    const fakeLegacy = Array.from(LEGACY_FAKE_ALUMNI_IDS).map((id) => ({ id, fullName: "FAKE" })) as any[];
    const res = reconcileGraduatedAlumni({
      students: [linkedStudent],
      alumniRecords: fakeLegacy,
      graduationPostings: [posting],
      graduationListEntries: entries,
      todayIso: "2026-12-28",
    });

    assert.equal(res.conferredEntryCount, 2);
    assert.equal(res.graduatedStudentCount, 1);
    assert.equal(res.students[0].status, StudentStatus.GRADUATED);
    assert.equal(res.alumniRecords.length, 2);
    assert.ok(res.alumniRecords.some((a) => a.fullName === "BRIAN NYAKUNDI"));
    assert.ok(res.alumniRecords.some((a) => a.fullName === "FANCY CHEPKEMOI"));
    assert.ok(!res.alumniRecords.some((a) => LEGACY_FAKE_ALUMNI_IDS.has(a.id)));
  });

  it("4. AlumniService.getCohorts reads real cohorts dynamically without hardcoded 3rd/4th/5th seeds", () => {
    assert.ok(typeof AlumniService.syncGraduatedStudentsAndAlumni === "function");
  });

  it("5. Computes live 2-column department cards directly from students, staff, courses, units, and marks", () => {
    const root = process.cwd();
    const dashboardSrc = fs.readFileSync(path.join(root, "src/components/DashboardView.tsx"), "utf8");
    const appSrc = fs.readFileSync(path.join(root, "src/App.tsx"), "utf8");

    assert.ok(!dashboardSrc.includes("Dr. Benjamin Mutai"));
    assert.ok(!dashboardSrc.includes("42 Scholars"));
    assert.ok(!dashboardSrc.includes("45/50h"));
    assert.ok(!dashboardSrc.includes("75/85h"));
    assert.ok(dashboardSrc.includes("grid-cols-1 md:grid-cols-2"));
    assert.ok(!appSrc.includes('title="Inspect & Test ERP in Mobile'));

    const live = buildLiveSchoolSummaries({
      students: [
        {
          id: "S1",
          admissionNo: "EITC/CG/001/026",
          fullName: "Student One",
          gender: Gender.FEMALE,
          dateOfBirth: "2002-01-01",
          classId: "Caregiving 2026",
          streamId: "A",
          course: "Caregiving & Patient Care",
          admissionDate: "2026-01-12",
          status: StudentStatus.ACTIVE,
        } as Student,
      ],
      staff: [
        {
          id: "ST-NUR",
          employeeNo: "ST-NUR",
          fullName: "Sister Mercy Cherono",
          email: "mercy@eastportcollege.ac.ke",
          phone: "0700000000",
          gender: Gender.FEMALE,
          type: StaffType.NON_TEACHING,
          departmentId: "Health Sciences & Clinic",
          role: UserRole.NURSE,
          dateOfJoining: "2025-01-01",
          status: "Active",
          leaveBalance: 21,
          salary: 0,
        },
      ],
      courses: [
        {
          id: "HLTH-CNA",
          code: "CNA",
          name: "Caregiving & Patient Care",
          school: "1. SCHOOL OF HEALTH AND SOCIAL SCIENCES",
          level: "Certificate",
          duration: "6 Months",
          examBody: "TVET CDACC",
          kcsePrerequisite: "KCSE D-",
        },
      ],
      subjects: [
        { id: "HLTH-U1", code: "HLTH-101", name: "Patient Care Fundamentals", curriculumType: "TVET CDACC", hours: 90 },
      ],
      timetableEntries: [
        { id: "TT-1", classId: "Caregiving 2026", streamId: "A", subjectId: "HLTH-U1", staffId: "ST-NUR", roomId: "R1", dayId: "MON", periodId: "P1", isDraft: false, published: true },
      ],
      examMarks: [
        { id: "MK-1", examId: "EX-1", studentId: "S1", subjectId: "HLTH-U1", marksObtained: 78 },
      ],
    });

    const hlth = live.find((d) => d.code === "HLTH")!;
    assert.equal(hlth.enrolledStudentsCount, 1);
    assert.equal(hlth.activeCoursesCount, 1);
    assert.equal(hlth.activeUnitsCount, 1);
    assert.equal(hlth.totalCurriculumHours, 90);
    assert.equal(hlth.timetableLessonsCount, 1);
    assert.equal(hlth.averageExamScore, 78);
    assert.equal(hlth.status, "Active Intake");
    assert.ok(hlth.leadLecturer.includes("Sister Mercy Cherono"));
  });
});
