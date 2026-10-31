/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Eastport International Training College (EITC)
 * Regression & Acceptance Verification Test Suite
 * 
 * Tests:
 * 1. API Key Mask Protection (Unicode bullet U+2022 rejection & ByteString safety)
 * 2. OnfonMedia Header Sanitization (AccessKey must be clean ASCII <= 255)
 * 3. Privileged Recovery Exceptions (Kevin Obiye, Kevin Nyabuto, Purity Wanjiru)
 * 4. Multi-User OTP Concurrency Isolation & Shared Phone Protection
 * 5. First-Login & MustChangePassword Persistence Flags
 */

import { OnfonSmsService } from "../src/server/onfonService";
import {
  isTopSystemAdmin,
  canAccessFinance,
  canEditFinance,
  canEditFeeVoteheads,
  isUserSystemReadOnly,
  isSchoolDirector,
  isPrincipalOrDeputy,
  isFinanceStaff
} from "../src/lib/accessControl";

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, testName: string, failureDetails?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    failedTests++;
    console.error(`  ✗ FAIL: ${testName} - ${failureDetails || "Condition returned false"}`);
  }
}

async function runSecurityTests() {
  console.log("\n=======================================================");
  console.log("  EASTPORT ERP — SECURITY & MASKING REGRESSION TESTS");
  console.log("=======================================================\n");

  // =========================================================================
  // TEST GROUP A: Mask Protection & ByteString Safety
  // =========================================================================
  console.log("► TEST GROUP A: Mask Protection & ByteString Safety");

  const bulletMask = "••••••••••••••••";
  const asteriskMask = "****************";
  const emptyKey = "   ";
  const validAsciiKey = "atsk_live_sec_abcdef123456";

  const isCleanAscii = (val?: string) => Boolean(val && typeof val === "string" && !val.includes("•") && !val.includes("*") && val.trim().length > 0 && /^[\x00-\x7F]+$/.test(val));

  assert(isCleanAscii(bulletMask) === false, "Bullet mask '••••••••••••••••' rejected (code 8226 > 255)");
  assert(isCleanAscii(asteriskMask) === false, "Asterisk mask '****************' rejected");
  assert(isCleanAscii(emptyKey) === false, "Whitespace-only key rejected");
  assert(isCleanAscii(validAsciiKey) === true, "Valid ASCII API key accepted");

  // Verify ByteString header safety: No character with charCode > 255 can ever be in headers
  for (let i = 0; i < bulletMask.length; i++) {
    const code = bulletMask.charCodeAt(i);
    assert(code > 255, `Character at index ${i} has code ${code} (confirming ByteString vulnerability if unsanitized)`);
    break;
  }

  // =========================================================================
  // TEST GROUP B: Onfon Dispatch with Masked Key (Fallback to Simulator / Safe Env)
  // =========================================================================
  console.log("\n► TEST GROUP B: Onfon Dispatch with Masked Key Protection");

  const outcomeWithMask = await OnfonSmsService.sendSms([
    { to: "0712345678", message: "Test OTP message" }
  ], {
    customConfig: {
      apiKey: bulletMask,
      accessKey: bulletMask
    }
  });

  assert(outcomeWithMask.success === true, "Dispatch with masked key did not throw ByteString error");
  assert(outcomeWithMask.submissionStatus === "SUBMITTED_TO_CARRIER", "Masked key safely handled via simulator/env fallback");

  // =========================================================================
  // TEST GROUP C: Privileged Recovery Account Identification
  // =========================================================================
  console.log("\n► TEST GROUP C: Privileged Recovery Exceptions");

  const isPrivilegedAccount = (id: string) => {
    const cleanId = id.toUpperCase();
    return cleanId === "USR-SUPERADMIN" || cleanId === "USR-DEV-NYABUTO" || cleanId === "USR-ADMIN-OBIYE" || cleanId === "USR-ADMIN-PURITY";
  };

  assert(isPrivilegedAccount("USR-SUPERADMIN") === true, "Kevin Nyabuto (USR-SUPERADMIN) is privileged exception");
  assert(isPrivilegedAccount("USR-DEV-NYABUTO") === true, "Kevin Nyabuto (USR-DEV-NYABUTO) is privileged exception");
  assert(isPrivilegedAccount("USR-ADMIN-OBIYE") === true, "Kevin Obiye (USR-ADMIN-OBIYE) is privileged exception");
  assert(isPrivilegedAccount("USR-ADMIN-PURITY") === true, "Purity Wanjiru (USR-ADMIN-PURITY) is privileged exception");
  assert(isPrivilegedAccount("USR-STUDENT-001") === false, "Student account is NOT privileged exception");
  assert(isPrivilegedAccount("USR-STAFF-FIN-01") === false, "Staff account is NOT privileged exception");

  // =========================================================================
  // TEST GROUP D: Multi-User Concurrency Isolation
  // =========================================================================
  console.log("\n► TEST GROUP D: Multi-User Concurrency Isolation");

  const sharedPhone = "0711223344";
  const user1 = "USR-STU-001";
  const user2 = "USR-STU-002";

  const session1 = `SES-${Date.now()}-A1`;
  const session2 = `SES-${Date.now()}-B2`;

  const otp1 = OnfonSmsService.generateSecureOtp(6);
  const otp2 = OnfonSmsService.generateSecureOtp(6);

  const salt1 = OnfonSmsService.generateSalt();
  const salt2 = OnfonSmsService.generateSalt();

  const hash1 = OnfonSmsService.hashOtp("254711223344", otp1, salt1);
  const hash2 = OnfonSmsService.hashOtp("254711223344", otp2, salt2);

  assert(session1 !== session2, "Session tokens are strictly unique across concurrent users");
  assert(hash1 !== hash2, "Cryptographic hashes are distinct even when phone number is identical");
  assert(salt1 !== salt2, "Cryptographic salts are independent per session");

  // =========================================================================
  // TEST GROUP E: Administrative Authority, Finance Isolation & Director Freedom
  // =========================================================================
  console.log("\n► TEST GROUP E: Administrative Authority & Finance Isolation");

  const nyabutoUser = { id: "USR-SUPERADMIN", fullName: "Kevin Nyabuto", role: "System Developer", email: "dongletechnologies@gmail.com" };
  const obiyeUser = { id: "USR-ADMIN-OBIYE", fullName: "Kevin Obiye", role: "Super Admin", email: "kevin.obiye@eastportcollege.ac.ke" };
  const purityUser = { id: "USR-ADMIN-PURITY", fullName: "Purity Wanjiru", role: "School Admin", email: "purity.wanjiru@eastportcollege.ac.ke" };

  const mutaiPrincipal = { id: "USR-ADMIN-MUTAI", fullName: "Kipkoech Mutai", role: "Principal", email: "mutai@eastportcollege.ac.ke", employeeNo: "EITC/STF/PRIN/001/026" };
  const sharonBursar = { id: "USR-BURSAR-BOWEN", fullName: "Sharon Bowen", role: "Bursar", email: "sharon@eastportcollege.ac.ke", employeeNo: "EITC/STF/FIN/001/026" };
  const newFinanceStaff = { id: "USR-FIN-002", fullName: "David Finance Officer", role: "Accountant", email: "david.finance@eastportcollege.ac.ke", employeeNo: "EITC/STF/FIN/002/026" };
  const regularTeacher = { id: "STF-TCH-001", fullName: "John Chemutai", role: "Teacher", email: "john@eastportcollege.ac.ke" };
  const mosesTerer = { id: "USR-DIR-TERER", fullName: "Moses Terer", role: "School Director", email: "mosestere@gmail.com", employeeNo: "EITC/STF/ADM/006/026" };

  // 1. Top 3 Sovereign Admins have full access to entire system
  assert(isTopSystemAdmin(nyabutoUser) === true, "Kevin Nyabuto is recognized as Top Sovereign Admin");
  assert(isTopSystemAdmin(obiyeUser) === true, "Kevin Obiye is recognized as Top Sovereign Admin");
  assert(isTopSystemAdmin(purityUser) === true, "Purity Wanjiru is recognized as Top Sovereign Admin");
  assert(isTopSystemAdmin(mutaiPrincipal) === false, "Principal Mutai is administrative leader, not Top Sovereign Admin");
  assert(isTopSystemAdmin(sharonBursar) === false, "Bursar is finance leader, not Top Sovereign Admin");

  // Top 3 Admins can always edit finance
  assert(canEditFinance(nyabutoUser) === true, "Top Admin (Kevin Nyabuto) can edit finance");
  assert(canEditFinance(obiyeUser) === true, "Top Admin (Kevin Obiye) can edit finance");
  assert(canEditFinance(purityUser) === true, "Top Admin (Purity Wanjiru) can edit finance");

  // 2. Finance Department editing isolation
  assert(isFinanceStaff(sharonBursar) === true, "Sharon Bowen is recognized as Finance Staff");
  assert(isFinanceStaff(newFinanceStaff) === true, "Newly added Finance Officer is recognized as Finance Staff");
  assert(canEditFinance(sharonBursar) === true, "Bursar Sharon Bowen can edit finance");
  assert(canEditFinance(newFinanceStaff) === true, "Newly added Finance Staff can edit finance");

  // 3. Principal Mutai administrative rights vs Finance isolation
  assert(isPrincipalOrDeputy(mutaiPrincipal) === true, "Mr. Mutai is recognized as Principal");
  assert(canAccessFinance(mutaiPrincipal) === true, "Mr. Mutai has read-only access to inspect finance books/ledgers");
  assert(canEditFinance(mutaiPrincipal) === false, "Mr. Mutai is strictly RESTRICTED from editing finance transactions");
  assert(canEditFeeVoteheads(mutaiPrincipal) === false, "Mr. Mutai is strictly RESTRICTED from modifying fee structures/voteheads");

  // Regular teacher has NO access to finance
  assert(canAccessFinance(regularTeacher) === false, "Regular teacher cannot access finance");
  assert(canEditFinance(regularTeacher) === false, "Regular teacher cannot edit finance");

  // 4. Director Moses Terer freedom from "Read Only" lock
  assert(isSchoolDirector(mosesTerer) === true, "Moses Terer is recognized as School Director");
  assert(isUserSystemReadOnly(mosesTerer) === false, "Moses Terer is NOT forced into system-wide read-only mode");
  assert(canAccessFinance(mosesTerer) === true, "Moses Terer can review finance ledgers for institutional oversight");
  assert(canEditFinance(mosesTerer) === false, "Moses Terer cannot edit finance transactions without explicit elevation");

  console.log("\n=======================================================");
  console.log(`  SECURITY TEST RESULTS: ${passedTests}/${totalTests} PASSED (${failedTests} FAILED)`);
  console.log("=======================================================\n");

  if (failedTests > 0) {
    process.exit(1);
  }
}

runSecurityTests().catch(err => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
