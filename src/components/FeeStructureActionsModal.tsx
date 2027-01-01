import React, { useState, useEffect } from "react";
import {
  BookOpen,
  X,
  Edit,
  Check,
  Sparkles,
  Eye,
  Download,
  Printer,
  Users,
  Lock,
  Copy,
  Trash2,
} from "lucide-react";
import { FeeStructure, SchoolProfile } from "../types";
import { EASTPORT_SCHOOLS, EastportCollegeDatabase } from "../db";
import {
  downloadOfficialFeeStructurePDF,
  printOfficialFeeStructure,
} from "../lib/generateFeeStructurePDF";

interface FeeStructureActionsModalProps {
  structure: FeeStructure;
  feeStructures: FeeStructure[];
  profile?: SchoolProfile;
  canEditFees: boolean;
  onClose: () => void;
  onUpdateFeeStructures: (updated: FeeStructure[]) => void;
  onSelectUpdatedStructure: (updated: FeeStructure) => void;
  onPreview: (s: FeeStructure) => void;
  onBillCohort: (s: FeeStructure) => void;
  onOpenVoteHeadEditor: (s: FeeStructure) => void;
  onClone: (s: FeeStructure) => void;
  onDelete: (id: string) => void;
  onToast: (text: string, type?: "success" | "warning" | "info") => void;
}

export const FeeStructureActionsModal: React.FC<FeeStructureActionsModalProps> = ({
  structure,
  feeStructures,
  profile,
  canEditFees,
  onClose,
  onUpdateFeeStructures,
  onSelectUpdatedStructure,
  onPreview,
  onBillCohort,
  onOpenVoteHeadEditor,
  onClone,
  onDelete,
  onToast,
}) => {
  const [actionsEditMode, setActionsEditMode] = useState(false);
  const [draft, setDraft] = useState({
    code: structure.code || "",
    title: structure.title || "",
    facultyDepartment: structure.facultyDepartment || EASTPORT_SCHOOLS[0],
    level: ((structure.level as any) || "Diploma") as "Certificate" | "Diploma" | "Artisan" | "Short Course",
    durationTerms: structure.durationTerms || "6 Months (2 Terms)",
    entryRequirement: structure.entryRequirement || "KCSE D & Above",
    examBody: structure.examBody || "KNEC / TVET CDACC",
    practicalFeePerTerm: structure.practicalFeePerTerm !== undefined ? String(structure.practicalFeePerTerm) : "",
    perSubjectRate: structure.perSubjectRate !== undefined ? String(structure.perSubjectRate) : "",
    academicYear: structure.academicYear || "2026/2027",
    modeOfStudy: ((structure.modeOfStudy as any) || "Regular Full-Time (Day)") as
      | "Regular Full-Time (Day)"
      | "Boarding Resident"
      | "Weekend / Evening"
      | "Distance / Virtual",
    status: ((structure.status as any) || "Approved") as "Approved" | "Draft",
  });

  useEffect(() => {
    setActionsEditMode(false);
    setDraft({
      code: structure.code || "",
      title: structure.title || "",
      facultyDepartment: structure.facultyDepartment || EASTPORT_SCHOOLS[0],
      level: ((structure.level as any) || "Diploma") as "Certificate" | "Diploma" | "Artisan" | "Short Course",
      durationTerms: structure.durationTerms || "6 Months (2 Terms)",
      entryRequirement: structure.entryRequirement || "KCSE D & Above",
      examBody: structure.examBody || "KNEC / TVET CDACC",
      practicalFeePerTerm: structure.practicalFeePerTerm !== undefined ? String(structure.practicalFeePerTerm) : "",
      perSubjectRate: structure.perSubjectRate !== undefined ? String(structure.perSubjectRate) : "",
      academicYear: structure.academicYear || "2026/2027",
      modeOfStudy: ((structure.modeOfStudy as any) || "Regular Full-Time (Day)") as
        | "Regular Full-Time (Day)"
        | "Boarding Resident"
        | "Weekend / Evening"
        | "Distance / Virtual",
      status: ((structure.status as any) || "Approved") as "Approved" | "Draft",
    });
  }, [structure]);

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditFees) return;
    if (!draft.title.trim()) {
      onToast("Programme name is required.", "warning");
      return;
    }
    const updatedStruct: FeeStructure = {
      ...structure,
      code: draft.code.trim() || structure.code,
      title: draft.title.trim(),
      facultyDepartment: draft.facultyDepartment,
      level: draft.level,
      durationTerms: draft.durationTerms.trim() || undefined,
      entryRequirement: draft.entryRequirement.trim() || undefined,
      examBody: draft.examBody.trim() || undefined,
      practicalFeePerTerm: draft.practicalFeePerTerm.trim() === "" ? undefined : Number(draft.practicalFeePerTerm),
      perSubjectRate: draft.perSubjectRate.trim() === "" ? undefined : Number(draft.perSubjectRate),
      academicYear: draft.academicYear.trim() || "2026/2027",
      modeOfStudy: draft.modeOfStudy,
      status: draft.status,
      lastUpdated: new Date().toISOString(),
    };
    const updatedList = feeStructures.map((f) => (f.id === updatedStruct.id ? updatedStruct : f));
    EastportCollegeDatabase.save("fee_structures", updatedList);
    onUpdateFeeStructures(updatedList);
    onSelectUpdatedStructure(updatedStruct);
    setActionsEditMode(false);
    onToast(`Programme details for '${updatedStruct.code || updatedStruct.title}' updated successfully!`, "success");
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div
        className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] border border-slate-200 shadow-2xl overflow-hidden animate-scaleUp flex flex-col"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-emerald-800/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center border border-emerald-400/40 text-emerald-300 shadow-inner shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-black tracking-tight text-white truncate">
                {structure.title || structure.code}
              </h4>
              <p className="text-[11px] text-emerald-300/80 font-mono truncate">
                Code: {structure.code} • Annual: KES {(structure.totalAnnualFee || structure.totalAmount || 0).toLocaleString()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
            title="Close actions popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-header mode switcher */}
        {canEditFees && (
          <div className="px-4 sm:px-5 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActionsEditMode(false)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  !actionsEditMode
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:text-slate-900"
                }`}
              >
                Programme Details &amp; Actions
              </button>
              <button
                type="button"
                onClick={() => setActionsEditMode(true)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer inline-flex items-center gap-1 ${
                  actionsEditMode
                    ? "bg-amber-500 text-slate-950 shadow-2xs"
                    : "bg-white text-amber-800 border border-amber-200 hover:bg-amber-50"
                }`}
              >
                <Edit className="w-3 h-3" />
                <span>Edit Programme Details</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenVoteHeadEditor(structure);
              }}
              className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
            >
              Vote-Head Matrix →
            </button>
          </div>
        )}

        {actionsEditMode && canEditFees ? (
          <form onSubmit={handleSaveDetails} className="p-4 sm:p-5 space-y-3 bg-slate-50/50 overflow-y-auto flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Code *</label>
                <input
                  type="text"
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-mono font-bold text-slate-900"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Academic Year</label>
                <input
                  type="text"
                  value={draft.academicYear}
                  onChange={(e) => setDraft({ ...draft, academicYear: e.target.value })}
                  placeholder="2026/2027"
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-900"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Programme Name *</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-900"
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Faculty / School</label>
                <select
                  value={draft.facultyDepartment}
                  onChange={(e) => setDraft({ ...draft, facultyDepartment: e.target.value })}
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-800"
                >
                  {EASTPORT_SCHOOLS.map((sch) => (
                    <option key={sch} value={sch}>{sch}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Award Level</label>
                <select
                  value={draft.level}
                  onChange={(e) => setDraft({ ...draft, level: e.target.value as any })}
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-800"
                >
                  <option value="Diploma">Diploma</option>
                  <option value="Certificate">Certificate</option>
                  <option value="Artisan">Artisan</option>
                  <option value="Short Course">Short Course</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Duration</label>
                <input
                  type="text"
                  value={draft.durationTerms}
                  onChange={(e) => setDraft({ ...draft, durationTerms: e.target.value })}
                  placeholder="6 Months (2 Terms)"
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">KCSE Entry Requirement</label>
                <input
                  type="text"
                  value={draft.entryRequirement}
                  onChange={(e) => setDraft({ ...draft, entryRequirement: e.target.value })}
                  placeholder="KCSE D & D+ (or D and Above)"
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-800"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Examining Body</label>
                <input
                  type="text"
                  value={draft.examBody}
                  onChange={(e) => setDraft({ ...draft, examBody: e.target.value })}
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Practicals / Term (KES)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.practicalFeePerTerm}
                  onChange={(e) => setDraft({ ...draft, practicalFeePerTerm: e.target.value })}
                  placeholder="5000"
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-mono font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Status</label>
                <select
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value as any })}
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-800"
                >
                  <option value="Approved">Approved</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Mode of Study</label>
              <select
                value={draft.modeOfStudy}
                onChange={(e) => setDraft({ ...draft, modeOfStudy: e.target.value as any })}
                className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-800"
              >
                <option value="Regular Full-Time (Day)">Regular Full-Time (Day)</option>
                <option value="Boarding Resident">Boarding Resident</option>
                <option value="Weekend / Evening">Weekend / Evening</option>
                <option value="Distance / Virtual">Distance / Virtual</option>
              </select>
            </div>
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setActionsEditMode(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Details</span>
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Academic Specifications Grid (moved out of table rows for clean readability) */}
            <div className="px-4 sm:px-5 py-3 bg-slate-100/80 border-b border-slate-200 space-y-2 shrink-0">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1.5 text-[11px]">
                <div>
                  <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Faculty / School</span>
                  <span className="font-bold text-slate-800 truncate block">{structure.facultyDepartment || "Eastport Faculty"}</span>
                </div>
                <div>
                  <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Award Level</span>
                  <span className="font-bold text-slate-800">{structure.level || "Diploma"}</span>
                </div>
                <div>
                  <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Duration</span>
                  <span className="font-semibold text-sky-800">{structure.durationTerms || "8 Terms"}</span>
                </div>
                <div>
                  <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Entry Requirement</span>
                  <span className="font-semibold text-amber-900">{structure.entryRequirement || "Standard Entry"}</span>
                </div>
                <div>
                  <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Practicals Levy</span>
                  <span className="font-bold text-purple-800">
                    {structure.practicalFeePerTerm || (structure.practicalRequirements && structure.practicalRequirements.length > 0)
                      ? `KES ${(structure.practicalFeePerTerm || 5000).toLocaleString()}/Term`
                      : "Standard / N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Academic Year &amp; Exam</span>
                  <span className="font-semibold text-slate-700">{structure.academicYear || "2026/2027"} • {structure.examBody || "KNEC / CDACC"}</span>
                </div>
              </div>
              {structure.perSubjectRate && (
                <div className="inline-block text-[10px] bg-emerald-50 text-emerald-900 font-bold px-2 py-0.5 rounded border border-emerald-300">
                  Per-Subject Rate: KES {structure.perSubjectRate.toLocaleString()} / Subject
                </div>
              )}
            </div>

            {/* Modal Body: Actions & Toolkits */}
            <div className="p-4 sm:p-5 space-y-2.5 bg-slate-50/50 overflow-y-auto flex-1">
              {((structure.practicalRequirements && structure.practicalRequirements.length > 0) ||
                (structure.uniformRequirements && structure.uniformRequirements.length > 0)) && (
                <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl text-xs space-y-2.5 shadow-xs">
                  <div className="flex items-center justify-between text-amber-950 font-black">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      Prescribed Practical Toolkits &amp; Official Uniforms
                    </span>
                    <span className="text-[10px] bg-amber-200/80 px-2 py-0.5 rounded text-amber-950 font-mono font-bold">
                      Levy: KES {(structure.practicalFeePerTerm || 5000).toLocaleString()}/Term
                    </span>
                  </div>
                  {structure.practicalRequirements && structure.practicalRequirements.length > 0 && (
                    <div>
                      <span className="text-[11px] font-bold text-amber-950 block mb-1">Required Practical Tools &amp; Textbooks:</span>
                      <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-700">
                        {structure.practicalRequirements.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {structure.uniformRequirements && structure.uniformRequirements.length > 0 && (
                    <div className="pt-2 border-t border-amber-200/60">
                      <span className="text-[11px] font-bold text-amber-950 block mb-1">Official Faculty Attire &amp; PPE:</span>
                      <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-700">
                        {structure.uniformRequirements.map((u, i) => (
                          <li key={i}>{u}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPreview(structure);
                }}
                className="w-full text-left p-3.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-slate-900 text-slate-700 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                  <Eye className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-black text-slate-900">Preview Official Schedule</strong>
                    <span className="text-[10px] bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded-full uppercase">Breakdown</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Inspect complete term breakdown, payment milestones &amp; bank rules.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  downloadOfficialFeeStructurePDF(structure, profile);
                }}
                className="w-full text-left p-3.5 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 group-hover:bg-emerald-600 text-emerald-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                  <Download className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-black text-slate-900 group-hover:text-emerald-950">Download Official PDF</strong>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full uppercase">PDF Export</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Generate high-resolution printable PDF schedule with letterhead.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  printOfficialFeeStructure(structure, profile);
                }}
                className="w-full text-left p-3.5 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-100 group-hover:bg-indigo-600 text-indigo-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                  <Printer className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-black text-slate-900 group-hover:text-indigo-950">Print Official Document</strong>
                    <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-2 py-0.5 rounded-full uppercase">Direct Print</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Send directly to connected printer or save as A4 printout.</p>
                </div>
              </button>

              {canEditFees ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBillCohort(structure);
                  }}
                  className="w-full text-left p-3.5 bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-100 group-hover:bg-teal-600 text-teal-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-black text-slate-900 group-hover:text-teal-950">Bill Cohort Students</strong>
                      <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded-full uppercase">Invoicing</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Apply this fee schedule across enrolled learners and post debit ledgers.</p>
                  </div>
                </button>
              ) : (
                <div className="w-full text-left p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3.5 opacity-60 cursor-not-allowed">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <strong className="text-xs font-bold text-slate-500 block">Bill Cohort &amp; Editing Restricted</strong>
                    <span className="text-[11px] text-slate-400 block">Requires Finance or System Administrator Authority</span>
                  </div>
                </div>
              )}

              {canEditFees && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVoteHeadEditor(structure);
                  }}
                  className="w-full text-left p-3.5 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-100 group-hover:bg-amber-500 text-amber-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Edit className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-black text-slate-900 group-hover:text-amber-950">Edit Fee Structure &amp; Vote-Heads</strong>
                      <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full uppercase">Full Editor</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Update tuition amounts, add/remove voteheads &amp; installment milestones.</p>
                  </div>
                </button>
              )}

              {canEditFees && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onClone(structure);
                  }}
                  className="w-full text-left p-3.5 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-100 group-hover:bg-blue-600 text-blue-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Copy className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-black text-slate-900 group-hover:text-blue-950">Clone Structure as Template</strong>
                      <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full uppercase">Duplicate</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Create a duplicate copy for a new cohort or intake stream.</p>
                  </div>
                </button>
              )}

              {canEditFees && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onDelete(structure.id);
                  }}
                  className="w-full text-left p-3.5 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-rose-100 group-hover:bg-rose-600 text-rose-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Trash2 className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-black text-rose-700 group-hover:text-rose-900">Delete Fee Structure</strong>
                      <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full uppercase">Remove</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Permanently remove this fee structure from the active database.</p>
                  </div>
                </button>
              )}
            </div>

            <div className="p-3 bg-slate-100 border-t border-slate-200 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
