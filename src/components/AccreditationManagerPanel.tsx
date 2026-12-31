import React, { useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Edit3,
  FileBadge2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { AccreditationRecord, SchoolProfile } from "../types";
import {
  ACCREDITATION_PRESETS,
  AccreditationPreset,
  removeAccreditationFromProfile,
  resolveAccreditationsFromProfile,
  upsertAccreditationInProfile,
} from "../utils/accreditationRegistry";

export interface AccreditationManagerPanelProps {
  profile: SchoolProfile;
  canManage: boolean;
  actorName: string;
  onUpdateProfile: (nextProfile: SchoolProfile) => void;
  onAuditLog?: (action: string, details: string) => void;
}

const SYSTEM_FIELD_LABELS: Record<string, string> = {
  moeRegNumber: "Primary TVETA / MoE Reg No. (Letterheads, Transcripts & Receipts)",
  knecCode: "Primary KNEC Centre Code (Exams, Transcripts & IDs)",
  nemisCode: "Primary TVETA / KUCCPS Code (Admissions & Placement)",
  cdaccCode: "Primary CDACC Centre Code (CBET & Student IDs)",
};

const EMPTY_FORM: {
  id?: string;
  body: string;
  label: string;
  code: string;
  category: NonNullable<AccreditationRecord["category"]>;
  status: NonNullable<AccreditationRecord["status"]>;
  systemField: "" | NonNullable<AccreditationRecord["systemField"]>;
  issuedDate: string;
  expiryDate: string;
  notes: string;
} = {
  body: "",
  label: "",
  code: "",
  category: "Regulatory Registration",
  status: "Active / Accredited",
  systemField: "",
  issuedDate: "",
  expiryDate: "",
  notes: "",
};

export const AccreditationManagerPanel: React.FC<AccreditationManagerPanelProps> = ({
  profile,
  canManage,
  actorName,
  onUpdateProfile,
  onAuditLog,
}) => {
  const accreditations = useMemo(() => resolveAccreditationsFromProfile(profile), [profile]);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formState, setFormState] = useState({ ...EMPTY_FORM });
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>("");
  const [formError, setFormError] = useState<string>("");

  const filteredAccreditations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accreditations.filter((item) => {
      if (categoryFilter !== "All" && (item.category || "Regulatory Registration") !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        (item.notes || "").toLowerCase().includes(q)
      );
    });
  }, [accreditations, searchQuery, categoryFilter]);

  const showNotice = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(""), 4000);
  };

  const openAddForm = (preset?: AccreditationPreset) => {
    if (!canManage) return;
    setFormError("");
    setConfirmRemoveId(null);
    if (preset) {
      setFormState({
        ...EMPTY_FORM,
        body: preset.body,
        label: preset.label,
        code: "",
        category: preset.category || "Regulatory Registration",
        systemField: preset.systemField || "",
      });
    } else {
      setFormState({ ...EMPTY_FORM });
    }
    setIsFormOpen(true);
  };

  const openEditForm = (item: AccreditationRecord) => {
    if (!canManage) return;
    setFormError("");
    setConfirmRemoveId(null);
    setFormState({
      id: item.id,
      body: item.body || "",
      label: item.label || "",
      code: item.code || "",
      category: item.category || "Regulatory Registration",
      status: item.status || "Active / Accredited",
      systemField: item.systemField || "",
      issuedDate: item.issuedDate || "",
      expiryDate: item.expiryDate || "",
      notes: item.notes || "",
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) {
      setFormError("Only authorized School Admins and the Principal can modify institutional accreditations.");
      return;
    }
    if (!formState.label.trim() || !formState.body.trim() || !formState.code.trim()) {
      setFormError("Please provide Accreditation Title, Issuing Body, and Registration / Centre Code.");
      return;
    }

    const isEditing = Boolean(formState.id);
    const nextProfile = upsertAccreditationInProfile(
      profile,
      {
        id: formState.id,
        body: formState.body.trim(),
        label: formState.label.trim(),
        code: formState.code.trim(),
        category: formState.category,
        status: formState.status,
        systemField: formState.systemField ? formState.systemField : undefined,
        isPrimary: Boolean(formState.systemField),
        issuedDate: formState.issuedDate || undefined,
        expiryDate: formState.expiryDate || undefined,
        notes: formState.notes.trim() || undefined,
      },
      actorName
    );

    onUpdateProfile(nextProfile);
    onAuditLog?.(
      isEditing ? "Accreditation Updated" : "Accreditation Added",
      `${isEditing ? "Updated" : "Added"} ${formState.label.trim()} (${formState.code.trim()}) under ${formState.body.trim()}`
    );
    setIsFormOpen(false);
    setFormState({ ...EMPTY_FORM });
    showNotice(`${isEditing ? "Updated" : "Added"} accreditation: ${formState.label.trim()} (${formState.code.trim()})`);
  };

  const handleRemove = (item: AccreditationRecord) => {
    if (!canManage) return;
    const nextProfile = removeAccreditationFromProfile(profile, item.id);
    onUpdateProfile(nextProfile);
    onAuditLog?.(
      "Accreditation Removed",
      `Removed accreditation ${item.label} (${item.code}) by ${actorName}`
    );
    setConfirmRemoveId(null);
    if (formState.id === item.id) {
      setIsFormOpen(false);
      setFormState({ ...EMPTY_FORM });
    }
    showNotice(`Removed accreditation: ${item.label} (${item.code})`);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/85 shadow-3xs p-6 space-y-5 font-sans text-xs">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 flex flex-wrap items-center gap-2">
              <span>Institutional Accreditation &amp; Regulatory Licensing</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wide">
                {accreditations.length} Active Records
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Manage official TVETA / MoE Registration No., KNEC Centre Code, TVETA / KUCCPS Code, CDACC, NITA, and statutory examination credentials. Primary codes sync directly across transcripts, receipts, IDs, and official letterheads.
            </p>
          </div>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => openAddForm()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Accreditation</span>
          </button>
        )}
      </div>

      {/* Authorization Banner & Feedback */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5">
        <div className="flex items-center gap-2 text-[11px] text-slate-700 font-semibold">
          <ShieldCheck className={`w-4 h-4 shrink-0 ${canManage ? "text-emerald-600" : "text-amber-600"}`} />
          <span>
            {canManage
              ? "Authorized Access: Principal & School Admins can add, edit, and remove college accreditations."
              : "Read-Only View: Contact the Principal or School Admin to edit college accreditations."}
          </span>
        </div>
        {feedbackMsg && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}
      </div>

      {/* Quick Presets Bar */}
      {canManage && !isFormOpen && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            Quick Add:
          </span>
          {ACCREDITATION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => openAddForm(preset)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200/80 font-bold text-[11px] transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>{preset.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Compact Add / Edit Form */}
      {isFormOpen && canManage && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50/90 border border-indigo-200 rounded-xl p-4 sm:p-5 space-y-4 animate-fadeIn"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div className="flex items-center gap-2 font-black text-slate-900 text-xs uppercase tracking-wide">
              <FileBadge2 className="w-4 h-4 text-indigo-600" />
              <span>{formState.id ? "Edit Accreditation Record" : "Add New Accreditation / Centre Code"}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setFormError("");
              }}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              aria-label="Close accreditation form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-semibold text-[11px]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                Credential Label *
              </label>
              <input
                type="text"
                value={formState.label}
                onChange={(e) => setFormState((s) => ({ ...s, label: e.target.value }))}
                placeholder="e.g. TVETA / MoE Registration No."
                className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-900 font-bold text-xs focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                Registration / Centre Code *
              </label>
              <input
                type="text"
                value={formState.code}
                onChange={(e) => setFormState((s) => ({ ...s, code: e.target.value }))}
                placeholder="e.g. TVETA/REG/COLLEGE/00341"
                className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-900 font-extrabold text-xs font-mono focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                Issuing / Regulatory Body *
              </label>
              <input
                type="text"
                value={formState.body}
                onChange={(e) => setFormState((s) => ({ ...s, body: e.target.value }))}
                placeholder="e.g. TVETA / Ministry of Education"
                className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-900 font-bold text-xs focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                Category
              </label>
              <select
                value={formState.category}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    category: e.target.value as NonNullable<AccreditationRecord["category"]>,
                  }))
                }
                className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-900 font-bold text-xs focus:border-indigo-500 cursor-pointer"
              >
                <option value="Regulatory Registration">Regulatory Registration</option>
                <option value="Examination Body">Examination Body</option>
                <option value="Placement & Funding">Placement &amp; Funding</option>
                <option value="Statutory License">Statutory License</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                Compliance Status
              </label>
              <select
                value={formState.status}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    status: e.target.value as NonNullable<AccreditationRecord["status"]>,
                  }))
                }
                className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-900 font-bold text-xs focus:border-indigo-500 cursor-pointer"
              >
                <option value="Active / Accredited">Active / Accredited</option>
                <option value="Provisional">Provisional</option>
                <option value="Pending Renewal">Pending Renewal</option>
                <option value="Archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                Sync to System Profile Field
              </label>
              <select
                value={formState.systemField}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    systemField: e.target.value as "" | NonNullable<AccreditationRecord["systemField"]>,
                  }))
                }
                className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-900 font-bold text-xs focus:border-indigo-500 cursor-pointer"
              >
                <option value="">Additional Credential Only (No Field Override)</option>
                <option value="moeRegNumber">TVETA / MoE Registration No. (moeRegNumber)</option>
                <option value="knecCode">KNEC Centre Code (knecCode)</option>
                <option value="nemisCode">TVETA / KUCCPS Code (nemisCode)</option>
                <option value="cdaccCode">CDACC Centre Code (cdaccCode)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                Issued / Effective Date
              </label>
              <input
                type="date"
                value={formState.issuedDate}
                onChange={(e) => setFormState((s) => ({ ...s, issuedDate: e.target.value }))}
                className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-900 font-bold text-xs focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                Renewal / Expiry Date
              </label>
              <input
                type="date"
                value={formState.expiryDate}
                onChange={(e) => setFormState((s) => ({ ...s, expiryDate: e.target.value }))}
                className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-900 font-bold text-xs focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                Notes / Scope
              </label>
              <input
                type="text"
                value={formState.notes}
                onChange={(e) => setFormState((s) => ({ ...s, notes: e.target.value }))}
                placeholder="Optional licensing remarks or centre scope"
                className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-900 font-medium text-xs focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setFormError("");
              }}
              className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-xs cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{formState.id ? "Save Changes" : "Save Accreditation"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search accreditation body, title, or code..."
            className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:border-indigo-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["All", "Regulatory Registration", "Examination Body", "Placement & Funding", "Statutory License"].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>
      </div>

      {/* Registry Cards */}
      {filteredAccreditations.length === 0 ? (
        <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-slate-500 space-y-2">
          <Award className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700">No accreditation entries match this filter</p>
          {canManage && (
            <button
              type="button"
              onClick={() => openAddForm()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white font-bold text-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Accreditation</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredAccreditations.map((item) => {
            const isConfirmingRemove = confirmRemoveId === item.id;
            const statusStyle =
              item.status === "Pending Renewal"
                ? "bg-amber-100 text-amber-800 border-amber-200"
                : item.status === "Provisional"
                  ? "bg-blue-100 text-blue-800 border-blue-200"
                  : item.status === "Archived"
                    ? "bg-slate-200 text-slate-600 border-slate-300"
                    : "bg-emerald-100 text-emerald-800 border-emerald-200";

            return (
              <div
                key={item.id}
                className="border border-slate-200 rounded-xl p-4 bg-white hover:border-indigo-300 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 block">
                        {item.body}
                      </span>
                      <h4 className="text-sm font-black text-slate-900 mt-0.5">{item.label}</h4>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${statusStyle}`}>
                      {item.status || "Active / Accredited"}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Official Code</span>
                    <span className="font-mono font-black text-slate-900 text-sm tracking-tight select-all">
                      {item.code}
                    </span>
                  </div>

                  {item.systemField && SYSTEM_FIELD_LABELS[item.systemField] && (
                    <div className="text-[10px] font-semibold text-emerald-800 bg-emerald-50/80 border border-emerald-100 rounded-md px-2.5 py-1">
                      Synced: {SYSTEM_FIELD_LABELS[item.systemField]}
                    </div>
                  )}

                  {item.notes && (
                    <p className="text-[11px] text-slate-600 leading-relaxed">{item.notes}</p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="text-[10px] text-slate-400 font-medium">
                    <span>{item.category || "Regulatory Registration"}</span>
                    {item.expiryDate && <span> • Expires {item.expiryDate}</span>}
                    {item.updatedBy && <span> • By {item.updatedBy}</span>}
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-bold text-[11px] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>

                      {isConfirmingRemove ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleRemove(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-600 font-bold text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
