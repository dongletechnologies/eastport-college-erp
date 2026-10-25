/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Searchable Parent / Guardian Selector with Real-Time Filter & Inline Registration
 * Eastport International College Portal
 */

import React, { useState, useMemo, useRef, useEffect } from "react";
import { Parent, Gender } from "../types";
import {
  Search,
  UserCheck,
  UserPlus,
  X,
  Phone,
  Mail,
  User,
  Check,
  Users,
  ShieldAlert,
  Sparkles,
  ChevronDown
} from "lucide-react";
import { EastportCollegeDatabase } from "../db";

export interface ParentSearchPickerProps {
  parents: Parent[];
  selectedParentId?: string;
  onSelectParent: (parent: Parent | null) => void;
  onParentCreated?: (newParent: Parent) => void;
  label?: string;
  required?: boolean;
  allowSelfSponsored?: boolean;
  isSelfSponsored?: boolean;
  onToggleSelfSponsored?: (val: boolean) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  studentNameContext?: string;
}

export const ParentSearchPicker: React.FC<ParentSearchPickerProps> = ({
  parents,
  selectedParentId,
  onSelectParent,
  onParentCreated,
  label = "Link Registered Parent/Guardian",
  required = false,
  allowSelfSponsored = true,
  isSelfSponsored = false,
  onToggleSelfSponsored,
  disabled = false,
  placeholder = "Search parent by name, phone, email...",
  className = "",
  studentNameContext = ""
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [showAddParentModal, setShowAddParentModal] = useState(false);
  
  // Quick Add Parent Form State
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRelationship, setNewRelationship] = useState("Parent / Guardian");
  const [newOccupation, setNewOccupation] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newGender, setNewGender] = useState<Gender>(Gender.FEMALE);
  const [formError, setFormError] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Find currently selected parent
  const selectedParent = useMemo(() => {
    if (!selectedParentId) return null;
    return parents.find((p) => p.id === selectedParentId) || null;
  }, [parents, selectedParentId]);

  // Filtered parents based on search query
  const filteredParents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return parents.slice(0, 15); // Show first 15 by default
    return parents.filter((p) => {
      const nameMatch = (p.fullName || "").toLowerCase().includes(q);
      const phoneMatch = (p.phone || "").toLowerCase().includes(q);
      const emailMatch = (p.email || "").toLowerCase().includes(q);
      const loginMatch = (p.parentPortalLogin || "").toLowerCase().includes(q);
      return nameMatch || phoneMatch || emailMatch || loginMatch;
    }).slice(0, 25);
  }, [parents, searchQuery]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (parent: Parent) => {
    onSelectParent(parent);
    setSearchQuery("");
    setIsOpen(false);
    if (isSelfSponsored && onToggleSelfSponsored) {
      onToggleSelfSponsored(false);
    }
  };

  const handleClear = () => {
    onSelectParent(null);
    setSearchQuery("");
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  const handleToggleSelf = (checked: boolean) => {
    if (onToggleSelfSponsored) {
      onToggleSelfSponsored(checked);
    }
    if (checked) {
      onSelectParent(null);
      setIsOpen(false);
    }
  };

  const handleSaveNewParent = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!newName.trim()) {
      setFormError("Parent full name is required.");
      return;
    }
    if (!newPhone.trim()) {
      setFormError("Mobile phone number is required for SMS communication.");
      return;
    }

    const cleanName = newName.trim();
    const cleanPhone = newPhone.trim();
    const cleanEmail = newEmail.trim() || `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, "_")}@eastportcollege.ac.ke`;
    const newParentId = `P-${Date.now()}`;
    const generatedLogin = `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, "_")}_portal`;

    const newParentObj: Parent = {
      id: newParentId,
      fullName: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      occupation: newOccupation.trim() || newRelationship,
      address: newAddress.trim() || "Nairobi, Kenya",
      gender: newGender,
      linkedStudentIds: [],
      parentPortalLogin: generatedLogin
    };

    // Save to DB
    try {
      const existingParents = EastportCollegeDatabase.get<Parent[]>("parents") || [];
      EastportCollegeDatabase.save("parents", [newParentObj, ...existingParents]);
    } catch (err) {
      console.warn("Could not save new parent to DB directly:", err);
    }

    if (onParentCreated) {
      onParentCreated(newParentObj);
    }

    // Auto-select newly created parent
    onSelectParent(newParentObj);
    if (isSelfSponsored && onToggleSelfSponsored) {
      onToggleSelfSponsored(false);
    }

    // Reset Form & Close Modal
    setNewName("");
    setNewPhone("");
    setNewEmail("");
    setNewOccupation("");
    setNewAddress("");
    setShowAddParentModal(false);
  };

  return (
    <div className={`space-y-2 ${className}`} ref={containerRef}>
      {/* Label & Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 shrink-0">
          <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
          <span>{label}</span>
          {required && !isSelfSponsored && <span className="text-rose-500 font-bold">*</span>}
        </label>

        <div className="flex flex-wrap items-center gap-2">
          {allowSelfSponsored && (
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer bg-slate-100 hover:bg-slate-200/80 px-2 py-0.5 rounded transition-colors whitespace-nowrap">
              <input
                type="checkbox"
                checked={isSelfSponsored}
                onChange={(e) => handleToggleSelf(e.target.checked)}
                className="w-3.5 h-3.5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"
                disabled={disabled}
              />
              <span>Self-Sponsored (Adult Scholar)</span>
            </label>
          )}

          <button
            type="button"
            onClick={() => {
              setShowAddParentModal(true);
              setFormError("");
            }}
            disabled={disabled}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-md transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shadow-2xs"
          >
            <UserPlus className="w-3 h-3" />
            <span>+ Register New Parent</span>
          </button>
        </div>
      </div>

      {/* Main Selection Area */}
      {isSelfSponsored ? (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="p-1 bg-amber-100 text-amber-800 rounded-md font-bold text-[10px]">
              SELF-SPONSORED
            </span>
            <div>
              <span className="font-bold text-slate-800 block">
                Adult Learner / Self-Sponsored Account
              </span>
              <span className="text-[10px] text-slate-500">
                Official college notices & invoices will be sent directly to the student.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleToggleSelf(false)}
            className="text-[11px] text-amber-800 hover:text-amber-950 font-bold underline cursor-pointer"
          >
            Link Guardian Instead
          </button>
        </div>
      ) : selectedParent ? (
        /* Selected Parent Card */
        <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-2 flex items-center justify-between text-xs animate-fadeIn">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-xs shadow-xs">
              {selectedParent.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-slate-900 truncate">
                  {selectedParent.fullName}
                </span>
                <span className="text-[9px] bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded font-semibold">
                  Linked Guardian
                </span>
              </div>
              <div className="flex items-center gap-3 text-[10.5px] text-slate-600 mt-0.5 flex-wrap">
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3 text-emerald-600" />
                  {selectedParent.phone}
                </span>
                {selectedParent.email && (
                  <span className="flex items-center gap-1 truncate max-w-[180px]">
                    <Mail className="w-3 h-3 text-slate-400" />
                    {selectedParent.email}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            <button
              type="button"
              onClick={() => {
                setIsOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 50);
              }}
              disabled={disabled}
              className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 hover:bg-indigo-100 px-2 py-1 rounded transition-colors cursor-pointer"
            >
              Change
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled}
              title="Unlink Guardian"
              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Search Input & Dropdown */
        <div className="relative">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              disabled={disabled}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              placeholder={placeholder}
              className="w-full bg-white pl-8 pr-8 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 shadow-2xs"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <ChevronDown
                className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none"
              />
            )}
          </div>

          {/* Floating Dropdown Results */}
          {isOpen && (
            <div className="absolute z-50 left-0 right-0 mt-1 bg-white rounded-xl border border-slate-200 shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100 animate-fadeIn">
              <div className="p-2 bg-slate-50 flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider sticky top-0 border-b border-slate-100">
                <span>
                  {filteredParents.length} Matching Guardian{filteredParents.length === 1 ? "" : "s"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddParentModal(true);
                    setIsOpen(false);
                  }}
                  className="text-indigo-600 hover:text-indigo-800 normal-case font-bold flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>+ New Guardian</span>
                </button>
              </div>

              {filteredParents.length === 0 ? (
                <div className="p-4 text-center">
                  <p className="text-xs text-slate-600 font-medium">
                    No guardian found matching "{searchQuery}"
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Click below to quickly register this parent into the database.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (searchQuery && !newName) {
                        if (searchQuery.match(/^[0-9+ ]+$/)) {
                          setNewPhone(searchQuery);
                        } else {
                          setNewName(searchQuery);
                        }
                      }
                      setShowAddParentModal(true);
                      setIsOpen(false);
                    }}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Register New Guardian Profile</span>
                  </button>
                </div>
              ) : (
                filteredParents.map((parent) => {
                  const isMatch = selectedParentId === parent.id;
                  return (
                    <button
                      key={parent.id}
                      type="button"
                      onClick={() => handleSelect(parent)}
                      className={`w-full text-left p-2.5 hover:bg-indigo-50/60 transition-colors flex items-center justify-between cursor-pointer ${
                        isMatch ? "bg-indigo-50/80 font-bold" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center shrink-0 text-xs">
                          {parent.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 block truncate text-xs">
                            {parent.fullName}
                          </span>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                            <span className="flex items-center gap-0.5 text-emerald-700 font-medium">
                              <Phone className="w-2.5 h-2.5" />
                              {parent.phone}
                            </span>
                            {parent.occupation && (
                              <span className="truncate max-w-[120px]">
                                • {parent.occupation}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        {parent.linkedStudentIds && parent.linkedStudentIds.length > 0 && (
                          <span className="text-[9.5px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5">
                            <Users className="w-2.5 h-2.5" />
                            {parent.linkedStudentIds.length} scholar{parent.linkedStudentIds.length === 1 ? "" : "s"}
                          </span>
                        )}
                        {isMatch && <Check className="w-4 h-4 text-indigo-600" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* Inline Modal: Add / Register New Parent */}
      {showAddParentModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-scaleIn"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-500/30 rounded-lg border border-indigo-400/30">
                  <UserPlus className="w-4 h-4 text-indigo-300" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white">
                    Register New Parent / Guardian Profile
                  </h3>
                  <p className="text-[10px] text-indigo-200">
                    Creates instant relational guardian record in the college database
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddParentModal(false)}
                className="p-1 text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveNewParent} className="p-5 space-y-3.5 text-xs">
              {formError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-2.5 rounded-lg flex items-center gap-2 text-xs font-semibold">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {studentNameContext && (
                <div className="bg-indigo-50/60 border border-indigo-100 rounded-lg p-2 text-[11px] text-indigo-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>
                    Will be linked directly as guardian for: <strong>{studentNameContext}</strong>
                  </span>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Full Name of Guardian *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Phyllis Chepkirui Mutai"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Mobile Phone (For SMS) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 0712345678 or +254 712..."
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Relationship / Role
                  </label>
                  <select
                    value={newRelationship}
                    onChange={(e) => setNewRelationship(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Parent / Guardian">Guardian</option>
                    <option value="Corporate Sponsor">Corporate Sponsor / Employer</option>
                    <option value="Relative / Next of Kin">Relative / Next of Kin</option>
                    <option value="Spouse">Spouse</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. guardian@gmail.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Occupation / Employer
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Civil Servant, Business, Farmer"
                    value={newOccupation}
                    onChange={(e) => setNewOccupation(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Residential Town / Physical Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. Nairobi CBD / Kericho Town"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-800 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddParentModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Save & Link Guardian</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ParentSearchPicker;
