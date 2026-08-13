import React, { useState } from "react";
import { 
  SubmoduleDef, 
  ALL_SUBMODULES 
} from "../data/submodulesData";
import { 
  Shield, 
  ShieldCheck, 
  Lock as LockIcon, 
  X, 
  Check, 
  Sliders, 
  Key, 
  Info, 
  Users, 
  Layers, 
  CheckCircle2, 
  Search,
  ArrowRight
} from "lucide-react";

interface SubmoduleManagementModalProps {
  submodule: SubmoduleDef;
  selectedRole: string;
  rolePermissions: Record<string, string[]>;
  onUpdatePermissions: (updated: Record<string, string[]>) => void;
  onClose: () => void;
  onSelectSubmodule?: (sub: SubmoduleDef) => void;
}

const ALL_ROLES_LIST = [
  { id: "Super Admin", label: "Principal Super Admin", group: "Executive" },
  { id: "School Admin", label: "School Admin", group: "Executive" },
  { id: "Principal / Director", label: "Principal / Director", group: "Executive" },
  { id: "Deputy Principal", label: "Deputy Principal", group: "Executive" },
  { id: "Academic Dean", label: "Academic Dean", group: "Executive" },
  { id: "Accountant / Bursar", label: "Accountant / Bursar", group: "Operations" },
  { id: "Teacher", label: "Teacher", group: "Academic" },
  { id: "Class Teacher", label: "Class Teacher", group: "Academic" },
  { id: "Parent / Guardian", label: "Parent / Guardian", group: "Clients" },
  { id: "Student", label: "Student", group: "Clients" },
  { id: "Librarian", label: "Librarian", group: "Operations" },
  { id: "Store Manager", label: "Store Manager", group: "Operations" },
  { id: "Transport Manager", label: "Transport Manager", group: "Operations" },
  { id: "Hostel Warden", label: "Hostel Warden", group: "Operations" },
  { id: "Nurse / Clinic Officer", label: "Nurse / Clinic Officer", group: "Operations" },
  { id: "Receptionist", label: "Receptionist", group: "Operations" },
  { id: "Security Guard", label: "Security Guard", group: "Operations" },
  { id: "System Auditor", label: "System Auditor", group: "Executive" }
];

export const SubmoduleManagementModal: React.FC<SubmoduleManagementModalProps> = ({
  submodule,
  selectedRole,
  rolePermissions,
  onUpdatePermissions,
  onClose,
  onSelectSubmodule
}) => {
  const [activeRole, setActiveRole] = useState<string>(selectedRole);
  const [actionStates, setActionStates] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    submodule.actions.forEach(a => {
      initial[a.id] = a.defaultAllowed;
    });
    return initial;
  });
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Check if activeRole has permission for this parent module / submodule
  const allowedRolesForModule = rolePermissions[submodule.parentModuleId] || [];
  const allowedRolesForSubmodule = rolePermissions[submodule.id] || allowedRolesForModule;
  const isRolePermitted = allowedRolesForSubmodule.includes(activeRole);

  const handleToggleClearance = () => {
    const updated = { ...rolePermissions };
    
    // Update for parent module
    const currentParentList = updated[submodule.parentModuleId] ? [...updated[submodule.parentModuleId]] : [];
    let newParentList: string[];
    
    // Update for specific submodule ID
    const currentSubList = updated[submodule.id] ? [...updated[submodule.id]] : [...currentParentList];
    let newSubList: string[];

    if (isRolePermitted) {
      // Revoke
      newParentList = currentParentList.filter(r => r !== activeRole);
      newSubList = currentSubList.filter(r => r !== activeRole);
      setSaveSuccessMsg(`Clearance revoked for "${activeRole}" on ${submodule.name}`);
    } else {
      // Grant
      if (!currentParentList.includes(activeRole)) {
        newParentList = [...currentParentList, activeRole];
      } else {
        newParentList = currentParentList;
      }
      if (!currentSubList.includes(activeRole)) {
        newSubList = [...currentSubList, activeRole];
      } else {
        newSubList = currentSubList;
      }
      setSaveSuccessMsg(`Clearance granted to "${activeRole}" for ${submodule.name}`);
    }

    updated[submodule.parentModuleId] = newParentList;
    updated[submodule.id] = newSubList;

    onUpdatePermissions(updated);

    setTimeout(() => {
      setSaveSuccessMsg(null);
    }, 3500);
  };

  const handleToggleAction = (actionId: string) => {
    setActionStates(prev => ({
      ...prev,
      [actionId]: !prev[actionId]
    }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 text-left space-y-5 my-8">
        
        {/* Modal Top Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="space-y-1.5 pr-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-extrabold border border-indigo-100">
                {submodule.category}
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                {submodule.code}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                Module: {submodule.parentModuleName}
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900 font-sans tracking-tight">
              {submodule.name}
            </h3>
          </div>

          <button
            type="button"
            id="btn-close-submodule-modal-x"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer z-30 relative"
            title="Close Window"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Selector Context Bar */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              Configure Target School Role:
            </label>
            <span className="text-[10px] text-slate-500 font-medium">Switch roles to configure privileges</span>
          </div>

          <select
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 shadow-2xs cursor-pointer transition-all"
          >
            {ALL_ROLES_LIST.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} ({r.group})
              </option>
            ))}
          </select>
        </div>

        {/* Live Permission Status Banner & Toggle Control */}
        <div className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isRolePermitted 
            ? "bg-emerald-50/80 border-emerald-200 text-emerald-950" 
            : "bg-amber-50/80 border-amber-200 text-amber-950"
        }`}>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {isRolePermitted ? (
                <span className="p-1 bg-emerald-200 text-emerald-900 rounded-md">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              ) : (
                <span className="p-1 bg-amber-200 text-amber-900 rounded-md">
                  <LockIcon className="w-4 h-4" />
                </span>
              )}
              <strong className="text-xs font-black uppercase font-sans">
                {isRolePermitted ? "Access Clearance: PERMITTED" : "Access Clearance: RESTRICTED"}
              </strong>
            </div>
            <p className="text-[11px] font-medium leading-relaxed opacity-90">
              Role &ldquo;<strong>{activeRole}</strong>&rdquo; is currently {isRolePermitted ? "authorized to access and operate" : "blocked from accessing"} this submodule.
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleClearance}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer shrink-0 ${
              isRolePermitted
                ? "bg-amber-600 hover:bg-amber-700 text-white"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            {isRolePermitted ? (
              <>
                <LockIcon className="w-3.5 h-3.5" />
                Revoke Clearance
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                Grant Clearance
              </>
            )}
          </button>
        </div>

        {saveSuccessMsg && (
          <div className="p-2.5 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-900 text-[11px] font-bold flex items-center gap-2 animate-fadeIn">
            <Check className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}

        {/* Operational Security Policy & Description */}
        <div className="space-y-2">
          <h4 className="text-[11px] font-extrabold text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-indigo-600" />
            Operational Description & Security Policy
          </h4>
          <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-2 text-xs">
            <p className="text-slate-700 font-medium leading-relaxed">
              {submodule.description}
            </p>
            <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
              <span><strong>Institutional Security Policy:</strong> {submodule.securityPolicy}</span>
            </div>
          </div>
        </div>

        {/* Recommended Roles Reference */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
            Standard Recommended Role Clearances:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {submodule.recommendedRoles.map((r, idx) => (
              <span 
                key={idx}
                className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                  r === activeRole 
                    ? "bg-indigo-600 text-white border-indigo-700 shadow-2xs" 
                    : "bg-slate-100 text-slate-600 border-slate-200"
                }`}
              >
                {r}
              </span>
            ))}
          </div>
        </div>

        {/* Granular Action Privileges Matrix */}
        <div className="space-y-2">
          <h4 className="text-[11px] font-extrabold text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-indigo-600" />
            Granular Submodule Action Controls
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {submodule.actions.map((act) => {
              const isAllowed = actionStates[act.id] ?? act.defaultAllowed;
              return (
                <div
                  key={act.id}
                  onClick={() => handleToggleAction(act.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isAllowed
                      ? "bg-indigo-50/50 border-indigo-200 text-indigo-950"
                      : "bg-slate-50 border-slate-200 text-slate-500"
                  }`}
                >
                  <div className="space-y-0.5 pr-2">
                    <span className="text-xs font-bold block">{act.name}</span>
                    <span className="text-[10px] text-slate-500 block">{act.desc}</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={isAllowed}
                    onChange={() => {}} // Handled by div onClick
                    className="w-4 h-4 accent-indigo-600 rounded cursor-pointer shrink-0"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Jump to Another Submodule Selector */}
        {onSelectSubmodule && (
          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Quick Submodule Switcher:
            </span>
            <select
              value={submodule.id}
              onChange={(e) => {
                const found = ALL_SUBMODULES.find(s => s.id === e.target.value);
                if (found && onSelectSubmodule) {
                  onSelectSubmodule(found);
                }
              }}
              className="bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
            >
              {ALL_SUBMODULES.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.code}] {s.name} ({s.parentModuleName})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Modal Footer Controls */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs"
          >
            Apply & Close Window
          </button>
        </div>

      </div>
    </div>
  );
};
