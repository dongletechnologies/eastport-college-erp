import React, { useState, useEffect } from "react";
import { Search, CheckCircle, AlertCircle, User, ChevronDown } from "lucide-react";
import { Student } from "../types";

interface StudentSearchSelectorProps {
  students: Student[];
  selectedStudentId: string;
  onSelect: (studentId: string) => void;
  label?: string;
  placeholder?: string;
}

export default function StudentSearchSelector({
  students,
  selectedStudentId,
  onSelect,
  label = "Select Student",
  placeholder = "Search by Name or Adm No (e.g., Mercy or EITC/CBM/0241/026)...",
}: StudentSearchSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const currentStudent = students.find((s) => s.id === selectedStudentId);

  // Synchronize input value with current selected student
  useEffect(() => {
    if (currentStudent) {
      setSearchQuery(currentStudent.admissionNo);
    }
  }, [selectedStudentId, currentStudent]);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      setSearchResults([]);
      setHasSearched(false);
      setErrorMessage("Please enter an admission number or name to search");
      return;
    }

    const filtered = students.filter(
      (s) =>
        s.admissionNo.toLowerCase().includes(query) ||
        s.fullName.toLowerCase().includes(query)
    );

    setSearchResults(filtered);
    setHasSearched(true);
    setShowDropdown(true);

    if (filtered.length === 1) {
      // Direct exact match
      onSelect(filtered[0].id);
      setSearchQuery(filtered[0].admissionNo);
      setErrorMessage("");
      setShowDropdown(false);
    } else if (filtered.length > 1) {
      setErrorMessage("");
    } else {
      setErrorMessage("No student found matching your query");
    }
  };

  const selectStudent = (student: Student) => {
    onSelect(student.id);
    setSearchQuery(student.admissionNo);
    setShowDropdown(false);
    setErrorMessage("");
    setHasSearched(false);
  };

  return (
    <div className="space-y-1.5 font-sans relative w-full">
      {label && (
        <label className="block text-slate-600 font-bold text-xs uppercase tracking-wider mb-1">
          {label}
        </label>
      )}

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={placeholder}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setErrorMessage("");
              if (showDropdown) setShowDropdown(false);
            }}
            onFocus={() => {
              if (searchResults.length > 0) setShowDropdown(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSearch();
              }
            }}
            className="w-full bg-white pl-9 pr-8 py-2 text-xs font-bold text-slate-800 rounded-lg border border-slate-300 shadow-3xs outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-slate-400 placeholder:font-normal"
          />
          <button
            type="button"
            onClick={() => setShowDropdown(!showDropdown)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
            title="Toggle recent search list"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => handleSearch()}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition-all shrink-0 font-sans"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Search</span>
        </button>
      </div>

      {/* Error message */}
      {errorMessage && (
        <div className="flex items-center gap-1.5 text-red-600 font-bold text-[11px] mt-1 animate-fadeIn">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Dropdown with results */}
      {showDropdown && searchResults.length > 0 && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100 animate-fadeIn">
          <div className="bg-slate-50 px-3 py-1.5 text-[9px] font-black tracking-wider text-slate-400 uppercase">
            Matched {searchResults.length} Students (Click to Select)
          </div>
          {searchResults.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => selectStudent(s)}
              className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-slate-50 text-slate-800 flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <div>
                  <span className="text-slate-900 block font-black">{s.fullName}</span>
                  <span className="text-slate-400 font-medium text-[10px] block font-mono">
                    Adm Code: {s.admissionNo} • Class: {s.classId}
                  </span>
                </div>
              </div>
              {selectedStudentId === s.id && (
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Selected Student Confirmation indicator */}
      {currentStudent && !errorMessage && !showDropdown && (
        <div className="flex items-center gap-1.5 text-emerald-700 font-extrabold text-[11px] mt-1 bg-emerald-50/50 border border-emerald-100/30 px-2 py-1 rounded-md w-fit animate-fadeIn">
          <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>
            Selected Student: <strong className="underline">{currentStudent.fullName}</strong> ({currentStudent.admissionNo})
          </span>
        </div>
      )}
    </div>
  );
}
