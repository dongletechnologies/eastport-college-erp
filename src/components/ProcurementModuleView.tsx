import React, { useState, useEffect } from "react";
import { EastportCollegeDatabase } from "../db";
import { SchoolExpense, SchoolAsset, ProcurementAuditLog, SchoolProfile } from "../types";
import { ClipboardList, Truck, Award, FileSpreadsheet } from "lucide-react";
import ProcurementRequisitionView from "./ProcurementRequisitionView";
import ProcurementDeliveryView from "./ProcurementDeliveryView";
import ProcurementContractTenderView from "./ProcurementContractTenderView";
import ProcurementReportsView from "./ProcurementReportsView";
import { getSchoolBrandOptions } from "../lib/logoPresets";

interface ProcurementModuleViewProps {
  role: string;
  expenses: SchoolExpense[];
  onUpdateExpenses: (expenses: SchoolExpense[]) => void;
  assets: SchoolAsset[];
  onUpdateAssets: (assets: SchoolAsset[]) => void;
  profile?: SchoolProfile;
  externalSubTab?: string;
}

export default function ProcurementModuleView({
  role,
  expenses,
  onUpdateExpenses,
  assets,
  onUpdateAssets,
  profile,
  externalSubTab
}: ProcurementModuleViewProps) {
  // Navigation
  const [activeWorkflow, setActiveWorkflow] = useState<"requisition" | "delivery" | "contract" | "reports">(() => {
    if (externalSubTab === "delivery" || externalSubTab === "contract" || externalSubTab === "reports") {
      return externalSubTab;
    }
    return "requisition";
  });

  useEffect(() => {
    if (externalSubTab === "requisition" || externalSubTab === "delivery" || externalSubTab === "contract" || externalSubTab === "reports") {
      setActiveWorkflow(externalSubTab);
    }
  }, [externalSubTab]);
  const brand = getSchoolBrandOptions(profile);

  // Log audit trail
  const handleLogAction = (action: string, details: string) => {
    try {
      const logs = EastportCollegeDatabase.get<ProcurementAuditLog[]>("procurement_audit_logs") || [];
      const newLog: ProcurementAuditLog = {
        id: "AUD-LOG-" + Math.floor(Math.random() * 1000000),
        timestamp: new Date().toISOString().replace("T", " ").substring(0, 19),
        user: role + " User",
        role: role,
        action: action,
        module: "Procurement & Supply Chain",
        details: details
      };
      EastportCollegeDatabase.save("procurement_audit_logs", [newLog, ...logs]);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div id="procurement-container" className="space-y-6 font-sans">
      <style dangerouslySetInnerHTML={{ __html: `
        #procurement-container {
          --primary-brand: ${brand.primaryBrandColor};
          --secondary-brand: ${brand.secondaryBrandColor};
          --accent-brand: ${brand.accentBrandColor};
          
          --primary-brand-95: ${brand.primaryBrandColor}f2;
          --primary-brand-90: ${brand.primaryBrandColor}e6;
          --primary-brand-80: ${brand.primaryBrandColor}cc;
          --primary-brand-50: ${brand.primaryBrandColor}80;
          --primary-brand-40: ${brand.primaryBrandColor}66;
          --primary-brand-20: ${brand.primaryBrandColor}33;
          --primary-brand-10: ${brand.primaryBrandColor}1a;
          --primary-brand-5: ${brand.primaryBrandColor}0d;
          --primary-brand-4: ${brand.primaryBrandColor}0a;

          --secondary-brand-80: ${brand.secondaryBrandColor}cc;
          --secondary-brand-50: ${brand.secondaryBrandColor}80;
          --secondary-brand-20: ${brand.secondaryBrandColor}33;
          --secondary-brand-10: ${brand.secondaryBrandColor}1a;
          --secondary-brand-5: ${brand.secondaryBrandColor}0d;
          --secondary-brand-4: ${brand.secondaryBrandColor}0a;
        }

        /* 1. BACKGROUND OVERRIDES */
        #procurement-container .bg-emerald-950, #procurement-container [class*="bg-emerald-950"] { background-color: var(--primary-brand-95) !important; }
        #procurement-container .bg-emerald-900, #procurement-container [class*="bg-emerald-900"] { 
          background: linear-gradient(135deg, var(--primary-brand) 0%, #030d22 100%) !important; 
        }
        #procurement-container .bg-emerald-800, #procurement-container [class*="bg-emerald-800"] { background-color: var(--primary-brand-90) !important; }
        #procurement-container [class*="bg-emerald-800/40"] { background-color: var(--primary-brand-40) !important; }
        #procurement-container [class*="bg-emerald-800/50"] { background-color: var(--primary-brand-50) !important; }
        #procurement-container .bg-emerald-700, #procurement-container [class*="bg-emerald-700"] { background-color: var(--primary-brand-80) !important; }
        #procurement-container .bg-emerald-600, #procurement-container [class*="bg-emerald-600"] { background-color: var(--secondary-brand) !important; }
        #procurement-container .bg-emerald-500, #procurement-container [class*="bg-emerald-500"] { background-color: var(--secondary-brand) !important; }
        #procurement-container [class*="bg-emerald-500/10"] { background-color: var(--secondary-brand-10) !important; }
        #procurement-container [class*="bg-emerald-500/5"] { background-color: var(--secondary-brand-5) !important; }
        #procurement-container .bg-emerald-400, #procurement-container [class*="bg-emerald-400"] { background-color: var(--secondary-brand-80) !important; }
        #procurement-container .bg-emerald-100, #procurement-container [class*="bg-emerald-100"] { background-color: var(--primary-brand-10) !important; }
        #procurement-container [class*="bg-emerald-100/50"] { background-color: var(--primary-brand-5) !important; }
        #procurement-container .bg-emerald-50, #procurement-container [class*="bg-emerald-50"] { background-color: var(--primary-brand-4) !important; }
        #procurement-container [class*="bg-emerald-50/40"] { background-color: var(--primary-brand-4) !important; }
        #procurement-container [class*="bg-emerald-50/50"] { background-color: var(--primary-brand-5) !important; }
        #procurement-container [class*="bg-emerald-50/70"] { background-color: var(--primary-brand-10) !important; }

        /* 2. TEXT OVERRIDES */
        #procurement-container .text-emerald-950, #procurement-container [class*="text-emerald-950"] { color: var(--primary-brand) !important; }
        #procurement-container .text-emerald-900, #procurement-container [class*="text-emerald-900"] { color: var(--primary-brand) !important; }
        #procurement-container .text-emerald-850, #procurement-container [class*="text-emerald-850"] { color: var(--primary-brand) !important; }
        #procurement-container .text-emerald-800, #procurement-container [class*="text-emerald-800"] { color: var(--primary-brand) !important; }
        #procurement-container [class*="text-emerald-800/80"] { color: var(--primary-brand-80) !important; }
        #procurement-container .text-emerald-750, #procurement-container [class*="text-emerald-750"] { color: var(--primary-brand) !important; }
        #procurement-container .text-emerald-700, #procurement-container [class*="text-emerald-700"] { color: var(--primary-brand) !important; }
        #procurement-container .text-emerald-600, #procurement-container [class*="text-emerald-600"] { color: var(--secondary-brand) !important; }
        #procurement-container [class*="text-emerald-600/50"] { color: var(--secondary-brand-50) !important; }
        #procurement-container [class*="text-emerald-600/70"] { color: var(--secondary-brand-50) !important; }
        #procurement-container .text-emerald-500, #procurement-container [class*="text-emerald-500"] { color: var(--secondary-brand) !important; }
        #procurement-container .text-emerald-400, #procurement-container [class*="text-emerald-400"] { color: var(--secondary-brand) !important; }
        #procurement-container .text-emerald-300, #procurement-container [class*="text-emerald-300"] { color: rgba(255, 255, 255, 0.75) !important; }
        #procurement-container .text-emerald-200, #procurement-container [class*="text-emerald-200"] { color: rgba(255, 255, 255, 0.85) !important; }
        #procurement-container .text-emerald-100, #procurement-container [class*="text-emerald-100"] { color: rgba(255, 255, 255, 0.95) !important; }
        #procurement-container .text-emerald-50, #procurement-container [class*="text-emerald-50"] { color: #ffffff !important; }

        /* 3. BORDER OVERRIDES */
        #procurement-container [class*="border-emerald-800/80"] { border-color: var(--primary-brand-80) !important; }
        #procurement-container [class*="border-emerald-800/60"] { border-color: var(--primary-brand-50) !important; }
        #procurement-container [class*="border-emerald-700/50"] { border-color: var(--primary-brand-50) !important; }
        #procurement-container .border-emerald-700, #procurement-container [class*="border-emerald-700"] { border-color: var(--primary-brand-80) !important; }
        #procurement-container .border-emerald-600, #procurement-container [class*="border-emerald-600"] { border-color: var(--secondary-brand) !important; }
        #procurement-container .border-emerald-500, #procurement-container [class*="border-emerald-500"] { border-color: var(--secondary-brand) !important; }
        #procurement-container [class*="border-emerald-500/50"] { border-color: var(--secondary-brand-50) !important; }
        #procurement-container [class*="border-emerald-500/40"] { border-color: var(--secondary-brand-40) !important; }
        #procurement-container [class*="border-emerald-500/20"] { border-color: var(--secondary-brand-20) !important; }
        #procurement-container [class*="border-emerald-500/10"] { border-color: var(--secondary-brand-10) !important; }
        #procurement-container .border-emerald-300, #procurement-container [class*="border-emerald-300"] { border-color: var(--secondary-brand-20) !important; }
        #procurement-container .border-emerald-200, #procurement-container [class*="border-emerald-200"] { border-color: var(--secondary-brand-10) !important; }
        #procurement-container .border-emerald-100, #procurement-container [class*="border-emerald-100"] { border-color: var(--primary-brand-5) !important; }

        /* 4. OTHER UTILITIES */
        #procurement-container .ring-emerald-500, #procurement-container [class*="ring-emerald-500"] { --tw-ring-color: var(--secondary-brand) !important; }
        #procurement-container [class*="ring-emerald-500/20"] { --tw-ring-color: var(--secondary-brand-20) !important; }
        #procurement-container .focus\:border-emerald-500:focus, #procurement-container [class*="focus:border-emerald-500"]:focus { border-color: var(--secondary-brand) !important; }
        #procurement-container .hover\:bg-emerald-700:hover, #procurement-container [class*="hover:bg-emerald-700"]:hover { background-color: var(--primary-brand-80) !important; }
        #procurement-container .hover\:bg-emerald-800:hover, #procurement-container [class*="hover:bg-emerald-800"]:hover { background-color: var(--primary-brand) !important; }
        #procurement-container .hover\:text-emerald-200:hover, #procurement-container [class*="hover:text-emerald-200"]:hover { color: var(--secondary-brand-50) !important; }
        #procurement-container [class*="hover:bg-emerald-800/40"]:hover { background-color: var(--primary-brand-40) !important; }

        /* 5. FONTS OVERRIDES */
        #procurement-container h2, 
        #procurement-container h3, 
        #procurement-container h4, 
        #procurement-container h5, 
        #procurement-container .font-display {
          font-family: var(--active-font-display), sans-serif !important;
        }
        #procurement-container .font-serif {
          font-family: var(--active-font-display), sans-serif !important;
        }
      ` }} />

      {/* Primary Lifecycle Workflows Cards selection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-sans text-xs">
        {/* Card 1: Requisitions & Quotes */}
        <button
          onClick={() => setActiveWorkflow("requisition")}
          className={`p-4 rounded-xl border text-left transition-all relative overflow-hidden group select-none flex flex-col justify-between h-28 cursor-pointer ${
            activeWorkflow === "requisition"
              ? "border-emerald-600 bg-emerald-500/5 ring-1 ring-emerald-600/50 shadow-md"
              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50 hover:shadow-xs text-slate-600"
          }`}
        >
          <div className="flex items-center justify-between w-full">
            <div className={`p-2 rounded-lg ${activeWorkflow === "requisition" ? "bg-emerald-500/10 text-emerald-750" : "bg-slate-100 text-slate-500"}`}>
              <ClipboardList className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black text-slate-400 font-mono tracking-widest uppercase">Stage 1</span>
          </div>
          <div className="mt-2">
            <h3 className="font-extrabold text-slate-900 text-xs md:text-sm leading-tight">Stage 1: Requisitions & Quotes</h3>
            <p className="text-[10px] text-slate-400 font-normal mt-0.5 leading-tight group-hover:text-slate-500">
              LPO requests, bidding & quotes
            </p>
          </div>
        </button>

        {/* Card 2: Deliveries & Cleared PVs */}
        <button
          onClick={() => setActiveWorkflow("delivery")}
          className={`p-4 rounded-xl border text-left transition-all relative overflow-hidden group select-none flex flex-col justify-between h-28 cursor-pointer ${
            activeWorkflow === "delivery"
              ? "border-emerald-600 bg-emerald-500/5 ring-1 ring-emerald-600/50 shadow-md"
              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50 hover:shadow-xs text-slate-600"
          }`}
        >
          <div className="flex items-center justify-between w-full">
            <div className={`p-2 rounded-lg ${activeWorkflow === "delivery" ? "bg-emerald-500/10 text-emerald-750" : "bg-slate-100 text-slate-500"}`}>
              <Truck className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black text-slate-400 font-mono tracking-widest uppercase">Stage 2</span>
          </div>
          <div className="mt-2">
            <h3 className="font-extrabold text-slate-900 text-xs md:text-sm leading-tight">Stage 2: Deliveries & Cleared PVs</h3>
            <p className="text-[10px] text-slate-400 font-normal mt-0.5 leading-tight group-hover:text-slate-500">
              Receipt of items & payment vouchers
            </p>
          </div>
        </button>

        {/* Card 3: Contracts MOU & Tenders */}
        <button
          onClick={() => setActiveWorkflow("contract")}
          className={`p-4 rounded-xl border text-left transition-all relative overflow-hidden group select-none flex flex-col justify-between h-28 cursor-pointer ${
            activeWorkflow === "contract"
              ? "border-emerald-600 bg-emerald-500/5 ring-1 ring-emerald-600/50 shadow-md"
              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50 hover:shadow-xs text-slate-600"
          }`}
        >
          <div className="flex items-center justify-between w-full">
            <div className={`p-2 rounded-lg ${activeWorkflow === "contract" ? "bg-emerald-500/10 text-emerald-750" : "bg-slate-100 text-slate-500"}`}>
              <Award className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black text-slate-400 font-mono tracking-widest uppercase">Stage 3</span>
          </div>
          <div className="mt-2">
            <h3 className="font-extrabold text-slate-900 text-xs md:text-sm leading-tight">Stage 3: Contracts MOU & Tenders</h3>
            <p className="text-[10px] text-slate-400 font-normal mt-0.5 leading-tight group-hover:text-slate-500">
              Supplier deeds, tenders & MOUs
            </p>
          </div>
        </button>

        {/* Card 4: Compliance Audited Reports */}
        <button
          onClick={() => setActiveWorkflow("reports")}
          className={`p-4 rounded-xl border text-left transition-all relative overflow-hidden group select-none flex flex-col justify-between h-28 cursor-pointer ${
            activeWorkflow === "reports"
              ? "border-emerald-600 bg-emerald-500/5 ring-1 ring-emerald-600/50 shadow-md"
              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50 hover:shadow-xs text-slate-600"
          }`}
        >
          <div className="flex items-center justify-between w-full">
            <div className={`p-2 rounded-lg ${activeWorkflow === "reports" ? "bg-emerald-500/10 text-emerald-750" : "bg-slate-100 text-slate-500"}`}>
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black text-slate-400 font-mono tracking-widest uppercase">Stage 4</span>
          </div>
          <div className="mt-2">
            <h3 className="font-extrabold text-slate-900 text-xs md:text-sm leading-tight">Stage 4: Compliance Audited Reports</h3>
            <p className="text-[10px] text-slate-400 font-normal mt-0.5 leading-tight group-hover:text-slate-500">
              Procurement audit logs & metrics
            </p>
          </div>
        </button>
      </div>

      {/* Render selected workflow sub-component */}
      <div className="space-y-4">
        {activeWorkflow === "requisition" && (
          <ProcurementRequisitionView role={role} onLog={handleLogAction} />
        )}

        {activeWorkflow === "delivery" && (
          <ProcurementDeliveryView
            role={role}
            onLog={handleLogAction}
            expenses={expenses}
            onUpdateExpenses={onUpdateExpenses}
            assets={assets}
            onUpdateAssets={onUpdateAssets}
          />
        )}

        {activeWorkflow === "contract" && (
          <ProcurementContractTenderView role={role} onLog={handleLogAction} />
        )}

        {activeWorkflow === "reports" && (
          <ProcurementReportsView role={role} />
        )}
      </div>
    </div>
  );
}
