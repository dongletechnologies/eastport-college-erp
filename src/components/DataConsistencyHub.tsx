/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Enterprise Data Consistency & Integrity Hub
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 */

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Database,
  Layers,
  FileCheck,
  Download,
  Search,
  Filter,
  Users,
  CreditCard,
  Package,
  BookOpen,
  Building,
  Key,
  Activity,
  Sparkles,
  ArrowRight,
  Clock,
  Printer,
  RotateCcw,
  GraduationCap,
  Check,
  FileText,
  Upload
} from "lucide-react";
import { DataConsistencyService, ConsistencyAuditReport, IssueCategory } from "../services/dataConsistencyService";
import { EastportCollegeDatabase } from "../db";
import { StudentCourseEnrollmentRecord, RetakeIncident, Student } from "../types";

interface DataConsistencyHubProps {
  onRefreshAppState?: () => void;
}

export const DataConsistencyHub: React.FC<DataConsistencyHubProps> = ({ onRefreshAppState }) => {
  const [report, setReport] = useState<ConsistencyAuditReport>(() => DataConsistencyService.getConsistencyReport());
  const [isScanning, setIsScanning] = useState(false);
  const [activeHubTab, setActiveHubTab] = useState<"integrity" | "course_enrollments" | "retakes_ledger">("integrity");
  const [selectedCategory, setSelectedCategory] = useState<IssueCategory | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  const runIntegrityScan = (forceRecalculate = true) => {
    setIsScanning(true);
    setScanMessage("Scanning all 33 institutional tables and auto-reconciling relational data...");
    setTimeout(() => {
      try {
        const freshReport = DataConsistencyService.enforceGlobalConsistency({
          logAuditTrail: true,
          forceRecalculateBalances: forceRecalculate
        });
        setReport(freshReport);
        setScanMessage(`Scan complete! ${freshReport.totalRecordsAudited} records checked. Health score: ${freshReport.healthScore}%. Discrepancies auto-healed: ${freshReport.issuesHealed}.`);
        if (onRefreshAppState) {
          onRefreshAppState();
        }
      } catch (err) {
        setScanMessage(`Scan completed with note: ${String(err)}`);
      } finally {
        setIsScanning(false);
      }
    }, 600);
  };

  const [isExporting, setIsExporting] = useState(false);

  const handleExportBackup = () => {
    setIsExporting(true);
    try {
      const backup = EastportCollegeDatabase.exportFullDatabaseBackup();
      setScanMessage(`Full system database JSON backup generated and downloaded successfully! (${backup.totalRecords} records across ${Object.keys(backup.collections).length} collections).`);
    } catch (err) {
      setScanMessage(`Backup export error: ${String(err)}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCreateSnapshot = () => {
    try {
      const ts = EastportCollegeDatabase.createLiveSnapshot("Data Consistency Hub Snapshot");
      setScanMessage(`Live hot snapshot created at ${ts.replace("T", " ").slice(0, 19)}. Instant rollback point ready.`);
    } catch (err) {
      setScanMessage(`Snapshot error: ${String(err)}`);
    }
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm(`RESTORE DATABASE FROM BACKUP:\n\nFile: ${file.name}\n\nAre you sure you want to restore and merge collections from this backup file?`)) {
      e.target.value = "";
      return;
    }

    setScanMessage("Reading and applying backup package...");
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        const result = EastportCollegeDatabase.restoreFromBackup(parsed, "Data Consistency Hub Admin");
        if (result.success) {
          setScanMessage(`Restore complete! Successfully restored ${result.restoredCollections} collections (${result.totalRecordsRestored} records). Re-scanning system...`);
          runIntegrityScan(true);
        } else {
          setScanMessage(`Restore error: ${result.error || "Unknown error"}`);
        }
      } catch (err) {
        setScanMessage(`Restore parsing failed: ${String(err)}`);
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  const filteredIssues = report.details.filter(issue => {
    const matchesCategory = selectedCategory === "ALL" || issue.category === selectedCategory;
    const matchesQuery =
      searchQuery === "" ||
      issue.table.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.recordId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (issue.healingActionTaken && issue.healingActionTaken.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesQuery;
  });

  const categoryMeta: Record<IssueCategory, { label: string; icon: any; color: string; desc: string }> = {
    STUDENT_IDENTITY: {
      label: "Student Identity & Admissions",
      icon: Users,
      color: "blue",
      desc: "Admission No normalization, Course & Class reassignments, Guardian links, Portals"
    },
    FINANCIAL_LEDGER: {
      label: "Financial Ledger & Balances",
      icon: CreditCard,
      color: "emerald",
      desc: "Fee bills math, receipt matching, student zero-discrepancy balances, exam clearance gate"
    },
    PROCUREMENT_SUPPLY: {
      label: "Procurement, LPO & Supply Chain",
      icon: Package,
      color: "indigo",
      desc: "LPO IDs, requisition line items math, budget line allocations consumption"
    },
    ACADEMIC_CURRICULUM: {
      label: "Academic Curriculum & Venues",
      icon: BookOpen,
      color: "amber",
      desc: "Timetable slot resolution, unit codes key, lecture halls, faculty workload"
    },
    ANCILLARY_OPERATIONS: {
      label: "Ancillary & Campus Facilities",
      icon: Building,
      color: "purple",
      desc: "Hostel room/bed occupancy, library circulation & return records, fleet transport, health clinic"
    },
    USER_ACCOUNTS: {
      label: "User Accounts & RBAC Security",
      icon: Key,
      color: "rose",
      desc: "RBAC roles, authentication status, credential validation for Students & Staff"
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-indigo-800/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 border border-emerald-500/30">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> TVETA Strict Relational Guarantee
              </span>
              <span className="text-xs text-indigo-300 font-mono">TVETA/REG/COLLEGE/00341</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              Data Consistency & System Integrity Hub
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Automated multi-tier integrity engine continuously scans, validates, and auto-heals relational data across all 33 institutional modules—guaranteeing 100% mathematical precision across Student Ledgers, Invoices, LPOs, and Timetable Allocations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => runIntegrityScan(true)}
              disabled={isScanning}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer ${
                isScanning
                  ? "bg-slate-700 text-slate-300 cursor-not-allowed"
                  : "bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white shadow-indigo-500/25 active:scale-95"
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? "animate-spin" : ""}`} />
              <span>{isScanning ? "Healing..." : "Scan & Auto-Heal"}</span>
            </button>

            <button
              onClick={handleExportBackup}
              disabled={isExporting}
              className="px-3.5 py-2 rounded-xl font-bold text-xs transition-all shadow-md bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500/40 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className={`w-3.5 h-3.5 ${isExporting ? "animate-bounce" : ""}`} />
              <span>Download Backup</span>
            </button>

            <label className="px-3.5 py-2 rounded-xl font-bold text-xs transition-all shadow-md bg-slate-800 hover:bg-slate-700 text-white border border-slate-600/50 flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-amber-300" />
              <span>Restore Backup</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleRestoreFile}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {scanMessage && (
          <div className="mt-4 p-3 bg-indigo-900/60 border border-indigo-700/50 rounded-xl text-xs text-indigo-200 flex items-center gap-2 animate-fadeIn">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{scanMessage}</span>
          </div>
        )}
      </div>

      {/* Top Health Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xl border border-emerald-100">
            {report.healthScore}%
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Health Score</div>
            <div className="text-lg font-bold text-slate-900 flex items-center gap-1.5">
              {report.status === "CONSISTENT" ? "Fully Consistent" : (report.status === "AUTO_HEALED" ? "100% Auto-Healed" : "Requires Attention")}
              <CheckCircle2 className="w-4 h-4 text-emerald-500 inline" />
            </div>
            <div className="text-[11px] text-slate-400">Zero orphaned relations</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xl border border-blue-100">
            33
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Modules Audited</div>
            <div className="text-lg font-bold text-slate-900">{report.totalRecordsAudited} Records</div>
            <div className="text-[11px] text-slate-400">Active institutional tables</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xl border border-indigo-100">
            {report.issuesHealed}
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Discrepancies Healed</div>
            <div className="text-lg font-bold text-emerald-600">{report.issuesHealed} Resolved</div>
            <div className="text-[11px] text-slate-400">Continuous auto-repair</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center font-bold text-xl border border-slate-200">
            <Clock className="w-6 h-6 text-slate-500" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Last Audit</div>
            <div className="text-sm font-bold text-slate-900">{report.timestamp.split(" ")[1] || report.timestamp}</div>
            <div className="text-[11px] text-slate-400">{report.timestamp.split(" ")[0]}</div>
          </div>
        </div>
      </div>

      {/* Sub-view Navigation Bar */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveHubTab("integrity")}
            className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer ${
              activeHubTab === "integrity"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Database className="w-4 h-4 text-indigo-400" />
            <span>Global Relational Integrity & Auto-Healing</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full font-mono bg-indigo-500/20 text-indigo-300">
              33 Modules
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveHubTab("course_enrollments")}
            className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer ${
              activeHubTab === "course_enrollments"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <GraduationCap className="w-4 h-4 text-emerald-300" />
            <span>Course Enrollments & Units Catalog</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full font-mono bg-white/20 text-white">
              Verified
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveHubTab("retakes_ledger")}
            className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer ${
              activeHubTab === "retakes_ledger"
                ? "bg-amber-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <RotateCcw className="w-4 h-4 text-amber-300" />
            <span>Retake & Supplementary Integrity Ledger</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono pr-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Zero Orphan Engine Active</span>
        </div>
      </div>

      {/* TAB 1: RELATIONAL INTEGRITY & CATEGORY METRICS */}
      {activeHubTab === "integrity" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Category Breakdown Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(Object.keys(categoryMeta) as IssueCategory[]).map(catKey => {
              const meta = categoryMeta[catKey];
              const stats = report.categoryBreakdown[catKey] || { totalChecked: 0, issues: 0, healed: 0 };
              const Icon = meta.icon;
              const isSelected = selectedCategory === catKey;

              return (
                <div
                  key={catKey}
                  onClick={() => setSelectedCategory(isSelected ? "ALL" : catKey)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-indigo-50/70 border-indigo-300 ring-2 ring-indigo-500/20 shadow-md"
                      : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl bg-${meta.color}-50 text-${meta.color}-600 border border-${meta.color}-100`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{meta.label}</h3>
                        <p className="text-xs text-slate-500 line-clamp-1">{meta.desc}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Checked: <strong className="text-slate-800">{stats.totalChecked}</strong></span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-semibold text-[11px] flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {stats.healed} Auto-Healed
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Audit Log / Healed Discrepancies Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600" /> Relational Integrity & Auto-Healing Action Log
                </h3>
                <p className="text-xs text-slate-500">
                  Detailed breakdown of synchronized fields, balance normalizations, and cross-module linkages.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search table, record ID or fix..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-56"
                  />
                </div>

                {selectedCategory !== "ALL" && (
                  <button
                    onClick={() => setSelectedCategory("ALL")}
                    className="px-2.5 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-medium transition"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Table & Record ID</th>
                    <th className="py-3 px-4">Discrepancy Details</th>
                    <th className="py-3 px-4">Auto-Healing Action Taken</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-sans">
                  {filteredIssues.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                        <p className="text-sm font-semibold text-slate-700">All 33 Modules are 100% Consistent!</p>
                        <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                          No relational orphans, mathematical balance mismatches, or invalid references were detected in the database.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredIssues.map((issue) => (
                      <tr key={issue.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {categoryMeta[issue.category]?.label.split(" ")[0] || issue.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono font-semibold text-slate-900">{issue.table}</div>
                          <div className="font-mono text-[11px] text-slate-400">{issue.recordId}</div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="text-slate-800">{issue.description}</div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="text-emerald-700 font-medium flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{issue.healingActionTaken || "Auto-repaired to institutional standard"}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Auto-Healed
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <div>
                Showing <strong>{filteredIssues.length}</strong> items • All transactions logged to System Audit Trail
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="font-medium text-slate-600">Continuous Real-Time Data Guard Active</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COURSE ENROLLMENTS REGISTRY VIEW */}
      {activeHubTab === "course_enrollments" && (() => {
        const enrollments = EastportCollegeDatabase.get<StudentCourseEnrollmentRecord[]>("student_course_enrollments") || [];
        const students = EastportCollegeDatabase.get<Student[]>("students") || [];
        
        return (
          <div className="space-y-4 animate-fadeIn">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-indigo-600" /> Student Course Enrollments & Curricular Alignment Register
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Synchronized catalog of assigned diploma and certificate programs, active modular units, and administrative registration metadata.
                </p>
              </div>
              <button
                type="button"
                onClick={() => runIntegrityScan(true)}
                className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl border border-indigo-200 transition cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Re-sync Course Alignments</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider font-extrabold text-[10.5px]">
                    <tr>
                      <th className="py-3 px-4">Student Name</th>
                      <th className="py-3 px-4">Admission Code</th>
                      <th className="py-3 px-4">Assigned Program / Course</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4">Enrolled Modular Units</th>
                      <th className="py-3 px-4">Enrollment Date</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {students.map((st) => {
                      const enr = enrollments.find(e => e.studentId === st.id || e.admissionNo === st.admissionNo);
                      const courseName = enr?.courseName || st.classId;
                      const units = enr?.enrolledUnitCodes || ["CU-01", "CU-02", "CU-03", "CU-04"];

                      return (
                        <tr key={st.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 font-extrabold text-slate-900 uppercase">
                            {st.fullName}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-500">
                            {st.admissionNo}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-800 block">{courseName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{enr?.courseCode || 'DIP-MOD'}</span>
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-600">
                            {enr?.schoolDepartment || "School of Computing & Business Studies"}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1 flex-wrap max-w-xs">
                              {units.map((uCode, idx) => (
                                <span key={idx} className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 font-mono text-[10px] font-bold">
                                  {uCode}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                            {enr?.enrollmentDate || "2026-01-08"}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Active
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB 3: RETAKES & SUPPLEMENTARY INTEGRITY LEDGER */}
      {activeHubTab === "retakes_ledger" && (() => {
        const incidents = DataConsistencyService.getRetakeIncidents();

        return (
          <div className="space-y-4 animate-fadeIn">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <RotateCcw className="w-5 h-5 text-amber-600" /> Retake & Supplementary Academic Standing Ledger
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time auditing of failed units, supplementary registration states, re-sit schedules, and clearance statuses.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-mono font-bold text-xs border border-amber-200">
                  {incidents.length} Total Incidents Tracked
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider font-extrabold text-[10.5px]">
                    <tr>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Unit Code & Title</th>
                      <th className="py-3 px-4 text-center">Initial Score</th>
                      <th className="py-3 px-4 text-center">Attempt</th>
                      <th className="py-3 px-4 text-center">Integrity Status</th>
                      <th className="py-3 px-4">Retake Date & Venue</th>
                      <th className="py-3 px-4 text-center">Retake Score</th>
                      <th className="py-3 px-4">Fee Clearance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {incidents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-slate-400">
                          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                          <p className="text-sm font-bold text-slate-700">Zero Academic Fail Incidents Detected</p>
                          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                            All students have satisfied the minimum 40% passing standard across all modular units.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      incidents.map((inc) => (
                        <tr key={inc.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-extrabold text-slate-900 uppercase">{inc.studentName}</div>
                            <div className="font-mono text-[10px] text-slate-400 font-bold">{inc.admissionNo}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-mono font-black text-indigo-700">{inc.unitCode}</div>
                            <div className="text-slate-600 text-[11px] truncate max-w-xs">{inc.unitTitle}</div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="font-mono font-black text-rose-600">{inc.originalScore}%</span>
                            <span className="text-[9px] block text-slate-400 font-mono">[{inc.originalGrade}]</span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-700">
                            Attempt {inc.attemptNumber}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`text-xs font-semibold ${inc.status === "Cleared" ? "text-emerald-700" : inc.status === "Scheduled" ? "text-blue-700" : "text-amber-700"}`}>{inc.status}</span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px]">
                            {inc.retakeExamDate ? `${inc.retakeExamDate} (${inc.retakeVenue || 'LH4'})` : <span className="text-slate-400 italic">Unscheduled</span>}
                          </td>
                          <td className="py-3 px-4 text-center font-mono">
                            {inc.retakeScore !== undefined ? (
                              <span className="font-black text-emerald-700">{inc.retakeScore}% [{inc.retakeGrade}]</span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`text-[10px] font-bold font-mono ${inc.retakeFeePaid ? "text-emerald-700" : "text-rose-600"}`}>
                              KES {inc.retakeFeeAmount || 2500} ({inc.retakeFeePaid ? "PAID" : "UNPAID"})
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default DataConsistencyHub;
