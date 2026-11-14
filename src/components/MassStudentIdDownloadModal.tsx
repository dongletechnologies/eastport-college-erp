/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  IdCard,
  Download,
  Printer,
  CheckSquare,
  Square,
  Search,
  Filter,
  X,
  Sparkles,
  Layers,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileSpreadsheet,
  GraduationCap
} from "lucide-react";
import { Student, SchoolClass, ClassStream, StudentStatus, Gender } from "../types";
import {
  generateMassStudentIdCardsPdf,
  prepareStudentCardOptions,
  saveOrOpenPdf,
  sanitizeExportFilename,
  StudentIdCardOptions
} from "../utils/studentIdCardPdf";
import { formatTeacherName } from "../types";

interface MassStudentIdDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  classes: SchoolClass[];
  streams: ClassStream[];
  profile?: any;
  preSelectedStudentIds?: string[];
  logAction?: (action: string, details?: string) => void;
}

export default function MassStudentIdDownloadModal({
  isOpen,
  onClose,
  students,
  classes,
  streams,
  profile,
  preSelectedStudentIds = [],
  logAction = () => {}
}: MassStudentIdDownloadModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("All");
  const [classFilter, setClassFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<string>("Active");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    if (preSelectedStudentIds.length > 0) {
      return new Set(preSelectedStudentIds);
    }
    // Default: select all active students
    return new Set(students.filter(s => s.status === StudentStatus.ACTIVE || (s.status as string) === "Active").map(s => s.id));
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [currentProcessingName, setCurrentProcessingName] = useState("");
  const [generationFormat, setGenerationFormat] = useState<"cr80" | "a4_sheet">("cr80");

  // Filtered student list
  const filteredStudents = useMemo(() => {
    return students.filter(st => {
      // 1. Search filter
      const matchesSearch =
        searchTerm.trim() === "" ||
        st.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        st.admissionNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (st.nationalId && st.nationalId.includes(searchTerm));

      // 2. Faculty filter
      let matchesFaculty = true;
      const cId = st.classId || "";
      if (facultyFilter === "HLTH") {
        matchesFaculty = cId.startsWith("HLTH-") || cId.startsWith("HEALTH-") || cId === "C12-CNA";
      } else if (facultyFilter === "BUS") {
        matchesFaculty = cId.startsWith("BUS-") || cId.startsWith("CBM-");
      } else if (facultyFilter === "PROF") {
        matchesFaculty = cId.startsWith("PROF-") || cId.startsWith("LANG-") || cId.startsWith("INT-") || cId.startsWith("KASNEB-") || cId.startsWith("CHRP-");
      } else if (facultyFilter === "ICT") {
        matchesFaculty = cId.startsWith("ICT-") || cId.startsWith("SOFT-") || cId.startsWith("SPEC-");
      } else if (facultyFilter === "TECH") {
        matchesFaculty = cId.startsWith("TECH-") || cId.startsWith("ENG-");
      } else if (facultyFilter === "HOSP") {
        matchesFaculty = cId.startsWith("HOSP-") || cId.startsWith("HT-") || cId.startsWith("CUL-");
      } else if (facultyFilter === "JRN") {
        matchesFaculty = cId.startsWith("JRN-") || cId.startsWith("JOURN-") || cId.startsWith("MEDIA-");
      } else if (facultyFilter === "BEAU") {
        matchesFaculty = cId.startsWith("BEAU-") || cId.startsWith("COSM-") || cId.startsWith("HAIR-") || cId.startsWith("BEAUTY-");
      }

      // 3. Class / Course filter
      const matchesClass = classFilter === "All" || st.classId === classFilter;

      // 4. Status filter
      const matchesStatus =
        statusFilter === "All" ||
        st.status === statusFilter ||
        (statusFilter === "Active" && (st.status === StudentStatus.ACTIVE || (st.status as string) === "Active"));

      return matchesSearch && matchesFaculty && matchesClass && matchesStatus;
    });
  }, [students, searchTerm, facultyFilter, classFilter, statusFilter]);

  // Selected students among filtered
  const selectedStudents = useMemo(() => {
    return filteredStudents.filter(st => selectedIds.has(st.id));
  }, [filteredStudents, selectedIds]);

  const allFilteredSelected = filteredStudents.length > 0 && filteredStudents.every(st => selectedIds.has(st.id));

  const handleToggleSelectAll = () => {
    const next = new Set(selectedIds);
    if (allFilteredSelected) {
      filteredStudents.forEach(st => next.delete(st.id));
    } else {
      filteredStudents.forEach(st => next.add(st.id));
    }
    setSelectedIds(next);
  };

  const handleToggleStudent = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  // Mass generation execution handler
  const handleExecuteMassDownload = async (layout: "cr80" | "a4_sheet") => {
    if (selectedStudents.length === 0) {
      alert("Please select at least 1 student to generate ID cards.");
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(0);
    setGenerationFormat(layout);

    try {
      const total = selectedStudents.length;
      const optionsList: StudentIdCardOptions[] = [];

      // Step 1: Prepare options, convert photos to base64 and generate QR codes
      for (let i = 0; i < total; i++) {
        const student = selectedStudents[i];
        setCurrentProcessingName(`Processing ${student.fullName} (${i + 1}/${total})...`);
        setGenerationProgress(Math.round(((i + 1) / (total * 2)) * 100));

        const opt = await prepareStudentCardOptions(student, classes, streams, profile);
        optionsList.push(opt);

        // Micro-yield to keep UI responsive
        await new Promise(r => setTimeout(r, 10));
      }

      // Step 2: Compile PDF Document
      setCurrentProcessingName(`Compiling ${total} ${layout === "cr80" ? "Dual-Sided CR80 Cards" : "A4 Printable Card Sheets"}...`);

      const doc = await generateMassStudentIdCardsPdf(optionsList, layout, (curr, tot) => {
        const pct = 50 + Math.round((curr / tot) * 50);
        setGenerationProgress(pct);
      });

      // Step 3: Trigger PDF Download
      const cohortSuffix = classFilter !== "All" ? sanitizeExportFilename(classFilter) : facultyFilter !== "All" ? facultyFilter : "ALL_STUDENTS";
      const fileSuffix = layout === "cr80" ? "CR80_PVC_CARDS" : "A4_PRINT_SHEETS";
      const filename = `MASS_STUDENT_IDS_${fileSuffix}_${cohortSuffix}_${total}_CARDS.pdf`;

      saveOrOpenPdf(doc, filename);

      logAction(
        "Mass Student ID Cards Downloaded",
        `Generated ${total} student ID cards in ${layout === "cr80" ? "CR80 PVC" : "A4 Print Sheet"} format (${filename})`
      );

      setCurrentProcessingName("Download Complete!");
      setGenerationProgress(100);

      setTimeout(() => {
        setIsGenerating(false);
      }, 1500);
    } catch (err: any) {
      console.error("Mass ID generation failed:", err);
      alert(`Error generating batch ID cards: ${err?.message || "Unknown error"}`);
      setIsGenerating(false);
    }
  };

  if (!isOpen) return null;

  const modalNode = (
    <div 
      className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-hidden font-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isGenerating) onClose();
      }}
    >
      <div 
        className="relative bg-white rounded-3xl max-w-5xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col h-[90vh] max-h-[90vh] animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* MODAL HEADER */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 border-b border-indigo-900/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shadow-inner">
              <IdCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Bulk ID Card Production Studio
                </span>
                <span className="text-slate-400 text-xs font-mono">ISO/IEC 7810 CR80 Standard</span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-white mt-0.5 flex items-center gap-2">
                <span>Mass Student ID Cards Download &amp; Print Engine</span>
              </h2>
              <p className="text-xs text-slate-300">
                Batch generate verified, dual-sided high-definition ID cards with student photos, barcodes, and security QR codes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isGenerating}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800/80 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PROGRESS OVERLAY (When Generating) */}
        {isGenerating && (
          <div className="p-6 bg-slate-900 text-white space-y-4 border-b border-indigo-500/30 animate-fadeIn">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                <div>
                  <h4 className="text-sm font-bold text-white">Compiling High-Definition Student ID Cards...</h4>
                  <p className="text-xs text-indigo-200 mt-0.5 font-mono">{currentProcessingName}</p>
                </div>
              </div>
              <span className="text-xl font-black text-amber-400 font-mono">{generationProgress}%</span>
            </div>

            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-indigo-500 via-teal-400 to-amber-400 h-full transition-all duration-200"
                style={{ width: `${generationProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* CONTROLS & FILTER BAR */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search name or admission no..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 w-full bg-white border border-gray-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 outline-hidden font-medium"
            />
          </div>

          <select
            value={facultyFilter}
            onChange={(e) => {
              setFacultyFilter(e.target.value);
              setClassFilter("All");
            }}
            className="bg-white border border-gray-200 rounded-lg py-1.5 px-2.5 text-xs text-slate-700 focus:ring-1 focus:ring-indigo-500 outline-hidden font-medium"
          >
            <option value="All">All Faculties / Schools ({students.length})</option>
            <option value="HLTH">1. Health &amp; Social Sciences</option>
            <option value="BUS">2. Business Studies</option>
            <option value="PROF">3. Professional Studies</option>
            <option value="ICT">4. ICT &amp; Computing</option>
            <option value="TECH">5. Technical &amp; Engineering</option>
            <option value="HOSP">6. Hospitality &amp; Tourism</option>
            <option value="JRN">7. Journalism &amp; Media</option>
            <option value="BEAU">8. Cosmetology &amp; Beauty</option>
          </select>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="bg-white border border-gray-200 rounded-lg py-1.5 px-2.5 text-xs text-slate-700 focus:ring-1 focus:ring-indigo-500 outline-hidden font-medium"
          >
            <option value="All">All Academic Programs</option>
            {classes
              .filter(cl => {
                if (facultyFilter === "All") return true;
                if (facultyFilter === "HLTH") return cl.id.startsWith("HLTH-") || cl.id.startsWith("HEALTH-") || cl.id === "C12-CNA";
                if (facultyFilter === "BUS") return cl.id.startsWith("BUS-") || cl.id.startsWith("CBM-");
                if (facultyFilter === "PROF") return cl.id.startsWith("PROF-") || cl.id.startsWith("LANG-") || cl.id.startsWith("INT-") || cl.id.startsWith("KASNEB-") || cl.id.startsWith("CHRP-");
                if (facultyFilter === "ICT") return cl.id.startsWith("ICT-") || cl.id.startsWith("SOFT-") || cl.id.startsWith("SPEC-");
                if (facultyFilter === "TECH") return cl.id.startsWith("TECH-") || cl.id.startsWith("ENG-");
                if (facultyFilter === "HOSP") return cl.id.startsWith("HOSP-") || cl.id.startsWith("HT-") || cl.id.startsWith("CUL-");
                if (facultyFilter === "JRN") return cl.id.startsWith("JRN-") || cl.id.startsWith("JOURN-") || cl.id.startsWith("MEDIA-");
                if (facultyFilter === "BEAU") return cl.id.startsWith("BEAU-") || cl.id.startsWith("COSM-") || cl.id.startsWith("HAIR-") || cl.id.startsWith("BEAUTY-");
                return true;
              })
              .map(cl => (
                <option key={cl.id} value={cl.id}>
                  {cl.name}
                </option>
              ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-gray-200 rounded-lg py-1.5 px-2.5 text-xs text-slate-700 focus:ring-1 focus:ring-indigo-500 outline-hidden font-medium"
          >
            <option value="Active">Active Students Only</option>
            <option value="All">All Statuses</option>
            <option value={StudentStatus.GRADUATED}>Graduated Alumni</option>
            <option value={StudentStatus.SUSPENDED}>Suspended</option>
          </select>
        </div>

        {/* SELECTION STATS & ACTIONS HEADER */}
        <div className="px-5 py-2.5 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="flex items-center gap-1.5 font-bold text-slate-800 hover:text-indigo-600 cursor-pointer"
            >
              {allFilteredSelected ? (
                <CheckSquare className="w-4 h-4 text-indigo-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>{allFilteredSelected ? "Deselect All Filtered" : "Select All Filtered"}</span>
            </button>

            <span className="text-slate-300">|</span>

            <span className="font-bold text-indigo-900">
              {selectedStudents.length} of {filteredStudents.length} Students Selected
            </span>

            <span className="text-slate-400 text-[11px]">
              ({Math.ceil(selectedStudents.length / 8)} A4 Sheets • {selectedStudents.length * 2} CR80 Pages)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds(new Set(students.map(s => s.id)))}
              className="px-2.5 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
            >
              Select All ({students.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="px-2.5 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        {/* CANDIDATES DIRECTORY TABLE LIST */}
        <div className="overflow-y-auto flex-1 p-4 divide-y divide-slate-100">
          {filteredStudents.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <IdCard className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-600">No students match current filters.</p>
              <p className="text-xs text-slate-400 mt-1">Try clearing your search term or selecting All Faculties.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredStudents.map(student => {
                const isSelected = selectedIds.has(student.id);
                const cls = classes.find(c => c.id === student.classId);

                return (
                  <div
                    key={student.id}
                    onClick={() => handleToggleStudent(student.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      isSelected
                        ? "bg-indigo-50/50 border-indigo-300 shadow-xs"
                        : "bg-white border-slate-200 hover:border-slate-300 opacity-70"
                    }`}
                  >
                    <div className="mt-0.5">
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="font-extrabold text-slate-900 text-xs truncate">
                          {student.fullName}
                        </p>
                        <span className={`text-[8.5px] px-1.5 py-0.2 rounded font-bold uppercase ${
                          student.status === "Active" || student.status === StudentStatus.ACTIVE
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-700"
                        }`}>
                          {student.status || "Active"}
                        </span>
                      </div>

                      <p className="font-mono text-[10.5px] text-indigo-700 font-bold mt-0.5">
                        {student.admissionNo}
                      </p>

                      <p className="text-[10px] text-slate-500 truncate mt-0.5">
                        {cls?.name || student.classId || "TVETA Course"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* MODAL FOOTER ACTIONS */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600">
            <strong>{selectedStudents.length}</strong> student ID cards queued for download.
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              disabled={isGenerating || selectedStudents.length === 0}
              onClick={() => handleExecuteMassDownload("a4_sheet")}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              title="Download A4 sheets with 8 cards per page and cutting crop marks"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Download A4 Printable Sheets (8 Cards/Page)</span>
            </button>

            <button
              type="button"
              disabled={isGenerating || selectedStudents.length === 0}
              onClick={() => handleExecuteMassDownload("cr80")}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              title="Download continuous dual-sided CR80 pages for plastic card PVC printers"
            >
              <Download className="w-4 h-4" />
              <span>Download CR80 PVC Cards PDF</span>
            </button>

            <button
              type="button"
              disabled={isGenerating}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-800 text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}
