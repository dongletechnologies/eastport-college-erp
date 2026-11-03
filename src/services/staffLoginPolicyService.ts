/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Staff Authentication & Login Method Governance Service
 * Eastport International Training College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Enforces institutional security policy:
 * 1. By default, regular staff logins are STRICTLY by Staff ID / Employee Number (EMP No / TSC No) + Password/PIN.
 * 2. Regular staff login by phone number is disabled by default.
 * 3. Regular staff login by email is disabled by default.
 * 4. Super Admin (Developer) is EXEMPT and can log in via assigned ID, Phone Number, and Email.
 * 5. Provides clean toggle controls for administrators to enable phone/email login for staff in the future.
 */

import { StaffLoginPolicy, DEFAULT_STAFF_LOGIN_POLICY, UserAccount, Staff, UserRole } from "../types";
import { EastportCollegeDatabase } from "../db";
import { getDeveloperConfig } from "../lib/userProfileSync";

const STAFF_LOGIN_POLICY_KEY = "eastport_staff_login_policy_v1";

export interface StaffLoginValidationResult {
  allowed: boolean;
  isStaffTarget: boolean;
  isSuperAdmin: boolean;
  matchedMethod: "staffId" | "phone" | "email" | "unknown";
  blockedReason?: string;
  message?: string;
  suggestedAction?: string;
}

export class StaffLoginPolicyService {
  /**
   * Fetch active staff login policy
   */
  public static getPolicy(): StaffLoginPolicy {
    try {
      const stored = localStorage.getItem(STAFF_LOGIN_POLICY_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return { ...DEFAULT_STAFF_LOGIN_POLICY, ...parsed };
      }
    } catch {
      // ignore
    }
    const dbStored = EastportCollegeDatabase.get<StaffLoginPolicy>("staff_login_policy");
    if (dbStored) {
      return { ...DEFAULT_STAFF_LOGIN_POLICY, ...dbStored };
    }
    return { ...DEFAULT_STAFF_LOGIN_POLICY };
  }

  /**
   * Save staff login policy
   */
  public static savePolicy(policy: StaffLoginPolicy, updatedBy = "Super Admin"): StaffLoginPolicy {
    const updated: StaffLoginPolicy = {
      ...policy,
      lastUpdated: new Date().toISOString(),
      updatedBy
    };
    try {
      localStorage.setItem(STAFF_LOGIN_POLICY_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    EastportCollegeDatabase.save("staff_login_policy", updated);
    EastportCollegeDatabase.logAction(
      "Staff Login Policy Updated",
      updatedBy,
      `Updated staff login policy (Allow Phone: ${updated.allowPhoneNumber}, Allow Email: ${updated.allowEmail})`,
      "Authentication Governance"
    );
    return updated;
  }

  /**
   * Reset staff login policy to strict defaults
   */
  public static resetToDefaults(updatedBy = "Super Admin"): StaffLoginPolicy {
    return this.savePolicy(DEFAULT_STAFF_LOGIN_POLICY, updatedBy);
  }

  /**
   * Check if a given identifier, account, or role represents Super Admin (Developer)
   */
  public static isSuperAdmin(
    account?: UserAccount | null,
    rawInput?: string,
    role?: UserRole | string
  ): boolean {
    const cleanInput = (rawInput || "").trim().toLowerCase();
    const devConfig = getDeveloperConfig();

    // Check dynamic saved developer config
    if (devConfig) {
      const devPhoneDigits = devConfig.phone ? devConfig.phone.replace(/\D/g, "") : "";
      const inputDigits = cleanInput.replace(/\D/g, "");
      if (devPhoneDigits && inputDigits && (inputDigits === devPhoneDigits || inputDigits.slice(-8) === devPhoneDigits.slice(-8))) {
        return true;
      }
      if (devConfig.email && cleanInput === devConfig.email.toLowerCase()) {
        return true;
      }
      if (devConfig.id && cleanInput === devConfig.id.toLowerCase()) {
        return true;
      }
      if (devConfig.employeeNo && cleanInput === devConfig.employeeNo.toLowerCase()) {
        return true;
      }
    }

    // Check known developer / superadmin tokens
    if (
      cleanInput === "dongletechnologies@gmail.com" ||
      cleanInput === "nyabuto@eastportcollege.ac.ke" ||
      cleanInput === "nyabuto" ||
      cleanInput === "dev-001" ||
      cleanInput === "dev001" ||
      cleanInput === "dev" ||
      cleanInput === "developer" ||
      cleanInput === "usr-superadmin" ||
      cleanInput === "usr-superadmin-nyabuto" ||
      cleanInput === "admin@eastportcollege.ac.ke" ||
      cleanInput === "obiye@eastportcollege.ac.ke" ||
      cleanInput === "obiye" ||
      cleanInput === "admin" ||
      cleanInput === "0701863116" ||
      cleanInput === "+254701863116" ||
      cleanInput === "254701863116" ||
      cleanInput === "0704247729" ||
      cleanInput === "+254704247729" ||
      cleanInput === "254704247729" ||
      cleanInput === "kevin.obiye@eastportcollege.ac.ke" ||
      cleanInput === "usr-admin-obiye" ||
      cleanInput === "adm-obiye-001" ||
      cleanInput === "purity" ||
      cleanInput === "purity wanjiru" ||
      cleanInput === "purity.wanjiru@dongletechnologies.co.ke" ||
      cleanInput === "purity@eastportcollege.ac.ke" ||
      cleanInput === "usr-admin-purity" ||
      cleanInput === "dng-adm-002" ||
      cleanInput === "adm-purity-002" ||
      cleanInput === "0795227216" ||
      cleanInput === "+254795227216" ||
      cleanInput === "254795227216"
    ) {
      return true;
    }

    // Check account role
    if (account) {
      if (account.role === UserRole.SUPER_ADMIN || account.role === UserRole.SYSTEM_DEVELOPER) return true;
      if (typeof account.role === "string" && ((account.role as string).toLowerCase().includes("super admin") || (account.role as string).toLowerCase().includes("system developer"))) return true;
      if (
        account.id === "USR-ADMIN-OBIYE" ||
        account.id === "USR-SUPERADMIN" ||
        account.id === "USR-ADMIN-PURITY" ||
        account.employeeNo === "DNG-ADM-002" ||
        account.employeeNo === "ADM-PURITY-002" ||
        account.phone === "0701863116" ||
        account.phone === "0704247729" ||
        account.phone === "0795227216" ||
        (account.fullName && (account.fullName.toLowerCase().includes("obiye") || account.fullName.toLowerCase().includes("nyabuto") || account.fullName.toLowerCase().includes("purity")))
      ) return true;
      if (
        account.email && (
          account.email.toLowerCase() === "dongletechnologies@gmail.com" ||
          account.email.toLowerCase() === "nyabuto@eastportcollege.ac.ke" ||
          account.email.toLowerCase() === "admin@eastportcollege.ac.ke" ||
          account.email.toLowerCase() === "obiye@eastportcollege.ac.ke" ||
          account.email.toLowerCase() === "kevin.obiye@eastportcollege.ac.ke" ||
          account.email.toLowerCase().includes("purity.wanjiru") ||
          account.email.toLowerCase().includes("purity@eastportcollege")
        )
      ) return true;
      if (devConfig.email && account.email && account.email.toLowerCase() === devConfig.email.toLowerCase()) return true;
      if (devConfig.phone && account.phone && account.phone.replace(/\D/g, "") === devConfig.phone.replace(/\D/g, "")) return true;
    }

    if (
      role === UserRole.SUPER_ADMIN ||
      role === UserRole.SYSTEM_DEVELOPER ||
      (typeof role === "string" && (role.toLowerCase().includes("super admin") || role.toLowerCase().includes("system developer")))
    ) {
      return true;
    }

    return false;
  }

  /**
   * Classify user input string format
   */
  public static detectInputFormat(input: string): "email" | "phone" | "idOrStaffNo" {
    const clean = input.trim().toLowerCase();
    
    // Check if email
    if (clean.includes("@") && clean.includes(".")) {
      return "email";
    }

    // Check if mobile phone (Kenyan format: 07..., 01..., +254..., 254... or 9-12 digits without slashes)
    const digitsOnly = clean.replace(/\D/g, "");
    const hasAlpha = /[a-z]/i.test(clean);
    const hasSlash = clean.includes("/");

    if (!hasSlash && !hasAlpha && digitsOnly.length >= 8 && digitsOnly.length <= 13) {
      return "phone";
    }

    if (!hasSlash && (clean.startsWith("+254") || clean.startsWith("254") || clean.startsWith("07") || clean.startsWith("01"))) {
      return "phone";
    }

    return "idOrStaffNo";
  }

  /**
   * Validate whether a login attempt for staff is permitted under active policy
   */
  public static validateLoginAttempt(
    rawInput: string,
    resolvedTarget: {
      account?: UserAccount | null;
      staff?: Staff | null;
      role?: UserRole | string;
    },
    customPolicy?: StaffLoginPolicy
  ): StaffLoginValidationResult {
    const isSuper = this.isSuperAdmin(resolvedTarget.account, rawInput, resolvedTarget.role);

    // Super Admin (Developer) is UNRESTRICTED: can log in by ID, Phone, or Email
    if (isSuper) {
      const format = this.detectInputFormat(rawInput);
      return {
        allowed: true,
        isStaffTarget: true,
        isSuperAdmin: true,
        matchedMethod: format === "email" ? "email" : format === "phone" ? "phone" : "staffId"
      };
    }

    const isStaff = 
      resolvedTarget.role !== UserRole.STUDENT &&
      resolvedTarget.role !== UserRole.PARENT &&
      (Boolean(resolvedTarget.staff) || Boolean(resolvedTarget.account?.employeeNo) || (resolvedTarget.account && resolvedTarget.account.role !== UserRole.STUDENT && resolvedTarget.account.role !== UserRole.PARENT));

    if (!isStaff) {
      return {
        allowed: true,
        isStaffTarget: false,
        isSuperAdmin: false,
        matchedMethod: "unknown"
      };
    }

    const policy = customPolicy || this.getPolicy();
    const inputFormat = this.detectInputFormat(rawInput);

    if (inputFormat === "phone") {
      if (!policy.allowPhoneNumber) {
        return {
          allowed: false,
          isStaffTarget: true,
          isSuperAdmin: false,
          matchedMethod: "phone",
          message: "Staff portal login is strictly by Staff ID / Employee Number (e.g. EMP001 or EITC/001/ST/025). Phone number login is currently disabled for staff.",
          suggestedAction: "Please enter your official Staff ID or Employee Number to sign in."
        };
      }
      return {
        allowed: true,
        isStaffTarget: true,
        isSuperAdmin: false,
        matchedMethod: "phone"
      };
    }

    if (inputFormat === "email") {
      if (!policy.allowEmail) {
        return {
          allowed: false,
          isStaffTarget: true,
          isSuperAdmin: false,
          matchedMethod: "email",
          message: "Staff portal login is strictly by Staff ID / Employee Number (e.g. EMP001 or EITC/001/ST/025). Email address login is currently disabled for staff.",
          suggestedAction: "Please enter your official Staff ID or Employee Number to sign in."
        };
      }
      return {
        allowed: true,
        isStaffTarget: true,
        isSuperAdmin: false,
        matchedMethod: "email"
      };
    }

    return {
      allowed: true,
      isStaffTarget: true,
      isSuperAdmin: false,
      matchedMethod: "staffId"
    };
  }
}
