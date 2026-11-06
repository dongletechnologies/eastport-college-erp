/**
 * Eastport International Training College - Website CMS & Live Portal Module
 * 
 * Provides a dedicated workspace module for technical administrators to edit
 * public website copy, hero banners, intake announcements, social channels,
 * and preview the public web portal in responsive viewports.
 * 
 * Strict RBAC: Accessible only by authorized administrators (Top 3 Super Admins;
 * expandable to IT staff in future; students strictly excluded).
 */

import React, { useState, useEffect } from "react";
import {
  Globe,
  Camera,
  Upload,
  RefreshCw,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Monitor,
  Tablet,
  Smartphone,
  Save,
  Undo2,
  FileText,
  Image as ImageIcon,
  Phone,
  Mail,
  MapPin,
  Clock,
  Share2,
  CreditCard,
  ShieldCheck,
  Award,
  BookOpen,
  HelpCircle,
  Eye,
  Check
} from "lucide-react";
import {
  WebsiteCmsContent,
  COLLEGE_PHOTO_PRESETS,
  PhotoPreset,
  getWebsiteCmsContent,
  saveWebsiteCmsContent
} from "../services/websiteCmsService";
import { isTopSystemAdmin } from "../lib/accessControl";
import { WebsiteCmsModal } from "./WebsiteCmsModal";

interface WebsiteCmsModuleViewProps {
  currentUser?: any;
  role: string;
  userName?: string;
  onOpenLiveWebsite?: () => void;
}

export const WebsiteCmsModuleView: React.FC<WebsiteCmsModuleViewProps> = ({
  currentUser,
  role,
  userName = "Administrator",
  onOpenLiveWebsite
}) => {
  // Check authorization - strictly for top 3 super admins (or authorized IT staff in future, students excluded)
  const isAuthorized = isTopSystemAdmin(currentUser) || isTopSystemAdmin({ fullName: userName, role });

  // Main Module Tabs
  const [activeMainTab, setActiveMainTab] = useState<"editor" | "preview">("editor");

  // Visual Editor Sub Tabs
  const [editorSubTab, setEditorSubTab] = useState<
    "hero_photos" | "facilities_photos" | "homepage_content" | "about_identity" | "admissions_fees" | "contacts_social"
  >("hero_photos");

  // CMS Content State
  const [cms, setCms] = useState<WebsiteCmsContent>(() => getWebsiteCmsContent());
  const [presetModalField, setPresetModalField] = useState<keyof WebsiteCmsContent | null>(null);
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [isSaved, setIsSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [previewKey, setPreviewKey] = useState(1);
  const [isModalEditorOpen, setIsModalEditorOpen] = useState(false);

  // Sync external updates
  useEffect(() => {
    const handleCmsUpdate = (e: Event) => {
      const customEv = e as CustomEvent<WebsiteCmsContent>;
      if (customEv.detail) {
        setCms(customEv.detail);
      }
    };
    window.addEventListener("eastport-cms-updated", handleCmsUpdate);
    return () => window.removeEventListener("eastport-cms-updated", handleCmsUpdate);
  }, []);

  if (!isAuthorized) {
    // If not authorized, completely remove from view according to RBAC rule
    return null;
  }

  // Handle Photo File Upload
  const handleFileUpload = (field: keyof WebsiteCmsContent, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      alert("Selected photo is larger than 8MB. Please select an optimized JPG/PNG/WebP photo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        const updated = { ...cms, [field]: base64 };
        setCms(updated);
        saveWebsiteCmsContent(updated);
        triggerSaveSuccess("Photo uploaded and published to website!");
      }
    };
    reader.readAsDataURL(file);
  };

  // Select Preset Photo
  const handleSelectPreset = (field: keyof WebsiteCmsContent, presetUrl: string) => {
    const updated = { ...cms, [field]: presetUrl };
    setCms(updated);
    saveWebsiteCmsContent(updated);
    setPresetModalField(null);
    triggerSaveSuccess("Curated campus photo applied!");
  };

  // Save All Changes
  const handleSaveAll = () => {
    saveWebsiteCmsContent(cms);
    triggerSaveSuccess("All website copy and media changes published successfully!");
    setPreviewKey((prev) => prev + 1);
  };

  const triggerSaveSuccess = (msg: string) => {
    setSaveMessage(msg);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
    }, 4000);
  };

  // Render Photo Upload & Preview Card
  const renderPhotoCard = (
    title: string,
    description: string,
    field: keyof WebsiteCmsContent
  ) => {
    const currentUrl = (cms[field] as string) || "";
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-3xs space-y-3 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h5 className="font-extrabold text-slate-900 text-xs tracking-tight">{title}</h5>
            <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
              {String(field)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{description}</p>
        </div>

        {/* Live Photo Preview */}
        <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shadow-inner group">
          <img
            src={currentUrl}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/photos/home-hero-welcome.jpg";
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-2.5">
            <span className="text-[10px] font-mono text-white/90 truncate max-w-full">
              {currentUrl.startsWith("data:") ? "Custom Upload (Base64)" : currentUrl}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
          <label className="flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl cursor-pointer transition-colors border border-indigo-200 shadow-3xs text-[11px]">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Photo</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileUpload(field, e)}
            />
          </label>

          <button
            type="button"
            onClick={() => setPresetModalField(field)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold rounded-xl transition-colors border border-slate-200 shadow-3xs text-[11px] cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 text-amber-600" />
            <span>Preset Library</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 font-sans text-xs w-full pb-16">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-800 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
          <Globe className="w-72 h-72 text-white" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-indigo-400" />
                TVETA/REG/COLLEGE/00341
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold flex items-center gap-1">
                <Award className="w-3 h-3 text-emerald-400" />
                KNEC: 518112 &bull; CDACC: 0350007
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                Top 3 Super Admin Portal
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black font-serif text-white tracking-tight flex items-center gap-3">
              <Globe className="w-7 h-7 text-indigo-400" />
              <span>Public Website CMS &amp; Live View</span>
            </h1>

            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Curate college hero photography, edit enrollment deadlines, publish news updates, and inspect the public web portal in responsive viewports without leaving the ERP.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleSaveAll}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95"
            >
              <Save className="w-4 h-4" />
              <span>Save &amp; Publish</span>
            </button>

            <button
              type="button"
              onClick={() => setIsModalEditorOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              title="Open full interactive CMS Studio for editing blogs, Google reviews, and whole website copy"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Full Visual CMS &amp; Blog Editor</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (onOpenLiveWebsite) {
                  onOpenLiveWebsite();
                } else {
                  sessionStorage.removeItem("eastport_view_mode");
                  window.open("#/website", "_blank");
                }
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600/90 hover:bg-indigo-600 text-white font-bold rounded-xl shadow-xs transition-all border border-indigo-400/40 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open Live Site</span>
            </button>
          </div>
        </div>

        {/* Live Notification Banner */}
        {isSaved && (
          <div className="mt-4 p-3 bg-emerald-500/20 border border-emerald-400/40 rounded-xl text-emerald-200 flex items-center gap-2 animate-fadeIn font-medium text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{saveMessage}</span>
          </div>
        )}
      </div>

      {/* 2. Top-Level Tab Switcher: Editor vs Live Preview */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2 flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200 shadow-3xs">
          <button
            type="button"
            onClick={() => setActiveMainTab("editor")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeMainTab === "editor"
                ? "bg-white text-indigo-700 shadow-xs font-extrabold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Camera className="w-4 h-4 text-amber-600" />
            <span>Visual Content &amp; Media Editor</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab("preview")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeMainTab === "preview"
                ? "bg-white text-indigo-700 shadow-xs font-extrabold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Eye className="w-4 h-4 text-indigo-600" />
            <span>Live Responsive Website Preview</span>
          </button>
        </div>

        {/* Right Info Tag */}
        <div className="text-[11px] font-mono text-slate-500 flex items-center gap-2">
          <span>Target Intake:</span>
          <span className="font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
            {cms.intakeBadgeText || "JANUARY 2027 INTAKE"}
          </span>
        </div>
      </div>

      {/* =========================================================================
          VIEW A: VISUAL CMS CONTENT & PHOTO EDITOR
          ========================================================================= */}
      {activeMainTab === "editor" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Sub Tab Navigation */}
          <div className="flex flex-wrap gap-1.5 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => setEditorSubTab("hero_photos")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                editorSubTab === "hero_photos"
                  ? "bg-indigo-600 text-white shadow-3xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>1. Hero Background Photos</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorSubTab("facilities_photos")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                editorSubTab === "facilities_photos"
                  ? "bg-indigo-600 text-white shadow-3xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>2. Campus Lab Facilities</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorSubTab("homepage_content")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                editorSubTab === "homepage_content"
                  ? "bg-indigo-600 text-white shadow-3xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>3. Headlines &amp; Intake Copy</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorSubTab("about_identity")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                editorSubTab === "about_identity"
                  ? "bg-indigo-600 text-white shadow-3xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>4. Vision, Mission &amp; About Us</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorSubTab("admissions_fees")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                editorSubTab === "admissions_fees"
                  ? "bg-indigo-600 text-white shadow-3xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>5. Admissions &amp; Paybill Policy</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorSubTab("contacts_social")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                editorSubTab === "contacts_social"
                  ? "bg-indigo-600 text-white shadow-3xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>6. Contacts &amp; Social Links</span>
            </button>
          </div>

          {/* SUB-SECTION 1: HERO PHOTOS */}
          {editorSubTab === "hero_photos" && (
            <div className="space-y-4">
              <div className="bg-indigo-50/70 border border-indigo-200 p-4 rounded-2xl text-xs text-indigo-950 flex items-start gap-2.5">
                <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  These 5 high-resolution banner photos power the top Hero Banners across all 5 primary pages of Eastport College. You can upload a photo directly from your device or select an authentic campus preset.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {renderPhotoCard(
                  "1. Home Page Hero Photo",
                  "Displays on the main home landing screen behind the 'Now Enrolling' intake card.",
                  "homeHeroBg"
                )}
                {renderPhotoCard(
                  "2. About Us Hero Photo",
                  "Displays at the top of the About Us, 253 Courses, and Campus Life single page.",
                  "aboutHeroBg"
                )}
                {renderPhotoCard(
                  "3. Admissions Guide Hero Photo",
                  "Displays on the admissions requirements, registration steps, and intake guide.",
                  "admissionsHeroBg"
                )}
                {renderPhotoCard(
                  "4. Fees & Financial Aid Hero Photo",
                  "Displays on the tuition structure, termly installment policy, and M-Pesa paybill.",
                  "feesHeroBg"
                )}
                {renderPhotoCard(
                  "5. Contact Us & Map Hero Photo",
                  "Displays on the direct inquiry form, campus address, and admissions hotline screen.",
                  "contactHeroBg"
                )}
                {renderPhotoCard(
                  "6. News Blog & Academic Gazette Hero Photo",
                  "Displays on the official TVET circulars, exam dates, bursary news, and articles dispatch banner.",
                  "blogHeroBg"
                )}
              </div>
            </div>
          )}

          {/* SUB-SECTION 2: FACILITIES PHOTOS */}
          {editorSubTab === "facilities_photos" && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl text-xs text-slate-700 flex items-start gap-2.5">
                <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  These photographs showcase Eastport College's practical training environments on Chai Plaza 2nd Floor across Health Sciences, Computing, and Hospitality.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {renderPhotoCard(
                  "Health Sciences Clinical Lab",
                  "Shows clinical simulation, phlebotomy draw chairs, and diagnostic equipment.",
                  "facilityHealthBg"
                )}
                {renderPhotoCard(
                  "ICT & Software Development Suites",
                  "Shows high-speed desktop computer labs and programming testbeds.",
                  "facilityIctBg"
                )}
                {renderPhotoCard(
                  "Hospitality Commercial Kitchen",
                  "Shows commercial stainless steel ovens, cooking ranges, and catering stations.",
                  "facilityHospitalityBg"
                )}
              </div>
            </div>
          )}

          {/* SUB-SECTION 3: HOMEPAGE CONTENT & STATS */}
          {editorSubTab === "homepage_content" && (
            <div className="space-y-6 max-w-4xl">
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>Home Page Headlines &amp; Intake Announcements</span>
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">Control the primary marketing copy prospective students see first.</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Current Intake Announcement Badge *
                    </label>
                    <input
                      type="text"
                      value={cms.intakeBadgeText || ""}
                      onChange={(e) => setCms({ ...cms, intakeBadgeText: e.target.value })}
                      placeholder="e.g. NOW ENROLLING: JANUARY 2027 INTAKE"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Main Hero Headline *
                    </label>
                    <input
                      type="text"
                      value={cms.heroHeadline || ""}
                      onChange={(e) => setCms({ ...cms, heroHeadline: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Hero Subtitle / Description *
                    </label>
                    <textarea
                      rows={3}
                      value={cms.heroSubtitle || ""}
                      onChange={(e) => setCms({ ...cms, heroSubtitle: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Director / Principal Welcome Message
                    </label>
                    <textarea
                      rows={4}
                      value={cms.directorMessage || ""}
                      onChange={(e) => setCms({ ...cms, directorMessage: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* Key Institutional Metrics */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-indigo-600" />
                  <span>Key Institutional Stats</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Accredited Courses</label>
                    <input
                      type="text"
                      value={cms.statCoursesCount || "253+"}
                      onChange={(e) => setCms({ ...cms, statCoursesCount: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-indigo-700 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">KNEC Pass Rate</label>
                    <input
                      type="text"
                      value={cms.statCertificationRate || "98%"}
                      onChange={(e) => setCms({ ...cms, statCertificationRate: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-700 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Academic Faculties</label>
                    <input
                      type="text"
                      value={cms.statFacultiesCount || "11 Schools"}
                      onChange={(e) => setCms({ ...cms, statFacultiesCount: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-amber-700 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Attachment Rate</label>
                    <input
                      type="text"
                      value={cms.statAttachmentPlacementRate || "94%"}
                      onChange={(e) => setCms({ ...cms, statAttachmentPlacementRate: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-purple-700 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-SECTION 4: ABOUT IDENTITY */}
          {editorSubTab === "about_identity" && (
            <div className="space-y-6 max-w-4xl">
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span>Institutional Vision, Mission &amp; Core Values</span>
                </h4>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Institutional Vision</label>
                    <textarea
                      rows={2}
                      value={cms.visionText || ""}
                      onChange={(e) => setCms({ ...cms, visionText: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Institutional Mission</label>
                    <textarea
                      rows={3}
                      value={cms.missionText || ""}
                      onChange={(e) => setCms({ ...cms, missionText: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Core Values</label>
                    <textarea
                      rows={2}
                      value={cms.coreValuesText || ""}
                      onChange={(e) => setCms({ ...cms, coreValuesText: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Campus Profile &amp; Location Overview</label>
                    <textarea
                      rows={3}
                      value={cms.campusProfileIntro || ""}
                      onChange={(e) => setCms({ ...cms, campusProfileIntro: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-SECTION 5: ADMISSIONS & PAYBILL POLICY */}
          {editorSubTab === "admissions_fees" && (
            <div className="space-y-6 max-w-4xl">
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span>College M-Pesa Paybill &amp; Termly Breakdown</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Paybill Business Number</label>
                    <input
                      type="text"
                      value={cms.paybillBusinessNumber || "Contact Finance Desk"}
                      onChange={(e) => setCms({ ...cms, paybillBusinessNumber: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Account Number Reference Format</label>
                    <input
                      type="text"
                      value={cms.paybillAccountExample || "EITC-[AdmissionNo or RefNo]"}
                      onChange={(e) => setCms({ ...cms, paybillAccountExample: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-bold text-slate-700 block mb-1">Accepted Bursaries &amp; Cheques Info</label>
                    <input
                      type="text"
                      value={cms.bursaryAcceptedInfo || "Kericho County Bursary Fund & NG-CDF bursaries accepted."}
                      onChange={(e) => setCms({ ...cms, bursaryAcceptedInfo: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* 3 Termly Milestones */}
                <div className="space-y-3 pt-2">
                  <span className="font-bold text-slate-800 text-xs block">Termly 3-Milestone Policy Breakdown:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                      <span className="font-bold text-indigo-700 text-[11px] block">Milestone 1 (Reporting)</span>
                      <input
                        type="text"
                        value={cms.feeMilestone1Pct || "50%"}
                        onChange={(e) => setCms({ ...cms, feeMilestone1Pct: e.target.value })}
                        className="w-full font-mono font-bold text-xs border border-slate-200 rounded px-2 py-1 mb-1"
                      />
                      <input
                        type="text"
                        value={cms.feeMilestone1Desc || "Paid upon initial reporting / registration"}
                        onChange={(e) => setCms({ ...cms, feeMilestone1Desc: e.target.value })}
                        className="w-full text-[11px] border border-slate-200 rounded px-2 py-1"
                      />
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                      <span className="font-bold text-indigo-700 text-[11px] block">Milestone 2 (Mid-Term)</span>
                      <input
                        type="text"
                        value={cms.feeMilestone2Pct || "30%"}
                        onChange={(e) => setCms({ ...cms, feeMilestone2Pct: e.target.value })}
                        className="w-full font-mono font-bold text-xs border border-slate-200 rounded px-2 py-1 mb-1"
                      />
                      <input
                        type="text"
                        value={cms.feeMilestone2Desc || "Cleared before sitting continuous assessment tests (CATs)"}
                        onChange={(e) => setCms({ ...cms, feeMilestone2Desc: e.target.value })}
                        className="w-full text-[11px] border border-slate-200 rounded px-2 py-1"
                      />
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                      <span className="font-bold text-indigo-700 text-[11px] block">Milestone 3 (KNEC/CDACC Exams)</span>
                      <input
                        type="text"
                        value={cms.feeMilestone3Pct || "20%"}
                        onChange={(e) => setCms({ ...cms, feeMilestone3Pct: e.target.value })}
                        className="w-full font-mono font-bold text-xs border border-slate-200 rounded px-2 py-1 mb-1"
                      />
                      <input
                        type="text"
                        value={cms.feeMilestone3Desc || "Final clearance before official examination cards issued"}
                        onChange={(e) => setCms({ ...cms, feeMilestone3Desc: e.target.value })}
                        className="w-full text-[11px] border border-slate-200 rounded px-2 py-1"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* General Minimum Requirements */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  General Minimum Entry Criteria
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Diploma Criteria</label>
                    <textarea
                      rows={2}
                      value={cms.reqDiplomaText || "KCSE Mean Grade C- (Minus) or Certificate in relevant field."}
                      onChange={(e) => setCms({ ...cms, reqDiplomaText: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Craft Certificate Criteria</label>
                    <textarea
                      rows={2}
                      value={cms.reqCertificateText || "KCSE Mean Grade D (Plain) or Artisan Certificate."}
                      onChange={(e) => setCms({ ...cms, reqCertificateText: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Artisan &amp; Skills Criteria</label>
                    <textarea
                      rows={2}
                      value={cms.reqArtisanText || "KCSE Mean Grade D- or KCPE certificate."}
                      onChange={(e) => setCms({ ...cms, reqArtisanText: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-SECTION 6: CONTACTS & SOCIAL LINKS */}
          {editorSubTab === "contacts_social" && (
            <div className="space-y-6 max-w-4xl">
              {/* Hotlines & Address */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Phone className="w-4 h-4 text-indigo-600" />
                  <span>Direct Admissions Hotlines &amp; Campus Location</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Admissions Hotline 1 *</label>
                    <input
                      type="text"
                      value={cms.hotline1 || ""}
                      onChange={(e) => setCms({ ...cms, hotline1: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Admissions Hotline 2 *</label>
                    <input
                      type="text"
                      value={cms.hotline2 || ""}
                      onChange={(e) => setCms({ ...cms, hotline2: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Admissions WhatsApp (with country code) *</label>
                    <input
                      type="text"
                      value={cms.whatsappNumber || ""}
                      onChange={(e) => setCms({ ...cms, whatsappNumber: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Admissions Inquiries Email *</label>
                    <input
                      type="email"
                      value={cms.admissionsEmail || ""}
                      onChange={(e) => setCms({ ...cms, admissionsEmail: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-bold text-slate-700 block mb-1">Campus Physical Address *</label>
                    <input
                      type="text"
                      value={cms.campusAddress || ""}
                      onChange={(e) => setCms({ ...cms, campusAddress: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Weekday Hours</label>
                    <input
                      type="text"
                      value={cms.officeHoursWeekday || "8:00 AM – 5:00 PM"}
                      onChange={(e) => setCms({ ...cms, officeHoursWeekday: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Saturday Hours</label>
                    <input
                      type="text"
                      value={cms.officeHoursSaturday || "8:30 AM – 1:00 PM"}
                      onChange={(e) => setCms({ ...cms, officeHoursSaturday: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Social Channels - 6 Channels */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-indigo-600" />
                  <span>College Social Media Channels (Update Anytime)</span>
                </h4>
                <p className="text-xs text-slate-500">
                  Update these URLs to point to official Eastport College profiles as soon as handle verification completes.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Facebook Page URL</label>
                    <input
                      type="url"
                      value={cms.facebookUrl || ""}
                      onChange={(e) => setCms({ ...cms, facebookUrl: e.target.value })}
                      placeholder="https://facebook.com/EastportCollegeKericho"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Twitter / X URL</label>
                    <input
                      type="url"
                      value={cms.twitterUrl || ""}
                      onChange={(e) => setCms({ ...cms, twitterUrl: e.target.value })}
                      placeholder="https://twitter.com/EastportCollege"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Instagram URL</label>
                    <input
                      type="url"
                      value={cms.instagramUrl || ""}
                      onChange={(e) => setCms({ ...cms, instagramUrl: e.target.value })}
                      placeholder="https://instagram.com/EastportCollege"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">LinkedIn Page URL</label>
                    <input
                      type="url"
                      value={cms.linkedinUrl || ""}
                      onChange={(e) => setCms({ ...cms, linkedinUrl: e.target.value })}
                      placeholder="https://linkedin.com/company/eastport-college"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">YouTube Channel URL</label>
                    <input
                      type="url"
                      value={cms.youtubeUrl || ""}
                      onChange={(e) => setCms({ ...cms, youtubeUrl: e.target.value })}
                      placeholder="https://youtube.com/@EastportCollege"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">TikTok Profile URL</label>
                    <input
                      type="url"
                      value={cms.tiktokUrl || ""}
                      onChange={(e) => setCms({ ...cms, tiktokUrl: e.target.value })}
                      placeholder="https://tiktok.com/@eastportcollege"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Footer Attribution */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  Website Footer Attribution
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Powered By Text</label>
                    <input
                      type="text"
                      value={cms.footerPoweredByText || "Powered by Dongle Technologies Limited"}
                      onChange={(e) => setCms({ ...cms, footerPoweredByText: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Powered By URL</label>
                    <input
                      type="url"
                      value={cms.footerPoweredByUrl || "https://dongle-technologies.co.ke"}
                      onChange={(e) => setCms({ ...cms, footerPoweredByUrl: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-indigo-700"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Save Bar */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">
              Changes saved here instantly update the public college portal across all student and visitor devices.
            </span>
            <button
              type="button"
              onClick={handleSaveAll}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl shadow-md transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save &amp; Publish Website Changes</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW B: LIVE RESPONSIVE WEBSITE PREVIEW
          ========================================================================= */}
      {activeMainTab === "preview" && (
        <div className="space-y-4 animate-fadeIn">
          {/* Viewport Control Bar */}
          <div className="bg-slate-900 text-white p-3 rounded-2xl flex items-center justify-between gap-4 flex-wrap shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="text-slate-400">Viewport Simulation:</span>
              <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPreviewViewport("desktop")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewViewport === "desktop"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop (100%)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewViewport("tablet")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewViewport === "tablet"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Tablet className="w-3.5 h-3.5" />
                  <span>Tablet (768px)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewViewport("mobile")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewViewport === "mobile"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile (375px)</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewKey((prev) => prev + 1)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                title="Reload Preview Frame"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem("eastport_view_mode");
                  window.open("#/website", "_blank");
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open in Full Tab</span>
              </button>
            </div>
          </div>

          {/* Interactive Responsive Iframe Container */}
          <div className="bg-slate-100 border border-slate-300 rounded-3xl p-4 sm:p-6 flex justify-center items-start min-h-[750px] overflow-x-auto shadow-inner">
            <div
              className={`transition-all duration-300 bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-300 flex flex-col ${
                previewViewport === "desktop"
                  ? "w-full h-[850px]"
                  : previewViewport === "tablet"
                  ? "w-[768px] h-[850px]"
                  : "w-[385px] h-[780px]"
              }`}
            >
              {/* Simulated Browser Bar */}
              <div className="bg-slate-200 px-4 py-2 border-b border-slate-300 flex items-center justify-between text-xs text-slate-600 font-mono">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </div>
                <div className="bg-white px-3 py-0.5 rounded-md text-[11px] text-slate-700 border border-slate-300 flex items-center gap-1.5 max-w-xs truncate">
                  <Globe className="w-3 h-3 text-indigo-600 shrink-0" />
                  <span>eastportinternationalcollege.ac.ke/#/website</span>
                </div>
                <span className="text-[10px] text-slate-400 font-bold uppercase">
                  {previewViewport}
                </span>
              </div>

              {/* Embedded Site Frame */}
              <iframe
                key={previewKey}
                src="#/website"
                title="Eastport Live Website Preview"
                className="w-full flex-1 border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          PHOTO PRESETS MODAL
          ========================================================================= */}
      {presetModalField && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-indigo-600" />
                <h4 className="font-extrabold text-slate-900 text-sm">
                  Select Curated Campus Photo for: <span className="text-indigo-600">{presetModalField}</span>
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPresetModalField(null)}
                className="w-8 h-8 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 max-h-[65vh]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {COLLEGE_PHOTO_PRESETS.map((preset) => (
                  <div
                    key={preset.id}
                    className="border border-slate-200 rounded-2xl overflow-hidden hover:border-indigo-500 hover:shadow-md transition-all group cursor-pointer bg-white"
                    onClick={() => handleSelectPreset(presetModalField, preset.url)}
                  >
                    <div className="aspect-video w-full relative overflow-hidden bg-slate-900">
                      <img
                        src={preset.url}
                        alt={preset.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = "/photos/home-hero-welcome.jpg";
                        }}
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-950/70 text-white backdrop-blur-xs">
                        {preset.category}
                      </span>
                    </div>
                    <div className="p-3 space-y-1">
                      <h6 className="font-bold text-xs text-slate-900 group-hover:text-indigo-600 transition-colors">
                        {preset.title}
                      </h6>
                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {preset.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setPresetModalField(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                Close Library
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Visual Website CMS & Blog Manager Modal */}
      <WebsiteCmsModal
        isOpen={isModalEditorOpen}
        onClose={() => setIsModalEditorOpen(false)}
        onSaved={(updated) => {
          setCms(updated);
          setPreviewKey((prev) => prev + 1);
        }}
        currentUserName={currentUserName}
      />
    </div>
  );
};
