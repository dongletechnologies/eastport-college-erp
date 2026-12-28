import React, { useState, useMemo, useEffect } from "react";
import { paginateItems, PaginationBar } from "./PaginationBar";
import {
  GraduationCap,
  Plus,
  Search,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  MapPin,
  Users,
  Award,
  Edit3,
  Trash2,
  Megaphone,
  Layers,
  List,
  X,
  Check,
  Sparkles,
  ShieldCheck,
  UserPlus,
  Globe
} from "lucide-react";
import {
  Student,
  AlumniRecord,
  GraduationPosting,
  GraduationPostingStatus,
  GraduationListEntry,
  GraduationListEntryStatus,
  StudentStatus
} from "../types";
import {
  AlumniService,
  resolveStudentCourseName
} from "../services/alumniService";

interface GraduationPostingAndListSectionProps {
  mode: "graduation_list" | "graduation_postings";
  onSwitchMode: (mode: "graduation_list" | "graduation_postings") => void;
  role: string;
  currentUser: any;
  students: Student[];
  canManageGraduation: boolean;
  isStudentOrParent: boolean;
  schoolName: string;
  onSyncExternal?: () => void;
  onUpdateStudents?: (students: Student[]) => void;
  onPostAnnouncement?: (title: string, content: string, targetAudience: string) => void;
  logAction?: (action: string, details: string) => void;
}

const AWARD_LEVELS: AlumniRecord["awardLevel"][] = [
  "Diploma",
  "Craft Certificate",
  "Artisan",
  "Higher Diploma",
  "Professional (KASNEB/CDACC)",
  "Short Course"
];

const CLASSIFICATIONS = [
  "Distinction",
  "Credit",
  "Pass",
  "Merit",
  "Competent (CDACC)"
];

const GOWN_SIZES: NonNullable<GraduationListEntry["gownSize"]>[] = ["S", "M", "L", "XL", "XXL"];

export default function GraduationPostingAndListSection({
  mode,
  onSwitchMode,
  role,
  currentUser,
  students,
  canManageGraduation,
  isStudentOrParent,
  schoolName,
  onSyncExternal,
  onUpdateStudents,
  onPostAnnouncement,
  logAction
}: GraduationPostingAndListSectionProps) {
  const [postings, setPostings] = useState<GraduationPosting[]>(() =>
    AlumniService.getGraduationPostings()
  );
  const [allEntries, setAllEntries] = useState<GraduationListEntry[]>(() =>
    AlumniService.getGraduationListEntries()
  );

  // Sync automatically if server realtime push updates graduation stores
  useEffect(() => {
    const handleSync = () => {
      setPostings(AlumniService.getGraduationPostings());
      setAllEntries(AlumniService.getGraduationListEntries());
    };
    window.addEventListener("eastport_graduation_synced", handleSync);
    return () => window.removeEventListener("eastport_graduation_synced", handleSync);
  }, []);

  // Visible postings (Students/Parents see only published/conferred postings)
  const visiblePostings = useMemo(() => {
    const sorted = [...postings].sort((a, b) =>
      (b.graduationDate || "").localeCompare(a.graduationDate || "")
    );
    if (isStudentOrParent) {
      return sorted.filter(p => p.status !== "Draft");
    }
    return sorted;
  }, [postings, isStudentOrParent]);

  const [selectedPostingId, setSelectedPostingId] = useState<string>(() => {
    const initial = AlumniService.getGraduationPostings();
    return initial[0]?.id || "";
  });

  useEffect(() => {
    if (!selectedPostingId && visiblePostings.length > 0) {
      setSelectedPostingId(visiblePostings[0].id);
    } else if (selectedPostingId && visiblePostings.length > 0 && !visiblePostings.some(p => p.id === selectedPostingId)) {
      setSelectedPostingId(visiblePostings[0].id);
    }
  }, [visiblePostings, selectedPostingId]);

  const activePosting = useMemo(
    () => visiblePostings.find(p => p.id === selectedPostingId) || null,
    [visiblePostings, selectedPostingId]
  );

  // Live student balance lookup map
  const liveStudentMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach(s => {
      if (!s) return;
      map.set(s.id, s);
      if (s.admissionNo) map.set(s.admissionNo.toLowerCase(), s);
    });
    return map;
  }, [students]);

  const getLiveBalance = (entry: GraduationListEntry): number => {
    const st = liveStudentMap.get(entry.studentId) || liveStudentMap.get((entry.admissionNo || "").toLowerCase());
    return st && typeof st.balance === "number" ? st.balance : entry.feeBalanceSnapshot;
  };

  // Feedback banner
  const [bannerMessage, setBannerMessage] = useState<{ type: "success" | "info" | "warning"; text: string } | null>(null);
  const showBanner = (type: "success" | "info" | "warning", text: string) => {
    setBannerMessage({ type, text });
    setTimeout(() => setBannerMessage(null), 6000);
  };

  // Filters for Graduation List
  const [listSearch, setListSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [awardFilter, setAwardFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [feeFilter, setFeeFilter] = useState<"All" | "Cleared" | "Balance">("All");
  const [viewMode, setViewMode] = useState<"table" | "grouped">("grouped");
  const [gradListPage, setGradListPage] = useState<number>(1);
  const [gradListPageSize, setGradListPageSize] = useState<number>(25);
  const [showCeremonyDetailsStrip, setShowCeremonyDetailsStrip] = useState<boolean>(false);

  useEffect(() => {
    setGradListPage(1);
  }, [listSearch, courseFilter, awardFilter, statusFilter, feeFilter, selectedPostingId, viewMode]);

  // Posting Modal (Create / Edit)
  const [postingModalOpen, setPostingModalOpen] = useState(false);
  const [editingPostingId, setEditingPostingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formYear, setFormYear] = useState<number>(2026);
  const [formDate, setFormDate] = useState("2026-12-11");
  const [formVenue, setFormVenue] = useState("Kericho Primary Grounds");
  const [formTheme, setFormTheme] = useState("Empowering Technical Excellence & Innovation");
  const [formChiefGuest, setFormChiefGuest] = useState("Director General, TVETA Kenya");
  const [formClearanceDeadline, setFormClearanceDeadline] = useState("2026-12-09");
  const [formRehearsalDate, setFormRehearsalDate] = useState("2026-12-10");
  const [formGownDates, setFormGownDates] = useState("2026-12-08 to 2026-12-10");
  const [formGradFee, setFormGradFee] = useState<number>(3500);
  const [formStatus, setFormStatus] = useState<GraduationPostingStatus>("Provisional List Open");
  const [formPublishToWebsite, setFormPublishToWebsite] = useState<boolean>(true);
  const [formPublicListScope, setFormPublicListScope] = useState<"approved_only" | "provisional_and_approved">("provisional_and_approved");
  const [formInstructions, setFormInstructions] = useState(
    "Congratulations to the inaugural Eastport International Training College Graduating Class of 2026! Join us for our 1st Annual Graduation & Valedictory Ceremony at Kericho Primary Grounds on Friday, 11 December 2026 at 08:30 AM."
  );

  // Post Students to List Modal
  const [pickerModalOpen, setPickerModalOpen] = useState(false);
  const [pickerPostingId, setPickerPostingId] = useState("");
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerCourseFilter, setPickerCourseFilter] = useState("All");
  const [pickerFeeFilter, setPickerFeeFilter] = useState<"All" | "Cleared" | "Balance">("All");
  const [pickerSelectedIds, setPickerSelectedIds] = useState<string[]>([]);
  const [pickerAwardOverride, setPickerAwardOverride] = useState<AlumniRecord["awardLevel"] | "AUTO">("AUTO");
  const [pickerClassification, setPickerClassification] = useState("Credit");
  const [pickerListStatus, setPickerListStatus] = useState<GraduationListEntryStatus>("Provisional");
  const [pickerGownSize, setPickerGownSize] = useState<NonNullable<GraduationListEntry["gownSize"]>>("M");

  // Edit Single Graduand Entry Modal
  const [editingEntry, setEditingEntry] = useState<GraduationListEntry | null>(null);
  const [editAdmissionNo, setEditAdmissionNo] = useState("");
  const [editCourseName, setEditCourseName] = useState("");
  const [editAward, setEditAward] = useState<AlumniRecord["awardLevel"]>("Diploma");
  const [editClassification, setEditClassification] = useState("Credit");
  const [editStatus, setEditStatus] = useState<GraduationListEntryStatus>("Provisional");
  const [editGownSize, setEditGownSize] = useState<NonNullable<GraduationListEntry["gownSize"]>>("M");
  const [editRemarks, setEditRemarks] = useState("");

  // Confer Confirmation Modal
  const [conferModalOpen, setConferModalOpen] = useState(false);

  const actorName = currentUser?.fullName || role || "Academic Registrar";

  // Entries for currently selected posting
  const postingEntries = useMemo(() => {
    if (!activePosting) return [];
    return allEntries.filter(e => e.postingId === activePosting.id);
  }, [allEntries, activePosting]);

  // Unique courses in active graduation list
  const listedCourses = useMemo(() => {
    const set = new Set<string>();
    postingEntries.forEach(e => {
      if (e.courseName) set.add(e.courseName);
    });
    return Array.from(set).sort();
  }, [postingEntries]);

  // Filtered Graduation List entries
  const filteredEntries = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return postingEntries
      .filter(e => {
        const liveBal = getLiveBalance(e);
        const matchSearch =
          !q ||
          (e.fullName || "").toLowerCase().includes(q) ||
          (e.admissionNo || "").toLowerCase().includes(q) ||
          (e.courseName || "").toLowerCase().includes(q) ||
          (e.phone || "").toLowerCase().includes(q);
        const matchCourse = courseFilter === "All" || e.courseName === courseFilter;
        const matchAward = awardFilter === "All" || e.awardLevel === awardFilter;
        const matchStatus = statusFilter === "All" || e.listStatus === statusFilter;
        const matchFee =
          feeFilter === "All" ||
          (feeFilter === "Cleared" && liveBal <= 0) ||
          (feeFilter === "Balance" && liveBal > 0);
        return matchSearch && matchCourse && matchAward && matchStatus && matchFee;
      })
      .sort((a, b) => (a.courseName || "").localeCompare(b.courseName || "") || a.fullName.localeCompare(b.fullName));
  }, [postingEntries, listSearch, courseFilter, awardFilter, statusFilter, feeFilter, liveStudentMap]);

  // Grouped entries for Official Booklet View
  const groupedEntries = useMemo(() => {
    const map = new Map<string, GraduationListEntry[]>();
    filteredEntries.forEach(e => {
      const key = e.courseName || "General Program";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(e);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredEntries]);

  // Posting KPI counts
  const listMetrics = useMemo(() => {
    const total = postingEntries.length;
    const approved = postingEntries.filter(e => e.listStatus === "Cleared & Approved").length;
    const provisional = postingEntries.filter(e => e.listStatus === "Provisional").length;
    const deferred = postingEntries.filter(e => e.listStatus === "Deferred").length;
    const conferred = postingEntries.filter(e => e.listStatus === "Conferred").length;
    const feeCleared = postingEntries.filter(e => getLiveBalance(e) <= 0).length;
    return { total, approved, provisional, deferred, conferred, feeCleared };
  }, [postingEntries, liveStudentMap]);

  // Current student's own graduation status (when logged in as Student/Parent)
  const myGraduationEntry = useMemo(() => {
    if (!isStudentOrParent || !currentUser || !activePosting) return null;
    const myAdm = String(currentUser.admissionNo || "").trim().toLowerCase();
    const myId = String(currentUser.studentId || currentUser.id || "").trim();
    const myName = String(currentUser.fullName || "").trim().toLowerCase();
    return (
      postingEntries.find(
        e =>
          (myAdm && e.admissionNo?.toLowerCase() === myAdm) ||
          (myId && e.studentId === myId) ||
          (myName && e.fullName?.toLowerCase() === myName)
      ) || null
    );
  }, [isStudentOrParent, currentUser, activePosting, postingEntries]);

  // Student Picker computed lists
  const pickerCourseOptions = useMemo(() => {
    const set = new Set<string>();
    students.forEach(s => {
      const c = resolveStudentCourseName(s);
      if (c) set.add(c);
    });
    return Array.from(set).sort();
  }, [students]);

  const pickerAlreadyListedIds = useMemo(() => {
    const targetId = pickerPostingId || selectedPostingId;
    const list = allEntries.filter(e => e.postingId === targetId);
    return new Set(list.map(e => e.studentId));
  }, [allEntries, pickerPostingId, selectedPostingId]);

  const pickerFilteredStudents = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return students
      .filter(s => {
        if (!s || !s.id) return false;
        const course = resolveStudentCourseName(s);
        const bal = typeof s.balance === "number" ? s.balance : 0;
        const matchSearch =
          !q ||
          (s.fullName || "").toLowerCase().includes(q) ||
          (s.admissionNo || "").toLowerCase().includes(q) ||
          course.toLowerCase().includes(q);
        const matchCourse = pickerCourseFilter === "All" || course === pickerCourseFilter;
        const matchFee =
          pickerFeeFilter === "All" ||
          (pickerFeeFilter === "Cleared" && bal <= 0) ||
          (pickerFeeFilter === "Balance" && bal > 0);
        return matchSearch && matchCourse && matchFee;
      })
      .sort((a, b) => (a.admissionNo || "").localeCompare(b.admissionNo || ""));
  }, [students, pickerSearch, pickerCourseFilter, pickerFeeFilter]);

  // Handlers
  const openCreatePostingModal = () => {
    const year = new Date().getFullYear();
    setEditingPostingId(null);
    setFormTitle(`1st Annual Graduation & Valedictory Ceremony - Class of ${year}`);
    setFormYear(year);
    setFormDate(`${year}-12-11`);
    setFormVenue("Kericho Primary Grounds");
    setFormTheme("Empowering Technical Excellence & Career Readiness");
    setFormChiefGuest("Director General, TVETA Kenya");
    setFormClearanceDeadline(`${year}-12-09`);
    setFormRehearsalDate(`${year}-12-10`);
    setFormGownDates(`${year}-12-08 to ${year}-12-10`);
    setFormGradFee(3500);
    setFormStatus("Provisional List Open");
    setFormPublishToWebsite(true);
    setFormPublicListScope("provisional_and_approved");
    setFormInstructions(
      "Congratulations to the inaugural Eastport International Training College Graduating Class of 2026! Join us for our 1st Annual Graduation & Valedictory Ceremony at Kericho Primary Grounds on Friday, 11 December 2026 at 08:30 AM."
    );
    setPostingModalOpen(true);
  };

  const openEditPostingModal = (p: GraduationPosting) => {
    setEditingPostingId(p.id);
    setFormTitle(p.title);
    setFormYear(p.graduationYear);
    setFormDate(p.graduationDate);
    setFormVenue(p.venue);
    setFormTheme(p.theme || "");
    setFormChiefGuest(p.chiefGuest || "");
    setFormClearanceDeadline(p.clearanceDeadline || "");
    setFormRehearsalDate(p.rehearsalDate || "");
    setFormGownDates(p.gownCollectionDates || "");
    setFormGradFee(p.graduationFeeKes ?? 3500);
    setFormStatus(p.status);
    setFormPublishToWebsite(
      p.publishToWebsite !== undefined
        ? Boolean(p.publishToWebsite)
        : p.status === "Final List Published" || p.status === "Conferred"
    );
    setFormPublicListScope(
      p.publicListScope || (p.status === "Provisional List Open" ? "provisional_and_approved" : "approved_only")
    );
    setFormInstructions(p.noticeInstructions || "");
    setPostingModalOpen(true);
  };

  const handleSavePosting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const nowIso = new Date().toISOString();
    const existing = editingPostingId ? postings.find(p => p.id === editingPostingId) : null;
    const id = editingPostingId || `GRAD-POST-${formYear}-${Date.now().toString().slice(-5)}`;
    const record: GraduationPosting = {
      id,
      title: formTitle.trim(),
      graduationYear: Number(formYear) || new Date().getFullYear(),
      graduationDate: formDate,
      venue: formVenue.trim(),
      theme: formTheme.trim(),
      chiefGuest: formChiefGuest.trim(),
      clearanceDeadline: formClearanceDeadline,
      rehearsalDate: formRehearsalDate,
      gownCollectionDates: formGownDates.trim(),
      graduationFeeKes: Number(formGradFee) || 0,
      noticeInstructions: formInstructions.trim(),
      status: formStatus,
      publishToWebsite: formStatus !== "Draft" && formPublishToWebsite,
      publicListScope: formPublicListScope,
      postedBy: existing?.postedBy || actorName,
      publishedAt: existing?.publishedAt,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso
    };

    const updated = AlumniService.saveGraduationPosting(record);
    setPostings(updated);
    setSelectedPostingId(record.id);
    setPostingModalOpen(false);
    logAction?.(
      editingPostingId ? "Graduation Posting Updated" : "Graduation Posting Created",
      `${record.title} (${record.status}, Website: ${record.publishToWebsite ? "Published" : "Internal"}) scheduled for ${record.graduationDate}`
    );
    showBanner(
      "success",
      record.publishToWebsite
        ? `Graduation posting "${record.title}" saved and published directly to the live college website!`
        : `Graduation posting "${record.title}" saved successfully.`
    );
  };

  const handleTogglePostingWebsite = (p: GraduationPosting) => {
    const currentlyLive =
      p.status !== "Draft" &&
      (p.publishToWebsite === true ||
        (p.publishToWebsite !== false && (p.status === "Final List Published" || p.status === "Conferred")));
    const nextLive = !currentlyLive;
    const nextStatus: GraduationPostingStatus =
      nextLive && p.status === "Draft" ? "Provisional List Open" : p.status;
    const nextScope =
      p.publicListScope || (nextStatus === "Provisional List Open" ? "provisional_and_approved" : "approved_only");

    const updated = AlumniService.saveGraduationPosting({
      ...p,
      status: nextStatus,
      publishToWebsite: nextLive,
      publicListScope: nextScope
    });
    setPostings(updated);
    logAction?.(
      nextLive ? "Graduation List Published to Website" : "Graduation List Unpublished from Website",
      `${p.title} (${nextLive ? "Live on public website" : "Hidden from public website"})`
    );
    showBanner(
      "success",
      nextLive
        ? `"${p.title}" Graduation List is now LIVE and searchable on eastportinternationalcollege.ac.ke!`
        : `"${p.title}" Graduation List removed from the public website.`
    );
  };

  const handleUpdatePostingStatus = (p: GraduationPosting, nextStatus: GraduationPostingStatus) => {
    const updated = AlumniService.saveGraduationPosting({ ...p, status: nextStatus });
    setPostings(updated);
    logAction?.("Graduation Posting Status Changed", `${p.title} marked as '${nextStatus}'`);
    showBanner("success", `"${p.title}" status updated to ${nextStatus}.`);
  };

  const handleBroadcastPostingNotice = (p: GraduationPosting) => {
    const count = allEntries.filter(e => e.postingId === p.id).length;
    const title = `GRADUATION NOTICE: ${p.title}`;
    const body =
      `Date: ${p.graduationDate} | Venue: ${p.venue}. ` +
      (p.clearanceDeadline ? `Clearance Deadline: ${p.clearanceDeadline}. ` : "") +
      (p.rehearsalDate ? `Rehearsal: ${p.rehearsalDate}. ` : "") +
      (p.gownCollectionDates ? `Gown Collection: ${p.gownCollectionDates}. ` : "") +
      (p.graduationFeeKes ? `Graduation Fee: KES ${p.graduationFeeKes.toLocaleString()}. ` : "") +
      `Currently ${count} candidate(s) listed (${p.status}). ${p.noticeInstructions || ""}`;

    onPostAnnouncement?.(title, body, "All Students & Staff");
    logAction?.("Graduation Notice Broadcasted", `Published graduation notice for ${p.title} to Announcements.`);
    showBanner("success", `Official graduation notice for "${p.title}" published to College Announcements.`);
  };

  const openStudentPickerForPosting = (postingId: string) => {
    setPickerPostingId(postingId);
    setPickerSelectedIds([]);
    setPickerSearch("");
    setPickerCourseFilter("All");
    setPickerFeeFilter("All");
    setPickerAwardOverride("AUTO");
    setPickerClassification("Credit");
    setPickerListStatus("Provisional");
    setPickerModalOpen(true);
  };

  const handleConfirmPostStudents = () => {
    const targetPostingId = pickerPostingId || selectedPostingId;
    if (!targetPostingId || pickerSelectedIds.length === 0) return;
    const chosen = students.filter(s => pickerSelectedIds.includes(s.id));
    const { added, skipped, entries } = AlumniService.postStudentsToGraduationList(targetPostingId, chosen, {
      defaultClassification: pickerClassification,
      overrideAwardLevel: pickerAwardOverride,
      defaultListStatus: pickerListStatus,
      defaultGownSize: pickerGownSize,
      postedBy: actorName
    });
    setAllEntries(entries);
    setSelectedPostingId(targetPostingId);
    setPickerModalOpen(false);
    setPickerSelectedIds([]);
    onSwitchMode("graduation_list");
    showBanner(
      "success",
      `Posted ${added} student(s) to the Graduation List${skipped > 0 ? ` (${skipped} already listed were skipped)` : ""}.`
    );
  };

  const handleBulkApproveCleared = () => {
    if (!activePosting) return;
    const { approvedCount, entries } = AlumniService.bulkApproveClearedCandidates(
      activePosting.id,
      students,
      actorName
    );
    setAllEntries(entries);
    if (approvedCount > 0) {
      showBanner("success", `Approved ${approvedCount} fee-cleared candidate(s) onto the official graduation list.`);
    } else {
      showBanner("info", "No provisional candidates with KES 0 fee balance were pending approval.");
    }
  };

  const handleQuickApproveEntry = (entry: GraduationListEntry) => {
    const liveBal = getLiveBalance(entry);
    const updated = AlumniService.updateGraduationListEntry(entry.id, {
      feeBalanceSnapshot: liveBal,
      feeCleared: liveBal <= 0,
      listStatus: "Cleared & Approved",
      approvedBy: actorName,
      approvedAt: new Date().toISOString().split("T")[0],
      remarks: liveBal <= 0 ? "Fee cleared & approved by Registry." : `Conditionally approved by ${actorName}.`
    });
    setAllEntries(updated);
    logAction?.("Graduand Approved", `Approved ${entry.fullName} (${entry.admissionNo}) on Graduation List.`);
  };

  const handleSaveEntryEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    const liveBal = getLiveBalance(editingEntry);
    const updated = AlumniService.updateGraduationListEntry(editingEntry.id, {
      admissionNo: editAdmissionNo.trim(),
      courseName: editCourseName.trim() || editingEntry.courseName,
      awardLevel: editAward,
      classification: editClassification,
      listStatus: editStatus,
      gownSize: editGownSize,
      remarks: editRemarks.trim(),
      feeBalanceSnapshot: liveBal,
      feeCleared: liveBal <= 0,
      approvedBy: editStatus === "Cleared & Approved" ? actorName : editingEntry.approvedBy,
      approvedAt: editStatus === "Cleared & Approved" ? new Date().toISOString().split("T")[0] : editingEntry.approvedAt
    });
    setAllEntries(updated);
    setEditingEntry(null);
    logAction?.("Graduation List Entry Updated", `Updated ${editingEntry.fullName} (${editingEntry.admissionNo}) -> ${editStatus}`);
    showBanner("success", `Updated ${editingEntry.fullName} on the graduation list.`);
  };

  const handleRemoveEntry = (entry: GraduationListEntry) => {
    if (entry.listStatus === "Conferred") return;
    const updated = AlumniService.removeGraduationListEntry(entry.id);
    setAllEntries(updated);
    logAction?.("Graduand Removed from Provisional List", `Removed ${entry.fullName} (${entry.admissionNo}) from graduation list.`);
  };

  const handleConfirmConferment = () => {
    if (!activePosting) return;
    const { conferredCount, entries, updatedStudents } = AlumniService.conferGraduationPostingList(
      activePosting,
      students,
      actorName
    );
    setAllEntries(entries);
    setPostings(AlumniService.getGraduationPostings());
    if (conferredCount > 0) {
      onUpdateStudents?.(updatedStudents);
      onSyncExternal?.();
      showBanner("success", `Officially conferred ${conferredCount} graduand(s) and archived them into the Alumni Directory!`);
    } else {
      showBanner("warning", "No 'Cleared & Approved' graduands found to confer. Approve eligible candidates first.");
    }
    setConferModalOpen(false);
  };

  const getPostingStatusBadge = (status: GraduationPostingStatus) => {
    switch (status) {
      case "Final List Published":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "Provisional List Open":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Conferred":
        return "bg-purple-100 text-purple-800 border-purple-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const getEntryStatusBadge = (status: GraduationListEntryStatus) => {
    switch (status) {
      case "Cleared & Approved":
        return "bg-emerald-100 text-emerald-800";
      case "Conferred":
        return "bg-purple-100 text-purple-800";
      case "Deferred":
        return "bg-rose-100 text-rose-800";
      default:
        return "bg-amber-100 text-amber-800";
    }
  };

  return (
    <div className="space-y-4">
      {/* Feedback Toast Banner */}
      {bannerMessage && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 animate-in fade-in ${
            bannerMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : bannerMessage.type === "warning"
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-blue-50 border-blue-200 text-blue-800"
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{bannerMessage.text}</span>
          </div>
          <button type="button" onClick={() => setBannerMessage(null)} className="p-1 hover:opacity-70 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB A: OFFICIAL GRADUATION LIST LISTING (Compact Header -> Names First) */}
      {/* ===================================================================== */}
      {mode === "graduation_list" && (
        <div className="space-y-2.5">
          {/* Compact Single-Card Control Bar */}
          <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-2.5 shadow-2xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                {visiblePostings.length > 0 ? (
                  <>
                    <select
                      value={selectedPostingId}
                      onChange={(e) => {
                        setSelectedPostingId(e.target.value);
                        setCourseFilter("All");
                      }}
                      className="flex-1 min-w-[220px] max-w-lg py-1.5 px-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-extrabold text-slate-900 focus:outline-none focus:border-[#0b3c5d]"
                    >
                      {visiblePostings.map(p => {
                        const cnt = allEntries.filter(e => e.postingId === p.id).length;
                        return (
                          <option key={p.id} value={p.id}>
                            {p.title} ({p.graduationDate}) — {cnt} Listed
                          </option>
                        );
                      })}
                    </select>
                    {activePosting && (
                      <>
                        <span className="text-[11px] font-mono font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-1 rounded-lg">
                          {activePosting.graduationDate} &bull; {activePosting.venue}
                        </span>
                        <span className="text-[11px] font-mono font-black text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg">
                          {listMetrics.total} Listed ({listMetrics.approved + listMetrics.conferred} Approved)
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowCeremonyDetailsStrip(!showCeremonyDetailsStrip)}
                          className="text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 border border-indigo-200 px-2 py-1 rounded-lg cursor-pointer"
                        >
                          {showCeremonyDetailsStrip ? "Hide Details" : "Ceremony Info"}
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    No graduation posting has been created yet.
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {canManageGraduation && (
                  <>
                    <button
                      type="button"
                      onClick={openCreatePostingModal}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New</span>
                    </button>

                    {activePosting && (
                      <button
                        type="button"
                        onClick={() => handleTogglePostingWebsite(activePosting)}
                        className={`px-2.5 py-1.5 font-bold text-xs rounded-lg border transition-all flex items-center gap-1 cursor-pointer ${
                          activePosting.status !== "Draft" &&
                          (activePosting.publishToWebsite === true ||
                            (activePosting.publishToWebsite !== false &&
                              (activePosting.status === "Final List Published" || activePosting.status === "Conferred")))
                            ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                        }`}
                        title="Publish or hide this Graduation List on eastportinternationalcollege.ac.ke"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>
                          {activePosting.status !== "Draft" &&
                          (activePosting.publishToWebsite === true ||
                            (activePosting.publishToWebsite !== false &&
                              (activePosting.status === "Final List Published" || activePosting.status === "Conferred")))
                            ? "Live on Site"
                            : "Publish to Site"}
                        </span>
                      </button>
                    )}

                    {activePosting && (
                      <button
                        type="button"
                        onClick={() => openStudentPickerForPosting(activePosting.id)}
                        className="px-3 py-1.5 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-bold text-xs rounded-lg shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Post Students</span>
                      </button>
                    )}

                    {activePosting && listMetrics.provisional > 0 && (
                      <button
                        type="button"
                        onClick={handleBulkApproveCleared}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Approve Cleared</span>
                      </button>
                    )}

                    {activePosting && listMetrics.approved > 0 && activePosting.status !== "Conferred" && (
                      <button
                        type="button"
                        onClick={() => setConferModalOpen(true)}
                        className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs rounded-lg shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        <span>Confer ({listMetrics.approved})</span>
                      </button>
                    )}
                  </>
                )}

                {activePosting && filteredEntries.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => AlumniService.generateGraduationListPdf(activePosting, filteredEntries, students)}
                      className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      title="Download Official Graduation List PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                    {canManageGraduation && (
                      <button
                        type="button"
                        onClick={() => AlumniService.exportGraduationListExcel(activePosting, filteredEntries, students)}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                        title="Export Graduation List to Excel (.xlsx)"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Excel</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Collapsible Ceremony Details Strip (Hidden by default so names appear immediately!) */}
            {activePosting && showCeremonyDetailsStrip && (
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
                <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Ceremony Date</span>
                  <span className="font-bold text-slate-800 font-mono">{activePosting.graduationDate}</span>
                </div>
                <div className="bg-slate-50 rounded-lg p-2 border border-slate-100 col-span-1 sm:col-span-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Venue</span>
                  <span className="font-bold text-slate-800 line-clamp-1">{activePosting.venue}</span>
                </div>
                <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Clearance Deadline</span>
                  <span className="font-bold text-amber-700 font-mono">{activePosting.clearanceDeadline || "TBA"}</span>
                </div>
                <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Rehearsal</span>
                  <span className="font-bold text-slate-800 font-mono">{activePosting.rehearsalDate || "TBA"}</span>
                </div>
                <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Gown Window</span>
                  <span className="font-bold text-slate-800">{activePosting.gownCollectionDates || "Registrar Desk"}</span>
                </div>
              </div>
            )}

            {/* Single-Row Search, Filters & View Toggle (Merged right into the top bar!) */}
            {activePosting && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search graduand name, admission no, course..."
                    value={listSearch}
                    onChange={(e) => setListSearch(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#0b3c5d] focus:bg-white"
                  />
                </div>

                <select
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 max-w-[210px]"
                >
                  <option value="All">All Courses ({listedCourses.length})</option>
                  {listedCourses.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                >
                  <option value="All">All Statuses</option>
                  <option value="Cleared & Approved">Approved ({listMetrics.approved})</option>
                  <option value="Provisional">Provisional ({listMetrics.provisional})</option>
                  <option value="Deferred">Deferred ({listMetrics.deferred})</option>
                  <option value="Conferred">Conferred ({listMetrics.conferred})</option>
                </select>

                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setViewMode("grouped")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                      viewMode === "grouped" ? "bg-[#0b3c5d] text-white" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>By Course</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                      viewMode === "table" ? "bg-[#0b3c5d] text-white" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <List className="w-3 h-3" />
                    <span>All Names</span>
                  </button>
                </div>

                <span className="text-slate-500 font-mono text-[11px] ml-auto">
                  <strong>{filteredEntries.length}</strong> / {postingEntries.length}
                </span>
              </div>
            )}
          </div>

          {/* Student / Parent Self-Check Banner */}
          {isStudentOrParent && activePosting && (
            <div
              className={`rounded-xl p-4 border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                myGraduationEntry
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-slate-50 border-slate-200 text-slate-700"
              }`}
            >
              {myGraduationEntry ? (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-extrabold text-sm text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>You Are Listed on {activePosting.title}!</span>
                    </div>
                    <p>
                      <strong>{myGraduationEntry.fullName}</strong> ({myGraduationEntry.admissionNo}) —{" "}
                      <strong>{myGraduationEntry.courseName}</strong> ({myGraduationEntry.awardLevel},{" "}
                      {myGraduationEntry.classification}) • Gown Size: <strong>{myGraduationEntry.gownSize || "M"}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${getEntryStatusBadge(myGraduationEntry.listStatus)}`}>
                      {myGraduationEntry.listStatus}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold ${getLiveBalance(myGraduationEntry) <= 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                      {getLiveBalance(myGraduationEntry) <= 0 ? "Fee Cleared" : `Bal: KES ${getLiveBalance(myGraduationEntry).toLocaleString()}`}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>
                    Your admission number was not found on <strong>{activePosting.title}</strong>. If you have completed your coursework and expect to graduate in this cohort, please contact the Academic Registrar or Finance Office.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Empty State if No Posting Exists */}
          {!activePosting ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <GraduationCap className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-800">No Graduation Posting Created Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Create an official Graduation Posting (ceremony date, venue, clearance deadline) and then post eligible students from your live student registry onto the Graduation List.
              </p>
              {canManageGraduation && (
                <button
                  type="button"
                  onClick={openCreatePostingModal}
                  className="px-4 py-2.5 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-bold text-xs rounded-xl shadow inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create First Graduation Posting</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Graduation List Output — Crisp High-Contrast Names Immediately Visible */}
              {filteredEntries.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2.5">
                  <Users className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="font-bold text-slate-700 text-sm">
                    {postingEntries.length === 0
                      ? "No students have been posted to this Graduation List yet"
                      : "No graduands match your current filters"}
                  </p>
                  {postingEntries.length === 0 && canManageGraduation && (
                    <button
                      type="button"
                      onClick={() => openStudentPickerForPosting(activePosting.id)}
                      className="mt-2 px-4 py-2 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Post Students to Graduation List</span>
                    </button>
                  )}
                </div>
              ) : viewMode === "grouped" ? (
                <div className="space-y-4">
                  {groupedEntries.map(([courseTitle, groupItems]) => (
                    <div key={courseTitle} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                      <div className="bg-gradient-to-r from-[#0b3c5d]/10 to-indigo-50/70 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Award className="w-4 h-4 text-[#0b3c5d]" />
                          <h3 className="font-extrabold text-xs sm:text-sm text-[#0b3c5d] uppercase tracking-wide">
                            {courseTitle}
                          </h3>
                        </div>
                        <span className="text-[11px] font-mono font-bold bg-white text-[#0b3c5d] px-2.5 py-0.5 rounded-full border border-indigo-200">
                          {groupItems.length} Graduand{groupItems.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              <th className="py-2 px-3 w-10">#</th>
                              <th className="py-2 px-3">Admission Number &amp; Graduand Name</th>
                              <th className="py-2 px-3">Award &amp; Classification</th>
                              <th className="py-2 px-3 text-center">Live Fee Balance</th>
                              <th className="py-2 px-3 text-center">List Status</th>
                              <th className="py-2 px-3 text-center">Gown</th>
                              {canManageGraduation && <th className="py-2 px-3 text-right">Actions</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {groupItems.map((entry, idx) => {
                              const liveBal = getLiveBalance(entry);
                              return (
                                <tr key={entry.id} className="odd:bg-white even:bg-slate-50/50 hover:bg-indigo-50/40 transition-colors">
                                  <td className="py-2.5 px-3 font-mono font-bold text-slate-400 text-xs">{String(idx + 1).padStart(2, "0")}</td>
                                  <td className="py-2.5 px-3">
                                    <div className="font-black text-[13px] text-slate-950 tracking-tight uppercase">{entry.fullName}</div>
                                    <div className="font-mono text-[11px] font-bold text-[#0b3c5d] mt-0.5">
                                      {entry.admissionNo || "—"} {entry.phone ? `• ${entry.phone}` : ""}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <div className="font-semibold text-slate-800">{entry.awardLevel === "Craft Certificate" ? "Certificate" : entry.awardLevel}</div>
                                    <div className="text-[10px] text-indigo-700 font-bold">{entry.classification}</div>
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono">
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        liveBal <= 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                                      }`}
                                    >
                                      {liveBal <= 0 ? "KES 0 (Cleared)" : `KES ${liveBal.toLocaleString()}`}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getEntryStatusBadge(entry.listStatus)}`}>
                                      {entry.listStatus}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700">
                                    {entry.gownSize || "M"}
                                  </td>
                                  {canManageGraduation && (
                                    <td className="py-2.5 px-3 text-right">
                                      <div className="flex items-center justify-end gap-1">
                                        {entry.listStatus !== "Cleared & Approved" && entry.listStatus !== "Conferred" && (
                                          <button
                                            type="button"
                                            onClick={() => handleQuickApproveEntry(entry)}
                                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold cursor-pointer"
                                            title="Approve for Official Graduation List"
                                          >
                                            Approve
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingEntry(entry);
                                            setEditAdmissionNo(entry.admissionNo || "");
                                            setEditCourseName(entry.courseName || "");
                                            setEditAward(entry.awardLevel);
                                            setEditClassification(entry.classification);
                                            setEditStatus(entry.listStatus);
                                            setEditGownSize(entry.gownSize || "M");
                                            setEditRemarks(entry.remarks || "");
                                          }}
                                          className="p-1.5 hover:bg-slate-100 text-slate-600 rounded cursor-pointer"
                                          title="Edit Award / Status / Gown"
                                        >
                                          <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                                        </button>
                                        {entry.listStatus !== "Conferred" && (
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveEntry(entry)}
                                            className="p-1.5 hover:bg-rose-50 text-rose-600 rounded cursor-pointer"
                                            title="Remove from Graduation List"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                          <th className="py-2.5 px-3 w-10">#</th>
                          <th className="py-2.5 px-3">Admission Number &amp; Name</th>
                          <th className="py-2.5 px-3">Course / Program</th>
                          <th className="py-2.5 px-3">Award &amp; Honors</th>
                          <th className="py-2.5 px-3 text-center">Live Balance</th>
                          <th className="py-2.5 px-3 text-center">List Status</th>
                          <th className="py-2.5 px-3 text-center">Gown</th>
                          {canManageGraduation && <th className="py-2.5 px-3 text-right">Actions</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {(() => {
                          const pagedGrad = paginateItems(filteredEntries, gradListPage, gradListPageSize);
                          return pagedGrad.pageItems.map((entry, idx) => {
                            const liveBal = getLiveBalance(entry);
                            return (
                              <tr key={entry.id} className="odd:bg-white even:bg-slate-50/50 hover:bg-indigo-50/40 transition-colors">
                                <td className="py-2.5 px-3 font-mono font-bold text-slate-400 text-xs">{String(pagedGrad.startIndex + idx).padStart(2, "0")}</td>
                                <td className="py-2.5 px-3">
                                  <div className="font-black text-[13px] text-slate-950 tracking-tight uppercase">{entry.fullName}</div>
                                  <div className="font-mono text-[11px] font-bold text-[#0b3c5d] mt-0.5">{entry.admissionNo || "—"}</div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-semibold text-slate-800">{entry.courseName}</div>
                                  <div className="text-[10px] text-slate-400">{entry.schoolDepartment}</div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-semibold text-slate-800">{entry.awardLevel === "Craft Certificate" ? "Certificate" : entry.awardLevel}</div>
                                  <div className="text-[10px] text-indigo-700 font-bold">{entry.classification}</div>
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${liveBal <= 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                                    {liveBal <= 0 ? "KES 0" : `KES ${liveBal.toLocaleString()}`}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getEntryStatusBadge(entry.listStatus)}`}>
                                    {entry.listStatus}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700">
                                  {entry.gownSize || "M"}
                                </td>
                                {canManageGraduation && (
                                  <td className="py-2.5 px-3 text-right">
                                    <div className="flex items-center justify-end gap-1">
                                      {entry.listStatus !== "Cleared & Approved" && entry.listStatus !== "Conferred" && (
                                        <button
                                          type="button"
                                          onClick={() => handleQuickApproveEntry(entry)}
                                          className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold cursor-pointer"
                                        >
                                          Approve
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingEntry(entry);
                                          setEditAdmissionNo(entry.admissionNo || "");
                                          setEditCourseName(entry.courseName || "");
                                          setEditAward(entry.awardLevel);
                                          setEditClassification(entry.classification);
                                          setEditStatus(entry.listStatus);
                                          setEditGownSize(entry.gownSize || "M");
                                          setEditRemarks(entry.remarks || "");
                                        }}
                                        className="p-1.5 hover:bg-slate-100 text-slate-600 rounded cursor-pointer"
                                      >
                                        <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                                      </button>
                                      {entry.listStatus !== "Conferred" && (
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveEntry(entry)}
                                          className="p-1.5 hover:bg-rose-50 text-rose-600 rounded cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    currentPage={paginateItems(filteredEntries, gradListPage, gradListPageSize).currentPage}
                    totalItems={filteredEntries.length}
                    pageSize={gradListPageSize}
                    onPageChange={setGradListPage}
                    onPageSizeChange={(nextSize) => {
                      setGradListPageSize(nextSize);
                      setGradListPage(1);
                    }}
                    itemLabel="graduands"
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB B: GRADUATION POSTINGS & CONGREGATION NOTICES                     */}
      {/* ===================================================================== */}
      {mode === "graduation_postings" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#0b3c5d]" />
                <span>Graduation Postings &amp; Ceremony Schedules</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Create and publish official graduation congregations, clearance deadlines, gown collection windows, and graduation list openings.
              </p>
            </div>
            {canManageGraduation && (
              <button
                type="button"
                onClick={openCreatePostingModal}
                className="px-4 py-2 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Graduation Posting</span>
              </button>
            )}
          </div>

          {visiblePostings.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <Sparkles className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-700 text-sm">No Graduation Postings Published Yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Start by creating a Graduation Posting for your upcoming graduation ceremony. Once posted, you can add students to its Graduation List, publish the provisional/final list, and export official PDFs.
              </p>
              {canManageGraduation && (
                <button
                  type="button"
                  onClick={openCreatePostingModal}
                  className="px-4 py-2 bg-[#0b3c5d] text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Graduation Posting</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {visiblePostings.map(p => {
                const pEntries = allEntries.filter(e => e.postingId === p.id);
                const pApproved = pEntries.filter(e => e.listStatus === "Cleared & Approved" || e.listStatus === "Conferred").length;
                const pProv = pEntries.filter(e => e.listStatus === "Provisional").length;

                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className={`inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${getPostingStatusBadge(p.status)}`}>
                            {p.status}
                          </span>
                          <h4 className="font-extrabold text-base text-slate-900 mt-1.5">{p.title}</h4>
                          {p.theme && <p className="text-xs text-indigo-700 italic mt-0.5">"{p.theme}"</p>}
                        </div>
                        <span className="font-mono font-black text-lg text-[#0b3c5d] bg-slate-100 px-2.5 py-1 rounded-lg">
                          {p.graduationYear}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Ceremony Date</span>
                          <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3 text-[#0b3c5d]" />
                            {p.graduationDate}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Clearance Deadline</span>
                          <span className="font-bold text-amber-700 mt-0.5 block">{p.clearanceDeadline || "TBA"}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Venue</span>
                          <span className="font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-[#0b3c5d]" />
                            {p.venue}
                          </span>
                        </div>
                        {p.rehearsalDate && (
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Rehearsal</span>
                            <span className="font-semibold text-slate-700">{p.rehearsalDate}</span>
                          </div>
                        )}
                        {p.gownCollectionDates && (
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Gown Collection</span>
                            <span className="font-semibold text-slate-700">{p.gownCollectionDates}</span>
                          </div>
                        )}
                        {p.graduationFeeKes !== undefined && p.graduationFeeKes > 0 && (
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Graduation Fee</span>
                            <span className="font-mono font-bold text-emerald-700">KES {p.graduationFeeKes.toLocaleString()}</span>
                          </div>
                        )}
                        {p.chiefGuest && (
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Chief Guest</span>
                            <span className="font-semibold text-slate-700 line-clamp-1">{p.chiefGuest}</span>
                          </div>
                        )}
                      </div>

                      {p.noticeInstructions && (
                        <p className="text-xs text-slate-600 leading-relaxed">{p.noticeInstructions}</p>
                      )}

                      <div className="flex items-center gap-3 text-xs pt-1">
                        <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {pEntries.length} Listed
                        </span>
                        <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg">
                          {pApproved} Approved
                        </span>
                        <span className="font-mono font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                          {pProv} Provisional
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPostingId(p.id);
                            onSwitchMode("graduation_list");
                          }}
                          className="px-3 py-1.5 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-bold text-xs rounded-lg cursor-pointer"
                        >
                          Open Graduation List
                        </button>
                        {canManageGraduation && (
                          <button
                            type="button"
                            onClick={() => openStudentPickerForPosting(p.id)}
                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold text-xs rounded-lg cursor-pointer"
                          >
                            + Post Students
                          </button>
                        )}
                      </div>

                      {canManageGraduation && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTogglePostingWebsite(p)}
                            className={`px-2.5 py-1.5 font-bold text-[11px] rounded-lg border flex items-center gap-1 cursor-pointer transition-colors ${
                              p.status !== "Draft" &&
                              (p.publishToWebsite === true ||
                                (p.publishToWebsite !== false &&
                                  (p.status === "Final List Published" || p.status === "Conferred")))
                                ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                            }`}
                            title="Toggle live visibility of this Graduation List on the public college website"
                          >
                            <Globe className="w-3 h-3" />
                            <span>
                              {p.status !== "Draft" &&
                              (p.publishToWebsite === true ||
                                (p.publishToWebsite !== false &&
                                  (p.status === "Final List Published" || p.status === "Conferred")))
                                ? "Live on Website"
                                : "Publish to Website"}
                            </span>
                          </button>
                          {p.status === "Draft" && (
                            <button
                              type="button"
                              onClick={() => handleUpdatePostingStatus(p, "Provisional List Open")}
                              className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] rounded-lg cursor-pointer"
                            >
                              Open Provisional
                            </button>
                          )}
                          {p.status === "Provisional List Open" && (
                            <button
                              type="button"
                              onClick={() => handleUpdatePostingStatus(p, "Final List Published")}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg cursor-pointer"
                            >
                              Publish Final List
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleBroadcastPostingNotice(p)}
                            className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg cursor-pointer"
                            title="Broadcast Graduation Notice to College Announcements"
                          >
                            <Megaphone className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditPostingModal(p)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                            title="Edit Graduation Posting"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {p.status === "Draft" && pEntries.length === 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = AlumniService.deleteGraduationPosting(p.id);
                                setPostings(updated);
                                showBanner("info", `Deleted draft posting "${p.title}".`);
                              }}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg cursor-pointer"
                              title="Delete Draft Posting"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: CREATE / EDIT GRADUATION POSTING                             */}
      {/* ===================================================================== */}
      {postingModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePosting}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {editingPostingId ? "Edit Graduation Posting" : "Create New Graduation Posting"}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure graduation ceremony details, clearance deadline, and publication status.
                </p>
              </div>
              <button type="button" onClick={() => setPostingModalOpen(false)} className="p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Graduation Posting Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. 1st Annual Graduation & Valedictory Ceremony - Class of 2026"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg font-semibold focus:bg-white focus:border-[#0b3c5d] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Graduation Year *</label>
                <input
                  type="number"
                  required
                  value={formYear}
                  onChange={(e) => setFormYear(parseInt(e.target.value, 10) || 2026)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono font-bold focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Ceremony Date *</label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Venue *</label>
                <input
                  type="text"
                  required
                  value={formVenue}
                  onChange={(e) => setFormVenue(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Clearance Deadline</label>
                <input
                  type="date"
                  value={formClearanceDeadline}
                  onChange={(e) => setFormClearanceDeadline(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Rehearsal Date</label>
                <input
                  type="date"
                  value={formRehearsalDate}
                  onChange={(e) => setFormRehearsalDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Gown Collection Window</label>
                <input
                  type="text"
                  value={formGownDates}
                  onChange={(e) => setFormGownDates(e.target.value)}
                  placeholder="e.g. Nov 25 - Dec 2, 2026"
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Graduation Fee (KES)</label>
                <input
                  type="number"
                  min={0}
                  value={formGradFee}
                  onChange={(e) => setFormGradFee(Number(e.target.value) || 0)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Chief Guest</label>
                <input
                  type="text"
                  value={formChiefGuest}
                  onChange={(e) => setFormChiefGuest(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Posting Status</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as GraduationPostingStatus)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-bold focus:bg-white"
                >
                  <option value="Draft">Draft (Admin Only)</option>
                  <option value="Provisional List Open">Provisional List Open (Visible to Students)</option>
                  <option value="Final List Published">Final List Published (Official)</option>
                  <option value="Conferred">Conferred / Completed</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Congregation Theme</label>
                <input
                  type="text"
                  value={formTheme}
                  onChange={(e) => setFormTheme(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2 p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-bold text-emerald-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formPublishToWebsite}
                    onChange={(e) => setFormPublishToWebsite(e.target.checked)}
                    disabled={formStatus === "Draft"}
                  />
                  <span>Publish Graduation List directly to Public College Website (eastportinternationalcollege.ac.ke)</span>
                </label>
                {formPublishToWebsite && formStatus !== "Draft" && (
                  <div className="pl-5 space-y-1">
                    <label className="text-[10px] font-bold uppercase text-emerald-800 block">
                      Public Website Visibility Scope (Private phone, ID &amp; fee balances are always hidden)
                    </label>
                    <select
                      value={formPublicListScope}
                      onChange={(e) =>
                        setFormPublicListScope(e.target.value as "approved_only" | "provisional_and_approved")
                      }
                      className="w-full p-2 bg-white border border-emerald-300 rounded-lg text-xs font-bold text-slate-800"
                    >
                      <option value="provisional_and_approved">
                        Show Provisional + Cleared &amp; Approved + Conferred (Ideal for Name Verification)
                      </option>
                      <option value="approved_only">
                        Show Cleared &amp; Approved + Conferred Only (Final Confirmed List)
                      </option>
                    </select>
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Official Notice &amp; Instructions to Graduands</label>
                <textarea
                  rows={3}
                  value={formInstructions}
                  onChange={(e) => setFormInstructions(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPostingModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-bold text-xs rounded-xl shadow cursor-pointer"
              >
                {editingPostingId ? "Save Changes" : "Publish Graduation Posting"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: POST STUDENTS TO GRADUATION LIST                             */}
      {/* ===================================================================== */}
      {pickerModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#0b3c5d]" />
                  <span>Post Students to Graduation List</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Select students from the live registry ({students.length} total students) and post them onto the Graduation List.
                </p>
              </div>
              <button type="button" onClick={() => setPickerModalOpen(false)} className="p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* Default Classification / Award / Status Settings */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Award Level</label>
                  <select
                    value={pickerAwardOverride}
                    onChange={(e) => setPickerAwardOverride(e.target.value as any)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                  >
                    <option value="AUTO">Auto from Course</option>
                    {AWARD_LEVELS.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Classification</label>
                  <select
                    value={pickerClassification}
                    onChange={(e) => setPickerClassification(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                  >
                    {CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Initial List Status</label>
                  <select
                    value={pickerListStatus}
                    onChange={(e) => setPickerListStatus(e.target.value as GraduationListEntryStatus)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                  >
                    <option value="Provisional">Provisional</option>
                    <option value="Cleared & Approved">Cleared &amp; Approved (if KES 0)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Default Gown Size</label>
                  <select
                    value={pickerGownSize}
                    onChange={(e) => setPickerGownSize(e.target.value as any)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                  >
                    {GOWN_SIZES.map(sz => <option key={sz} value={sz}>{sz}</option>)}
                  </select>
                </div>
              </div>

              {/* Filter Students */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search name, adm no..."
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <select
                  value={pickerCourseFilter}
                  onChange={(e) => setPickerCourseFilter(e.target.value)}
                  className="py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  <option value="All">All Courses ({pickerCourseOptions.length})</option>
                  {pickerCourseOptions.map(c => <option key={c} value={c}>{c}</option>)}
                </select>

                <select
                  value={pickerFeeFilter}
                  onChange={(e) => setPickerFeeFilter(e.target.value as any)}
                  className="py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  <option value="All">All Fee Statuses</option>
                  <option value="Cleared">Fee Cleared Only (KES 0)</option>
                  <option value="Balance">Has Pending Balance</option>
                </select>
              </div>

              {/* Bulk Select Controls */}
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Showing <strong>{pickerFilteredStudents.length}</strong> matching student(s)
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const eligible = pickerFilteredStudents
                        .filter(s => !pickerAlreadyListedIds.has(s.id))
                        .map(s => s.id);
                      setPickerSelectedIds(eligible);
                    }}
                    className="text-indigo-600 hover:underline font-bold cursor-pointer"
                  >
                    Select All Matching Unlisted
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerSelectedIds([])}
                    className="text-slate-500 hover:underline cursor-pointer"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>

              {/* Candidate Rows */}
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {pickerFilteredStudents.map(st => {
                  const alreadyListed = pickerAlreadyListedIds.has(st.id);
                  const isChecked = pickerSelectedIds.includes(st.id);
                  const bal = typeof st.balance === "number" ? st.balance : 0;
                  const courseName = resolveStudentCourseName(st);

                  return (
                    <label
                      key={st.id}
                      className={`p-2.5 flex items-center justify-between gap-2 transition-colors ${
                        alreadyListed
                          ? "bg-slate-50 opacity-60 cursor-not-allowed"
                          : isChecked
                          ? "bg-indigo-50/60 cursor-pointer"
                          : "hover:bg-slate-50 cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          disabled={alreadyListed}
                          checked={isChecked || alreadyListed}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setPickerSelectedIds(prev => [...prev, st.id]);
                            } else {
                              setPickerSelectedIds(prev => prev.filter(id => id !== st.id));
                            }
                          }}
                          className="rounded border-slate-300 text-[#0b3c5d]"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{st.fullName}</div>
                          <div className="font-mono text-[10px] text-slate-500 truncate">
                            {st.admissionNo} • {courseName}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {alreadyListed ? (
                          <span className="text-[10px] font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                            Already Listed
                          </span>
                        ) : (
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              bal <= 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {bal <= 0 ? "KES 0" : `Bal: KES ${bal.toLocaleString()}`}
                          </span>
                        )}
                      </div>
                    </label>
                  );
                })}
                {pickerFilteredStudents.length === 0 && (
                  <div className="p-6 text-center text-slate-400">No students match your search/filter.</div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                <strong>{pickerSelectedIds.length}</strong> student(s) selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerModalOpen(false)}
                  className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={pickerSelectedIds.length === 0}
                  onClick={handleConfirmPostStudents}
                  className="px-5 py-2 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-bold text-xs rounded-xl shadow disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Post to Graduation List</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: EDIT SINGLE GRADUAND ENTRY                                   */}
      {/* ===================================================================== */}
      {editingEntry && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEntryEdit}
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">Edit Graduand Listing</h3>
                <p className="text-xs text-slate-500">
                  <strong>{editingEntry.fullName}</strong>{editingEntry.admissionNo ? ` (${editingEntry.admissionNo})` : ""}
                </p>
              </div>
              <button type="button" onClick={() => setEditingEntry(null)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Admission Number</label>
                  <input
                    type="text"
                    value={editAdmissionNo}
                    onChange={(e) => setEditAdmissionNo(e.target.value)}
                    placeholder="e.g. EITC/CNA/041/025 (or leave blank)"
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Course / Program</label>
                  <input
                    type="text"
                    value={editCourseName}
                    onChange={(e) => setEditCourseName(e.target.value)}
                    placeholder="e.g. Caregiving / Certified Nurse Assistant (CNA)"
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-semibold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Award Level</label>
                <select
                  value={editAward}
                  onChange={(e) => setEditAward(e.target.value as any)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-semibold"
                >
                  {AWARD_LEVELS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Classification / Honors</label>
                <select
                  value={editClassification}
                  onChange={(e) => setEditClassification(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-semibold"
                >
                  {CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Graduation List Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as GraduationListEntryStatus)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                  >
                    <option value="Provisional">Provisional</option>
                    <option value="Cleared & Approved">Cleared &amp; Approved</option>
                    <option value="Deferred">Deferred</option>
                    {editingEntry.listStatus === "Conferred" && <option value="Conferred">Conferred</option>}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Gown Size</label>
                  <select
                    value={editGownSize}
                    onChange={(e) => setEditGownSize(e.target.value as any)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-mono font-bold"
                  >
                    {GOWN_SIZES.map(sz => <option key={sz} value={sz}>{sz}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Registry Remarks</label>
                <textarea
                  rows={2}
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-bold text-xs rounded-lg shadow cursor-pointer"
              >
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: CONFIRM CONFERMENT & ALUMNI TRANSITION                       */}
      {/* ===================================================================== */}
      {conferModalOpen && activePosting && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-100 text-amber-800 rounded-xl">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Confer Approved Graduands</h3>
                <p className="text-xs text-slate-500">{activePosting.title}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              This will officially confer <strong>{listMetrics.approved} Cleared &amp; Approved graduand(s)</strong>:
              updating their student status to <strong>Graduated</strong>, generating their <strong>Alumni Archive</strong> &amp; <strong>e-Clearance</strong> records, and marking this posting as <strong>Conferred</strong>. Provisional and Deferred candidates remain unaffected.
            </p>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConferModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmConferment}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow cursor-pointer"
              >
                Confirm Conferment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
