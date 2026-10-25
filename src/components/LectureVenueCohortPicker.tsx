/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Non-Restrictive Lecture Venue, Study Mode & Intake Cohort Selector
 * Eastport International College Portal
 * 
 * Allows seamless assignment of Full-Time, Part-Time, Weekend, and Distance learners
 * across campus lecture halls, laboratories, and virtual learning hubs without rigid constraints.
 */

import React, { useState, useMemo, useEffect } from "react";
import { ClassStream, SchoolClass } from "../types";
import {
  Building2,
  Calendar,
  Clock,
  Laptop,
  Check,
  ChevronDown,
  Sparkles,
  MapPin,
  Compass,
  Edit3
} from "lucide-react";

export interface LectureVenueCohortPickerProps {
  streams: ClassStream[];
  classes: SchoolClass[];
  selectedClassId?: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export const EASTPORT_STUDY_MODES = [
  { id: "fulltime", name: "Full-Time Regular (Day)", icon: Building2, desc: "Mon - Fri (8:00 AM - 4:30 PM) on-campus lectures & labs" },
  { id: "evening", name: "Part-Time / Evening Classes", icon: Clock, desc: "Mon - Fri (5:30 PM - 8:30 PM) working professional classes" },
  { id: "weekend", name: "Weekend Intensive", icon: Calendar, desc: "Saturdays & Sundays (8:00 AM - 5:00 PM) intensive modules" },
  { id: "odel", name: "Open & Distance e-Learning (ODeL)", icon: Laptop, desc: "Virtual classrooms, LMS portal & monthly weekend seminars" },
  { id: "block", name: "Work-Based / Block Release", icon: Compass, desc: "3-week intensive modules per term with workplace attachment" }
];

export const STANDARD_CAMPUS_VENUES = [
  "Main Campus - Lecture Theatre 1 (Main Hall)",
  "Main Campus - Lecture Hall 101",
  "Health Sciences & Nursing Skills Lab (Floor 2)",
  "Computer Science & ICT Lab 1 (Tech Wing)",
  "Business & Management Studies Room 204",
  "Science Complex & Biology Lab",
  "Hospitality & Culinary Arts Kitchen Unit",
  "Engineering & Technical Workshop A",
  "Virtual Classroom Hub (ODeL / Online E-Portal)"
];

export const STANDARD_INTAKE_COHORTS = [
  "January 2026 Intake (Term 1)",
  "May 2026 Intake (Term 2)",
  "September 2026 Intake (Term 3)",
  "Modular / Fast-Track Cohort"
];

export const LectureVenueCohortPicker: React.FC<LectureVenueCohortPickerProps> = ({
  streams,
  classes,
  selectedClassId,
  value,
  onChange,
  label = "Mode of Study / Lecture Session",
  required = true,
  disabled = false,
  className = ""
}) => {
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const [selectedStudyMode, setSelectedStudyMode] = useState<string>("Full-Time Regular (Day)");
  const [selectedVenue, setSelectedVenue] = useState<string>("Main Campus - Lecture Theatre 1 (Main Hall)");
  const [selectedCohort, setSelectedCohort] = useState<string>("January 2026 Intake (Term 1)");

  // Sync initial or existing value
  useEffect(() => {
    if (value) {
      // Check if value matches existing stream ID
      const matchingStream = streams.find((s) => s.id === value || s.name === value);
      if (matchingStream) {
        // Known stream
        setIsCustomMode(false);
      } else {
        // Could be composite or custom text
        setCustomInput(value);
      }
    } else {
      // Provide intelligent default without blocking
      const defaultVal = streams[0]?.id || "Full-Time Regular (Day) - Main Campus";
      onChange(defaultVal);
    }
  }, [value, streams]);

  // Available streams: grouped by class if matching, plus all general streams
  const allAvailableStreams = useMemo(() => {
    // If selectedClassId matches some streams, put them first
    const classSpecific = streams.filter((s) => selectedClassId && s.classId === selectedClassId);
    const others = streams.filter((s) => !selectedClassId || s.classId !== selectedClassId);
    return {
      classSpecific,
      others
    };
  }, [streams, selectedClassId]);

  const handleSelectPredefined = (streamVal: string) => {
    setIsCustomMode(false);
    onChange(streamVal);
  };

  const handleApplyComposite = (studyMode: string, venue: string, cohort: string) => {
    const compositeName = `${studyMode} • ${venue} (${cohort})`;
    setIsCustomMode(false);
    onChange(compositeName);
  };

  const handleCustomChange = (text: string) => {
    setCustomInput(text);
    onChange(text);
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      {/* Label and Mode Toggle */}
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-indigo-600" />
          <span>{label}</span>
          {required && <span className="text-rose-500 font-bold">*</span>}
        </label>

        <button
          type="button"
          onClick={() => {
            setIsCustomMode(!isCustomMode);
            if (!isCustomMode && !customInput) {
              setCustomInput(value || "Full-Time Regular (Day) - Main Campus");
            }
          }}
          disabled={disabled}
          className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded transition-colors cursor-pointer"
        >
          <Edit3 className="w-3 h-3" />
          <span>{isCustomMode ? "Choose Standard Venue" : "Custom Venue / Cohort"}</span>
        </button>
      </div>

      {isCustomMode ? (
        /* Custom Free-Text Venue & Cohort Input */
        <div className="space-y-1.5 animate-fadeIn">
          <input
            type="text"
            required={required}
            disabled={disabled}
            placeholder="e.g. Full-Time Regular (Day) - Skills Lab 2 / Jan 2026 Intake"
            value={customInput}
            onChange={(e) => handleCustomChange(e.target.value)}
            className="w-full bg-white p-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-1 focus:ring-indigo-500 outline-none shadow-2xs"
          />
          <div className="flex flex-wrap items-center gap-1 text-[10px] text-slate-500">
            <span className="font-semibold text-slate-600">Quick suggestions:</span>
            <button
              type="button"
              onClick={() => handleCustomChange("Full-Time Regular (Day) - Main Campus")}
              className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 cursor-pointer"
            >
              Full-Time Day
            </button>
            <button
              type="button"
              onClick={() => handleCustomChange("Part-Time / Evening Classes - Wing B")}
              className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 cursor-pointer"
            >
              Evening Classes
            </button>
            <button
              type="button"
              onClick={() => handleCustomChange("Weekend Intensive - Executive Suite")}
              className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 cursor-pointer"
            >
              Weekend Cohort
            </button>
            <button
              type="button"
              onClick={() => handleCustomChange("Open & Distance e-Learning (ODeL) - Virtual Portal")}
              className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 cursor-pointer"
            >
              Online / ODeL
            </button>
          </div>
        </div>
      ) : (
        /* Comprehensive Smart Dropdown */
        <div className="space-y-1.5">
          <select
            value={value}
            required={required}
            disabled={disabled}
            onChange={(e) => {
              if (e.target.value === "__CUSTOM__") {
                setIsCustomMode(true);
                setCustomInput("Full-Time Regular (Day) - Main Campus");
                onChange("Full-Time Regular (Day) - Main Campus");
              } else {
                handleSelectPredefined(e.target.value);
              }
            }}
            className="w-full bg-white p-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-1 focus:ring-indigo-500 outline-none shadow-2xs"
          >
            {/* 1. Class-Specific Predefined Streams */}
            {allAvailableStreams.classSpecific.length > 0 && (
              <optgroup label="Program-Specific Cohorts">
                {allAvailableStreams.classSpecific.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (Assigned Cohort)
                  </option>
                ))}
              </optgroup>
            )}

            {/* 2. Standard Study Modes & Venues */}
            <optgroup label="Standard College Study Modes & Facilities">
              <option value="Full-Time Regular (Day) - Main Campus">
                Full-Time Regular (Day) - Main Campus Lecture Halls
              </option>
              <option value="Full-Time Regular (Day) - Skills Lab 1">
                Full-Time Regular (Day) - Practical Skills Lab (Floor 2)
              </option>
              <option value="Part-Time / Evening Classes - Room 204">
                Part-Time / Evening Classes - Room 204 (5:30 PM - 8:30 PM)
              </option>
              <option value="Weekend Intensive - Executive Wing">
                Weekend Intensive - Executive Wing (Saturdays & Sundays)
              </option>
              <option value="Open & Distance e-Learning (ODeL) - Virtual Hub">
                Open & Distance e-Learning (ODeL) - Virtual Classroom Hub
              </option>
              <option value="Work-Based / Block Release - Training Lab">
                Work-Based / Block Release - Training Lab
              </option>
            </optgroup>

            {/* 3. All Other Configured Campus Streams */}
            {allAvailableStreams.others.length > 0 && (
              <optgroup label="Other Campus Cohorts & Venues">
                {allAvailableStreams.others.map((s) => {
                  const classMatch = classes.find((c) => c.id === s.classId);
                  const classNameClean = (classMatch?.name || "").replace(" (CBC)", "");
                  return (
                    <option key={s.id} value={s.id}>
                      {s.name} {classNameClean ? `(${classNameClean})` : ""}
                    </option>
                  );
                })}
              </optgroup>
            )}

            {/* 4. Custom Entry Option */}
            <optgroup label="Custom / Other">
              <option value="__CUSTOM__">+ Enter Custom Lecture Venue / Cohort Name...</option>
            </optgroup>
          </select>

          {/* Quick Study Mode Badges for 1-Click Switching */}
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
              Study Mode:
            </span>
            {EASTPORT_STUDY_MODES.slice(0, 4).map((mode) => {
              const isActive = value.toLowerCase().includes(mode.name.toLowerCase().split(" ")[0]);
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    const venueText = `${mode.name} - Main Campus`;
                    handleSelectPredefined(venueText);
                  }}
                  className={`text-[9.5px] px-2 py-0.5 rounded-full font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-2xs font-bold"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  }`}
                >
                  <mode.icon className="w-2.5 h-2.5" />
                  <span>{mode.name.split(" ")[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
export default LectureVenueCohortPicker;
