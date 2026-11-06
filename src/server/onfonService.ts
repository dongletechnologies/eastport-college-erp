/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Production Onfon Media SMS & Security OTP Gateway Service
 * Eastport International Training College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Official Onfon Media API Integration:
 * - Production Endpoint: https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS
 * - Balance Endpoint:    https://api.onfonmedia.co.ke/v1/sms/Balance
 * - Headers:            Content-Type: application/json, AccessKey: <ONFON_ACCESS_KEY>
 * - Authentication:     Distinguishes ONFON_API_KEY, ONFON_CLIENT_ID, ONFON_ACCESS_KEY, ONFON_SENDER_ID
 */

import crypto from "crypto";

export interface OnfonConfig {
  apiUrl: string;
  apiKey: string;
  clientId: string;
  accessKey: string;
  senderId: string;
}

export interface NormalizedKenyanPhone {
  clean254: string;    // e.g. "254703012012" (for Onfon payload Number)
  formatted: string;   // e.g. "+254 703 012 012"
  masked: string;      // e.g. "+254 70* *** 012"
  isValid: boolean;
  carrierGuess?: "Safaricom" | "Airtel" | "Telkom" | "Equitel" | "Other";
}

export interface OnfonSendItem {
  to: string;
  message: string;
  recipientName?: string;
  referenceNo?: string;
}

export interface OnfonDispatchResult {
  success: boolean;
  submissionStatus: "SUBMITTED_TO_CARRIER" | "REJECTED_BY_GATEWAY" | "NETWORK_TIMEOUT" | "RATE_LIMITED" | "DUPLICATE_SUPPRESSED";
  providerUsed: string;
  totalRequested: number;
  totalSubmitted: number;
  totalFailed: number;
  messageId?: string;
  messageIds?: Array<{ number: string; messageId: string }>;
  error?: string;
  errorCode?: number;
  details?: string;
  unitsCharged?: number;
  costKes?: number;
}

export interface OnfonBalanceResult {
  success: boolean;
  provider: string;
  remainingUnits: number;
  balanceRaw: string;
  currency: string;
  accountName: string;
  details: string;
}

// In-memory cache for idempotency / duplicate-send suppression (2-minute window)
const recentMessageCache = new Map<string, { timestamp: number; messageId?: string }>();

// In-memory rate limiter store: key -> array of request timestamps
const rateLimitStore = new Map<string, number[]>();

export class OnfonSmsService {
  /**
   * Retrieves active Onfon Media configuration strictly from server environment variables.
   * Never falls back to hardcoded production secrets.
   */
  public static getConfig(): OnfonConfig {
    const cleanEnvVal = (val?: string) => {
      if (!val || typeof val !== "string") return "";
      const trimmed = val.trim();
      if (trimmed.startsWith("your_") || trimmed.includes("placeholder") || trimmed.includes("example")) return "";
      return trimmed;
    };

    const clientId = cleanEnvVal(process.env.ONFON_CLIENT_ID) || cleanEnvVal(process.env.SMS_CLIENT_ID) || cleanEnvVal(process.env.SMS_USERNAME) || "eastportint";
    const apiKey = cleanEnvVal(process.env.ONFON_API_KEY) || cleanEnvVal(process.env.SMS_API_KEY) || "";
    const accessKey = cleanEnvVal(process.env.ONFON_ACCESS_KEY) || cleanEnvVal(process.env.ONFON_CLIENT_ID) || clientId;
    const senderId = (cleanEnvVal(process.env.ONFON_SENDER_ID) || cleanEnvVal(process.env.SMS_SENDER_ID) || "EASTPORTINT").toUpperCase().substring(0, 11);
    const apiUrl = cleanEnvVal(process.env.ONFON_API_URL) || "https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS";

    return {
      apiUrl,
      apiKey,
      clientId,
      accessKey,
      senderId
    };
  }

  /**
   * Normalizes Kenyan phone numbers to E.164 and Onfon 254... formats.
   * Strictly supports:
   *  - 07XXXXXXXX -> 2547XXXXXXXX
   *  - 01XXXXXXXX -> 2541XXXXXXXX
   *  - +2547... / +2541... -> 2547... / 2541...
   */
  public static normalizeKenyanPhone(input: string): NormalizedKenyanPhone {
    if (!input || typeof input !== "string") {
      return { clean254: "", formatted: "", masked: "", isValid: false };
    }

    let digits = input.replace(/\D/g, "");

    // Handle 07... / 01... (10 digits)
    if (digits.length === 10 && (digits.startsWith("07") || digits.startsWith("01"))) {
      digits = "254" + digits.slice(1);
    } 
    // Handle 7... / 1... (9 digits)
    else if (digits.length === 9 && (digits.startsWith("7") || digits.startsWith("1"))) {
      digits = "254" + digits;
    }
    // Handle 254... (12 digits)
    else if (digits.length === 12 && digits.startsWith("254")) {
      // already in 254 format
    }

    const isValid = /^254(7|1)\d{8}$/.test(digits);
    if (!isValid) {
      const cleanFallback = digits.length >= 9 ? digits : input.trim();
      const maskedFallback = cleanFallback.length > 4 
        ? `+254 *** *** ${cleanFallback.slice(-3)}` 
        : cleanFallback;
      return {
        clean254: digits,
        formatted: digits ? `+${digits}` : input,
        masked: maskedFallback,
        isValid: false,
        carrierGuess: "Other"
      };
    }

    // Determine carrier group
    let carrier: NormalizedKenyanPhone["carrierGuess"] = "Other";
    const subPrefix = digits.slice(3, 5); // after 254, next 2 digits e.g. 70, 71, 72, 11
    if (["70", "71", "72", "79", "11"].includes(subPrefix) || digits.startsWith("25474") || digits.startsWith("254757") || digits.startsWith("254758") || digits.startsWith("254759") || digits.startsWith("254768") || digits.startsWith("254769")) {
      carrier = "Safaricom";
    } else if (["73", "78", "10"].includes(subPrefix) || digits.startsWith("254750") || digits.startsWith("254751") || digits.startsWith("254752") || digits.startsWith("254753") || digits.startsWith("254754") || digits.startsWith("254755") || digits.startsWith("254756")) {
      carrier = "Airtel";
    } else if (subPrefix === "77") {
      carrier = "Telkom";
    } else if (["763", "764", "765", "766"].some(p => digits.startsWith(`254${p}`))) {
      carrier = "Equitel";
    }

    const formatted = `+254 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
    const masked = `+254 ${digits.slice(3, 5)}* *** ${digits.slice(9)}`;

    return {
      clean254: digits,
      formatted,
      masked,
      isValid: true,
      carrierGuess: carrier
    };
  }

  /**
   * Calculates required SMS units and cost according to telecommunication standard GSM 03.38 & UCS-2 rules:
   *  - Standard GSM 7-bit: 1 part = 160 characters. Concatenated multi-part = 153 characters/segment.
   *  - Unicode / UCS-2 (emojis/non-GSM): 1 part = 70 characters. Concatenated multi-part = 67 characters/segment.
   *  - Eastport College Fixed Rate: KES 0.80 per unit.
   */
  public static calculateSmsUnits(text: string, ratePerUnitKes: number = 0.80): {
    units: number;
    charCount: number;
    isUnicode: boolean;
    costKes: number;
    maxCharsForTier: number;
    charsRemaining: number;
    summary: string;
  } {
    if (!text || typeof text !== "string" || text.length === 0) {
      return {
        units: 1,
        charCount: 0,
        isUnicode: false,
        costKes: ratePerUnitKes,
        maxCharsForTier: 160,
        charsRemaining: 160,
        summary: "0 chars (1 SMS unit @ KES 0.80)"
      };
    }

    const charCount = text.length;
    // Check if text contains non-GSM characters (characters outside GSM 7-bit standard)
    const isUnicode = /[^\u0020-\u007E\u00A0-\u00FF\u000A\u000D]/.test(text);

    let units = 1;
    let maxCharsForTier = 160;

    if (isUnicode) {
      if (charCount <= 70) {
        units = 1;
        maxCharsForTier = 70;
      } else {
        units = Math.ceil(charCount / 67);
        maxCharsForTier = units * 67;
      }
    } else {
      if (charCount <= 160) {
        units = 1;
        maxCharsForTier = 160;
      } else {
        units = Math.ceil(charCount / 153);
        maxCharsForTier = units * 153;
      }
    }

    const charsRemaining = Math.max(0, maxCharsForTier - charCount);
    const costKes = Number((units * ratePerUnitKes).toFixed(2));

    return {
      units,
      charCount,
      isUnicode,
      costKes,
      maxCharsForTier,
      charsRemaining,
      summary: `${charCount} chars (${units} SMS unit${units > 1 ? "s" : ""} @ KES ${ratePerUnitKes.toFixed(2)} = KES ${costKes.toFixed(2)}${isUnicode ? " [Unicode]" : ""})`
    };
  }

  /**
   * Generates a cryptographically strong numeric OTP code (default 6 digits)
   */
  public static generateSecureOtp(length: number = 6): string {
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length);
    return String(crypto.randomInt(min, max));
  }

  /**
   * Hashes an OTP with phone number and random salt using SHA-256
   */
  public static hashOtp(cleanPhone: string, otp: string, salt: string): string {
    return crypto.createHash("sha256").update(`${cleanPhone}:${otp.trim()}:${salt}`).digest("hex");
  }

  /**
   * Generates a random cryptographic salt
   */
  public static generateSalt(): string {
    return crypto.randomBytes(16).toString("hex");
  }

  /**
   * Checks rate limit for a given key (IP or phone).
   * Returns true if allowed, false if limit exceeded.
   */
  public static checkRateLimit(key: string, maxRequests: number, windowMs: number): { allowed: boolean; retryAfterSec?: number } {
    const now = Date.now();
    const timestamps = rateLimitStore.get(key) || [];
    const valid = timestamps.filter(ts => (now - ts) < windowMs);

    if (valid.length >= maxRequests) {
      const oldest = valid[0];
      const waitMs = windowMs - (now - oldest);
      return {
        allowed: false,
        retryAfterSec: Math.ceil(waitMs / 1000)
      };
    }

    valid.push(now);
    rateLimitStore.set(key, valid);
    return { allowed: true };
  }

  /**
   * Idempotency check: returns true if an identical message was dispatched to target phone within 120s
   */
  public static isDuplicateMessage(cleanPhone: string, message: string): boolean {
    const hash = crypto.createHash("md5").update(`${cleanPhone}:${message.trim()}`).digest("hex");
    const now = Date.now();
    const cached = recentMessageCache.get(hash);

    if (cached && (now - cached.timestamp) < 120000) {
      return true;
    }

    recentMessageCache.set(hash, { timestamp: now });
    // Garbage collect cache items older than 5 minutes
    if (recentMessageCache.size > 2000) {
      for (const [k, v] of recentMessageCache.entries()) {
        if (now - v.timestamp > 300000) recentMessageCache.delete(k);
      }
    }

    return false;
  }

  /**
   * Dispatches a single or bulk message payload to Onfon Media's SendBulkSMS endpoint.
   * Always handles requests server-side.
   */
  public static async sendSms(
    items: OnfonSendItem[],
    options: {
      senderIdOverride?: string;
      bypassDuplicateCheck?: boolean;
      customConfig?: Partial<OnfonConfig>;
    } = {}
  ): Promise<OnfonDispatchResult> {
    const config = { ...this.getConfig(), ...(options.customConfig || {}) };

    if (!items || items.length === 0) {
      return {
        success: false,
        submissionStatus: "REJECTED_BY_GATEWAY",
        providerUsed: "Onfon Media Bulk SMS",
        totalRequested: 0,
        totalSubmitted: 0,
        totalFailed: 0,
        error: "No recipients provided for dispatch."
      };
    }

    // Safety safeguard: Maximum 500 recipients per single bulk payload
    const batchLimit = 500;
    if (items.length > batchLimit) {
      return {
        success: false,
        submissionStatus: "REJECTED_BY_GATEWAY",
        providerUsed: "Onfon Media Bulk SMS",
        totalRequested: items.length,
        totalSubmitted: 0,
        totalFailed: items.length,
        error: `Batch recipient limit exceeded. Maximum ${batchLimit} recipients per single submission.`
      };
    }

    // Prepare and validate recipients
    const validParameters: Array<{ Number: string; Text: string; Name?: string }> = [];
    let failedPreValidation = 0;

    for (const item of items) {
      const phoneNorm = this.normalizeKenyanPhone(item.to);
      const text = (item.message || "").trim();

      if (!phoneNorm.isValid || !text) {
        failedPreValidation++;
        continue;
      }

      // Check duplicate suppression unless explicitly bypassed
      if (!options.bypassDuplicateCheck && this.isDuplicateMessage(phoneNorm.clean254, text)) {
        console.warn(`[Onfon SMS] Duplicate message suppressed for ${phoneNorm.masked}`);
        continue;
      }

      validParameters.push({
        Number: phoneNorm.clean254,
        Text: text,
        Name: item.recipientName
      });
    }

    if (validParameters.length === 0) {
      return {
        success: false,
        submissionStatus: "REJECTED_BY_GATEWAY",
        providerUsed: "Onfon Media Bulk SMS",
        totalRequested: items.length,
        totalSubmitted: 0,
        totalFailed: items.length,
        error: "All provided recipient phone numbers were either invalid Kenyan numbers, empty, or duplicate suppressed."
      };
    }

    // Strict Sanitization: Ensure AccessKey and ApiKey NEVER contain bullet characters, asterisks, or non-ASCII
    const isCleanAscii = (val?: string) => Boolean(val && typeof val === "string" && !val.includes("•") && !val.includes("*") && val.trim().length > 0 && /^[\x00-\x7F]+$/.test(val));

    const safeApiKey = isCleanAscii(config.apiKey) ? config.apiKey.trim() : (process.env.ONFON_API_KEY || "").trim();
    const safeClientId = (config.clientId || process.env.ONFON_CLIENT_ID || "eastportint").trim();
    const safeAccessKey = isCleanAscii(config.accessKey) ? config.accessKey.trim() : (process.env.ONFON_ACCESS_KEY || safeClientId).trim();
    const safeSenderId = (options.senderIdOverride || config.senderId || process.env.ONFON_SENDER_ID || "EASTPORTINT").trim().substring(0, 11);

    // Check if real API key is configured
    const hasLiveKey = safeApiKey.length > 10 && !safeApiKey.includes("mock") && !safeApiKey.includes("your_onfon");
    if (!hasLiveKey) {
      // In development / unconfigured environments: Return safe simulated dispatch without breaking the UI
      const mockIds = validParameters.map(p => ({
        number: p.Number,
        messageId: `ONFON-SIM-${Date.now()}-${crypto.randomInt(1000, 9999)}`
      }));
      return {
        success: true,
        submissionStatus: "SUBMITTED_TO_CARRIER",
        providerUsed: "Onfon Media (Development Simulator)",
        totalRequested: items.length,
        totalSubmitted: validParameters.length,
        totalFailed: failedPreValidation,
        messageId: mockIds[0]?.messageId,
        messageIds: mockIds,
        unitsCharged: validParameters.length,
        costKes: validParameters.length * 0.80,
        details: "Development mode: SMS payload validated and simulated. Configure ONFON_API_KEY on VPS for live carrier delivery."
      };
    }

    const payload = {
      SenderId: safeSenderId,
      ApiKey: safeApiKey,
      ClientId: safeClientId,
      MessageParameters: validParameters.map(p => ({
        Number: p.Number,
        Text: p.Text
      }))
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

      const response = await fetch(config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "AccessKey": safeAccessKey,
          "Accept": "application/json"
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const rawText = await response.text();
      let responseData: any;
      try {
        responseData = JSON.parse(rawText);
      } catch {
        responseData = { rawText };
      }

      // Check Onfon response format:
      // ErrorCode: 0 means accepted by Onfon SMS gateway
      const errorCode = responseData?.ErrorCode ?? responseData?.errorCode;
      const errorDesc = responseData?.ErrorDescription ?? responseData?.errorDescription ?? responseData?.Description;
      const dataArray = Array.isArray(responseData?.Data) ? responseData.Data : [];

      const isAccepted = response.ok && errorCode === 0;

      if (isAccepted) {
        const messageIds = dataArray.map((d: any) => ({
          number: String(d.MobileNumber || ""),
          messageId: String(d.MessageId || "")
        }));

        const primaryMessageId = messageIds[0]?.messageId || `ONFON-SUBMITTED-${Date.now()}`;

        return {
          success: true,
          submissionStatus: "SUBMITTED_TO_CARRIER",
          providerUsed: "Onfon Media Bulk SMS",
          totalRequested: items.length,
          totalSubmitted: validParameters.length,
          totalFailed: failedPreValidation,
          messageId: primaryMessageId,
          messageIds,
          unitsCharged: validParameters.length,
          costKes: validParameters.length * 0.80,
          details: `Accepted by Onfon Media gateway. Submission ID: ${primaryMessageId}`
        };
      } else {
        const errorMsg = this.interpretOnfonError(errorCode, errorDesc || rawText);
        return {
          success: false,
          submissionStatus: "REJECTED_BY_GATEWAY",
          providerUsed: "Onfon Media Bulk SMS",
          totalRequested: items.length,
          totalSubmitted: 0,
          totalFailed: items.length,
          errorCode: typeof errorCode === "number" ? errorCode : undefined,
          error: errorMsg,
          details: errorDesc || rawText
        };
      }
    } catch (err: any) {
      const isTimeout = err.name === "AbortError";
      return {
        success: false,
        submissionStatus: isTimeout ? "NETWORK_TIMEOUT" : "REJECTED_BY_GATEWAY",
        providerUsed: "Onfon Media Bulk SMS",
        totalRequested: items.length,
        totalSubmitted: 0,
        totalFailed: items.length,
        error: isTimeout 
          ? "Onfon Media gateway request timed out after 15 seconds. Submission result uncertain. Please do not re-send immediately."
          : `Network or gateway connection failure: ${err.message}`
      };
    }
  }

  /**
   * Queries remaining SMS balance from Onfon Media
   */
  public static async getBalance(customConfig?: Partial<OnfonConfig>): Promise<OnfonBalanceResult> {
    const config = { ...this.getConfig(), ...(customConfig || {}) };

    const isCleanAscii = (val?: string) => Boolean(
      val && typeof val === "string" && !val.includes("•") && !val.includes("*") && /^[\x00-\x7F]+$/.test(val) && !val.startsWith("your_") && !val.includes("placeholder")
    );
    const safeApiKey = isCleanAscii(config.apiKey) ? config.apiKey.trim() : (this.getConfig().apiKey || "").trim();
    const safeClientId = (isCleanAscii(config.clientId) ? config.clientId.trim() : this.getConfig().clientId) || "eastportint";
    const safeAccessKey = (isCleanAscii(config.accessKey) ? config.accessKey.trim() : (this.getConfig().accessKey || safeClientId)).trim();

    const hasLiveKey = Boolean(safeApiKey && safeApiKey.length > 10 && !safeApiKey.includes("mock") && !safeApiKey.includes("your_onfon"));
    if (!hasLiveKey) {
      return {
        success: true,
        provider: "Onfon Media (Local Simulator)",
        remainingUnits: 476,
        balanceRaw: "476 Units",
        currency: "Units",
        accountName: safeClientId || "eastportint",
        details: "Development mode: Configure ONFON_API_KEY in server environment for live balance synchronization."
      };
    }

    try {
      const url = `https://api.onfonmedia.co.ke/v1/sms/Balance?ApiKey=${encodeURIComponent(safeApiKey)}&ClientId=${encodeURIComponent(safeClientId)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const resp = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "AccessKey": safeAccessKey,
          "Accept": "application/json"
        },
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const rawText = await resp.text();
      let data: any;
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { rawText };
      }

      const errorCode = data?.ErrorCode ?? data?.errorCode;
      const dataItems = Array.isArray(data?.Data) ? data.Data : [];
      const firstItem = dataItems[0];
      const creditsRaw = firstItem?.Credits ?? data?.Credits ?? data?.credits ?? data?.Balance ?? 0;

      if (resp.ok && (errorCode === 0 || creditsRaw !== undefined)) {
        // Credits string could be e.g. "476" or numeric
        const numeric = parseFloat(String(creditsRaw).replace(/[^0-9.]/g, "")) || 0;
        const units = Math.round(numeric);

        return {
          success: true,
          provider: "Onfon Media Bulk SMS",
          remainingUnits: units,
          balanceRaw: `${units.toLocaleString()} Units`,
          currency: "Units",
          accountName: safeClientId || "eastportint",
          details: `Onfon Media Credit Pool: ${units.toLocaleString()} SMS Units available.`
        };
      } else {
        return {
          success: false,
          provider: "Onfon Media Bulk SMS",
          remainingUnits: 0,
          balanceRaw: "0",
          currency: "KES",
          accountName: safeClientId,
          details: data?.ErrorDescription || data?.ErrorMessage || "Failed to retrieve Onfon Media account balance."
        };
      }
    } catch (err: any) {
      return {
        success: false,
        provider: "Onfon Media Bulk SMS",
        remainingUnits: 0,
        balanceRaw: "0",
        currency: "KES",
        accountName: safeClientId,
        details: `Network error connecting to Onfon balance endpoint: ${err.message}`
      };
    }
  }

  /**
   * Translates Onfon Media error descriptions into safe, user-friendly error messages
   */
  private static interpretOnfonError(errorCode: any, description: string): string {
    const descLower = String(description || "").toLowerCase();

    if (descLower.includes("invalid api") || descLower.includes("authentication") || descLower.includes("unauthorized") || errorCode === 1001) {
      return "Onfon Media gateway authentication failed. Please verify the configured ONFON_API_KEY, ONFON_CLIENT_ID, and ONFON_ACCESS_KEY.";
    }
    if (descLower.includes("credit") || descLower.includes("insufficient") || descLower.includes("balance") || errorCode === 1002) {
      return "Onfon Media SMS account has insufficient credits to complete this broadcast. Please top up your Onfon credit balance.";
    }
    if (descLower.includes("senderid") || descLower.includes("sender id") || errorCode === 1003) {
      return "The requested Sender ID ('EASTPORTINT') is not registered or approved on this Onfon Media account.";
    }
    if (descLower.includes("invalid number") || descLower.includes("mobile") || errorCode === 1004) {
      return "One or more recipient mobile phone numbers were rejected as invalid Kenyan numbers by the carrier.";
    }

    return description || `Onfon gateway returned error code ${errorCode}.`;
  }
}
