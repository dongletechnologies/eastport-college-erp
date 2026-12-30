import nodemailer from "nodemailer";
import { OnfonSmsService } from "./onfonService";

export const DEFAULT_ADMISSIONS_ALERT_PHONE = "0757478077";
export const DEFAULT_ADMISSIONS_ALERT_EMAIL = "eastportinternationaltrainingcollege@gmail.com";

function isRealConfigValue(val?: string | null): boolean {
  if (!val) return false;
  const trimmed = String(val).trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("your_") || lower.includes("mock") || lower === "changeme") {
    return false;
  }
  return true;
}

export interface EmailTransportResolution {
  configured: boolean;
  provider: "resend" | "gmail" | "smtp" | "none";
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  pass?: string;
  from?: string;
  resendApiKey?: string;
  recipients: string[];
  reason?: string;
}

export function resolveEmailNotificationConfig(
  env: Record<string, string | undefined> = process.env
): EmailTransportResolution {
  const rawRecipients = env.ADMISSIONS_ALERT_EMAIL || DEFAULT_ADMISSIONS_ALERT_EMAIL;
  const recipients = rawRecipients
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.includes("@"));
  const finalRecipients = recipients.length > 0 ? recipients : [DEFAULT_ADMISSIONS_ALERT_EMAIL];

  // 1. Optional Resend HTTPS API (works even when VPS outbound SMTP ports are blocked)
  if (isRealConfigValue(env.RESEND_API_KEY)) {
    return {
      configured: true,
      provider: "resend",
      resendApiKey: String(env.RESEND_API_KEY).trim(),
      from: isRealConfigValue(env.RESEND_FROM)
        ? String(env.RESEND_FROM).trim()
        : isRealConfigValue(env.SMTP_FROM)
        ? String(env.SMTP_FROM).trim()
        : "Eastport Admissions <onboarding@resend.dev>",
      recipients: finalRecipients,
    };
  }

  // 2. Explicit Gmail App Password config (recommended for Gmail recipients)
  const gmailUser = isRealConfigValue(env.GMAIL_USER)
    ? String(env.GMAIL_USER).trim()
    : isRealConfigValue(env.SMTP_USER) && String(env.SMTP_USER).toLowerCase().includes("@gmail.com")
    ? String(env.SMTP_USER).trim()
    : DEFAULT_ADMISSIONS_ALERT_EMAIL;

  if (isRealConfigValue(env.GMAIL_APP_PASSWORD)) {
    const cleanPass = String(env.GMAIL_APP_PASSWORD).replace(/\s+/g, "");
    return {
      configured: true,
      provider: "gmail",
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: gmailUser,
      pass: cleanPass,
      from: isRealConfigValue(env.SMTP_FROM)
        ? String(env.SMTP_FROM).trim()
        : `Eastport College Admissions <${gmailUser}>`,
      recipients: finalRecipients,
    };
  }

  // 3. Generic SMTP (or Gmail via SMTP_USER / SMTP_PASS)
  const smtpUser = isRealConfigValue(env.SMTP_USER) ? String(env.SMTP_USER).trim() : "";
  const smtpPass = isRealConfigValue(env.SMTP_PASS) ? String(env.SMTP_PASS).trim() : "";
  if (smtpUser && smtpPass) {
    const isGmailUser = smtpUser.toLowerCase().endsWith("@gmail.com");
    const explicitHost = isRealConfigValue(env.SMTP_HOST) ? String(env.SMTP_HOST).trim() : "";
    const host =
      isGmailUser && (!explicitHost || explicitHost === "mail.eastportinternationalcollege.ac.ke")
        ? "smtp.gmail.com"
        : explicitHost || "mail.eastportinternationalcollege.ac.ke";
    const port = Number(env.SMTP_PORT) || (isGmailUser || host === "smtp.gmail.com" ? 465 : 587);
    const secure =
      env.SMTP_SECURE !== undefined
        ? String(env.SMTP_SECURE).toLowerCase() === "true"
        : port === 465;

    return {
      configured: true,
      provider: host === "smtp.gmail.com" ? "gmail" : "smtp",
      host,
      port,
      secure,
      user: smtpUser,
      pass: host === "smtp.gmail.com" ? smtpPass.replace(/\s+/g, "") : smtpPass,
      from: isRealConfigValue(env.SMTP_FROM)
        ? String(env.SMTP_FROM).trim()
        : `Eastport College Admissions <${smtpUser}>`,
      recipients: finalRecipients,
    };
  }

  return {
    configured: false,
    provider: "none",
    recipients: finalRecipients,
    reason: "Email credentials not configured (set GMAIL_APP_PASSWORD, SMTP_PASS, or RESEND_API_KEY in server environment).",
  };
}

export function resolveAdmissionsAlertPhones(
  env: Record<string, string | undefined> = process.env
): Array<{ clean254: string; formatted: string }> {
  const raw = env.ADMISSIONS_ALERT_PHONE || DEFAULT_ADMISSIONS_ALERT_PHONE;
  const map = new Map<string, string>();
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const norm = OnfonSmsService.normalizeKenyanPhone(trimmed);
    if (norm.isValid && !map.has(norm.clean254)) {
      map.set(norm.clean254, norm.formatted);
    }
  }
  return Array.from(map.entries()).map(([clean254, formatted]) => ({ clean254, formatted }));
}

function escapeHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface NewApplicationAlertPayload {
  applicationId: string;
  isInquiryOnly: boolean;
  applicant?: {
    id?: string;
    fullName?: string;
    phone?: string;
    guardianPhone?: string;
    guardianName?: string;
    email?: string;
    courseName?: string;
    intendedGrade?: string;
    classApplied?: string;
    level?: string;
    intakeSession?: string;
    studyMode?: string;
    kcseMeanGrade?: string;
    kcseIndexNo?: string;
    county?: string;
    nationalIdNo?: string;
    submittedAt?: string;
  } | null;
  inquiry?: {
    studentName?: string;
    phone?: string;
    email?: string;
    intendedGrade?: string;
  } | null;
  lead?: {
    studentName?: string;
    phone?: string;
    email?: string;
    gradeApplying?: string;
  } | null;
}

export interface ApplicationAlertDeps {
  otpSettings?: {
    apiKey?: string;
    clientId?: string;
    senderId?: string;
    accessKey?: string;
  };
  env?: Record<string, string | undefined>;
  sendSmsFn?: typeof OnfonSmsService.sendSms;
  createMailTransportFn?: typeof nodemailer.createTransport;
  fetchFn?: typeof fetch;
  onSmsOutboxEntry?: (entry: any) => void;
  onAudit?: (action: string, details: Record<string, any>) => void;
}

export interface ApplicationAlertResult {
  applicantSmsDispatched: boolean;
  adminSmsDispatched: boolean;
  adminSmsRecipients: string[];
  emailDispatched: boolean;
  emailProvider: string;
  emailRecipients: string[];
  emailError?: string;
  adminSmsError?: string;
}

export async function dispatchNewApplicationNotifications(
  payload: NewApplicationAlertPayload,
  deps: ApplicationAlertDeps = {}
): Promise<ApplicationAlertResult> {
  const env = deps.env || process.env;
  const otp = deps.otpSettings || {};
  const sendSmsFn = deps.sendSmsFn || OnfonSmsService.sendSms.bind(OnfonSmsService);
  const createTransportFn = deps.createMailTransportFn || nodemailer.createTransport;
  const fetchFn = deps.fetchFn || fetch;

  const result: ApplicationAlertResult = {
    applicantSmsDispatched: false,
    adminSmsDispatched: false,
    adminSmsRecipients: [],
    emailDispatched: false,
    emailProvider: "none",
    emailRecipients: [],
  };

  const { applicationId, isInquiryOnly, applicant, inquiry, lead } = payload;
  const fullName = String(applicant?.fullName || inquiry?.studentName || lead?.studentName || "Applicant").trim();
  const applicantFirstName = fullName.split(/\s+/)[0] || "Applicant";
  const courseLabel = String(
    applicant?.courseName ||
      applicant?.intendedGrade ||
      applicant?.classApplied ||
      inquiry?.intendedGrade ||
      lead?.gradeApplying ||
      "TVET Programme"
  ).trim();
  const applicantPhoneRaw = String(applicant?.phone || inquiry?.phone || lead?.phone || "").trim();
  const applicantEmailRaw = String(applicant?.email || inquiry?.email || lead?.email || "").trim();

  // =========================================================================
  // 1. SMS DISPATCH (Onfon Media): Applicant Receipt + Admissions Alert (0757 478 077)
  // =========================================================================
  const activeApiKey = otp.apiKey || env.ONFON_API_KEY;
  const activeClientId = otp.clientId || env.ONFON_CLIENT_ID || "eastportint";
  const activeSenderMask = otp.senderId || env.ONFON_SENDER_ID || "EASTPORTINT";
  const activeAccessKey = otp.accessKey || env.ONFON_ACCESS_KEY || activeClientId;
  const smsConfigReady = isRealConfigValue(activeApiKey) && String(activeApiKey).trim().length > 5;

  const customSmsConfig = {
    apiUrl: env.ONFON_API_URL || "https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS",
    apiKey: activeApiKey,
    clientId: activeClientId,
    accessKey: activeAccessKey,
    senderId: activeSenderMask,
  };

  if (smsConfigReady) {
    // 1A. Admin Admissions Alert SMS to 0757 478 077 (only on actual new applications)
    if (!isInquiryOnly && applicant) {
      const adminPhones = resolveAdmissionsAlertPhones(env);
      if (adminPhones.length > 0) {
        const intakeLabel = applicant.intakeSession ? ` | Intake: ${applicant.intakeSession}` : "";
        const adminSmsMsg = `EASTPORT NEW APPLICATION ALERT: ${fullName} applied for ${courseLabel} (Ref: ${applicationId}). Phone: ${applicantPhoneRaw || "N/A"}${intakeLabel}. Open ERP Admissions to review.`;
        const adminItems = adminPhones.map((p) => ({
          to: p.clean254,
          message: adminSmsMsg,
          recipientName: "Eastport Admissions Desk",
          referenceNo: `ADM-${applicationId}`,
        }));

        try {
          const outcome = await sendSmsFn(adminItems, {
            senderIdOverride: activeSenderMask,
            bypassDuplicateCheck: true,
            customConfig: customSmsConfig,
          });
          if (outcome?.success) {
            result.adminSmsDispatched = true;
            result.adminSmsRecipients = adminPhones.map((p) => p.formatted);
            const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
            const smsAudit = OnfonSmsService.calculateSmsUnits(adminSmsMsg, 0.8);
            for (const p of adminPhones) {
              deps.onSmsOutboxEntry?.({
                id: `SMS-ADM-APP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
                senderMask: activeSenderMask,
                recipientName: "Eastport Admissions Desk",
                phone: p.formatted,
                provider: outcome.providerUsed || "Onfon Media",
                message: adminSmsMsg,
                units: smsAudit.units,
                costKes: smsAudit.costKes,
                status: "Delivered",
                submissionStatus: outcome.submissionStatus,
                messageId:
                  outcome.messageIds?.find((m: any) => m.number === p.clean254)?.messageId || outcome.messageId,
                timestamp: nowStr,
                gateway: outcome.providerUsed || "Onfon Media",
              });
            }
            deps.onAudit?.("Admissions SMS Alert Sent", {
              applicationId,
              recipients: result.adminSmsRecipients,
              course: courseLabel,
            });
          } else {
            result.adminSmsError = outcome?.error || outcome?.details || "Onfon rejected admin SMS alert.";
          }
        } catch (err: any) {
          result.adminSmsError = err?.message || "SMS dispatch exception";
        }
      }
    }

    // 1B. Applicant / Guardian SMS acknowledgment
    const rawApplicantPhones = [
      applicant?.phone,
      applicant?.guardianPhone,
      inquiry?.phone,
      lead?.phone,
    ].filter(Boolean) as string[];
    const applicantTargets = new Map<string, string>();
    const adminPhoneSet = new Set(resolveAdmissionsAlertPhones(env).map((p) => p.clean254));
    for (const rawPhone of rawApplicantPhones) {
      const norm = OnfonSmsService.normalizeKenyanPhone(rawPhone);
      if (norm.isValid && !applicantTargets.has(norm.clean254) && (!applicant || !adminPhoneSet.has(norm.clean254))) {
        applicantTargets.set(norm.clean254, norm.formatted);
      }
    }

    if (applicantTargets.size > 0) {
      const smsMsg = isInquiryOnly
        ? `EASTPORT COLLEGE: Hello ${applicantFirstName}, thank you for contacting Eastport Admissions regarding ${courseLabel} (Ref: ${applicationId}). We will reach out shortly. Tel: 0757478077.`
        : `EASTPORT COLLEGE: Dear ${applicantFirstName}, your online application (Ref: ${applicationId}) for ${courseLabel} has been received. Admissions will contact you shortly. Tel: 0757478077.`;

      try {
        const items = Array.from(applicantTargets.keys()).map((to254) => ({
          to: to254,
          message: smsMsg,
          recipientName: fullName,
          referenceNo: applicationId,
        }));
        const outcome = await sendSmsFn(items, {
          senderIdOverride: activeSenderMask,
          customConfig: customSmsConfig,
        });
        if (outcome?.success) {
          result.applicantSmsDispatched = true;
          const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
          for (const [clean254, formatted] of applicantTargets.entries()) {
            deps.onSmsOutboxEntry?.({
              id: `SMS-APP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
              senderMask: activeSenderMask,
              recipientName: fullName,
              phone: formatted,
              provider: outcome.providerUsed || "Onfon Media",
              message: smsMsg,
              units: 1,
              costKes: 0.8,
              status: "Delivered",
              submissionStatus: outcome.submissionStatus,
              messageId:
                outcome.messageIds?.find((m: any) => m.number === clean254)?.messageId || outcome.messageId,
              timestamp: nowStr,
              gateway: outcome.providerUsed || "Onfon Media",
            });
          }
        }
      } catch {
        // Non-blocking
      }
    }
  }

  // =========================================================================
  // 2. EMAIL ALERT TO eastportinternationaltrainingcollege@gmail.com (New Applications)
  // =========================================================================
  if (!isInquiryOnly && applicant) {
    const emailCfg = resolveEmailNotificationConfig(env);
    result.emailProvider = emailCfg.provider;
    result.emailRecipients = emailCfg.recipients;

    const subject = `[Eastport Admissions] New Application: ${fullName} — ${courseLabel} (${applicationId})`;
    const submittedDisplay = applicant.submittedAt
      ? new Date(applicant.submittedAt).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })
      : new Date().toLocaleString("en-KE", { timeZone: "Africa/Nairobi" });

    const textBody = [
      "NEW ONLINE APPLICATION RECEIVED — EASTPORT INTERNATIONAL TRAINING COLLEGE",
      "------------------------------------------------------------------------",
      `Reference ID   : ${applicationId}`,
      `Applicant Name : ${fullName}`,
      `Phone Number   : ${applicantPhoneRaw || "Not provided"}`,
      `Email Address  : ${applicantEmailRaw || "Not provided"}`,
      `Course Applied : ${courseLabel}`,
      `Intake / Mode  : ${applicant.intakeSession || "Standard Intake"} (${applicant.studyMode || "Full-Time"})`,
      `KCSE / Level   : ${applicant.kcseMeanGrade || "Not specified"}${applicant.kcseIndexNo ? ` (Index: ${applicant.kcseIndexNo})` : ""}`,
      `County         : ${applicant.county || "Not specified"}`,
      `National ID    : ${applicant.nationalIdNo || "Not provided"}`,
      `Sponsor/Parent : ${applicant.guardianName || "Self"} (${applicant.guardianPhone || "N/A"})`,
      `Submitted At   : ${submittedDisplay}`,
      "",
      "Log in to the Eastport ERP Portal -> Admissions Desk to review & approve this applicant:",
      "https://portal.eastportinternationalcollege.ac.ke/portal",
    ].join("\n");

    const htmlBody = `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; color: #0f172a;">
        <div style="background: #0b3c5d; color: #ffffff; padding: 20px 24px;">
          <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #bae6fd; font-weight: bold;">
            Eastport International Training College • Online Admissions
          </div>
          <h2 style="margin: 6px 0 0; font-size: 20px; font-weight: 800;">
            New Online Application Received
          </h2>
        </div>
        <div style="padding: 22px 24px; background: #ffffff;">
          <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.5;">
            A prospective student has submitted an online application via the public college portal. Summary details are below:
          </p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #475569; width: 38%;"><strong>Application Ref</strong></td><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-family: monospace; font-weight: bold;">${escapeHtml(applicationId)}</td></tr>
            <tr><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #475569;"><strong>Applicant Name</strong></td><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">${escapeHtml(fullName)}</td></tr>
            <tr><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #475569;"><strong>Course Selected</strong></td><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #0b3c5d;">${escapeHtml(courseLabel)}</td></tr>
            <tr><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #475569;"><strong>Applicant Phone</strong></td><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(applicantPhoneRaw || "Not provided")}</td></tr>
            <tr><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #475569;"><strong>Applicant Email</strong></td><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(applicantEmailRaw || "Not provided")}</td></tr>
            <tr><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #475569;"><strong>Intake &amp; Mode</strong></td><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(applicant.intakeSession || "Standard Intake")} (${escapeHtml(applicant.studyMode || "Full-Time")})</td></tr>
            <tr><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #475569;"><strong>KCSE / Qualification</strong></td><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(applicant.kcseMeanGrade || "Not specified")}${applicant.kcseIndexNo ? ` (Index: ${escapeHtml(applicant.kcseIndexNo)})` : ""}</td></tr>
            <tr><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #475569;"><strong>County / National ID</strong></td><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(applicant.county || "N/A")} • ID: ${escapeHtml(applicant.nationalIdNo || "N/A")}</td></tr>
            <tr><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #475569;"><strong>Guardian / Sponsor</strong></td><td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(applicant.guardianName || "Self")} (${escapeHtml(applicant.guardianPhone || "N/A")})</td></tr>
            <tr><td style="padding: 8px 10px; color: #475569;"><strong>Submitted (EAT)</strong></td><td style="padding: 8px 10px;">${escapeHtml(submittedDisplay)}</td></tr>
          </table>
          <div style="margin-top: 20px;">
            <a href="https://portal.eastportinternationalcollege.ac.ke/portal" style="display: inline-block; background: #0b3c5d; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
              Open Eastport ERP Admissions Desk &rarr;
            </a>
          </div>
        </div>
        <div style="padding: 12px 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
          Automated alert from Eastport International Training College ERP • Chai Plaza, Kericho CBD • Hotline: 0757 478 077
        </div>
      </div>
    `.trim();

    if (!emailCfg.configured) {
      result.emailError = emailCfg.reason;
      console.warn(`[Admissions Email Alert] Skipped for ${applicationId}: ${emailCfg.reason}`);
    } else if (emailCfg.provider === "resend" && emailCfg.resendApiKey) {
      try {
        const resp = await fetchFn("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${emailCfg.resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: emailCfg.from,
            to: emailCfg.recipients,
            subject,
            text: textBody,
            html: htmlBody,
            ...(applicantEmailRaw.includes("@") ? { reply_to: applicantEmailRaw } : {}),
          }),
        });
        if (!resp.ok) {
          const errTxt = await resp.text().catch(() => `HTTP ${resp.status}`);
          result.emailError = `Resend API error (${resp.status}): ${errTxt}`;
          console.warn("[Admissions Email Alert Error]:", result.emailError);
        } else {
          result.emailDispatched = true;
          deps.onAudit?.("Admissions Email Alert Sent", {
            applicationId,
            provider: "resend",
            recipients: emailCfg.recipients,
          });
        }
      } catch (err: any) {
        result.emailError = err?.message || "Resend request failed";
        console.warn("[Admissions Email Alert Error]:", result.emailError);
      }
    } else {
      try {
        const transporter = createTransportFn({
          host: emailCfg.host,
          port: emailCfg.port,
          secure: emailCfg.secure,
          auth: {
            user: emailCfg.user,
            pass: emailCfg.pass,
          },
          connectionTimeout: 12000,
          greetingTimeout: 12000,
        });

        await transporter.sendMail({
          from: emailCfg.from,
          to: emailCfg.recipients.join(", "),
          ...(applicantEmailRaw.includes("@") ? { replyTo: applicantEmailRaw } : {}),
          subject,
          text: textBody,
          html: htmlBody,
        });
        result.emailDispatched = true;
        deps.onAudit?.("Admissions Email Alert Sent", {
          applicationId,
          provider: emailCfg.provider,
          recipients: emailCfg.recipients,
        });
      } catch (err: any) {
        result.emailError = err?.message || "SMTP sendMail failed";
        console.warn("[Admissions Email Alert Error]:", result.emailError);
      }
    }
  }

  return result;
}
