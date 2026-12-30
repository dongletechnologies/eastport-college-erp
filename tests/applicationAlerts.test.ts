import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_ADMISSIONS_ALERT_EMAIL,
  DEFAULT_ADMISSIONS_ALERT_PHONE,
  dispatchNewApplicationNotifications,
  resolveAdmissionsAlertPhones,
  resolveEmailNotificationConfig,
} from "../src/server/applicationAlertService";

test("Admissions New Application Alerts — SMS (0757 478 077) & Email (eastportinternationaltrainingcollege@gmail.com)", async (t) => {
  await t.test("1. Resolves default alert phone (0757 478 077 -> 254757478077) and default Gmail recipient", () => {
    assert.equal(DEFAULT_ADMISSIONS_ALERT_PHONE, "0757478077");
    assert.equal(DEFAULT_ADMISSIONS_ALERT_EMAIL, "eastportinternationaltrainingcollege@gmail.com");

    const phones = resolveAdmissionsAlertPhones({});
    assert.equal(phones.length, 1);
    assert.equal(phones[0].clean254, "254757478077");
    assert.equal(phones[0].formatted, "+254 757 478 077");

    const placeholderCfg = resolveEmailNotificationConfig({
      SMTP_HOST: "mail.eastportinternationalcollege.ac.ke",
      SMTP_USER: "noreply@eastportinternationalcollege.ac.ke",
      SMTP_PASS: "your_secure_mail_password",
    });
    assert.equal(placeholderCfg.configured, false);
    assert.deepEqual(placeholderCfg.recipients, ["eastportinternationaltrainingcollege@gmail.com"]);

    const gmailCfg = resolveEmailNotificationConfig({
      GMAIL_USER: "eastportinternationaltrainingcollege@gmail.com",
      GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
    });
    assert.equal(gmailCfg.configured, true);
    assert.equal(gmailCfg.provider, "gmail");
    assert.equal(gmailCfg.host, "smtp.gmail.com");
    assert.equal(gmailCfg.port, 465);
    assert.equal(gmailCfg.pass, "abcdefghijklmnop");

    const resendCfg = resolveEmailNotificationConfig({
      RESEND_API_KEY: "re_test_1234567890",
    });
    assert.equal(resendCfg.configured, true);
    assert.equal(resendCfg.provider, "resend");
  });

  await t.test("2. Dispatches SMS alert to 0757478077, applicant SMS ack, and email alert on new application", async () => {
    const sentSmsCalls: Array<{ to: string; message: string; ref?: string }> = [];
    const sentEmails: any[] = [];
    const outboxEntries: any[] = [];
    const audits: Array<{ action: string; details: any }> = [];

    const outcome = await dispatchNewApplicationNotifications(
      {
        applicationId: "APP-2026-8891",
        isInquiryOnly: false,
        applicant: {
          id: "APP-2026-8891",
          fullName: "Faith Chepkemoi",
          phone: "0712345678",
          email: "faith.chepkemoi@example.com",
          courseName: "Certificate in Caregiving",
          intakeSession: "January 2027 Intake",
          studyMode: "Full-Time",
          kcseMeanGrade: "C- (Minus)",
          county: "Kericho",
          submittedAt: "2026-12-30T09:00:00.000Z",
        },
      },
      {
        env: {
          ONFON_API_KEY: "real_onfon_key_12345",
          ONFON_CLIENT_ID: "eastportint",
          ONFON_SENDER_ID: "EASTPORTINT",
          GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
        },
        sendSmsFn: async (items) => {
          for (const item of items) {
            sentSmsCalls.push({ to: item.to, message: item.message, ref: item.referenceNo });
          }
          return {
            success: true,
            providerUsed: "Onfon Media",
            submissionStatus: "SUBMITTED_TO_CARRIER",
            messageId: "MSG-TEST-1",
            details: "ok",
          };
        },
        createMailTransportFn: (() => ({
          sendMail: async (mailOpts: any) => {
            sentEmails.push(mailOpts);
            return { messageId: "EMAIL-TEST-1" };
          },
        })) as any,
        onSmsOutboxEntry: (entry) => outboxEntries.push(entry),
        onAudit: (action, details) => audits.push({ action, details }),
      }
    );

    assert.equal(outcome.adminSmsDispatched, true);
    assert.deepEqual(outcome.adminSmsRecipients, ["+254 757 478 077"]);
    assert.equal(outcome.applicantSmsDispatched, true);
    assert.equal(outcome.emailDispatched, true);
    assert.equal(outcome.emailProvider, "gmail");
    assert.deepEqual(outcome.emailRecipients, ["eastportinternationaltrainingcollege@gmail.com"]);

    const adminSms = sentSmsCalls.find((s) => s.to === "254757478077");
    assert.ok(adminSms, "Must dispatch SMS alert to 254757478077");
    assert.ok(adminSms.message.includes("Faith Chepkemoi"));
    assert.ok(adminSms.message.includes("Certificate in Caregiving"));
    assert.ok(adminSms.message.includes("APP-2026-8891"));

    const applicantSms = sentSmsCalls.find((s) => s.to === "254712345678");
    assert.ok(applicantSms, "Must dispatch confirmation SMS to applicant");

    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].to, "eastportinternationaltrainingcollege@gmail.com");
    assert.equal(sentEmails[0].replyTo, "faith.chepkemoi@example.com");
    assert.ok(sentEmails[0].subject.includes("Faith Chepkemoi"));
    assert.ok(sentEmails[0].html.includes("Certificate in Caregiving"));
    assert.equal(outboxEntries.length, 2);
    assert.equal(audits.length, 2);
  });

  await t.test("3. Does not fail when email credentials are missing and skips admin alert on contact-only inquiries", async () => {
    const sentSmsCalls: Array<{ to: string; message: string }> = [];

    const appNoEmail = await dispatchNewApplicationNotifications(
      {
        applicationId: "APP-2026-9900",
        isInquiryOnly: false,
        applicant: {
          fullName: "Brian Kipkorir",
          phone: "0722112233",
          courseName: "Perioperative Theatre Technology",
        },
      },
      {
        env: {
          ONFON_API_KEY: "real_onfon_key_12345",
          SMTP_PASS: "your_secure_mail_password",
        },
        sendSmsFn: async (items) => {
          items.forEach((i) => sentSmsCalls.push({ to: i.to, message: i.message }));
          return { success: true, providerUsed: "Onfon Media", submissionStatus: "SUBMITTED_TO_CARRIER", details: "ok" };
        },
      }
    );

    assert.equal(appNoEmail.adminSmsDispatched, true);
    assert.equal(appNoEmail.emailDispatched, false);
    assert.ok(appNoEmail.emailError?.includes("Email credentials not configured"));

    // Contact inquiry should send inquiry ack to sender without triggering Admissions New Application alert
    sentSmsCalls.length = 0;
    const inquiryOutcome = await dispatchNewApplicationNotifications(
      {
        applicationId: "INQ-2026-100",
        isInquiryOnly: true,
        inquiry: {
          studentName: "Grace Wanjiku",
          phone: "0733445566",
          intendedGrade: "Computer Packages",
        },
      },
      {
        env: { ONFON_API_KEY: "real_onfon_key_12345", GMAIL_APP_PASSWORD: "abcd" },
        sendSmsFn: async (items) => {
          items.forEach((i) => sentSmsCalls.push({ to: i.to, message: i.message }));
          return { success: true, providerUsed: "Onfon Media", submissionStatus: "SUBMITTED_TO_CARRIER", details: "ok" };
        },
      }
    );

    assert.equal(inquiryOutcome.adminSmsDispatched, false);
    assert.equal(inquiryOutcome.emailDispatched, false);
    assert.equal(inquiryOutcome.applicantSmsDispatched, true);
    assert.equal(sentSmsCalls.length, 1);
    assert.equal(sentSmsCalls[0].to, "254733445566");
  });
});
