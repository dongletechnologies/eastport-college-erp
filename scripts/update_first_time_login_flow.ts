import fs from 'fs';
import path from 'path';

// 1. Update src/components/LoginView.tsx
const loginViewPath = path.resolve(process.cwd(), 'src/components/LoginView.tsx');
let loginContent = fs.readFileSync(loginViewPath, 'utf8');

// Replace handleFirstTimeSetupSubmit password validation (make mandatory)
const passValTarget = `    // 4. Validate custom password if entered
    if (newCustomPassword.trim()) {
      const validation = validateCustomPassword(newCustomPassword);
      if (!validation.isValid) {
        setFirstTimeError(validation.errors[0] || "Password does not meet the security requirements.");
        return;
      }

      if (newCustomPassword !== confirmCustomPassword) {
        setFirstTimeError("New password and confirmation password do not match. Please re-enter.");
        return;
      }
    }`;

const passValReplacement = `    // 4. Validate custom password (MANDATORY on first-time setup / password change)
    if (!newCustomPassword.trim()) {
      setFirstTimeError("Please create a new private password to replace your initial default PIN (1234).");
      return;
    }
    if (newCustomPassword.trim() === "1234") {
      setFirstTimeError("Your new password cannot be the default initial PIN '1234'. Please choose a unique custom password.");
      return;
    }
    const validation = validateCustomPassword(newCustomPassword);
    if (!validation.isValid) {
      setFirstTimeError(validation.errors[0] || "Password does not meet security requirements (must be at least 6 characters).");
      return;
    }
    if (newCustomPassword !== confirmCustomPassword) {
      setFirstTimeError("New password and confirmation password do not match. Please re-enter.");
      return;
    }`;

if (loginContent.includes(passValTarget)) {
  loginContent = loginContent.replace(passValTarget, passValReplacement);
  console.log('Updated password validation in handleFirstTimeSetupSubmit');
} else {
  console.warn('Could not find exact passValTarget');
}

// Ensure phone validation applies to both students and other staff accounts
const phoneValTarget = `    // 1. Validate student personal phone number
    const cleanPhone = linkedPhone.trim();
    if (isStudent) {
      if (!cleanPhone) {
        setFirstTimeError("Please enter your active personal mobile phone number (required for SMS OTP multi-factor verification).");
        return;
      }
      const { isValid, rawClean } = normalizeKePhone(cleanPhone);
      if (!isValid && rawClean.length < 9) {
        setFirstTimeError("Please enter a valid Kenyan mobile phone number for your student account (e.g. 07XXXXXXXX or 01XXXXXXXX).");
        return;
      }
    } else if (cleanPhone) {
      const { isValid, rawClean } = normalizeKePhone(cleanPhone);
      if (!isValid && rawClean.length < 9) {
        setFirstTimeError("Please enter a valid Kenyan mobile phone number (e.g. 07XXXXXXXX or 01XXXXXXXX).");
        return;
      }
    }`;

const phoneValReplacement = `    // 1. Validate personal mobile phone number (required for all accounts)
    const cleanPhone = linkedPhone.trim();
    if (!cleanPhone) {
      setFirstTimeError(isStudent 
        ? "Please enter your active personal mobile phone number (required for SMS OTP verification)." 
        : "Please enter your active mobile phone number for SMS authentication and institutional records.");
      return;
    }
    const { isValid, rawClean } = normalizeKePhone(cleanPhone);
    if (!isValid && rawClean.length < 9) {
      setFirstTimeError("Please enter a valid Kenyan mobile phone number (e.g. 07XXXXXXXX or 01XXXXXXXX).");
      return;
    }`;

if (loginContent.includes(phoneValTarget)) {
  loginContent = loginContent.replace(phoneValTarget, phoneValReplacement);
  console.log('Updated phone validation in handleFirstTimeSetupSubmit');
} else {
  console.warn('Could not find exact phoneValTarget');
}

// Replace login credential flow: ensure isFirstTimeSession is evaluated BEFORE admin bypass
const credTarget = `    // 4b. Immediate login for Super Admin, System Developer, Director, and Administrators
    if (
      targetAccount.role === UserRole.SUPER_ADMIN ||
      targetAccount.role === UserRole.SYSTEM_DEVELOPER ||
      targetAccount.role === UserRole.DIRECTOR ||
      (targetAccount.role as string)?.toLowerCase().includes("super admin") ||
      (targetAccount.role as string)?.toLowerCase().includes("system developer") ||
      (targetAccount.role as string)?.toLowerCase().includes("director") ||
      targetAccount.id === "USR-SUPERADMIN" ||
      targetAccount.id === "USR-ADMIN-OBIYE" ||
      targetAccount.id === "USR-ADMIN-PURITY" ||
      targetAccount.id === "USR-DIR-TERER" ||
      targetAccount.id === "USR-ADMIN-MUTAI"
    ) {
      setIsSubmittingCredentials(false);
      onLogin(selectedSchoolId, targetAccount.role as UserRole, targetAccount.email, targetAccount.fullName, targetAccount);
      return;
    }

    // 5. Determine if FIRST-TIME LOGIN / UNLINKED PHONE EXCEPTION applies
    const effectivePhone = foundPhone || targetAccount.phone || "";
    const isDefaultPin = trimmedPass === "1234" && (accountPass === "1234" || !targetAccount.passwordHash);
    const isPhoneUnverifiedOrMissing = !effectivePhone || !targetAccount.isPhoneVerified || effectivePhone.replace(/\\D/g, "").length < 8;
    const isFirstTimeSession = targetAccount.isFirstLogin || targetAccount.mustChangePassword || (isDefaultPin && isPhoneUnverifiedOrMissing);

    if (isFirstTimeSession || isPhoneUnverifiedOrMissing) {`;

const credReplacement = `    // 5. Determine if FIRST-TIME LOGIN / MANDATORY PASSWORD CHANGE applies
    const effectivePhone = foundPhone || targetAccount.phone || "";
    const isDefaultPin = trimmedPass === "1234" || accountPass === "1234" || !targetAccount.passwordHash;
    const isPhoneUnverifiedOrMissing = !effectivePhone || !targetAccount.isPhoneVerified || effectivePhone.replace(/\\D/g, "").length < 8;
    const isFirstTimeSession = targetAccount.isFirstLogin === true || targetAccount.mustChangePassword === true || isDefaultPin || isPhoneUnverifiedOrMissing;

    if (isFirstTimeSession) {`;

if (loginContent.includes(credTarget)) {
  loginContent = loginContent.replace(credTarget, credReplacement);
  console.log('Updated isFirstTimeSession to trigger before any admin bypass');
} else {
  console.warn('Could not find exact credTarget');
}

// Add admin bypass AFTER the first-time session check
const afterFirstTimeBlockTarget = `        setGuardianAddress("");
        setGuardianRelationship("Parent / Guardian");
      }
      return;
    }

    // 6. STANDARD / RETURNING USER WITH VERIFIED PHONE: MANDATORY SMS OTP`;

const afterFirstTimeBlockReplacement = `        setGuardianAddress("");
        setGuardianRelationship("Parent / Guardian");
      }
      return;
    }

    // 5b. Returning administrators immediate login bypass (only applies after password has been customized)
    if (
      targetAccount.role === UserRole.SUPER_ADMIN ||
      targetAccount.role === UserRole.SYSTEM_DEVELOPER ||
      targetAccount.role === UserRole.DIRECTOR ||
      (targetAccount.role as string)?.toLowerCase().includes("super admin") ||
      (targetAccount.role as string)?.toLowerCase().includes("system developer") ||
      (targetAccount.role as string)?.toLowerCase().includes("director") ||
      targetAccount.id === "USR-SUPERADMIN" ||
      targetAccount.id === "USR-ADMIN-OBIYE" ||
      targetAccount.id === "USR-ADMIN-PURITY" ||
      targetAccount.id === "USR-DIR-TERER" ||
      targetAccount.id === "USR-ADMIN-MUTAI"
    ) {
      setIsSubmittingCredentials(false);
      onLogin(selectedSchoolId, targetAccount.role as UserRole, targetAccount.email, targetAccount.fullName, targetAccount);
      return;
    }

    // 6. STANDARD / RETURNING USER WITH VERIFIED PHONE: MANDATORY SMS OTP`;

if (loginContent.includes(afterFirstTimeBlockTarget)) {
  loginContent = loginContent.replace(afterFirstTimeBlockTarget, afterFirstTimeBlockReplacement);
  console.log('Added admin bypass after first-time block check');
} else {
  console.warn('Could not find exact afterFirstTimeBlockTarget');
}

// Update modal UI: make password mandatory, remove bypass button
const modalPassHeaderTarget = `              {/* SECTION 3: Custom Password Configuration */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-3">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <LockIcon className="w-3.5 h-3.5" />
                  <span>Set Private Custom Password (Optional)</span>
                </label>`;

const modalPassHeaderReplacement = `              {/* SECTION 3: Custom Password Configuration (Mandatory) */}
              <div className="bg-slate-950/70 border border-amber-500/30 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5" />
                    <span>Create Private Password * (Mandatory - Replaces Default 1234 PIN)</span>
                  </label>
                  <span className="text-[10px] font-bold text-amber-300 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-full">
                    Required Security Step
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-300 leading-relaxed">
                  Your account is currently secured with the default initial PIN <strong className="text-amber-300 font-mono font-bold">1234</strong>. You must create a new private password (minimum 6 characters) to protect your portal access.
                </p>`;

if (loginContent.includes(modalPassHeaderTarget)) {
  loginContent = loginContent.replace(modalPassHeaderTarget, modalPassHeaderReplacement);
  console.log('Updated modal password header');
} else {
  console.warn('Could not find exact modalPassHeaderTarget');
}

// Update modal footer buttons: remove bypass button
const modalFooterTarget = `              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleFirstTimeDirectBypass}
                  className="text-xs text-slate-400 hover:text-slate-200 underline decoration-slate-600 cursor-pointer"
                >
                  Continue for now (Default PIN)
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFirstTimeUserAccount(null)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={Boolean(newCustomPassword.trim() && (!validateCustomPassword(newCustomPassword).isValid || newCustomPassword !== confirmCustomPassword))}
                    className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Key className="w-4 h-4" />
                    <span>Save & Enter Portal</span>
                  </button>
                </div>
              </div>`;

const modalFooterReplacement = `              <div className="flex items-center justify-end pt-3 border-t border-slate-800 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFirstTimeUserAccount(null)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(!newCustomPassword.trim() || newCustomPassword.trim() === "1234" || newCustomPassword !== confirmCustomPassword || !validateCustomPassword(newCustomPassword).isValid)}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Key className="w-4 h-4" />
                  <span>Save Info, Set Password &amp; Enter Portal</span>
                </button>
              </div>`;

if (loginContent.includes(modalFooterTarget)) {
  loginContent = loginContent.replace(modalFooterTarget, modalFooterReplacement);
  console.log('Updated modal footer buttons');
} else {
  console.warn('Could not find exact modalFooterTarget');
}

fs.writeFileSync(loginViewPath, loginContent, 'utf8');
console.log('LoginView.tsx updated successfully.');

// 2. Update INITIAL_USER_ACCOUNTS in src/db.ts
const dbPath = path.resolve(process.cwd(), 'src/db.ts');
let dbContent = fs.readFileSync(dbPath, 'utf8');

// For any account whose password is "1234", ensure mustChangePassword: true, isFirstLogin: true
// We will do this via script targeting the JSON in INITIAL_USER_ACCOUNTS
const uStart = dbContent.indexOf('export const INITIAL_USER_ACCOUNTS: UserAccount[] = [');
const uEnd = dbContent.indexOf('export class EastportCollegeDatabase {', uStart);

if (uStart !== -1 && uEnd !== -1) {
  const userBlock = dbContent.substring(uStart, uEnd);
  const arrayEnd = userBlock.lastIndexOf('];');
  const arrayStr = userBlock.substring('export const INITIAL_USER_ACCOUNTS: UserAccount[] = '.length, arrayEnd).trim();
  const accounts: any[] = eval(arrayStr);

  const updatedAccounts = accounts.map((acc: any) => {
    const isDefault = acc.password === '1234' || acc.passwordHash === '1234';
    if (isDefault) {
      return {
        ...acc,
        mustChangePassword: true,
        isFirstLogin: true,
        isPhoneVerified: acc.role === 'Student' ? false : (acc.isPhoneVerified ?? false)
      };
    }
    return acc;
  });

  const newBlock = `export const INITIAL_USER_ACCOUNTS: UserAccount[] = ${JSON.stringify(updatedAccounts, null, 2)};\n\n\n`;
  dbContent = dbContent.substring(0, uStart) + newBlock + dbContent.substring(uStart + arrayEnd + 2);

  fs.writeFileSync(dbPath, dbContent, 'utf8');
  console.log(`Updated ${updatedAccounts.length} accounts in INITIAL_USER_ACCOUNTS with mustChangePassword: true and isFirstLogin: true`);
} else {
  console.warn('Could not locate INITIAL_USER_ACCOUNTS block in src/db.ts');
}
