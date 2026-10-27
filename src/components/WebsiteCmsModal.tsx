import React, { useState, useEffect } from "react";
import {
  X,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Link as LinkIcon,
  Phone,
  MessageCircle,
  MapPin,
  Mail,
  HelpCircle,
  Save,
  Check,
  AlertTriangle,
  FolderOpen,
  ShieldCheck,
  Compass,
  Target,
  Award,
  BookOpen,
  CreditCard,
  Clock,
  Share2,
  FileText
} from "lucide-react";
import {
  WebsiteCmsContent,
  COLLEGE_PHOTO_PRESETS,
  PhotoPreset,
  getWebsiteCmsContent,
  saveWebsiteCmsContent,
  resetWebsiteCmsContent
} from "../services/websiteCmsService";

interface WebsiteCmsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (updated: WebsiteCmsContent) => void;
  currentUserRole?: string;
  currentUserName?: string;
}

export const WebsiteCmsModal: React.FC<WebsiteCmsModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  currentUserName = "Administrator"
}) => {
  const [cms, setCms] = useState<WebsiteCmsContent>(() => getWebsiteCmsContent());
  const [activeTab, setActiveTab] = useState<
    | "hero_photos"
    | "facilities_photos"
    | "homepage_content"
    | "identity_vision"
    | "admissions_fees"
    | "contacts_hours"
  >("hero_photos");
  const [presetPickerTarget, setPresetPickerTarget] = useState<keyof WebsiteCmsContent | null>(null);
  const [urlInputTarget, setUrlInputTarget] = useState<keyof WebsiteCmsContent | null>(null);
  const [customUrl, setCustomUrl] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [saveToastMessage, setSaveToastMessage] = useState("");

  useEffect(() => {
    if (isOpen) {
      setCms(getWebsiteCmsContent());
      setIsSaved(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Handle local file upload (e.g. from laptop/device)
  const handleFileUpload = (field: keyof WebsiteCmsContent, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload a valid image file (JPG, PNG, WebP).");
      return;
    }

    // Read as Data URL
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setCms((prev) => ({
        ...prev,
        [field]: dataUrl
      }));
      setSaveToastMessage(`Photo loaded for preview! Click 'Save & Publish' to push live.`);
      setTimeout(() => setSaveToastMessage(""), 4000);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  // Apply custom URL
  const handleApplyCustomUrl = (field: keyof WebsiteCmsContent) => {
    if (!customUrl.trim()) return;
    setCms((prev) => ({
      ...prev,
      [field]: customUrl.trim()
    }));
    setUrlInputTarget(null);
    setCustomUrl("");
    setSaveToastMessage(`Custom photo URL applied! Click 'Save & Publish' to push live.`);
    setTimeout(() => setSaveToastMessage(""), 4000);
  };

  // Select Preset
  const handleSelectPreset = (preset: PhotoPreset) => {
    if (!presetPickerTarget) return;
    setCms((prev) => ({
      ...prev,
      [presetPickerTarget]: preset.url
    }));
    setPresetPickerTarget(null);
    setSaveToastMessage(`Preset "${preset.title}" selected! Click 'Save & Publish' to push live.`);
    setTimeout(() => setSaveToastMessage(""), 4000);
  };

  // Save to system
  const handleSaveAll = () => {
    const updated = saveWebsiteCmsContent(cms, currentUserName);
    setCms(updated);
    setIsSaved(true);
    setSaveToastMessage("Changes successfully published to the live public website!");
    if (onSaved) onSaved(updated);
    setTimeout(() => {
      setIsSaved(false);
      setSaveToastMessage("");
    }, 4000);
  };

  // Reset to default
  const handleResetDefaults = () => {
    if (confirm("Are you sure you want to restore all website photos, headlines, and contact details back to default?")) {
      const reset = resetWebsiteCmsContent(currentUserName);
      setCms(reset);
      setIsSaved(true);
      setSaveToastMessage("Website content has been reset to factory defaults.");
      if (onSaved) onSaved(reset);
      setTimeout(() => {
        setIsSaved(false);
        setSaveToastMessage("");
      }, 4000);
    }
  };

  const renderPhotoCard = (
    title: string,
    subtitle: string,
    field: keyof WebsiteCmsContent,
    aspectClass = "aspect-video"
  ) => {
    const currentVal = (cms[field] as string) || "";
    const isDataUrl = currentVal.startsWith("data:");

    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between group">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-black text-slate-900">{title}</h4>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-700">
              {isDataUrl ? "Uploaded File" : "Web URL"}
            </span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">{subtitle}</p>

          {/* Photo Preview Container */}
          <div className={`w-full ${aspectClass} rounded-2xl overflow-hidden relative border border-slate-200 bg-slate-100 shadow-inner group/preview`}>
            {currentVal ? (
              <img
                src={currentVal}
                alt={title}
                className="w-full h-full object-cover group-hover/preview:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <ImageIcon className="w-8 h-8 mb-1" />
                <span>No photo loaded</span>
              </div>
            )}

            {/* Luminous overlay simulator indicator */}
            <div className="absolute inset-0 bg-gradient-to-r from-white/80 via-white/60 to-transparent pointer-events-none flex items-start p-3">
              <span className="text-[9px] font-mono font-bold bg-white/90 backdrop-blur-xs text-slate-800 px-2 py-0.5 rounded shadow-2xs">
                Website Live Preview
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="grid grid-cols-2 gap-2">
            {/* File upload from computer */}
            <label className="py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-center border border-indigo-200">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(field, e)}
                className="hidden"
              />
            </label>

            {/* Choose from College Library Presets */}
            <button
              type="button"
              onClick={() => setPresetPickerTarget(field)}
              className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-center"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Pick Preset</span>
            </button>
          </div>

          {/* Paste URL Option */}
          {urlInputTarget === field ? (
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-[10px] font-bold text-slate-600 block uppercase">Enter Image Web URL:</span>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => handleApplyCustomUrl(field)}
                  className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700"
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUrlInputTarget(null);
                    setCustomUrl("");
                  }}
                  className="p-1.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setUrlInputTarget(field);
                setCustomUrl(currentVal.startsWith("data:") ? "" : currentVal);
              }}
              className="w-full py-1.5 text-[11px] text-slate-500 hover:text-indigo-600 flex items-center justify-center gap-1 cursor-pointer font-medium"
            >
              <LinkIcon className="w-3 h-3" />
              <span>Paste Image Web URL</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fadeIn cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-5xl w-full text-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] border border-slate-200 cursor-default"
      >
        {/* Header */}
        <div className="p-4 sm:p-6 bg-slate-50 text-slate-900 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-mono font-black text-amber-800 bg-amber-50 border border-amber-300 px-2.5 py-0.5 rounded-full">
                Website Administration CMS
              </span>
              <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                Live Public Visual Editor
              </span>
              <span className="text-[10px] font-mono font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-indigo-600" />
                <span>Authorized Executive Administration</span>
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-950 font-serif">
              Eastport Website Content &amp; Photo Manager
            </h3>
            <p className="text-xs text-slate-600">
              Upload photos from your computer, change page hero banners, update intake announcements, and manage contact hotlines.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveAll}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
            >
              {isSaved ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
              <span>{isSaved ? "Published Live!" : "Save & Publish"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Feedback Toast Alert */}
        {saveToastMessage && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 text-xs text-emerald-900 font-bold flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{saveToastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveToastMessage("")}
              className="text-emerald-700 hover:text-emerald-950 font-mono text-xs"
            >
              &times;
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-3 bg-white border-b border-slate-200 flex items-center gap-2 overflow-x-auto scrollbar-thin touch-pan-x">
          <button
            type="button"
            onClick={() => setActiveTab("hero_photos")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "hero_photos"
                ? "bg-indigo-600 text-white shadow-2xs font-black"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>1. Hero Banners (5)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("facilities_photos")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "facilities_photos"
                ? "bg-indigo-600 text-white shadow-2xs font-black"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>2. Practical Labs (3)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("homepage_content")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "homepage_content"
                ? "bg-indigo-600 text-white shadow-2xs font-black"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>3. Home Copy &amp; Stats</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("identity_vision")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "identity_vision"
                ? "bg-indigo-600 text-white shadow-2xs font-black"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>4. Vision, Mission &amp; About</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("admissions_fees")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "admissions_fees"
                ? "bg-indigo-600 text-white shadow-2xs font-black"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>5. Admissions &amp; Fees</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("contacts_hours")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "contacts_hours"
                ? "bg-indigo-600 text-white shadow-2xs font-black"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>6. Hotlines &amp; Hours</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: 5 PAGE HERO BANNERS */}
          {activeTab === "hero_photos" && (
            <div className="space-y-6 animate-fadeIn">
              <div className="bg-indigo-50/60 border border-indigo-200 p-4 rounded-2xl text-xs text-indigo-950 flex items-start gap-2.5">
                <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  These 5 high-resolution photos power the top Hero Banners across all 5 primary pages of Eastport College. You can upload a photo directly from your laptop or select from our curated college collection.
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

          {/* TAB 2: CAMPUS & FACILITY PHOTOS */}
          {activeTab === "facilities_photos" && (
            <div className="space-y-6 animate-fadeIn">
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

          {/* TAB 3: HOMEPAGE COPY & STATS */}
          {activeTab === "homepage_content" && (
            <div className="space-y-6 animate-fadeIn max-w-4xl">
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
                      value={cms.intakeBadgeText}
                      onChange={(e) => setCms({ ...cms, intakeBadgeText: e.target.value })}
                      placeholder="e.g. NOW ENROLLING: JANUARY 2027 INTAKE"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Main Homepage Headline *
                    </label>
                    <input
                      type="text"
                      value={cms.heroHeadline}
                      onChange={(e) => setCms({ ...cms, heroHeadline: e.target.value })}
                      placeholder="e.g. Empowering Careers through Practical Skills & Innovation."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-serif font-black focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Hero Subtitle Introduction *
                    </label>
                    <textarea
                      rows={3}
                      value={cms.heroSubtitle}
                      onChange={(e) => setCms({ ...cms, heroSubtitle: e.target.value })}
                      placeholder="Institutional introduction..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Quick Institutional Stats */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-indigo-600" />
                  <span>Homepage Quick Highlight Metrics</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Certification Rate
                    </label>
                    <input
                      type="text"
                      value={cms.statCertificationRate || "100%"}
                      onChange={(e) => setCms({ ...cms, statCertificationRate: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-black text-emerald-700 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Attachment Placement
                    </label>
                    <input
                      type="text"
                      value={cms.statAttachmentPlacementRate || "98%"}
                      onChange={(e) => setCms({ ...cms, statAttachmentPlacementRate: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-black text-indigo-700 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Faculties Count
                    </label>
                    <input
                      type="text"
                      value={cms.statFacultiesCount || "11"}
                      onChange={(e) => setCms({ ...cms, statFacultiesCount: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-black text-amber-700 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Approved Courses Badge
                    </label>
                    <input
                      type="text"
                      value={cms.statCoursesCount || "253+"}
                      onChange={(e) => setCms({ ...cms, statCoursesCount: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-black text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: IDENTITY, VISION & MISSION */}
          {activeTab === "identity_vision" && (
            <div className="space-y-6 animate-fadeIn max-w-4xl">
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Compass className="w-4 h-4 text-indigo-600" />
                  <span>Strategic Direction &amp; Philosophy</span>
                </h4>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Our Vision Statement *</span>
                    </label>
                    <textarea
                      rows={2}
                      value={cms.visionText}
                      onChange={(e) => setCms({ ...cms, visionText: e.target.value })}
                      placeholder="To be the leading tertiary centre of excellence..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Our Mission Statement *</span>
                    </label>
                    <textarea
                      rows={2}
                      value={cms.missionText}
                      onChange={(e) => setCms({ ...cms, missionText: e.target.value })}
                      placeholder="To deliver market-responsive, hands-on competencies..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-600" />
                      <span>Core Values (Integrity, Innovation, Competence, Inclusivity) *</span>
                    </label>
                    <textarea
                      rows={2}
                      value={cms.coreValuesText}
                      onChange={(e) => setCms({ ...cms, coreValuesText: e.target.value })}
                      placeholder="Integrity & Discipline, Innovation, Practical Competence, Inclusivity..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Campus Profile: Heritage &amp; Mandate Narrative
                    </label>
                    <textarea
                      rows={3}
                      value={cms.campusProfileIntro}
                      onChange={(e) => setCms({ ...cms, campusProfileIntro: e.target.value })}
                      placeholder="Eastport International Training College (EITC) was founded on the conviction..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Statutory Accreditations &amp; Examining Bodies Description
                    </label>
                    <textarea
                      rows={2}
                      value={cms.accreditationMandateText}
                      onChange={(e) => setCms({ ...cms, accreditationMandateText: e.target.value })}
                      placeholder="As an official KNEC Examination Centre (Centre No. 518112) and CDACC Assessment Centre (Centre No. 0350007)..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Directorate Commitment Message
                    </label>
                    <textarea
                      rows={2}
                      value={cms.directorMessage}
                      onChange={(e) => setCms({ ...cms, directorMessage: e.target.value })}
                      placeholder="At Eastport College, our curriculum is shaped around what industry leaders demand..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ADMISSIONS & FEES POLICY */}
          {activeTab === "admissions_fees" && (
            <div className="space-y-6 animate-fadeIn max-w-4xl">
              {/* 4-Step Roadmap */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span>Admissions 4-Step Student Journey</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2">
                    <span className="font-mono font-bold text-indigo-600 block text-[11px]">Step 01</span>
                    <input
                      type="text"
                      value={cms.admissionStep1Title || "Select Qualification"}
                      onChange={(e) => setCms({ ...cms, admissionStep1Title: e.target.value })}
                      className="w-full font-bold text-slate-900 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                    />
                    <textarea
                      rows={2}
                      value={cms.admissionStep1Desc || "Review our approved courses and verify the minimum KCSE entry grades."}
                      onChange={(e) => setCms({ ...cms, admissionStep1Desc: e.target.value })}
                      className="w-full text-slate-600 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2">
                    <span className="font-mono font-bold text-indigo-600 block text-[11px]">Step 02</span>
                    <input
                      type="text"
                      value={cms.admissionStep2Title || "Complete Application"}
                      onChange={(e) => setCms({ ...cms, admissionStep2Title: e.target.value })}
                      className="w-full font-bold text-slate-900 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                    />
                    <textarea
                      rows={2}
                      value={cms.admissionStep2Desc || "Submit the online application form with your KCSE index number and contacts."}
                      onChange={(e) => setCms({ ...cms, admissionStep2Desc: e.target.value })}
                      className="w-full text-slate-600 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2">
                    <span className="font-mono font-bold text-indigo-600 block text-[11px]">Step 03</span>
                    <input
                      type="text"
                      value={cms.admissionStep3Title || "Official Letter"}
                      onChange={(e) => setCms({ ...cms, admissionStep3Title: e.target.value })}
                      className="w-full font-bold text-slate-900 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                    />
                    <textarea
                      rows={2}
                      value={cms.admissionStep3Desc || "Receive your admission slip and tracking reference code with itemized fee schedules."}
                      onChange={(e) => setCms({ ...cms, admissionStep3Desc: e.target.value })}
                      className="w-full text-slate-600 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2">
                    <span className="font-mono font-bold text-indigo-600 block text-[11px]">Step 04</span>
                    <input
                      type="text"
                      value={cms.admissionStep4Title || "Campus Orientation"}
                      onChange={(e) => setCms({ ...cms, admissionStep4Title: e.target.value })}
                      className="w-full font-bold text-slate-900 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                    />
                    <textarea
                      rows={2}
                      value={cms.admissionStep4Desc || "Report to Chai Plaza 2nd Floor in Kericho CBD for orientation and ID issuance."}
                      onChange={(e) => setCms({ ...cms, admissionStep4Desc: e.target.value })}
                      className="w-full text-slate-600 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500"
                    />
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

              {/* Fees Policy & Paybill */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span>College M-Pesa Paybill &amp; Termly Milestones</span>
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
                  <span className="font-bold text-slate-800 text-xs block">Termly 3-Milestone Breakdown:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">Milestone 1</span>
                        <input
                          type="text"
                          value={cms.feeMilestone1Pct || "50%"}
                          onChange={(e) => setCms({ ...cms, feeMilestone1Pct: e.target.value })}
                          className="w-12 text-right font-mono font-bold text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded border border-indigo-200 text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={cms.feeMilestone1Title || "Reporting & Registration"}
                        onChange={(e) => setCms({ ...cms, feeMilestone1Title: e.target.value })}
                        className="w-full font-medium text-slate-700 text-[11px] border border-slate-200 rounded p-1"
                      />
                      <input
                        type="text"
                        value={cms.feeMilestone1Desc || "Paid upon reporting for the new academic term"}
                        onChange={(e) => setCms({ ...cms, feeMilestone1Desc: e.target.value })}
                        className="w-full text-slate-500 text-[10px] border border-slate-200 rounded p-1"
                      />
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">Milestone 2</span>
                        <input
                          type="text"
                          value={cms.feeMilestone2Pct || "30%"}
                          onChange={(e) => setCms({ ...cms, feeMilestone2Pct: e.target.value })}
                          className="w-12 text-right font-mono font-bold text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded border border-indigo-200 text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={cms.feeMilestone2Title || "Mid-Term Assessments"}
                        onChange={(e) => setCms({ ...cms, feeMilestone2Title: e.target.value })}
                        className="w-full font-medium text-slate-700 text-[11px] border border-slate-200 rounded p-1"
                      />
                      <input
                        type="text"
                        value={cms.feeMilestone2Desc || "Paid prior to continuous assessment tests (CATs)"}
                        onChange={(e) => setCms({ ...cms, feeMilestone2Desc: e.target.value })}
                        className="w-full text-slate-500 text-[10px] border border-slate-200 rounded p-1"
                      />
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">Milestone 3</span>
                        <input
                          type="text"
                          value={cms.feeMilestone3Pct || "20%"}
                          onChange={(e) => setCms({ ...cms, feeMilestone3Pct: e.target.value })}
                          className="w-12 text-right font-mono font-bold text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded border border-indigo-200 text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={cms.feeMilestone3Title || "Final Examination Clearance"}
                        onChange={(e) => setCms({ ...cms, feeMilestone3Title: e.target.value })}
                        className="w-full font-medium text-slate-700 text-[11px] border border-slate-200 rounded p-1"
                      />
                      <input
                        type="text"
                        value={cms.feeMilestone3Desc || "Paid before issuance of KNEC / CDACC exam card"}
                        onChange={(e) => setCms({ ...cms, feeMilestone3Desc: e.target.value })}
                        className="w-full text-slate-500 text-[10px] border border-slate-200 rounded p-1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: CONTACTS, OFFICE HOURS & SOCIAL */}
          {activeTab === "contacts_hours" && (
            <div className="space-y-6 animate-fadeIn max-w-4xl">
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-600" />
                  <span>Admissions Hotlines &amp; Location Details</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Admissions Line 1 *
                    </label>
                    <input
                      type="tel"
                      value={cms.hotline1}
                      onChange={(e) => setCms({ ...cms, hotline1: e.target.value })}
                      placeholder="0757 478 077"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Admissions Line 2 *
                    </label>
                    <input
                      type="tel"
                      value={cms.hotline2}
                      onChange={(e) => setCms({ ...cms, hotline2: e.target.value })}
                      placeholder="0787 185 959"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      WhatsApp Admissions Number (e.g. 254...)
                    </label>
                    <input
                      type="tel"
                      value={cms.whatsappNumber}
                      onChange={(e) => setCms({ ...cms, whatsappNumber: e.target.value })}
                      placeholder="254757478077"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Admissions Email Address
                    </label>
                    <input
                      type="email"
                      value={cms.admissionsEmail}
                      onChange={(e) => setCms({ ...cms, admissionsEmail: e.target.value })}
                      placeholder="admissions@eastportinternationalcollege.ac.ke"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-bold text-slate-700 block mb-1">
                      Campus Physical Address
                    </label>
                    <input
                      type="text"
                      value={cms.campusAddress}
                      onChange={(e) => setCms({ ...cms, campusAddress: e.target.value })}
                      placeholder="Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Working & Enrolment Hours */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>Enrolment &amp; Office Hours</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Monday &ndash; Friday Hours
                    </label>
                    <input
                      type="text"
                      value={cms.officeHoursWeekday || "8:00 AM – 5:00 PM"}
                      onChange={(e) => setCms({ ...cms, officeHoursWeekday: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Saturday Hours
                    </label>
                    <input
                      type="text"
                      value={cms.officeHoursSaturday || "8:30 AM – 1:00 PM"}
                      onChange={(e) => setCms({ ...cms, officeHoursSaturday: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Social Media Links */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-blue-600" />
                  <span>Social Media URLs</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Facebook URL</label>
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
                      placeholder="https://instagram.com/eastportcollege"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">LinkedIn URL</label>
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

              {/* Website Footer & Attribution */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <span>Website Footer &amp; Infrastructure Attribution</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Footer Powered By Text *
                    </label>
                    <input
                      type="text"
                      value={cms.footerPoweredByText || "Powered by Dongle Technologies Limited"}
                      onChange={(e) => setCms({ ...cms, footerPoweredByText: e.target.value })}
                      placeholder="Powered by Dongle Technologies Limited"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Powered By Website Link *
                    </label>
                    <input
                      type="url"
                      value={cms.footerPoweredByUrl || "https://dongle-technologies.co.ke"}
                      onChange={(e) => setCms({ ...cms, footerPoweredByUrl: e.target.value })}
                      placeholder="https://dongle-technologies.co.ke"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
              <span>Reset All to Defaults</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl font-bold cursor-pointer transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl shadow-xs cursor-pointer transition-all flex items-center gap-2 active:scale-95"
            >
              <Check className="w-4 h-4 text-emerald-300" />
              <span>Save &amp; Publish Changes</span>
            </button>
          </div>
        </div>
      </div>

      {/* Preset Photo Picker Sub-Modal */}
      {presetPickerTarget && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-4xl w-full text-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-slate-200">
            <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h4 className="text-base font-black text-slate-900">Select from Eastport College Photo Gallery</h4>
                <p className="text-xs text-slate-500">Pick a professional high-resolution photo for this slot</p>
              </div>
              <button
                type="button"
                onClick={() => setPresetPickerTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {COLLEGE_PHOTO_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className="bg-white border border-slate-200 hover:border-indigo-500 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div className="h-36 overflow-hidden relative">
                    <img
                      src={preset.url}
                      alt={preset.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-2 left-2 bg-white/95 text-slate-900 text-[9px] font-mono font-bold px-2 py-0.5 rounded shadow-xs">
                      {preset.category}
                    </span>
                  </div>
                  <div className="p-3 space-y-1">
                    <h5 className="text-xs font-black text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {preset.title}
                    </h5>
                    <p className="text-[11px] text-slate-500 line-clamp-2">
                      {preset.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setPresetPickerTarget(null)}
                className="px-4 py-2 bg-white text-slate-700 font-bold text-xs rounded-xl border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
