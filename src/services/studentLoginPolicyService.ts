/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Student Authentication & Login Method Governance Service
 * Eastport International Training College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Enforces institutional security policy:
 * 1. By default, student logins are STRICTLY by Admission Number (ADM No) + Password/PIN.
 * 2. Student login by phone number is disabled by default.
 * 3. Student login by email is disabled by default.
 * 4. Provides clean toggle controls for administrators to enable phone/email login in the future.
 * 5. Does NOT restrict staff, lecturers, administrators, or parents from logging in with their respective credentials.
 */

import { StudentLoginPolicy, DEFAULT_STUDENT_LOGIN_POLICY, UserAccount, Student, UserRole } from "../types";
import { EastportCollegeDatabase } from "../db";

const STUDENT_LOGIN_POLICY_KEY = "eastport_student_login_policy_v1";

export interface StudentLoginValidationResult {
  allowed: boolean;
  isStudentTarget: boolean;
  matchedMethod: "admissionNo" | "phone" | "email" | "staffIdentifier" | "unknown";
  message?: string;
  suggestedAction?: string;
}

export class StudentLoginPolicyService {
  /**
   * Fetch current active student login policy
   */
  public static getPolicy(): StudentLoginPolicy {
    try {
      const stored = EastportCollegeDatabase.get<StudentLoginPolicy>("student_login_policy" as any);
      if (stored && typeof stored.allowAdmissionNo === "boolean") {
        return { ...DEFAULT_STUDENT_LOGIN_POLICY, ...stored };
      }
      if (typeof window !== "undefined") {
        const local = localStorage.getItem(STUDENT_LOGIN_POLICY_KEY);
        if (local) {
          const parsed = JSON.parse(local);
          return { ...DEFAULT_STUDENT_LOGIN_POLICY, ...parsed };
        }
      }
    } catch (e) {
      console.warn("Error reading student login policy:", e);
    }
    return DEFAULT_STUDENT_LOGIN_POLICY;
  }

  /**
   * Save and persist updated student login policy
   */
  public static savePolicy(policy: StudentLoginPolicy, updatedBy: string = "Academic Registrar"): void {
    const enrichedPolicy: StudentLoginPolicy = {
      ...policy,
      allowAdmissionNo: true, // Admission Number is always mandatory
      lastUpdated: new Date().toISOString(),
      updatedBy: updatedBy || "Academic Registrar"
    };

    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(STUDENT_LOGIN_POLICY_KEY, JSON.stringify(enrichedPolicy));
      }
      EastportCollegeDatabase.save("student_login_policy" as any, enrichedPolicy);
      EastportCollegeDatabase.logAction(
        "Update Student Login Method Policy",
        updatedBy,
        `Updated student authentication methods: Admission No=ENFORCED, Phone Number=${enrichedPolicy.allowPhoneNumber ? "ENABLED" : "DISABLED"}, Email=${enrichedPolicy.allowEmail ? "ENABLED" : "DISABLED"}, Subsequent Login OTP=${enrichedPolicy.requireSubsequentLoginOtp ? "REQUIRED" : "OPTIONAL/DISABLED"}`,
        "Authentication & Security Governance"
      );
    } catch (e) {
      console.error("Error saving student login policy:", e);
    }
  }

  /**
   * Reset student login policy to default strict settings
   */
  public static resetToDefaults(updatedBy: string = "Academic Registrar"): StudentLoginPolicy {
    this.savePolicy(DEFAULT_STUDENT_LOGIN_POLICY, updatedBy);
    return DEFAULT_STUDENT_LOGIN_POLICY;
  }

  /**
   * Classify user input string format
   */
  public static detectInputFormat(input: string): "email" | "phone" | "admissionNoOrId" {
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

    return "admissionNoOrId";
  }

  /**
   * Validate whether a login attempt is permitted under the active Student Login Policy
   */
  public static validateLoginAttempt(
    rawInput: string,
    resolvedTarget: {
      account?: UserAccount | null;
      student?: Student | null;
      role?: UserRole;
    },
    customPolicy?: StudentLoginPolicy
  ): StudentLoginValidationResult {
    const policy = customPolicy || this.getPolicy();
    const cleanInput = rawInput.trim();
    const inputFormat = this.detectInputFormat(cleanInput);

    const isStudent = 
      resolvedTarget.role === UserRole.STUDENT ||
      resolvedTarget.account?.role === UserRole.STUDENT ||
      Boolean(resolvedTarget.student);

    // If target is NOT a student (e.g. Principal, Lecturer, Staff, Parent), permit standard logins
    if (!isStudent) {
      return {
        allowed: true,
        isStudentTarget: false,
        matchedMethod: inputFormat === "email" ? "email" : inputFormat === "phone" ? "phone" : "staffIdentifier"
      };
    }

    // Target IS a student: evaluate against active institutional policy
    if (inputFormat === "phone") {
      if (!policy.allowPhoneNumber) {
        return {
          allowed: false,
          isStudentTarget: true,
          matchedMethod: "phone",
          message: "Student portal login is strictly by Admission Number (e.g. EITC/CG/001/025). Phone number login is currently disabled for students.",
          suggestedAction: "Please enter your official Student Admission Number (e.g. EITC/CG/001/025) to sign in."
        };
      }
      return {
        allowed: true,
        isStudentTarget: true,
        matchedMethod: "phone"
      };
    }

    if (inputFormat === "email") {
      if (!policy.allowEmail) {
        return {
          allowed: false,
          isStudentTarget: true,
          matchedMethod: "email",
          message: "Student portal login is strictly by Admission Number (e.g. EITC/CG/001/025). Email login is currently disabled for students.",
          suggestedAction: "Please enter your official Student Admission Number (e.g. EITC/CG/001/025) to sign in."
        };
      }
      return {
        allowed: true,
        isStudentTarget: true,
        matchedMethod: "email"
      };
    }

    // Input is Admission Number format
    return {
      allowed: true,
      isStudentTarget: true,
      matchedMethod: "admissionNo"
    };
  }
}
