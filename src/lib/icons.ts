/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Eastport International College Portal - Type-Safe Icon Registry & Safe Fallback System
 */

import React from "react";
import * as LucideIcons from "lucide-react";
import { HelpCircle, AlertCircle, Sparkles } from "lucide-react";

export type IconName = keyof typeof LucideIcons;

/**
 * Safely resolves a Lucide icon by name or component reference.
 * Returns the resolved LucideIcon component, falling back to HelpCircle if invalid/undefined.
 */
export function getSafeIcon(iconInput: any): React.ComponentType<any> {
  if (typeof iconInput === "function" || (typeof iconInput === "object" && iconInput !== null)) {
    return iconInput;
  }
  if (typeof iconInput === "string" && iconInput in LucideIcons) {
    return (LucideIcons as any)[iconInput];
  }
  return HelpCircle;
}

/**
 * Common App Module Icon Registry for Safe Navigation Mapping
 */
export const SafeIconMap: Record<string, React.ComponentType<any>> = {
  dashboard: LucideIcons.LayoutDashboard,
  students: LucideIcons.Users,
  teachers: LucideIcons.Briefcase,
  academics: LucideIcons.BookOpen,
  finance: LucideIcons.CreditCard,
  exams: LucideIcons.Award,
  timetable: LucideIcons.CalendarClock,
  attendance: LucideIcons.Fingerprint,
  developer_controls: LucideIcons.Wrench,
  settings: LucideIcons.Settings,
  default: HelpCircle
};
