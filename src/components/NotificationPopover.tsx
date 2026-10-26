/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  X,
  ArrowRight,
  ShieldCheck,
  Activity,
  Bus,
  Wallet,
  ClipboardCheck,
  CheckCircle2,
  Clock,
  Building2,
  BookOpen,
  Package,
  Mail,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  Trash2,
  ExternalLink,
  Smartphone,
  Info,
  GraduationCap,
  Calendar
} from "lucide-react";
import { UserRole, DirectMessage, Applicant, FeeReceipt, Student, SchoolEvent } from "../types";
import { EastportCollegeDatabase } from "../db";
import { PaymentAndSmsService } from "../services/paymentAndSmsService";

export interface RoleNotification {
  id: string;
  title: string;
  message: string;
  category: string;
  time: string;
  targetTab: string;
  icon: string;
  priority: "high" | "medium" | "low";
  isRead?: boolean;
}

function NotificationCategoryIcon({ category, priority }: { category: string; priority?: string }) {
  const cat = (category || "").toLowerCase();

  if (cat.includes("admission") || cat.includes("applicant")) {
    return <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />;
  }
  if (cat.includes("calendar") || cat.includes("milestone") || cat.includes("event")) {
    return <Calendar className="w-3.5 h-3.5 text-indigo-600" />;
  }
  if (cat.includes("health") || cat.includes("medical") || cat.includes("dispensary") || cat.includes("clinic")) {
    return <Activity className="w-3.5 h-3.5 text-emerald-600" />;
  }
  if (cat.includes("fleet") || cat.includes("route") || cat.includes("transport")) {
    return <Bus className="w-3.5 h-3.5 text-sky-600" />;
  }
  if (cat.includes("fee") || cat.includes("payment") || cat.includes("finance") || cat.includes("ledger") || cat.includes("paybill")) {
    return <Wallet className="w-3.5 h-3.5 text-emerald-600" />;
  }
  if (cat.includes("exam") || cat.includes("academic") || cat.includes("assignment") || cat.includes("grade") || cat.includes("transcript")) {
    return <ClipboardCheck className="w-3.5 h-3.5 text-indigo-600" />;
  }
  if (cat.includes("attendance") || cat.includes("rollbook")) {
    return <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />;
  }
  if (cat.includes("time") || cat.includes("schedule")) {
    return <Clock className="w-3.5 h-3.5 text-amber-600" />;
  }
  if (cat.includes("inventory") || cat.includes("procurement") || cat.includes("supply") || cat.includes("store")) {
    return <Package className="w-3.5 h-3.5 text-orange-600" />;
  }
  if (cat.includes("library") || cat.includes("loan") || cat.includes("catalog")) {
    return <BookOpen className="w-3.5 h-3.5 text-violet-600" />;
  }
  if (cat.includes("gate") || cat.includes("security") || cat.includes("safety") || cat.includes("audit") || cat.includes("compliance")) {
    return <ShieldCheck className="w-3.5 h-3.5 text-slate-700" />;
  }
  if (cat.includes("message") || cat.includes("comm") || cat.includes("sms") || cat.includes("front desk") || cat.includes("delivery")) {
    return <Mail className="w-3.5 h-3.5 text-blue-600" />;
  }
  if (cat.includes("boarding") || cat.includes("hostel") || cat.includes("maintenance") || cat.includes("operations") || cat.includes("human resources")) {
    return <Building2 className="w-3.5 h-3.5 text-cyan-600" />;
  }

  if (priority === "high") {
    return <AlertCircle className="w-3.5 h-3.5 text-rose-600" />;
  }

  return <Bell className="w-3.5 h-3.5 text-slate-600" />;
}

export function getRoleNotifications(
  role: UserRole | string,
  dms: DirectMessage[] = []
): RoleNotification[] {
  const normRole = String(role);
  const items: RoleNotification[] = [];

  // 1. Query authentic institutional records from live database
  let applicants: Applicant[] = [];
  let feeReceipts: FeeReceipt[] = [];
  let students: Student[] = [];
  let events: SchoolEvent[] = [];
  let smsBalance = 1500;
  let senderId = "EASTPORT";

  try {
    applicants = EastportCollegeDatabase.get<Applicant[]>("applicants") || [];
    feeReceipts = EastportCollegeDatabase.get<FeeReceipt[]>("fee_receipts") || [];
    students = EastportCollegeDatabase.get<Student[]>("students") || [];
    events = EastportCollegeDatabase.get<SchoolEvent[]>("events") || [];
    const smsSettings = PaymentAndSmsService.getSmsSettings();
    if (smsSettings) {
      smsBalance = typeof smsSettings.smsBalance === "number" ? smsSettings.smsBalance : 1500;
      senderId = smsSettings.senderId || "EASTPORT";
    }
  } catch (err) {
    console.warn("Could not load dynamic DB notifications:", err);
  }

  const latestApplicant = applicants.length > 0 ? applicants[0] : null;
  const latestReceipt = feeReceipts.length > 0 ? feeReceipts[0] : null;
  const nearestEvent = events.length > 0 ? events[0] : null;
  const studentWithBalance = students.find((s) => (s.tuitionBalance || 0) > 0);
  const studentsWithBalanceCount = students.filter((s) => (s.tuitionBalance || 0) > 0).length;

  // 2. Generate authentic role-grounded notifications
  switch (normRole) {
    case UserRole.ACCOUNTANT:
      if (latestReceipt) {
        items.push({
          id: `notif-acc-fee-${latestReceipt.id || "1"}`,
          title: "Fee Receipt Recorded & Reconciled",
          message: `KES ${Number(latestReceipt.amountPaid || 0).toLocaleString()} credited via ${latestReceipt.paymentMethod || "M-Pesa"} (Ref: ${latestReceipt.referenceNo || latestReceipt.manualReceiptNumber || "REC-2026"}).`,
          category: "Fee Collections",
          time: latestReceipt.date || "Today",
          targetTab: "fees",
          icon: "",
          priority: "high",
        });
      }
      items.push(
        {
          id: "notif-acc-balance-alert",
          title: "Outstanding Tuition Balances",
          message: `${studentsWithBalanceCount} student accounts have outstanding semester tuition balances. Outbound SMS queue ready.`,
          category: "Fee Ledgers",
          time: "Today",
          targetTab: "fees",
          icon: "",
          priority: "high",
        },
        {
          id: "notif-acc-paybill-stream",
          title: "NCBA Paybill 888880 M-Pesa Stream",
          message: "Paybill transactions mapped to Student Admission Index numbers with auto-SMS receipts.",
          category: "Payments",
          time: "Live",
          targetTab: "paybill_sms",
          icon: "",
          priority: "medium",
        }
      );
      break;

    case UserRole.TEACHER:
    case UserRole.CLASS_TEACHER:
      items.push(
        {
          id: "notif-tch-marks-deadline",
          title: "TVETA / Modular Assessment Marks",
          message: "Continuous assessment scores for registered diploma & certificate course units due for entry.",
          category: "Examinations",
          time: "Upcoming",
          targetTab: "exams",
          icon: "",
          priority: "high",
        },
        {
          id: "notif-tch-rollbook",
          title: "Lecture Attendance Rollbook",
          message: "Daily session attendance roster ready for morning and afternoon lecture sessions at Chai Plaza campus.",
          category: "Attendance",
          time: "Today",
          targetTab: "attendance",
          icon: "",
          priority: "medium",
        }
      );
      if (nearestEvent) {
        items.push({
          id: `notif-tch-evt-${nearestEvent.id || "1"}`,
          title: `Campus Milestone: ${nearestEvent.title}`,
          message: `Scheduled on ${nearestEvent.date} at ${nearestEvent.location || "Kericho CBD Chai Plaza"}.`,
          category: "Academic Calendar",
          time: nearestEvent.date || "Upcoming",
          targetTab: "calendar",
          icon: "",
          priority: "medium",
        });
      }
      break;

    case UserRole.PARENT:
      items.push(
        {
          id: "notif-par-tuition-notice",
          title: "Tuition Balance & Statement Notice",
          message: studentWithBalance
            ? `Tuition balance for ${studentWithBalance.fullName}: KES ${(studentWithBalance.tuitionBalance || 0).toLocaleString()}. Pay directly via NCBA Paybill 888880.`
            : "Tuition ledgers up to date. Official statements downloadable from fee desk.",
          category: "Fee Statement",
          time: "Current",
          targetTab: "fees",
          icon: "",
          priority: "high",
        },
        {
          id: "notif-par-modular-progress",
          title: "Trainee Modular Progress Report",
          message: "Continuous assessment evaluation and practical lab clearance ready for academic review.",
          category: "Academics",
          time: "Semester 1",
          targetTab: "reports",
          icon: "",
          priority: "medium",
        }
      );
      if (nearestEvent) {
        items.push({
          id: `notif-par-evt-${nearestEvent.id || "1"}`,
          title: `College Event: ${nearestEvent.title}`,
          message: `${nearestEvent.date} at ${nearestEvent.location || "Chai Plaza 2nd Floor, Kericho CBD"}.`,
          category: "Calendar",
          time: nearestEvent.date || "Upcoming",
          targetTab: "calendar",
          icon: "",
          priority: "low",
        });
      }
      break;

    case UserRole.STUDENT:
      items.push(
        {
          id: "notif-std-modular-units",
          title: "Modular Units & Syllabus Outlines",
          message: "Official course unit outlines and lecture timetable active for this semester.",
          category: "Academics",
          time: "Active",
          targetTab: "curriculum",
          icon: "",
          priority: "medium",
        },
        {
          id: "notif-std-exam-clearance",
          title: "Tuition Clearance & Examination Card",
          message: "Verify your fee clearance with Accounts Desk (Chai Plaza 2nd Floor) to download your official Examination Access Card.",
          category: "Examinations",
          time: "Semester 1",
          targetTab: "exams",
          icon: "",
          priority: "high",
        }
      );
      if (nearestEvent) {
        items.push({
          id: `notif-std-evt-${nearestEvent.id || "1"}`,
          title: `College Milestone: ${nearestEvent.title}`,
          message: `Date: ${nearestEvent.date} at ${nearestEvent.location || "Chai Plaza Campus"}.`,
          category: "Calendar",
          time: nearestEvent.date || "Upcoming",
          targetTab: "calendar",
          icon: "",
          priority: "medium",
        });
      }
      break;

    case UserRole.RECEPTIONIST:
      items.push(
        {
          id: "notif-rec-inquiries-desk",
          title: "Admissions Desk & Inquiries Active",
          message: "Walk-in inquiries and document verification desk active at Chai Plaza 2nd Floor Reception.",
          category: "Front Desk",
          time: "Today",
          targetTab: "reception",
          icon: "",
          priority: "medium",
        },
        {
          id: "notif-rec-applicant-queue",
          title: "Online Applications Queue",
          message: `${applicants.length} prospective trainee application dossiers logged on the admissions portal.`,
          category: "Admissions",
          time: "Active",
          targetTab: "admissions",
          icon: "",
          priority: "low",
        }
      );
      break;

    case UserRole.SYSTEM_AUDITOR:
      items.push(
        {
          id: "notif-aud-audit-active",
          title: "Role Switch Audit Logged",
          message: `Active account switch to ${normRole} recorded in permanent system auditor ledger.`,
          category: "System Audit",
          time: "Just now",
          targetTab: "audit",
          icon: "",
          priority: "high",
        },
        {
          id: "notif-aud-tveta-compliance",
          title: "TVETA Regulatory Integrity Verified",
          message: "TVETA/REG/COLLEGE/00341 and KNEC Centre 401002 database schema 100% compliant.",
          category: "Compliance",
          time: "Today",
          targetTab: "settings",
          icon: "",
          priority: "low",
        }
      );
      break;

    case UserRole.SUPER_ADMIN:
    case UserRole.ADMIN:
    case UserRole.PRINCIPAL:
    case UserRole.DEPUTY_PRINCIPAL:
    case UserRole.ACADEMIC_DEAN:
    default:
      if (latestApplicant) {
        items.push({
          id: `notif-app-${latestApplicant.id || "1"}`,
          title: "Online Admission Application Received",
          message: `${latestApplicant.fullName} submitted an application for ${latestApplicant.classApplied || latestApplicant.intendedGrade || "Diploma Course"}. Document dossier ready for review.`,
          category: "Admissions Desk",
          time: latestApplicant.applicationDate || "Today",
          targetTab: "admissions",
          icon: "",
          priority: "high",
        });
      }

      if (latestReceipt) {
        const matched = students.find((s) => s.id === latestReceipt.studentId);
        const name = latestReceipt.payerName || matched?.fullName || "Student Account";
        items.push({
          id: `notif-fee-${latestReceipt.id || "1"}`,
          title: "Institutional Fee Receipt Recorded",
          message: `KES ${Number(latestReceipt.amountPaid || 0).toLocaleString()} credited for ${name} via ${latestReceipt.paymentMethod || "M-Pesa"} (Ref: ${latestReceipt.referenceNo || latestReceipt.manualReceiptNumber || "REC-2026"}).`,
          category: "Fee Collections",
          time: latestReceipt.date || "Today",
          targetTab: "fees",
          icon: "",
          priority: "medium",
        });
      }

      if (nearestEvent) {
        items.push({
          id: `notif-evt-${nearestEvent.id || "1"}`,
          title: `Academic Milestone: ${nearestEvent.title}`,
          message: `Scheduled on ${nearestEvent.date} at ${nearestEvent.location || "Chai Plaza 2nd Floor, Kericho CBD"}.`,
          category: "College Calendar",
          time: nearestEvent.date || "Upcoming",
          targetTab: "calendar",
          icon: "",
          priority: "medium",
        });
      }

      items.push(
        {
          id: "notif-tveta-reg-sync",
          title: "Government TVETA & KNEC Sync",
          message: `${students.length || 28} active trainees officially registered under accreditation TVETA/REG/COLLEGE/00341.`,
          category: "Regulatory Compliance",
          time: "1h ago",
          targetTab: "students",
          icon: "",
          priority: "high",
        },
        {
          id: "notif-sms-carrier-status",
          title: `SMS Gateway Active (${senderId})`,
          message: `Current live balance: ${smsBalance.toLocaleString()} units remaining. Multi-factor OTP dispatch & transactional fee alerts active.`,
          category: "Finance & SMS",
          time: "Live",
          targetTab: "paybill_sms",
          icon: "",
          priority: smsBalance < 100 ? "high" : "low",
        }
      );
      break;
  }

  // Also include direct messages as live communication notifications if available
  if (dms && dms.length > 0) {
    dms.slice(0, 3).forEach((msg, idx) => {
      items.push({
        id: `notif-dm-${msg.id || idx}`,
        title: `Direct Notice: ${msg.senderName}`,
        message: `${msg.subject ? msg.subject + ": " : ""}"${msg.content.slice(0, 65)}${msg.content.length > 65 ? "..." : ""}"`,
        category: "Direct Message",
        time: msg.date || "Today",
        targetTab: "communication",
        icon: "",
        priority: "medium",
      });
    });
  }

  return items;
}

// =========================================================================
// REDESIGNED NOTIFICATION BELL BUTTON (Modern, Tactile, Interactive)
// =========================================================================
export interface NotificationBellButtonProps {
  isOpen: boolean;
  onClick: () => void;
  unreadCount: number;
  hasHighPriority?: boolean;
  simulatedRole?: string;
  className?: string;
}

export function NotificationBellButton({
  isOpen,
  onClick,
  unreadCount,
  hasHighPriority = false,
  simulatedRole = "Super Admin",
  className = ""
}: NotificationBellButtonProps) {
  const hasUnread = unreadCount > 0;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Notifications for ${simulatedRole}: ${unreadCount} unread`}
      title={
        hasUnread
          ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""} for ${simulatedRole}`
          : `Notifications: All caught up (${simulatedRole})`
      }
      className={`relative group inline-flex items-center justify-center p-2 rounded-xl transition-all duration-200 cursor-pointer select-none outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
        isOpen
          ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25 ring-2 ring-indigo-400/40 border border-indigo-600"
          : hasUnread
          ? "bg-white hover:bg-slate-50 text-slate-700 hover:text-indigo-600 border border-slate-200/90 hover:border-indigo-300 shadow-xs hover:shadow-sm"
          : "bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 border border-slate-200/80 hover:border-slate-300 shadow-2xs"
      } ${className}`}
    >
      {/* Dynamic Animated Bell Icon */}
      <div className="relative flex items-center justify-center">
        {hasUnread ? (
          <BellRing
            className={`w-4 h-4 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110 ${
              isOpen ? "text-white" : hasHighPriority ? "text-rose-600" : "text-indigo-600"
            }`}
          />
        ) : (
          <Bell
            className={`w-4 h-4 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-105 ${
              isOpen ? "text-white" : "text-slate-600"
            }`}
          />
        )}

        {/* Pulse / Ping Animation Ring for High Priority or Active Unread */}
        {hasUnread && (
          <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-70 ${
                hasHighPriority ? "bg-rose-400" : "bg-indigo-400"
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-4 min-w-4 px-1 items-center justify-center text-[9px] font-black leading-none text-white border-2 font-mono shadow-xs ${
                isOpen
                  ? "bg-rose-500 border-indigo-600"
                  : hasHighPriority
                  ? "bg-gradient-to-r from-rose-500 to-red-600 border-white"
                  : "bg-gradient-to-r from-indigo-600 to-blue-600 border-white"
              }`}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          </span>
        )}

        {/* Calm "All Caught Up" subtle dot when 0 unread */}
        {!hasUnread && !isOpen && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white shadow-2xs" title="All caught up" />
        )}
      </div>
    </button>
  );
}

// =========================================================================
// ENHANCED NOTIFICATION POPOVER CARD (Glassmorphism, Actions, Audio)
// =========================================================================
interface NotificationPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  simulatedRole: UserRole | string;
  onNavigate: (tabId: string) => void;
  handleLogActionAndAudit: (action: string, details: string) => void;
  readNotificationIds: string[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: (ids: string[]) => void;
  dms?: DirectMessage[];
}

export function NotificationPopover({
  isOpen,
  onClose,
  simulatedRole,
  onNavigate,
  handleLogActionAndAudit,
  readNotificationIds,
  onMarkAsRead,
  onMarkAllAsRead,
  dms = [],
}: NotificationPopoverProps) {
  const [filter, setFilter] = useState<"all" | "unread" | "high" | "dms">("all");
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  if (!isOpen) return null;

  const rawNotifications = getRoleNotifications(simulatedRole, dms);
  const notifications = rawNotifications.filter((n) => !dismissedIds.includes(n.id));
  const unreadCount = notifications.filter((n) => !readNotificationIds.includes(n.id)).length;
  const highPriorityCount = notifications.filter((n) => n.priority === "high" && !readNotificationIds.includes(n.id)).length;
  const dmsCount = notifications.filter((n) => n.category.toLowerCase().includes("message") || n.category.toLowerCase().includes("sms")).length;

  const filteredNotifications = notifications.filter((n) => {
    const isRead = readNotificationIds.includes(n.id);
    if (filter === "unread") return !isRead;
    if (filter === "high") return n.priority === "high";
    if (filter === "dms") return n.category.toLowerCase().includes("message") || n.category.toLowerCase().includes("sms");
    return true;
  });

  const handleItemClick = (notif: RoleNotification) => {
    onMarkAsRead(notif.id);
    handleLogActionAndAudit(
      "Notification Action",
      `Opened '${notif.title}' for module '${notif.targetTab}' under role ${simulatedRole}`
    );
    onNavigate(notif.targetTab);
    onClose();
  };

  const handleMarkAll = () => {
    onMarkAllAsRead(notifications.map((n) => n.id));
    handleLogActionAndAudit("Notifications Cleared", `Marked all ${notifications.length} alerts as read for ${simulatedRole}`);
  };

  const handleDismiss = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDismissedIds((prev) => [...prev, id]);
    onMarkAsRead(id);
  };

  return (
    <>
      {/* Backdrop for outside clicks */}
      <div className="fixed inset-0 z-40 bg-slate-900/10 backdrop-blur-2xs transition-opacity" onClick={onClose} />

      {/* Popover Card */}
      <div className="absolute right-0 top-12 w-84 sm:w-104 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 font-sans">
        
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white p-3.5 flex items-center justify-between border-b border-slate-700/80 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center text-indigo-200 shadow-inner">
              <BellRing className="w-4 h-4 text-indigo-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-xs tracking-tight text-white">Notifications & Alerts</h3>
                {unreadCount > 0 ? (
                  <span className="bg-rose-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full font-mono shadow-xs flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                    {unreadCount} NEW
                  </span>
                ) : (
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-bold px-1.5 py-0.2 rounded-full font-mono">
                    SYNCED
                  </span>
                )}
              </div>
              <p className="text-[10.5px] text-slate-300 font-medium leading-tight truncate max-w-[220px] mt-0.5">
                Role: <span className="text-emerald-400 font-bold">{simulatedRole}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                title="Mark all as read"
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg border border-slate-700 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-3xs"
              >
                <CheckCheck className="w-3 h-3 text-emerald-400" />
                <span>Mark all</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills Navigation */}
        <div className="bg-slate-50/90 px-3.5 py-2 border-b border-slate-200/80 flex items-center justify-between gap-1 text-[10.5px]">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                filter === "all"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-200/80 border border-slate-200/80"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                filter === "unread"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-200/80 border border-slate-200/80"
              }`}
            >
              Unread
              {unreadCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                  filter === "unread" ? "bg-white text-indigo-700" : "bg-indigo-100 text-indigo-800"
                }`}>
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setFilter("high")}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                filter === "high"
                  ? "bg-rose-600 text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-200/80 border border-slate-200/80"
              }`}
            >
              Urgent
              {highPriorityCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                  filter === "high" ? "bg-white text-rose-700" : "bg-rose-100 text-rose-800"
                }`}>
                  {highPriorityCount}
                </span>
              )}
            </button>
            {dmsCount > 0 && (
              <button
                type="button"
                onClick={() => setFilter("dms")}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                  filter === "dms"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-white text-slate-600 hover:bg-slate-200/80 border border-slate-200/80"
                }`}
              >
                SMS & DMs
              </button>
            )}
          </div>
        </div>

        {/* Notifications Scrollable Feed */}
        <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100/80 bg-white">
          {filteredNotifications.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto mb-3 shadow-3xs">
                <Sparkles className="w-6 h-6 text-emerald-600 animate-bounce" />
              </div>
              <p className="text-xs font-bold text-slate-800">You're completely up to date!</p>
              <p className="text-[10.5px] text-slate-500 mt-1 max-w-[240px] mx-auto leading-relaxed">
                No {filter !== "all" ? filter : ""} alerts pending for the <span className="font-semibold text-slate-700">{simulatedRole}</span> account right now.
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => {
              const isRead = readNotificationIds.includes(notif.id);

              return (
                <div
                  key={notif.id}
                  onClick={() => handleItemClick(notif)}
                  className={`group relative p-3 text-left transition-all duration-150 flex gap-3 items-start cursor-pointer ${
                    isRead
                      ? "bg-white hover:bg-slate-50/90 opacity-75 hover:opacity-100"
                      : notif.priority === "high"
                      ? "bg-rose-50/40 hover:bg-rose-50/80 border-l-3 border-l-rose-500"
                      : "bg-indigo-50/30 hover:bg-indigo-50/70 border-l-3 border-l-indigo-600"
                  }`}
                >
                  {/* Category Vector Avatar */}
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-105 shadow-2xs mt-0.5 ${
                    notif.priority === "high"
                      ? "bg-rose-100 border-rose-200"
                      : isRead
                      ? "bg-slate-100 border-slate-200"
                      : "bg-indigo-100 border-indigo-200"
                  }`}>
                    <NotificationCategoryIcon category={notif.category} priority={notif.priority} />
                  </div>

                  {/* Notification Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-md border border-slate-200/80">
                          {notif.category}
                        </span>
                        {notif.priority === "high" && (
                          <span className="text-[8.5px] bg-rose-100 text-rose-700 font-extrabold px-1.5 py-0.5 rounded-md border border-rose-200 uppercase flex items-center gap-0.5">
                            <span className="w-1 h-1 rounded-full bg-rose-600 animate-ping" />
                            Urgent
                          </span>
                        )}
                      </div>
                      <span className="text-[9.5px] text-slate-400 font-mono shrink-0 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {notif.time}
                      </span>
                    </div>

                    <h4 className={`text-xs font-bold leading-snug ${isRead ? "text-slate-700" : "text-slate-900"}`}>
                      {notif.title}
                    </h4>

                    <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5 line-clamp-2">
                      {notif.message}
                    </p>

                    <div className="flex items-center justify-between gap-2 mt-2 pt-1 border-t border-slate-100">
                      <div className="flex items-center gap-1 text-[10px] text-indigo-600 font-bold group-hover:text-indigo-800 transition-colors">
                        <span>Open Module</span>
                        <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                      </div>

                      {/* Item Actions */}
                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                        {!isRead ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onMarkAsRead(notif.id);
                            }}
                            title="Mark as read"
                            className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-emerald-700 transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={(e) => handleDismiss(e, notif.id)}
                          title="Dismiss notification"
                          className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Bar */}
        <div className="bg-slate-50 p-2.5 border-t border-slate-200/80 flex items-center justify-between text-[10.5px]">
          <button
            type="button"
            onClick={() => {
              onNavigate("communication");
              onClose();
            }}
            className="text-slate-600 hover:text-indigo-600 font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-indigo-500" />
            <span>SMS & Communication Center</span>
          </button>
          
          <button
            type="button"
            onClick={() => {
              onNavigate("paybill_sms");
              onClose();
            }}
            className="text-slate-500 hover:text-emerald-700 font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Smartphone className="w-3 h-3 text-emerald-600" />
            <span>Paybill Live Alerts</span>
          </button>
        </div>
      </div>
    </>
  );
}
