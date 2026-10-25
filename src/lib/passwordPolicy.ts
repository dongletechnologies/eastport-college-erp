/**
 * Password Policy Enforcement Utility
 * 
 * Rules for custom / updated passwords:
 * - Must NOT be numbers only
 * - Must contain at least one uppercase / capital letter (A-Z)
 * - Must contain at least one lowercase / small letter (a-z)
 * - Must contain at least one number / digit (0-9)
 * - Must contain at least one special character (e.g. !@#$%^&*()_+-=[]{}|;:,.<>?)
 * - Minimum length of 8 characters
 * - Must not be the default first-time PIN "1234"
 * 
 * NOTE: The default PIN "1234" is still preserved for initial first-time logins.
 */

export interface PasswordValidationResult {
  isValid: boolean;
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
  isNotOnlyNumbers: boolean;
  isNotDefaultPin: boolean;
  errors: string[];
}

export const MIN_PASSWORD_LENGTH = 8;

export function validateCustomPassword(password: string): PasswordValidationResult {
  const trimmed = password.trim();
  
  const hasMinLength = trimmed.length >= MIN_PASSWORD_LENGTH;
  const hasUppercase = /[A-Z]/.test(trimmed);
  const hasLowercase = /[a-z]/.test(trimmed);
  const hasNumber = /[0-9]/.test(trimmed);
  // Matches any non-alphanumeric character (special symbol)
  const hasSpecialChar = /[^A-Za-z0-9\s]/.test(trimmed);
  // Must NOT be just numbers
  const isOnlyNumbers = /^\d+$/.test(trimmed);
  const isNotOnlyNumbers = !isOnlyNumbers && (hasUppercase || hasLowercase || hasSpecialChar);
  // Must not be the default PIN 1234
  const isNotDefaultPin = trimmed !== "1234";

  const errors: string[] = [];

  if (trimmed === "1234") {
    errors.push("Password cannot be the default PIN '1234'. Please choose a secure custom password.");
  } else if (isOnlyNumbers) {
    errors.push("Password cannot contain only numbers. It must include capital letters, small letters, numbers, and special characters.");
  }

  if (!hasMinLength) {
    errors.push(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }
  if (!hasUppercase) {
    errors.push("Password must include at least one capital letter (A-Z).");
  }
  if (!hasLowercase) {
    errors.push("Password must include at least one small letter (a-z).");
  }
  if (!hasNumber) {
    errors.push("Password must include at least one number (0-9).");
  }
  if (!hasSpecialChar) {
    errors.push("Password must include at least one special character (e.g. !@#$%^&*).");
  }

  const isValid = 
    hasMinLength && 
    hasUppercase && 
    hasLowercase && 
    hasNumber && 
    hasSpecialChar && 
    isNotOnlyNumbers && 
    isNotDefaultPin;

  return {
    isValid,
    hasMinLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialChar,
    isNotOnlyNumbers,
    isNotDefaultPin,
    errors
  };
}

export interface PasswordRuleItem {
  id: string;
  label: string;
  met: boolean;
}

export function getPasswordRuleItems(password: string, confirmPassword?: string): PasswordRuleItem[] {
  const result = validateCustomPassword(password);
  
  const rules: PasswordRuleItem[] = [
    {
      id: "length",
      label: `At least ${MIN_PASSWORD_LENGTH} characters`,
      met: result.hasMinLength
    },
    {
      id: "uppercase",
      label: "Capital letter (A-Z)",
      met: result.hasUppercase
    },
    {
      id: "lowercase",
      label: "Small letter (a-z)",
      met: result.hasLowercase
    },
    {
      id: "number",
      label: "Number (0-9)",
      met: result.hasNumber
    },
    {
      id: "special",
      label: "Special character (!@#$%^&*)",
      met: result.hasSpecialChar
    }
  ];

  if (confirmPassword !== undefined && confirmPassword.length > 0) {
    rules.push({
      id: "match",
      label: "Passwords match",
      met: Boolean(password && confirmPassword && password === confirmPassword)
    });
  }

  return rules;
}
