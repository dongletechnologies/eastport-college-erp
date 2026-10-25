/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Official Student Passport Photo Verification & Upload Modal
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Enforces strict administrative authorization (Academic Registrar & above).
 * Validates biometric compliance, provides live multi-document rendering previews,
 * auto-optimizes images for PDF/ID embedding, and records immutable audit logs.
 */

import React, { useState, useRef, useMemo } from "react";
import {
  X,
  Upload,
  Camera,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  FileText,
  CreditCard,
  Sparkles,
  Lock,
  RefreshCw,
  Eye,
  Info,
  Check
} from "lucide-react";
import { Student, UserRole, SchoolProfile } from "../types";
import { getProfilePhotoUrl } from "../lib/avatarUtils";
import { persistUserProfileUpdate } from "../lib/userProfileSync";
import {
  canManageStudentPassportPhoto,
  PASSPORT_PHOTO_RULES,
  PASSPORT_SPECIFICATIONS,
  processAndValidatePassportImage,
  logPassportPhotoUpdate,
  ProcessedPassportImageResult
} from "../services/passportPhotoService";
import { EastportCollegeDatabase } from "../db";

export interface PassportPhotoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student;
  profile?: SchoolProfile;
  currentRole?: string | UserRole;
  currentUser?: { id?: string; fullName: string; role: string } | null;
  onPhotoUpdated: (updatedStudent: Student) => void;
}

export const PassportPhotoUploadModal: React.FC<PassportPhotoUploadModalProps> = ({
  isOpen,
  onClose,
  student,
  profile,
  currentRole,
  currentUser,
  onPhotoUpdated
}) => {
  const isAuthorized = useMemo(() => canManageStudentPassportPhoto(currentRole), [currentRole]);
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string>(student.photoUrl || "");
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [processingWarning, setProcessingWarning] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [updateReason, setUpdateReason] = useState("New intake biometric credential capture");
  const [previewTab, setPreviewTab] = useState<"id_card" | "transcript" | "exam_card">("id_card");
  const [rulesAcknowledged, setRulesAcknowledged] = useState<Record<string, boolean>>({
    background: true,
    face_frontal: true,
    no_obstructions: true,
    institutional_attire: true,
    sharp_focus: true
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const currentDisplayPhoto = previewDataUrl || getProfilePhotoUrl(student.fullName, student.gender, "student", student.photoUrl);

  const handleFileSelected = async (file: File) => {
    setIsProcessing(true);
    setProcessingError(null);
    setProcessingWarning(null);
    setSelectedFile(file);

    try {
      const result: ProcessedPassportImageResult = await processAndValidatePassportImage(file);
      if (!result.success) {
        setProcessingError(result.error || "Failed to process image.");
      } else if (result.dataUrl) {
        setPreviewDataUrl(result.dataUrl);
        if (result.warning) {
          setProcessingWarning(result.warning);
        }
      }
    } catch (err: any) {
      setProcessingError(err?.message || "Unexpected error processing photo.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isAuthorized) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
  };

  const allRulesChecked = Object.values(rulesAcknowledged).every(Boolean);

  const handleSavePhoto = () => {
    if (!isAuthorized) {
      alert("Unauthorized: Only Academic Registrar, Academic Dean, or Principal can update student passport photos.");
      return;
    }

    if (!previewDataUrl) {
      alert("Please select or upload a valid passport photo.");
      return;
    }

    if (!updateReason.trim()) {
      alert("Please enter the mandatory administrative reason / justification for this biometric photo update.");
      return;
    }

    setIsSaving(true);

    try {
      // 1. Update Student in database
      const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
      const updatedStudents = allStudents.map(st => {
        if (st.id === student.id || st.admissionNo === student.admissionNo) {
          return {
            ...st,
            photoUrl: previewDataUrl
          };
        }
        return st;
      });
      EastportCollegeDatabase.save("students", updatedStudents);

      // 2. Synchronize user_accounts, student records, and active user session atomically
      persistUserProfileUpdate({
        role: UserRole.STUDENT,
        userId: student.id,
        admissionNo: student.admissionNo,
        fullName: student.fullName,
        phone: student.phone,
        email: student.email,
        photoUrl: previewDataUrl,
        gender: student.gender
      });

      // 3. Record official audit log
      const actorInfo = {
        id: currentUser?.id,
        fullName: currentUser?.fullName || "Academic Registrar",
        role: String(currentRole || currentUser?.role || "Academic Registrar")
      };

      logPassportPhotoUpdate({
        student,
        actor: actorInfo,
        reason: updateReason.trim()
      });

      const updatedStudent: Student = {
        ...student,
        photoUrl: previewDataUrl
      };

      onPhotoUpdated(updatedStudent);
      setIsSaving(false);
      onClose();
    } catch (err: any) {
      console.error("Error saving student passport photo:", err);
      setProcessingError("Failed to persist updated photo to database.");
      setIsSaving(false);
    }
  };

  const handleRemovePhoto = () => {
    if (!isAuthorized) return;
    if (!confirm(`Are you sure you want to remove the registered passport photo for ${student.fullName} (${student.admissionNo})? This will revert to default silhouette on all documents.`)) {
      return;
    }

    const allStudents = EastportCollegeDatabase.get<Student[]>("students") || [];
    const updatedStudents = allStudents.map(st => {
      if (st.id === student.id || st.admissionNo === student.admissionNo) {
        return {
          ...st,
          photoUrl: undefined
        };
      }
      return st;
    });
    EastportCollegeDatabase.save("students", updatedStudents);

    persistUserProfileUpdate({
      role: UserRole.STUDENT,
      userId: student.id,
      admissionNo: student.admissionNo,
      fullName: student.fullName,
      phone: student.phone,
      email: student.email,
      photoUrl: "",
      gender: student.gender
    });

    const actorInfo = {
      id: currentUser?.id,
      fullName: currentUser?.fullName || "Academic Registrar",
      role: String(currentRole || currentUser?.role || "Academic Registrar")
    };

    logPassportPhotoUpdate({
      student,
      actor: actorInfo,
      reason: "Biometric photo reset to default by Registrar",
      isRemoval: true
    });

    const updatedStudent: Student = {
      ...student,
      photoUrl: undefined
    };

    setPreviewDataUrl("");
    onPhotoUpdated(updatedStudent);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white tracking-tight flex items-center gap-2">
                Official Student Biometric Passport Photo Governance
                {isAuthorized ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                    Registrar Authorized
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" /> Read-Only
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                Candidate: <strong className="text-slate-200">{student.fullName}</strong> • ADM: <strong className="font-mono text-amber-300">{student.admissionNo}</strong> • Course: <strong className="text-slate-200">{student.classId}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">

          {/* Authorization Check Notice for Non-Registrar Roles */}
          {!isAuthorized && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                  Administrative Governance Restriction
                </h4>
                <p className="text-xs text-amber-900/90 leading-relaxed">
                  Student biometric passport photos are official institutional credentials that appear on state-accredited TVETA transcripts, PVC identity cards, and exam entry passes. To prevent fraudulent alterations, <strong>only the Academic Registrar, Academic Dean, or Principal</strong> are authorized to upload or modify passport photos. Students, parents, and tutors have read-only access.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Left Column: Upload & Standards Checklist (7 Cols) */}
            <div className="lg:col-span-7 space-y-5">

              {/* Upload Dropzone (Enabled only for Registrar) */}
              <div
                onDragOver={(e) => { e.preventDefault(); }}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                  !isAuthorized
                    ? "border-slate-200 bg-slate-100/60 opacity-75 cursor-not-allowed"
                    : "border-indigo-300 bg-white hover:bg-indigo-50/30 hover:border-indigo-500 cursor-pointer shadow-xs"
                }`}
                onClick={() => {
                  if (isAuthorized && fileInputRef.current) {
                    fileInputRef.current.click();
                  }
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={!isAuthorized}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelected(file);
                  }}
                />

                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 shadow-xs">
                    {isProcessing ? (
                      <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
                    ) : (
                      <Upload className="w-6 h-6" />
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {isAuthorized ? "Click to Upload or Drag & Drop Passport Photo" : "Biometric Passport Photo Locked"}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Standard 3:4 portrait (JPEG, PNG, WebP) • Maximum {PASSPORT_SPECIFICATIONS.maxFileSizeLabel}
                    </p>
                  </div>

                  {isAuthorized && (
                    <span className="mt-2 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition">
                      Select Local File
                    </span>
                  )}
                </div>
              </div>

              {/* Errors & Warnings */}
              {processingError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{processingError}</span>
                </div>
              )}

              {processingWarning && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{processingWarning}</span>
                </div>
              )}

              {/* Strict Institutional Passport Rules Checklist */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> TVETA / Institutional Compliance Checklist
                  </h4>
                  <span className="text-[10px] text-slate-400 font-mono">Standard 3:4 Aspect Ratio</span>
                </div>

                <div className="space-y-2.5">
                  {PASSPORT_PHOTO_RULES.map((rule) => (
                    <label
                      key={rule.id}
                      className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 cursor-pointer text-xs transition"
                    >
                      <input
                        type="checkbox"
                        checked={rulesAcknowledged[rule.id] ?? false}
                        disabled={!isAuthorized}
                        onChange={(e) => {
                          setRulesAcknowledged({
                            ...rulesAcknowledged,
                            [rule.id]: e.target.checked
                          });
                        }}
                        className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 mt-0.5 shrink-0"
                      />
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-800">{rule.title}</div>
                        <div className="text-[11px] text-slate-500 leading-tight">{rule.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Mandatory Reason for Registrar Audit Log */}
              {isAuthorized && (
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2">
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Mandatory Registrar Audit Justification / Reason *
                  </label>
                  <input
                    type="text"
                    required
                    value={updateReason}
                    onChange={(e) => setUpdateReason(e.target.value)}
                    placeholder="e.g. New intake biometric capture, damaged card reissue, or official registry verification"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:border-indigo-500 font-medium"
                  />
                  <p className="text-[10px] text-slate-400">
                    This note will be permanently recorded in the institution's immutable security audit log with your name &amp; timestamp.
                  </p>
                </div>
              )}

            </div>

            {/* Right Column: Live Multi-Document Rendering Previews (5 Cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                    <Eye className="w-4 h-4 text-indigo-600" /> Live Document Render Previews
                  </h4>
                  <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                    Sync Active
                  </span>
                </div>

                {/* Preview Tabs */}
                <div className="flex rounded-xl bg-slate-100 p-1 gap-1 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPreviewTab("id_card")}
                    className={`flex-1 py-1.5 rounded-lg transition flex items-center justify-center gap-1 cursor-pointer ${
                      previewTab === "id_card" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" /> ID Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab("transcript")}
                    className={`flex-1 py-1.5 rounded-lg transition flex items-center justify-center gap-1 cursor-pointer ${
                      previewTab === "transcript" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" /> Transcript
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab("exam_card")}
                    className={`flex-1 py-1.5 rounded-lg transition flex items-center justify-center gap-1 cursor-pointer ${
                      previewTab === "exam_card" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Exam Pass
                  </button>
                </div>

                {/* Preview Frame Container */}
                <div className="bg-slate-100 rounded-xl p-4 flex items-center justify-center min-h-[220px] border border-slate-200">
                  {previewTab === "id_card" && (
                    <div className="w-64 bg-slate-900 text-white rounded-xl p-3.5 shadow-lg border border-slate-800 space-y-3 font-sans">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                        <span className="text-[9px] font-black text-amber-400 uppercase tracking-wider">EASTPORT COLLEGE ID</span>
                        <span className="text-[8px] font-mono text-slate-400">STUDENT</span>
                      </div>
                      <div className="flex gap-3 items-center">
                        <div className="w-16 h-20 rounded-lg overflow-hidden bg-white border-2 border-amber-400 shadow-sm shrink-0">
                          <img
                            src={currentDisplayPhoto}
                            alt="Student ID Preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-1 text-left min-w-0">
                          <div className="text-[11px] font-black text-white leading-tight truncate">{student.fullName}</div>
                          <div className="text-[10px] font-mono text-amber-300 font-bold">{student.admissionNo}</div>
                          <div className="text-[9px] text-slate-300 truncate">{student.classId}</div>
                          <div className="text-[8px] text-emerald-400 font-bold">TVETA ACCREDITED</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewTab === "transcript" && (
                    <div className="w-64 bg-white rounded-xl p-3.5 shadow-lg border border-slate-300 space-y-2 text-left font-serif text-slate-900">
                      <div className="text-center border-b border-slate-200 pb-1">
                        <div className="text-[9px] font-bold tracking-wider uppercase">ACADEMIC TRANSCRIPT</div>
                        <div className="text-[7.5px] text-slate-500 font-sans">Official Modular Examination Record</div>
                      </div>
                      <div className="flex gap-2.5 items-center">
                        <div className="w-14 h-18 rounded border border-slate-300 overflow-hidden bg-slate-50 shrink-0">
                          <img
                            src={currentDisplayPhoto}
                            alt="Transcript Preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-0.5 font-sans text-[9px] text-slate-700">
                          <div><strong>Name:</strong> {student.fullName}</div>
                          <div><strong>Reg No:</strong> {student.admissionNo}</div>
                          <div><strong>Year:</strong> 2026 (Year 1)</div>
                          <div><strong>Decision:</strong> <span className="text-emerald-700 font-bold">PASSED</span></div>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewTab === "exam_card" && (
                    <div className="w-64 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-xl p-3.5 shadow-lg border border-indigo-900 space-y-2 text-left font-sans">
                      <div className="flex items-center justify-between border-b border-indigo-800/80 pb-1">
                        <span className="text-[9px] font-bold text-amber-300">EXAM HALL TICKET</span>
                        <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-mono">CLEARED</span>
                      </div>
                      <div className="flex gap-2.5 items-center">
                        <div className="w-14 h-18 rounded border border-indigo-400/50 overflow-hidden bg-slate-800 shrink-0">
                          <img
                            src={currentDisplayPhoto}
                            alt="Exam Card Preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-0.5 text-[9px] text-slate-200">
                          <div className="font-bold text-white truncate">{student.fullName}</div>
                          <div className="font-mono text-amber-200">{student.admissionNo}</div>
                          <div className="text-[8px] text-slate-300">KNEC / CDACC Centre 401002</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-slate-500 leading-normal flex items-start gap-1.5 p-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                  <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>
                    When saved, this photo updates instantaneously across the entire ERP, downloadable PDFs, PVC ID cards, and official transcripts.
                  </span>
                </div>

              </div>
            </div>

          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            {isAuthorized && student.photoUrl && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl text-xs transition cursor-pointer"
              >
                Reset to Default Silhouette
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-white hover:bg-slate-200 text-slate-700 border border-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Cancel
            </button>

            {isAuthorized && (
              <button
                type="button"
                onClick={handleSavePhoto}
                disabled={isSaving || !previewDataUrl || !allRulesChecked}
                className={`px-6 py-2.5 rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer ${
                  isSaving || !previewDataUrl || !allRulesChecked
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed border border-slate-400"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20 active:scale-95"
                }`}
              >
                <Check className={`w-4 h-4 ${isSaving ? "animate-spin" : ""}`} />
                {isSaving ? "Saving & Syncing Documents..." : "Authorize & Save Biometric Photo"}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default PassportPhotoUploadModal;
