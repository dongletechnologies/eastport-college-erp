import React, { useState, useRef, DragEvent, ChangeEvent } from "react";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  X,
  AlertCircle,
  Download,
  ArrowRight,
  RefreshCw,
  UserPlus,
  FileText,
  Check,
  ChevronRight,
  Filter,
  Sparkles,
  Search,
  HelpCircle
} from "lucide-react";
import { Applicant, Gender, SchoolClass, ClassStream } from "../types";
import { generateStudentAdmissionNo } from "../utils/idFormatter";
import { formatDate } from "../lib/dateUtils";

interface ApplicantCsvImporterProps {
  isOpen: boolean;
  onClose: () => void;
  applicants: Applicant[];
  classes?: SchoolClass[];
  streams?: ClassStream[];
  onImportApplicants: (newApplicants: Applicant[], importedCount: number) => void;
}

interface ParsedRow {
  id: string;
  rawData: Record<string, string>;
  mapped: {
    fullName: string;
    gender: Gender;
    dateOfBirth: string;
    classApplied: string;
    streamApplied: string;
    guardianName: string;
    guardianPhone: string;
    guardianEmail: string;
    kcseGrade: string;
    kcseIndexNo: string;
    nationalIdNo: string;
    previousSchool: string;
    appliedDate: string;
    status: "Pending" | "Interview Scheduled" | "Passed" | "Failed" | "Approved" | "Converted" | "Pending Approval";
    interviewScore?: number;
    bloodGroup?: string;
    allergies?: string;
    chronicConditions?: string;
  };
  isValid: boolean;
  validationMessages: string[];
  selected: boolean;
}

// Field definitions for mapping
const TARGET_FIELDS = [
  { key: "fullName", label: "Full Name", required: true, aliases: ["name", "full name", "student name", "applicant name", "candidate"] },
  { key: "gender", label: "Gender", required: false, aliases: ["gender", "sex"] },
  { key: "dateOfBirth", label: "Date of Birth", required: false, aliases: ["dob", "date of birth", "birthdate"] },
  { key: "classApplied", label: "Course / Class Applied", required: false, aliases: ["class", "course", "grade", "class applied", "course applied", "program"] },
  { key: "streamApplied", label: "Mode of Study / Campus", required: false, aliases: ["stream", "campus", "branch", "stream applied", "mode of study", "study mode"] },
  { key: "guardianName", label: "Guardian / Parent Name", required: false, aliases: ["guardian", "parent", "parent name", "guardian name", "next of kin"] },
  { key: "guardianPhone", label: "Guardian / Parent Phone", required: false, aliases: ["phone", "parent phone", "guardian phone", "mobile", "contact"] },
  { key: "guardianEmail", label: "Guardian / Parent Email", required: false, aliases: ["email", "parent email", "guardian email"] },
  { key: "kcseGrade", label: "KCSE / Prior Grade", required: false, aliases: ["kcse grade", "grade", "qualification", "mean grade"] },
  { key: "kcseIndexNo", label: "KCSE Index Number", required: false, aliases: ["kcse index", "index no", "index number"] },
  { key: "nationalIdNo", label: "National ID / Passport No", required: false, aliases: ["national id", "id number", "id no", "passport"] },
  { key: "previousSchool", label: "Previous School / College", required: false, aliases: ["previous school", "former school", "high school"] },
  { key: "appliedDate", label: "Application Date", required: false, aliases: ["date", "applied date", "application date"] },
  { key: "status", label: "Initial Pipeline Status", required: false, aliases: ["status", "stage", "pipeline status"] },
  { key: "interviewScore", label: "Entrance / Assessment Score", required: false, aliases: ["score", "interview score", "mark", "test score"] },
  { key: "bloodGroup", label: "Blood Group", required: false, aliases: ["blood group", "blood type"] },
  { key: "allergies", label: "Allergies", required: false, aliases: ["allergies", "allergy"] },
  { key: "chronicConditions", label: "Medical Conditions", required: false, aliases: ["medical", "chronic conditions", "health"] }
];

const SAMPLE_CSV_CONTENT = `Full Name,Gender,Date of Birth,Course Applied,Mode of Study,Guardian Name,Guardian Phone,Guardian Email,KCSE Grade,KCSE Index No,National ID No,Previous School,Application Date,Status,Assessment Score,Blood Group,Allergies,Medical Conditions
Mercy Kiprop,Female,2005-04-12,NA: Certified Nurse Assistant Course / Caregivers (C12-CNA),Full Time / Regular,John Mutua,+254 712 123 456,mutua.john@gmail.com,B-,12345678/001,38291042,Alliance High School,2026-08-01,Pending,78,A+,Peanuts,None
Mercy Wanjiku,Female,2004-11-20,Supply Chain Management,Part Time / Evening,Peter Wanjiku,+254 722 987 654,pwanjiku@yahoo.com,B,87654321/002,39102934,Kenya High School,2026-08-02,Interview Scheduled,84,O+,Dust,Asthma
Brian Ochieng,Male,2005-01-15,Journalism and Mass Communication,Full Time / Regular,Mary Ochieng,+254 733 456 789,mary.o@hotmail.com,C+,56781234/003,37482910,Maseno School,2026-08-03,Pending,65,B+,None,None
Faith Chebet,Female,2004-09-08,Business Management,Weekend / Distance,David Kiprono,+254 701 234 567,david.kiprono@gmail.com,A-,23456789/004,38901234,Moi Girls High School,2026-08-04,Passed,91,AB+,Penicillin,None
Samuel Hassan,Male,2005-06-30,Information Communication Technology,Full Time / Regular,Amina Hassan,+254 798 765 432,amina.h@outlook.com,C,34567890/005,39501239,Garissa High School,2026-08-05,Pending,72,O-,None,None`;

export const ApplicantCsvImporter: React.FC<ApplicantCsvImporterProps> = ({
  isOpen,
  onClose,
  applicants,
  classes = [],
  streams = [],
  onImportApplicants
}) => {
  const [step, setStep] = useState<"upload" | "map" | "preview" | "summary">("upload");
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({}); // targetKey -> csvHeader
  const [parsedRecords, setParsedRecords] = useState<ParsedRow[]>([]);
  const [searchFilter, setSearchFilter] = useState("");
  const [globalStatusOverride, setGlobalStatusOverride] = useState<string>("Pending");
  const [importedCount, setImportedCount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Helper to parse CSV String safely
  const parseCsvText = (text: string) => {
    const lines = text.split(/\r\n|\n/).filter(line => line.trim().length > 0);
    if (lines.length === 0) return { headers: [], data: [] };

    const parseLine = (line: string): string[] => {
      const result: string[] = [];
      let current = "";
      let inQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"' || char === "'") {
          if (inQuotes && line[i + 1] === char) {
            current += char;
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === "," && !inQuotes) {
          result.push(current.trim());
          current = "";
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };

    const headers = parseLine(lines[0]).map(h => h.replace(/^["']|["']$/g, "").trim());
    const data: Record<string, string>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseLine(lines[i]);
      if (values.length === 0 || (values.length === 1 && !values[0])) continue;
      const row: Record<string, string> = {};
      headers.forEach((header, index) => {
        const rawVal = values[index] ? values[index].replace(/^["']|["']$/g, "").trim() : "";
        row[header] = rawVal;
      });
      data.push(row);
    }

    return { headers, data };
  };

  // Process file contents
  const processCsvContent = (content: string, nameStr: string) => {
    const { headers, data } = parseCsvText(content);
    if (headers.length === 0 || data.length === 0) {
      alert("The selected CSV file appears to be empty or improperly formatted.");
      return;
    }

    setFileName(nameStr);
    setRawHeaders(headers);
    setRawRows(data);

    // Auto-map columns
    const initialMapping: Record<string, string> = {};
    TARGET_FIELDS.forEach(field => {
      const matchedHeader = headers.find(h => {
        const lowerH = h.toLowerCase().replace(/[^a-z0-9]/g, "");
        return field.aliases.some(alias => {
          const lowerA = alias.toLowerCase().replace(/[^a-z0-9]/g, "");
          return lowerH === lowerA || lowerH.includes(lowerA);
        });
      });
      if (matchedHeader) {
        initialMapping[field.key] = matchedHeader;
      } else {
        initialMapping[field.key] = "";
      }
    });

    setColumnMapping(initialMapping);
    setStep("map");
  };

  // Drag & drop handlers
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const uploadedFile = e.dataTransfer.files[0];
      if (!uploadedFile.name.toLowerCase().endsWith(".csv") && !uploadedFile.name.toLowerCase().endsWith(".txt")) {
        alert("Please upload a valid .csv or .txt spreadsheet file.");
        return;
      }
      setFile(uploadedFile);
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        processCsvContent(text, uploadedFile.name);
      };
      reader.readAsText(uploadedFile);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const uploadedFile = e.target.files[0];
      setFile(uploadedFile);
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        processCsvContent(text, uploadedFile.name);
      };
      reader.readAsText(uploadedFile);
    }
  };

  const handleLoadDemoData = () => {
    processCsvContent(SAMPLE_CSV_CONTENT, "sample_applicants_admissions.csv");
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "Admissions_Applicants_Import_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Mapping confirmation -> Build preview records
  const handleConfirmMapping = () => {
    const todayStr = new Date().toISOString().split("T")[0];
    const defaultClassName = classes.length > 0 ? classes[0].name : "NA: Certified Nurse Assistant Course / Caregivers (C12-CNA)";
    const defaultStreamName = streams.length > 0 ? streams[0].name : "Main Campus";

    const rows: ParsedRow[] = rawRows.map((raw, idx) => {
      const getVal = (fieldKey: string) => {
        const mappedHeader = columnMapping[fieldKey];
        return mappedHeader && raw[mappedHeader] ? raw[mappedHeader].trim() : "";
      };

      const fullName = getVal("fullName");
      const rawGender = getVal("gender").toLowerCase();
      let gender: Gender = Gender.MALE;
      if (rawGender.includes("f") || rawGender.includes("female") || rawGender.includes("girl") || rawGender.includes("woman")) {
        gender = Gender.FEMALE;
      }

      const dateOfBirth = getVal("dateOfBirth") || "2005-01-01";
      const classApplied = getVal("classApplied") || defaultClassName;
      const streamApplied = getVal("streamApplied") || defaultStreamName;
      const guardianName = getVal("guardianName") || "Parent / Sponsor";
      const guardianPhone = getVal("guardianPhone") || "+254 700 000 000";
      const guardianEmail = getVal("guardianEmail") || "";
      const kcseGrade = getVal("kcseGrade") || "B-";
      const kcseIndexNo = getVal("kcseIndexNo") || "";
      const nationalIdNo = getVal("nationalIdNo") || "";
      const previousSchool = getVal("previousSchool") || "";
      const appliedDate = getVal("appliedDate") || todayStr;
      
      let statusVal = getVal("status") || "Pending";
      const validStatuses = ["Pending", "Interview Scheduled", "Passed", "Failed", "Approved", "Converted", "Pending Approval"];
      if (!validStatuses.includes(statusVal)) {
        statusVal = "Pending";
      }

      const scoreStr = getVal("interviewScore");
      const interviewScore = scoreStr && !isNaN(Number(scoreStr)) ? Number(scoreStr) : undefined;

      const bloodGroup = getVal("bloodGroup");
      const allergies = getVal("allergies");
      const chronicConditions = getVal("chronicConditions");

      const validationMessages: string[] = [];
      let isValid = true;

      if (!fullName) {
        isValid = false;
        validationMessages.push("Missing Full Name");
      }
      if (!guardianPhone || guardianPhone === "+254 700 000 000") {
        validationMessages.push("Default phone number assigned");
      }

      return {
        id: `row-${idx}-${Date.now()}`,
        rawData: raw,
        mapped: {
          fullName,
          gender,
          dateOfBirth,
          classApplied,
          streamApplied,
          guardianName,
          guardianPhone,
          guardianEmail,
          kcseGrade,
          kcseIndexNo,
          nationalIdNo,
          previousSchool,
          appliedDate,
          status: statusVal as any,
          interviewScore,
          bloodGroup,
          allergies,
          chronicConditions
        },
        isValid,
        validationMessages,
        selected: isValid
      };
    });

    setParsedRecords(rows);
    setStep("preview");
  };

  // Toggle selection
  const handleToggleRowSelect = (id: string) => {
    setParsedRecords(prev => prev.map(r => r.id === id ? { ...r, selected: !r.selected } : r));
  };

  const handleToggleSelectAll = () => {
    const allSelected = parsedRecords.every(r => r.selected);
    setParsedRecords(prev => prev.map(r => ({ ...r, selected: !allSelected && r.isValid })));
  };

  // Final Import
  const handleExecuteImport = () => {
    setIsProcessing(true);
    const selectedRows = parsedRecords.filter(r => r.selected && r.isValid);
    if (selectedRows.length === 0) {
      alert("No valid rows selected for import.");
      setIsProcessing(false);
      return;
    }

    setTimeout(() => {
      const nowTs = Date.now();
      const newApplicantObjects: Applicant[] = selectedRows.map((row, index) => {
        const m = row.mapped;
        const finalStatus = globalStatusOverride !== "keep" ? (globalStatusOverride as any) : m.status;

        return {
          id: `APP-IMP-${nowTs}-${index + 1}`,
          admissionNo: generateStudentAdmissionNo(index + 101, m.classApplied, 2026),
          fullName: m.fullName,
          gender: m.gender,
          dateOfBirth: m.dateOfBirth,
          classApplied: m.classApplied,
          streamApplied: m.streamApplied,
          guardianName: m.guardianName,
          guardianPhone: m.guardianPhone,
          guardianEmail: m.guardianEmail,
          kcseGrade: m.kcseGrade,
          kcseIndexNo: m.kcseIndexNo,
          nationalIdNo: m.nationalIdNo,
          previousSchool: m.previousSchool,
          appliedDate: m.appliedDate,
          status: finalStatus,
          interviewScore: m.interviewScore,
          bloodGroup: m.bloodGroup,
          allergies: m.allergies ? m.allergies.split(",").map(a => a.trim()) : [],
          chronicConditions: m.chronicConditions,
          emergencyContactName: m.guardianName,
          emergencyContactPhone: m.guardianPhone,
          applicationSource: "Bulk CSV Import",
          documentsChecklist: {
            birthCertificate: true,
            kcseCertificate: !!m.kcseGrade,
            nationalIdCopy: !!m.nationalIdNo
          }
        };
      });

      const updatedList = [...newApplicantObjects, ...applicants];
      onImportApplicants(updatedList, newApplicantObjects.length);
      setImportedCount(newApplicantObjects.length);
      setIsProcessing(false);
      setStep("summary");
    }, 400);
  };

  const filteredPreviewRows = parsedRecords.filter(r => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      r.mapped.fullName.toLowerCase().includes(q) ||
      r.mapped.classApplied.toLowerCase().includes(q) ||
      r.mapped.guardianName.toLowerCase().includes(q) ||
      r.mapped.guardianPhone.toLowerCase().includes(q)
    );
  });

  const validCount = parsedRecords.filter(r => r.isValid).length;
  const selectedCount = parsedRecords.filter(r => r.selected).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fadeIn">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600/30 text-indigo-400 rounded-xl border border-indigo-500/30">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base tracking-wide flex items-center gap-2">
                <span>Bulk CSV Applicant Importer</span>
                <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 px-2 py-0.5 rounded-full uppercase font-mono">
                  Admissions Engine
                </span>
              </h3>
              <p className="text-slate-400 text-xs">
                Import, map, validate, and onboard multiple applicant records seamlessly into the pipeline.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Indicator */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-2 sm:gap-6 w-full justify-between sm:justify-start">
            <div className={`flex items-center gap-1.5 ${step === "upload" ? "text-indigo-600 font-extrabold" : step !== "upload" ? "text-emerald-600" : ""}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${step === "upload" ? "bg-indigo-600 text-white" : step !== "upload" ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"}`}>
                {step !== "upload" ? <Check className="w-3 h-3 text-white" /> : "1"}
              </span>
              <span>1. Upload File</span>
            </div>

            <ChevronRight className="w-3.5 h-3.5 text-slate-300 hidden sm:block" />

            <div className={`flex items-center gap-1.5 ${step === "map" ? "text-indigo-600 font-extrabold" : step === "preview" || step === "summary" ? "text-emerald-600" : ""}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${step === "map" ? "bg-indigo-600 text-white" : step === "preview" || step === "summary" ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"}`}>
                {step === "preview" || step === "summary" ? <Check className="w-3 h-3 text-white" /> : "2"}
              </span>
              <span>2. Column Mapping</span>
            </div>

            <ChevronRight className="w-3.5 h-3.5 text-slate-300 hidden sm:block" />

            <div className={`flex items-center gap-1.5 ${step === "preview" ? "text-indigo-600 font-extrabold" : step === "summary" ? "text-emerald-600" : ""}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${step === "preview" ? "bg-indigo-600 text-white" : step === "summary" ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"}`}>
                {step === "summary" ? <Check className="w-3 h-3 text-white" /> : "3"}
              </span>
              <span>3. Preview &amp; Validate</span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="text-[11px] text-indigo-700 hover:text-indigo-900 font-bold flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              title="Download clean sample CSV file"
            >
              <Download className="w-3 h-3" />
              <span>Download CSV Template</span>
            </button>
          </div>
        </div>

        {/* Modal Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* STEP 1: UPLOAD AREA */}
          {step === "upload" && (
            <div className="space-y-6">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all cursor-pointer flex flex-col items-center justify-center relative ${
                  isDragging
                    ? "border-indigo-500 bg-indigo-50/70 scale-[1.01]"
                    : "border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-slate-50"
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={handleFileInputChange}
                />

                <div className="p-4 bg-indigo-100 text-indigo-600 rounded-2xl mb-4 shadow-inner">
                  <Upload className="w-8 h-8" />
                </div>

                <h4 className="text-base font-extrabold text-slate-800 mb-1">
                  Drag and drop your CSV spreadsheet here
                </h4>
                <p className="text-xs text-slate-500 max-w-md leading-relaxed mb-4">
                  Upload an intake list containing student applicant names, genders, contact details, grades, and programs applied.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Browse CSV File</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLoadDemoData();
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Load Demo Sample Data</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 font-mono mt-4">
                  Supported format: .csv, .txt (Comma Separated Values)
                </p>
              </div>

              {/* Instructions / Template Guidance */}
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 space-y-2">
                <div className="flex items-center gap-2 font-bold text-amber-950">
                  <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Expected CSV Column Format & Header Aliases</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  The system automatically recognizes headers such as <strong>Full Name</strong>, <strong>Gender</strong>, <strong>Date of Birth</strong>, <strong>Course Applied</strong>, <strong>Guardian Name</strong>, <strong>Guardian Phone</strong>, <strong>KCSE Grade</strong>, and <strong>National ID</strong>. You will be able to review and map column headers on the next step.
                </p>
                <div className="pt-1 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="text-amber-900 underline font-extrabold hover:text-amber-950 text-[11px] inline-flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    Download Official Admissions Template (.CSV)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: COLUMN MAPPING */}
          {step === "map" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between bg-slate-100 p-3 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                  <span>
                    Loaded File: <strong className="text-slate-900 font-bold">{fileName}</strong> ({rawRows.length} rows detected)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep("upload")}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold underline"
                >
                  Change File
                </button>
              </div>

              <div>
                <h4 className="font-extrabold text-sm text-slate-800 mb-1">
                  Map CSV Columns to Applicant Fields
                </h4>
                <p className="text-xs text-slate-500 mb-4">
                  Match each Applicant database property with the corresponding header from your uploaded file.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto p-1 pr-2">
                  {TARGET_FIELDS.map((target) => {
                    const currentMappedHeader = columnMapping[target.key] || "";
                    const isMapped = !!currentMappedHeader;

                    return (
                      <div
                        key={target.key}
                        className={`p-3 rounded-xl border transition-all text-xs flex flex-col justify-between ${
                          isMapped
                            ? "bg-white border-slate-200 shadow-3xs"
                            : target.required
                            ? "bg-rose-50/50 border-rose-200"
                            : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="font-bold text-slate-800 flex items-center gap-1">
                            <span>{target.label}</span>
                            {target.required && <span className="text-rose-500 font-black">*</span>}
                          </label>
                          {isMapped ? (
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Check className="w-2.5 h-2.5" /> Mapped
                            </span>
                          ) : target.required ? (
                            <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full">
                              Required
                            </span>
                          ) : (
                            <span className="text-[10px] bg-slate-200 text-slate-600 font-medium px-2 py-0.5 rounded-full">
                              Optional
                            </span>
                          )}
                        </div>

                        <select
                          value={currentMappedHeader}
                          onChange={(e) =>
                            setColumnMapping({ ...columnMapping, [target.key]: e.target.value })
                          }
                          className="w-full bg-white p-2 rounded-lg border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        >
                          <option value="">-- Do Not Import / Leave Blank --</option>
                          {rawHeaders.map((header) => (
                            <option key={header} value={header}>
                              CSV Column: {header}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: PREVIEW & VALIDATION TABLE */}
          {step === "preview" && (
            <div className="space-y-4">
              {/* Controls bar */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Pipeline Override Status:</span>
                    <select
                      value={globalStatusOverride}
                      onChange={(e) => setGlobalStatusOverride(e.target.value)}
                      className="bg-white border border-slate-300 font-bold text-slate-800 rounded-lg p-1.5 focus:outline-none"
                    >
                      <option value="keep">Keep CSV Status Mapping</option>
                      <option value="Pending">Force All to: Pending Review</option>
                      <option value="Interview Scheduled">Force All to: Interview Scheduled</option>
                      <option value="Passed">Force All to: Qualified / Passed</option>
                    </select>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Filter preview list..."
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      className="pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs w-48 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-slate-600 font-semibold">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">
                    {selectedCount} Selected for Import
                  </span>
                  <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-bold">
                    {parsedRecords.length} Total Rows
                  </span>
                </div>
              </div>

              {/* Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs max-h-[400px] overflow-y-auto">
                <table className="w-full text-left text-xs font-sans">
                  <thead className="bg-slate-900 text-white text-[11px] uppercase tracking-wider sticky top-0 z-10">
                    <tr>
                      <th className="p-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={parsedRecords.length > 0 && parsedRecords.every(r => r.selected)}
                          onChange={handleToggleSelectAll}
                          className="rounded cursor-pointer"
                        />
                      </th>
                      <th className="p-3">Applicant Name</th>
                      <th className="p-3">Course / Class</th>
                      <th className="p-3">Guardian Contact</th>
                      <th className="p-3">KCSE / ID</th>
                      <th className="p-3">Pipeline Stage</th>
                      <th className="p-3 text-right">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {filteredPreviewRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400">
                          No rows match your filter.
                        </td>
                      </tr>
                    ) : (
                      filteredPreviewRows.map((row) => (
                        <tr
                          key={row.id}
                          className={`hover:bg-slate-50 transition-colors ${
                            !row.isValid ? "bg-rose-50/30" : row.selected ? "bg-indigo-50/20" : ""
                          }`}
                        >
                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              disabled={!row.isValid}
                              checked={row.selected}
                              onChange={() => handleToggleRowSelect(row.id)}
                              className="rounded cursor-pointer"
                            />
                          </td>
                          <td className="p-3 font-extrabold text-slate-850">
                            <div>{row.mapped.fullName || <span className="text-rose-500 italic">Empty Name</span>}</div>
                            <div className="text-[10px] text-slate-400 font-normal">
                              {row.mapped.gender} • DOB: {formatDate(row.mapped.dateOfBirth)}
                            </div>
                          </td>
                          <td className="p-3 font-medium text-slate-700">
                            <div>{row.mapped.classApplied}</div>
                            <div className="text-[10px] text-slate-400">{row.mapped.streamApplied}</div>
                          </td>
                          <td className="p-3 font-mono text-[11px] text-slate-700">
                            <div>{row.mapped.guardianName}</div>
                            <div className="text-[10px] text-slate-400">{row.mapped.guardianPhone}</div>
                          </td>
                          <td className="p-3 text-slate-600 font-mono text-[11px]">
                            <div>Grade: {row.mapped.kcseGrade}</div>
                            <div className="text-[10px] text-slate-400">ID: {row.mapped.nationalIdNo || "N/A"}</div>
                          </td>
                          <td className="p-3 font-semibold">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              {globalStatusOverride !== "keep" ? globalStatusOverride : row.mapped.status}
                            </span>
                          </td>
                          <td className="p-3 text-right font-medium">
                            {row.isValid ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Valid
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full" title={row.validationMessages.join(", ")}>
                                <AlertCircle className="w-3 h-3 text-rose-600" /> Invalid
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 4: SUMMARY & SUCCESS */}
          {step === "summary" && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-extrabold text-slate-900">
                Import Successful!
              </h4>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                Successfully onboarded <strong className="text-emerald-700 font-extrabold text-sm">{importedCount} applicant records</strong> into the active Admissions pipeline. All new records have been indexed and saved.
              </p>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl max-w-md mx-auto text-xs text-left space-y-1.5 font-sans">
                <div className="flex justify-between border-b border-slate-200 pb-1">
                  <span className="text-slate-500">Newly Added Candidates:</span>
                  <strong className="text-slate-800 font-bold">{importedCount}</strong>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-1">
                  <span className="text-slate-500">Target Pipeline Stage:</span>
                  <strong className="text-indigo-700 font-bold">
                    {globalStatusOverride !== "keep" ? globalStatusOverride : "Pending Review"}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Applicants In System:</span>
                  <strong className="text-slate-800 font-bold">{applicants.length}</strong>
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Return to Admissions Pipeline</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3.5 flex items-center justify-between">
          <div>
            {step !== "upload" && step !== "summary" && (
              <button
                type="button"
                onClick={() => setStep(step === "preview" ? "map" : "upload")}
                className="text-xs text-slate-600 font-bold hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 transition-colors"
              >
                Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-slate-600 font-bold hover:text-slate-800 px-4 py-1.5 rounded-lg transition-colors"
            >
              {step === "summary" ? "Close" : "Cancel"}
            </button>

            {step === "map" && (
              <button
                type="button"
                onClick={handleConfirmMapping}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-5 py-2 rounded-lg shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>Continue to Preview ({rawRows.length} rows)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {step === "preview" && (
              <button
                type="button"
                disabled={selectedCount === 0 || isProcessing}
                onClick={handleExecuteImport}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs px-5 py-2 rounded-lg shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Importing Applicants...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Import {selectedCount} Selected Applicants</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
