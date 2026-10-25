/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { EastportCollegeDatabase } from "../db";
import { ExamMark, Student, SchoolClass, ClassStream, Subject, Staff, SystemAuditLog } from "../types";
import { getProfilePhotoUrl } from "../lib/avatarUtils";
import { Shield, ArrowLeft, Check, AlertCircle, RefreshCw, Save, X } from "lucide-react";

interface MarksAuditStandalonePageProps {
  studentId: string;
  examId: string;
  onClose?: () => void;
}

export default function MarksAuditStandalonePage({ studentId, examId, onClose }: MarksAuditStandalonePageProps) {
  // Load states from Database (localStorage)
  const [examMarks, setExamMarks] = useState<ExamMark[]>(() => EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || []);
  const [selectedExamId, setSelectedExamId] = useState(examId);

  const students = EastportCollegeDatabase.get<Student[]>("students") || [];
  const classes = EastportCollegeDatabase.get<SchoolClass[]>("classes") || [];
  const streams = EastportCollegeDatabase.get<ClassStream[]>("streams") || [];
  const subjects = EastportCollegeDatabase.get<Subject[]>("subjects") || [];
  const staff = EastportCollegeDatabase.get<Staff[]>("staff") || [];
  const exams = EastportCollegeDatabase.get<any[]>("exams") || [];
  const teacherSubjects = EastportCollegeDatabase.get<any[]>("teacher_subjects") || [];

  const currentStudent = students.find((s) => s.id === studentId) || students[0];
  const currentExam = exams.find((e) => e.id === selectedExamId);

  // Simulated role
  const currentRole = (localStorage.getItem("eastport_college_simulated_role") || localStorage.getItem("dongle_scholar_simulated_role") || localStorage.getItem("myshule_simulated_role")) || "Super Admin";
  const isAuditor = currentRole === "System Auditor";
  const isNonAcademic = [
    "Accountant / Bursar",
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
  const canEditMarks = !isAuditor && !isNonAcademic && [
    "Super Admin",
    "School Admin",
    "Principal / Director",
    "Deputy Principal",
    "Academic Dean",
    "Examinations Officer",
    "Teacher",
    "Class Teacher"
  ].includes(currentRole);

  const getSubjectTeacherLocal = (subId: string, studentClassId: string) => {
    const alloc = teacherSubjects.find((a) => a.subjectId === subId && a.classId === studentClassId);
    if (alloc) {
      const foundStaff = staff.find((stf) => stf.id === alloc.staffId);
      if (foundStaff) return foundStaff;
    }
    return staff[0] || null;
  };

  const getGradeForMark = (score: number, curriculumType?: string): string => {
    if (curriculumType === "Cambridge" || curriculumType === "IGCSE") {
      if (score >= 90) return "A*";
      if (score >= 80) return "A";
      if (score >= 70) return "B";
      if (score >= 60) return "C";
      if (score >= 50) return "D";
      if (score >= 40) return "E";
      if (score >= 30) return "F";
      if (score >= 20) return "G";
      return "U";
    }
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

  const formatTeacherName = (fullName: string, gender?: string) => {
    const sirTitle = gender === "MALE" || gender === "Male" ? "Mr." : "Ms.";
    if (fullName.includes("Mr.") || fullName.includes("Ms.") || fullName.includes("Dr.")) return fullName;
    const parts = fullName.split(" ");
    return `${sirTitle} ${parts[parts.length - 1]}`;
  };

  const saveOverride = (subjId: string, score: number, remarks: string, rubricVal?: string) => {
    if (!currentStudent) return;
    if (!canEditMarks) {
      alert("Access Restricted: Overriding academic scores is reserved for Teachers and Academic Administrators.");
      return;
    }

    const existingIndex = examMarks.findIndex(
      (m) => m.examId === selectedExamId && m.studentId === studentId && m.subjectId === subjId
    );

    const isCBC = currentExam?.gradingType === "CBC";
    const rubricStr = isCBC ? rubricVal || "Meeting Expectation" : undefined;
    const finalScore = isCBC
      ? rubricVal === "Exceeding Expectation"
        ? 100
        : rubricVal === "Meeting Expectation"
          ? 75
          : rubricVal === "Approaching Expectation"
            ? 50
            : 25
      : score;

    const cleanMark: ExamMark = {
      id: existingIndex >= 0 ? examMarks[existingIndex].id : "M-" + Math.floor(Math.random() * 1000000),
      examId: selectedExamId,
      studentId: studentId,
      subjectId: subjId,
      marksObtained: finalScore,
      rubricValue: rubricStr as any,
      remarks: remarks || "Administrative Direct Override"
    };

    let nextMarks = [...examMarks];
    if (existingIndex >= 0) {
      nextMarks[existingIndex] = cleanMark;
    } else {
      nextMarks = [cleanMark, ...nextMarks];
    }

    // Save back to db (localStorage)
    EastportCollegeDatabase.save("exam_marks", nextMarks);
    setExamMarks(nextMarks);

    // Save audit log
    const subName = subjects.find((s) => s.id === subjId)?.name || subjId;
    EastportCollegeDatabase.logAction(
      "Academic Score Overridden",
      `Portal ${currentRole}`,
      `Successfully overridden ${subName} mark to ${isCBC ? rubricVal : score + "%"} for student ${currentStudent.fullName}`,
      "exams"
    );

    // Force dispatch storage event so parent tabs update instantly too!
    window.dispatchEvent(new StorageEvent("storage", {
      key: "eastport_college_exam_marks",
      newValue: JSON.stringify(nextMarks)
    }));

    alert(`Successfully recorded standard score override for ${subName}!`);
  };

  if (!currentStudent || !currentExam) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-center font-sans">
        <div className="bg-white p-8 rounded-2xl shadow-md border border-slate-200 max-w-md">
          <AlertCircle className="w-16 h-16 text-rose-500 mx-auto animate-pulse mb-4" />
          <h2 className="text-xl font-extrabold text-slate-800">Context Resolution Failure</h2>
          <p className="text-slate-500 text-sm mt-2">
            The database context could not resolve either Student ID: {studentId} or Exam ID: {selectedExamId}.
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

  const currentStudentClass = classes.find((c) => c.id === currentStudent.classId)?.name || currentStudent.classId;
  const currentStudentStream = streams.find((s) => s.id === currentStudent.streamId)?.name || "Not Set";

  const isCBC = currentExam.gradingType === "CBC";

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Hub Header */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="bg-indigo-600 text-[9px] uppercase font-black px-2.5 py-0.5 rounded tracking-widest">
                Administrative Ledger Console
              </span>
              <h1 className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                <Shield className="w-4.5 h-4.5 text-indigo-400" />
                <span>Marks Audit & Direct Overrides Ledger</span>
              </h1>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              Administrative override ledger: Enter or correct scores directly to clear markssheet gaps before final consolidation.
            </p>
          </div>

          <button
            onClick={() => {
              if (onClose) {
                onClose();
              } else {
                window.close();
              }
            }}
            className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-4 py-2.5 rounded-xl transition-all cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close Editing Tab</span>
          </button>
        </div>

        {/* Student Context Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full border border-indigo-150 overflow-hidden shrink-0 shadow-xs">
              <img
                src={getProfilePhotoUrl(currentStudent.fullName, currentStudent.gender, "student", currentStudent.photoUrl)}
                alt={currentStudent.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <strong className="text-slate-900 text-sm font-black uppercase block">
                  {currentStudent.fullName}
                </strong>
                <span className="text-[10px] bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded border border-slate-200">
                  ADM: {currentStudent.admissionNo}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-1">
                Course: <strong className="text-slate-800">{currentStudentClass} (Mode of Study: {currentStudentStream})</strong> • Grading Mode: <strong className="text-indigo-600 uppercase font-black">TVET &amp; Tertiary Course Standard</strong>
              </p>
            </div>
          </div>

          {/* Exam switcher */}
          <div className="flex items-center gap-2 self-stretch sm:self-auto">
            <label htmlFor="standalone-exam-sel" className="text-[10px] text-slate-500 font-bold uppercase tracking-wider whitespace-nowrap">
              Switch Target Term Exam:
            </label>
            <select
              id="standalone-exam-sel"
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-3xs"
            >
              {exams.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Overrides list */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-slate-600 text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-black border-b border-slate-200 uppercase tracking-wider text-[9.5px]">
                  <th className="p-4 pl-6">Subject Code</th>
                  <th className="p-4">Subject Description</th>
                  <th className="p-4">Assigned Subject Teacher</th>
                  <th className="p-4 text-center">Current Score</th>
                  <th className="p-4">Grade / Standard</th>
                  <th className="p-4">Sync Status</th>
                  <th className="p-4 text-right pr-6">Override Action Panel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150">
                {subjects.map((sub) => {
                  const matchedMark = examMarks.find(
                    (m) => m.studentId === studentId && m.examId === selectedExamId && m.subjectId === sub.id
                  );
                  const teacher = getSubjectTeacherLocal(sub.id, currentStudent.classId);

                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/30">
                      <td className="p-4 pl-6 font-mono font-bold text-slate-400 text-[10px]">
                        {sub.code}
                      </td>
                      <td className="p-4 font-bold text-slate-900">
                        <span>{sub.name}</span>
                        <span className="ml-1.5 px-1.5 py-0.5 rounded text-[8px] bg-slate-100 font-bold text-slate-500 uppercase font-mono">
                          {sub.curriculumType || "TVET"}
                        </span>
                      </td>
                      <td className="p-4">
                        {teacher ? (
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full overflow-hidden border border-slate-250 shrink-0">
                              <img
                                src={getProfilePhotoUrl(teacher.fullName, teacher.gender, "staff", teacher.photoUrl)}
                                alt={teacher.fullName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div>
                              <span className="font-bold text-slate-800 block leading-none text-[11px]">
                                {formatTeacherName(teacher.fullName, teacher.gender)}
                              </span>
                              <span className="text-[9px] text-slate-400 font-medium">
                                {teacher.role}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 font-semibold italic text-[11px]">Unassigned</span>
                        )}
                      </td>
                      <td className="p-4 text-center text-slate-900 font-extrabold font-mono">
                        {matchedMark ? (
                          isCBC ? (
                            <span className="text-indigo-900 font-bold text-[11px]">
                              {matchedMark.rubricValue}
                            </span>
                          ) : (
                            <span className="text-slate-900 text-xs px-2 py-0.5 bg-slate-50 border border-slate-200 rounded font-bold">
                              {matchedMark.marksObtained}%
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-[9px] bg-amber-50 text-amber-700 px-2.5 py-1 border border-amber-100 rounded-md">
                            <AlertCircle className="w-3 h-3 text-amber-600 animate-pulse" />
                            <span>No Mark Posted</span>
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        {matchedMark ? (
                          isCBC ? (
                            <span className="text-[10px] text-indigo-700 font-bold uppercase bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5">
                              CBC Verified
                            </span>
                          ) : (
                            <div>
                              <span
                                className={`inline-block font-black px-2 py-0.5 rounded font-mono text-[10px] text-center w-8 ${
                                  matchedMark.marksObtained >= 75
                                    ? "bg-emerald-100 text-emerald-800"
                                    : matchedMark.marksObtained >= 50
                                      ? "bg-indigo-100 text-indigo-800"
                                      : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {getGradeForMark(matchedMark.marksObtained, sub.curriculumType)}
                              </span>
                              {matchedMark.remarks && (
                                <span className="block text-[9px] text-slate-400 mt-1 italic font-semibold max-w-[150px] truncate">
                                  "{matchedMark.remarks}"
                                </span>
                              )}
                            </div>
                          )
                        ) : (
                          <span className="text-amber-500 italic font-medium text-[10px]">Awaiting grade</span>
                        )}
                      </td>
                      <td className="p-4">
                        {matchedMark ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                            <span className="p-0.5 rounded-full bg-emerald-50 border border-emerald-200">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                            <span>Synched</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 border border-amber-100 rounded">
                            Awaiting upload
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right pr-6">
                        {isCBC ? (
                          <div className="flex items-center justify-end gap-1.5 p-1 bg-purple-50 border border-purple-150 rounded-xl max-w-xs ml-auto">
                            <select
                              id={`standalone-cbc-entry-${sub.id}`}
                              aria-label={`CBC direct choice for ${sub.name}`}
                              defaultValue={matchedMark ? matchedMark.rubricValue : "Meeting Expectation"}
                              className="bg-white border border-purple-200 p-1 rounded text-[11px] font-bold text-purple-800 outline-none cursor-pointer"
                            >
                              <option value="Exceeding Expectation">Exceeding (4 pts)</option>
                              <option value="Meeting Expectation">Meeting (3 pts)</option>
                              <option value="Approaching Expectation">Approaching (2 pts)</option>
                              <option value="Emerging Expectation">Emerging (1 pt)</option>
                            </select>
                            <button
                              onClick={() => {
                                const cbcSelect = document.getElementById(`standalone-cbc-entry-${sub.id}`) as HTMLSelectElement;
                                const cbcVal = cbcSelect?.value || "Meeting Expectation";
                                saveOverride(sub.id, 0, "Direct Standalone CBC Override", cbcVal);
                              }}
                              className="bg-purple-600 hover:bg-purple-700 text-white font-extrabold px-3 py-1 rounded-lg text-[10.5px] cursor-pointer shadow-3xs transition-colors flex items-center gap-1"
                            >
                              <Save className="w-3 h-3" />
                              <span>Save</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5 p-1 bg-rose-50/55 border border-rose-200 rounded-xl max-w-xs ml-auto">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="Score"
                              id={`standalone-score-entry-${sub.id}`}
                              defaultValue={matchedMark ? String(matchedMark.marksObtained) : ""}
                              className="w-12 bg-white border border-rose-200 p-1 text-center font-bold font-mono text-[11px] rounded-lg text-slate-900"
                            />
                            <input
                              type="text"
                              placeholder="Remarks..."
                              id={`standalone-remarks-entry-${sub.id}`}
                              defaultValue={matchedMark ? matchedMark.remarks : ""}
                              className="bg-white border border-rose-200 p-1 text-[10px] rounded-lg flex-grow max-w-[100px] text-slate-900"
                            />
                            <button
                              onClick={() => {
                                const scoreIn = document.getElementById(`standalone-score-entry-${sub.id}`) as HTMLInputElement;
                                const remarksIn = document.getElementById(`standalone-remarks-entry-${sub.id}`) as HTMLInputElement;
                                const scoreVal = Number(scoreIn?.value || 0);
                                const remarksVal = remarksIn?.value || "Administrative Direct Override";

                                if (scoreVal < 0 || scoreVal > 100) {
                                  alert("Standard scores must range from 0 to 100%");
                                  return;
                                }

                                saveOverride(sub.id, scoreVal, remarksVal);
                              }}
                              className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold px-3 py-1 rounded-lg text-[10.5px] cursor-pointer shadow-3xs transition-colors flex items-center gap-1 whitespace-nowrap"
                            >
                              <Save className="w-3 h-3" />
                              <span>Override</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Footer audit trace block */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 text-xs text-slate-500 font-medium flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>
            Total Cohort Subjects: <strong className="text-slate-800">{subjects.length}</strong> • Audit Status: <strong className="text-emerald-600 font-extrabold">Active direct-access editing mode</strong>
          </span>
          <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400">
            <RefreshCw className="w-3 h-3 animate-spin text-indigo-500" />
            <span>Database synchronized instantly in real time</span>
          </span>
        </div>

      </div>
    </div>
  );
}
