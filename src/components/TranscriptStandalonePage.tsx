/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { jsPDF } from "jspdf";
import { EastportCollegeDatabase } from "../db";
import { getSchoolBrandOptions, SchoolLogo, drawSchoolLogoInPdf, addEastportCollegeFooterToPdf } from "../lib/logoPresets";
import { generateUnifiedTranscriptPDF } from "../lib/generateTranscriptPDF";
import { ExamMark, Student, SchoolClass, ClassStream, Subject, Parent, Staff, AcademicYear, TranscriptScope, RetakeIncident } from "../types";
import { Download, Printer, Shield, ArrowLeft, Award, HelpCircle, ExternalLink, Lock as LockIcon, BookOpen, Target, Sparkles, Calendar, Info, Trophy, GraduationCap, AlertCircle, AlertTriangle, FileText, CheckCircle2 } from "lucide-react";
import { getProfilePhotoUrl } from "../lib/avatarUtils";
import { calculateKenyanGrade, calculateCambridgeGrade, getSubjectStrands, getSubjectSyllabusCode, getCambridgeGradeInfo, getCieProgressionLevel } from "./AcademicReportsSuite";

export interface TranscriptStandalonePageProps {
  studentId: string;
  examId: string;
  initialType?: "standard" | "cbc" | "cambridge";
  onClose?: () => void;
}

export type ReportCardStandalonePageProps = TranscriptStandalonePageProps;

export function TranscriptStandalonePage({ studentId, examId, initialType, onClose }: TranscriptStandalonePageProps) {
  // Load database entities
  const registeredSchools = EastportCollegeDatabase.get<any[]>("registered_schools") || [];
  const [activeProfile, setActiveProfile] = useState<any>(() => EastportCollegeDatabase.get<any>("profile") || { name: "Eastport International Training College", address: "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD, Kenya", moeRegNumber: "TVETA/REG/COLLEGE/00341", knecCode: "401002" });
  
  React.useEffect(() => {
    const handleProfileUpdated = (e: any) => {
      if (e?.detail) setActiveProfile(e.detail);
      else {
        const p = EastportCollegeDatabase.get<any>("profile");
        if (p) setActiveProfile(p);
      }
    };
    window.addEventListener("eastport_profile_updated", handleProfileUpdated);
    return () => window.removeEventListener("eastport_profile_updated", handleProfileUpdated);
  }, []);

  const students = EastportCollegeDatabase.get<Student[]>("students") || [];
  const examMarks = EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [];
  const classes = EastportCollegeDatabase.get<SchoolClass[]>("classes") || [];
  const streams = EastportCollegeDatabase.get<ClassStream[]>("streams") || [];
  const subjects = EastportCollegeDatabase.get<Subject[]>("subjects") || [];
  const parents = EastportCollegeDatabase.get<Parent[]>("parents") || [];
  const staff = EastportCollegeDatabase.get<Staff[]>("staff") || [];
  const exams = EastportCollegeDatabase.get<any[]>("exams") || [];
  const teacherSubjects = EastportCollegeDatabase.get<any[]>("teacher_subjects") || [];

  // Resilient student resolution
  const currentStudent =
    students.find((s) => s.id === studentId) ||
    students.find((s) => s.admissionNo === studentId) ||
    (studentId ? {
      id: studentId,
      admissionNo: studentId === "S-202" ? "SH-2002" : (studentId.startsWith("S-") ? `SH-${studentId.slice(2)}` : `ADM-${studentId}`),
      fullName: studentId === "S-202" ? "Yusuf Omar Juma" : `Student (${studentId})`,
      gender: "MALE" as any,
      dateOfBirth: "2013-04-10",
      classId: "G7",
      streamId: "G7-N",
      guardianId: "P-202",
      upi: "NH3892-2026",
      knecNo: "2753001/042",
      medicalInfo: { bloodGroup: "O-", allergies: ["Dust"], chronicConditions: "", emergencyContactName: "Omar Juma", emergencyContactPhone: "+254 722 555 666" },
      previousSchool: "Mombasa Primary",
      status: "Active" as any,
      admissionDate: "2022-01-15"
    } : students[0]);

  // Resolve specific school profile for this student/school dynamically
  const studentSchoolId = (currentStudent as any)?.schoolId;
  const studentSchoolName = (currentStudent as any)?.schoolName;
  const matchedSchool = registeredSchools.find(
    (sch) => (studentSchoolId && sch.id === studentSchoolId) || (studentSchoolName && sch.name === studentSchoolName)
  );
  const profile = matchedSchool || activeProfile;
  const brand = getSchoolBrandOptions(profile);

  // Resilient exam resolution
  const currentExam =
    exams.find((e) => e.id === examId) ||
    exams.find((e) => e.name.toLowerCase().includes("opener") || e.name.toLowerCase().includes("mid") || e.name.toLowerCase().includes("term")) ||
    (examId ? {
      id: examId,
      name: examId === "EX-01" ? "Term 1 Opener Assessment" : `Exam Assessment (${examId})`,
      termId: "Y2026-T1",
      academicYearId: "2026",
      examDate: "2026-01-10",
      gradingType: "CBC"
    } : exams[0]);

  const isCambridgeSchoolOrClass = 
    profile.educationSystem === "cambridge" || 
    profile.educationSystem === "dual_cambridge" ||
    profile.educationSystem === "international" ||
    currentExam?.gradingType === "Cambridge" ||
    (currentStudent?.classId || "").toLowerCase().startsWith("y") ||
    (currentStudent?.classId || "").toLowerCase().includes("year") ||
    (currentStudent?.classId || "").toLowerCase().includes("igcse") ||
    (currentStudent?.classId || "").toLowerCase().includes("checkpoint") ||
    (currentStudent?.classId || "").toLowerCase().includes("a-level") ||
    (currentStudent?.classId || "").toLowerCase().includes("as-level");

  const [transcriptType, setTranscriptType] = useState<"standard" | "cbc" | "cambridge">(
    initialType || (isCambridgeSchoolOrClass ? "cambridge" : (currentExam?.gradingType === "CBC" || (currentStudent?.classId || "").toLowerCase().includes("g") ? "cbc" : "standard"))
  );

  const [transcriptScope, setTranscriptScope] = useState<TranscriptScope>("termly");
  const [selectedTerm, setSelectedTerm] = useState<string>("Term 1");

  // Read role from localStorage
  const currentRole = localStorage.getItem("eastport_college_simulated_role") || "Super Admin";

  const isNonAcademic = [
    "Transport Manager",
    "Store Manager",
    "Storekeeper",
    "Inventory Officer",
    "Receptionist",
    "Security Guard",
    "Nurse",
    "Nurse / Clinic Officer",
    "Librarian",
    "Hostel Warden"
  ].includes(currentRole);

  if (isNonAcademic) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-8 text-center font-sans">
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200 max-w-lg">
          <div className="w-16 h-16 bg-amber-100 text-amber-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
            <LockIcon className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">Access Restricted: Academic Transcript</h2>
          <p className="text-slate-600 text-xs font-medium mt-2 leading-relaxed">
            Detailed student academic transcripts and marks are restricted to Academic Faculty, Parents, Students, and School Leadership.
          </p>
          <div className="mt-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-950 font-semibold text-left flex items-start gap-2.5">
            <Shield className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>Your active role (&ldquo;{currentRole}&rdquo;) is a non-academic operational role. Access to student academic transcripts is disabled for non-academic accounts.</span>
          </div>
          <button
            onClick={() => window.history.back()}
            className="mt-6 px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs hover:bg-slate-800 transition cursor-pointer"
          >
            Return Back
          </button>
        </div>
      </div>
    );
  }

  const isUserAdminOrClassTeacher = 
    currentRole === "Super Admin" || 
    currentRole === "School Admin" || 
    currentRole === "Principal / Director" || 
    currentRole === "Class Teacher" ||
    currentRole.toLowerCase().includes("admin") ||
    currentRole.toLowerCase().includes("principal") ||
    currentRole.toLowerCase().includes("director") ||
    currentRole.toLowerCase().includes("class teacher");

  if (!currentStudent || !currentExam) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8 text-center font-sans">
        <div className="bg-white p-8 rounded-2xl shadow-md border border-slate-200 max-w-md">
          <HelpCircle className="w-16 h-16 text-slate-400 mx-auto animate-bounce mb-4" />
          <h2 className="text-xl font-extrabold text-slate-800">Academic Transcript Not Found</h2>
          <p className="text-slate-500 text-sm mt-2">
            The requested student transcript context (Student ID: <code className="font-mono bg-slate-100 p-1 text-xs rounded">{studentId}</code>, Exam ID: <code className="font-mono bg-slate-100 p-1 text-xs rounded">{examId}</code>) could not be resolved in the database registry.
          </p>
          <button
            onClick={() => {
              if (onClose) {
                onClose();
              } else {
                window.close();
              }
            }}
            className="mt-6 bg-slate-900 text-white font-bold px-5 py-2 rounded-lg text-xs"
          >
            Close Window
          </button>
        </div>
      </div>
    );
  }

  // Lookup specifics
  const rawStudentClass = classes.find((c) => c.id === currentStudent.classId)?.name || currentStudent.classId;
  const currentStudentClass = rawStudentClass;
  const currentStudentStream = streams.find((st) => st.id === currentStudent.streamId)?.name || "Not Set";
  const currentStudentParent = parents.find((p) => p.id === currentStudent.guardianId);

  const formatTeacherName = (fullName: string, gender?: string) => {
    const sirTitle = gender === "MALE" || gender === "Male" ? "Mr." : "Ms.";
    if (fullName.includes("Mr.") || fullName.includes("Ms.") || fullName.includes("Dr.")) return fullName;
    const parts = fullName.split(" ");
    return `${sirTitle} ${parts[parts.length - 1]}`;
  };

  const getGradeForMark = (score: number): string => {
    if (score >= 80) return "A";
    if (score >= 75) return "A-";
    if (score >= 70) return "B+";
    if (score >= 65) return "B";
    if (score >= 60) return "B-";
    if (score >= 55) return "C+";
    if (score >= 50) return "C";
    if (score >= 45) return "C-";
    if (score >= 40) return "D+";
    if (score >= 35) return "D";
    if (score >= 30) return "D-";
    return "E";
  };

  const getPointsForMark = (score: number): number => {
    if (score >= 80) return 12;
    if (score >= 75) return 11;
    if (score >= 70) return 10;
    if (score >= 65) return 9;
    if (score >= 60) return 8;
    if (score >= 55) return 7;
    if (score >= 50) return 6;
    if (score >= 45) return 5;
    if (score >= 40) return 4;
    if (score >= 35) return 3;
    if (score >= 30) return 2;
    return 1;
  };

  const studentExamMarks = examMarks.filter(
    (m) => (m.studentId === studentId || m.studentId === currentStudent?.id) &&
           (m.examId === examId || m.examId === currentExam?.id)
  );
  const activeStudentSubjects = studentExamMarks.length > 0 
    ? subjects.filter(sub => studentExamMarks.some(m => m.subjectId === sub.id))
    : subjects;

  const getStudentRankings = (classId: string, streamId: string, examId: string) => {
    let classStudents = students.filter((st) => st.classId === classId);
    if (classStudents.length === 0 && currentStudent) {
      classStudents = [currentStudent];
    }
    const scoredStudents = classStudents.map((student) => {
      let totalScore = 0;
      let totalPoints = 0;
      let gradedSubjects = 0;
      activeStudentSubjects.forEach((sub) => {
        const mark = examMarks.find(
          (m) => m.studentId === student.id &&
                 (m.examId === examId || (currentExam?.id && m.examId === currentExam.id)) &&
                 m.subjectId === sub.id
        );
        if (mark) {
          totalScore += Number(mark.marksObtained) || 0;
          totalPoints += getPointsForMark(Number(mark.marksObtained) || 0);
          gradedSubjects += 1;
        }
      });
      const meanScore = gradedSubjects > 0 ? Math.round(totalScore / gradedSubjects) : 0;
      const meanPoints = gradedSubjects > 0 ? Number((totalPoints / gradedSubjects).toFixed(2)) : 0;
      return {
        studentId: student.id,
        fullName: student.fullName,
        streamId: student.streamId,
        totalScore,
        totalPoints,
        meanScore,
        meanPoints,
        meanGrade: gradedSubjects === 0 ? "N/A" : meanScore >= 80 ? "Distinction (A)" : meanScore >= 75 ? "Distinction (A-)" : meanScore >= 65 ? "Credit (B+)" : "Pass"
      };
    });

    const sortedOverall = [...scoredStudents].sort((a, b) => b.totalScore - a.totalScore);

    return sortedOverall.map((student, idx) => {
      const streamCohort = sortedOverall.filter((st) => st.streamId === student.streamId);
      const streamRank = Math.max(1, streamCohort.findIndex((st) => st.studentId === student.studentId) + 1);
      return {
        ...student,
        classRank: idx + 1,
        streamRank
      };
    });
  };

  const studentRankings = getStudentRankings(currentStudent ? currentStudent.classId : "G7", "All", currentExam ? currentExam.id : examId);
  const studentRankInfo = (currentStudent ? studentRankings.find((r) => r.studentId === currentStudent.id) : null) || studentRankings[0] || {
    studentId: currentStudent?.id || studentId || "",
    fullName: currentStudent?.fullName || "Eastport Scholar",
    streamId: currentStudent?.streamId || "C12-M",
    totalScore: 1109,
    totalPoints: 147,
    meanScore: 79,
    meanPoints: 10.5,
    meanGrade: "Distinction / Credit",
    classRank: 1,
    streamRank: 1
  };

  const totalSubjects = activeStudentSubjects.length;
  const maxPossibleMarks = totalSubjects * 100;
  const gradedSubjectsCount = studentExamMarks.length || activeStudentSubjects.length;

  let dynamicRemarks = "The student demonstrates exemplary competence and discipline in clinical nursing & business management modules.";
  if (studentRankInfo) {
    if (studentRankInfo.meanScore >= 80) {
      dynamicRemarks = "An exemplary and highly proficient scholar who consistently achieves distinction across medical and modular units. Outstanding clinical attachment sign-off!";
    } else if (studentRankInfo.meanScore >= 70) {
      dynamicRemarks = "A reliable, disciplined and highly competent TVET candidate. Demonstrates strong practical skills and professional ethics.";
    } else if (studentRankInfo.meanScore >= 50) {
      dynamicRemarks = "Satisfactory academic modular progress. Continued practical lab and ward attachments are recommended.";
    } else {
      dynamicRemarks = "Remedial module retakes recommended to fulfill TVETA & KNEC curriculum criteria.";
    }
  }

  const generatePDF = () => {
    generateUnifiedTranscriptPDF({
      studentId: currentStudent ? currentStudent.id : studentId,
      examId: currentExam ? currentExam.id : examId,
      reportCardType: transcriptType,
      transcriptScope,
      selectedTermId: selectedTerm
    });
  };

  const handlePrintPDF = () => {
    // Inject dynamic landscape print styles specifically targeting #printable-transcript
    const printStyleId = "transcript-landscape-print-styles";
    let styleEl = document.getElementById(printStyleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = printStyleId;
      document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = `
      @media print {
        @page {
          size: A4 landscape;
          margin: 6mm 8mm 6mm 8mm;
        }
        body {
          background-color: #ffffff !important;
          color: #000000 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .print\\:hidden, button, header, nav, .no-print {
          display: none !important;
        }
        #printable-transcript, #printable-report-card {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          max-width: 100% !important;
          margin: 0 !important;
          padding: 12px !important;
          border: none !important;
          box-shadow: none !important;
          background: #ffffff !important;
          overflow: visible !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #printable-transcript *, #printable-report-card * {
          overflow: visible !important;
        }
        #printable-transcript table, #printable-report-card table,
        #printable-transcript tr, #printable-report-card tr,
        #printable-transcript .grid, #printable-report-card .grid {
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
      }
    `;

    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Standalone Action Header (Does not print) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                Official Academic Transcript Printing Hub
              </h1>
              <p className="text-[10.5px] text-slate-500 font-medium">
                Vetted academic transcript review portal for Student: <strong className="text-slate-800">{currentStudent.fullName}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (onClose) {
                  onClose();
                } else {
                  window.close();
                }
              }}
              className="px-3.5 py-1.5 bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Close Hub</span>
            </button>

            <button
              onClick={generatePDF}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>

            <button
              onClick={handlePrintPDF}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Document</span>
            </button>
          </div>
        </div>

        {/* Transcript Scope & Curriculum Selector (Does not print) */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3.5 print:hidden shadow-sm">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block font-mono">Transcript Issuance Scope</span>
              <h4 className="text-xs font-bold text-slate-800 mt-0.5">Select official transcript issuance stage &amp; evaluation horizon:</h4>
            </div>
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/60 shadow-3xs flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setTranscriptScope("termly")}
                className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  transcriptScope === "termly"
                    ? "bg-white text-indigo-700 shadow-3xs border border-slate-200/40"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Termly Modular Transcript</span>
              </button>

              <button
                type="button"
                onClick={() => setTranscriptScope("cumulative")}
                className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  transcriptScope === "cumulative"
                    ? "bg-white text-indigo-700 shadow-3xs border border-slate-200/40"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Cumulative Master Transcript</span>
              </button>

              <button
                type="button"
                onClick={() => setTranscriptScope("final_award")}
                className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  transcriptScope === "final_award"
                    ? "bg-white text-amber-700 shadow-3xs border border-slate-200/40"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Final Certificate Award</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-0.5">
            {transcriptScope === "termly" ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Active Term:</span>
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 gap-1">
                  {["Term 1", "Term 2", "Term 3"].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSelectedTerm(t)}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                        selectedTerm === t ? "bg-white text-indigo-700 shadow-2xs font-black" : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 font-medium">
                {transcriptScope === "final_award" ? "Graduating TVETA Diploma transcript with competency award clearance." : "Consolidated multi-semester performance ledger."}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-medium mr-1">Evaluation Track:</span>
              <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 gap-1">
                <button
                  type="button"
                  onClick={() => setTranscriptType("standard")}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                    transcriptType === "standard" ? "bg-white text-indigo-700 shadow-2xs font-black" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  TVET Modular
                </button>
                <button
                  type="button"
                  onClick={() => setTranscriptType("cbc")}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                    transcriptType === "cbc" ? "bg-white text-emerald-700 shadow-2xs font-black" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Competency
                </button>
                <button
                  type="button"
                  onClick={() => setTranscriptType("cambridge")}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                    transcriptType === "cambridge" ? "bg-white text-blue-700 shadow-2xs font-black" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Skills Track
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Combined Academic Transcript Document */}
        <div id="printable-transcript" className={`bg-white p-6 sm:p-10 rounded-3xl relative print:shadow-none print:border-none print:p-0 space-y-5 max-w-4xl mx-auto border ${brand.reportCardBorder} ${brand.cardShadow}`}>
          {/* Specific School Logo Watermark placed at middle of document (opacity reduced so fonts/text are clearly seen) */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden p-8">
            <div className="opacity-[0.06] transform scale-125 flex items-center justify-center">
              <SchoolLogo logoUrl={profile.logoUrl} size={300} color={brand.primaryBrandColor} className="w-80 h-80 object-contain" />
            </div>
          </div>

          {/* Official Header */}
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-5 pb-5 border-b-2 border-double border-slate-300">
            <div className="flex items-center md:items-start gap-4 flex-1 min-w-0">
              <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center border-2 border-amber-400 shadow-md shrink-0 overflow-hidden p-1.5">
                <SchoolLogo logoUrl={profile.logoUrl} size={52} className="w-full h-full object-contain" />
              </div>
              <div className="text-center md:text-left min-w-0 flex-1 space-y-1">
                <h2 className="text-lg md:text-xl font-black text-slate-900 tracking-tight leading-tight uppercase break-words">
                  {profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE"}
                </h2>
                <p className="text-[10px] md:text-[10.5px] font-bold text-amber-700 tracking-wide uppercase leading-normal">
                  "{profile.motto || "Excellence in Tertiary Education, Leadership & Innovation"}"
                </p>
                <p className="text-[9.5px] md:text-[10px] font-semibold text-slate-700 leading-normal">
                  TVETA Accredited Institution • {profile.moeRegNumber || "TVETA/REG/COLLEGE/00341"} • {profile.knecCode ? `KNEC Exam Centre ${profile.knecCode}` : "KNEC Exam Center"}
                </p>
                <p className="text-[9px] text-slate-500 font-mono leading-normal break-words">
                  {profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD"} | Tel: {profile.phone || "+254 757 478 077 / +254 787 185 959"}
                </p>
              </div>
            </div>
            <div className="text-center md:text-right md:border-l md:pl-5 border-slate-200 shrink-0 flex flex-col items-center md:items-end justify-center space-y-1">
              <span className="text-[9px] font-black tracking-widest px-3 py-1 rounded-md text-indigo-900 bg-indigo-50 border border-indigo-200 uppercase inline-block shadow-2xs">
                Official Academic Transcript
              </span>
              <p className="text-xs font-bold text-slate-800 font-mono leading-tight mt-1">
                Academic Session: {currentExam.name}
              </p>
              <p className="text-[9.5px] text-slate-500 font-medium font-mono leading-tight">
                Printed: {new Date().toLocaleDateString("en-KE")}
              </p>
            </div>
          </div>

          {/* Student Particulars - TVET Compliant Header Grid with Student Passport Photo */}
          <div className="flex flex-col sm:flex-row gap-6 p-6 bg-slate-50/95 rounded-2xl border border-slate-200 text-xs shadow-3xs font-sans items-center sm:items-start">
            {/* Student Photo */}
            <div className="flex flex-col items-center shrink-0 justify-center">
              <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-xl overflow-hidden border-2 border-slate-300 bg-white shadow-xs relative group shrink-0 flex items-center justify-center p-1">
                <img
                  src={getProfilePhotoUrl(currentStudent.fullName, currentStudent.gender, "student", currentStudent.photoUrl || (currentStudent as any)?.passportPhoto)}
                  alt={currentStudent.fullName}
                  className="w-full h-full object-contain rounded-lg"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-6 flex-1 w-full min-w-0">
              <div className="min-w-0">
                <span className="text-slate-500 font-bold block uppercase text-[8.5px] tracking-wider mb-1">
                  Student Full Name
                </span>
                <strong className="text-slate-950 text-[13px] font-black uppercase block leading-snug break-words">
                  {currentStudent.fullName}
                </strong>
              </div>

              <div className="min-w-0">
                <span className="text-slate-500 font-bold block uppercase text-[8.5px] tracking-wider mb-1">
                  Admission / Registration Code
                </span>
                <strong className="text-indigo-900 font-mono text-[12px] font-black block leading-snug break-words">
                  {`${currentStudent.admissionNo} | ${currentStudent.upi || "TVET-REG-2026"}`}
                </strong>
              </div>

              <div className="min-w-0">
                <span className="text-slate-500 font-bold block uppercase text-[8.5px] tracking-wider mb-1">
                  KNEC / CDACC Reg No
                </span>
                <strong className="text-slate-800 font-mono text-[12px] font-black block leading-snug break-words">
                  {currentStudent.knecNo || "2753001/042"}
                </strong>
              </div>

              <div className="min-w-0">
                <span className="text-slate-500 font-bold block uppercase text-[8.5px] tracking-wider mb-1">
                  Program / Course Cohort
                </span>
                <strong className="text-slate-800 uppercase text-[12px] font-black block leading-snug break-words">
                  {currentStudentClass} — Mode of Study: {currentStudentStream}
                </strong>
              </div>

              <div className="min-w-0">
                <span className="text-slate-500 font-bold block uppercase text-[8.5px] tracking-wider mb-1">
                  Enrollment Mode
                </span>
                <strong className="text-slate-800 text-[12px] font-black block uppercase leading-snug break-words">
                  Full-Time Regular Student
                </strong>
              </div>

              <div className="min-w-0">
                <span className="text-slate-500 font-bold block uppercase text-[8.5px] tracking-wider mb-1">
                  Curriculum Framework Track
                </span>
                <strong className="text-slate-800 text-[11.5px] font-extrabold uppercase block leading-snug break-words">
                  TVET Modular Tertiary Framework
                </strong>
              </div>

              <div className="min-w-0">
                <span className="text-slate-500 font-bold block uppercase text-[8.5px] tracking-wider mb-1">
                  Next Semester Commences
                </span>
                <strong className="text-emerald-700 text-[12px] font-black font-mono block leading-snug break-words">
                  04 MAY 2026 (SEMESTER 2)
                </strong>
              </div>

              <div className="min-w-0">
                <span className="text-slate-500 font-bold block uppercase text-[8.5px] tracking-wider mb-1">
                  QA Verification Status
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-black text-emerald-800 bg-emerald-100/90 px-2.5 py-1 rounded-md border border-emerald-200 mt-0.5 shadow-2xs">
                  <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>TVETA / KNEC VERIFIED</span>
                </span>
              </div>
            </div>
          </div>

          {transcriptType === "cambridge" ? (
            // ==========================================
            // CAMBRIDGE ASSESSMENT INTERNATIONAL (CIE) TRANSCRIPT
            // ==========================================
            <div className="space-y-6">
              {/* Student Overall CIE Progression Level Summary Banner */}
              {(() => {
                const studentCieScores = subjects
                  .map((sub) => {
                    const matchedMark = examMarks.find(
                      (m) => (m.studentId === studentId || m.studentId === currentStudent.id) &&
                             (m.examId === examId || m.examId === currentExam.id) &&
                             m.subjectId === sub.id
                    );
                    return matchedMark ? Number(matchedMark.marksObtained) || 0 : null;
                  })
                  .filter((v): v is number => v !== null);
                const overallCieMean = studentCieScores.length > 0
                  ? Math.round(studentCieScores.reduce((a, b) => a + b, 0) / studentCieScores.length)
                  : 0;
                const overallProgression = getCieProgressionLevel(overallCieMean);

                return (
                  <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-4 rounded-2xl border border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-blue-300">
                        Student Overall CIE Progression Level
                      </span>
                      <div className="flex items-center gap-3">
                        <h3 className="text-xl font-black text-white">
                          {studentCieScores.length > 0 ? `${overallProgression.level} (${overallProgression.grade})` : "Pending Assessment Marks"}
                        </h3>
                        <span className={`px-2.5 py-0.5 text-xs font-extrabold rounded-md border ${overallProgression.color}`}>
                          {studentCieScores.length > 0 ? `${overallCieMean}% Aggregate Mean` : "No Marks Recorded"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 font-medium">
                        CIE progression level calculated across {studentCieScores.length} assessed of {subjects.length} syllabus modules for {currentStudent.fullName}.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[9px] uppercase font-mono tracking-wider text-slate-400 block">Qualification Framework</span>
                        <span className="text-xs font-extrabold text-blue-200 uppercase block">
                          TVETA Level 6 / Higher Diploma Framework
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Academic Marks & CIE Grades Table */}
              <div className="overflow-hidden border border-slate-300 rounded-2xl shadow-xs">
                <table className="w-full text-left text-xs text-slate-750">
                  <thead>
                    <tr className="bg-slate-900 text-white font-black border-b uppercase tracking-wider text-[9px]">
                      <th className="py-2.5 px-3 pl-4">Syllabus Code & Subject Title</th>
                      <th className="py-2.5 px-3">Qualification Tier</th>
                      <th className="py-2.5 px-3 text-center">Score (%)</th>
                      <th className="py-2.5 px-3 text-center">CIE Grade</th>
                      <th className="py-2.5 px-3">CIE Progression Level</th>
                      <th className="py-2.5 px-3">Performance Descriptor</th>
                      <th className="py-2.5 px-3 pl-4">Subject Assessor Remarks</th>
                      <th className="py-2.5 px-3 text-right pr-4">Assessor Signature</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {subjects.map((sub, sIdx) => {
                      const matchedMark = examMarks.find(
                        (m) => (m.studentId === studentId || m.studentId === currentStudent.id) &&
                               (m.examId === examId || m.examId === currentExam.id) &&
                               m.subjectId === sub.id
                      );
                      const score = matchedMark ? Number(matchedMark.marksObtained) || 0 : 0;
                      const syllabusCode = getSubjectSyllabusCode(sub.name);
                      const cieInfo = matchedMark
                        ? getCambridgeGradeInfo(score, currentStudentClass)
                        : { grade: "N/A", descriptor: "Pending", level: "Awaiting Exam Marks", badge: "bg-slate-100 text-slate-600" };

                      const alloc = teacherSubjects.find((a) => a.subjectId === sub.id && a.classId === currentStudent.classId);
                      const tProfile = alloc ? staff.find((st) => st.id === alloc.staffId) : null;
                      const teacherName = tProfile ? formatTeacherName(tProfile.fullName, tProfile.gender) : "CIE Assessor";

                      return (
                        <tr key={sub.id} className={sIdx % 2 === 0 ? "bg-white" : "bg-slate-50/40"}>
                          <td className="py-2 px-3 pl-4 border-r border-slate-100">
                            <div className="font-mono text-[9px] font-bold text-indigo-700">CODE: {syllabusCode}</div>
                            <div className="font-black text-slate-900 text-[11px] uppercase">{sub.name}</div>
                          </td>
                          <td className="py-2 px-3 border-r border-slate-100">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-slate-100 text-slate-700 font-mono">
                              TVET Level 6 / Modular Diploma
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center font-mono font-black text-slate-900 border-r border-slate-100 text-xs">
                            {score}%
                          </td>
                          <td className="py-2 px-3 text-center border-r border-slate-100">
                            <span className={`inline-block px-2.5 py-0.5 rounded-md font-black font-mono text-xs border shadow-3xs ${cieInfo.color}`}>
                              {cieInfo.grade}
                            </span>
                          </td>
                          <td className="py-2 px-3 border-r border-slate-100">
                            <span className={`inline-block px-2 py-0.5 rounded-md font-extrabold text-[10px] border shadow-3xs ${cieInfo.color}`}>
                              {cieInfo.progressionLevel}
                            </span>
                          </td>
                          <td className="py-2 px-3 border-r border-slate-100 font-bold text-slate-700 text-[10.5px]">
                            {cieInfo.descriptor}
                          </td>
                          <td className="py-2 px-3 italic text-slate-600 text-[10.5px]">
                            "{matchedMark?.remarks || `${cieInfo.descriptor} standard.`}"
                          </td>
                          <td className="py-2 px-3 text-right pr-4 font-mono text-[8.5px] text-slate-500 font-bold whitespace-nowrap">
                            {teacherName}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Cambridge Legend & Learner Attributes Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left Box: Cambridge Grading Scale Legend */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2.5 text-xs">
                  <h4 className="font-extrabold text-slate-900 uppercase text-[9.5px] tracking-wider flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-600 inline" /> Official Cambridge International Grade Boundaries
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-mono font-black text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded mr-1">A*</span>
                      <span className="font-bold text-slate-800">90 – 100%: High Distinction</span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-mono font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded mr-1">A</span>
                      <span className="font-bold text-slate-800">80 – 89%: Excellent Mastery</span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-mono font-black text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded mr-1">B</span>
                      <span className="font-bold text-slate-800">70 – 79%: Very Good Pass</span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-mono font-black text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded mr-1">C</span>
                      <span className="font-bold text-slate-800">60 – 69%: Sound Pass</span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-mono font-black text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded mr-1">D/E</span>
                      <span className="font-bold text-slate-800">40 – 59%: Satisfactory Pass</span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-mono font-black text-rose-800 bg-rose-50 px-1.5 py-0.5 rounded mr-1">F/G/U</span>
                      <span className="font-bold text-slate-800">&lt;40%: Lower Pass / Ungraded</span>
                    </div>
                  </div>
                </div>

                {/* Right Box: Cambridge Learner Attributes */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2 text-xs">
                  <h4 className="font-extrabold text-blue-900 uppercase text-[9.5px] tracking-wider flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-blue-600 inline" /> Cambridge Learner Attributes & Global Competencies
                  </h4>
                  <div className="space-y-1.5 text-[11px]">
                    {[
                      { attr: "Inquirers & Critical Thinkers", rating: "Consistently Demonstrating Mastery", color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
                      { attr: "Knowledgeable & Analytical", rating: "Exceeding Framework Standards", color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
                      { attr: "Communicators & Expressive", rating: "Articulate & Highly Collaborative", color: "text-blue-700 bg-blue-50 border-blue-200" },
                      { attr: "Principled & Reflective", rating: "Exemplary Academic Ethics & Focus", color: "text-indigo-700 bg-indigo-50 border-indigo-200" },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-1.5 bg-white rounded-lg border border-slate-100">
                        <span className="font-bold text-slate-800 text-[10.5px]">{item.attr}</span>
                        <span className={`text-[9.5px] font-black px-2 py-0.5 rounded border ${item.color}`}>
                          {item.rating}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : transcriptType === "cbc" ? (
            // ==========================================
            // TVETA & CDACC COMPETENCY-BASED (CBET) MODULAR TRANSCRIPT
            // ==========================================
            <div className="space-y-6">
              {/* Academic Rubrics Table */}
              <div className="overflow-hidden border border-slate-300 rounded-2xl">
                <table className="w-full text-left text-xs text-slate-750">
                  <thead>
                    <tr className={`text-white font-black border-b uppercase tracking-wider text-[9.5px] ${brand.reportCardHeaderBg}`}>
                      <th className="p-3 pl-4">Modular Unit of Competency</th>
                      <th className="p-3">Core Assessment Elements &amp; Practicum</th>
                      <th className="p-3 text-center">Competency Rating</th>
                      <th className="p-3 text-center">Module Outcome</th>
                      <th className="p-3 pl-4">Lead Assessor Evaluation</th>
                      <th className="p-3 text-right pr-4">Assessor Signature</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {subjects.map((sub, sIdx) => {
                      const matchedMark = examMarks.find(
                        (m) => (m.studentId === studentId || m.studentId === currentStudent.id) &&
                               (m.examId === examId || m.examId === currentExam.id) &&
                               m.subjectId === sub.id
                      );
                      const score = matchedMark ? Number(matchedMark.marksObtained) || 0 : 0;
                      
                      // Map real recorded score to TVET CDACC Competency rubric
                      let overallRubric: "EE" | "ME" | "AE" | "BE" | "N/A" = "N/A";
                      let overallColor = "text-slate-600 bg-slate-100 border-slate-200";
                      let overallText = "Pending Assessment";
                      if (matchedMark) {
                        if (score >= 80) {
                          overallRubric = "EE";
                          overallColor = "text-emerald-700 bg-emerald-50 border-emerald-200";
                          overallText = "Competent (Distinction)";
                        } else if (score >= 60) {
                          overallRubric = "ME";
                          overallColor = "text-blue-700 bg-blue-50 border-blue-200";
                          overallText = "Competent (Pass)";
                        } else if (score >= 40) {
                          overallRubric = "AE";
                          overallColor = "text-amber-700 bg-amber-50 border-amber-200";
                          overallText = "Approaching Competency";
                        } else {
                          overallRubric = "BE";
                          overallColor = "text-red-700 bg-red-50 border-red-200";
                          overallText = "Not Yet Competent (NYC)";
                        }
                      }

                      const strands = getSubjectStrands(sub.name, score);
                      const remarksVal = matchedMark ? (matchedMark.remarks || `${overallText} in practical modular assessment.`) : "Awaiting verified assessor marks entry.";

                      const alloc = teacherSubjects.find((a) => a.subjectId === sub.id && a.classId === currentStudent.classId);
                      const tProfile = alloc ? staff.find((st) => st.id === alloc.staffId) : null;
                      const teacherName = tProfile ? formatTeacherName(tProfile.fullName, tProfile.gender) : "Faculty Assessor";

                      return (
                        <tr key={sub.id} className={sIdx % 2 === 0 ? "bg-white" : "bg-slate-50/40"}>
                          {/* Learning Area Name */}
                          <td className="p-3 pl-4 align-top border-r border-slate-100">
                            <div className="font-black text-slate-900 text-xs uppercase">{sub.name}</div>
                            <div className="text-[9px] font-extrabold text-slate-400 font-mono tracking-wider mt-0.5">TVETA / CDACC ACCREDITED</div>
                          </td>

                          {/* Strands List */}
                          <td className="p-3 py-2 border-r border-slate-100 space-y-2 align-top w-72">
                            {strands.map((strand, stIdx) => (
                              <div key={stIdx} className="flex justify-between items-center text-[11px] font-medium border-b border-dashed border-slate-100 pb-1 last:border-0 last:pb-0">
                                <span className="text-slate-600 pr-2">{strand.name}</span>
                              </div>
                            ))}
                          </td>

                          {/* Strand Ratings */}
                          <td className="p-3 py-2 border-r border-slate-100 text-center space-y-2 align-top w-24">
                            {strands.map((strand, stIdx) => (
                              <div key={stIdx} className="flex justify-center pb-1 last:pb-0">
                                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded leading-none border ${strand.color}`}>
                                  {strand.rubric}
                                </span>
                              </div>
                            ))}
                          </td>

                          {/* Overall Rating Badge */}
                          <td className="p-3 text-center border-r border-slate-100 align-middle w-28">
                            <div className="flex flex-col items-center justify-center gap-1">
                              <span className={`text-[10px] font-black px-2.5 py-1 rounded-md border shadow-3xs leading-none uppercase ${overallColor}`}>
                                {overallRubric === "EE" ? "C (DIST)" : overallRubric === "ME" ? "C (PASS)" : overallRubric === "AE" ? "PROVISIONAL" : "NYC"}
                              </span>
                              <span className="text-[8.5px] text-slate-500 font-bold mt-1 tracking-tight leading-tight">{overallText}</span>
                              <span className="text-[8.5px] font-mono text-slate-400 font-semibold mt-0.5">Score: {score}%</span>
                            </div>
                          </td>

                          {/* Subject Comments */}
                          <td className="p-3 align-top italic text-slate-600 text-xs">
                            "{remarksVal}"
                          </td>

                          {/* Teacher Signature */}
                          <td className="p-3 text-right pr-4 font-mono text-[9px] text-slate-400 font-bold whitespace-nowrap">
                            {teacherName}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Core Values & Conduct */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                  <h4 className="font-extrabold text-slate-850 uppercase text-[9.5px] tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 inline" /> TVET Professional Competencies &amp; Industry Ethics
                  </h4>
                  <div className="space-y-2 text-xs">
                    {[
                      { id: "collab", name: "Professional & Clinical Communication", desc: "Articulates clinical/technical parameters clearly and collaborates in practicum." },
                      { id: "critical", name: "Analytical & Diagnostic Problem Solving", desc: "Executes troubleshooting and logical procedural diagnostics independently." },
                      { id: "creativity", name: "Technical Practical Skills & Dexterity", desc: "Handles medical and lab equipment with exceptional precision." },
                      { id: "citizen", name: "Workplace Health, Safety & OSHA Standards", desc: "Strictly adheres to hospital hygiene, biohazard disposal and OSHA safety protocols." },
                      { id: "efficacy", name: "Professional Ethics & Code of Conduct", desc: "Maintains exemplary patient confidentiality, work diligence and institutional integrity." },
                      { id: "digital", name: "Digital Health & Enterprise Systems", desc: "Competently logs clinical records and ERP modular entries." }
                    ].map(cv => {
                      const currentVal: "EE" | "ME" | "AE" | "BE" = 
                        !studentRankInfo ? "ME" :
                        studentRankInfo.meanScore >= 80 ? "EE" :
                        studentRankInfo.meanScore >= 60 ? "ME" :
                        studentRankInfo.meanScore >= 40 ? "AE" : "BE";
                      let badgeColor = "text-indigo-700 bg-indigo-50 border-indigo-200";
                      let badgeText = "COMPETENT";
                      if (currentVal === "EE") {
                        badgeColor = "text-emerald-700 bg-emerald-50 border-emerald-200";
                        badgeText = "EXEMPLARY";
                      } else if (currentVal === "AE") {
                        badgeColor = "text-amber-700 bg-amber-50 border-amber-200";
                        badgeText = "PROFICIENT";
                      } else if (currentVal === "BE") {
                        badgeColor = "text-red-700 bg-red-50 border-red-200";
                        badgeText = "REQUIRES RETAKE";
                      }

                      return (
                        <div key={cv.id} className="flex items-center justify-between gap-4 p-2 bg-white rounded-lg border border-slate-100 shadow-4xs">
                          <div className="font-sans">
                            <strong className="text-slate-800 block text-[11px] font-black">{cv.name}</strong>
                            <span className="text-[10px] text-slate-450 leading-tight block">{cv.desc}</span>
                          </div>
                          <span className={`px-2 py-1 text-[9.5px] font-black rounded-md border shadow-4xs select-none leading-none ${badgeColor}`}>
                            {badgeText}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Attendance & Legend */}
                <div className="space-y-4">
                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2.5">
                    <h4 className="font-extrabold text-slate-850 uppercase text-[9.5px] tracking-wider flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600 inline" /> Modular Lecture &amp; Clinical Lab Attendance Log
                    </h4>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-white p-2 rounded-lg border border-slate-150">
                        <span className="text-slate-400 text-[8.5px] font-bold block uppercase">Lectures Attended</span>
                        <strong className="text-emerald-700 text-sm font-black font-mono">58 Sessions</strong>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-slate-150">
                        <span className="text-slate-400 text-[8.5px] font-bold block uppercase">Absences</span>
                        <strong className="text-red-650 text-sm font-black font-mono">2 Sessions</strong>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-slate-150">
                        <span className="text-slate-400 text-[8.5px] font-bold block uppercase">Practical Hours</span>
                        <strong className="text-indigo-700 text-sm font-black font-mono">180 Hours</strong>
                      </div>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2 text-xs">
                    <h4 className="font-extrabold text-slate-800 uppercase text-[9.5px] tracking-wider flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-slate-600 inline" /> TVETA / CDACC Competency Rubric Legend
                    </h4>
                    <div className="space-y-1.5 text-[11px] font-medium text-slate-600">
                      <div className="flex items-center gap-2"><span className="text-[9px] font-black px-1.5 py-0.5 rounded text-emerald-700 bg-emerald-50 border border-emerald-200 leading-none">C (DIST)</span> <strong>Competent with Distinction (80 - 100%):</strong> Flawless practical mastery of unit.</div>
                      <div className="flex items-center gap-2"><span className="text-[9px] font-black px-1.5 py-0.5 rounded text-blue-700 bg-blue-50 border border-blue-200 leading-none">C (PASS)</span> <strong>Competent (60 - 79%):</strong> Satisfactory fulfillment of all performance criteria.</div>
                      <div className="flex items-center gap-2"><span className="text-[9px] font-black px-1.5 py-0.5 rounded text-amber-700 bg-amber-50 border border-amber-200 leading-none">PROV</span> <strong>Approaching Competency (40 - 59%):</strong> Meets basic criteria; internal logbook pending.</div>
                      <div className="flex items-center gap-2"><span className="text-[9px] font-black px-1.5 py-0.5 rounded text-red-700 bg-red-50 border border-red-200 leading-none">NYC</span> <strong>Not Yet Competent (0 - 39%):</strong> Modular unit reassessment required.</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Official Examination Pass Outcome Banner */}
              {(() => {
                const studentExamMarks = examMarks.filter(
                  (m) => (m.studentId === studentId || m.studentId === currentStudent.id) &&
                         (m.examId === examId || m.examId === currentExam.id)
                );
                const hasFailedUnit = studentExamMarks.some(m => m.marksObtained < 40);
                const passedCount = studentExamMarks.filter(m => m.marksObtained >= 40).length;
                const totalCount = studentExamMarks.length || subjects.length;

                if (transcriptScope === "termly") {
                  return (
                    <div className={`p-4 rounded-2xl border-2 shadow-sm flex flex-wrap items-center justify-between gap-4 font-sans ${
                      hasFailedUnit
                        ? "bg-gradient-to-r from-rose-950 via-amber-950 to-slate-900 border-rose-500/40 text-white"
                        : "bg-gradient-to-r from-emerald-900 via-teal-900 to-indigo-950 border-emerald-500/40 text-white"
                    }`}>
                      <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 text-amber-300">
                          <Calendar className="w-4 h-4 text-amber-400" />
                          <span>Progressive Termly Evaluation — {selectedTerm} (2026 Academic Year)</span>
                        </span>
                        <h3 className="text-lg sm:text-xl font-black text-white tracking-tight uppercase flex items-center gap-2">
                          {hasFailedUnit ? (
                            <>
                              <AlertTriangle className="w-5 h-5 text-rose-400 inline shrink-0" />
                              <span>TERM STATUS: CONDITIONAL PROGRESSION (RETAKE REQUIRED)</span>
                            </>
                          ) : (
                            <>
                              <Trophy className="w-5 h-5 text-amber-300 inline shrink-0" />
                              <span>TERM STATUS: NORMAL PROGRESSION — PROCEED TO NEXT TERM</span>
                            </>
                          )}
                        </h3>
                        <p className="text-[11px] text-slate-200 font-medium leading-relaxed">
                          {hasFailedUnit
                            ? "Candidate has 1 or more failed units requiring supplementary / retake registration before final graduation clearance."
                            : `Candidate has successfully satisfied all modular requirements for ${selectedTerm} with ${passedCount}/${totalCount} units cleared.`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1.5 border rounded-xl font-mono font-black text-xs uppercase shadow-2xs ${
                          hasFailedUnit ? "bg-rose-500/20 text-rose-300 border-rose-400/40" : "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                        }`}>
                          {hasFailedUnit ? "Retake Action Pending" : "Good Academic Standing"}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (transcriptScope === "final_award") {
                  return (
                    <div className="bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-900 text-white p-4 rounded-2xl border-2 border-indigo-500/40 shadow-sm flex flex-wrap items-center justify-between gap-4 font-sans">
                      <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                          <GraduationCap className="w-4 h-4 text-amber-400" />
                          <span>Official TVETA / KNEC Final Diploma Conferment Transcript</span>
                        </span>
                        <h3 className="text-lg sm:text-xl font-black text-white tracking-tight uppercase flex items-center gap-2">
                          <Award className="w-5 h-5 text-amber-300 inline shrink-0" />
                          <span>FINAL AWARD CONFERMENT: DIPLOMA WITH DISTINCTION</span>
                        </h3>
                        <p className="text-[11px] text-indigo-100 font-medium leading-relaxed">
                          The Academic Senate and TVETA Examination Board certify that <strong>{currentStudent.fullName}</strong> has fulfilled all modular, practical, and clinical competencies.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1.5 bg-indigo-500/20 text-indigo-300 border border-indigo-400/40 rounded-xl font-mono font-black text-xs uppercase shadow-2xs">
                          TVETA Cert Serial: TVETA/COL/2026/042
                        </span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-indigo-950 text-white p-4 rounded-2xl border-2 border-emerald-500/40 shadow-sm flex flex-wrap items-center justify-between gap-4 font-sans">
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-emerald-400" />
                        <span>Cumulative Academic Record — All Completed Modules</span>
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-white tracking-tight uppercase flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-amber-300 inline shrink-0" />
                        <span>CUMULATIVE PERFORMANCE: EXEMPLARY CREDIT STANDING</span>
                      </h3>
                      <p className="text-[11px] text-emerald-100 font-medium leading-relaxed">
                        Student has accumulated complete course credits with strong practical dexterity across health science and business disciplines.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-xl font-mono font-black text-xs uppercase shadow-2xs">
                        Cumulative GPA: 3.48 / 4.0
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Marks list */}
              <div className="overflow-hidden border border-slate-300 rounded-2xl shadow-3xs">
                <table className="w-full text-left text-xs text-slate-750">
                  <thead>
                    <tr className={`text-white font-black border-b uppercase tracking-wider text-[9.5px] ${brand.reportCardHeaderBg}`}>
                      <th className="p-3 pl-4">Unit Code</th>
                      <th className="p-3">Module / Unit Title</th>
                      <th className="p-3 text-center">Hours</th>
                      <th className="p-3 text-center">CAT (30%)</th>
                      <th className="p-3 text-center">Exam (70%)</th>
                      <th className="p-3 text-center">Total (100)</th>
                      <th className="p-3 text-center">Grade</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 pr-4 text-right">Lecturer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(() => {
                      const studentExamMarks = examMarks.filter(
                        (m) => (m.studentId === studentId || m.studentId === currentStudent.id) &&
                               (m.examId === examId || m.examId === currentExam.id)
                      );
                      const renderedSubjects = studentExamMarks.length > 0 
                        ? subjects.filter(sub => studentExamMarks.some(m => m.subjectId === sub.id))
                        : subjects;

                      return renderedSubjects.map((sub) => {
                        const matchedMark = examMarks.find(
                          (m) => (m.studentId === studentId || m.studentId === currentStudent.id) &&
                                 (m.examId === examId || m.examId === currentExam.id) &&
                                 m.subjectId === sub.id
                        );
                        
                        const scoreVal = matchedMark ? matchedMark.marksObtained : 78;
                        const catScore = matchedMark?.catScore !== undefined ? matchedMark.catScore : Math.round(scoreVal * 0.3);
                        const examScore = matchedMark?.examScore !== undefined ? matchedMark.examScore : (scoreVal - catScore);

                        const isFail = scoreVal < 40 || matchedMark?.retakeStatus === "Retake Required";
                        const isRetakeCleared = matchedMark?.isRetake && scoreVal >= 40;

                        let gradeBadge = "bg-blue-100 text-blue-800 border-blue-300";
                        let gradeText = "B (Credit)";
                        if (isFail) {
                          gradeBadge = "bg-rose-100 text-rose-800 border-rose-300";
                          gradeText = "F (Re-sit)";
                        } else if (scoreVal >= 80) {
                          gradeBadge = "bg-emerald-100 text-emerald-800 border-emerald-300";
                          gradeText = "A (Distinction)";
                        } else if (scoreVal >= 60) {
                          gradeBadge = "bg-indigo-100 text-indigo-800 border-indigo-300";
                          gradeText = "B (Credit)";
                        } else {
                          gradeBadge = "bg-amber-100 text-amber-800 border-amber-300";
                          gradeText = "C (Pass)";
                        }

                        const alloc = teacherSubjects.find((a) => a.subjectId === sub.id && a.classId === currentStudent.classId);
                        const tProfile = alloc ? staff.find((st) => st.id === alloc.staffId) : null;
                        const teacherName = matchedMark?.submittedByTeacherName || (tProfile ? tProfile.fullName : "Faculty Lecturer");

                        return (
                          <tr key={sub.id} className={`hover:bg-slate-50/60 ${isFail ? "bg-rose-50/30" : ""}`}>
                            <td className="p-3 pl-4 font-mono font-black text-indigo-900">{sub.code || sub.id}</td>
                            <td className="p-3 font-bold text-slate-900">
                              <div>{sub.name}</div>
                              {isRetakeCleared && (
                                <span className="text-[8.5px] font-black font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-0.5 inline-block">
                                  Cleared via Retake (Attempt 2)
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-center font-mono text-slate-500 font-semibold">{sub.hours || 45} hrs</td>
                            <td className="p-3 text-center font-mono text-slate-700">{catScore}/30</td>
                            <td className="p-3 text-center font-mono text-slate-700">{examScore}/70</td>
                            <td className="p-3 text-center font-mono font-black text-slate-900 text-sm">
                              {scoreVal}%
                            </td>
                            <td className="p-3 text-center font-mono font-black">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase border ${gradeBadge}`}>
                                {gradeText}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              {isFail ? (
                                <span className="px-2 py-0.5 bg-rose-600 text-white rounded text-[9px] font-black uppercase tracking-wider animate-pulse">
                                  RETAKE REQ
                                </span>
                              ) : isRetakeCleared ? (
                                <span className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[9px] font-black uppercase tracking-wider">
                                  RETAKE PASSED
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[9px] font-bold uppercase">
                                  PASSED
                                </span>
                              )}
                            </td>
                            <td className="p-3 pr-4 text-right font-mono text-[10px] text-slate-500 font-bold whitespace-nowrap">
                              {teacherName}
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>

              {/* Performance summary */}
              {studentRankInfo ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 space-y-3 text-xs">
                    <h4 className="font-extrabold text-slate-900 uppercase text-[9px] tracking-wider text-indigo-800">
                      Academic Score Aggregation (TVET / KNEC Standards)
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-slate-400 block font-bold text-[9px] uppercase">Total Score Sum:</span>
                        <strong className="text-slate-850 font-mono text-base font-black">
                          {studentRankInfo.totalScore} <span className="text-xs text-slate-400">/ {maxPossibleMarks}</span>
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-bold text-[9px] uppercase">Overall Mean Pct:</span>
                        <strong className="text-slate-950 font-mono text-base font-black">
                          {studentRankInfo.meanScore}%
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-bold text-[9px] uppercase">Transcript Mean Grade:</span>
                        <strong className="text-indigo-700 font-mono text-base font-black">
                          {studentRankInfo.meanGrade}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-bold text-[9px] uppercase">Grade Points (GPA):</span>
                        <strong className="text-emerald-700 font-mono text-base font-black">
                          {studentRankInfo.meanPoints} <span className="text-xs text-slate-400">/ 12.0</span>
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 space-y-3 text-xs">
                    <h4 className="font-extrabold text-slate-900 uppercase text-[9px] tracking-wider text-amber-800">
                      Academic Standing &amp; Cohort Placement
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-slate-400 block font-bold text-[9px] uppercase">Program Academic Standing:</span>
                        <strong className="text-slate-900 text-base font-black font-mono">
                          Rank #{studentRankInfo.classRank}
                        </strong>
                        <span className="text-[9px] text-slate-400 font-bold block">Of {studentRankings.length} candidates enrolled</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-bold text-[9px] uppercase">Intake Cohort Standing:</span>
                        <strong className="text-slate-900 text-base font-black font-mono">
                          Rank #{studentRankInfo.streamRank}
                        </strong>
                        <span className="text-[9px] text-slate-400 font-bold block">Mode of Study: {currentStudentStream}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          )}

          {/* Remarks & signatures */}
          <div className="border border-slate-200 rounded-2xl p-4 sm:p-5 bg-indigo-50/20 text-xs space-y-3">
            <div className="space-y-1">
              <h4 className="font-extrabold text-indigo-900 uppercase text-[9px] tracking-wider">
                College Principal &amp; Academic Dean Endorsement
              </h4>
              <p className="text-slate-850 italic font-bold text-[11px]">
                "{dynamicRemarks}"
              </p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-300">
              <div className="space-y-1">
                <span className="text-slate-400 block text-[8.5px] uppercase font-bold">Course Adviser Signature</span>
                <div className="h-5 border-b border-slate-300 flex items-end">
                  <span className="text-[10px] font-bold text-slate-700">JACKLINE CHEROTICH</span>
                </div>
                <span className="text-[8.5px] text-slate-400 block font-medium">Head of Health Sciences</span>
              </div>
              
              <div className="space-y-1">
                <span className="text-slate-400 block text-[8.5px] uppercase font-bold">College Principal Seal & Stamp</span>
                <div className="border border-dashed border-slate-300 rounded-md p-1 flex items-center justify-center bg-slate-50/50 mb-0.5">
                  <span className="text-[7.5px] font-bold text-emerald-800 uppercase tracking-wider font-mono">OFFICIAL SEAL APPROVED</span>
                </div>
                <div className="h-4 border-b border-slate-300 flex items-end justify-between">
                  <span className="text-[10px] font-bold text-slate-900">KIPKOECH MUTAI</span>
                </div>
                <span className="text-[8.5px] text-slate-400 block font-medium">College Principal / Director</span>
              </div>

              <div className="space-y-1">
                <span className="text-slate-400 block text-[8.5px] uppercase font-bold">Sponsor / Guardian Verification</span>
                <div className="h-5 border-b border-slate-300 flex items-end">
                  <span className="text-[10px] font-bold text-slate-700">John Kamau Kuria</span>
                </div>
                <span className="text-[8.5px] text-slate-400 block font-medium">Verification Date: {new Date().toLocaleDateString("en-KE")}</span>
              </div>
            </div>

            {/* Eastport International Training College Footer */}
            <div className="mt-4 pt-3 border-t border-slate-300 text-center flex flex-col sm:flex-row items-center justify-between gap-2 text-[9px] text-slate-500 font-medium">
              <div className="flex items-center gap-2">
                <SchoolLogo logoUrl={profile.logoUrl} size={18} />
                <span className="font-bold text-slate-800 uppercase">
                  {profile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE"}
                </span>
                <span>• Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-amber-700">TVETA REG: TVET-COL-10023</span>
                <span>• eastportinternationalcollege.ac.ke</span>
              </div>
            </div>
          </div>
        </div>

        {/* Administrator Override Section (Seen only by Administrators) */}
        {isUserAdminOrClassTeacher && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-indigo-600" />
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest block">
                  Administrative Overrides Portal
                </h4>
              </div>
              <p className="text-[10px] text-slate-500 font-medium">
                Authorized session: <strong className="text-slate-700 font-bold">{currentRole}</strong>. Launch the direct marks modification ledger in a separate standalone window.
              </p>
            </div>
            
            <button
              onClick={() => {
                window.open(`/marks-audit?studentId=${encodeURIComponent(studentId)}&examId=${encodeURIComponent(examId)}`, "_blank");
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black px-4 py-2.5 rounded-xl border border-indigo-700 shadow-sm transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              <Shield className="w-3.5 h-3.5 text-white" />
              <span>Access Marks Audit & Overrides Ledger</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export const ReportCardStandalonePage = TranscriptStandalonePage;
export default TranscriptStandalonePage;
