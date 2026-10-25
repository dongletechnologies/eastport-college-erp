/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Comprehensive TVETA-Compliant Fee Structure Configuration & Management Suite
 * Eastport International Training College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 */

import React, { useState, useMemo } from "react";
import {
  BookOpen,
  Plus,
  Edit,
  Trash2,
  Copy,
  Printer,
  Download,
  Eye,
  CheckCircle2,
  AlertCircle,
  FileText,
  Filter,
  Search,
  Layers,
  Coins,
  GraduationCap,
  X,
  Check,
  Upload,
  FileSpreadsheet,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  Building,
  Calendar,
  Users,
  Percent,
  CreditCard,
  ChevronRight,
  MoreHorizontal,
  ChevronDown,
  Lock
} from "lucide-react";
import * as XLSX from "xlsx";
import {
  FeeStructure,
  FeeStructureVoteHeadItem,
  FeeStructureInstallmentMilestone,
  Student,
  StudentFeeBill,
  SchoolClass,
  SchoolProfile,
  EastportCourse
} from "../types";
import {
  EASTPORT_COURSES_CATALOG,
  EASTPORT_SCHOOLS,
  EastportCollegeDatabase,
  generateFeeStructureForCourse,
  resolveStudentCourse
} from "../db";
import {
  generateFeeStructurePDF,
  downloadOfficialFeeStructurePDF,
  printOfficialFeeStructure
} from "../lib/generateFeeStructurePDF";
import { canEditFeeVoteheads } from "../lib/accessControl";

export interface FeeStructureConfigSuiteProps {
  feeStructures: FeeStructure[];
  onUpdateFeeStructures: (structures: FeeStructure[]) => void;
  students: Student[];
  feeBills: StudentFeeBill[];
  onUpdateFeeBills: (bills: StudentFeeBill[]) => void;
  classes: SchoolClass[];
  profile?: SchoolProfile;
  role: string;
  currentUser?: any;
}

const DEFAULT_VOTEHEAD_TEMPLATES: Omit<FeeStructureVoteHeadItem, "id">[] = [
  {
    voteheadCode: "TUI",
    name: "Tuition Fees & Learning Instruction",
    term1Amount: 12000,
    term2Amount: 10000,
    term3Amount: 8000,
    totalAnnualAmount: 30000,
    isMandatory: true,
    category: "Tuition"
  },
  {
    voteheadCode: "EXM",
    name: "TVET CDACC / KNEC Assessment & Registration Levy",
    term1Amount: 3000,
    term2Amount: 2000,
    term3Amount: 1000,
    totalAnnualAmount: 6000,
    isMandatory: true,
    category: "Statutory / Assessment"
  },
  {
    voteheadCode: "PRAC",
    name: "Practical Lab & Workshop Training Consumables",
    term1Amount: 3000,
    term2Amount: 2000,
    term3Amount: 1000,
    totalAnnualAmount: 6000,
    isMandatory: true,
    category: "Practical & Consumables"
  },
  {
    voteheadCode: "LIB",
    name: "Library, e-Resources & ICT Resource Fund",
    term1Amount: 1500,
    term2Amount: 1000,
    term3Amount: 500,
    totalAnnualAmount: 3000,
    isMandatory: true,
    category: "Student Welfare & Amenities"
  },
  {
    voteheadCode: "REG",
    name: "Registration, Student Dossier & Biometric Smart ID",
    term1Amount: 2500,
    term2Amount: 0,
    term3Amount: 0,
    totalAnnualAmount: 2500,
    isMandatory: true,
    category: "Statutory / Assessment"
  },
  {
    voteheadCode: "ACT",
    name: "Co-Curricular, Sports & Student Welfare Fund",
    term1Amount: 1000,
    term2Amount: 500,
    term3Amount: 500,
    totalAnnualAmount: 2000,
    isMandatory: true,
    category: "Student Welfare & Amenities"
  },
  {
    voteheadCode: "MED",
    name: "Emergency First-Aid & Sanatorium Medical Insurance",
    term1Amount: 1000,
    term2Amount: 500,
    term3Amount: 500,
    totalAnnualAmount: 2000,
    isMandatory: true,
    category: "Student Welfare & Amenities"
  },
  {
    voteheadCode: "CAU",
    name: "Caution Money (One-Off, Refundable on Clearance)",
    term1Amount: 1000,
    term2Amount: 0,
    term3Amount: 0,
    totalAnnualAmount: 1000,
    isMandatory: true,
    category: "Statutory / Assessment"
  }
];

export default function FeeStructureConfigSuite({
  feeStructures,
  onUpdateFeeStructures,
  students,
  feeBills,
  onUpdateFeeBills,
  classes,
  profile,
  role,
  currentUser
}: FeeStructureConfigSuiteProps) {
  // Active User & RBAC Authorization Resolution
  const activeUser = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const stored = localStorage.getItem("eastport_college_current_user") || localStorage.getItem("dongle_scholar_current_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }, [currentUser]);

  // Strict Permission Check: Only Top 3 System Admins, Bursar, Principal & Relevant Academic Leadership can edit
  const canEditFees = useMemo(() => {
    return canEditFeeVoteheads(activeUser, role);
  }, [activeUser, role]);
  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSchool, setSelectedSchool] = useState("All");
  const [selectedLevel, setSelectedLevel] = useState("All");
  const [selectedMode, setSelectedMode] = useState("All");

  // Notifications
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "warning" | "info" } | null>(null);
  const showToast = (text: string, type: "success" | "warning" | "info" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4500);
  };

  // Modals
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [editingStructure, setEditingStructure] = useState<FeeStructure | null>(null);

  const [showBatchApplyModal, setShowBatchApplyModal] = useState(false);
  const [targetStructureForApply, setTargetStructureForApply] = useState<FeeStructure | null>(null);
  const [batchApplyTerm, setBatchApplyTerm] = useState<"term1" | "term2" | "term3" | "annual">("term1");
  const [batchApplyOverwrite, setBatchApplyOverwrite] = useState(false);

  const [previewStructure, setPreviewStructure] = useState<FeeStructure | null>(null);
  const [selectedStructureForActions, setSelectedStructureForActions] = useState<FeeStructure | null>(null);

  // Upload Spreadsheet Modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadedRows, setUploadedRows] = useState<any[]>([]);
  const [uploadFileName, setUploadFileName] = useState("");
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Form state for Modal
  const [formCode, setFormCode] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formCourseId, setFormCourseId] = useState("");
  const [formClassId, setFormClassId] = useState("");
  const [formFaculty, setFormFaculty] = useState(EASTPORT_SCHOOLS[0]);
  const [formLevel, setFormLevel] = useState<"Certificate" | "Diploma" | "Artisan" | "Short Course">("Diploma");
  const [formMode, setFormMode] = useState<"Regular Full-Time (Day)" | "Boarding Resident" | "Weekend / Evening" | "Distance / Virtual">("Regular Full-Time (Day)");
  const [formYear, setFormYear] = useState("2026/2027");
  const [formVoteheads, setFormVoteheads] = useState<FeeStructureVoteHeadItem[]>([]);
  const [formInstallments, setFormInstallments] = useState<FeeStructureInstallmentMilestone[]>([
    {
      installmentNumber: 1,
      title: "1st Installment (Reporting & Induction)",
      percentage: 50,
      dueDateDescription: "On reporting / registration day (50% Minimum Threshold)"
    },
    {
      installmentNumber: 2,
      title: "2nd Installment (Mid-Term Assessment)",
      percentage: 30,
      dueDateDescription: "By Week 6 of Academic Term"
    },
    {
      installmentNumber: 3,
      title: "3rd Installment (Pre-Assessment Clearance)",
      percentage: 20,
      dueDateDescription: "Prior to TVET Assessment Cards Release"
    }
  ]);
  const [formStatus, setFormStatus] = useState<"Approved" | "Draft">("Approved");
  const [formEntryRequirement, setFormEntryRequirement] = useState("KCSE C- & Above");
  const [formDurationTerms, setFormDurationTerms] = useState("8 Terms (2.5 - 3 Years)");
  const [formExamBody, setFormExamBody] = useState("KNEC / TVET CDACC");
  const [formPerSubjectRate, setFormPerSubjectRate] = useState<number | "">("");
  const [formPracticalFeePerTerm, setFormPracticalFeePerTerm] = useState<number | "">("");
  const [formPracticalRequirementsText, setFormPracticalRequirementsText] = useState("");
  const [formUniformRequirementsText, setFormUniformRequirementsText] = useState("");
  const [formNotesText, setFormNotesText] = useState("");

  // Summary Metrics
  const metrics = useMemo(() => {
    const totalCount = feeStructures.length;
    const approvedCount = feeStructures.filter(f => f.status === "Approved").length;
    const avgAnnual = totalCount > 0
      ? Math.round(feeStructures.reduce((sum, f) => sum + (f.totalAmount || 0), 0) / totalCount)
      : 0;
    const uniqueDepartments = new Set(feeStructures.map(f => f.facultyDepartment).filter(Boolean)).size;
    return { totalCount, approvedCount, avgAnnual, uniqueDepartments };
  }, [feeStructures]);

  // Filtered Structures
  const filteredStructures = useMemo(() => {
    return feeStructures.filter(f => {
      if (selectedSchool !== "All" && f.facultyDepartment !== selectedSchool) return false;
      if (selectedLevel !== "All" && f.level !== selectedLevel) return false;
      if (selectedMode !== "All" && f.modeOfStudy !== selectedMode) return false;
      if (!searchTerm.trim()) return true;

      const q = searchTerm.toLowerCase();
      const code = (f.code || f.courseCode || f.id || "").toLowerCase();
      const title = (f.title || "").toLowerCase();
      const dept = (f.facultyDepartment || "").toLowerCase();
      return code.includes(q) || title.includes(q) || dept.includes(q);
    });
  }, [feeStructures, searchTerm, selectedSchool, selectedLevel, selectedMode]);

  // Open Create Modal
  const handleOpenCreateModal = () => {
    if (!canEditFees) {
      showToast("Access Denied: Creating fee structures is restricted to System Administrators, Bursar, and Principal.", "warning");
      return;
    }
    setEditingStructure(null);
    const defaultCourse = EASTPORT_COURSES_CATALOG[0];
    setFormCode(`FS-${defaultCourse.code}-2026`);
    setFormTitle(defaultCourse.name);
    setFormCourseId(defaultCourse.id);
    setFormClassId(defaultCourse.id);
    setFormFaculty(defaultCourse.school || EASTPORT_SCHOOLS[0]);
    setFormLevel((defaultCourse.level as any) || "Diploma");
    setFormMode("Regular Full-Time (Day)");
    setFormYear("2026/2027");
    setFormStatus("Approved");

    // Initialize with default templates
    const initialVhs: FeeStructureVoteHeadItem[] = DEFAULT_VOTEHEAD_TEMPLATES.map((tmpl, idx) => ({
      ...tmpl,
      id: `vh-init-${idx + 1}`
    }));
    // Synchronize default tuition with course tuition
    if (defaultCourse.tuitionFee) {
      const tui = defaultCourse.tuitionFee;
      initialVhs[0].term1Amount = Math.round(tui * 0.45);
      initialVhs[0].term2Amount = Math.round(tui * 0.35);
      initialVhs[0].term3Amount = Math.round(tui * 0.20);
      initialVhs[0].totalAnnualAmount = tui;
    }
    setFormVoteheads(initialVhs);
    setFormEntryRequirement(defaultCourse.entryRequirement || "KCSE C- & Above");
    setFormDurationTerms(defaultCourse.durationTerms || "8 Terms (2.5 - 3 Years)");
    setFormExamBody(defaultCourse.examBody || "KNEC / TVET CDACC");
    setFormPerSubjectRate(defaultCourse.perSubjectRate ?? "");
    setFormPracticalFeePerTerm(defaultCourse.practicalFeePerTerm ?? "");
    setFormPracticalRequirementsText((defaultCourse.practicalRequirements || []).join("\n"));
    setFormUniformRequirementsText((defaultCourse.uniformRequirements || []).join("\n"));
    setFormNotesText([
      "All fees are payable via Eastport M-Pesa Paybill 247247 or Equity Bank Direct Deposit prior to reporting.",
      "Eligible Kenyan students may apply for Higher Education Financing (HEF) TVET loans and County Bursaries.",
      "Practical fees cover specialized consumable materials, high-speed workshop connectivity and clinical demonstration labs."
    ].join("\n"));
    setShowConfigModal(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (struct: FeeStructure) => {
    if (!canEditFees) {
      showToast("Access Denied: Altering fee vote-heads is restricted to System Administrators, Bursar, and Principal.", "warning");
      return;
    }
    setEditingStructure(struct);
    setFormCode(struct.code || `FS-${struct.id}`);
    setFormTitle(struct.title || struct.id);
    setFormCourseId(struct.courseId || struct.classId || "");
    setFormClassId(struct.classId || "");
    setFormFaculty(struct.facultyDepartment || EASTPORT_SCHOOLS[0]);
    setFormLevel((struct.level as any) || "Diploma");
    setFormMode((struct.modeOfStudy as any) || "Regular Full-Time (Day)");
    setFormYear(struct.academicYear || "2026/2027");
    setFormStatus((struct.status as any) || "Approved");

    if (struct.voteheadItems && struct.voteheadItems.length > 0) {
      setFormVoteheads(JSON.parse(JSON.stringify(struct.voteheadItems)));
    } else {
      // Fallback
      setFormVoteheads(DEFAULT_VOTEHEAD_TEMPLATES.map((t, idx) => ({ ...t, id: `vh-${idx + 1}` })));
    }

    if (struct.installments && struct.installments.length > 0) {
      setFormInstallments(JSON.parse(JSON.stringify(struct.installments)));
    } else {
      setFormInstallments([
        { installmentNumber: 1, title: "1st Installment (Reporting)", percentage: 50, dueDateDescription: "On reporting (50% Minimum)" },
        { installmentNumber: 2, title: "2nd Installment (Mid-Term)", percentage: 30, dueDateDescription: "By Week 6 of Term" },
        { installmentNumber: 3, title: "3rd Installment (Pre-Assessment)", percentage: 20, dueDateDescription: "Before Examination Cards Release" }
      ]);
    }

    setFormEntryRequirement(struct.entryRequirement || "KCSE C- & Above");
    setFormDurationTerms(struct.durationTerms || "8 Terms (2.5 - 3 Years)");
    setFormExamBody(struct.examBody || "KNEC / TVET CDACC");
    setFormPerSubjectRate(struct.perSubjectRate ?? "");
    setFormPracticalFeePerTerm(struct.practicalFeePerTerm ?? "");
    setFormPracticalRequirementsText((struct.practicalRequirements || []).join("\n"));
    setFormUniformRequirementsText((struct.uniformRequirements || []).join("\n"));
    setFormNotesText((struct.notes || []).join("\n"));

    setShowConfigModal(true);
  };

  // Clone Structure
  const handleCloneStructure = (struct: FeeStructure) => {
    if (!canEditFees) {
      showToast("Access Denied: Cloning fee structures is restricted to System Administrators, Bursar, and Principal.", "warning");
      return;
    }
    const clonedId = `FS-CLONE-${Date.now().toString().slice(-4)}`;
    const clonedCode = `${struct.code || "FS"}-COPY`;
    const cloned: FeeStructure = {
      ...JSON.parse(JSON.stringify(struct)),
      id: clonedId,
      code: clonedCode,
      title: `${struct.title || "Programme"} (Clone)`,
      status: "Draft",
      approvedBy: undefined,
      approvedDate: undefined
    };
    const updated = [cloned, ...feeStructures];
    onUpdateFeeStructures(updated);
    showToast(` Cloned structure created as '${clonedCode}'.`, "success");
  };

  // Delete Structure
  const handleDeleteStructure = (structId: string) => {
    if (!canEditFees) {
      showToast("Access Denied: Removing fee structures is restricted to System Administrators, Bursar, and Principal.", "warning");
      return;
    }
    if (window.confirm("Are you sure you want to remove this fee structure? Existing student bills will remain preserved.")) {
      const updated = feeStructures.filter(f => f.id !== structId);
      onUpdateFeeStructures(updated);
      showToast("Fee structure removed successfully.", "info");
    }
  };

  // Dynamic calculations for Modal
  const calculatedTotals = useMemo(() => {
    const t1 = formVoteheads.reduce((sum, v) => sum + (Number(v.term1Amount) || 0), 0);
    const t2 = formVoteheads.reduce((sum, v) => sum + (Number(v.term2Amount) || 0), 0);
    const t3 = formVoteheads.reduce((sum, v) => sum + (Number(v.term3Amount) || 0), 0);
    const annual = formVoteheads.reduce((sum, v) => sum + (Number(v.totalAnnualAmount) || 0), 0);
    const installmentSum = formInstallments.reduce((sum, i) => sum + (Number(i.percentage) || 0), 0);
    return { t1, t2, t3, annual, installmentSum };
  }, [formVoteheads, formInstallments]);

  // Update Vote-Head Line Item
  const handleUpdateVotehead = (id: string, field: keyof FeeStructureVoteHeadItem, value: any) => {
    setFormVoteheads(prev =>
      prev.map(item => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          // If term amounts changed, auto-update annual
          if (field === "term1Amount" || field === "term2Amount" || field === "term3Amount") {
            const t1 = field === "term1Amount" ? Number(value) || 0 : Number(item.term1Amount) || 0;
            const t2 = field === "term2Amount" ? Number(value) || 0 : Number(item.term2Amount) || 0;
            const t3 = field === "term3Amount" ? Number(value) || 0 : Number(item.term3Amount) || 0;
            updated.totalAnnualAmount = t1 + t2 + t3;
          }
          return updated;
        }
        return item;
      })
    );
  };

  // Add Custom Vote-Head
  const handleAddVotehead = () => {
    const nextId = `vh-custom-${Date.now()}`;
    const newItem: FeeStructureVoteHeadItem = {
      id: nextId,
      voteheadCode: "AUX",
      name: "Auxiliary Institutional Levy",
      term1Amount: 1000,
      term2Amount: 500,
      term3Amount: 500,
      totalAnnualAmount: 2000,
      isMandatory: false,
      category: "Other"
    };
    setFormVoteheads([...formVoteheads, newItem]);
  };

  // Remove Vote-Head
  const handleRemoveVotehead = (id: string) => {
    setFormVoteheads(prev => prev.filter(v => v.id !== id));
  };

  // Save Structure Handler
  const handleSaveFeeStructure = (e: React.FormEvent) => {
    e.preventDefault();

    if (!canEditFees) {
      showToast("Security Access Denied: You do not have authorization to alter institutional fee structures.", "warning");
      return;
    }

    if (!formTitle.trim()) {
      showToast("Programme title is required.", "warning");
      return;
    }

    if (calculatedTotals.installmentSum !== 100) {
      if (!window.confirm(`Warning: Payment installments sum to ${calculatedTotals.installmentSum}%, not 100%. Do you wish to continue?`)) {
        return;
      }
    }

    const structureId = editingStructure ? editingStructure.id : `FS-${Date.now().toString().slice(-6)}`;
    const structureCode = formCode.trim() || `FS-${structureId}`;

    const parseLines = (text: string): string[] => {
      return text
        .split("\n")
        .map(s => s.trim().replace(/^[•\-\*]\s*/, ""))
        .filter(Boolean);
    };

    const newStructure: FeeStructure = {
      id: structureId,
      code: structureCode,
      title: formTitle.trim(),
      courseId: formCourseId,
      courseCode: formCode.replace(/^FS-/, "").replace(/-\d+$/, ""),
      classId: formClassId || formCourseId,
      academicYear: formYear,
      termId: "Y2026-T1",
      level: formLevel,
      facultyDepartment: formFaculty,
      modeOfStudy: formMode,
      entryRequirement: formEntryRequirement.trim() || undefined,
      durationTerms: formDurationTerms.trim() || undefined,
      examBody: formExamBody.trim() || undefined,
      perSubjectRate: formPerSubjectRate === "" ? undefined : Number(formPerSubjectRate),
      practicalFeePerTerm: formPracticalFeePerTerm === "" ? undefined : Number(formPracticalFeePerTerm),
      practicalRequirements: parseLines(formPracticalRequirementsText),
      uniformRequirements: parseLines(formUniformRequirementsText),
      notes: parseLines(formNotesText),
      categoryAmounts: formVoteheads.map(vh => ({
        categoryId: `FC-${vh.voteheadCode}`,
        amount: vh.term1Amount
      })),
      voteheadItems: formVoteheads,
      installments: formInstallments,
      term1Total: calculatedTotals.t1,
      term2Total: calculatedTotals.t2,
      term3Total: calculatedTotals.t3,
      totalAmount: calculatedTotals.annual,
      status: formStatus,
      approvedBy: formStatus === "Approved" ? "Finance Committee" : undefined,
      approvedDate: formStatus === "Approved" ? new Date().toISOString().split("T")[0] : undefined,
      lastUpdated: new Date().toISOString()
    };

    let updatedList: FeeStructure[];
    if (editingStructure) {
      updatedList = feeStructures.map(f => f.id === structureId ? newStructure : f);
      showToast(` Fee structure '${structureCode}' updated successfully!`, "success");
    } else {
      updatedList = [newStructure, ...feeStructures];
      showToast(` New Fee Structure '${structureCode}' authorized and logged!`, "success");
    }

    EastportCollegeDatabase.save("fee_structures", updatedList);
    onUpdateFeeStructures(updatedList);
    setShowConfigModal(false);
  };

  // Auto-fill form from selected Eastport course
  const handleApplyCourseToForm = (course: EastportCourse) => {
    const generated = generateFeeStructureForCourse(course, formYear || "2026/2027");
    setFormCode(generated.code || `FS-${course.code}-2026`);
    setFormTitle(generated.title || course.name);
    setFormCourseId(course.id);
    setFormClassId(course.id);
    setFormFaculty(course.school || EASTPORT_SCHOOLS[0]);
    setFormLevel((course.level as any) || "Diploma");
    setFormMode((generated.modeOfStudy as any) || "Regular Full-Time (Day)");
    setFormVoteheads(generated.voteheadItems || []);
    setFormInstallments(generated.installments || []);
    setFormEntryRequirement(generated.entryRequirement || course.entryRequirement || "KCSE C- & Above");
    setFormDurationTerms(generated.durationTerms || course.durationTerms || "8 Terms (2.5 - 3 Years)");
    setFormExamBody(generated.examBody || course.examBody || "KNEC / TVET CDACC");
    setFormPerSubjectRate(generated.perSubjectRate ?? course.perSubjectRate ?? "");
    setFormPracticalFeePerTerm(generated.practicalFeePerTerm ?? course.practicalFeePerTerm ?? "");
    setFormPracticalRequirementsText((generated.practicalRequirements || course.practicalRequirements || []).join("\n"));
    setFormUniformRequirementsText((generated.uniformRequirements || course.uniformRequirements || []).join("\n"));
    setFormNotesText((generated.notes || []).join("\n"));
    showToast(`Loaded ${course.name} (Tuition: KES ${(course.tuitionFee || 25000).toLocaleString()} • Term 1: KES ${(generated.term1Total || 0).toLocaleString()})`, "info");
  };

  // Download Fee Structures Excel Template
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        "Course Code": "FS-DICT-2026",
        "Course Title": "Diploma in Information Communication Technology (Level 6)",
        "Faculty": "2. SCHOOL OF INFORMATION COMMUNICATION TECHNOLOGY",
        "Level": "Diploma",
        "Study Mode": "Regular Full-Time (Day)",
        "Duration Terms": "8 Terms (2.5 - 3 Years)",
        "Entry Requirement": "KCSE C- & Above",
        "Exam Body": "KNEC / TVET CDACC",
        "Term 1 Fee": 25500,
        "Term 2 Fee": 23000,
        "Term 3 Fee": 23000,
        "Annual Total": 71500,
        "Tuition Fee": 54000,
        "Exam Levy": 6000,
        "Practical Levy": 10500,
        "Registration Fee": 2500,
        "Library Fund": 3000,
        "Guild & Sports": 2000
      },
      {
        "Course Code": "FS-CFBP-2026",
        "Course Title": "Certificate in Food and Beverage Production",
        "Faculty": "8. SCHOOL OF HOSPITALITY AND INSTITUTIONAL MANAGEMENT",
        "Level": "Certificate",
        "Study Mode": "Regular Full-Time (Day)",
        "Duration Terms": "5 Terms (1.5 - 2 Years)",
        "Entry Requirement": "KCSE D & Above",
        "Exam Body": "KNEC / TVET CDACC",
        "Term 1 Fee": 27500,
        "Term 2 Fee": 24000,
        "Term 3 Fee": 23000,
        "Annual Total": 74500,
        "Tuition Fee": 48000,
        "Exam Levy": 6000,
        "Practical Levy": 15000,
        "Registration Fee": 2500,
        "Library Fund": 3000,
        "Guild & Sports": 2000
      },
      {
        "Course Code": "FS-DPTT-2026",
        "Course Title": "Diploma in Perioperative Theatre Technology",
        "Faculty": "1. SCHOOL OF HEALTH AND SOCIAL SCIENCES",
        "Level": "Diploma",
        "Study Mode": "Regular Full-Time (Day)",
        "Duration Terms": "8 Terms (2.5 - 3 Years)",
        "Entry Requirement": "KCSE C Plain & Above",
        "Exam Body": "TVET CDACC",
        "Term 1 Fee": 41500,
        "Term 2 Fee": 39500,
        "Term 3 Fee": 38000,
        "Annual Total": 119000,
        "Tuition Fee": 90000,
        "Exam Levy": 6000,
        "Practical Levy": 15000,
        "Registration Fee": 2500,
        "Library Fund": 3000,
        "Guild & Sports": 2000
      },
      {
        "Course Code": "FS-CNA-2026",
        "Course Title": "Caregivers / Certified Nurse Assistant (CNA)",
        "Faculty": "1. SCHOOL OF HEALTH AND SOCIAL SCIENCES",
        "Level": "Certificate",
        "Study Mode": "Regular Full-Time (Day)",
        "Duration Terms": "6 Months (2 Terms)",
        "Entry Requirement": "KCSE D- & Above",
        "Exam Body": "CDACC / EITC",
        "Term 1 Fee": 41500,
        "Term 2 Fee": 38000,
        "Term 3 Fee": 0,
        "Annual Total": 79500,
        "Tuition Fee": 60000,
        "Exam Levy": 5000,
        "Practical Levy": 10000,
        "Registration Fee": 2500,
        "Library Fund": 2000,
        "Guild & Sports": 1000
      }
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(templateData);
    XLSX.utils.book_append_sheet(wb, ws, "Fee Structures");
    XLSX.writeFile(wb, "Eastport_College_Fee_Structures_Template.xlsx");
    showToast("Downloaded official Excel template for Fee Structures!", "success");
  };

  // Handle Spreadsheet File Selection (.xlsx, .xls, .csv)
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsName = wb.SheetNames[0];
        const rawJson: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wsName]);

        if (!rawJson || rawJson.length === 0) {
          showToast("Selected spreadsheet contains no rows.", "warning");
          return;
        }

        const normalized = rawJson.map((row, idx) => {
          const findVal = (keys: string[]) => {
            for (const k of keys) {
              const matchedKey = Object.keys(row).find(rk => rk.trim().toLowerCase() === k.toLowerCase());
              if (matchedKey && row[matchedKey] !== undefined && row[matchedKey] !== "") {
                return row[matchedKey];
              }
            }
            return undefined;
          };

          const rawCode = String(findVal(["Course Code", "code", "structureCode", "courseCode", "id"]) || `FS-PROG-${idx + 1}`).trim().toUpperCase();
          const rawTitle = String(findVal(["Course Title", "title", "courseName", "name", "Programme", "programme"]) || `Academic Programme ${idx + 1}`).trim();
          const faculty = String(findVal(["Faculty", "faculty", "Department", "department", "School", "school"]) || EASTPORT_SCHOOLS[0]).trim();
          const level = String(findVal(["Level", "level", "Qualification"]) || "Diploma").trim();
          const studyMode = String(findVal(["Study Mode", "mode", "modeOfStudy", "Mode"]) || "Regular Full-Time (Day)").trim();
          const entryReq = String(findVal(["Entry Requirement", "entry", "qualification", "prerequisite"]) || "KCSE C- & Above").trim();
          const durationTerms = String(findVal(["Duration Terms", "duration", "durationInTerms", "terms"]) || "8 Terms").trim();
          const examBody = String(findVal(["Exam Body", "examiningBody", "awardingBody", "exam"]) || "KNEC / CDACC").trim();
          const perSubjectRate = Number(findVal(["Per Subject Rate", "perSubject", "modularRate", "subjectRate"])) || undefined;

          const t1 = Number(findVal(["Term 1 Fee", "Term 1", "term1", "term1Amount", "term1Fee", "Term 1 (KES)"])) || 0;
          const t2 = Number(findVal(["Term 2 Fee", "Term 2", "term2", "term2Amount", "term2Fee", "Term 2 (KES)"])) || 0;
          const t3 = Number(findVal(["Term 3 Fee", "Term 3", "term3", "term3Amount", "term3Fee", "Term 3 (KES)"])) || 0;
          const annualRaw = Number(findVal(["Annual Total", "annual", "totalAmount", "Total", "totalFee", "Total (KES)"])) || 0;

          const tuition = Number(findVal(["Tuition Fee", "tuition", "tuitionAmount"])) || (t1 + t2 + t3 > 0 ? Math.round((t1 + t2 + t3) * 0.6) : 25000);
          const exam = Number(findVal(["Exam Levy", "exam", "assessmentLevy", "examFee"])) || 6000;
          const practical = Number(findVal(["Practical Levy", "practical", "labLevy", "practicals"])) || 5000;
          const reg = Number(findVal(["Registration Fee", "registration", "regFee"])) || 2500;
          const lib = Number(findVal(["Library Fund", "library", "libFee"])) || 3000;
          const act = Number(findVal(["Guild & Sports", "sports", "activityFee"])) || 2000;

          const computedAnnual = (t1 + t2 + t3 > 0) ? (t1 + t2 + t3) : (annualRaw > 0 ? annualRaw : (tuition + exam + practical + reg + lib + act));
          const finalT1 = t1 > 0 ? t1 : Math.round(computedAnnual * 0.45);
          const finalT2 = t2 > 0 ? t2 : Math.round(computedAnnual * 0.35);
          const finalT3 = t3 > 0 ? t3 : Math.max(0, computedAnnual - finalT1 - finalT2);

          return {
            id: rawCode.startsWith("FS-") ? rawCode : `FS-${rawCode}`,
            code: rawCode.startsWith("FS-") ? rawCode : `FS-${rawCode}`,
            title: rawTitle,
            courseId: rawCode.replace(/^FS-/, "").replace(/-\d{4}$/, ""),
            courseCode: rawCode.replace(/^FS-/, "").replace(/-\d{4}$/, ""),
            classId: rawCode.replace(/^FS-/, "").replace(/-\d{4}$/, ""),
            facultyDepartment: faculty,
            level,
            modeOfStudy: studyMode,
            entryRequirement: entryReq,
            durationTerms,
            examBody,
            perSubjectRate,
            practicalFeePerTerm: practical,
            term1Total: finalT1,
            term2Total: finalT2,
            term3Total: finalT3,
            totalAmount: computedAnnual,
            tuition,
            exam,
            practical,
            reg,
            lib,
            act
          };
        });

        setUploadedRows(normalized);
        showToast(`Parsed ${normalized.length} fee structures from ${file.name}`, "info");
      } catch (err: any) {
        showToast(`Failed to parse spreadsheet: ${err.message}`, "warning");
      }
    };
    reader.readAsBinaryString(file);
  };

  // Commit and Save Uploaded Fee Structures
  const handleCommitUpload = () => {
    if (!canEditFees) {
      showToast("Access Denied: Spreadsheet import requires System Administrator, Bursar, or Principal authority.", "warning");
      return;
    }
    if (uploadedRows.length === 0) return;

    const existingMap = new Map<string, FeeStructure>();
    feeStructures.forEach(f => {
      existingMap.set(f.id.toLowerCase(), f);
      if (f.code) existingMap.set(f.code.toLowerCase(), f);
    });

    uploadedRows.forEach(row => {
      const voteheadItems: FeeStructureVoteHeadItem[] = [
        {
          id: `vh-tui-${row.id}`,
          voteheadCode: "TUI",
          name: `Course Tuition Fees (${row.title})`,
          term1Amount: Math.round(row.tuition * 0.45),
          term2Amount: Math.round(row.tuition * 0.35),
          term3Amount: Math.max(0, row.tuition - Math.round(row.tuition * 0.45) - Math.round(row.tuition * 0.35)),
          totalAnnualAmount: row.tuition,
          isMandatory: true,
          category: "Tuition"
        },
        {
          id: `vh-exm-${row.id}`,
          voteheadCode: "EXM",
          name: "TVET CDACC / KNEC Assessment Levy",
          term1Amount: Math.round(row.exam * 0.5),
          term2Amount: Math.round(row.exam * 0.3),
          term3Amount: Math.max(0, row.exam - Math.round(row.exam * 0.5) - Math.round(row.exam * 0.3)),
          totalAnnualAmount: row.exam,
          isMandatory: true,
          category: "Statutory / Assessment"
        },
        {
          id: `vh-prac-${row.id}`,
          voteheadCode: "PRAC",
          name: "Practical Training Consumables & Workshop Levy",
          term1Amount: Math.round(row.practical * 0.5),
          term2Amount: Math.round(row.practical * 0.3),
          term3Amount: Math.max(0, row.practical - Math.round(row.practical * 0.5) - Math.round(row.practical * 0.3)),
          totalAnnualAmount: row.practical,
          isMandatory: true,
          category: "Practical & Consumables"
        },
        {
          id: `vh-reg-${row.id}`,
          voteheadCode: "REG",
          name: "Registration, Student Dossier & Biometric Smart ID",
          term1Amount: row.reg,
          term2Amount: 0,
          term3Amount: 0,
          totalAnnualAmount: row.reg,
          isMandatory: true,
          category: "Statutory / Assessment"
        },
        {
          id: `vh-lib-${row.id}`,
          voteheadCode: "LIB",
          name: "Library, e-Resources & ICT Resource Fund",
          term1Amount: Math.round(row.lib * 0.5),
          term2Amount: Math.round(row.lib * 0.3),
          term3Amount: Math.max(0, row.lib - Math.round(row.lib * 0.5) - Math.round(row.lib * 0.3)),
          totalAnnualAmount: row.lib,
          isMandatory: true,
          category: "Student Welfare & Amenities"
        },
        {
          id: `vh-act-${row.id}`,
          voteheadCode: "ACT",
          name: "Student Guild, Co-Curricular & Sports Fund",
          term1Amount: Math.round(row.act * 0.5),
          term2Amount: Math.round(row.act * 0.25),
          term3Amount: Math.max(0, row.act - Math.round(row.act * 0.5) - Math.round(row.act * 0.25)),
          totalAnnualAmount: row.act,
          isMandatory: true,
          category: "Student Welfare & Amenities"
        }
      ];

      const structure: FeeStructure = {
        id: row.id,
        code: row.code,
        title: row.title,
        courseId: row.courseId,
        courseCode: row.courseCode,
        classId: row.classId,
        academicYear: "2026/2027",
        termId: "Y2026-T1",
        level: (row.level as any) || "Diploma",
        facultyDepartment: row.facultyDepartment,
        modeOfStudy: (row.modeOfStudy as any) || "Regular Full-Time (Day)",
        entryRequirement: row.entryRequirement || "KCSE C- & Above",
        durationTerms: row.durationTerms || "8 Terms / 2.5 - 3 Years",
        examBody: row.examBody || "KNEC / CDACC",
        perSubjectRate: row.perSubjectRate,
        practicalFeePerTerm: row.practicalFeePerTerm || 5000,
        categoryAmounts: [
          { categoryId: "FC-TUI", amount: row.tuition },
          { categoryId: "FC-REG", amount: row.reg },
          { categoryId: "FC-PRAC", amount: row.practical },
          { categoryId: "FC-EXM", amount: row.exam },
          { categoryId: "FC-LIB", amount: row.lib }
        ],
        voteheadItems,
        installments: [
          { installmentNumber: 1, title: "1st Installment (Reporting & Registration)", percentage: 50, dueDateDescription: "On reporting (50% Minimum Threshold)", minAmountRequired: Math.round(row.term1Total * 0.5) },
          { installmentNumber: 2, title: "2nd Installment (Mid-Term Assessment)", percentage: 30, dueDateDescription: "By Week 6 of Term", minAmountRequired: Math.round(row.term1Total * 0.3) },
          { installmentNumber: 3, title: "3rd Installment (Pre-Assessment Clearance)", percentage: 20, dueDateDescription: "Before examination card release", minAmountRequired: Math.round(row.term1Total * 0.2) }
        ],
        term1Total: row.term1Total,
        term2Total: row.term2Total,
        term3Total: row.term3Total,
        totalAmount: row.totalAmount,
        status: "Approved",
        approvedBy: "Finance Committee",
        approvedDate: new Date().toISOString().split("T")[0],
        lastUpdated: new Date().toISOString()
      };

      existingMap.set(structure.id.toLowerCase(), structure);
      if (structure.code) existingMap.set(structure.code.toLowerCase(), structure);
    });

    const updatedList = Array.from(new Set(existingMap.values()));
    onUpdateFeeStructures(updatedList);
    EastportCollegeDatabase.save("fee_structures", updatedList);

    showToast(` Successfully imported and updated ${uploadedRows.length} fee structures!`, "success");
    setUploadedRows([]);
    setUploadFileName("");
    setShowUploadModal(false);
  };
  // Synchronize fee structures for all 244 catalog courses
  const handleSyncAllCatalogStructures = () => {
    if (!canEditFees) {
      showToast("Access Denied: Mass synchronization requires System Administrator, Bursar, or Principal authority.", "warning");
      return;
    }
    const existingIds = new Set(feeStructures.map(f => (f.courseId || f.classId || f.id || "").toLowerCase()));
    const newStructures: FeeStructure[] = [];

    EASTPORT_COURSES_CATALOG.forEach(course => {
      if (!existingIds.has(course.id.toLowerCase()) && !existingIds.has(course.code.toLowerCase())) {
        newStructures.push(generateFeeStructureForCourse(course));
      }
    });

    if (newStructures.length === 0) {
      showToast("All 244 accredited programs already have customized fee structures!", "info");
      return;
    }

    const merged = [...feeStructures, ...newStructures];
    onUpdateFeeStructures(merged);
    showToast(`Synthesized and synchronized ${newStructures.length} new course fee structures into the institutional matrix!`, "success");
  };

  // Batch Apply to Enrolled Students
  const handleExecuteBatchApply = () => {
    if (!canEditFees) {
      showToast("Access Denied: Batch fee invoicing requires Finance or Administrator authority.", "warning");
      return;
    }
    if (!targetStructureForApply) return;

    // Find students matching this course / class
    const matchedStudents = students.filter(st => {
      const matchClass = st.classId === targetStructureForApply.classId || st.classId === targetStructureForApply.courseId;
      const matchCourse = (st as any).course && targetStructureForApply.title &&
        (st as any).course.toLowerCase().includes(targetStructureForApply.title.toLowerCase().substring(0, 15));
      const resolved = resolveStudentCourse(st);
      const matchResolved = resolved.id === targetStructureForApply.courseId ||
                            resolved.code === targetStructureForApply.courseCode ||
                            (targetStructureForApply.title && resolved.name.toLowerCase().includes(targetStructureForApply.title.toLowerCase()));
      return matchClass || matchCourse || matchResolved;
    });

    if (matchedStudents.length === 0) {
      showToast(`No enrolled students found matching class/course '${targetStructureForApply.title}'.`, "warning");
      setShowBatchApplyModal(false);
      return;
    }

    let billedAmount = targetStructureForApply.term1Total || 25000;
    let termDesc = "Term 1";
    if (batchApplyTerm === "term2") {
      billedAmount = targetStructureForApply.term2Total || 18000;
      termDesc = "Term 2";
    } else if (batchApplyTerm === "term3") {
      billedAmount = targetStructureForApply.term3Total || 12000;
      termDesc = "Term 3";
    } else if (batchApplyTerm === "annual") {
      billedAmount = targetStructureForApply.totalAmount || 55000;
      termDesc = "Full Academic Year";
    }

    const updatedBills = [...feeBills];
    let createdCount = 0;
    let updatedCount = 0;

    matchedStudents.forEach(st => {
      const existingIdx = updatedBills.findIndex(b => b.studentId === st.id);
      if (existingIdx >= 0) {
        if (batchApplyOverwrite) {
          const current = updatedBills[existingIdx];
          const newBal = Math.max(0, billedAmount - (current.paidAmount || 0) - (current.discount || 0));
          updatedBills[existingIdx] = {
            ...current,
            totalBilled: billedAmount,
            balance: newBal,
            discountReason: `Billed per ${targetStructureForApply.code} (${termDesc})`
          };
          updatedCount++;
        }
      } else {
        updatedBills.push({
          id: `BILL-${st.id}-${Date.now().toString().slice(-4)}`,
          studentId: st.id,
          termId: `${termDesc} 2026`,
          totalBilled: billedAmount,
          paidAmount: 0,
          discount: 0,
          scholarship: 0,
          balance: billedAmount,
          status: "UNPAID",
          discountReason: `Standard Fee Structure: ${targetStructureForApply.code}`
        });
        createdCount++;
      }
    });

    onUpdateFeeBills(updatedBills);
    setShowBatchApplyModal(false);
    showToast(` Synchronized fee bills for ${matchedStudents.length} students (${createdCount} created, ${updatedCount} updated) at KES ${billedAmount.toLocaleString()} each!`, "success");
  };

  return (
    <div className="space-y-4 font-sans animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-3 text-xs font-bold transition-all animate-bounce ${
            toastMessage.type === "success"
              ? "bg-emerald-950 text-emerald-100 border-emerald-500"
              : toastMessage.type === "warning"
              ? "bg-amber-950 text-amber-100 border-amber-500"
              : "bg-slate-950 text-slate-100 border-slate-700"
          }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Top Banner: TVETA Governance & Institutional Header (Optimized Compact Height) */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl border border-slate-800 shadow-md flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          {/* Row 1: Title + Inline TVETA / KNEC Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2 text-white shrink-0">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" />
              <span>TVETA Fee Structure Matrix</span>
            </h3>
            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              TVETA/REG/COLLEGE/00341
            </span>
            <span className="text-[9px] bg-blue-500/20 text-blue-200 border border-blue-400/30 font-mono px-2 py-0.5 rounded-full">
              KNEC: 401002
            </span>
            {canEditFees ? (
              <span className="text-[9px] bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
                <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
                <span>Controller: {role}</span>
              </span>
            ) : (
              <span className="text-[9px] bg-amber-500/15 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
                <Lock className="w-2.5 h-2.5 text-amber-400" />
                <span>View-Only ({role})</span>
              </span>
            )}
          </div>

          {/* Row 2: One-line concise subtitle */}
          <p className="text-[11px] text-slate-300 leading-snug truncate max-w-4xl">
            Configure, manage &amp; print authorized TVET CDACC / KNEC schedules across 8 faculties, vote-head tariffs &amp; termly installments.
          </p>
        </div>

        {/* Action Buttons in sleek horizontal strip */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {canEditFees ? (
            <>
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 border border-slate-700 shadow-xs hover:border-slate-600"
                title="Upload Fee Structures spreadsheet (.xlsx, .xls, .csv)"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <span>Upload Spreadsheet</span>
              </button>
              <button
                type="button"
                onClick={handleSyncAllCatalogStructures}
                className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                title="Synthesize and load fee structures for accredited programs"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Sync All Structures</span>
              </button>
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs hover:shadow-md"
              >
                <Plus className="w-3.5 h-3.5 text-slate-950" />
                <span>+ Configure New Structure</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 bg-slate-800/80 text-slate-400 border border-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-not-allowed">
                <Lock className="w-3 h-3 text-amber-400" />
                <span>Editing Restricted</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Metric Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Configured Structures</span>
          <div className="flex items-center justify-between">
            <strong className="text-2xl font-black text-slate-900">{metrics.totalCount}</strong>
            <Layers className="w-5 h-5 text-indigo-600" />
          </div>
          <span className="text-[10px] text-slate-500 font-medium">{metrics.approvedCount} Approved for Enrollment</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Average Annual Fee</span>
          <div className="flex items-center justify-between">
            <strong className="text-2xl font-black text-emerald-700">
              KES {metrics.avgAnnual.toLocaleString()}
            </strong>
            <Coins className="w-5 h-5 text-emerald-600" />
          </div>
          <span className="text-[10px] text-emerald-600 font-bold">Standard Capitation Baseline</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Faculties Mapped</span>
          <div className="flex items-center justify-between">
            <strong className="text-2xl font-black text-blue-900">{metrics.uniqueDepartments}</strong>
            <Building className="w-5 h-5 text-blue-600" />
          </div>
          <span className="text-[10px] text-slate-500 font-medium">8 Specialized Departments</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Enrolled Cohort Sync</span>
          <div className="flex items-center justify-between">
            <strong className="text-2xl font-black text-purple-900">{students.length}</strong>
            <Users className="w-5 h-5 text-purple-600" />
          </div>
          <span className="text-[10px] text-purple-600 font-bold">Active Student Ledgers</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search structure code, programme title, department..."
            className="w-full bg-slate-50 border border-slate-200 pl-10 pr-4 py-2.5 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[10px] font-black uppercase text-slate-400">Faculty:</span>
          </div>
          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 px-3 py-2 rounded-xl outline-hidden cursor-pointer"
          >
            <option value="All">All 8 Schools &amp; Departments</option>
            {EASTPORT_SCHOOLS.map(sch => (
              <option key={sch} value={sch}>{sch}</option>
            ))}
          </select>

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 px-3 py-2 rounded-xl outline-hidden cursor-pointer"
          >
            <option value="All">All Award Levels</option>
            <option value="Diploma">Diploma (Level 6)</option>
            <option value="Certificate">Certificate (Level 5)</option>
            <option value="Artisan">Artisan (Level 4)</option>
            <option value="Short Course">Short Professional Courses</option>
          </select>

          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 px-3 py-2 rounded-xl outline-hidden cursor-pointer"
          >
            <option value="All">All Modes of Study</option>
            <option value="Regular Full-Time (Day)">Regular Day Scholar</option>
            <option value="Boarding Resident">Boarding Resident</option>
            <option value="Weekend / Evening">Weekend / Part-Time</option>
            <option value="Distance / Virtual">Virtual / Distance</option>
          </select>
        </div>
      </div>

      {/* Main Structures Grid / Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-3xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/90 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-black tracking-wider">
                <th className="px-3 py-2.5 text-left w-36 min-w-[130px]">Code &amp; Faculty</th>
                <th className="px-3 py-2.5 text-left min-w-[240px]">Programme Name &amp; Level</th>
                <th className="px-3 py-2.5 text-left w-44 min-w-[150px]">Study Mode &amp; Cohort</th>
                <th className="px-3 py-2.5 text-right w-28 min-w-[100px]">Term I (KES)</th>
                <th className="px-3 py-2.5 text-right w-28 min-w-[100px]">Term II (KES)</th>
                <th className="px-3 py-2.5 text-right w-28 min-w-[100px]">Term III (KES)</th>
                <th className="px-3 py-2.5 text-right w-36 min-w-[120px]">Annual Total (KES)</th>
                <th className="px-3 py-2.5 text-center w-24 min-w-[90px]">Status</th>
                <th className="px-3 py-2.5 text-center w-28 min-w-[100px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredStructures.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400">
                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-bold text-sm text-slate-600">No Fee Structures Matched</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting the filters or create a new fee structure.</p>
                  </td>
                </tr>
              ) : (
                filteredStructures.map(f => {
                  const t1 = f.term1Total || Math.round((f.totalAmount || 30000) * 0.45);
                  const t2 = f.term2Total || Math.round((f.totalAmount || 30000) * 0.35);
                  const t3 = f.term3Total || Math.round((f.totalAmount || 30000) * 0.20);
                  const annual = f.totalAmount || (t1 + t2 + t3);

                  return (
                    <tr key={f.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-3 py-2.5">
                        <div className="font-mono font-black text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 inline-block">
                          {f.code || f.id}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 line-clamp-1 max-w-[140px]" title={f.facultyDepartment}>
                          {f.facultyDepartment || "Eastport Faculty"}
                        </div>
                      </td>

                      <td className="px-3 py-2.5">
                        <strong className="text-slate-900 block text-xs tracking-tight">
                          {f.title || f.courseCode || f.id}
                        </strong>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className="text-[9.5px] bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded">
                            {f.level || "Diploma"}
                          </span>
                          <span className="text-[9.5px] bg-sky-50 text-sky-700 border border-sky-200 font-semibold px-2 py-0.5 rounded">
                            {f.durationTerms || "8 Terms"}
                          </span>
                          {f.entryRequirement && (
                            <span className="text-[9.5px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded">
                              {f.entryRequirement}
                            </span>
                          )}
                          {f.perSubjectRate && (
                            <span className="text-[9.5px] bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold px-2 py-0.5 rounded">
                              KES {f.perSubjectRate.toLocaleString()} / Subject
                            </span>
                          )}
                          {(f.practicalRequirements && f.practicalRequirements.length > 0) && (
                            <span className="text-[9.5px] bg-purple-50 text-purple-700 border border-purple-200 font-bold px-2 py-0.5 rounded flex items-center gap-1">
                              Practicals: KES {(f.practicalFeePerTerm || 5000).toLocaleString()}/Term
                            </span>
                          )}
                          <span className="text-[9.5px] text-slate-400">
                            {f.academicYear || "2026/2027"}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-2.5">
                        <span className="text-xs font-semibold text-slate-800 block">
                          {f.modeOfStudy || "Regular Full-Time (Day)"}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Class ID: {f.classId}
                        </span>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        KES {t1.toLocaleString()}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        KES {t2.toLocaleString()}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        KES {t3.toLocaleString()}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono font-black text-emerald-700 text-xs whitespace-nowrap">
                        KES {annual.toLocaleString()}
                      </td>

                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${
                          f.status === "Approved"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                            : "bg-amber-50 text-amber-800 border-amber-300"
                        }`}>
                          {f.status || "Approved"}
                        </span>
                      </td>

                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 justify-center">
                          {canEditFees ? (
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(f)}
                              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1 shadow-3xs active:scale-95"
                              title="Edit this Course Fee Structure"
                            >
                              <Edit className="w-3.5 h-3.5 text-amber-700" />
                              <span>Edit</span>
                            </button>
                          ) : (
                            <span
                              className="px-2 py-1 bg-slate-100 text-slate-400 border border-slate-200 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-not-allowed"
                              title="Editing vote-heads restricted to System Administrators, Bursar, and Principal"
                            >
                              <Lock className="w-3 h-3 text-slate-400" />
                              <span>Locked</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedStructureForActions(f)}
                            className="px-2.5 py-1.5 bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-900 border border-slate-300 hover:border-emerald-400 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1 shadow-3xs hover:shadow-2xs active:scale-95"
                            title="Open Fee Structure Actions Menu"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5 text-slate-500" />
                            <span>Actions</span>
                            <ChevronDown className="w-3 h-3 text-slate-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================================
          MODAL 0: PILLAR 3 ACTIONS POPUP (DOWNLOAD, PRINT, BILL, EDIT, CLONE, DELETE)
          ========================================================================= */}
      {selectedStructureForActions && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div 
            className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-scaleUp flex flex-col"
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-5 flex items-center justify-between border-b border-emerald-800/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center border border-emerald-400/40 text-emerald-300 shadow-inner">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black tracking-tight text-white line-clamp-1">
                    {selectedStructureForActions.title || selectedStructureForActions.code}
                  </h4>
                  <p className="text-[11px] text-emerald-300/80 font-mono">
                    Code: {selectedStructureForActions.code} • Total: KES {(selectedStructureForActions.totalAnnualFee || selectedStructureForActions.totalAmount || 0).toLocaleString()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStructureForActions(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
                title="Close actions popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Academic Dossier Summary Pills */}
            <div className="px-5 py-2.5 bg-slate-100/80 border-b border-slate-200 flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] bg-white text-slate-800 font-bold px-2 py-0.5 rounded shadow-2xs border border-slate-200">
                {selectedStructureForActions.level || "Diploma"}
              </span>
              <span className="text-[10.5px] bg-sky-50 text-sky-800 font-semibold px-2 py-0.5 rounded border border-sky-200">
                Duration: {selectedStructureForActions.durationTerms || "8 Terms"}
              </span>
              {selectedStructureForActions.entryRequirement && (
                <span className="text-[10.5px] bg-amber-50 text-amber-900 font-medium px-2 py-0.5 rounded border border-amber-200">
                  Entry: {selectedStructureForActions.entryRequirement}
                </span>
              )}
              {selectedStructureForActions.perSubjectRate && (
                <span className="text-[10.5px] bg-emerald-50 text-emerald-900 font-bold px-2 py-0.5 rounded border border-emerald-300">
                  KES {selectedStructureForActions.perSubjectRate.toLocaleString()} / Subject
                </span>
              )}
              <span className="text-[10.5px] bg-purple-50 text-purple-800 font-semibold px-2 py-0.5 rounded border border-purple-200">
                Practicals: KES {(selectedStructureForActions.practicalFeePerTerm || 5000).toLocaleString()}/Term
              </span>
            </div>

            {/* Modal Body: The Actions & Toolkits */}
            <div className="p-4 sm:p-5 space-y-2.5 bg-slate-50/50 max-h-[75vh] overflow-y-auto">
              {/* Prescribed Toolkits & Attire Preview */}
              {((selectedStructureForActions.practicalRequirements && selectedStructureForActions.practicalRequirements.length > 0) ||
                (selectedStructureForActions.uniformRequirements && selectedStructureForActions.uniformRequirements.length > 0)) && (
                <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl text-xs space-y-2.5 shadow-xs">
                  <div className="flex items-center justify-between text-amber-950 font-black">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      Prescribed Practical Toolkits & Official Uniforms
                    </span>
                    <span className="text-[10px] bg-amber-200/80 px-2 py-0.5 rounded text-amber-950 font-mono font-bold">
                      Levy: KES {(selectedStructureForActions.practicalFeePerTerm || 5000).toLocaleString()}/Term
                    </span>
                  </div>
                  {selectedStructureForActions.practicalRequirements && selectedStructureForActions.practicalRequirements.length > 0 && (
                    <div>
                      <span className="text-[11px] font-bold text-amber-950 block mb-1">Required Practical Tools & Textbooks:</span>
                      <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-700">
                        {selectedStructureForActions.practicalRequirements.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {selectedStructureForActions.uniformRequirements && selectedStructureForActions.uniformRequirements.length > 0 && (
                    <div className="pt-2 border-t border-amber-200/60">
                      <span className="text-[11px] font-bold text-amber-950 block mb-1">Official Faculty Attire & PPE:</span>
                      <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-700">
                        {selectedStructureForActions.uniformRequirements.map((u, i) => (
                          <li key={i}>{u}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              {/* 1. Download Official PDF */}
              <button
                type="button"
                onClick={() => {
                  const s = selectedStructureForActions;
                  setSelectedStructureForActions(null);
                  downloadOfficialFeeStructurePDF(s, profile);
                }}
                className="w-full text-left p-3.5 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 group-hover:bg-emerald-600 text-emerald-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                  <Download className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-black text-slate-900 group-hover:text-emerald-950">Download Official PDF</strong>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full uppercase">PDF Export</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Generate high-resolution printable PDF schedule with letterhead and watermark.</p>
                </div>
              </button>

              {/* 2. Print Official Document */}
              <button
                type="button"
                onClick={() => {
                  const s = selectedStructureForActions;
                  setSelectedStructureForActions(null);
                  printOfficialFeeStructure(s, profile);
                }}
                className="w-full text-left p-3.5 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-100 group-hover:bg-indigo-600 text-indigo-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                  <Printer className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-black text-slate-900 group-hover:text-indigo-950">Print Official Document</strong>
                    <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-2 py-0.5 rounded-full uppercase">Direct Print</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Send directly to connected printer or save as A4 printout.</p>
                </div>
              </button>

              {/* 3. Bill Cohort */}
              {canEditFees ? (
                <button
                  type="button"
                  onClick={() => {
                    const s = selectedStructureForActions;
                    setSelectedStructureForActions(null);
                    setTargetStructureForApply(s);
                    setShowBatchApplyModal(true);
                  }}
                  className="w-full text-left p-3.5 bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-100 group-hover:bg-teal-600 text-teal-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-black text-slate-900 group-hover:text-teal-950">Bill Cohort Students</strong>
                      <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded-full uppercase">Invoicing</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Apply this fee schedule across all enrolled learners and post debit ledgers.</p>
                  </div>
                </button>
              ) : (
                <div className="w-full text-left p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3.5 opacity-60 cursor-not-allowed">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <strong className="text-xs font-bold text-slate-500 block">Bill Cohort Students (Restricted)</strong>
                    <span className="text-[11px] text-slate-400 block">Requires Finance or System Administrator Authority</span>
                  </div>
                </div>
              )}

              {/* 4. Edit Fee Structure */}
              {canEditFees ? (
                <button
                  type="button"
                  onClick={() => {
                    const s = selectedStructureForActions;
                    setSelectedStructureForActions(null);
                    handleOpenEditModal(s);
                  }}
                  className="w-full text-left p-3.5 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-100 group-hover:bg-amber-500 text-amber-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Edit className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-black text-slate-900 group-hover:text-amber-950">Edit Fee Structure &amp; Vote-Heads</strong>
                      <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full uppercase">Modify</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Update tuition amounts, add/remove voteheads, and adjust termly milestones.</p>
                  </div>
                </button>
              ) : (
                <div className="w-full text-left p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3.5 opacity-60 cursor-not-allowed">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <strong className="text-xs font-bold text-slate-500 block">Edit Fee Structure &amp; Vote-Heads (Restricted)</strong>
                    <span className="text-[11px] text-slate-400 block">Restricted to Top 3 Admins, Bursar, and Principal</span>
                  </div>
                </div>
              )}

              {/* 5. Clone Structure */}
              {canEditFees ? (
                <button
                  type="button"
                  onClick={() => {
                    const s = selectedStructureForActions;
                    setSelectedStructureForActions(null);
                    handleCloneStructure(s);
                  }}
                  className="w-full text-left p-3.5 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-100 group-hover:bg-blue-600 text-blue-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Copy className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-black text-slate-900 group-hover:text-blue-950">Clone Structure as Template</strong>
                      <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full uppercase">Duplicate</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Create a duplicate copy of this fee structure for a new cohort or stream.</p>
                  </div>
                </button>
              ) : null}

              {/* 6. Delete Structure */}
              {canEditFees ? (
                <button
                  type="button"
                  onClick={() => {
                    const s = selectedStructureForActions;
                    setSelectedStructureForActions(null);
                    handleDeleteStructure(s.id);
                  }}
                  className="w-full text-left p-3.5 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 rounded-2xl transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center gap-3.5 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-rose-100 group-hover:bg-rose-600 text-rose-800 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Trash2 className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-black text-rose-700 group-hover:text-rose-900">Delete Fee Structure</strong>
                      <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full uppercase">Remove</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Permanently remove this fee structure from the active institutional database.</p>
                  </div>
                </button>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-100 border-t border-slate-200 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedStructureForActions(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 1: FEE STRUCTURE BUILDER & CONFIGURATION MODAL
          ========================================================================= */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
          <div className="bg-white border-2 border-slate-900 rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden my-auto animate-scaleUp">
            {/* Modal Header */}
            <div className="bg-slate-950 text-white p-4.5 flex justify-between items-center border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-400">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-wide">
                    {editingStructure ? "Edit Fee Structure & Vote-Head Matrix" : "Configure New Programme Fee Structure"}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Eastport International Training College • TVETA Accreditation Schedule
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-full bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveFeeStructure} className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Top Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                {/* Auto-fill from Course Catalog */}
                <div className="md:col-span-3 bg-indigo-50/80 p-3 rounded-xl border border-indigo-200">
                  <label className="block text-[10px] font-black uppercase text-indigo-900 mb-1 flex items-center justify-between flex-wrap gap-1">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Auto-Load from TVETA Accredited Course Catalog ({EASTPORT_COURSES_CATALOG.length} Courses)</span>
                    </span>
                    <span className="text-[9.5px] text-indigo-700 font-bold bg-white px-2 py-0.5 rounded border border-indigo-200">
                      Auto-populates Course Tuition &amp; Practical Voteheads
                    </span>
                  </label>
                  <select
                    onChange={(e) => {
                      const selectedId = e.target.value;
                      if (!selectedId) return;
                      const matched = EASTPORT_COURSES_CATALOG.find(c => c.id === selectedId);
                      if (matched) {
                        handleApplyCourseToForm(matched);
                      }
                    }}
                    defaultValue=""
                    className="w-full bg-white border border-indigo-300 p-2 rounded-xl text-xs font-bold text-slate-800"
                  >
                    <option value="" disabled>-- Select a course from TVETA Catalog to auto-load accredited tuition &amp; voteheads --</option>
                    {EASTPORT_COURSES_CATALOG.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.name} ({c.level || "Diploma"}) • Tuition: KES {(c.tuitionFee || 0).toLocaleString()} / Term
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Structure Code</label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    placeholder="e.g. FS-DICT-2026"
                    className="w-full bg-white border border-slate-300 p-2 rounded-xl text-xs font-mono font-bold text-slate-900"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Programme / Course Title</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Diploma in Information Communication Technology (Level 6)"
                    className="w-full bg-white border border-slate-300 p-2 rounded-xl text-xs font-bold text-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Faculty / Department</label>
                  <select
                    value={formFaculty}
                    onChange={(e) => setFormFaculty(e.target.value)}
                    className="w-full bg-white border border-slate-300 p-2 rounded-xl text-xs font-bold text-slate-800"
                  >
                    {EASTPORT_SCHOOLS.map(sch => (
                      <option key={sch} value={sch}>{sch}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Award Level</label>
                  <select
                    value={formLevel}
                    onChange={(e) => setFormLevel(e.target.value as any)}
                    className="w-full bg-white border border-slate-300 p-2 rounded-xl text-xs font-bold text-slate-800"
                  >
                    <option value="Diploma">Diploma (Level 6)</option>
                    <option value="Certificate">Certificate (Level 5)</option>
                    <option value="Artisan">Artisan (Level 4)</option>
                    <option value="Short Course">Short Professional Course</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Mode of Study</label>
                  <select
                    value={formMode}
                    onChange={(e) => setFormMode(e.target.value as any)}
                    className="w-full bg-white border border-slate-300 p-2 rounded-xl text-xs font-bold text-slate-800"
                  >
                    <option value="Regular Full-Time (Day)">Regular Day Scholar</option>
                    <option value="Boarding Resident">Boarding Resident</option>
                    <option value="Weekend / Evening">Weekend / Part-Time</option>
                    <option value="Distance / Virtual">Virtual / Distance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Academic Year</label>
                  <input
                    type="text"
                    value={formYear}
                    onChange={(e) => setFormYear(e.target.value)}
                    placeholder="2026/2027"
                    className="w-full bg-white border border-slate-300 p-2 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Mapped Class / Course ID</label>
                  <input
                    type="text"
                    value={formClassId}
                    onChange={(e) => setFormClassId(e.target.value)}
                    placeholder="e.g. ICT-D-ICT"
                    className="w-full bg-white border border-slate-300 p-2 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Approval Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full bg-white border border-slate-300 p-2 rounded-xl text-xs font-bold text-slate-800"
                  >
                    <option value="Approved">Approved for Enrolment</option>
                    <option value="Draft">Draft Review</option>
                  </select>
                </div>
              </div>

              {/* Academic Dossier, Duration & Examining Body Specifications */}
              <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-emerald-800" />
                    <h4 className="text-xs font-black uppercase text-emerald-950">
                      Academic Dossier, Certification Body &amp; Special Rates
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-200">
                    Shown on Official TVETA Fee Schedules &amp; PDF Dossiers
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-black uppercase text-emerald-900 mb-1">Duration in Terms / Months</label>
                    <input
                      type="text"
                      value={formDurationTerms}
                      onChange={(e) => setFormDurationTerms(e.target.value)}
                      placeholder="e.g. 8 Terms (2.5 - 3 Years), 6 Terms, 3 Months"
                      className="w-full bg-white border border-emerald-300 p-2 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-emerald-900 mb-1">Minimum Entry Requirement</label>
                    <input
                      type="text"
                      value={formEntryRequirement}
                      onChange={(e) => setFormEntryRequirement(e.target.value)}
                      placeholder="e.g. KCSE C- & Above, KCSE D-, Open"
                      className="w-full bg-white border border-emerald-300 p-2 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-emerald-900 mb-1">Examining / Awarding Body</label>
                    <input
                      type="text"
                      value={formExamBody}
                      onChange={(e) => setFormExamBody(e.target.value)}
                      placeholder="e.g. KNEC / TVET CDACC, KASNEB, NITA, ICM"
                      className="w-full bg-white border border-emerald-300 p-2 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-emerald-900 mb-1">
                      Modular Exam Rate / Subject (KES)
                    </label>
                    <input
                      type="number"
                      value={formPerSubjectRate}
                      onChange={(e) => setFormPerSubjectRate(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="e.g. 5000 (KASNEB/Modular)"
                      className="w-full bg-white border border-emerald-300 p-2 rounded-xl text-xs font-mono font-bold text-slate-900 placeholder:text-slate-400"
                    />
                    <span className="text-[9px] text-emerald-700 block mt-0.5">Optional: For KASNEB, CHRP, ABMA per-paper charges</span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-emerald-900 mb-1">
                      Standard Practical Levy / Term (KES)
                    </label>
                    <input
                      type="number"
                      value={formPracticalFeePerTerm}
                      onChange={(e) => setFormPracticalFeePerTerm(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="e.g. 5000 (Hospitality/Cosmetology)"
                      className="w-full bg-white border border-emerald-300 p-2 rounded-xl text-xs font-mono font-bold text-slate-900 placeholder:text-slate-400"
                    />
                    <span className="text-[9px] text-emerald-700 block mt-0.5">Applied to practical lab consumable vote-heads</span>
                  </div>
                </div>
              </div>

              {/* Prescribed Practical Toolkits, Textbooks & Official Attire */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-700" />
                    <h4 className="text-xs font-black uppercase text-slate-900">
                      Prescribed Practical Toolkits, Textbooks &amp; Faculty Attire
                    </h4>
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">
                    Enter one prescribed requirement per line
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 mb-1 flex items-center justify-between">
                      <span>Practical Toolkits, Textbooks &amp; Diagnostics</span>
                      <span className="text-[9px] text-slate-400 font-normal">1 item per line</span>
                    </label>
                    <textarea
                      rows={4}
                      value={formPracticalRequirementsText}
                      onChange={(e) => setFormPracticalRequirementsText(e.target.value)}
                      placeholder="• Practical Cookery 14th Edition\n• Professional Chef Knife & Paring Kit\n• Scientific Calculator (Casio fx-82MS)\n• Stethoscope & Sphygmomanometer"
                      className="w-full bg-white border border-slate-300 p-2.5 rounded-xl text-xs font-mono text-slate-800 leading-relaxed placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-700 mb-1 flex items-center justify-between">
                      <span>Official Faculty Uniforms &amp; Workshop Safety Attire</span>
                      <span className="text-[9px] text-slate-400 font-normal">1 item per line</span>
                    </label>
                    <textarea
                      rows={4}
                      value={formUniformRequirementsText}
                      onChange={(e) => setFormUniformRequirementsText(e.target.value)}
                      placeholder="• 2 Pairs Official White Chef Jackets & Aprons\n• Navy Blue Workshop Dustcoat\n• Clinical Scrubs (Hospital White / Blue)\n• Steel-toe Workshop Safety Boots"
                      className="w-full bg-white border border-slate-300 p-2.5 rounded-xl text-xs font-mono text-slate-800 leading-relaxed placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-700 mb-1 flex items-center justify-between">
                    <span>Institutional Payment Policies, HEF Bursaries &amp; Clearance Notes</span>
                    <span className="text-[9px] text-slate-400 font-normal">1 note per line</span>
                  </label>
                  <textarea
                    rows={3}
                    value={formNotesText}
                    onChange={(e) => setFormNotesText(e.target.value)}
                    placeholder="• All fees are payable via Eastport M-Pesa Paybill 247247 or Equity Bank Direct Deposit.\n• Eligible Kenyan students can apply for Higher Education Financing (HEF) TVET loans and County Government Bursaries.\n• Caution money is refundable upon clearance at course completion."
                    className="w-full bg-white border border-slate-300 p-2.5 rounded-xl text-xs text-slate-800 leading-relaxed placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Vote-Heads Itemizer Table */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                      Vote-Head Line Items &amp; Termly Breakdown
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Specify line-by-line itemization across terms. Subtotals and annual figures update in real time.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddVotehead}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add Line Item</span>
                  </button>
                </div>

                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-3xs">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-slate-100 text-[10px] uppercase text-slate-600 font-extrabold border-b border-slate-200">
                      <tr>
                        <th className="p-2.5 w-20">Code</th>
                        <th className="p-2.5">Vote-Head Name</th>
                        <th className="p-2.5 w-32">Category</th>
                        <th className="p-2.5 text-right w-24">Term I (KES)</th>
                        <th className="p-2.5 text-right w-24">Term II (KES)</th>
                        <th className="p-2.5 text-right w-24">Term III (KES)</th>
                        <th className="p-2.5 text-right w-28">Annual Total</th>
                        <th className="p-2.5 text-center w-12">Del</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {formVoteheads.map(vh => (
                        <tr key={vh.id} className="hover:bg-slate-50/50">
                          <td className="p-2">
                            <input
                              type="text"
                              value={vh.voteheadCode}
                              onChange={(e) => handleUpdateVotehead(vh.id, "voteheadCode", e.target.value.toUpperCase())}
                              className="w-full bg-slate-50 border border-slate-200 p-1.5 rounded-lg text-xs font-mono font-bold text-slate-900"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={vh.name}
                              onChange={(e) => handleUpdateVotehead(vh.id, "name", e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 p-1.5 rounded-lg text-xs font-bold text-slate-900"
                            />
                          </td>
                          <td className="p-2">
                            <select
                              value={vh.category}
                              onChange={(e) => handleUpdateVotehead(vh.id, "category", e.target.value as any)}
                              className="w-full bg-slate-50 border border-slate-200 p-1.5 rounded-lg text-[11px] font-bold text-slate-700"
                            >
                              <option value="Tuition">Tuition</option>
                              <option value="Statutory / Assessment">Statutory / Assessment</option>
                              <option value="Practical & Consumables">Practical &amp; Consumables</option>
                              <option value="Student Welfare & Amenities">Welfare &amp; Amenities</option>
                              <option value="Accommodation & Meals">Hostel &amp; Meals</option>
                              <option value="Other">Other</option>
                            </select>
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              value={vh.term1Amount}
                              onChange={(e) => handleUpdateVotehead(vh.id, "term1Amount", Number(e.target.value))}
                              className="w-full bg-slate-50 border border-slate-200 p-1.5 rounded-lg text-xs font-mono font-bold text-right text-slate-900"
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              value={vh.term2Amount}
                              onChange={(e) => handleUpdateVotehead(vh.id, "term2Amount", Number(e.target.value))}
                              className="w-full bg-slate-50 border border-slate-200 p-1.5 rounded-lg text-xs font-mono font-bold text-right text-slate-900"
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              value={vh.term3Amount}
                              onChange={(e) => handleUpdateVotehead(vh.id, "term3Amount", Number(e.target.value))}
                              className="w-full bg-slate-50 border border-slate-200 p-1.5 rounded-lg text-xs font-mono font-bold text-right text-slate-900"
                            />
                          </td>
                          <td className="p-2 text-right font-mono font-black text-emerald-700">
                            KES {vh.totalAnnualAmount.toLocaleString()}
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveVotehead(vh.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-100 font-black text-slate-900 border-t-2 border-slate-300">
                      <tr>
                        <td colSpan={3} className="p-3 uppercase text-[11px] tracking-wider">
                          Grand Total Programme Fees (KES):
                        </td>
                        <td className="p-3 text-right font-mono text-xs">
                          KES {calculatedTotals.t1.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-mono text-xs">
                          KES {calculatedTotals.t2.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-mono text-xs">
                          KES {calculatedTotals.t3.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-mono text-xs text-emerald-700">
                          KES {calculatedTotals.annual.toLocaleString()}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Installments Policy Milestones */}
              <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Percent className="w-4 h-4 text-amber-700" />
                    <h4 className="text-xs font-black uppercase text-amber-900">
                      Termly Installment Milestones (Must equal 100%)
                    </h4>
                  </div>
                  <span className={`text-xs font-mono font-black px-2 py-0.5 rounded-md ${
                    calculatedTotals.installmentSum === 100
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : "bg-rose-100 text-rose-800 border border-rose-300"
                  }`}>
                    Total: {calculatedTotals.installmentSum}%
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {formInstallments.map((inst, idx) => (
                    <div key={inst.installmentNumber} className="bg-white p-3 rounded-xl border border-amber-200 space-y-1.5 shadow-3xs">
                      <div className="flex justify-between items-center">
                        <strong className="text-xs font-bold text-slate-800">
                          Installment {inst.installmentNumber}
                        </strong>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={inst.percentage}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              setFormInstallments(prev =>
                                prev.map((item, i) => i === idx ? { ...item, percentage: val } : item)
                              );
                            }}
                            className="w-14 bg-slate-50 border border-slate-300 p-1 rounded-md text-xs font-mono font-bold text-right"
                          />
                          <span className="text-xs font-bold text-slate-500">%</span>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={inst.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormInstallments(prev =>
                            prev.map((item, i) => i === idx ? { ...item, title: val } : item)
                          );
                        }}
                        className="w-full bg-slate-50 border border-slate-200 p-1 rounded-md text-[11px] font-medium text-slate-800"
                      />
                      <input
                        type="text"
                        value={inst.dueDateDescription}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormInstallments(prev =>
                            prev.map((item, i) => i === idx ? { ...item, dueDateDescription: val } : item)
                          );
                        }}
                        className="w-full bg-slate-50 border border-slate-200 p-1 rounded-md text-[10px] text-slate-500"
                      />
                      <div className="text-[10px] text-emerald-700 font-mono font-bold text-right pt-0.5">
                        ≈ KES {Math.round((calculatedTotals.t1 * inst.percentage) / 100).toLocaleString()} (Term 1)
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end items-center gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-slate-950 hover:bg-slate-850 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md flex items-center gap-2"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{editingStructure ? "Save & Authorize Changes" : "Create & Authorize Fee Structure"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: BATCH APPLY & BILLING SYNCHRONIZATION MODAL
          ========================================================================= */}
      {showBatchApplyModal && targetStructureForApply && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
          <div className="bg-white border-2 border-slate-900 rounded-3xl max-w-xl w-full shadow-2xl p-6 space-y-4 animate-scaleUp">
            <div className="flex justify-between items-center border-b pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                  Batch Bill Cohort Students
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchApplyModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200 text-xs text-emerald-950 space-y-1">
              <strong>Target Programme:</strong> {targetStructureForApply.title} ({targetStructureForApply.code})
              <div className="text-[11px] text-emerald-800">
                Department: {targetStructureForApply.facultyDepartment} • Level: {targetStructureForApply.level}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Applicable Term / Billing Period:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setBatchApplyTerm("term1")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      batchApplyTerm === "term1"
                        ? "bg-emerald-600 text-white font-bold border-emerald-700 shadow-xs"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div className="text-xs">Term 1</div>
                    <div className="text-[10px] font-mono mt-0.5">KES {(targetStructureForApply.term1Total || 25000).toLocaleString()}</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBatchApplyTerm("term2")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      batchApplyTerm === "term2"
                        ? "bg-emerald-600 text-white font-bold border-emerald-700 shadow-xs"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div className="text-xs">Term 2</div>
                    <div className="text-[10px] font-mono mt-0.5">KES {(targetStructureForApply.term2Total || 18000).toLocaleString()}</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBatchApplyTerm("term3")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      batchApplyTerm === "term3"
                        ? "bg-emerald-600 text-white font-bold border-emerald-700 shadow-xs"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div className="text-xs">Term 3</div>
                    <div className="text-[10px] font-mono mt-0.5">KES {(targetStructureForApply.term3Total || 12000).toLocaleString()}</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBatchApplyTerm("annual")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      batchApplyTerm === "annual"
                        ? "bg-emerald-600 text-white font-bold border-emerald-700 shadow-xs"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div className="text-xs">Full Year</div>
                    <div className="text-[10px] font-mono mt-0.5">KES {(targetStructureForApply.totalAmount || 55000).toLocaleString()}</div>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  id="chkOverwrite"
                  checked={batchApplyOverwrite}
                  onChange={(e) => setBatchApplyOverwrite(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="chkOverwrite" className="text-xs font-medium text-slate-700 cursor-pointer">
                  Update/recalculate existing bills for students already having a ledger entry for this period
                </label>
              </div>

              {/* Preview of Matched Students */}
              {(() => {
                const matched = students.filter(st => {
                  const matchClass = st.classId === targetStructureForApply.classId || st.classId === targetStructureForApply.courseId;
                  const matchCourse = (st as any).course && targetStructureForApply.title &&
                    (st as any).course.toLowerCase().includes(targetStructureForApply.title.toLowerCase().substring(0, 15));
                  return matchClass || matchCourse;
                });

                return (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                    <span className="font-bold text-slate-700 block mb-1">
                      Target Impact Preview: {matched.length} Enrolled Students Identified
                    </span>
                    <div className="max-h-32 overflow-y-auto divide-y divide-slate-200 pr-1">
                      {matched.slice(0, 8).map(st => (
                        <div key={st.id} className="py-1 flex justify-between items-center text-[11px]">
                          <span>{st.fullName} ({st.admissionNo})</span>
                          <span className="text-slate-400 font-mono">Class: {st.classId}</span>
                        </div>
                      ))}
                      {matched.length > 8 && (
                        <div className="py-1 text-center text-slate-400 text-[10px] italic">
                          + {matched.length - 8} more students
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex justify-end items-center gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowBatchApplyModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteBatchApply}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black cursor-pointer shadow-md flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Confirm &amp; Generate Bills</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: UPLOAD FEE STRUCTURES SPREADSHEET (EXCEL / CSV)
          ========================================================================= */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
          <div className="bg-white border-2 border-slate-900 rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden my-auto animate-scaleUp">
            {/* Modal Header */}
            <div className="bg-slate-950 text-white p-4.5 flex justify-between items-center border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400 flex items-center justify-center text-cyan-400">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-wide">
                    Upload &amp; Batch Import Fee Structures
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Import academic programs, vote-heads &amp; termly fees from Excel (.xlsx) or CSV
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadedRows([]);
                  setUploadFileName("");
                }}
                className="w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Step 1: Template Download */}
              <div className="bg-indigo-50/70 p-3.5 rounded-2xl border border-indigo-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-black uppercase text-indigo-900 tracking-wider">Step 1: Download Official Template</span>
                  <p className="text-xs text-indigo-700">
                    Download the pre-formatted Excel template with sample TVETA columns and term headings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .xlsx Template</span>
                </button>
              </div>

              {/* Step 2: Upload Area */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Step 2: Choose File (.xlsx, .xls, .csv)</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50/50 hover:bg-indigo-50/30 rounded-2xl p-6 text-center cursor-pointer transition-all space-y-2"
                >
                  <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 mx-auto flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  {uploadFileName ? (
                    <div>
                      <span className="text-xs font-black text-slate-900 block">{uploadFileName}</span>
                      <span className="text-[11px] text-emerald-600 font-bold">
                        {uploadedRows.length} programs parsed and ready to import
                      </span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-xs font-bold text-slate-700 block">Click or Drag &amp; Drop Spreadsheet Here</span>
                      <span className="text-[10px] text-slate-400">Supports Excel (.xlsx, .xls) and CSV (.csv)</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Step 3: Parsed Preview */}
              {uploadedRows.length > 0 && (
                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Preview Parsed Records ({uploadedRows.length})</span>
                    </span>
                    <span className="text-[10px] font-mono font-bold text-slate-500">
                      Total Annual Fees: KES {uploadedRows.reduce((sum, r) => sum + r.totalAmount, 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 text-xs">
                    <table className="w-full text-left divide-y divide-slate-200">
                      <thead className="bg-slate-100 text-[10px] font-black uppercase text-slate-600 sticky top-0">
                        <tr>
                          <th className="px-2.5 py-1.5">Code</th>
                          <th className="px-2.5 py-1.5">Programme Title</th>
                          <th className="px-2.5 py-1.5">Level</th>
                          <th className="px-2.5 py-1.5 text-right">Term 1</th>
                          <th className="px-2.5 py-1.5 text-right">Term 2</th>
                          <th className="px-2.5 py-1.5 text-right">Term 3</th>
                          <th className="px-2.5 py-1.5 text-right font-black">Annual Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {uploadedRows.map((r, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="px-2.5 py-1.5 font-mono font-bold text-indigo-700 text-[11px]">{r.code}</td>
                            <td className="px-2.5 py-1.5 font-bold text-slate-800 text-[11px] max-w-[200px] truncate" title={r.title}>{r.title}</td>
                            <td className="px-2.5 py-1.5 text-slate-500 text-[10px]">{r.level}</td>
                            <td className="px-2.5 py-1.5 text-right font-mono text-slate-700 text-[11px]">KES {r.term1Total.toLocaleString()}</td>
                            <td className="px-2.5 py-1.5 text-right font-mono text-slate-700 text-[11px]">KES {r.term2Total.toLocaleString()}</td>
                            <td className="px-2.5 py-1.5 text-right font-mono text-slate-700 text-[11px]">KES {r.term3Total.toLocaleString()}</td>
                            <td className="px-2.5 py-1.5 text-right font-mono font-black text-emerald-700 text-[11px]">KES {r.totalAmount.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadedRows([]);
                  setUploadFileName("");
                }}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCommitUpload}
                disabled={uploadedRows.length === 0}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white font-black text-xs rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-md disabled:cursor-not-allowed"
              >
                <Check className="w-4 h-4" />
                <span>Import &amp; Save {uploadedRows.length > 0 ? `(${uploadedRows.length} Programs)` : ""}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
