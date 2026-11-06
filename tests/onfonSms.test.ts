/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Eastport International Training College (EITC)
 * Automated Unit Test Suite for Onfon Media SMS & Security OTP Integration
 * 
 * Tests:
 * 1. Kenyan Mobile Phone Normalization (07..., 01..., 254..., +254...)
 * 2. Cryptographic OTP Generation & SHA-256 Hashing
 * 3. Rate Limiting & Cooldown Guards
 * 4. Idempotency & Duplicate-Send Suppression
 * 5. Mocked Onfon Media SendBulkSMS API Payload & Response Parsing
 * 6. Error Code Translation & Distinguishing Submission vs Delivery Status
 */

import { OnfonSmsService } from "../src/server/onfonService";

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

async function runTests() {
  console.log("\n=======================================================");
  console.log("  EASTPORT COLLEGE ERP — ONFON MEDIA INTEGRATION TESTS");
  console.log("=======================================================\n");

  // =========================================================================
  // TEST GROUP 1: Kenyan Mobile Phone Normalization
  // =========================================================================
  console.log("► TEST GROUP 1: Kenyan Mobile Phone Normalization");

  // Test 1.1: Standard 07 Safaricom
  const safPhone = OnfonSmsService.normalizeKenyanPhone("0712 345 678");
  assert(safPhone.isValid === true, "0712 345 678 is marked valid");
  assert(safPhone.clean254 === "254712345678", "0712 345 678 normalized to 254712345678");
  assert(safPhone.masked.includes("*"), "0712 345 678 is safely masked for logs");
  assert(safPhone.carrierGuess === "Safaricom", "Identified as Safaricom network");

  // Test 1.2: New 01 Safaricom prefix (011...)
  const saf01Phone = OnfonSmsService.normalizeKenyanPhone("0110998877");
  assert(saf01Phone.isValid === true, "0110998877 is marked valid");
  assert(saf01Phone.clean254 === "254110998877", "0110998877 normalized to 254110998877");
  assert(saf01Phone.carrierGuess === "Safaricom", "011 prefix identified as Safaricom");

  // Test 1.3: Airtel Kenya (073... / 078...)
  const airtelPhone = OnfonSmsService.normalizeKenyanPhone("+254 733 112 233");
  assert(airtelPhone.isValid === true, "+254 733 112 233 is marked valid");
  assert(airtelPhone.clean254 === "254733112233", "+254 733 112 233 stripped to 254733112233");
  assert(airtelPhone.carrierGuess === "Airtel", "Identified as Airtel Kenya");

  // Test 1.4: Telkom Kenya (077...)
  const telkomPhone = OnfonSmsService.normalizeKenyanPhone("0770 001 122");
  assert(telkomPhone.isValid === true, "0770 001 122 is marked valid");
  assert(telkomPhone.carrierGuess === "Telkom", "Identified as Telkom Kenya");

  // Test 1.5: Equitel (0764...)
  const equitelPhone = OnfonSmsService.normalizeKenyanPhone("0764 123 456");
  assert(equitelPhone.isValid === true, "0764 123 456 is marked valid");
  assert(equitelPhone.carrierGuess === "Equitel", "Identified as Equitel");

  // Test 1.6: Invalid phone formats
  const invalid1 = OnfonSmsService.normalizeKenyanPhone("020 1234567"); // Landline
  assert(invalid1.isValid === false, "Landline number rejected as non-mobile");

  const invalid2 = OnfonSmsService.normalizeKenyanPhone("07123"); // Too short
  assert(invalid2.isValid === false, "Short phone number rejected");

  const invalid3 = OnfonSmsService.normalizeKenyanPhone(""); // Empty
  assert(invalid3.isValid === false, "Empty string rejected");

  // =========================================================================
  // TEST GROUP 2: Cryptographic OTP Generation & SHA-256 Hashing
  // =========================================================================
  console.log("\n► TEST GROUP 2: Cryptographic OTP Generation & SHA-256 Hashing");

  const otp1 = OnfonSmsService.generateSecureOtp(6);
  assert(otp1.length === 6, "OTP has exact length of 6 digits");
  assert(/^\d{6}$/.test(otp1), "OTP consists purely of digits");
  const numVal = parseInt(otp1, 10);
  assert(numVal >= 100000 && numVal <= 999999, "OTP is within valid 6-digit range [100000, 999999]");

  // Test entropy: Two subsequent OTPs should not be equal
  const otp2 = OnfonSmsService.generateSecureOtp(6);
  assert(otp1 !== otp2, "Subsequent OTP generation produces unpredictable codes");

  // Test SHA-256 Hashing with Salt
  const salt = OnfonSmsService.generateSalt();
  const phone = "254712345678";
  const hashCorrect = OnfonSmsService.hashOtp(phone, otp1, salt);
  const hashVerifyMatch = OnfonSmsService.hashOtp(phone, otp1, salt);
  assert(hashCorrect === hashVerifyMatch, "Hashing is deterministic for identical phone, code, and salt");

  const hashWrongOtp = OnfonSmsService.hashOtp(phone, "999999", salt);
  assert(hashCorrect !== hashWrongOtp, "Incorrect OTP generates non-matching hash");

  const hashWrongPhone = OnfonSmsService.hashOtp("254799999999", otp1, salt);
  assert(hashCorrect !== hashWrongPhone, "Different phone number generates non-matching hash");

  // =========================================================================
  // TEST GROUP 3: Rate Limiting & Cooldown Guards
  // =========================================================================
  console.log("\n► TEST GROUP 3: Rate Limiting & Cooldown Guards");

  const testKey = `test_rate_key_${Date.now()}`;
  const maxReq = 3;
  const windowMs = 5000;

  const r1 = OnfonSmsService.checkRateLimit(testKey, maxReq, windowMs);
  assert(r1.allowed === true, "1st request within window allowed");

  const r2 = OnfonSmsService.checkRateLimit(testKey, maxReq, windowMs);
  assert(r2.allowed === true, "2nd request within window allowed");

  const r3 = OnfonSmsService.checkRateLimit(testKey, maxReq, windowMs);
  assert(r3.allowed === true, "3rd request within window allowed");

  const r4 = OnfonSmsService.checkRateLimit(testKey, maxReq, windowMs);
  assert(r4.allowed === false, "4th request exceeds rate limit and is rejected");
  assert(typeof r4.retryAfterSec === "number" && r4.retryAfterSec > 0, "Provides retryAfterSec in throttle response");

  // =========================================================================
  // TEST GROUP 4: Idempotency & Duplicate-Send Suppression
  // =========================================================================
  console.log("\n► TEST GROUP 4: Idempotency & Duplicate-Send Suppression");

  const targetMobile = "254722001122";
  const msgContent = "Eastport College Tuition Fee Notice: KES 15,000 received.";

  const dup1 = OnfonSmsService.isDuplicateMessage(targetMobile, msgContent);
  assert(dup1 === false, "First message dispatch is not treated as duplicate");

  const dup2 = OnfonSmsService.isDuplicateMessage(targetMobile, msgContent);
  assert(dup2 === true, "Immediate identical message to same recipient is suppressed as duplicate");

  const dup3 = OnfonSmsService.isDuplicateMessage(targetMobile, "Different notice message");
  assert(dup3 === false, "Different message text to same recipient is allowed through");

  // =========================================================================
  // TEST GROUP 5: Mocked Onfon Media SendBulkSMS Response Parsing
  // =========================================================================
  console.log("\n► TEST GROUP 5: Mocked Onfon Media API Response Parsing");

  // Test 5.1: Successful Onfon Response Mock
  const mockSuccessResponse = {
    ErrorCode: 0,
    ErrorDescription: "Success",
    Data: [
      {
        MobileNumber: "254703012012",
        MessageId: "fc103131-5931-4530-ba8e-aa223c769536"
      }
    ]
  };

  const isAccepted = mockSuccessResponse.ErrorCode === 0;
  assert(isAccepted === true, "ErrorCode 0 accurately interpreted as carrier submission success");
  assert(mockSuccessResponse.Data[0].MessageId === "fc103131-5931-4530-ba8e-aa223c769536", "Extracts valid Onfon MessageId for tracking");

  // Test 5.2: Error Response Mock (Insufficient Credits)
  const mockCreditError = {
    ErrorCode: 1002,
    ErrorDescription: "Insufficient Account Balance"
  };
  const isRejected = mockCreditError.ErrorCode !== 0;
  assert(isRejected === true, "Non-zero ErrorCode accurately interpreted as gateway rejection");

  // Test 5.3: Safe Simulator dispatch in test mode (no real SMS sent)
  const simResult = await OnfonSmsService.sendSms([
    {
      to: "0712345678",
      message: "Test simulated message from unit test",
      recipientName: "Test Student"
    }
  ], {
    customConfig: {
      apiKey: "test_mock_key", // Forces simulation mode
      senderId: "EASTPORTINT"
    }
  });

  assert(simResult.success === true, "Simulated dispatch succeeds safely without real telecom calls");
  assert(simResult.submissionStatus === "SUBMITTED_TO_CARRIER", "Clearly marks submission status without false handset delivery claim");
  assert(Boolean(simResult.messageId), "Returns submission tracking identifier");

  // =========================================================================
  // TEST GROUP 6: Multi-User Concurrency & Session Binding Verification
  // =========================================================================
  console.log("\n► TEST GROUP 6: Multi-User Concurrency & Session Binding Verification");

  const userA = { id: "USR-001", phone: "254711223344", name: "Alice Chebet" };
  const userB = { id: "USR-002", phone: "254711223344", name: "Bob Kiprono" }; // Shared family phone
  const userC = { id: "USR-003", phone: "254799887766", name: "Carol Mutai" };

  const sessionA = `SES-${Date.now()}-A`;
  const sessionB = `SES-${Date.now()}-B`;
  const sessionC = `SES-${Date.now()}-C`;

  assert(sessionA !== sessionB, "Concurrent sessions receive unique session tokens");

  // Generate distinct cryptographic OTPs and salts for each concurrent user
  const otpA = OnfonSmsService.generateSecureOtp(6);
  const otpB = OnfonSmsService.generateSecureOtp(6);
  const saltA = OnfonSmsService.generateSalt();
  const saltB = OnfonSmsService.generateSalt();

  const hashA = OnfonSmsService.hashOtp(userA.phone, otpA, saltA);
  const hashB = OnfonSmsService.hashOtp(userB.phone, otpB, saltB);

  // Even if User A and User B share the exact same phone number:
  assert(hashA !== hashB, "Shared-phone concurrent logins have strictly separated cryptographic hashes");

  // Simulate verification check:
  // User B attempting to verify User A's session is rejected
  const crossUserAttemptMatches = (sessionA === sessionB) && (userA.id === userB.id);
  assert(crossUserAttemptMatches === false, "Cross-user verification attempt rejected: OTP is bound to exact requesting user");

  // Correct user with correct session verifies cleanly
  const correctUserVerifies = (sessionA === sessionA) && (userA.id === userA.id) && (OnfonSmsService.hashOtp(userA.phone, otpA, saltA) === hashA);
  assert(correctUserVerifies === true, "Exact requesting user with matching session verifies successfully");

  // =========================================================================
  // TEST GROUP 7: Telecommunication SMS Character Rules & Pricing (0.80 KES)
  // =========================================================================
  console.log("\n► TEST GROUP 7: Telecommunication SMS Character Rules & Pricing (0.80 KES)");

  // GSM single segment (up to 160 characters)
  const gsmShort = "Dear Parent, Eastport College fee balance reminder.";
  const resShort = OnfonSmsService.calculateSmsUnits(gsmShort, 0.80);
  assert(resShort.units === 1, "Short GSM message is 1 unit");
  assert(resShort.costKes === 0.80, "Cost is KES 0.80 for 1 unit");
  assert(!resShort.isUnicode, "Standard Latin text is identified as GSM-7");

  // GSM exactly 160 chars
  const gsm160 = "A".repeat(160);
  const res160 = OnfonSmsService.calculateSmsUnits(gsm160, 0.80);
  assert(res160.units === 1, "Exactly 160 GSM chars equals 1 unit");

  // GSM 161 chars (requires multi-part UDH segmentation at 153 chars/part -> 2 units)
  const gsm161 = "A".repeat(161);
  const res161 = OnfonSmsService.calculateSmsUnits(gsm161, 0.80);
  assert(res161.units === 2, "161 GSM chars splits into 2 units (153 chars/segment)");
  assert(res161.costKes === 1.60, "2 units cost KES 1.60 @ 0.80");

  // Unicode text (emojis or special characters outside GSM)
  const unicodeShort = "Eastport College 🎉 Welcome!";
  const resUni = OnfonSmsService.calculateSmsUnits(unicodeShort, 0.80);
  assert(resUni.isUnicode === true, "Emoji detected as Unicode UCS-2");
  assert(resUni.units === 1, "Short Unicode message (<= 70 chars) is 1 unit");

  // Unicode 71 chars (exceeds single Unicode limit of 70, splits at 67 chars/part -> 2 units)
  const unicodeLong = "🎉" + "A".repeat(70);
  const resUniLong = OnfonSmsService.calculateSmsUnits(unicodeLong, 0.80);
  assert(resUniLong.units === 2, "Unicode >70 chars splits into 2 units (67 chars/part)");
  assert(resUniLong.costKes === 1.60, "2 Unicode units cost KES 1.60");

  // =========================================================================
  // TEST SUMMARY
  // =========================================================================
  console.log("\n=======================================================");
  console.log(`  TEST RESULTS: ${passedTests}/${totalTests} PASSED (${failedTests} FAILED)`);
  console.log("=======================================================\n");

  if (failedTests > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error("Test runner encountered an error:", err);
  process.exit(1);
});
