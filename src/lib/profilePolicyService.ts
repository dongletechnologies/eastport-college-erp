/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Profile Field Editing Policy & Access Governance Service
 * Eastport International College ERP
 * 
 * Allows Administrators to configure granular permissions on which profile
 * sections can be edited by non-admin users (Students, Staff, Parents),
 * such as locking student legal names, phone numbers for SMS OTP, national IDs, etc.
 */

import { ProfileFieldEditPolicy, DEFAULT_PROFILE_FIELD_EDIT_POLICY } from "../types";
import { EastportCollegeDatabase } from "../db";

const PROFILE_POLICY_KEY = "eastport_profile_edit_policy_v1";

export class ProfilePolicyService {
  /**
   * Fetch current active profile editing policies (with fallback to default safe rules)
   */
  public static getPolicy(): ProfileFieldEditPolicy {
    try {
      const stored = EastportCollegeDatabase.get<ProfileFieldEditPolicy>("profile_edit_policy" as any);
      if (stored) {
        return { ...DEFAULT_PROFILE_FIELD_EDIT_POLICY, ...stored };
      }
      if (typeof window !== "undefined") {
        const local = localStorage.getItem(PROFILE_POLICY_KEY);
        if (local) {
          const parsed = JSON.parse(local);
          return { ...DEFAULT_PROFILE_FIELD_EDIT_POLICY, ...parsed };
        }
      }
    } catch (e) {
      console.warn("Error reading profile field edit policy:", e);
    }
    return DEFAULT_PROFILE_FIELD_EDIT_POLICY;
  }

  /**
   * Save and persist updated profile editing policies across local storage and database state
   */
  public static savePolicy(policy: ProfileFieldEditPolicy, updatedBy: string = "Administrator"): void {
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(PROFILE_POLICY_KEY, JSON.stringify(policy));
      }
      EastportCollegeDatabase.save("profile_edit_policy" as any, policy);
      EastportCollegeDatabase.logAction(
        "Update Profile Field Edit Policy",
        updatedBy,
        `Updated profile editing permissions: Student Phone Edit=${policy.allowStudentPhoneEdit ? "ALLOWED" : "LOCKED"}, Student Name Edit=${policy.allowStudentNameEdit ? "ALLOWED" : "LOCKED"}, Staff Phone Edit=${policy.allowStaffPhoneEdit ? "ALLOWED" : "LOCKED"}`,
        "Administration"
      );
    } catch (e) {
      console.error("Error saving profile field edit policy:", e);
    }
  }

  /**
   * Reset policies to factory default security settings
   */
  public static resetToDefaults(updatedBy: string = "Administrator"): ProfileFieldEditPolicy {
    this.savePolicy(DEFAULT_PROFILE_FIELD_EDIT_POLICY, updatedBy);
    return DEFAULT_PROFILE_FIELD_EDIT_POLICY;
  }
}
