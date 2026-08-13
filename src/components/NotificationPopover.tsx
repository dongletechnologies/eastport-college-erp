import React, { useState } from "react";
import {
  Bell,
  Check,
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
  AlertCircle
} from "lucide-react";
import { UserRole, DirectMessage } from "../types";

function NotificationCategoryIcon({ category, priority }: { category: string; priority?: string }) {
  const cat = (category || "").toLowerCase();

  if (cat.includes("health") || cat.includes("medical") || cat.includes("dispensary") || cat.includes("clinic")) {
    return <Activity className="w-3.5 h-3.5 text-emerald-700" />;
  }
  if (cat.includes("fleet") || cat.includes("route") || cat.includes("transport")) {
    return <Bus className="w-3.5 h-3.5 text-slate-700" />;
  }
  if (cat.includes("fee") || cat.includes("payment") || cat.includes("finance") || cat.includes("ledger")) {
    return <Wallet className="w-3.5 h-3.5 text-emerald-700" />;
  }
  if (cat.includes("exam") || cat.includes("academic") || cat.includes("assignment") || cat.includes("grade")) {
    return <ClipboardCheck className="w-3.5 h-3.5 text-slate-700" />;
  }
  if (cat.includes("attendance") || cat.includes("rollbook")) {
    return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />;
  }
  if (cat.includes("time") || cat.includes("schedule")) {
    return <Clock className="w-3.5 h-3.5 text-slate-700" />;
  }
  if (cat.includes("inventory") || cat.includes("procurement") || cat.includes("supply") || cat.includes("store")) {
    return <Package className="w-3.5 h-3.5 text-slate-700" />;
  }
  if (cat.includes("library") || cat.includes("loan") || cat.includes("catalog")) {
    return <BookOpen className="w-3.5 h-3.5 text-slate-700" />;
  }
  if (cat.includes("gate") || cat.includes("security") || cat.includes("safety") || cat.includes("audit") || cat.includes("compliance")) {
    return <ShieldCheck className="w-3.5 h-3.5 text-slate-700" />;
  }
  if (cat.includes("message") || cat.includes("comm") || cat.includes("sms") || cat.includes("front desk") || cat.includes("delivery")) {
    return <Mail className="w-3.5 h-3.5 text-slate-700" />;
  }
  if (cat.includes("boarding") || cat.includes("hostel") || cat.includes("maintenance") || cat.includes("operations") || cat.includes("human resources")) {
    return <Building2 className="w-3.5 h-3.5 text-slate-700" />;
  }

  if (priority === "high") {
    return <AlertCircle className="w-3.5 h-3.5 text-rose-600" />;
  }

  return <Bell className="w-3.5 h-3.5 text-slate-700" />;
}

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

export function getRoleNotifications(
  role: UserRole | string,
  dms: DirectMessage[] = []
): RoleNotification[] {
  const normRole = String(role);
  const items: RoleNotification[] = [];

  // Generate role-specific notifications
  switch (normRole) {
    case UserRole.NURSE:
      items.push(
        {
          id: "notif-nurse-1",
          title: "Student Clinic Visits Checked In",
          message: "2 pupils checked in at school dispensary today (1 headache treated, 1 asthma monitoring).",
          category: "Health & Clinic",
          time: "10m ago",
          targetTab: "health",
          icon: "⚕️",
          priority: "high",
        },
        {
          id: "notif-nurse-2",
          title: "Asthma Emergency Protocol Active",
          message: "Kelvin Kuria (Diploma Bus Admin - Yr 2) inhaler refill logged in medical dossier.",
          category: "Medical Alert",
          time: "1h ago",
          targetTab: "health",
          icon: "💊",
          priority: "high",
        },
        {
          id: "notif-nurse-3",
          title: "Dispensary Stock Reorder Notice",
          message: "First-aid bandages and antiseptic syrup inventory level low.",
          category: "Supplies",
          time: "3h ago",
          targetTab: "health",
          icon: "📦",
          priority: "medium",
        }
      );
      break;

    case UserRole.TRANSPORT_MANAGER:
      items.push(
        {
          id: "notif-transport-1",
          title: "Bus Fleet Maintenance Due",
          message: "Bus KA-SHULE-BUS01 (62-Seater) reached 10,000 km threshold. Routine service required.",
          category: "Fleet Logistics",
          time: "15m ago",
          targetTab: "transport",
          icon: "🚌",
          priority: "high",
        },
        {
          id: "notif-transport-2",
          title: "Route A Transit Roster Updated",
          message: "3 new students added to Ruiru-Thika Expressway morning & evening pickup schedule.",
          category: "Route Assignment",
          time: "2h ago",
          targetTab: "transport",
          icon: "🗺️",
          priority: "medium",
        },
        {
          id: "notif-transport-3",
          title: "Driver Sobriety & Governor Log",
          message: "Morning speed-governor and driver sobriety audit verified 100% compliant across 4 buses.",
          category: "Safety Audit",
          time: "4h ago",
          targetTab: "transport",
          icon: "🛡️",
          priority: "low",
        }
      );
      break;

    case UserRole.ACCOUNTANT:
      items.push(
        {
          id: "notif-acc-1",
          title: "Unpaid Fee Balances Alert",
          message: "18 student accounts have outstanding fee balances > KES 15,000. Outbound SMS queue ready.",
          category: "Fee Ledgers",
          time: "5m ago",
          targetTab: "fees",
          icon: "💵",
          priority: "high",
        },
        {
          id: "notif-acc-2",
          title: "M-Pesa Auto-Reconciliation",
          message: "14 M-Pesa Paybill notifications auto-reconciled with student ledgers (KES 142,000).",
          category: "Payments",
          time: "30m ago",
          targetTab: "fees",
          icon: "📱",
          priority: "medium",
        },
        {
          id: "notif-acc-3",
          title: "Pending Expense Voucher",
          message: "Voucher PV-2026-08 (Lab Supplies - KES 35,000) awaiting disbursement authorization.",
          category: "Procurement",
          time: "1h ago",
          targetTab: "procurement",
          icon: "📑",
          priority: "high",
        }
      );
      break;

    case UserRole.TEACHER:
    case UserRole.CLASS_TEACHER:
      items.push(
        {
          id: "notif-tch-1",
          title: "TVETA / Modular Marks Deadline",
          message: "Semester 1 TVETA / Modular Assessment scores for Diploma Year 2 due in 2 days. 8 course units completed.",
          category: "Examinations",
          time: "20m ago",
          targetTab: "exams",
          icon: "📝",
          priority: "high",
        },
        {
          id: "notif-tch-2",
          title: "Classroom Rollbook Alert",
          message: "3 pupils marked absent in morning roll call. Automatic parent SMS dispatched.",
          category: "Attendance",
          time: "1h ago",
          targetTab: "attendance",
          icon: "📋",
          priority: "medium",
        },
        {
          id: "notif-tch-3",
          title: "Lesson Substitution Cover",
          message: "Allocated to cover Mathematics lesson for Tr. James in Stream 7B at 11:00 AM.",
          category: "Timetabling",
          time: "3h ago",
          targetTab: "timetabling",
          icon: "🔄",
          priority: "medium",
        }
      );
      break;

    case UserRole.PARENT:
      items.push(
        {
          id: "notif-par-1",
          title: "Term 1 Tuition Fee Notice",
          message: "Outstanding tuition balance for Kelvin Kuria: KES 12,500 due on 15th April. Pay via Paybill 247247.",
          category: "Fee Statement",
          time: "10m ago",
          targetTab: "fees",
          icon: "💳",
          priority: "high",
        },
        {
          id: "notif-par-2",
          title: "Dispensary Check-In Notice",
          message: "Kelvin checked in at school clinic at 10:15 AM (Mild headache). Treated & returned to class.",
          category: "Welfare",
          time: "1h ago",
          targetTab: "health",
          icon: "⚕️",
          priority: "medium",
        },
        {
          id: "notif-par-3",
          title: "Morning Transit Alert",
          message: "Kelvin boarded Route A Bus at 06:45 AM and arrived safely at school gate at 07:22 AM.",
          category: "Transport",
          time: "3h ago",
          targetTab: "transport",
          icon: "🚌",
          priority: "low",
        },
        {
          id: "notif-par-4",
          title: "Modular Transcript Ready",
          message: "Mid-Semester Assessment Progress Transcript for Kelvin Kuria is ready to view.",
          category: "Academics",
          time: "Yesterday",
          targetTab: "reports",
          icon: "📊",
          priority: "medium",
        }
      );
      break;

    case UserRole.STUDENT:
      items.push(
        {
          id: "notif-std-1",
          title: "Engineering Mathematics Module Assignment Due",
          message: "Calculus & Linear Algebra assignment due this Friday at 5:00 PM.",
          category: "Assignments",
          time: "15m ago",
          targetTab: "assignments",
          icon: "📐",
          priority: "high",
        },
        {
          id: "notif-std-2",
          title: "Library Loan Return Due",
          message: "'Secondary Physics Vol 2' borrowed from main library due for return in 2 days.",
          category: "Library",
          time: "2h ago",
          targetTab: "library",
          icon: "📖",
          priority: "medium",
        },
        {
          id: "notif-std-3",
          title: "Exam Timetable Published",
          message: "End of Term 1 Examination timetable is out. First paper: English Language on Monday.",
          category: "Examinations",
          time: "4h ago",
          targetTab: "exams",
          icon: "📅",
          priority: "medium",
        }
      );
      break;

    case UserRole.HOSTEL_WARDEN:
      items.push(
        {
          id: "notif-warden-1",
          title: "Dormitory Roll Call Complete",
          message: "Elgon Block: 12/12 boarders present & checked in for night curfew.",
          category: "Boarding",
          time: "30m ago",
          targetTab: "hostel",
          icon: "🛏️",
          priority: "high",
        },
        {
          id: "notif-warden-2",
          title: "Room Repair Ticket Pending",
          message: "Room B-14 plumbing repair request submitted to school estate team.",
          category: "Maintenance",
          time: "2h ago",
          targetTab: "hostel",
          icon: "🛠️",
          priority: "medium",
        }
      );
      break;

    case UserRole.LIBRARIAN:
      items.push(
        {
          id: "notif-lib-1",
          title: "5 Book Loans Past Due Date",
          message: "5 student book loans overdue. Automated SMS notices queued for parent phone numbers.",
          category: "Overdue Loans",
          time: "25m ago",
          targetTab: "library",
          icon: "📚",
          priority: "high",
        },
        {
          id: "notif-lib-2",
          title: "50 New Novels Cataloged",
          message: "New set of 'Blossoms of the Savannah' setbooks accessioned into library system.",
          category: "Cataloging",
          time: "3h ago",
          targetTab: "library",
          icon: "🏷️",
          priority: "low",
        }
      );
      break;

    case UserRole.INVENTORY_OFFICER:
    case UserRole.STORE_MANAGER:
      items.push(
        {
          id: "notif-store-1",
          title: "Low Inventory Stock Alert",
          message: "A4 Printing Paper reams balance down to 12. Minimum reorder threshold is 20 reams.",
          category: "Inventory Level",
          time: "10m ago",
          targetTab: "inventory",
          icon: "📦",
          priority: "high",
        },
        {
          id: "notif-store-2",
          title: "LPO #4028 Approved",
          message: "LPO for Science Lab Reagents (KES 62,000) signed by Principal and ready for dispatch.",
          category: "Procurement",
          time: "1h ago",
          targetTab: "procurement",
          icon: "📑",
          priority: "medium",
        }
      );
      break;

    case UserRole.RECEPTIONIST:
      items.push(
        {
          id: "notif-rec-1",
          title: "3 Active Visitors at Front Desk",
          message: "3 active visitor badges issued. Visitor inquiring about Diploma & Certificate TVET enrollment.",
          category: "Front Desk",
          time: "10m ago",
          targetTab: "reception",
          icon: "📞",
          priority: "medium",
        },
        {
          id: "notif-rec-2",
          title: "Courier Package Received",
          message: "Package for HOD Mathematics received from Longhorn Publishers.",
          category: "Deliveries",
          time: "1h ago",
          targetTab: "reception",
          icon: "✉️",
          priority: "low",
        }
      );
      break;

    case UserRole.SECURITY_GUARD:
      items.push(
        {
          id: "notif-sec-1",
          title: "Delivery Vehicle Cleared at Gate",
          message: "Truck KCC-492X verified with delivery manifest and admitted at Main Gate.",
          category: "Gate Control",
          time: "15m ago",
          targetTab: "visitor_gate_book",
          icon: "🛡️",
          priority: "medium",
        },
        {
          id: "notif-sec-2",
          title: "Unclosed Visitor Pass Active",
          message: "1 visitor pass (#048 - Service Contractor) still active. Verify exit before 6:00 PM.",
          category: "Gate Book",
          time: "2h ago",
          targetTab: "visitor_gate_book",
          icon: "🔒",
          priority: "high",
        }
      );
      break;

    case UserRole.SYSTEM_AUDITOR:
      items.push(
        {
          id: "notif-aud-1",
          title: "Role Switch Audit Logged",
          message: `Active account switch to ${normRole} recorded in permanent system auditor ledger.`,
          category: "System Audit",
          time: "Just now",
          targetTab: "audit",
          icon: "🔍",
          priority: "high",
        },
        {
          id: "notif-aud-2",
          title: "Database Backup Status",
          message: "Nightly encrypted Postgres database snapshot completed with 100% hash integrity.",
          category: "Compliance",
          time: "2h ago",
          targetTab: "settings",
          icon: "💾",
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
      items.push(
        {
          id: "notif-admin-1",
          title: "Morning Attendance Summary",
          message: "Roll call recorded across all active streams. Overall student attendance rate: 96.4%.",
          category: "Operations",
          time: "10m ago",
          targetTab: "attendance",
          icon: "🏫",
          priority: "medium",
        },
        {
          id: "notif-admin-2",
          title: "Government NEMIS Sync Completed",
          message: "MOE NEMIS UPI records synchronized. 100% student enrollment verified.",
          category: "Compliance",
          time: "1h ago",
          targetTab: "reports",
          icon: "📢",
          priority: "high",
        },
        {
          id: "notif-admin-3",
          title: "Pending Staff Leave Application",
          message: "Tr. Mercy Chebet applied for 3 days medical leave. Awaiting principal review.",
          category: "Human Resources",
          time: "2h ago",
          targetTab: "teachers",
          icon: "📄",
          priority: "medium",
        }
      );
      break;
  }

  // Also include direct messages as live communication notifications if available
  if (dms && dms.length > 0) {
    dms.slice(0, 2).forEach((msg, idx) => {
      items.push({
        id: `notif-dm-${msg.id || idx}`,
        title: `Message from ${msg.senderName}`,
        message: `${msg.subject}: "${msg.content.slice(0, 60)}${msg.content.length > 60 ? "..." : ""}"`,
        category: "Direct Message",
        time: msg.date || "Today",
        targetTab: "communication",
        icon: "✉️",
        priority: "medium",
      });
    });
  }

  return items;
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
  const [filter, setFilter] = useState<"all" | "unread" | "high">("all");

  if (!isOpen) return null;

  const notifications = getRoleNotifications(simulatedRole, dms);
  const unreadCount = notifications.filter((n) => !readNotificationIds.includes(n.id)).length;

  const filteredNotifications = notifications.filter((n) => {
    const isRead = readNotificationIds.includes(n.id);
    if (filter === "unread") return !isRead;
    if (filter === "high") return n.priority === "high";
    return true;
  });

  const handleItemClick = (notif: RoleNotification) => {
    onMarkAsRead(notif.id);
    handleLogActionAndAudit(
      "Notification Opened",
      `Opened alert '${notif.title}' for tab '${notif.targetTab}' under role ${simulatedRole}`
    );
    onNavigate(notif.targetTab);
    onClose();
  };

  const handleMarkAll = () => {
    onMarkAllAsRead(notifications.map((n) => n.id));
    handleLogActionAndAudit("Notifications Cleared", `Marked all ${notifications.length} alerts as read`);
  };

  return (
    <>
      {/* Backdrop for closing popover when clicking outside */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Popover Card */}
      <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 font-sans">
        
        {/* Header Bar */}
        <div className="bg-slate-900 text-white p-3.5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200">
              <Bell className="w-3.5 h-3.5 text-slate-200" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-extrabold text-xs text-white">Notifications & Alerts</h3>
                {unreadCount > 0 && (
                  <span className="bg-rose-600 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full font-mono">
                    {unreadCount} NEW
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 font-medium leading-tight truncate max-w-[210px]">
                Active Role: <span className="text-emerald-400 font-bold">{simulatedRole}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Pills & Actions */}
        <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 flex items-center justify-between text-[10px]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                filter === "all"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-200/80 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                filter === "unread"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-200/80 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Unread ({unreadCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("high")}
              className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                filter === "high"
                  ? "bg-slate-900 text-rose-300 border border-slate-700 shadow-2xs"
                  : "bg-slate-200/80 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Priority
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="text-slate-700 hover:text-emerald-700 font-bold flex items-center gap-0.5 cursor-pointer hover:underline"
            >
              <Check className="w-3 h-3" /> Mark all read
            </button>
          )}
        </div>

        {/* Notifications List Scrollable Area */}
        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
          {filteredNotifications.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <Check className="w-6 h-6 mx-auto text-emerald-600/70 mb-2" />
              <p className="text-xs font-bold text-slate-600">All caught up!</p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                No {filter !== "all" ? filter : ""} notifications for the {simulatedRole} role right now.
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => {
              const isRead = readNotificationIds.includes(notif.id);

              return (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => handleItemClick(notif)}
                  className={`w-full p-2.5 text-left transition-colors flex gap-2.5 items-start group cursor-pointer ${
                    isRead ? "bg-white hover:bg-slate-50/80 opacity-80" : "bg-slate-50/90 hover:bg-slate-100/90 border-l-2 border-l-slate-800"
                  }`}
                >
                  {/* Category Reduced Vector Icon */}
                  <div className="w-6 h-6 rounded-md bg-slate-100 border border-slate-200/80 flex items-center justify-center shrink-0 group-hover:bg-slate-200/70 transition-colors mt-0.5">
                    <NotificationCategoryIcon category={notif.category} priority={notif.priority} />
                  </div>

                  {/* Notification Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-700 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                        {notif.category}
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono shrink-0">{notif.time}</span>
                    </div>

                    <h4 className={`text-xs font-bold leading-tight ${isRead ? "text-slate-700" : "text-slate-900"}`}>
                      {notif.title}
                    </h4>

                    <p className="text-[11px] text-slate-500 leading-normal mt-0.5 line-clamp-2">
                      {notif.message}
                    </p>

                    <div className="flex items-center gap-1 mt-1 text-[9.5px] text-slate-700 font-bold group-hover:text-emerald-700 transition-colors">
                      <span>Open Module</span>
                      <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-emerald-700 transition-colors" />
                    </div>
                  </div>

                  {/* Priority / Unread Dot */}
                  <div className="flex flex-col items-end gap-1 shrink-0 mt-0.5">
                    {!isRead && (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-800 ring-2 ring-slate-200"></span>
                    )}
                    {notif.priority === "high" && (
                      <span className="text-[8px] bg-slate-100 text-rose-700 font-bold px-1 py-0.2 rounded border border-slate-200 uppercase">
                        High
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Bar */}
        <div className="bg-slate-50 p-2.5 border-t border-slate-200 flex items-center justify-between text-[10px]">
          <button
            type="button"
            onClick={() => {
              onNavigate("communication");
              onClose();
            }}
            className="text-slate-600 hover:text-slate-900 font-bold flex items-center gap-1 cursor-pointer"
          >
            <Mail className="w-3 h-3 text-slate-500" />
            <span>Open Communications & SMS Portal</span>
          </button>
          
          <span className="text-slate-400 font-mono text-[9px]">
            {notifications.length} alerts synced
          </span>
        </div>
      </div>
    </>
  );
}
