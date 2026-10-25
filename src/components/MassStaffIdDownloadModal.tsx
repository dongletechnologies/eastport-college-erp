/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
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
  Briefcase,
  GraduationCap
} from "lucide-react";
import { Staff, Gender } from "../types";
import {
  generateMassStaffIdCardsPdf,
  prepareStaffCardOptions,
  saveOrOpenPdf,
  sanitizeExportFilename,
  StaffIdCardOptions
} from "../utils/staffIdCardPdf";
import { formatTeacherName } from "../types";
import { formatDualRoleTitle, isTeachingRole } from "../lib/roleCapabilities";

interface MassStaffIdDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  staff: Staff[];
  profile?: any;
  initialSelectedStaffIds?: string[];
  defaultTypeFilter?: "All" | "Teaching" | "Non-Teaching";
}

export const MassStaffIdDownloadModal: React.FC<MassStaffIdDownloadModalProps> = ({
  isOpen,
  onClose,
  staff,
  profile,
  initialSelectedStaffIds,
  defaultTypeFilter = "All"
}) => {
  if (!isOpen) return null;

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState<"All" | "Teaching" | "Non-Teaching">(defaultTypeFilter);
  const [statusFilter, setStatusFilter] = useState("All");

  // Selection state
  const [selectedStaffIds, setSelectedStaffIds] = useState<Set<string>>(() => {
    if (initialSelectedStaffIds && initialSelectedStaffIds.length > 0) {
      return new Set(initialSelectedStaffIds);
    }
    // Default: select all active staff
    return new Set(
      staff
        .filter((st) => defaultTypeFilter === "All" || (defaultTypeFilter === "Teaching" ? (st.type === "Teaching" || st.isTeachingStaff) : st.type === "Non-Teaching"))
        .map((st) => st.id)
    );
  });

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [currentProcessingName, setCurrentProcessingName] = useState("");
  const [processingStage, setProcessingStage] = useState<"idle" | "preparing" | "generating" | "complete">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Departments List
  const departmentsList = useMemo(() => {
    const set = new Set<string>();
    staff.forEach((st) => {
      const dept = st.department || st.departmentId;
      if (dept) set.add(dept);
    });
    return Array.from(set).sort();
  }, [staff]);

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    return staff.filter((st) => {
      // 1. Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = (st.fullName || "").toLowerCase().includes(query);
        const matchesEmp = (st.employeeNo || "").toLowerCase().includes(query);
        const matchesRole = (st.role || "").toLowerCase().includes(query);
        const matchesPhone = (st.phone || "").toLowerCase().includes(query);
        const matchesEmail = (st.email || "").toLowerCase().includes(query);
        const matchesTsc = (st.tscNumber || "").toLowerCase().includes(query);
        const matchesNatId = (st.nationalId || "").toLowerCase().includes(query);
        if (!matchesName && !matchesEmp && !matchesRole && !matchesPhone && !matchesEmail && !matchesTsc && !matchesNatId) {
          return false;
        }
      }

      // 2. Department filter
      if (departmentFilter !== "All") {
        const d = st.department || st.departmentId || "";
        if (d !== departmentFilter && !d.includes(departmentFilter)) {
          return false;
        }
      }

      // 3. Staff Type filter
      if (typeFilter === "Teaching") {
        const isTeaching = st.type === "Teaching" || st.isTeachingStaff || isTeachingRole(st.role, st);
        if (!isTeaching) return false;
      } else if (typeFilter === "Non-Teaching") {
        if (st.type === "Teaching" && !st.isTeachingStaff) return false;
      }

      // 4. Status filter
      if (statusFilter !== "All") {
        if (st.status !== statusFilter) return false;
      }

      return true;
    });
  }, [staff, searchQuery, departmentFilter, typeFilter, statusFilter]);

  // Selection handlers
  const handleToggleSelectAllVisible = () => {
    const next = new Set(selectedStaffIds);
    const allVisibleSelected = filteredStaff.every((st) => next.has(st.id));

    if (allVisibleSelected) {
      filteredStaff.forEach((st) => next.delete(st.id));
    } else {
      filteredStaff.forEach((st) => next.add(st.id));
    }
    setSelectedStaffIds(next);
  };

  const handleToggleSelectStaff = (id: string) => {
    const next = new Set(selectedStaffIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedStaffIds(next);
  };

  const selectedStaffList = useMemo(() => {
    return staff.filter((st) => selectedStaffIds.has(st.id));
  }, [staff, selectedStaffIds]);

  const selectedTeachingCount = useMemo(() => {
    return selectedStaffList.filter((st) => st.type === "Teaching" || st.isTeachingStaff || isTeachingRole(st.role, st)).length;
  }, [selectedStaffList]);

  const selectedSupportCount = useMemo(() => {
    return selectedStaffList.filter((st) => st.type === "Non-Teaching" && !st.isTeachingStaff).length;
  }, [selectedStaffList]);

  const calculatedA4Sheets = useMemo(() => {
    return Math.ceil(selectedStaffList.length / 9);
  }, [selectedStaffList]);

  // Mass Generation Trigger
  const handleStartMassGeneration = async (layout: "cr80" | "a4_sheet") => {
    if (selectedStaffList.length === 0) {
      alert("Please select at least one staff member to download ID cards.");
      return;
    }

    try {
      setIsProcessing(true);
      setErrorMessage(null);
      setProgressPercent(0);
      setProcessingStage("preparing");

      // Stage 1: Async preparation of photo URLs and QR codes
      const optionsList: StaffIdCardOptions[] = [];
      const total = selectedStaffList.length;

      for (let i = 0; i < total; i++) {
        const st = selectedStaffList[i];
        setCurrentProcessingName(st.fullName);
        setProgressPercent(Math.round(((i + 1) / total) * 50));

        const opt = await prepareStaffCardOptions(st, profile);
        optionsList.push(opt);
        await new Promise((r) => setTimeout(r, 0));
      }

      // Stage 2: Synchronous PDF Compilation
      setProcessingStage("generating");
      const doc = await generateMassStaffIdCardsPdf(
        optionsList,
        layout,
        (completed, totalCards, currentName) => {
          setCurrentProcessingName(currentName);
          const percent = 50 + Math.round((completed / totalCards) * 50);
          setProgressPercent(Math.min(percent, 99));
        }
      );

      // Stage 3: Save / Trigger Download
      setProgressPercent(100);
      setProcessingStage("complete");

      const timestamp = new Date().toISOString().slice(0, 10);
      const layoutLabel = layout === "cr80" ? "CR80_PVC_CARDS" : "A4_PRINTABLE_SHEETS";
      const filename = `MASS_STAFF_ID_CARDS_${layoutLabel}_${optionsList.length}_STAFF_${timestamp}.pdf`;

      saveOrOpenPdf(doc, filename);

      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStage("idle");
        setProgressPercent(0);
        setCurrentProcessingName("");
      }, 1200);
    } catch (err: any) {
      console.error("Mass Staff ID Generation Error:", err);
      setErrorMessage(err.message || "Failed to generate mass staff ID cards PDF.");
      setIsProcessing(false);
      setProcessingStage("idle");
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-5">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full overflow-hidden animate-fadeIn text-slate-700 font-sans text-xs flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/40">
              <IdCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-white">
                  Mass Staff ID Card Generation &amp; Print Suite
                </h3>
                <span className="bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-amber-400/30">
                  CR80 &amp; A4 Duplex
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Batch generate official portrait CR80 PVC badges or 9-card A4 double-sided printing sheets for faculty and support staff.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="text-slate-400 hover:text-white p-2 rounded-full hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
            title="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Banner (When compiling) */}
        {isProcessing && (
          <div className="bg-amber-500/10 border-b border-amber-200 p-4 animate-fadeIn">
            <div className="flex items-center justify-between mb-2 text-xs">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-amber-600 animate-spin" />
                <span className="font-bold text-slate-800">
                  {processingStage === "preparing"
                    ? `Pre-computing photo avatars & QR codes: ${currentProcessingName}`
                    : `Rendering vector badge pages: ${currentProcessingName}`}
                </span>
              </div>
              <span className="font-mono font-black text-amber-800 text-sm">
                {progressPercent}%
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-amber-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="bg-rose-50 border-b border-rose-200 p-3 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Filter Controls Bar */}
        <div className="bg-slate-50/80 p-4 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search staff name, emp no, role, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 w-full bg-white border border-gray-200 rounded-lg text-xs focus:ring-1 focus:ring-amber-500 outline-hidden font-medium"
            />
          </div>

          {/* Department Filter */}
          <div>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-lg py-1.5 px-2.5 text-xs text-slate-700 focus:ring-1 focus:ring-amber-500 outline-hidden font-medium"
            >
              <option value="All">All Departments ({staff.length})</option>
              {departmentsList.map((d) => (
                <option key={d} value={d}>
                  {d} ({staff.filter((s) => (s.department || s.departmentId) === d).length})
                </option>
              ))}
            </select>
          </div>

          {/* Staff Type Filter */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full bg-white border border-gray-200 rounded-lg py-1.5 px-2.5 text-xs text-slate-700 focus:ring-1 focus:ring-amber-500 outline-hidden font-medium"
            >
              <option value="All">All Staff Types ({staff.length})</option>
              <option value="Teaching">
                Teaching Faculty / Lecturers ({staff.filter((s) => s.type === "Teaching" || s.isTeachingStaff || isTeachingRole(s.role, s)).length})
              </option>
              <option value="Non-Teaching">
                Non-Teaching / Support Staff ({staff.filter((s) => s.type === "Non-Teaching").length})
              </option>
            </select>
          </div>

          {/* Employment Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-lg py-1.5 px-2.5 text-xs text-slate-700 focus:ring-1 focus:ring-amber-500 outline-hidden font-medium"
            >
              <option value="All">All Employment Statuses</option>
              <option value="Active">Active On Duty ({staff.filter((s) => s.status === "Active").length})</option>
              <option value="On Leave">On Leave ({staff.filter((s) => s.status === "On Leave").length})</option>
              <option value="Suspended">Suspended ({staff.filter((s) => s.status === "Suspended").length})</option>
              <option value="Resigned">Resigned ({staff.filter((s) => s.status === "Resigned").length})</option>
            </select>
          </div>
        </div>

        {/* Selection Bar & Summary Metrics */}
        <div className="bg-slate-100/70 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs font-sans">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleSelectAllVisible}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white hover:bg-slate-50 border border-slate-300 font-bold text-slate-700 transition-colors cursor-pointer text-[11px]"
            >
              {filteredStaff.length > 0 && filteredStaff.every((st) => selectedStaffIds.has(st.id)) ? (
                <>
                  <CheckSquare className="w-3.5 h-3.5 text-amber-600" />
                  <span>Deselect Visible ({filteredStaff.length})</span>
                </>
              ) : (
                <>
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                  <span>Select All Visible ({filteredStaff.length})</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSelectedStaffIds(new Set())}
              className="text-[11px] text-slate-500 hover:text-slate-800 underline font-medium cursor-pointer"
            >
              Clear All Selections
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 text-amber-300 font-mono font-bold text-[11px]">
              <Users className="w-3 h-3 text-amber-400" />
              <span>{selectedStaffList.length} Selected</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10.5px] font-bold">
              <GraduationCap className="w-3 h-3" />
              <span>{selectedTeachingCount} Faculty</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[10.5px] font-bold">
              <Briefcase className="w-3 h-3" />
              <span>{selectedSupportCount} Support</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold">
              <Layers className="w-3 h-3" />
              <span>{calculatedA4Sheets} A4 Sheets (9 Cards/Page)</span>
            </span>
          </div>
        </div>

        {/* Staff Table List */}
        <div className="flex-1 overflow-y-auto min-h-[260px] max-h-[46vh] divide-y divide-slate-100">
          <table className="w-full text-left text-slate-600 border-collapse">
            <thead className="bg-slate-50 sticky top-0 z-10 text-[11px] font-bold text-slate-700 border-b border-slate-200">
              <tr>
                <th className="p-2.5 w-10 text-center">Select</th>
                <th className="p-2.5">Emp No</th>
                <th className="p-2.5">Staff Name &amp; Title</th>
                <th className="p-2.5">Role &amp; Specialization</th>
                <th className="p-2.5">Department</th>
                <th className="p-2.5">Type</th>
                <th className="p-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 italic">
                    No staff members match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((st) => {
                  const isSelected = selectedStaffIds.has(st.id);
                  const isTeaching = st.type === "Teaching" || st.isTeachingStaff || isTeachingRole(st.role, st);

                  return (
                    <tr
                      key={st.id}
                      onClick={() => handleToggleSelectStaff(st.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? "bg-amber-50/50 hover:bg-amber-100/40" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="p-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectStaff(st.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="w-4 h-4 text-amber-600 rounded border-gray-300 focus:ring-amber-500 cursor-pointer"
                        />
                      </td>
                      <td className="p-2.5 font-mono font-bold text-indigo-700">
                        {st.employeeNo || "PENDING"}
                      </td>
                      <td className="p-2.5 font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>{formatTeacherName(st.fullName, st.gender)}</span>
                          {st.isTeachingStaff && st.type !== "Teaching" && (
                            <span className="bg-indigo-100 text-indigo-800 text-[8.5px] px-1.5 py-0.5 rounded font-mono font-bold">
                              Dual-Role
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-2.5">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800">
                            {formatDualRoleTitle(st, (st.role || "Lecturer").replace(/\s*Teacher$/i, ""))}
                          </span>
                          {st.specializations && st.specializations.length > 0 && (
                            <span className="text-[9.5px] text-slate-400 font-mono">
                              {st.specializations.join(" • ")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-2.5 text-slate-600 font-medium">
                        {(st.department || st.departmentId || "Academic Faculty").replace("DEPT-", "")}
                      </td>
                      <td className="p-2.5">
                        <span
                          className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                            isTeaching ? "bg-indigo-50 text-indigo-700 border border-indigo-200" : "bg-teal-50 text-teal-700 border border-teal-200"
                          }`}
                        >
                          {isTeaching ? "Teaching" : "Support"}
                        </span>
                      </td>
                      <td className="p-2.5">
                        <span
                          className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                            st.status === "Active"
                              ? "bg-emerald-100 text-emerald-800"
                              : st.status === "On Leave"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {st.status || "Active"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Modal Actions Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>
              Generating <strong>{selectedStaffList.length}</strong> double-sided portrait ID cards with QR Pass &amp; College Emblem.
            </span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 transition-colors cursor-pointer text-xs"
            >
              Cancel
            </button>

            {/* CR80 PVC Card Printer format */}
            <button
              type="button"
              onClick={() => handleStartMassGeneration("cr80")}
              disabled={isProcessing || selectedStaffList.length === 0}
              className="flex-1 sm:flex-initial bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs text-xs disabled:opacity-50"
              title="Download individual continuous 2-page cards for direct-to-card PVC printers"
            >
              <IdCard className="w-4 h-4 text-amber-400" />
              <span>Download CR80 PVC Cards PDF</span>
            </button>

            {/* A4 Batch Printable Sheets format */}
            <button
              type="button"
              onClick={() => handleStartMassGeneration("a4_sheet")}
              disabled={isProcessing || selectedStaffList.length === 0}
              className="flex-1 sm:flex-initial bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs text-xs disabled:opacity-50"
              title="Download A4 sheets (9 cards per page) with duplex long-edge mirroring for double-sided printers"
            >
              <Printer className="w-4 h-4" />
              <span>Download A4 Printable Sheets (9 Cards/Page)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MassStaffIdDownloadModal;
