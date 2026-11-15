import React, { useState } from "react";
import { EastportCollegeDatabase } from "../db";
import { formatDate } from "../lib/dateUtils";
import {
  ProcurementContract,
  ContractMilestone,
  ProcurementTender,
  TenderSubmission,
  TenderEvaluation,
  SupplierPerformance
} from "../types";
import {
  Calendar,
  AlertTriangle,
  Award,
  Star,
  Plus,
  Compass,
  CheckSquare,
  Square,
  Search
} from "lucide-react";

interface ContractTenderViewProps {
  role: string;
  onLog: (action: string, details: string) => void;
}

export default function ProcurementContractTenderView({ role, onLog }: ContractTenderViewProps) {
  const canEditContracts = ["Super Admin", "School Admin", "Principal", "Principal / Director", "Accountant / Bursar"].includes(role);
  // Load local state from DB
  const [contracts, setContracts] = useState<ProcurementContract[]>(() =>
    EastportCollegeDatabase.get<ProcurementContract[]>("contracts") || []
  );
  const [tenders, setTenders] = useState<ProcurementTender[]>(() =>
    EastportCollegeDatabase.get<ProcurementTender[]>("tenders") || []
  );
  const [submissions, setSubmissions] = useState<TenderSubmission[]>(() =>
    EastportCollegeDatabase.get<TenderSubmission[]>("tender_submissions") || []
  );
  const [evaluations, setEvaluations] = useState<TenderEvaluation[]>(() =>
    EastportCollegeDatabase.get<TenderEvaluation[]>("tender_evaluations") || []
  );
  const [performances, setPerformances] = useState<SupplierPerformance[]>(() =>
    EastportCollegeDatabase.get<SupplierPerformance[]>("supplier_performance") || []
  );

  // UI View tab
  const [activeSubTab, setActiveSubTab] = useState<"contracts" | "tenders" | "performance">("contracts");

  // Selection states
  const [selectedContract, setSelectedContract] = useState<ProcurementContract | null>(null);
  const [selectedTender, setSelectedTender] = useState<ProcurementTender | null>(null);
  
  // Custom alert setting inside tracker
  const [renewalAlertDays, setRenewalAlertDays] = useState<number>(90);

  // New Contract form states
  const [showAddContract, setShowAddContract] = useState(false);
  const [conTitle, setConTitle] = useState("");
  const [conSup, setConSup] = useState("Johana Siele");
  const [conValue, setConValue] = useState<number>(50000);
  const [conStart, setConStart] = useState("2026-06-01");
  const [conEnd, setConEnd] = useState("2026-12-31");

  // Helper date calculation
  const getDaysRemaining = (endDateStr: string) => {
    const end = new Date(endDateStr);
    const today = new Date();
    const diff = end.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 3600 * 24));
  };

  const handleCreateContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conTitle.trim()) return;

    const newCon: ProcurementContract = {
      id: "CTR-2026-" + Math.floor(Math.random() * 900 + 100),
      supplierId: "SUPp-" + conSup.replace(/\s+/g, ""),
      supplierName: conSup,
      title: conTitle,
      startDate: conStart,
      endDate: conEnd,
      contractValue: conValue,
      status: "Active",
      renewalAlertDays: renewalAlertDays
    };

    const updated = [newCon, ...contracts];
    setContracts(updated);
    EastportCollegeDatabase.save("contracts", updated);

    onLog("Created Contract", `Established supplier procurement contract [${newCon.id}] for ${conTitle}`);
    alert(`Success! Established service agreement ${newCon.id} for ${conTitle}. Renewal alerts configured.`);

    setConTitle("");
    setShowAddContract(false);
  };

  // Milestone toggling
  const handleToggleMilestone = (contractId: string, itemIdx: number) => {
    if (role === "System Auditor") return;
    // We can simulate updating a contract status or its checklist
    alert(`Milestone Checked! Dispatched physical performance signoff for Contract ${contractId}`);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-sans">
        <button
          onClick={() => setActiveSubTab("contracts")}
          className={`flex flex-col justify-between text-left p-4 rounded-xl border transition-all duration-200 ${
            activeSubTab === "contracts"
              ? "bg-white border-indigo-600 ring-1 ring-indigo-600/30 shadow-xs"
              : "bg-slate-50/70 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <div className="flex items-start justify-between w-full">
            <span className={`text-[11px] uppercase tracking-wider font-extrabold ${activeSubTab === "contracts" ? "text-indigo-600" : "text-slate-500"}`}>
              Contracts Ledger
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeSubTab === "contracts" ? "bg-indigo-50 text-indigo-700" : "bg-slate-200 text-slate-600"}`}>
              {contracts.length}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium mt-1">
            Legally binding agreements & renewal terms tracker
          </p>
        </button>
        <button
          onClick={() => setActiveSubTab("tenders")}
          className={`flex flex-col justify-between text-left p-4 rounded-xl border transition-all duration-200 ${
            activeSubTab === "tenders"
              ? "bg-white border-indigo-600 ring-1 ring-indigo-600/30 shadow-xs"
              : "bg-slate-50/70 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <div className="flex items-start justify-between w-full">
            <span className={`text-[11px] uppercase tracking-wider font-extrabold ${activeSubTab === "tenders" ? "text-indigo-600" : "text-slate-500"}`}>
              Tenders & Proposals
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeSubTab === "tenders" ? "bg-indigo-50 text-indigo-700" : "bg-slate-200 text-slate-600"}`}>
              {tenders.length}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium mt-1">
            Bidding registries, request specs & awards board
          </p>
        </button>
        <button
          onClick={() => setActiveSubTab("performance")}
          className={`flex flex-col justify-between text-left p-4 rounded-xl border transition-all duration-200 ${
            activeSubTab === "performance"
              ? "bg-white border-indigo-600 ring-1 ring-indigo-600/30 shadow-xs"
              : "bg-slate-50/70 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <div className="flex items-start justify-between w-full">
            <span className={`text-[11px] uppercase tracking-wider font-extrabold ${activeSubTab === "performance" ? "text-indigo-600" : "text-slate-500"}`}>
              Supplier Performance
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeSubTab === "performance" ? "bg-indigo-50 text-indigo-700" : "bg-slate-200 text-slate-600"}`}>
              Audit
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium mt-1">
            Merchant scorecard matrix & delivery speed analysis
          </p>
        </button>
      </div>

      {/* SUB TAB 1: CONTRACTS TRACKER */}
      {activeSubTab === "contracts" && (
        <div className="space-y-6 animate-scaleUp">
          {!canEditContracts && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-purple-900 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-purple-100 rounded-lg text-purple-800 font-bold">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold block text-purple-950">Contracts & Tenders — Read-Only Mode</span>
                  <span className="text-[11px] text-purple-800/90 font-medium">
                    Active role (&ldquo;{role}&rdquo;) can view active supplier contracts, MOUs, tender bids, and vendor performance scorecards. Creating or awarding contracts requires Executive authority.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-purple-200/80 text-purple-900 font-extrabold text-[10px] uppercase rounded-md tracking-wider shrink-0">
                Read Only
              </span>
            </div>
          )}

          <div className="flex justify-between items-center bg-white p-4 rounded-xl border">
            <div>
              <h3 className="text-sm font-bold text-slate-900 leading-tight">Accrual Contracts & Agreements Vault</h3>
              <p className="text-[10px] text-slate-500 font-sans tracking-wide">
                Track legally binding contracts, monitor renewal timers and check execution milestones.
              </p>
            </div>
            {canEditContracts && (
              <button
                onClick={() => setShowAddContract(!showAddContract)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 transition-colors text-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Create Contract</span>
              </button>
            )}
          </div>

          {showAddContract && (
            <form onSubmit={handleCreateContract} className="bg-white border rounded-xl p-5 space-y-4 text-xs font-sans animate-slideDown">
              <span className="font-bold text-slate-850 text-xs block border-b pb-1.5">Draft New Service Level Contract</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-605 font-bold mb-1">Contract Title Description</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Science Laboratory Reagents Supply MOU"
                    value={conTitle}
                    onChange={(e) => setConTitle(e.target.value)}
                    className="w-full bg-slate-50 p-2 border rounded-lg text-slate-800 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-605 font-bold mb-1">Assigned Vendor</label>
                  <select
                    value={conSup}
                    onChange={(e) => setConSup(e.target.value)}
                    className="w-full bg-slate-50 p-2 border rounded-lg text-slate-800"
                  >
                    <option value="Johana Siele">Johana Siele (Fuel & Lubes)</option>
                    <option value="Hillary Bett">Hillary Bett (Stationery)</option>
                    <option value="Albert Vegon">Albert Vegon (Catering & Food)</option>
                    <option value="Nancy Bett">Nancy Bett (Repairs & Hardware)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-605 font-bold mb-1">Contract Valuation (KES)</label>
                  <input
                    type="number"
                    min="1"
                    value={conValue}
                    onChange={(e) => setConValue(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 p-2 border rounded-lg text-slate-800 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-605 font-bold mb-1">Effective Date</label>
                  <input
                    type="date"
                    value={conStart}
                    onChange={(e) => setConStart(e.target.value)}
                    className="w-full bg-slate-50 p-2 border rounded-lg text-slate-800 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-605 font-bold mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={conEnd}
                    onChange={(e) => setConEnd(e.target.value)}
                    className="w-full bg-slate-50 p-2 border rounded-lg text-slate-800 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex md:items-center justify-between gap-4 pt-2 border-t flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-501">Configure Renewal Warning Alarm:</span>
                  <input
                    type="number"
                    min="1"
                    value={renewalAlertDays}
                    onChange={(e) => setRenewalAlertDays(parseInt(e.target.value) || 90)}
                    className="w-16 bg-slate-50 p-1 border rounded text-center text-xs font-bold"
                  />
                  <span>Days prior</span>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowAddContract(false)} className="bg-slate-100 hover:bg-slate-200 text-slate-705 p-2 rounded-lg font-bold">
                    Cancel
                  </button>
                  <button type="submit" className="bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-lg font-bold">
                    Involve MOU Contract
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Contracts table mapping */}
          <div className="bg-white border rounded-xl overflow-hidden shadow-3xs">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="bg-slate-100 border-b text-slate-605 font-bold uppercase text-[9px]">
                  <th className="p-3">MOU Ref</th>
                  <th className="p-3">Contract Title Description</th>
                  <th className="p-3">Merchant</th>
                  <th className="p-3">Start Date</th>
                  <th className="p-3">Expiry Date</th>
                  <th className="p-3 text-right">MOU Value</th>
                  <th className="p-3 text-center">Remaining</th>
                  <th className="p-3 text-center">Renewal alert</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((con) => {
                  const daysLeft = getDaysRemaining(con.endDate);
                  const isAlarmActive = daysLeft <= (con.renewalAlertDays || renewalAlertDays);
                  return (
                    <tr key={con.id} className={`border-b hover:bg-slate-55/40 ${isAlarmActive ? "bg-amber-500/5" : ""}`}>
                      <td className="p-3 font-bold text-slate-900">{con.id}</td>
                      <td className="p-3 font-semibold text-slate-800">{con.title}</td>
                      <td className="p-3 font-medium text-slate-600">{con.supplierName}</td>
                      <td className="p-3 text-slate-605">{formatDate(con.startDate)}</td>
                      <td className="p-3 text-slate-605">{formatDate(con.endDate)}</td>
                      <td className="p-3 text-right font-bold text-slate-900 font-mono">KES {con.contractValue.toLocaleString()}</td>
                      <td className="p-3 text-center">
                        <strong className={`font-black ${daysLeft < 30 ? "text-rose-700" : daysLeft < 90 ? "text-amber-750" : "text-slate-700"}`}>
                          {daysLeft} Days
                        </strong>
                      </td>
                      <td className="p-3 text-center">
                        {isAlarmActive ? (
                          <span className="bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded text-[9px] flex items-center gap-1 justify-center max-w-28 mx-auto leading-none animate-pulse">
                            <AlertTriangle className="w-3 h-3 text-rose-700 shrink-0" /> EXPIRED SOON
                          </span>
                        ) : (
                          <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded text-[9px] leading-none">
                            Compliant
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB TAB 2: TENDERS & PROPOSALS */}
      {activeSubTab === "tenders" && (
        <div className="space-y-6 animate-scaleUp">
          <div className="bg-white p-4 rounded-xl border">
            <h3 className="text-sm font-bold text-slate-900">General Public & Selective Tenders board</h3>
            <p className="text-[10px] text-slate-500">
              Review published, bid-opening and evaluated tenders. Compare technical scorecards side-by-side.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Tenders list */}
            <div className="lg:col-span-1 space-y-4">
              <span className="font-bold text-indigo-950 text-xs block">Active Tender Announcements:</span>
              <div className="space-y-2 max-h-[380px] overflow-y-auto">
                {tenders.map((t) => {
                  const isSelected = selectedTender?.id === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTender(t)}
                      className={`p-3 bg-white border cursor-pointer rounded-xl transition-all ${
                        isSelected ? "border-indigo-600 bg-indigo-50 border-indigo-100 font-extrabold" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex justify-between items-center text-xs font-bold leading-none text-slate-900">
                        <span>{t.id}</span>
                        <span className="text-indigo-700">KES {t.budgetAllocation.toLocaleString()}</span>
                      </div>
                      <p className="text-[10px] text-slate-800 font-semibold mt-1.5">{t.title}</p>
                      <div className="text-[9px] text-slate-400 mt-1 flex justify-between">
                        <span>Deadline: {t.submissionDeadline}</span>
                        <span>Stage: {t.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scorecard analyzer */}
            <div className="lg:col-span-2">
              {selectedTender ? (
                <div className="bg-white border rounded-xl p-5 space-y-5 text-xs font-sans">
                  <div className="border-b pb-2 flex justify-between items-center bg-slate-50 p-2 rounded">
                    <div>
                      <strong className="text-xs text-indigo-950 flex items-center gap-1.5 uppercase tracking-wide">
                        <Search className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Scoreboard details for: {selectedTender.title} ({selectedTender.id})</span>
                      </strong>
                      <span className="text-[10px] text-slate-500">
                        Budget Line Allocation: KES {selectedTender.budgetAllocation.toLocaleString()} • Closing date: {selectedTender.submissionDeadline}
                      </span>
                    </div>
                    <button onClick={() => setSelectedTender(null)} className="text-slate-400 hover:text-slate-605 font-bold">
                      [Close]
                    </button>
                  </div>

                  {/* Submissions comparison */}
                  <div className="space-y-3">
                    <span className="font-extrabold text-slate-705 uppercase text-[10px] block">
                      Evaluated Bid Proposals & Marks:
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {submissions
                        .filter((sub) => sub.tenderId === selectedTender.id)
                        .map((sub) => {
                          const evalDetail = evaluations.find((ev) => ev.submissionId === sub.id);
                          return (
                            <div key={sub.id} className="border p-4 rounded-xl space-y-3 bg-slate-50/20">
                              <div className="flex justify-between font-bold text-xs leading-none">
                                <span className="text-slate-800">{sub.bidderName}</span>
                                <span className="font-mono text-indigo-700">KES {sub.bidAmount.toLocaleString()}</span>
                              </div>
                              <p className="text-[9px] text-slate-400 mt-1">Proposal ID: {sub.id} • Registered: {formatDate(sub.submissionDate)}</p>

                              {evalDetail ? (
                                <div className="bg-white p-2.5 border rounded-lg space-y-2 text-[11px]">
                                  <div className="flex justify-between font-bold border-b pb-1">
                                    <span>MARKS SUMMARY:</span>
                                    <span className="text-indigo-850 font-black">{evalDetail.technicalScore} / 100 PTS</span>
                                  </div>
                                  <p className="text-slate-500 italic mt-0.5">
                                    &ldquo;{evalDetail.evaluationComments}&rdquo;
                                  </p>
                                  <div className="flex justify-between items-center text-[10px] pt-1">
                                    <span className="text-slate-400">Audited By: {evalDetail.evaluatorName}</span>
                                    <span className={`font-black px-2 py-0.5 rounded text-[9px] ${
                                      evalDetail.awardingRecommendation === "Recommended" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
                                    }`}>
                                      {evalDetail.awardingRecommendation}
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-slate-400 italic text-[10px] text-center pt-2">No evaluation scoreboard logged yet.</p>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white border rounded-xl p-8 text-center text-slate-400 italic">
                  Select any active Tender record on the left directory list to open the interactive scoreboard evaluator screen.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB 3: SUPPLIER PERFORMANCE SCORECARDS */}
      {activeSubTab === "performance" && (
        <div className="space-y-6 animate-scaleUp">
          <div className="bg-white p-4 rounded-xl border">
            <h3 className="text-sm font-bold text-slate-900 leading-none">Supplier Performance Scorecard Matrix</h3>
            <p className="text-[10px] text-slate-500 mt-1 font-sans">
              Evaluate vendor adherence to delivery times, products quality standard, price competitive matching, and regulatory compliance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {performances.map((perf) => {
              const avgScore = (perf.deliveryScore + perf.qualityScore + perf.priceCompetitiveness + perf.complianceScore) / 4;
              return (
                <div key={perf.id} className="bg-white border p-4 rounded-xl space-y-4 shadow-3xs hover:shadow-2xs transition-shadow">
                  <div className="border-b pb-1.5 flex justify-between items-start">
                    <div>
                      <strong className="text-xs font-bold text-slate-900 block leading-tight">{perf.supplierName}</strong>
                      <span className="text-[9px] text-indigo-750 font-bold block">{perf.supplierId}</span>
                    </div>
                    <span className="bg-indigo-50 text-indigo-900 font-black text-xs px-2 py-1 rounded font-mono">
                      {avgScore.toFixed(1)} / 5.0
                    </span>
                  </div>

                  <div className="space-y-2 text-[10px] font-sans">
                    {/* Delivery */}
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Delivery Timeliness:</span>
                      <div className="flex gap-0.5 text-amber-500">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${idx < perf.deliveryScore ? "fill-amber-500" : "text-slate-200"}`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Quality */}
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Goods Quality Standard:</span>
                      <div className="flex gap-0.5 text-amber-500">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${idx < perf.qualityScore ? "fill-amber-500" : "text-slate-200"}`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Price Competitiveness */}
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Price Competitiveness:</span>
                      <div className="flex gap-0.5 text-amber-500">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${idx < perf.priceCompetitiveness ? "fill-amber-500" : "text-slate-200"}`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Compliance */}
                    <div className="flex justify-between items-center text-slate-600">
                      <span>MoE Regulatory Adherence:</span>
                      <div className="flex gap-0.5 text-amber-500">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${idx < perf.complianceScore ? "fill-amber-500" : "text-slate-200"}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-2 bg-slate-50 border rounded-lg text-[10px] text-slate-500 leading-normal font-sans text-center">
                    Last audited during general compliance boarding, June 2026. Rating status is fully authorized.
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
