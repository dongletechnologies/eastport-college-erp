/**
 * Verification Test Suite: NCBA Bank Open Banking & Payment Pooling Integration
 * Tests:
 * 1. Default & Persisted NCBA Settings stickiness
 * 2. NCBA Counter / Pesalink / RTGS / EFT deposit ingestion & student matching
 * 3. Suspense vault routing when narrative lacks a valid admission number
 * 4. NCBA Lipa Na M-Pesa STK Push helper dispatch (Paybill 888880)
 * 5. Integrity and existence of persistent storage files on disk
 */

import { describe, it } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { PaymentAndSmsService, NcbaPoolingSettings } from "../src/services/paymentAndSmsService";
import { EastportCollegeDatabase } from "../src/db";

console.log("\n=======================================================");
console.log("  EASTPORT ERP — NCBA BANK INTEGRATION VERIFICATION");
console.log("=======================================================\n");

let passedCount = 0;
let failedCount = 0;

function testAssert(desc: string, condition: boolean, details?: string) {
  if (condition) {
    passedCount++;
    console.log(`  ✓ PASS: ${desc}`);
  } else {
    failedCount++;
    console.error(`  ✗ FAIL: ${desc} ${details ? `(${details})` : ""}`);
  }
}

// ---------------------------------------------------------------------------
// TEST GROUP 1: Persistent Configuration & Settings Stickiness
// ---------------------------------------------------------------------------
console.log("► TEST GROUP 1: NCBA Settings Persistence & Retrieval");

const initialSettings = PaymentAndSmsService.getNcbaPoolingSettings();
testAssert("NCBA Settings returns valid default object", typeof initialSettings === "object" && initialSettings !== null);
testAssert("Default Account Number matches 1002938475", initialSettings.accountNumber === "1002938475");
testAssert("Default Paybill matches 888880", initialSettings.paybillNumber === "888880");
testAssert("Default Bank Name is NCBA Bank Kenya PLC", initialSettings.bankName.includes("NCBA Bank"));

// Test updating settings
const updatedConfig: Partial<NcbaPoolingSettings> = {
  accountTitle: "EASTPORT INTL COLLEGE - MAIN FEE COLLECTION",
  pollingIntervalMinutes: 3,
  stkRoutingMode: "NCBA_PAYBILL_888880",
  autoSmsNotify: true,
  autoClearExamDebarment: true
};

const savedSettings = PaymentAndSmsService.saveNcbaPoolingSettings(updatedConfig);
testAssert("saveNcbaPoolingSettings updates account title", savedSettings.accountTitle === "EASTPORT INTL COLLEGE - MAIN FEE COLLECTION");
testAssert("saveNcbaPoolingSettings updates polling interval", savedSettings.pollingIntervalMinutes === 3);
testAssert("saveNcbaPoolingSettings persists STK routing mode", savedSettings.stkRoutingMode === "NCBA_PAYBILL_888880");

const reloadedSettings = PaymentAndSmsService.getNcbaPoolingSettings();
testAssert("Reloaded settings preserve updated account title", reloadedSettings.accountTitle === "EASTPORT INTL COLLEGE - MAIN FEE COLLECTION");
testAssert("Reloaded settings preserve updated polling interval", reloadedSettings.pollingIntervalMinutes === 3);

// ---------------------------------------------------------------------------
// TEST GROUP 2: Disk Persistence Files Verification
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 2: Canonical Database Disk Files Integrity");

const settingsFilePath = path.join(process.cwd(), "system", "database", "ncba_settings.json");
const transactionsFilePath = path.join(process.cwd(), "system", "database", "ncba_transactions.json");

testAssert("system/database/ncba_settings.json exists on disk", fs.existsSync(settingsFilePath));
testAssert("system/database/ncba_transactions.json exists on disk", fs.existsSync(transactionsFilePath));

if (fs.existsSync(settingsFilePath)) {
  const diskSettingsRaw = fs.readFileSync(settingsFilePath, "utf8");
  const diskSettings = JSON.parse(diskSettingsRaw);
  testAssert("Disk settings contains valid JSON with paybill 888880", diskSettings.paybillNumber === "888880");
  testAssert("Disk settings contains valid account number 1002938475", diskSettings.accountNumber === "1002938475");
}

if (fs.existsSync(transactionsFilePath)) {
  const diskTxRaw = fs.readFileSync(transactionsFilePath, "utf8");
  const diskTx = JSON.parse(diskTxRaw);
  testAssert("Disk transactions is a valid array", Array.isArray(diskTx));
}

// ---------------------------------------------------------------------------
// TEST GROUP 3: Inward Remittance Processing & Auto-Reconciliation
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 3: Deposit Ingestion & Student Matching");

// Seed test student in mock DB
const mockStudent = {
  id: "STD-NCBA-TEST-01",
  fullName: "Mercy Wanjiku Kamau",
  admissionNo: "EITC/CNA-CARE/888/026",
  phone: "0711998877",
  status: "Active"
};
EastportCollegeDatabase.save("students", [mockStudent]);

// Case A: Narrative contains exact admission number -> Reconciled
const matchedResult = PaymentAndSmsService.processNcbaBankTransaction({
  bankReference: `NCBA${Date.now()}`,
  amount: 15000,
  payerName: "Peter Kamau (Father)",
  payerPhone: "0722334455",
  narrative: "FEE PAYMENT EITC/CNA-CARE/888/026 TERM 1",
  paymentChannel: "NCBA_PESALINK"
}, [mockStudent]);

testAssert("Matched deposit returns success: true", matchedResult.success === true);
testAssert("Matched deposit transaction has status RECONCILED", matchedResult.transaction.status === "RECONCILED");
testAssert("Matched deposit extracted correct admission number", matchedResult.transaction.extractedAdmissionNo === "EITC/CNA-CARE/888/026");
testAssert("Matched deposit resolved student full name", matchedResult.transaction.resolvedStudentName === "Mercy Wanjiku Kamau");
testAssert("Matched deposit generated official receipt", typeof matchedResult.receipt?.id === "string" && (matchedResult.receipt.id.startsWith("EITC/") || matchedResult.receipt.id.startsWith("REC-") || matchedResult.receipt.id.startsWith("RCP-")));

// Case B: Narrative without admission number -> Suspense Vault
const suspenseResult = PaymentAndSmsService.processNcbaBankTransaction({
  bankReference: `NCBA${Date.now() + 1}`,
  amount: 8000,
  payerName: "Anonymous Well-Wisher",
  narrative: "DONATION / TUITION SUPPORT",
  paymentChannel: "NCBA_BRANCH_CASH"
}, [mockStudent]);

testAssert("Unmatched deposit is marked as suspense", suspenseResult.isSuspense === true);
testAssert("Suspense deposit has status SUSPENSE", suspenseResult.transaction.status === "SUSPENSE");
testAssert("Suspense deposit resolvedStudentId is undefined/null", !suspenseResult.transaction.resolvedStudentId);

// ---------------------------------------------------------------------------
// TEST GROUP 4: NCBA STK Push Helper Verification
// ---------------------------------------------------------------------------
console.log("\n► TEST GROUP 4: NCBA STK Push Initiation Helper");

PaymentAndSmsService.triggerNcbaStkPush({
  phone: "0712345678",
  amount: 2500,
  studentAdmNo: "EITC/CNA-CARE/888/026",
  accountReference: "EITC/CNA-CARE/888/026",
  studentName: "Mercy Wanjiku Kamau"
}).then((stkRes) => {
  testAssert("STK Push response contains checkoutRequestId or success", stkRes.checkoutRequestId !== undefined || stkRes.success !== undefined);
  testAssert("STK Push response message indicates dispatch", typeof stkRes.message === "string" && stkRes.message.length > 0);

  // Check persisted transactions in database
  const allTxs = PaymentAndSmsService.getNcbaBankTransactions();
  testAssert("getNcbaBankTransactions returns an array with transactions", Array.isArray(allTxs) && allTxs.length >= 2);

  // Clean up test student and test transactions to maintain pristine clean slate
  EastportCollegeDatabase.save("students", []);
  PaymentAndSmsService.saveNcbaBankTransactions([]);
  const ncbaTxFile = path.join(process.cwd(), "system", "database", "ncba_transactions.json");
  if (fs.existsSync(ncbaTxFile)) {
    fs.writeFileSync(ncbaTxFile, "[]\n", "utf-8");
  }
  testAssert("ncba_transactions.json cleaned to empty array after test", fs.readFileSync(ncbaTxFile, "utf-8").trim() === "[]");

  console.log("\n=======================================================");
  console.log(`  NCBA TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
  console.log("=======================================================\n");

  if (failedCount > 0) {
    process.exit(1);
  }
}).catch((err) => {
  console.error("STK Push helper threw unexpected error:", err);
  process.exit(1);
});
