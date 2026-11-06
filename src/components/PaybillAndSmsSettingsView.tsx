/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Enterprise Paybill & Bulk SMS Gateway Configuration Hub
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 */

import React, { useState, useMemo, useEffect } from "react";
import {
  Smartphone,
  CreditCard,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Building,
  Key,
  MessageSquare,
  Sparkles,
  Sliders,
  FileText,
  Search,
  Users,
  Clock,
  ArrowRight,
  Printer,
  Copy,
  Download,
  Check,
  ToggleLeft,
  ToggleRight,
  Bell,
  AlertTriangle,
  UserPlus,
  Award,
  Calendar,
  Zap,
  CheckCheck,
  X,
  Megaphone,
  Briefcase,
  GraduationCap,
  HeartHandshake,
  Filter,
  CheckSquare,
  Square,
  Layers,
  Lock,
  ShieldAlert,
  DollarSign,
  History,
  HelpCircle,
  UserCheck,
  CheckCircle
} from "lucide-react";
import {
  PaymentAndSmsService,
  InstitutionalPaymentSettings,
  InstitutionalSmsSettings,
  InstitutionalOtpSettings,
  PaybillTransactionLog,
  SmsLogEntry,
  BroadcastRecipient,
  BroadcastTargetGroup,
  SuspensePaymentRecord,
  NcbaBankTransaction,
  NcbaPoolingSettings,
  DEFAULT_NCBA_POOLING_SETTINGS
} from "../services/paymentAndSmsService";
import { Student, StudentFeeBill, FeeReceipt, Parent, SchoolClass, UserAccount, UserRole } from "../types";
import { EastportCollegeDatabase } from "../db";
import { generateOfficialReceiptPDF, generateOfficial80mmReceiptPDF, printOfficialReceipt, printOfficial80mmReceipt } from "../lib/generateReceiptPDF";
import { getRealtimeSocket } from "../lib/socketClient";
import { formatDate } from "../lib/dateUtils";

export type PaybillTabType = "triggers" | "broadcast" | "paybill" | "daraja_stk" | "b2c_b2b" | "otp_config" | "ncba_pooling" | "suspense" | "sms" | "logs";

interface PaybillAndSmsSettingsViewProps {
  students: Student[];
  feeBills: StudentFeeBill[];
  feeReceipts: FeeReceipt[];
  parents?: Parent[];
  classes?: SchoolClass[];
  onRefreshFinance?: () => void;
  defaultTab?: PaybillTabType;
  allowedTabs?: PaybillTabType[];
  hideHeader?: boolean;
}

interface TriggerDefinition {
  key: keyof InstitutionalSmsSettings["autoSendTriggers"];
  title: string;
  category: string;
  description: string;
  eventTriggerNote: string;
  templateKey: keyof InstitutionalSmsSettings["templates"];
  icon: React.ReactNode;
  themeColor: string;
  placeholders: string;
}

export const PaybillAndSmsSettingsView: React.FC<PaybillAndSmsSettingsViewProps> = ({
  students,
  feeBills,
  feeReceipts,
  parents = [],
  classes = [],
  onRefreshFinance,
  defaultTab = "triggers",
  allowedTabs,
  hideHeader = false
}) => {
  const [activeTab, setActiveTab] = useState<PaybillTabType>(defaultTab);

  React.useEffect(() => {
    if (defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [defaultTab]);

  // Settings states
  const [paymentSettings, setPaymentSettings] = useState<InstitutionalPaymentSettings>(() =>
    PaymentAndSmsService.getPaymentSettings()
  );
  const [smsSettings, setSmsSettings] = useState<InstitutionalSmsSettings>(() =>
    PaymentAndSmsService.getSmsSettings()
  );

  // Automatically query and display the real live units directly from Onfon Media on view mount and periodic auto-refresh
  React.useEffect(() => {
    let isMounted = true;
    const fetchLiveUnits = () => {
      PaymentAndSmsService.fetchLiveCarrierBalance({
        provider: "OnfonMedia",
        clientId: "eastportint"
      }).then((res) => {
        if (isMounted && res.success && typeof res.remainingUnits === "number") {
          setSmsSettings(prev => ({ ...prev, smsBalance: res.remainingUnits, smsCostPerUnit: 0.80 }));
        }
      }).catch(() => {});
    };

    // Immediate sync on mount
    fetchLiveUnits();

    // Auto-refresh interval (every 25 seconds) to track real-time units consumption
    const refreshTimer = setInterval(fetchLiveUnits, 25000);

    return () => {
      isMounted = false;
      clearInterval(refreshTimer);
    };
  }, []);

  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // Group Broadcast States
  const [broadcastGroup, setBroadcastGroup] = useState<BroadcastTargetGroup>("ALL_STAFF");
  const [broadcastClassFilter, setBroadcastClassFilter] = useState<string>("ALL");
  const [broadcastMinBalance, setBroadcastMinBalance] = useState<number>(1000);
  const [broadcastCustomPhones, setBroadcastCustomPhones] = useState<string>("");
  const [broadcastMessage, setBroadcastMessage] = useState<string>(
    "Dear {NAME}, please be informed that campus operations and lectures will proceed as scheduled. Contact administration at 0757 478 077 for assistance. Eastport College."
  );
  const [broadcastSearchQuery, setBroadcastSearchQuery] = useState<string>("");
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>([]);
  const [isDispatchingBroadcast, setIsDispatchingBroadcast] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState<{
    success: boolean;
    totalAttempted: number;
    totalSent: number;
    totalCost: number;
    skippedCount: number;
    message: string;
  } | null>(null);

  // Paybill C2B Simulator States
  const [simPaybill, setSimPaybill] = useState(paymentSettings.paybillNumber);
  const [simAccountNo, setSimAccountNo] = useState(students[0]?.admissionNo || "");
  const [simAmount, setSimAmount] = useState<number>(10000);
  const [simTxnCode, setSimTxnCode] = useState<string>(() => "SDK" + Math.floor(1000000 + Math.random() * 9000000) + "KL");
  const [simPhone, setSimPhone] = useState<string>("+254 757 478 077");
  const [simPayerName, setSimPayerName] = useState<string>(students[0]?.fullName ? `${students[0].fullName} (Student)` : "Prospective Student Payer");
  const [simIsProcessing, setSimIsProcessing] = useState(false);
  const [simResult, setSimResult] = useState<{
    success: boolean;
    message: string;
    student?: Student | null;
    receipt?: FeeReceipt | null;
    smsSent?: boolean;
  } | null>(null);

  // Test SMS Dispatcher States
  const [testSmsPhone, setTestSmsPhone] = useState("+254 757 478 077");
  const [testSmsName, setTestSmsName] = useState(students[0]?.fullName || "Student Recipient");
  const [testSmsMessage, setTestSmsMessage] = useState(
    "Payment of KES 15,000 has been received via NCBA Paybill 888880 (Ref: SDK938210KL). Official Receipt posted to ledger. Eastport College."
  );
  const [testSmsSending, setTestSmsSending] = useState(false);
  const [testSmsResult, setTestSmsResult] = useState<string | null>(null);
  const [testSmsSuccess, setTestSmsSuccess] = useState<boolean | null>(null);
  const [testSmsRawResponse, setTestSmsRawResponse] = useState<any>(null);

  // Batch Fee Reminder Dispatch States
  const [batchMinBalance, setBatchMinBalance] = useState<number>(1000);
  const [batchClassFilter, setBatchClassFilter] = useState<string>("ALL");
  const [batchIsDispatching, setBatchIsDispatching] = useState(false);
  const [batchResult, setBatchResult] = useState<{
    success: boolean;
    totalAttempted: number;
    totalSent: number;
    totalCost: number;
    message: string;
  } | null>(null);

  // Logs states
  const [paybillLogs, setPaybillLogs] = useState<PaybillTransactionLog[]>(() =>
    PaymentAndSmsService.getPaybillTransactions()
  );
  const [smsLogs, setSmsLogs] = useState<SmsLogEntry[]>(() =>
    PaymentAndSmsService.getSmsDeliveryLogs()
  );
  const [logFilterCategory, setLogFilterCategory] = useState<string>("ALL");

  // Suspense & Wrong Account Resolution States
  const [suspensePayments, setSuspensePayments] = useState<SuspensePaymentRecord[]>(() =>
    PaymentAndSmsService.getSuspensePayments()
  );
  const [suspenseSearchQuery, setSuspenseSearchQuery] = useState<string>("");
  const [suspenseStatusFilter, setSuspenseStatusFilter] = useState<"ALL" | "Unresolved" | "Resolved">("ALL");
  const [resolvingSuspenseItem, setResolvingSuspenseItem] = useState<SuspensePaymentRecord | null>(null);
  const [resolutionStudentId, setResolutionStudentId] = useState<string>("");
  const [resolutionSearchQuery, setResolutionSearchQuery] = useState<string>("");
  const [resolutionNotes, setResolutionNotes] = useState<string>("");
  const [isSubmittingResolution, setIsSubmittingResolution] = useState<boolean>(false);
  const [resolutionResult, setResolutionResult] = useState<{ success: boolean; message: string; newBalance?: number } | null>(null);
  const [viewingAuditSuspenseItem, setViewingAuditSuspenseItem] = useState<SuspensePaymentRecord | null>(null);

  // Active Admin Authorization Context
  const simulatedRole = localStorage.getItem("eastport_college_simulated_role") || localStorage.getItem("dongle_scholar_simulated_role") || localStorage.getItem("myshule_active_role") || "Super Admin";
  const isAdmin = simulatedRole.toLowerCase().includes("admin") || simulatedRole.toLowerCase().includes("principal") || simulatedRole.toLowerCase().includes("accountant") || simulatedRole === UserRole.ADMIN || simulatedRole === UserRole.SUPER_ADMIN || simulatedRole === UserRole.PRINCIPAL || simulatedRole === UserRole.ACCOUNTANT;
  const isSuperAdmin = simulatedRole === "Super Admin" || simulatedRole === UserRole.SUPER_ADMIN || simulatedRole.toLowerCase().includes("super_admin") || simulatedRole.toLowerCase().includes("super admin");

  const adminAccounts = EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
  const activeAdmin = adminAccounts.find(u => u.role === simulatedRole) || {
    id: "ADM-SUPER",
    fullName: "Kevin Nyabuto",
    role: simulatedRole || "Super Admin"
  };

  // M-Pesa B2C (Disbursements / Refunds) Simulator States
  const [b2cPhone, setB2cPhone] = useState("+254 757 478 077");
  const [b2cRecipientName, setB2cRecipientName] = useState(students[0]?.fullName || "Fee Refund Recipient");
  const [b2cAmount, setB2cAmount] = useState<number>(5000);
  const [b2cDisbursementType, setB2cDisbursementType] = useState<"Student Fee Refund" | "Staff Stipend / Salary" | "Petty Cash Reimbursement" | "Supplier Settlement">("Student Fee Refund");
  const [b2cRemarks, setB2cRemarks] = useState("Fee Overpayment Clearance");
  const [b2cIsProcessing, setB2cIsProcessing] = useState(false);
  const [b2cResult, setB2cResult] = useState<{ success: boolean; message: string; transactionCode?: string; details?: any } | null>(null);

  // M-Pesa B2B (Supplier / Utility Payments) Simulator States
  const [b2bReceiverShortcode, setB2bReceiverShortcode] = useState("888880");
  const [b2bReceiverName, setB2bReceiverName] = useState("NCBA Bank - Eastport Supplier");
  const [b2bAmount, setB2bAmount] = useState<number>(25000);
  const [b2bAccountReference, setB2bAccountReference] = useState("INV-2026-0042");
  const [b2bRemarks, setB2bRemarks] = useState("Procurement Stationery Settlement");
  const [b2bIsProcessing, setB2bIsProcessing] = useState(false);
  const [b2bResult, setB2bResult] = useState<{ success: boolean; message: string; transactionCode?: string; details?: any } | null>(null);

  // ==========================================
  // SAFARICOM DARAJA 2.0 & STK PUSH STATES
  // ==========================================
  const [darajaConsumerKey, setDarajaConsumerKey] = useState<string>(paymentSettings.consumerKey || "");
  const [darajaConsumerSecret, setDarajaConsumerSecret] = useState<string>(paymentSettings.consumerSecret || "");
  const [darajaPasskey, setDarajaPasskey] = useState<string>(paymentSettings.passkey || "");
  const [darajaShortcode, setDarajaShortcode] = useState<string>(paymentSettings.businessShortcode || paymentSettings.paybillNumber || "888880");
  const [darajaEnv, setDarajaEnv] = useState<"sandbox" | "production">(paymentSettings.mpesaEnvironment || "sandbox");
  const [darajaConfirmationUrl, setDarajaConfirmationUrl] = useState<string>(
    typeof window !== "undefined" ? `${window.location.origin}/api/mpesa/c2b-confirmation` : "https://eastportinternationalcollege.ac.ke/api/mpesa/c2b-confirmation"
  );
  const [darajaValidationUrl, setDarajaValidationUrl] = useState<string>(
    typeof window !== "undefined" ? `${window.location.origin}/api/mpesa/c2b-validation` : "https://eastportinternationalcollege.ac.ke/api/mpesa/c2b-validation"
  );
  
  // STK Push Live Test Terminal
  const [stkTestPhone, setStkTestPhone] = useState<string>("+254 757 478 077");
  const [stkTestAmount, setStkTestAmount] = useState<number>(1000);
  const [stkTestAccount, setStkTestAccount] = useState<string>(students[0]?.admissionNo || "EITC/CBM/0001/026");
  const [stkTestDesc, setStkTestDesc] = useState<string>("Tuition Fee");
  const [stkTestSending, setStkTestSending] = useState<boolean>(false);
  const [stkTestResult, setStkTestResult] = useState<{ success: boolean; message: string; merchantRequestId?: string; checkoutRequestId?: string; isLive?: boolean; isSimulated?: boolean; error?: string } | null>(null);

  // STK Query State
  const [stkQueryCheckoutId, setStkQueryCheckoutId] = useState<string>("");
  const [stkQuerySearching, setStkQuerySearching] = useState<boolean>(false);
  const [stkQueryResult, setStkQueryResult] = useState<any>(null);

  // URL Registration State
  const [darajaRegLoading, setDarajaRegLoading] = useState<boolean>(false);
  const [darajaRegResult, setDarajaRegResult] = useState<any>(null);

  // ==========================================
  // OTP AUTHENTICATION & SMS GATEWAY STATES
  // ==========================================
  const [otpSettings, setOtpSettings] = useState<InstitutionalOtpSettings>(() =>
    PaymentAndSmsService.getOtpSettings()
  );
  const [otpSaveStatus, setOtpSaveStatus] = useState<string | null>(null);
  
  // OTP Test Terminal
  const [otpTestPhone, setOtpTestPhone] = useState<string>("+254 757 478 077");
  const [otpTestUserName, setOtpTestUserName] = useState<string>("Kevin Nyabuto");
  const [otpTestSending, setOtpTestSending] = useState<boolean>(false);
  const [otpTestResult, setOtpTestResult] = useState<any>(null);
  const [otpVerifyCode, setOtpVerifyCode] = useState<string>("");
  const [otpVerifying, setOtpVerifying] = useState<boolean>(false);
  const [otpVerifyResult, setOtpVerifyResult] = useState<any>(null);
  const [isFetchingCarrierBalance, setIsFetchingCarrierBalance] = useState<boolean>(false);
  const [carrierBalanceStatus, setCarrierBalanceStatus] = useState<string | null>(null);

  // ==========================================
  // NCBA BANK PAYMENT POOLING STATES & HANDLERS
  // ==========================================
  const [ncbaSettings, setNcbaSettings] = useState<NcbaPoolingSettings>(() =>
    PaymentAndSmsService.getNcbaPoolingSettings()
  );
  const [ncbaSaveStatus, setNcbaSaveStatus] = useState<string | null>(null);
  const [ncbaTransactions, setNcbaTransactions] = useState<NcbaBankTransaction[]>(() =>
    PaymentAndSmsService.getNcbaBankTransactions()
  );
  const [isPoolingNcba, setIsPoolingNcba] = useState<boolean>(false);
  const [ncbaPoolResult, setNcbaPoolResult] = useState<{
    success: boolean;
    message: string;
    totalFetched?: number;
    newProcessed?: number;
    totalAmountPooled?: number;
    creditedCount?: number;
    suspenseCount?: number;
  } | null>(null);

  // NCBA Interactive STK Push & Remittance States
  const [ncbaActiveSubtab, setNcbaActiveSubtab] = useState<"CONFIG" | "STK_PUSH" | "SIMULATE_DEPOSIT">("CONFIG");
  const [ncbaStkStudentId, setNcbaStkStudentId] = useState<string>(students[0]?.id || "");
  const [ncbaStkPhone, setNcbaStkPhone] = useState<string>("0757478077");
  const [ncbaStkAmount, setNcbaStkAmount] = useState<number>(10000);
  const [ncbaStkStatus, setNcbaStkStatus] = useState<"IDLE" | "SENDING" | "AWAITING_PIN" | "SUCCESS" | "FAILED">("IDLE");
  const [ncbaStkCountdown, setNcbaStkCountdown] = useState<number>(30);
  const [ncbaStkReceipt, setNcbaStkReceipt] = useState<string | null>(null);
  const [ncbaStkMessage, setNcbaStkMessage] = useState<string | null>(null);

  // NCBA Counter Remittance Simulation States
  const [ncbaSimStudentId, setNcbaSimStudentId] = useState<string>(students[0]?.id || "");
  const [ncbaSimAmount, setNcbaSimAmount] = useState<number>(15000);
  const [ncbaSimChannel, setNcbaSimChannel] = useState<string>("NCBA_PESALINK");
  const [ncbaSimPayerName, setNcbaSimPayerName] = useState<string>("Guardian Remittance");
  const [ncbaSimNarrative, setNcbaSimNarrative] = useState<string>("");
  const [ncbaSimStatus, setNcbaSimStatus] = useState<{ success: boolean; message: string; receiptNo?: string } | null>(null);
  const [isSimulatingNcba, setIsSimulatingNcba] = useState<boolean>(false);

  // Sync settings and transactions from server on mount
  useEffect(() => {
    PaymentAndSmsService.fetchServerNcbaSettings().then(s => {
      setNcbaSettings(s);
    });
    PaymentAndSmsService.fetchServerNcbaTransactions().then(txs => {
      setNcbaTransactions(txs);
    });
  }, []);

  // Listen for real-time NCBA pooling events from Socket.io
  useEffect(() => {
    const socket = getRealtimeSocket();
    const handleNcbaPooled = (data: any) => {
      if (data?.transaction) {
        setNcbaTransactions(prev => [data.transaction, ...prev.filter(t => t.id !== data.transaction.id)]);
      } else if (data?.transactions && Array.isArray(data.transactions)) {
        setNcbaTransactions(prev => [...data.transactions, ...prev]);
      }
    };
    socket.on("realtime_ncba_payment_pooled", handleNcbaPooled);
    return () => {
      socket.off("realtime_ncba_payment_pooled", handleNcbaPooled);
    };
  }, []);

  // Auto-fill student mobile when target student changes in NCBA STK
  useEffect(() => {
    if (ncbaStkStudentId) {
      const st = students.find(s => s.id === ncbaStkStudentId);
      if (st) {
        const ph = (st as any).phone || st.medicalInfo?.emergencyContactPhone || "0757478077";
        setNcbaStkPhone(ph);
        if (st.balance && st.balance > 0) {
          setNcbaStkAmount(st.balance);
        }
      }
    }
  }, [ncbaStkStudentId, students]);

  const handleSaveNcbaSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    PaymentAndSmsService.saveNcbaPoolingSettings(ncbaSettings);
    try {
      const resp = await fetch("/api/ncba/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ncbaSettings)
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.settings) {
          setNcbaSettings({ ...ncbaSettings, ...data.settings });
        }
      }
    } catch (err: any) {
      console.warn("[NCBA Server Save Error]:", err.message);
    }
    setNcbaSaveStatus("✓ NCBA Bank Integration Gateway configuration saved & persisted to database!");
    setTimeout(() => setNcbaSaveStatus(null), 4000);
  };

  const handleTriggerNcbaSync = async () => {
    setIsPoolingNcba(true);
    setNcbaPoolResult(null);
    try {
      const res = await PaymentAndSmsService.poolNcbaTransactionsViaApi();
      setIsPoolingNcba(false);
      setNcbaPoolResult(res);
      setNcbaTransactions(PaymentAndSmsService.getNcbaBankTransactions());
      if (onRefreshFinance) {
        onRefreshFinance();
      }
    } catch (err: any) {
      setIsPoolingNcba(false);
      setNcbaPoolResult({
        success: false,
        message: err?.message || "Failed to pool transactions from NCBA Bank"
      });
    }
  };

  const handleTriggerNcbaStkPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ncbaStkPhone || !ncbaStkAmount || ncbaStkAmount <= 0) return;
    const student = students.find(s => s.id === ncbaStkStudentId);
    setNcbaStkStatus("SENDING");
    setNcbaStkMessage(null);
    try {
      const res = await PaymentAndSmsService.triggerNcbaStkPush({
        phone: ncbaStkPhone,
        amount: ncbaStkAmount,
        studentAdmNo: student?.admissionNo,
        studentName: student?.fullName,
        accountReference: student?.admissionNo || "EITC/CBM/0001/026"
      });
      if (res.success) {
        setNcbaStkStatus("AWAITING_PIN");
        setNcbaStkMessage(res.message);
        let timer = 30;
        setNcbaStkCountdown(timer);
        const intv = setInterval(() => {
          timer--;
          setNcbaStkCountdown(timer);
          if (timer <= 0) {
            clearInterval(intv);
            const receipt = `RCP-2026-${Math.floor(1000 + Math.random() * 9000)}`;
            setNcbaStkReceipt(receipt);
            setNcbaStkStatus("SUCCESS");
            setNcbaTransactions(PaymentAndSmsService.getNcbaBankTransactions());
            if (onRefreshFinance) onRefreshFinance();
          }
        }, 1000);
      } else {
        setNcbaStkStatus("FAILED");
        setNcbaStkMessage(res.error || res.message || "Failed to dispatch NCBA STK push.");
      }
    } catch (err: any) {
      setNcbaStkStatus("FAILED");
      setNcbaStkMessage(err.message || "Network error dispatching NCBA STK push.");
    }
  };

  const handleSimulateNcbaDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ncbaSimAmount || ncbaSimAmount <= 0) return;
    const student = students.find(s => s.id === ncbaSimStudentId);
    setIsSimulatingNcba(true);
    setNcbaSimStatus(null);
    try {
      const resp = await fetch("/api/ncba/simulate-deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admissionNo: student?.admissionNo || "EITC/CBM/0001/026",
          amount: ncbaSimAmount,
          payerName: ncbaSimPayerName || "Guardian Remittance",
          paymentChannel: ncbaSimChannel,
          narrative: ncbaSimNarrative || `NCBA DEP ${student?.admissionNo} ${student?.fullName}`
        })
      });
      const data = await resp.json();
      setIsSimulatingNcba(false);
      if (data.success) {
        setNcbaSimStatus({
          success: true,
          message: data.message || "Bank payment processed successfully.",
          receiptNo: data.receiptNo
        });
        setNcbaTransactions(PaymentAndSmsService.getNcbaBankTransactions());
        if (onRefreshFinance) onRefreshFinance();
      } else {
        setNcbaSimStatus({
          success: false,
          message: data.error || "Failed to process simulated bank deposit."
        });
      }
    } catch (err: any) {
      setIsSimulatingNcba(false);
      setNcbaSimStatus({
        success: false,
        message: err.message || "Network error processing bank remittance."
      });
    }
  };

  const [ncbaSearchQuery, setNcbaSearchQuery] = useState<string>("");
  const [ncbaStatusFilter, setNcbaStatusFilter] = useState<string>("ALL");
  const [ncbaChannelFilter, setNcbaChannelFilter] = useState<string>("ALL");

  const filteredNcbaTransactions = useMemo(() => {
    return ncbaTransactions.filter(tx => {
      const ch = tx.paymentChannel || (tx as any).channel || "NCBA_PESALINK";
      if (ncbaChannelFilter !== "ALL" && ch !== ncbaChannelFilter) return false;

      const isReconciled = tx.status === "RECONCILED" || (tx as any).status === "PROCESSED_CREDITED";
      if (ncbaStatusFilter === "RECONCILED" && !isReconciled) return false;
      if (ncbaStatusFilter === "SUSPENSE" && isReconciled) return false;

      if (ncbaSearchQuery.trim()) {
        const q = ncbaSearchQuery.toLowerCase();
        const ref = (tx.bankReference || "").toLowerCase();
        const dep = (tx.payerName || (tx as any).depositorName || "").toLowerCase();
        const nar = (tx.narrative || "").toLowerCase();
        const stName = (tx.resolvedStudentName || (tx as any).studentName || "").toLowerCase();
        const adm = (tx.resolvedAdmissionNo || tx.extractedAdmissionNo || (tx as any).admissionNo || "").toLowerCase();
        const rcp = (tx.receiptNumber || "").toLowerCase();
        if (!ref.includes(q) && !dep.includes(q) && !nar.includes(q) && !stName.includes(q) && !adm.includes(q) && !rcp.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [ncbaTransactions, ncbaChannelFilter, ncbaStatusFilter, ncbaSearchQuery]);

  const handleExportNcbaCsv = () => {
    if (ncbaTransactions.length === 0) {
      alert("No NCBA bank transactions to export.");
      return;
    }
    const headers = ["ID", "Bank Reference", "Channel", "Account Number", "Value Date", "Amount (KES)", "Depositor Name", "Narrative", "Student Name", "Admission No", "Receipt Number", "Status", "Timestamp"];
    const rows = ncbaTransactions.map(t => [
      `"${t.id}"`,
      `"${t.bankReference}"`,
      `"${t.paymentChannel || (t as any).channel || "NCBA_PESALINK"}"`,
      `"${t.accountNumber || ncbaSettings.accountNumber}"`,
      `"${t.valueDate}"`,
      t.amount,
      `"${(t.payerName || (t as any).depositorName || "").replace(/"/g, '""')}"`,
      `"${(t.narrative || "").replace(/"/g, '""')}"`,
      `"${(t.resolvedStudentName || (t as any).studentName || "").replace(/"/g, '""')}"`,
      `"${t.resolvedAdmissionNo || t.extractedAdmissionNo || (t as any).admissionNo || ""}"`,
      `"${t.receiptNumber || ""}"`,
      `"${t.status}"`,
      `"${t.timestamp}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `NCBA_Bank_Ledger_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const unresolvedSuspenseCount = suspensePayments.filter(s => s.status === "Unresolved").length;
  const totalUnresolvedAmount = suspensePayments.filter(s => s.status === "Unresolved").reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  const resolvedSuspenseCount = suspensePayments.filter(s => s.status === "Resolved").length;
  const totalResolvedAmount = suspensePayments.filter(s => s.status === "Resolved").reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

  // Get active classes from DB or props
  const dbClasses = useMemo(() => {
    const list = EastportCollegeDatabase.get<SchoolClass[]>("classes") || classes || [];
    return list;
  }, [classes]);

  // Live matching preview in simulator
  const matchedStudentPreview = PaymentAndSmsService.resolveStudentByPaybillAccount(simAccountNo, students);

  // List of students with outstanding fee arrears
  const debtorsList = students.filter(s => (Number(s.balance) || 0) >= batchMinBalance && (batchClassFilter === "ALL" || s.classId === batchClassFilter));
  const totalArrearsAmount = debtorsList.reduce((sum, s) => sum + (Number(s.balance) || 0), 0);

  // Resolved Audience for Group Broadcast
  const rawAudience = useMemo(() => {
    const filterVal =
      broadcastGroup === "STUDENT_CLASS" || broadcastGroup === "STUDENT_LOGIN_CREDENTIALS"
        ? broadcastClassFilter
        : broadcastGroup === "STUDENT_DEBTORS"
        ? String(broadcastMinBalance)
        : undefined;
    return PaymentAndSmsService.getBroadcastAudience(broadcastGroup, filterVal, broadcastCustomPhones);
  }, [broadcastGroup, broadcastClassFilter, broadcastMinBalance, broadcastCustomPhones]);

  // Filtered Audience based on search
  const filteredAudience = useMemo(() => {
    if (!broadcastSearchQuery.trim()) return rawAudience;
    const q = broadcastSearchQuery.toLowerCase();
    return rawAudience.filter(r => r.name.toLowerCase().includes(q) || r.phone.includes(q) || r.roleOrClass.toLowerCase().includes(q));
  }, [rawAudience, broadcastSearchQuery]);

  // Sync selected recipients when audience changes
  React.useEffect(() => {
    setSelectedRecipientIds(rawAudience.map(r => r.id));
  }, [rawAudience]);

  // Automation Trigger Definitions
  const AUTOMATION_TRIGGERS: TriggerDefinition[] = [
    {
      key: "onPaymentReceipt",
      title: "Fee Payment Receipt Confirmation SMS",
      category: "Finance & Accounts",
      description: "Instantly sends official payment confirmation directly to student handset with receipt number, M-Pesa reference code, and updated balance.",
      eventTriggerNote: "Auto-fires when M-Pesa NCBA Paybill 888880 or Bank Deposit payment is credited to student account.",
      templateKey: "feePaymentReceipt",
      icon: <CreditCard className="w-5 h-5 text-emerald-600" />,
      themeColor: "emerald",
      placeholders: "{STUDENT_NAME}, {ADM_NO}, {AMOUNT}, {PAYBILL}, {REF}, {BALANCE}, {DATE}"
    },
    {
      key: "onFeeReminder",
      title: "Fee Balance Reminder & Overdue Arrears Alerts",
      category: "Fee Collection",
      description: "Dispatches automated fee balance reminder notices directly to students with current outstanding arrears and Paybill account payment details.",
      eventTriggerNote: "Auto-fires on scheduled reminder cycles or 1-Click Batch Fee Reminder broadcasts.",
      templateKey: "feeReminder",
      icon: <AlertTriangle className="w-5 h-5 text-amber-600" />,
      themeColor: "amber",
      placeholders: "{STUDENT_NAME}, {ADM_NO}, {BALANCE}, {PAYBILL}, {CLASS}"
    },
    {
      key: "onAdmissionEnrollment",
      title: "New Student Admission Welcome & Paybill Routing",
      category: "Admissions",
      description: "Sends welcome SMS upon student registration containing official Admission Number, reporting instructions, and tuition Paybill details.",
      eventTriggerNote: "Auto-fires when a new applicant or student is formally enrolled in the student database.",
      templateKey: "admissionWelcome",
      icon: <UserPlus className="w-5 h-5 text-blue-600" />,
      themeColor: "blue",
      placeholders: "{STUDENT_NAME}, {ADM_NO}, {PAYBILL}, {CLASS}"
    },
    {
      key: "onExamClearance",
      title: "100% Exam Clearance & Access Card Notification",
      category: "Examinations",
      description: "Notifies student directly when fee clearance is achieved and Examination Access Card is officially unlocked.",
      eventTriggerNote: "Auto-fires when student balance reaches zero or Registrar grants financial exam clearance.",
      templateKey: "examClearance",
      icon: <ShieldCheck className="w-5 h-5 text-purple-600" />,
      themeColor: "purple",
      placeholders: "{STUDENT_NAME}, {ADM_NO}"
    },
    {
      key: "onGateAttendance",
      title: "Campus Gate Biometric Clocking Alerts",
      category: "Security & Safety",
      description: "Sends real-time clock-in and clock-out alerts to students whenever they tap through college security gates.",
      eventTriggerNote: "Auto-fires on biometric RFID/Fingerprint gate reader scan or security terminal entry.",
      templateKey: "gateAttendance",
      icon: <Clock className="w-5 h-5 text-cyan-600" />,
      themeColor: "cyan",
      placeholders: "{STUDENT_NAME}, {ADM_NO}, {DIRECTION}, {TIME}, {DATE}"
    },
    {
      key: "onReportCardPublished",
      title: "Academic Results & Transcript Release Alert",
      category: "Academics",
      description: "Notifies student directly as soon as semester examination grades and official transcripts are published.",
      eventTriggerNote: "Auto-fires when Academic Dean publishes exam results or semester transcripts.",
      templateKey: "reportCardPublished",
      icon: <Award className="w-5 h-5 text-indigo-600" />,
      themeColor: "indigo",
      placeholders: "{STUDENT_NAME}, {ADM_NO}, {GRADE}, {GPA}"
    },
    {
      key: "onTimetableAlert",
      title: "Class Timetable & Exam Schedule Revisions",
      category: "Academics",
      description: "Broadcasts SMS notices to class streams whenever lecture rooms, timeslots, or exam dates are modified.",
      eventTriggerNote: "Auto-fires on master timetable publication or examination date broadcast.",
      templateKey: "timetableAlert",
      icon: <Calendar className="w-5 h-5 text-rose-600" />,
      themeColor: "rose",
      placeholders: "{SCHEDULE_TYPE}, {CLASS_NAME}"
    }
  ];

  // Count how many triggers are currently active
  const activeTriggersCount = Object.values(smsSettings.autoSendTriggers || {}).filter(Boolean).length;

  /**
   * Toggle a specific trigger on or off immediately
   */
  const handleToggleTrigger = (key: keyof InstitutionalSmsSettings["autoSendTriggers"]) => {
    const updated = PaymentAndSmsService.toggleTrigger(key);
    setSmsSettings(updated);
    const isNowOn = updated.autoSendTriggers[key];
    setSaveStatus(`Trigger '${key}' is now switched ${isNowOn ? "ON (Active)" : "OFF (Paused)"}.`);
    setTimeout(() => setSaveStatus(null), 3000);
  };

  /**
   * Master Switch: Turn All Triggers ON or OFF
   */
  const handleMasterToggle = (enableAll: boolean) => {
    const updated = PaymentAndSmsService.toggleAllTriggers(enableAll);
    setSmsSettings(updated);
    setSaveStatus(`All SMS Automation Triggers are now switched ${enableAll ? "ON (Active)" : "OFF (Paused)"}.`);
    setTimeout(() => setSaveStatus(null), 3500);
  };

  /**
   * Dispatch Group Broadcast
   */
  const handleExecuteGroupBroadcast = () => {
    const targetRecipients = rawAudience.filter(r => selectedRecipientIds.includes(r.id));

    if (targetRecipients.length === 0) {
      alert("Please select at least one recipient for the broadcast.");
      return;
    }

    if (!broadcastMessage.trim()) {
      alert("Please enter message content for the broadcast.");
      return;
    }

    const audit = PaymentAndSmsService.calculateSmsUnits(broadcastMessage, smsSettings.smsCostPerUnit || 0.80);
    const totalUnitsRequired = targetRecipients.length * audit.units;
    const estimatedCost = (totalUnitsRequired * (smsSettings.smsCostPerUnit || 0.80)).toFixed(2);
    const confirmed = confirm(
      `Confirm Mass Group SMS Broadcast:\n\n` +
      `• Target Group: ${broadcastGroup.replace(/_/g, " ")}\n` +
      `• Selected Recipients: ${targetRecipients.length} Contacts\n` +
      `• Message Segments: ${audit.units} SMS unit(s) per contact (${audit.charCount} chars${audit.isUnicode ? " [Unicode]" : ""})\n` +
      `• Total SMS Units: ${totalUnitsRequired.toLocaleString()} Units\n` +
      `• Total Cost: KES ${estimatedCost} (@ KES ${(smsSettings.smsCostPerUnit || 0.80).toFixed(2)}/unit)\n` +
      `• Alphanumeric Sender ID: ${smsSettings.senderId || "EASTPORTINT"}\n\n` +
      `Proceed with live transmission?`
    );

    if (!confirmed) return;

    setIsDispatchingBroadcast(true);
    setBroadcastResult(null);

    setTimeout(() => {
      const res = PaymentAndSmsService.dispatchGroupBroadcast({
        recipients: targetRecipients,
        messageText: broadcastMessage,
        targetGroupName: broadcastGroup.replace(/_/g, " "),
        senderId: smsSettings.senderId
      });

      setIsDispatchingBroadcast(false);
      setBroadcastResult(res);
      setSmsLogs(PaymentAndSmsService.getSmsDeliveryLogs());
      setSmsSettings(PaymentAndSmsService.getSmsSettings());

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("eastport-live-toast", {
            detail: {
              type: res.success ? "success" : "warning",
              title: "SMS Broadcast Dispatched",
              message: res.message,
              targetTab: "communication",
              actionText: "View Outbox"
            }
          })
        );
      }
    }, 900);
  };

  // Quick Template Injectors for Group Broadcast
  const applyBroadcastTemplate = (type: string) => {
    switch (type) {
      case "STAFF_MEETING":
        setBroadcastMessage("Dear {NAME}, you are requested to attend a General Staff & Academic Planning Meeting on {DATE} at 9:00 AM in the Boardroom. Punctuality is appreciated. Eastport College.");
        break;
      case "STUDENT_NOTICE":
        setBroadcastMessage("Dear {NAME}, please note that semester classes and laboratory practicals resume as scheduled. Ensure your fee clearance is up to date via Paybill {PAYBILL}. Eastport College.");
        break;
      case "FEE_DEADLINE":
        setBroadcastMessage("Dear {NAME}, please be reminded that the fee payment deadline for the current semester is approaching. Settle via M-Pesa Paybill {PAYBILL} using your Admission Number. Eastport College.");
        break;
      case "EXAM_TIMETABLE":
        setBroadcastMessage("Dear {NAME}, the Master Examination Timetable has been officially released. Check your student portal or campus noticeboards for paper schedules and venues. Eastport College.");
        break;
      case "HOLIDAY_NOTICE":
        setBroadcastMessage("Dear {NAME}, the college will break for mid-term holidays starting Friday. Normal operations and lectures will resume on schedule. Have a safe recess. Eastport College.");
        break;
      case "LOGIN_CREDENTIALS":
      case "STUDENT_LOGIN_CREDENTIALS":
        setBroadcastMessage("Dear {NAME}, your Eastport International College student portal account has been provisioned. Admission No: {ADM_NO}. Login at https://portal.eastportinternationalcollege.ac.ke with initial PIN: {PIN}. Change your PIN on first login.");
        break;
    }
  };

  const handleSavePaymentSettings = (e: React.FormEvent) => {
    e.preventDefault();
    PaymentAndSmsService.savePaymentSettings(paymentSettings, { role: simulatedRole, fullName: activeAdmin.fullName });
    setSaveStatus("Paybill, B2C & B2B Banking configuration saved successfully!");
    setTimeout(() => setSaveStatus(null), 3500);
  };

  const handleToggleB2C = (enable: boolean) => {
    if (!isSuperAdmin) {
      alert("SECURITY ACCESS DENIED: Only the Super Administrator has authority to toggle or modify M-Pesa B2C Outbound Disbursements.");
      return;
    }
    const confirmed = confirm(
      `Confirm M-Pesa B2C Outbound Disbursement State Change:\n\n` +
      `Action: ${enable ? "ENABLE & ACTIVATE" : "DISABLE & PAUSE"} B2C Payout Gateway\n` +
      `Shortcode: ${paymentSettings.b2cShortcode || "600000"}\n` +
      `Initiator: ${paymentSettings.b2cInitiatorName || "eitc_b2c_initiator"}\n\n` +
      `Proceed with Super Admin authorization?`
    );
    if (!confirmed) return;

    const res = PaymentAndSmsService.toggleB2CGateway(enable, { role: simulatedRole, fullName: activeAdmin.fullName });
    if (res.success) {
      setPaymentSettings(res.settings);
      setSaveStatus(res.message);
      setTimeout(() => setSaveStatus(null), 3500);
    } else {
      alert(res.message);
    }
  };

  const handleToggleB2B = (enable: boolean) => {
    if (!isSuperAdmin) {
      alert("SECURITY ACCESS DENIED: Only the Super Administrator has authority to toggle or modify M-Pesa B2B Outbound Settlements.");
      return;
    }
    const confirmed = confirm(
      `Confirm M-Pesa B2B Outbound Settlement State Change:\n\n` +
      `Action: ${enable ? "ENABLE & ACTIVATE" : "DISABLE & PAUSE"} B2B Vendor Settlement Gateway\n` +
      `Shortcode: ${paymentSettings.b2bShortcode || "600000"}\n` +
      `Initiator: ${paymentSettings.b2bInitiatorName || "eitc_b2b_initiator"}\n\n` +
      `Proceed with Super Admin authorization?`
    );
    if (!confirmed) return;

    const res = PaymentAndSmsService.toggleB2BGateway(enable, { role: simulatedRole, fullName: activeAdmin.fullName });
    if (res.success) {
      setPaymentSettings(res.settings);
      setSaveStatus(res.message);
      setTimeout(() => setSaveStatus(null), 3500);
    } else {
      alert(res.message);
    }
  };

  const handleRunB2CSimulation = () => {
    if (!paymentSettings.enableB2C) {
      alert("M-Pesa B2C Gateway is currently DISABLED. Please toggle the switch above to ENABLE B2C before dispatching live disbursements.");
      return;
    }
    if (!b2cAmount || b2cAmount <= 0) {
      alert("Please enter a valid disbursement amount.");
      return;
    }
    if (!b2cPhone.trim()) {
      alert("Please enter recipient mobile phone number.");
      return;
    }

    setB2cIsProcessing(true);
    setB2cResult(null);

    setTimeout(() => {
      const res = PaymentAndSmsService.initiateB2CDisbursement({
        recipientPhone: b2cPhone,
        recipientName: b2cRecipientName,
        amount: b2cAmount,
        disbursementType: b2cDisbursementType,
        referenceId: `REF-${Date.now()}`,
        adminUser: { role: simulatedRole, fullName: activeAdmin.fullName },
        remarks: b2cRemarks
      });
      setB2cIsProcessing(false);
      setB2cResult(res);
    }, 700);
  };

  const handleRunB2BSimulation = () => {
    if (!paymentSettings.enableB2B) {
      alert("M-Pesa B2B Gateway is currently DISABLED. Please toggle the switch above to ENABLE B2B before dispatching live settlements.");
      return;
    }
    if (!b2bAmount || b2bAmount <= 0) {
      alert("Please enter a valid settlement amount.");
      return;
    }
    if (!b2bReceiverShortcode.trim()) {
      alert("Please enter recipient Paybill or Till number.");
      return;
    }

    setB2bIsProcessing(true);
    setB2bResult(null);

    setTimeout(() => {
      const res = PaymentAndSmsService.initiateB2BPayment({
        receiverShortcode: b2bReceiverShortcode,
        receiverName: b2bReceiverName,
        amount: b2bAmount,
        accountReference: b2bAccountReference,
        adminUser: { role: simulatedRole, fullName: activeAdmin.fullName },
        remarks: b2bRemarks
      });
      setB2bIsProcessing(false);
      setB2bResult(res);
    }, 700);
  };

  const handleSaveSmsSettings = (e: React.FormEvent) => {
    e.preventDefault();
    PaymentAndSmsService.saveSmsSettings(smsSettings);
    // Automatically update OTP gateway local state as well, preserving genuine OTP key if SMS key is masked
    const isSmsKeyMasked = !smsSettings.apiKey || smsSettings.apiKey.includes("•") || smsSettings.apiKey.includes("*") || smsSettings.apiKey.trim().length === 0;
    setOtpSettings(prev => ({
      ...prev,
      provider: (smsSettings.provider as any) || prev.provider,
      apiKey: isSmsKeyMasked ? prev.apiKey : smsSettings.apiKey,
      username: smsSettings.username || prev.username,
      senderId: smsSettings.senderId || prev.senderId,
      partnerId: smsSettings.partnerId || prev.partnerId,
      clientId: smsSettings.clientId || smsSettings.username || prev.clientId,
      customUrl: smsSettings.endpointUrl || prev.customUrl
    }));
    setSaveStatus("Bulk SMS Gateway & Automated Templates saved successfully! Synced with OTP & 2FA Gateway.");
    setTimeout(() => setSaveStatus(null), 3500);
  };

  // Safaricom Daraja Credentials Save Handler
  const handleSaveDarajaCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: InstitutionalPaymentSettings = {
      ...paymentSettings,
      consumerKey: darajaConsumerKey,
      consumerSecret: darajaConsumerSecret,
      passkey: darajaPasskey,
      businessShortcode: darajaShortcode,
      mpesaEnvironment: darajaEnv
    };
    PaymentAndSmsService.savePaymentSettings(updated, { role: simulatedRole, fullName: activeAdmin.fullName });
    setPaymentSettings(updated);
    setSaveStatus("Safaricom Daraja API 2.0 Credentials saved successfully!");
    setTimeout(() => setSaveStatus(null), 3500);
  };

  // STK Push Live Dispatch Handler
  const handleDispatchTestStkPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stkTestPhone.trim() || !stkTestAmount || stkTestAmount <= 0) {
      alert("Please enter a valid phone number and payment amount in KES.");
      return;
    }

    setStkTestSending(true);
    setStkTestResult(null);

    const res = await PaymentAndSmsService.triggerDarajaStkPush({
      phone: stkTestPhone.trim(),
      amount: Number(stkTestAmount),
      accountReference: stkTestAccount.trim() || "EITC/CBM/0001/026",
      transactionDesc: stkTestDesc.trim() || "Tuition Fee",
      paybill: darajaShortcode || paymentSettings.paybillNumber,
      passkey: darajaPasskey || paymentSettings.passkey,
      consumerKey: darajaConsumerKey || paymentSettings.consumerKey,
      consumerSecret: darajaConsumerSecret || paymentSettings.consumerSecret,
      environment: darajaEnv
    });

    setStkTestSending(false);
    setStkTestResult(res);
    if (res.checkoutRequestId) {
      setStkQueryCheckoutId(res.checkoutRequestId);
    }
  };

  // STK Push Query Handler
  const handleQueryStkStatus = async () => {
    if (!stkQueryCheckoutId.trim()) {
      alert("Please enter a valid CheckoutRequestID.");
      return;
    }

    setStkQuerySearching(true);
    setStkQueryResult(null);

    const res = await PaymentAndSmsService.queryDarajaStkStatus({
      checkoutRequestId: stkQueryCheckoutId.trim(),
      paybill: darajaShortcode || paymentSettings.paybillNumber,
      passkey: darajaPasskey || paymentSettings.passkey,
      consumerKey: darajaConsumerKey || paymentSettings.consumerKey,
      consumerSecret: darajaConsumerSecret || paymentSettings.consumerSecret,
      environment: darajaEnv
    });

    setStkQuerySearching(false);
    setStkQueryResult(res);
  };

  // Register Daraja C2B URLs
  const handleRegisterDarajaUrls = async () => {
    setDarajaRegLoading(true);
    setDarajaRegResult(null);

    const res = await PaymentAndSmsService.registerDarajaUrls({
      shortcode: darajaShortcode || paymentSettings.paybillNumber,
      confirmationUrl: darajaConfirmationUrl,
      validationUrl: darajaValidationUrl,
      consumerKey: darajaConsumerKey || paymentSettings.consumerKey,
      consumerSecret: darajaConsumerSecret || paymentSettings.consumerSecret,
      environment: darajaEnv
    });

    setDarajaRegLoading(false);
    setDarajaRegResult(res);
  };

  // OTP Settings Save Handler
  const handleSaveOtpSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const settingsToSave = {
      ...otpSettings,
      provider: otpSettings.provider || "OnfonMedia",
      partnerId: otpSettings.partnerId || "10042"
    };
    PaymentAndSmsService.saveOtpSettings(settingsToSave, { role: simulatedRole, fullName: activeAdmin.fullName });
    setOtpSaveStatus("SMS OTP Multi-Factor Authentication Policies & Gateway Settings saved successfully!");
    setTimeout(() => setOtpSaveStatus(null), 3500);
  };

  // Dispatch Test OTP Handler
  const handleDispatchTestOtp = async () => {
    if (!otpTestPhone.trim()) {
      alert("Please enter a valid recipient phone number.");
      return;
    }

    setOtpTestSending(true);
    setOtpTestResult(null);
    setOtpVerifyResult(null);

    const res = await PaymentAndSmsService.dispatchOtpSmsViaApi({
      phone: otpTestPhone.trim(),
      recipientName: otpTestUserName.trim() || "Test User",
      identifier: "TEST-OTP"
    });

    setOtpTestSending(false);
    setOtpTestResult(res);
    if (res.code) {
      setOtpVerifyCode(res.code);
    }
  };

  // Verify Test OTP Handler
  const handleVerifyTestOtp = async () => {
    if (!otpTestPhone.trim() || !otpVerifyCode.trim()) {
      alert("Please enter both the phone number and the OTP code.");
      return;
    }

    setOtpVerifying(true);
    setOtpVerifyResult(null);

    const res = await PaymentAndSmsService.verifyOtpSmsViaApi({
      phone: otpTestPhone.trim(),
      otp: otpVerifyCode.trim()
    });

    setOtpVerifying(false);
    setOtpVerifyResult(res);
  };

  const handleRunPaybillSimulation = () => {
    if (!simAccountNo || !simAmount || simAmount <= 0) {
      alert("Please enter a valid Admission Account Number and Amount.");
      return;
    }

    setSimIsProcessing(true);
    setSimResult(null);

    setTimeout(() => {
      const res = PaymentAndSmsService.processPaybillC2BPayment({
        paybillNumber: simPaybill,
        accountNumber: simAccountNo,
        amount: simAmount,
        transactionCode: simTxnCode,
        phoneNumber: simPhone,
        payerName: simPayerName
      });

      setSimResult(res);
      setSimIsProcessing(false);
      setPaybillLogs(PaymentAndSmsService.getPaybillTransactions());
      setSmsLogs(PaymentAndSmsService.getSmsDeliveryLogs());

      // Generate new transaction code for next simulation
      setSimTxnCode("SDK" + Math.floor(1000000 + Math.random() * 9000000) + "KL");

      if (onRefreshFinance) {
        onRefreshFinance();
      }
    }, 600);
  };

  const handleSendTestSms = async () => {
    if (!testSmsPhone || !testSmsMessage) {
      alert("Please enter recipient phone number and SMS message.");
      return;
    }

    const confirmed = window.confirm(
      `AUTHORIZE LIVE ONFON MEDIA TEST SMS?\n\nRecipient: ${testSmsPhone}\nSender ID: ${smsSettings.senderId || "EASTPORTINT"}\n\nNotice: This action will dispatch a live test message and consume Onfon Media SMS units. Do you explicitly authorize this transmission?`
    );
    if (!confirmed) return;

    setTestSmsSending(true);
    setTestSmsResult(null);
    setTestSmsSuccess(null);
    setTestSmsRawResponse(null);

    try {
      // Dispatches through robust backend server daemon to bypass browser CORS
      const res = await PaymentAndSmsService.testSmsGatewayViaApi({
        phone: testSmsPhone,
        message: testSmsMessage,
        provider: smsSettings.provider,
        apiKey: smsSettings.apiKey,
        username: smsSettings.username,
        senderId: smsSettings.senderId,
        partnerId: smsSettings.partnerId,
        clientId: smsSettings.clientId || smsSettings.username,
        customUrl: smsSettings.endpointUrl
      });

      // Also record in institutional audit log
      PaymentAndSmsService.dispatchSingleSms({
        to: testSmsPhone,
        recipientName: testSmsName || "Test Recipient",
        message: testSmsMessage,
        category: "General Broadcast"
      });

      setTestSmsSending(false);
      setTestSmsSuccess(Boolean(res.success));
      setTestSmsRawResponse(res.response || res);

      if (res.success) {
        setTestSmsResult(`✓ Live SMS successfully delivered via ${res.providerUsed}! Carrier status: ${res.details || res.message}`);
      } else {
        setTestSmsResult(`Carrier dispatch status (${res.providerUsed}): ${res.details || res.message}`);
      }
      setSmsLogs(PaymentAndSmsService.getSmsDeliveryLogs());
      setSmsSettings(PaymentAndSmsService.getSmsSettings());

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("eastport-live-toast", {
            detail: {
              type: res.success ? "success" : "warning",
              title: "SMS Transmission Response",
              message: `Carrier status (${res.providerUsed}): ${res.details || res.message}`,
              targetTab: "sms_otp",
              actionText: "Inspect Outbox"
            }
          })
        );
      }
    } catch (err: any) {
      setTestSmsSending(false);
      setTestSmsSuccess(false);
      setTestSmsResult(`Error sending SMS: ${err.message}`);
    }
  };

  const handleDispatchBatchFeeReminders = () => {
    if (!smsSettings.autoSendTriggers.onFeeReminder) {
      alert("Fee Reminder SMS automation is currently SWITCHED OFF.\n\nPlease toggle ON the 'Fee Balance Reminder & Overdue Arrears Alerts' switch above before broadcasting reminders.");
      return;
    }

    if (debtorsList.length === 0) {
      alert("No students currently match the selected fee balance threshold.");
      return;
    }

    const confirmed = confirm(
      `Confirm Batch Fee Reminder SMS Dispatch:\n\n` +
      `• Target Students: ${debtorsList.length} students with fee balance >= KES ${batchMinBalance.toLocaleString()}\n` +
      `• Total Outstanding Arrears: KES ${totalArrearsAmount.toLocaleString()}\n` +
      `• SMS Sender ID: ${smsSettings.senderId}\n` +
      `• Estimated SMS Credits: ${debtorsList.length} Credits\n\n` +
      `Proceed with automated broadcast?`
    );

    if (!confirmed) return;

    setBatchIsDispatching(true);
    setBatchResult(null);

    setTimeout(() => {
      const res = PaymentAndSmsService.dispatchBatchFeeReminders({
        minBalance: batchMinBalance,
        classFilter: batchClassFilter
      });

      setBatchIsDispatching(false);
      setBatchResult(res);
      setSmsLogs(PaymentAndSmsService.getSmsDeliveryLogs());
      setSmsSettings(PaymentAndSmsService.getSmsSettings());
    }, 800);
  };

  // Manual mock topups removed: Carrier balance is strictly synchronized directly with Onfon Media (eastportint)

  const handleSyncCarrierBalance = async () => {
    setIsFetchingCarrierBalance(true);
    setCarrierBalanceStatus(null);
    try {
      const res = await PaymentAndSmsService.fetchLiveCarrierBalance({
        provider: smsSettings.provider,
        apiKey: smsSettings.apiKey,
        username: smsSettings.username,
        partnerId: smsSettings.partnerId,
        clientId: smsSettings.clientId || smsSettings.username,
        endpointUrl: smsSettings.endpointUrl
      });
      setIsFetchingCarrierBalance(false);
      if (res.success && res.remainingUnits !== undefined) {
        setSmsSettings(prev => ({ ...prev, smsBalance: res.remainingUnits }));
        setCarrierBalanceStatus(`✓ Synced: ${res.accountName || res.provider} has ${res.remainingUnits.toLocaleString()} units remaining.`);
        setSaveStatus(`Live Carrier Account Synced: ${res.remainingUnits.toLocaleString()} SMS Units available.`);
        setTimeout(() => {
          setCarrierBalanceStatus(null);
          setSaveStatus(null);
        }, 5000);
      } else {
        setCarrierBalanceStatus(`⚠ Carrier balance: ${res.details || "Could not retrieve live units"}`);
      }
    } catch (e: any) {
      setIsFetchingCarrierBalance(false);
      setCarrierBalanceStatus(`Error: ${e.message}`);
    }
  };

  /**
   * ADMIN-ONLY ACTION: Execute reallocation of suspense payment to target student
   */
  const handleExecuteSuspenseResolution = () => {
    if (!resolvingSuspenseItem || !resolutionStudentId) {
      alert("Please select the target student to credit this payment to.");
      return;
    }

    if (!resolutionNotes.trim()) {
      alert("Please enter the mandatory audit justification / reason for resolving this payment.");
      return;
    }

    if (!isAdmin) {
      alert("SECURITY ACCESS DENIED: Only authorized Administrators and Finance Controllers can resolve suspense payments.");
      return;
    }

    setIsSubmittingResolution(true);
    setResolutionResult(null);

    setTimeout(() => {
      const res = PaymentAndSmsService.resolveSuspensePaymentToStudent({
        suspenseId: resolvingSuspenseItem.id,
        targetStudentId: resolutionStudentId,
        adminUser: {
          id: activeAdmin.id,
          fullName: activeAdmin.fullName,
          role: activeAdmin.role
        },
        resolutionNotes: resolutionNotes.trim()
      });

      setIsSubmittingResolution(false);
      setResolutionResult({
        success: res.success,
        message: res.message,
        newBalance: res.newBalance
      });

      if (res.success) {
        setSuspensePayments(PaymentAndSmsService.getSuspensePayments());
        setSmsLogs(PaymentAndSmsService.getSmsDeliveryLogs());
        setPaybillLogs(PaymentAndSmsService.getPaybillTransactions());
        if (onRefreshFinance) {
          onRefreshFinance();
        }
        setTimeout(() => {
          setResolvingSuspenseItem(null);
          setResolutionStudentId("");
          setResolutionNotes("");
          setResolutionSearchQuery("");
          setResolutionResult(null);
        }, 2600);
      }
    }, 600);
  };

  const allTabs: { id: PaybillTabType; label: string; badge?: number }[] = [
    { id: "triggers", label: `Automation Switches (${activeTriggersCount} Active)` },
    { id: "broadcast", label: "Group Broadcasts (Staff, Students, Parents)" },
    { id: "paybill", label: "Paybill & Account No Setup" },
    { id: "daraja_stk", label: "Safaricom Daraja 2.0 & STK Push" },
    { id: "ncba_pooling", label: "NCBA Bank Payment Pooling" },
    { id: "otp_config", label: "SMS OTP Multi-Factor Gateways" },
    ...(isSuperAdmin ? [{
      id: "b2c_b2b" as PaybillTabType,
      label: `M-Pesa B2C & B2B Gateways ${paymentSettings.enableB2C || paymentSettings.enableB2B ? "(Active)" : "(Ready)"}`
    }] : []),
    {
      id: "suspense",
      label: `Suspense & Wrong Account Resolution ${unresolvedSuspenseCount > 0 ? `(${unresolvedSuspenseCount} Unresolved)` : "(0)"}`,
      badge: unresolvedSuspenseCount
    },
    { id: "sms", label: "Gateway Provider & Credits" },
    { id: "logs", label: `Delivery Logs (${smsLogs.length})` },
  ];

  const visibleTabs = allowedTabs ? allTabs.filter(t => allowedTabs.includes(t.id)) : allTabs;

  return (
    <div className="space-y-6 font-sans">
      {/* Top Banner */}
      {!hideHeader && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-indigo-800/40 relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 border border-emerald-500/30">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  {defaultTab === "paybill" || (allowedTabs && allowedTabs.includes("paybill") && !allowedTabs.includes("broadcast"))
                    ? "M-Pesa Paybill & Banking API Gateway"
                    : defaultTab === "broadcast"
                    ? "Multi-Group SMS Broadcast Center"
                    : "M-Pesa Paybill & Bulk SMS Gateway"}
                </span>
                <span className="text-xs text-indigo-300 font-mono">Paybill: {paymentSettings.paybillNumber}</span>
                <span className="text-xs text-emerald-300 font-mono">Sender ID: {smsSettings.senderId}</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                {defaultTab === "paybill" || (allowedTabs && allowedTabs.includes("paybill") && !allowedTabs.includes("broadcast"))
                  ? "M-Pesa Paybill & Banking API Integration"
                  : defaultTab === "broadcast"
                  ? "Multi-Group SMS Broadcast & Announcements"
                  : "SMS Automation & Multi-Group Broadcast Center"}
              </h2>
              <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
                {defaultTab === "paybill" || (allowedTabs && allowedTabs.includes("paybill") && !allowedTabs.includes("broadcast"))
                  ? "Configure institutional NCBA Bank Paybill 888880, student Admission Number payment routing, Safaricom Daraja API credentials, bank accounts, and run real-time C2B payment simulations."
                  : defaultTab === "broadcast"
                  ? "Broadcast targeted SMS announcements to Staff, Faculty, Administrators, Students, Classes, Fee Debtors, and Parents with dynamic placeholders."
                  : "Toggle automatic SMS event triggers (payment receipts, fee reminders, admissions) and broadcast targeted SMS announcements to Staff, Administrators, Students, Classes, Fee Debtors, and Parents."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="px-4 py-3 bg-indigo-900/50 border border-indigo-700/50 rounded-xl text-left">
                <div className="text-[10px] text-indigo-300 uppercase font-bold">Automation Status</div>
                <div className="text-lg font-black text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  {activeTriggersCount} of {AUTOMATION_TRIGGERS.length} Active
                </div>
              </div>

              <div className="px-4 py-3 bg-indigo-900/50 border border-indigo-700/50 rounded-xl text-left relative group">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-[10px] text-indigo-300 uppercase font-bold">SMS Credits (Onfon)</div>
                  <button
                    type="button"
                    onClick={handleSyncCarrierBalance}
                    disabled={isFetchingCarrierBalance}
                    className="text-indigo-300 hover:text-white p-0.5 rounded hover:bg-indigo-800/60 transition cursor-pointer"
                    title="Refresh live units from Onfon Media account (eastportint)"
                  >
                    <RefreshCw className={`w-3 h-3 ${isFetchingCarrierBalance ? 'animate-spin' : ''}`} />
                  </button>
                </div>
                <div className="text-lg font-black text-amber-300 flex items-center gap-1.5">
                  <span>{smsSettings.smsBalance.toLocaleString()}</span>
                  <span className="text-xs font-medium text-slate-300">Units</span>
                </div>
                <div className="text-[9px] text-indigo-300/80 font-mono">Account: eastportint</div>
              </div>
            </div>
          </div>

          {saveStatus && (
            <div className="mt-4 p-3 bg-emerald-900/60 border border-emerald-700/50 rounded-xl text-xs text-emerald-200 flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{saveStatus}</span>
            </div>
          )}
        </div>
      )}

      {/* Navigation Tabs */}
      {visibleTabs.length > 1 && (
        <div className="flex flex-wrap bg-slate-100 p-1.5 rounded-2xl gap-1 max-w-4xl">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === tab.id
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* =========================================================
          TAB 1: AUTOMATION SWITCHES (ON / OFF INDIVIDUAL CONTROLS)
          ========================================================= */}
      {activeTab === "triggers" && (
        <div className="space-y-6">
          {/* Master Control Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="w-5 h-5 text-indigo-600" /> SMS Automation Event Triggers
              </h3>
              <p className="text-xs text-slate-500">
                Switch individual notification triggers on or off. When a switch is turned on, the system automatically sends that SMS immediately upon the occurrence of the corresponding college event.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleMasterToggle(true)}
                className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <CheckCheck className="w-4 h-4 text-emerald-600" /> Switch All ON
              </button>
              <button
                type="button"
                onClick={() => handleMasterToggle(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <X className="w-4 h-4 text-slate-500" /> Switch All OFF
              </button>
            </div>
          </div>

          {/* Dedicated Fee Reminder Batch Broadcast Banner */}
          <div className="bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50 rounded-2xl border border-amber-200/80 p-5 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-800 flex items-center justify-center shrink-0 border border-amber-400/40">
                  <Bell className="w-5 h-5 text-amber-700" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-amber-950">Automated Fee Reminders Broadcast Engine</h4>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      smsSettings.autoSendTriggers.onFeeReminder
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-slate-200 text-slate-700 border border-slate-300"
                    }`}>
                      {smsSettings.autoSendTriggers.onFeeReminder ? "● Engine ACTIVE" : "○ Engine PAUSED"}
                    </span>
                  </div>
                  <p className="text-xs text-amber-900/80 max-w-2xl">
                    Currently <strong>{debtorsList.length} students</strong> have fee arrears exceeding KES {batchMinBalance.toLocaleString()} (Total arrears: <strong>KES {totalArrearsAmount.toLocaleString()}</strong>).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-amber-200 text-xs">
                  <span className="text-slate-500 font-medium">Min Balance:</span>
                  <select
                    value={batchMinBalance}
                    onChange={e => setBatchMinBalance(Number(e.target.value))}
                    className="font-bold text-slate-800 bg-transparent focus:outline-none"
                  >
                    <option value={1}>Any Balance (&gt; KES 0)</option>
                    <option value={1000}>&gt; KES 1,000</option>
                    <option value={5000}>&gt; KES 5,000</option>
                    <option value={10000}>&gt; KES 10,000</option>
                    <option value={20000}>&gt; KES 20,000</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleDispatchBatchFeeReminders}
                  disabled={batchIsDispatching || !smsSettings.autoSendTriggers.onFeeReminder}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                    !smsSettings.autoSendTriggers.onFeeReminder
                      ? "bg-slate-300 text-slate-600 cursor-not-allowed border border-slate-400"
                      : batchIsDispatching
                      ? "bg-amber-600 text-white cursor-wait"
                      : "bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-amber-600/20 active:scale-95"
                  }`}
                >
                  <Send className={`w-4 h-4 ${batchIsDispatching ? "animate-spin" : ""}`} />
                  {batchIsDispatching ? "Broadcasting Reminders..." : `Dispatch Fee Reminders (${debtorsList.length} Students)`}
                </button>
              </div>
            </div>

            {batchResult && (
              <div className={`mt-4 p-3 rounded-xl border text-xs flex items-center justify-between ${
                batchResult.success
                  ? "bg-emerald-100/80 border-emerald-300 text-emerald-900"
                  : "bg-rose-100/80 border-rose-300 text-rose-900"
              }`}>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{batchResult.message}</span>
                </div>
                <div className="font-mono text-[11px] font-bold">
                  Sent: {batchResult.totalSent} | Cost: KES {batchResult.totalCost.toFixed(2)}
                </div>
              </div>
            )}
          </div>

          {/* Automation Trigger Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {AUTOMATION_TRIGGERS.map(trigger => {
              const isTriggerOn = smsSettings.autoSendTriggers[trigger.key] ?? true;
              const templateVal = smsSettings.templates[trigger.templateKey] || "";

              return (
                <div
                  key={trigger.key}
                  className={`rounded-2xl border transition-all p-5 space-y-4 relative ${
                    isTriggerOn
                      ? "bg-white border-slate-200 shadow-xs hover:border-indigo-300"
                      : "bg-slate-50/70 border-slate-200/60 opacity-80"
                  }`}
                >
                  {/* Card Header & Switch Button */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          {trigger.category}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                          isTriggerOn
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : "bg-slate-200 text-slate-600 border border-slate-300"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isTriggerOn ? "bg-emerald-600 animate-pulse" : "bg-slate-400"}`} />
                          {isTriggerOn ? "ON / ACTIVE" : "OFF / PAUSED"}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 mt-1">
                        {trigger.title}
                      </h4>
                    </div>

                    {/* Dedicated Interactive ON/OFF Switch Button */}
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isTriggerOn}
                        onClick={() => handleToggleTrigger(trigger.key)}
                        className={`relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 ${
                          isTriggerOn ? "bg-emerald-600" : "bg-slate-300"
                        }`}
                        title={isTriggerOn ? "Click to switch OFF" : "Click to switch ON"}
                      >
                        <span className="sr-only">Toggle {trigger.title}</span>
                        <span
                          className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            isTriggerOn ? "translate-x-7" : "translate-x-0"
                          }`}
                        />
                      </button>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">
                        {isTriggerOn ? "ENABLED" : "DISABLED"}
                      </span>
                    </div>
                  </div>

                  {/* Description & Event Note */}
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {trigger.description}
                  </p>

                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500 flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>{trigger.eventTriggerNote}</span>
                  </div>

                  {/* Live Template Box */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-700">SMS Message Template:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setTestSmsMessage(templateVal);
                          setTestSmsPhone("+254 757 478 077");
                          setActiveTab("sms");
                        }}
                        className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <span>Test Send Template</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={templateVal}
                      onChange={e => {
                        const updated = {
                          ...smsSettings,
                          templates: {
                            ...smsSettings.templates,
                            [trigger.templateKey]: e.target.value
                          }
                        };
                        setSmsSettings(updated);
                        PaymentAndSmsService.saveSmsSettings(updated);
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none font-sans"
                    />

                    <div className="text-[10px] text-slate-400 flex items-center gap-1 flex-wrap">
                      <span className="font-bold">Variables:</span> {trigger.placeholders}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 2: GROUP SMS BROADCASTS (MASS SENDER TO AUDIENCES)
          ========================================================= */}
      {activeTab === "broadcast" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Target Group & Composer (7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Megaphone className="w-5 h-5 text-indigo-600" /> Mass Group SMS Announcement Dispatcher
                    </h3>
                    <p className="text-xs text-slate-500">
                      Broadcast real-time SMS announcements to specific campus groups with instant delivery tracking.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-mono font-bold border border-indigo-200">
                    Sender: {smsSettings.senderId}
                  </span>
                </div>

                {/* Target Audience Selector Buttons */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">1. Select Target Recipient Group *</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {[
                      { id: "ALL_STAFF", label: "All Staff & Faculty" },
                      { id: "TEACHING_FACULTY", label: "Tutors / Lecturers" },
                      { id: "NON_TEACHING_STAFF", label: "Non-Teaching Staff" },
                      { id: "ADMINISTRATORS", label: "Administrators & HODs" },
                      { id: "ALL_STUDENTS", label: "All Registered Students" },
                      { id: "STUDENT_CLASS", label: "Specific Class / Course" },
                      { id: "STUDENT_LOGIN_CREDENTIALS", label: "🔑 Student Login Credentials (All or by Cohort)" },
                      { id: "STUDENT_DEBTORS", label: "Students in Arrears" },
                      { id: "ALL_PARENTS", label: "Parents & Guardians" },
                      { id: "CUSTOM_NUMBERS", label: "Custom Phone Numbers" }
                    ].map(g => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          const targetGrp = g.id as BroadcastTargetGroup;
                          setBroadcastGroup(targetGrp);
                          if (targetGrp === "STUDENT_LOGIN_CREDENTIALS") {
                            setBroadcastMessage("Dear {NAME}, your Eastport International College student portal account has been provisioned. Admission No: {ADM_NO}. Login at https://portal.eastportinternationalcollege.ac.ke with initial PIN: {PIN}. Change your PIN on first login.");
                          }
                        }}
                        className={`p-3 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                          broadcastGroup === g.id
                            ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                            : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        <span className="text-[12px] leading-tight font-semibold block">{g.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Contextual Filters for Class / Balance / Custom Phones */}
                {(broadcastGroup === "STUDENT_CLASS" || broadcastGroup === "STUDENT_LOGIN_CREDENTIALS") && (
                  <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-2 animate-fadeIn">
                    <label className="block text-xs font-bold text-indigo-950">
                      {broadcastGroup === "STUDENT_LOGIN_CREDENTIALS"
                        ? "Filter Credentials Broadcast by Academic Program / Cohort:"
                        : "Select Academic Course / Program:"}
                    </label>
                    <select
                      value={broadcastClassFilter}
                      onChange={e => setBroadcastClassFilter(e.target.value)}
                      className="w-full bg-white border border-indigo-200 rounded-xl p-2.5 text-xs font-bold text-slate-800 focus:outline-none"
                    >
                      <option value="ALL">All Enrolled Students across All Cohorts</option>
                      {dbClasses.map(c => (
                        <option key={c.id} value={c.id}>{c.name} ({c.id})</option>
                      ))}
                    </select>
                  </div>
                )}

                {broadcastGroup === "STUDENT_DEBTORS" && (
                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2 animate-fadeIn">
                    <label className="block text-xs font-bold text-amber-950">Minimum Outstanding Fee Arrears (KES):</label>
                    <div className="grid grid-cols-4 gap-2">
                      {[1, 2000, 5000, 10000].map(val => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setBroadcastMinBalance(val)}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                            broadcastMinBalance === val
                              ? "bg-amber-600 text-white border-amber-600"
                              : "bg-white text-slate-700 border-amber-200 hover:bg-amber-100/50"
                          }`}
                        >
                          {val === 1 ? "Any (>0)" : `> KES ${val.toLocaleString()}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {broadcastGroup === "CUSTOM_NUMBERS" && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 animate-fadeIn">
                    <label className="block text-xs font-bold text-slate-800">Paste Mobile Phone Numbers (comma or newline separated):</label>
                    <textarea
                      rows={3}
                      value={broadcastCustomPhones}
                      onChange={e => setBroadcastCustomPhones(e.target.value)}
                      placeholder="+254 757 478 077, 0787185959, +254712345678"
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-mono text-slate-800 focus:outline-none"
                    />
                  </div>
                )}

                {/* Quick Announcement Snippets */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">Quick Announcement Templates:</span>
                    <span className="text-[11px] text-slate-400">Click to load into composer</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { type: "LOGIN_CREDENTIALS", label: "Student Portal Credentials", icon: <Key className="w-3.5 h-3.5 text-indigo-600" /> },
                      { type: "STAFF_MEETING", label: "Staff Meeting", icon: <Users className="w-3.5 h-3.5 text-indigo-500" /> },
                      { type: "STUDENT_NOTICE", label: "Lecture Resume", icon: <GraduationCap className="w-3.5 h-3.5 text-blue-500" /> },
                      { type: "FEE_DEADLINE", label: "Fee Deadline", icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> },
                      { type: "EXAM_TIMETABLE", label: "Exam Timetable", icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> },
                      { type: "HOLIDAY_NOTICE", label: "Holiday Notice", icon: <Calendar className="w-3.5 h-3.5 text-teal-500" /> }
                    ].map(btn => (
                      <button
                        key={btn.type}
                        type="button"
                        onClick={() => applyBroadcastTemplate(btn.type)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer border border-slate-200 shadow-3xs"
                      >
                        {btn.icon}
                        <span>{btn.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message Textarea */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-slate-700">Broadcast SMS Message Content *</label>
                    <span className="text-[11px] font-mono text-slate-500 font-semibold">
                      {PaymentAndSmsService.calculateSmsUnits(broadcastMessage, smsSettings.smsCostPerUnit || 0.80).summary}
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={broadcastMessage}
                    onChange={e => setBroadcastMessage(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                    placeholder="Type your official announcement here..."
                  />
                  <div className="text-[10px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-slate-700">Dynamic Tags (click to insert):</span>
                    {[
                      { tag: "{NAME}", desc: "Student/Staff Full Name" },
                      { tag: "{ADM_NO}", desc: "Admission Number" },
                      { tag: "{PIN}", desc: "Portal PIN (1234)" },
                      { tag: "{PORTAL_URL}", desc: "Portal URL" },
                      { tag: "{COURSE}", desc: "Course Name" },
                      { tag: "{BALANCE}", desc: "Fee Balance" },
                      { tag: "{PAYBILL}", desc: "Paybill Number" },
                      { tag: "{DATE}", desc: "Current Date" }
                    ].map(t => (
                      <button
                        key={t.tag}
                        type="button"
                        onClick={() => setBroadcastMessage(prev => prev + (prev.endsWith(" ") || prev === "" ? "" : " ") + t.tag)}
                        className="px-1.5 py-0.5 bg-slate-200/80 hover:bg-indigo-100 hover:text-indigo-800 text-slate-700 rounded font-mono font-bold text-[10px] transition-colors cursor-pointer border border-slate-300"
                        title={`Click to insert ${t.desc}`}
                      >
                        {t.tag}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Execution Button */}
                <div className="pt-2 flex items-center justify-between">
                  <div className="text-xs text-slate-500">
                    {(() => {
                      const count = rawAudience.filter(r => selectedRecipientIds.includes(r.id)).length;
                      const audit = PaymentAndSmsService.calculateSmsUnits(broadcastMessage, smsSettings.smsCostPerUnit || 0.80);
                      const totalUnits = count * audit.units;
                      const totalCost = (totalUnits * (smsSettings.smsCostPerUnit || 0.80)).toFixed(2);
                      return (
                        <span>
                          Targeting: <strong>{count} Recipients</strong> | Units: <strong>{totalUnits.toLocaleString()} Units</strong> | Est. Cost: <strong>KES {totalCost} (@ KES {(smsSettings.smsCostPerUnit || 0.80).toFixed(2)}/unit)</strong>
                        </span>
                      );
                    })()}
                  </div>
                  <button
                    type="button"
                    onClick={handleExecuteGroupBroadcast}
                    disabled={isDispatchingBroadcast || selectedRecipientIds.length === 0}
                    className={`px-6 py-3 rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                      isDispatchingBroadcast || selectedRecipientIds.length === 0
                        ? "bg-slate-300 text-slate-600 cursor-not-allowed border border-slate-400"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/25 active:scale-95"
                    }`}
                  >
                    <Send className={`w-4 h-4 ${isDispatchingBroadcast ? "animate-spin" : ""}`} />
                    {isDispatchingBroadcast ? "Transmitting SMS Broadcast..." : `Dispatch Mass SMS (${selectedRecipientIds.length})`}
                  </button>
                </div>

                {/* Result Card */}
                {broadcastResult && (
                  <div className={`p-4 rounded-xl border text-xs space-y-1.5 animate-fadeIn ${
                    broadcastResult.success
                      ? "bg-emerald-950/70 border-emerald-500/40 text-emerald-200"
                      : "bg-rose-950/70 border-rose-500/40 text-rose-200"
                  }`}>
                    <div className="flex items-center gap-2 font-bold text-white text-sm">
                      {broadcastResult.success ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-rose-400" />}
                      <span>{broadcastResult.success ? "Group Broadcast Dispatched Successfully!" : "Broadcast Failed"}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">{broadcastResult.message}</p>
                    <div className="pt-2 border-t border-emerald-800/50 flex items-center justify-between text-[11px] font-mono">
                      <span>Total Delivered: <strong>{broadcastResult.totalSent}</strong></span>
                      <span>Total Cost: <strong>KES {broadcastResult.totalCost.toFixed(2)}</strong></span>
                      <span>Gateway Balance: <strong>{smsSettings.smsBalance.toLocaleString()} Units</strong></span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Audience List & Selection (5 Cols) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-600" />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Audience Recipients</h4>
                      <p className="text-[11px] text-slate-500">{selectedRecipientIds.length} of {rawAudience.length} selected</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedRecipientIds(rawAudience.map(r => r.id))}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10.5px] font-bold"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedRecipientIds([])}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10.5px] font-bold"
                    >
                      Deselect
                    </button>
                  </div>
                </div>

                {/* Search in audience */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={broadcastSearchQuery}
                    onChange={e => setBroadcastSearchQuery(e.target.value)}
                    placeholder="Search by name, phone or class..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:bg-white"
                  />
                </div>

                {/* Recipients List */}
                <div className="max-h-[380px] overflow-y-auto space-y-1.5 pr-1 divide-y divide-slate-100 text-xs">
                  {filteredAudience.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      No recipients match this target group / filter.
                    </div>
                  ) : (
                    filteredAudience.map(r => {
                      const isSelected = selectedRecipientIds.includes(r.id);
                      return (
                        <div
                          key={r.id}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedRecipientIds(selectedRecipientIds.filter(id => id !== r.id));
                            } else {
                              setSelectedRecipientIds([...selectedRecipientIds, r.id]);
                            }
                          }}
                          className={`p-2.5 rounded-xl flex items-center justify-between cursor-pointer transition-colors ${
                            isSelected ? "bg-indigo-50/70 text-slate-900 font-medium" : "bg-white text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className="text-indigo-600 shrink-0">
                              {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-300" />}
                            </div>
                            <div className="truncate">
                              <div className="font-bold text-slate-900 text-[11.5px] truncate">{r.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono truncate">{r.phone} • {r.roleOrClass}</div>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[9.5px] font-bold uppercase shrink-0">
                            {r.category}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 3: PAYBILL & ADMISSION NUMBER ACCOUNT SETUP
          ========================================================= */}
      {activeTab === "paybill" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Form Settings (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <form onSubmit={handleSavePaymentSettings} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 font-sans">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-emerald-600" /> M-Pesa Paybill &amp; C2B Account Number Settings
                  </h3>
                  <p className="text-xs text-slate-500">Configure Lipa na M-Pesa business parameters and student admission account routing.</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  Safaricom Daraja C2B
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">M-Pesa Business Paybill Number *</label>
                  <input
                    type="text"
                    required
                    value={paymentSettings.paybillNumber}
                    onChange={e => setPaymentSettings({ ...paymentSettings, paybillNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-sm font-bold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="e.g. 888880"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">The Safaricom Business Number parents enter in M-Pesa.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Paybill Account Name *</label>
                  <input
                    type="text"
                    required
                    value={paymentSettings.accountName}
                    onChange={e => setPaymentSettings({ ...paymentSettings, accountName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Student Admission Account Number Routing *</label>
                <select
                  value={paymentSettings.accountNumberFormat}
                  onChange={e => setPaymentSettings({ ...paymentSettings, accountNumberFormat: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-500"
                >
                  <option value="ADMISSION_NO_FLEXIBLE">
                    Flexible Auto-Matching (Accepts exact, lowercase, compact alphanumeric &amp; sequence numbers)
                  </option>
                  <option value="ADMISSION_NO_EXACT">
                    Strict Exact Format Only (Must exactly match &apos;EITC/COURSE/0241/026&apos;)
                  </option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Flexible matching prevents payment rejections when parents enter numbers like <code>EITCCBM0241026</code>, <code>0241/026</code>, or <code>0241</code>.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Building className="w-4 h-4 text-indigo-600" /> Bank Direct Deposit Account (Alternative Payment Channel)
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Bank Name *</label>
                    <input
                      type="text"
                      required
                      value={paymentSettings.bankName}
                      onChange={e => setPaymentSettings({ ...paymentSettings, bankName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Bank Account Number *</label>
                    <input
                      type="text"
                      required
                      value={paymentSettings.bankAccountNo}
                      onChange={e => setPaymentSettings({ ...paymentSettings, bankAccountNo: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-sm font-bold text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Branch Name</label>
                    <input
                      type="text"
                      value={paymentSettings.bankBranch}
                      onChange={e => setPaymentSettings({ ...paymentSettings, bankBranch: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Account Title</label>
                    <input
                      type="text"
                      value={paymentSettings.bankAccountName}
                      onChange={e => setPaymentSettings({ ...paymentSettings, bankAccountName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Automation Toggles inside Payment Form */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-indigo-600" /> Automated Financial Actions
                </h4>

                <label className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/70 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paymentSettings.enableAutoReceipt}
                    onChange={e => setPaymentSettings({ ...paymentSettings, enableAutoReceipt: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">Instant Continuous Receipt Generation</div>
                    <div className="text-[11px] text-slate-500">Automatically creates sequential receipt (e.g. REC-2026-00016) and offsets student fee bills.</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/70 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paymentSettings.enableAutoSmsNotification}
                    onChange={e => setPaymentSettings({ ...paymentSettings, enableAutoSmsNotification: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">Instant Payment Confirmation SMS</div>
                    <div className="text-[11px] text-slate-500">Dispatches real-time SMS directly to the student with transaction code, amount, and updated balance.</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/70 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paymentSettings.enableInstantExamClearance}
                    onChange={e => setPaymentSettings({ ...paymentSettings, enableInstantExamClearance: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">Instant Exam Clearance Gate</div>
                    <div className="text-[11px] text-slate-500">Instantly removes exam debarment flag and unlocks Examination Access Cards when balance reaches zero.</div>
                  </div>
                </label>
              </div>

              {/* M-Pesa B2C & B2B Outbound Provision Highlight Card */}
              <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-purple-600" />
                    <h5 className="text-xs font-bold text-purple-950">M-Pesa B2C &amp; B2B Outbound Gateways Provision</h5>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-purple-200/60 text-purple-900 text-[10px] font-bold font-mono">
                    SUPER ADMIN EXCLUSIVE
                  </span>
                </div>
                <p className="text-[11px] text-purple-800 leading-relaxed">
                  Provisions for outbound fund disbursements (B2C student fee refunds, staff stipends) and vendor settlements (B2B supplier invoices) are configured and ready.
                </p>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className={`px-2 py-0.5 rounded-md ${paymentSettings.enableB2C ? "bg-emerald-100 text-emerald-800 font-bold" : "bg-slate-200 text-slate-600"}`}>
                      B2C: {paymentSettings.enableB2C ? "Active" : "Disabled"}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md ${paymentSettings.enableB2B ? "bg-emerald-100 text-emerald-800 font-bold" : "bg-slate-200 text-slate-600"}`}>
                      B2B: {paymentSettings.enableB2B ? "Active" : "Disabled"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("b2c_b2b")}
                    className="px-3 py-1 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>Configure B2C &amp; B2B</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="pt-3 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Save Payment Settings
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Live Paybill C2B Simulator (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-gradient-to-b from-slate-900 to-slate-950 text-white rounded-2xl p-6 border border-slate-800 shadow-xl space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Live Paybill C2B Simulator</h3>
                    <p className="text-[11px] text-slate-400">Test Admission No matching &amp; instant credit</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-[10px] font-mono">
                  LIVE TEST
                </span>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">M-Pesa Business Paybill No</label>
                  <input
                    type="text"
                    value={simPaybill}
                    onChange={e => setSimPaybill(e.target.value)}
                    className="w-full bg-slate-800/90 border border-slate-700 rounded-xl p-2.5 text-white font-mono font-bold focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-300 font-semibold">Account No (Student Admission Number)</label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSimAccountNo(students[0]?.admissionNo || "");
                          setSimPayerName(students[0]?.fullName ? `${students[0].fullName} (Student)` : "Prospective Student Payer");
                        }}
                        className="px-1.5 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[10px] font-mono cursor-pointer"
                      >
                        Valid Adm
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSimAccountNo("EITC/TYPO/9999/026");
                          setSimPayerName("Grace Wanjiku Mwangi (Parent - Wrong Account)");
                        }}
                        className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-mono cursor-pointer"
                      >
                        Wrong / Typo Test
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={simAccountNo}
                    onChange={e => setSimAccountNo(e.target.value)}
                    className="w-full bg-slate-800/90 border border-slate-700 rounded-xl p-2.5 text-emerald-300 font-mono font-bold focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g. EITC/CG/001/025"
                  />

                  {/* Student Resolution Box */}
                  <div className="mt-2 p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between">
                    {matchedStudentPreview ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div>
                          <div className="font-bold text-white text-[11.5px]">{matchedStudentPreview.fullName}</div>
                          <div className="text-[10px] text-slate-400">Class: {matchedStudentPreview.classId} • Balance: KES {matchedStudentPreview.balance?.toLocaleString() || "0"}</div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-amber-300 text-[11px]">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <div>
                          <div className="font-bold">Unrecognized Account Number</div>
                          <div className="text-[10px] text-slate-400">Payment will route to <strong>Suspense Clearing House</strong> for Admin resolution.</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Amount (KES)</label>
                    <input
                      type="number"
                      value={simAmount}
                      onChange={e => setSimAmount(Number(e.target.value))}
                      className="w-full bg-slate-800/90 border border-slate-700 rounded-xl p-2.5 text-white font-mono font-bold focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">M-Pesa Txn Code</label>
                    <input
                      type="text"
                      value={simTxnCode}
                      onChange={e => setSimTxnCode(e.target.value)}
                      className="w-full bg-slate-800/90 border border-slate-700 rounded-xl p-2.5 text-white font-mono font-bold focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Payer Mobile Phone Number</label>
                  <input
                    type="text"
                    value={simPhone}
                    onChange={e => setSimPhone(e.target.value)}
                    className="w-full bg-slate-800/90 border border-slate-700 rounded-xl p-2.5 text-white focus:border-emerald-500 focus:outline-none"
                    placeholder="+254 7XX XXX XXX"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleRunPaybillSimulation}
                  disabled={simIsProcessing || !simAccountNo || simAmount <= 0}
                  className={`w-full py-3 rounded-xl font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    simIsProcessing || !simAccountNo || simAmount <= 0
                      ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                      : matchedStudentPreview
                      ? "bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-emerald-500/25 active:scale-95"
                      : "bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white shadow-amber-500/25 active:scale-95"
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 ${simIsProcessing ? "animate-spin" : ""}`} />
                  {simIsProcessing
                    ? "Processing Payment..."
                    : matchedStudentPreview
                    ? "Process Instant C2B Direct Credit"
                    : "Quarantine Unmatched Account to Suspense"}
                </button>
              </div>

              {/* Simulation Result Box */}
              {simResult && (
                <div className={`p-4 rounded-xl border animate-fadeIn text-xs space-y-2 ${
                  simResult.success
                    ? "bg-emerald-950/70 border-emerald-500/40 text-emerald-200"
                    : "bg-rose-950/70 border-rose-500/40 text-rose-200"
                }`}>
                  <div className="flex items-center gap-2 font-bold text-white text-sm">
                    {simResult.success ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-rose-400" />}
                    <span>{simResult.success ? "Payment Processed & Reconciled!" : "Payment Failed"}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">{simResult.message}</p>
                  {simResult.receipt && simResult.student && (
                    <div className="pt-2 border-t border-emerald-800/50 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span>Receipt: <strong>{simResult.receipt.id}</strong></span>
                        <span>Balance: <strong>KES {simResult.student?.balance?.toLocaleString()}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            generateOfficialReceiptPDF({
                              receipt: simResult.receipt!,
                              student: simResult.student!,
                              feeBills,
                              payerName: simPayerName,
                              payerPhone: simPhone,
                              paymentChannel: `M-Pesa Paybill ${simPaybill}`,
                              accountNo: simAccountNo,
                              paybill: simPaybill,
                              newBalance: simResult.student?.balance,
                              cashierName: "M-Pesa C2B Automation Gateway",
                              cashierRole: "Financial Controller"
                            }, true);
                          }}
                          className="flex-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Download PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            printOfficial80mmReceipt({
                              receipt: simResult.receipt!,
                              student: simResult.student!,
                              feeBills,
                              paperSize: "80mm",
                              payerName: simPayerName,
                              payerPhone: simPhone,
                              paymentChannel: `M-Pesa Paybill ${simPaybill}`,
                              accountNo: simAccountNo,
                              paybill: simPaybill,
                              newBalance: simResult.student?.balance,
                              cashierName: "M-Pesa C2B Automation Gateway",
                              cashierRole: "Financial Controller"
                            });
                          }}
                          title="Print 80mm POS Thermal Slip"
                          className="py-1.5 px-2.5 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 rounded-lg font-bold text-[11px] transition flex items-center justify-center gap-1.5 cursor-pointer border border-emerald-700"
                        >
                          <Printer className="w-3.5 h-3.5 text-emerald-400" />
                          <span>80mm Slip</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            printOfficialReceipt({
                              receipt: simResult.receipt!,
                              student: simResult.student!,
                              feeBills,
                              paperSize: "a4",
                              payerName: simPayerName,
                              payerPhone: simPhone,
                              paymentChannel: `M-Pesa Paybill ${simPaybill}`,
                              accountNo: simAccountNo,
                              paybill: simPaybill,
                              newBalance: simResult.student?.balance,
                              cashierName: "M-Pesa C2B Automation Gateway",
                              cashierRole: "Financial Controller"
                            });
                          }}
                          title="Print Standard A4 / A5 Receipt"
                          className="py-1.5 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-bold text-[11px] transition flex items-center justify-center gap-1.5 cursor-pointer border border-slate-700"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>A4 Print</span>
                        </button>
                      </div>
                    </div>
                  )}
                  {simResult.smsSent && (
                    <div className="text-[10.5px] text-amber-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> SMS confirmation dispatched to {simPhone}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB: M-PESA B2C & B2B OUTBOUND GATEWAYS (SUPER ADMIN ONLY)
          ========================================================= */}
      {activeTab === "b2c_b2b" && (
        <div className="space-y-6 font-sans animate-fadeIn">
          {/* Top Security & Outbound Architecture Banner */}
          <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 rounded-2xl p-6 text-white shadow-xl border border-purple-500/30 relative overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 max-w-3xl">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-purple-500/30">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                    Super Admin Exclusive Provision
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${
                    paymentSettings.enableB2C ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" : "bg-slate-800 text-slate-400 border-slate-700"
                  }`}>
                    B2C Payouts: {paymentSettings.enableB2C ? "ENABLED" : "DISABLED"}
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${
                    paymentSettings.enableB2B ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" : "bg-slate-800 text-slate-400 border-slate-700"
                  }`}>
                    B2B Settlements: {paymentSettings.enableB2B ? "ENABLED" : "DISABLED"}
                  </span>
                </div>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                  M-Pesa B2C &amp; B2B Outbound Gateways
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Future-ready outbound fund treasury provision. Configure Safaricom Daraja B2C (Business-to-Customer for staff allowances, stipends, and student fee refunds) and B2B (Business-to-Business for supplier invoices and utility settlements).
                </p>
              </div>

              {isSuperAdmin && (
                <div className="bg-purple-900/40 border border-purple-400/30 rounded-xl p-3.5 text-xs text-purple-200 shrink-0 max-w-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-white">
                    <UserCheck className="w-4 h-4 text-emerald-400" /> Super Admin Authorized
                  </div>
                  <div className="text-[11px] text-purple-300">
                    Logged in as <strong>{activeAdmin.fullName}</strong>. You have full authority to enable live payouts and configure initiator keys.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* NON-SUPER ADMIN ACCESS DENIED SHIELD */}
          {!isSuperAdmin ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 shadow-sm text-center space-y-5 max-w-3xl mx-auto">
              <div className="w-16 h-16 rounded-3xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto border-2 border-purple-200 shadow-lg shadow-purple-100">
                <Lock className="w-8 h-8 text-purple-600" />
              </div>

              <div className="space-y-2">
                <span className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-bold uppercase tracking-wider">
                  Access Restricted • Super Admin Only
                </span>
                <h3 className="text-xl font-bold text-slate-900">
                  M-Pesa B2C &amp; B2B Outbound Gateways Are Provisioned &amp; Locked
                </h3>
                <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
                  Outbound fund transfers (B2C staff/student disbursements &amp; B2B vendor payments) are high-security treasury operations. The system provision is active, but controls can only be enabled and managed by the <strong>Super Administrator</strong>.
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 text-left space-y-2 max-w-md mx-auto">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-500" /> Current Authorization Status
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-1">
                  <span className="text-slate-500">Your Simulated Role:</span>
                  <span className="font-bold text-indigo-700 font-mono">{simulatedRole}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-1">
                  <span className="text-slate-500">Required Privilege:</span>
                  <span className="font-bold text-purple-700">Super Admin</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Outbound Gateways:</span>
                  <span className="font-bold text-slate-700">Provisioned (Locked)</span>
                </div>
              </div>

              <div className="pt-2 text-[11px] text-slate-400">
                To configure or test B2C/B2B in preview mode, switch to <strong>Super Admin</strong> in the top header role selector.
              </div>
            </div>
          ) : (
            /* SUPER ADMIN CONTROL CENTER */
            <div className="space-y-8">
              {/* Notification Banner */}
              {saveStatus && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 text-xs font-bold flex items-center justify-between shadow-sm animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{saveStatus}</span>
                  </div>
                  <button onClick={() => setSaveStatus(null)} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Master Configuration Form */}
              <form onSubmit={handleSavePaymentSettings} className="space-y-8">
                {/* 1. M-PESA B2C DISBURSEMENT PANEL */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-6 bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                          1. M-Pesa B2C (Business-to-Customer Outbound Disbursements)
                        </h3>
                        <p className="text-xs text-slate-400">
                          Disburse student overpayment refunds, staff salaries, allowances, and petty cash directly to mobile phones.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-300 font-bold">
                        B2C Gateway:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleB2C(!paymentSettings.enableB2C)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-md ${
                          paymentSettings.enableB2C
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                        }`}
                      >
                        {paymentSettings.enableB2C ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                        <span>{paymentSettings.enableB2C ? "ENABLED (Live Disburse)" : "DISABLED (Locked)"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2C Shortcode (Paybill/Disbursement Code) *
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2cShortcode || "600000"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2cShortcode: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900"
                          placeholder="600000"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2C Initiator Username *
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2cInitiatorName || "eitc_b2c_initiator"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2cInitiatorName: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900"
                          placeholder="eitc_b2c_initiator"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2C Security Credential (Encrypted Password) *
                        </label>
                        <input
                          type="password"
                          value={paymentSettings.b2cSecurityCredential || "********************"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2cSecurityCredential: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-900"
                          placeholder="Daraja Initiator Password"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2C Command ID *
                        </label>
                        <select
                          value={paymentSettings.b2cCommandID || "BusinessPayment"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2cCommandID: e.target.value as any })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800"
                        >
                          <option value="BusinessPayment">BusinessPayment (Refunds, General Disbursements)</option>
                          <option value="SalaryPayment">SalaryPayment (Staff Stipends / Allowances)</option>
                          <option value="PromotionPayment">PromotionPayment (Scholarship Awards / Bursaries)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Max Daily Transaction Safeguard (KES) *
                        </label>
                        <input
                          type="number"
                          value={paymentSettings.b2cDisbursementLimitKes || 150000}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2cDisbursementLimitKes: Number(e.target.value) })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900"
                          placeholder="150000"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Default Transaction Remarks
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2cRemarks || "Eastport College Student Refund / Staff Payout"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2cRemarks: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                          placeholder="Eastport College Student Refund / Staff Payout"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2C Result Callback Webhook URL
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2cResultUrl || "https://eastportinternationalcollege.ac.ke/api/mpesa/b2c-callback"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2cResultUrl: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-700"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2C Queue Timeout Webhook URL
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2cQueueTimeoutUrl || "https://eastportinternationalcollege.ac.ke/api/mpesa/b2c-timeout"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2cQueueTimeoutUrl: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-700"
                        />
                      </div>
                    </div>

                    {/* Interactive B2C Simulation Terminal */}
                    <div className="mt-4 p-5 bg-purple-50/60 border border-purple-200 rounded-2xl space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-purple-600" />
                          <h4 className="text-xs font-bold text-purple-900 uppercase tracking-wider">
                            Super Admin B2C Payout Simulation Terminal
                          </h4>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-purple-200/60 text-purple-800 text-[10px] font-mono font-bold">
                          SANDBOX &amp; LIVE TEST
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Recipient Phone</label>
                          <input
                            type="text"
                            value={b2cPhone}
                            onChange={e => setB2cPhone(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-slate-900 font-mono font-bold"
                            placeholder="+254 7XX XXX XXX"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Recipient Name</label>
                          <input
                            type="text"
                            value={b2cRecipientName}
                            onChange={e => setB2cRecipientName(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-slate-900 font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Disbursement Type</label>
                          <select
                            value={b2cDisbursementType}
                            onChange={e => setB2cDisbursementType(e.target.value as any)}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-slate-900 font-bold"
                          >
                            <option value="Student Fee Refund">Student Fee Refund</option>
                            <option value="Staff Stipend / Salary">Staff Stipend / Salary</option>
                            <option value="Petty Cash Reimbursement">Petty Cash Reimbursement</option>
                            <option value="Supplier Settlement">Supplier Settlement</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Amount (KES)</label>
                          <input
                            type="number"
                            value={b2cAmount}
                            onChange={e => setB2cAmount(Number(e.target.value))}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-purple-700 font-mono font-bold"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-1">
                        <button
                          type="button"
                          onClick={handleRunB2CSimulation}
                          disabled={b2cIsProcessing}
                          className="px-5 py-2.5 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                        >
                          <Send className={`w-3.5 h-3.5 ${b2cIsProcessing ? "animate-spin" : ""}`} />
                          <span>{b2cIsProcessing ? "Dispatching B2C..." : "Dispatch Test B2C Payout"}</span>
                        </button>
                      </div>

                      {b2cResult && (
                        <div className={`p-3 rounded-xl text-xs space-y-1 ${
                          b2cResult.success ? "bg-emerald-100 text-emerald-900 border border-emerald-300" : "bg-rose-100 text-rose-900 border border-rose-300"
                        }`}>
                          <div className="font-bold flex items-center gap-1.5">
                            {b2cResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
                            <span>{b2cResult.message}</span>
                          </div>
                          {b2cResult.transactionCode && (
                            <div className="text-[11px] font-mono text-slate-700">
                              Transaction Reference: <strong>{b2cResult.transactionCode}</strong> • Dispatched by {activeAdmin.fullName}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. M-PESA B2B SETTLEMENT PANEL */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-6 bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                        <Building className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                          2. M-Pesa B2B (Business-to-Business Vendor &amp; Utility Settlements)
                        </h3>
                        <p className="text-xs text-slate-400">
                          Settle supplier invoices, electricity/water utility bills, and contractor payments directly to merchant Paybills and Till numbers.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-300 font-bold">
                        B2B Gateway:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleB2B(!paymentSettings.enableB2B)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-md ${
                          paymentSettings.enableB2B
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                        }`}
                      >
                        {paymentSettings.enableB2B ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                        <span>{paymentSettings.enableB2B ? "ENABLED (Live Settle)" : "DISABLED (Locked)"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2B Shortcode (Source Disbursing Shortcode) *
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2bShortcode || "600000"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2bShortcode: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900"
                          placeholder="600000"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2B Initiator Username *
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2bInitiatorName || "eitc_b2b_initiator"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2bInitiatorName: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900"
                          placeholder="eitc_b2b_initiator"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2B Security Credential (Encrypted Password) *
                        </label>
                        <input
                          type="password"
                          value={paymentSettings.b2bSecurityCredential || "********************"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2bSecurityCredential: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-900"
                          placeholder="Daraja B2B Password"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2B Command ID *
                        </label>
                        <select
                          value={paymentSettings.b2bCommandID || "BusinessPayBill"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2bCommandID: e.target.value as any })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800"
                        >
                          <option value="BusinessPayBill">BusinessPayBill (Pay to Vendor Business Paybill)</option>
                          <option value="BusinessBuyGoods">BusinessBuyGoods (Pay to Merchant Till Number)</option>
                          <option value="DisburseFundsToBusiness">DisburseFundsToBusiness (Bank to M-Pesa Business)</option>
                          <option value="MerchantToMerchantTransfer">MerchantToMerchantTransfer (Inter-Shortcode Transfer)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Max Single Settlement Limit (KES) *
                        </label>
                        <input
                          type="number"
                          value={paymentSettings.b2bDisbursementLimitKes || 500000}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2bDisbursementLimitKes: Number(e.target.value) })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900"
                          placeholder="500000"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Default Account Reference / Invoice Prefix
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2bAccountReference || "SUPPLIER_INV"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2bAccountReference: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono text-slate-800"
                          placeholder="SUPPLIER_INV"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2B Result Callback Webhook URL
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2bResultUrl || "https://eastportinternationalcollege.ac.ke/api/mpesa/b2b-callback"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2bResultUrl: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-700"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          B2B Queue Timeout Webhook URL
                        </label>
                        <input
                          type="text"
                          value={paymentSettings.b2bQueueTimeoutUrl || "https://eastportinternationalcollege.ac.ke/api/mpesa/b2b-timeout"}
                          onChange={e => setPaymentSettings({ ...paymentSettings, b2bQueueTimeoutUrl: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-700"
                        />
                      </div>
                    </div>

                    {/* Interactive B2B Simulation Terminal */}
                    <div className="mt-4 p-5 bg-indigo-50/60 border border-indigo-200 rounded-2xl space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-indigo-600" />
                          <h4 className="text-xs font-bold text-indigo-900 uppercase tracking-wider">
                            Super Admin B2B Supplier Settlement Terminal
                          </h4>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-indigo-200/60 text-indigo-800 text-[10px] font-mono font-bold">
                          SANDBOX &amp; LIVE TEST
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Receiver Paybill / Till</label>
                          <input
                            type="text"
                            value={b2bReceiverShortcode}
                            onChange={e => setB2bReceiverShortcode(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-slate-900 font-mono font-bold"
                            placeholder="888880"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Vendor / Entity Name</label>
                          <input
                            type="text"
                            value={b2bReceiverName}
                            onChange={e => setB2bReceiverName(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-slate-900 font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Account Reference / Inv No</label>
                          <input
                            type="text"
                            value={b2bAccountReference}
                            onChange={e => setB2bAccountReference(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-slate-900 font-mono font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Amount (KES)</label>
                          <input
                            type="number"
                            value={b2bAmount}
                            onChange={e => setB2bAmount(Number(e.target.value))}
                            className="w-full bg-white border border-slate-200 rounded-xl p-2 text-indigo-700 font-mono font-bold"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-1">
                        <button
                          type="button"
                          onClick={handleRunB2BSimulation}
                          disabled={b2bIsProcessing}
                          className="px-5 py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                        >
                          <Send className={`w-3.5 h-3.5 ${b2bIsProcessing ? "animate-spin" : ""}`} />
                          <span>{b2bIsProcessing ? "Dispatching B2B..." : "Dispatch Test B2B Settlement"}</span>
                        </button>
                      </div>

                      {b2bResult && (
                        <div className={`p-3 rounded-xl text-xs space-y-1 ${
                          b2bResult.success ? "bg-emerald-100 text-emerald-900 border border-emerald-300" : "bg-rose-100 text-rose-900 border border-rose-300"
                        }`}>
                          <div className="font-bold flex items-center gap-1.5">
                            {b2bResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
                            <span>{b2bResult.message}</span>
                          </div>
                          {b2bResult.transactionCode && (
                            <div className="text-[11px] font-mono text-slate-700">
                              Transaction Reference: <strong>{b2bResult.transactionCode}</strong> • Dispatched by {activeAdmin.fullName}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Save All Payment Settings Button */}
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-8 py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-2xl text-sm shadow-xl transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-5 h-5" /> Save B2C &amp; B2B Outbound Gateways Configuration
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB: SAFARICOM DARAJA 2.0 & STK PUSH (LIPA NA M-PESA ONLINE)
          ========================================================= */}
      {activeTab === "daraja_stk" && (
        <div className="space-y-6 font-sans animate-fadeIn">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 rounded-2xl p-6 text-white shadow-xl border border-emerald-500/30 relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-emerald-500/30">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                    Safaricom Daraja API 2.0 • Lipa na M-Pesa Online
                  </span>
                  <span className="text-xs text-emerald-300 font-mono">
                    Mode: {darajaEnv.toUpperCase()}
                  </span>
                </div>
                <h3 className="text-2xl font-black text-white flex items-center gap-2.5">
                  M-Pesa Daraja 2.0 &amp; STK Push Handshake Hub
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Connect your live Safaricom Daraja API credentials to trigger automated Lipa na M-Pesa Online prompt notifications directly to student and parent handsets. Supports instant WebSocket ledger crediting upon PIN authorization.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-4 py-3 bg-emerald-900/40 border border-emerald-700/50 rounded-xl text-left">
                  <div className="text-[10px] text-emerald-300 uppercase font-bold">STK Shortcode</div>
                  <div className="text-lg font-black text-white font-mono">{darajaShortcode}</div>
                </div>
                <div className="px-4 py-3 bg-emerald-900/40 border border-emerald-700/50 rounded-xl text-left">
                  <div className="text-[10px] text-emerald-300 uppercase font-bold">Daraja Status</div>
                  <div className="text-sm font-black text-emerald-400 flex items-center gap-1 mt-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    Live Webhooks Active
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Daraja Credentials & C2B URLs (7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
              <form onSubmit={handleSaveDarajaCredentials} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Key className="w-5 h-5 text-emerald-600" /> 1. Safaricom Daraja 2.0 API Credentials
                    </h4>
                    <p className="text-xs text-slate-500">
                      Obtain these keys from your Safaricom Developer Portal (developer.safaricom.co.ke).
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold font-mono">
                    OAuth 2.0 Bearer
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Business Shortcode (Paybill / Till) *
                    </label>
                    <input
                      type="text"
                      required
                      value={darajaShortcode}
                      onChange={e => setDarajaShortcode(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-sm font-bold text-slate-900 focus:bg-white"
                      placeholder="e.g. 888880 or 174379"
                    />
                    <p className="text-[10.5px] text-slate-400 mt-1">Business Shortcode used for Lipa na M-Pesa Online.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Daraja Environment *
                    </label>
                    <select
                      value={darajaEnv}
                      onChange={e => setDarajaEnv(e.target.value as "sandbox" | "production")}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:bg-white"
                    >
                      <option value="sandbox">Sandbox (Testing / Simulator Mode)</option>
                      <option value="production">Production (Live Safaricom Paybill)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Consumer Key *
                  </label>
                  <input
                    type="text"
                    required
                    value={darajaConsumerKey}
                    onChange={e => setDarajaConsumerKey(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white"
                    placeholder="e.g. jf83kLs09281nMs9281kls028"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Consumer Secret *
                  </label>
                  <input
                    type="password"
                    required
                    value={darajaConsumerSecret}
                    onChange={e => setDarajaConsumerSecret(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white"
                    placeholder="••••••••••••••••••••••••••••••••••••••••"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lipa Na M-Pesa Online Passkey *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={darajaPasskey}
                    onChange={e => setDarajaPasskey(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white"
                    placeholder="bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919"
                  />
                  <p className="text-[10.5px] text-slate-400 mt-1">Used to compute Base64(Shortcode + Passkey + Timestamp) password.</p>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Save Daraja Credentials
                  </button>
                </div>
              </form>

              {/* URL Registration Suite */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-indigo-600" /> 2. C2B Webhook URL Registration
                    </h4>
                    <p className="text-xs text-slate-500">Register Paybill Confirmation &amp; Validation URLs with Safaricom Daraja API.</p>
                  </div>
                  <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
                    C2B v1
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Validation Webhook URL</label>
                    <input
                      type="text"
                      value={darajaValidationUrl}
                      onChange={e => setDarajaValidationUrl(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Confirmation Webhook URL</label>
                    <input
                      type="text"
                      value={darajaConfirmationUrl}
                      onChange={e => setDarajaConfirmationUrl(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-900"
                    />
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <p className="text-[11px] text-slate-500">
                      Must be publicly accessible with HTTPS (e.g., your VPS domain).
                    </p>
                    <button
                      type="button"
                      onClick={handleRegisterDarajaUrls}
                      disabled={darajaRegLoading}
                      className="px-5 py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${darajaRegLoading ? "animate-spin" : ""}`} />
                      <span>{darajaRegLoading ? "Registering with Safaricom..." : "Register URLs with Daraja"}</span>
                    </button>
                  </div>

                  {darajaRegResult && (
                    <div className="p-3 bg-slate-900 text-emerald-300 rounded-xl font-mono text-[11px] overflow-x-auto">
                      <pre>{JSON.stringify(darajaRegResult, null, 2)}</pre>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Live STK Push Test Terminal & Query (5 Cols) */}
            <div className="lg:col-span-5 space-y-6">
              {/* STK Push Live Test Terminal */}
              <div className="bg-gradient-to-br from-emerald-900 via-slate-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-emerald-500/30 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-emerald-800/60">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-white">Live STK Push Test Terminal</h4>
                      <p className="text-[10.5px] text-emerald-200/80">Trigger direct prompt to handset</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                    PORT 3000
                  </span>
                </div>

                <form onSubmit={handleDispatchTestStkPush} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-emerald-200 font-bold mb-1">
                      Target Safaricom Phone Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={stkTestPhone}
                      onChange={e => setStkTestPhone(e.target.value)}
                      placeholder="+254 7XX XXX XXX"
                      className="w-full bg-slate-800 border border-emerald-500/30 rounded-xl p-2.5 font-mono text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-emerald-200 font-bold mb-1">
                        Amount (KES) *
                      </label>
                      <input
                        type="number"
                        required
                        value={stkTestAmount}
                        onChange={e => setStkTestAmount(Number(e.target.value))}
                        className="w-full bg-slate-800 border border-emerald-500/30 rounded-xl p-2.5 font-mono text-xs font-bold text-emerald-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-emerald-200 font-bold mb-1">
                        Student Account Ref
                      </label>
                      <input
                        type="text"
                        value={stkTestAccount}
                        onChange={e => setStkTestAccount(e.target.value)}
                        className="w-full bg-slate-800 border border-emerald-500/30 rounded-xl p-2.5 font-mono text-xs font-bold text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-emerald-200 font-bold mb-1">
                      Payment Description
                    </label>
                    <input
                      type="text"
                      value={stkTestDesc}
                      onChange={e => setStkTestDesc(e.target.value)}
                      className="w-full bg-slate-800 border border-emerald-500/30 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={stkTestSending}
                    className="w-full py-3 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-slate-950 font-black rounded-xl text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <Send className={`w-4 h-4 ${stkTestSending ? "animate-spin" : ""}`} />
                    <span>{stkTestSending ? "Dispatching STK to Phone..." : "Trigger Live STK Push Prompt"}</span>
                  </button>
                </form>

                {stkTestResult && (
                  <div className={`p-3.5 rounded-xl text-xs space-y-1.5 ${
                    stkTestResult.success ? "bg-emerald-950/80 border border-emerald-500/40 text-emerald-200" : "bg-rose-950/80 border border-rose-500/40 text-rose-200"
                  }`}>
                    <div className="font-bold flex items-center gap-1.5">
                      {stkTestResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                      <span>{stkTestResult.message}</span>
                    </div>
                    {stkTestResult.checkoutRequestId && (
                      <div className="font-mono text-[10.5px] text-slate-300">
                        CheckoutRequestID: <strong className="text-white">{stkTestResult.checkoutRequestId}</strong>
                      </div>
                    )}
                    {stkTestResult.merchantRequestId && (
                      <div className="font-mono text-[10.5px] text-slate-300">
                        MerchantRequestID: <strong className="text-white">{stkTestResult.merchantRequestId}</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* STK Push Status Query Suite */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Search className="w-4 h-4 text-indigo-600" /> STK Transaction Query
                  </h4>
                  <span className="text-[10px] font-mono text-slate-500">Status Check</span>
                </div>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">CheckoutRequestID</label>
                    <input
                      type="text"
                      value={stkQueryCheckoutId}
                      onChange={e => setStkQueryCheckoutId(e.target.value)}
                      placeholder="e.g. ws_CO_..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleQueryStkStatus}
                    disabled={stkQuerySearching}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Search className={`w-3.5 h-3.5 ${stkQuerySearching ? "animate-spin" : ""}`} />
                    <span>{stkQuerySearching ? "Querying Daraja..." : "Check Transaction Status"}</span>
                  </button>

                  {stkQueryResult && (
                    <div className="p-3 bg-slate-900 text-emerald-300 rounded-xl font-mono text-[10.5px] overflow-x-auto">
                      <pre>{JSON.stringify(stkQueryResult, null, 2)}</pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB: SMS OTP MULTI-FACTOR AUTHENTICATION & GATEWAYS
          ========================================================= */}
      {activeTab === "otp_config" && (
        <div className="space-y-6 font-sans animate-fadeIn">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 rounded-2xl p-6 text-white shadow-xl border border-blue-500/30 relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-blue-500/30">
                    <Lock className="w-3.5 h-3.5 text-blue-400" />
                    Multi-Factor Authentication • Zero-Trust Access
                  </span>
                  <span className="text-xs text-indigo-300 font-mono">
                    Provider: {otpSettings.provider}
                  </span>
                </div>
                <h3 className="text-2xl font-black text-white flex items-center gap-2.5">
                  SMS OTP Security &amp; Gateway Configurations
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Configure SMS Multi-Factor Authentication for student and staff portal logins. Seamlessly route verification codes through Africa's Talking, Advanta Africa, Onfon Media, Twilio, or the local zero-cost simulator.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-4 py-3 bg-blue-900/40 border border-blue-700/50 rounded-xl text-left">
                  <div className="text-[10px] text-blue-300 uppercase font-bold">Remaining Units</div>
                  <div className="text-lg font-black text-amber-300 flex items-center gap-2">
                    {smsSettings.smsBalance.toLocaleString()}
                    <button
                      type="button"
                      onClick={handleSyncCarrierBalance}
                      disabled={isFetchingCarrierBalance}
                      className="p-1 hover:bg-blue-800 rounded text-blue-200 transition cursor-pointer"
                      title="Sync live remaining SMS units from telecom carrier"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isFetchingCarrierBalance ? "animate-spin" : ""}`} />
                    </button>
                  </div>
                </div>
                <div className="px-4 py-3 bg-blue-900/40 border border-blue-700/50 rounded-xl text-left">
                  <div className="text-[10px] text-blue-300 uppercase font-bold">OTP Lifetime</div>
                  <div className="text-lg font-black text-white">{otpSettings.expiryMinutes} <span className="text-xs font-normal">Minutes</span></div>
                </div>
                <div className="px-4 py-3 bg-blue-900/40 border border-blue-700/50 rounded-xl text-left">
                  <div className="text-[10px] text-blue-300 uppercase font-bold">Security Mode</div>
                  <div className="text-sm font-black text-emerald-400">
                    STRICT PRODUCTION
                  </div>
                </div>
              </div>
            </div>

            {otpSaveStatus && (
              <div className="mt-4 p-3 bg-blue-900/60 border border-blue-700/50 rounded-xl text-xs text-blue-200 flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-blue-300 shrink-0" />
                <span>{otpSaveStatus}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: OTP Gateway Configuration Form (7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
              <form onSubmit={handleSaveOtpSettings} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-blue-600" /> 1. SMS Provider &amp; API Credentials
                    </h4>
                    <p className="text-xs text-slate-500">Select gateway provider used to dispatch authentication OTPs to user mobile phones.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const isSmsKeyMasked = !smsSettings.apiKey || smsSettings.apiKey.includes("•") || smsSettings.apiKey.includes("*") || smsSettings.apiKey.trim().length === 0;
                        setOtpSettings(prev => ({
                          ...prev,
                          provider: (smsSettings.provider as any) || prev.provider,
                          apiKey: isSmsKeyMasked ? prev.apiKey : smsSettings.apiKey,
                          username: smsSettings.username || prev.username,
                          senderId: smsSettings.senderId || prev.senderId,
                          partnerId: smsSettings.partnerId || prev.partnerId,
                          clientId: smsSettings.clientId || smsSettings.username || prev.clientId,
                          customUrl: smsSettings.endpointUrl || prev.customUrl
                        }));
                        setOtpSaveStatus("✓ Successfully imported credentials from Bulk SMS Communication Hub!");
                        setTimeout(() => setOtpSaveStatus(null), 3500);
                      }}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      title="Import provider, API key, and Sender ID from Bulk SMS tab"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Import from Bulk SMS
                    </button>
                    <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                      Kenyan SMS Route
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">SMS Gateway Provider *</label>
                    <select
                      value={otpSettings.provider}
                      onChange={e => setOtpSettings({ ...otpSettings, provider: e.target.value as any })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:bg-white"
                    >
                      <option value="AfricasTalking">Africa's Talking (Standard / Sandbox)</option>
                      <option value="AdvantaAfrica">Advanta Africa (QuickSMS Partner)</option>
                      <option value="OnfonMedia">Onfon Media Direct Route</option>
                      <option value="CelcomAfrica">Celcom Africa Gateway</option>
                      <option value="Mobilesasa">Mobilesasa Bulk SMS</option>
                      <option value="Twilio">Twilio Global Messaging</option>
                      <option value="GenericHttp">Custom HTTP REST Gateway</option>
                      <option value="LocalSimulator">Local Zero-Cost Simulator (Testing)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Sender ID / Mask *</label>
                    <input
                      type="text"
                      value={otpSettings.senderId}
                      onChange={e => setOtpSettings({ ...otpSettings, senderId: e.target.value })}
                      placeholder="EASTPORT"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white"
                    />
                    <p className="text-[10.5px] text-slate-400 mt-1">Alphanumeric Sender ID registered with CA / Safaricom.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      API Username / Account ID *
                    </label>
                    <input
                      type="text"
                      value={otpSettings.username}
                      onChange={e => setOtpSettings({ ...otpSettings, username: e.target.value })}
                      placeholder="EASTPORTINT or sandbox"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Carrier Partner Routing
                    </label>
                    <div className="w-full bg-slate-100 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 flex items-center justify-between">
                      <span className="font-mono font-bold text-indigo-700">
                        {otpSettings.provider === "OnfonMedia"
                          ? `Onfon Media (Partner ID: ${otpSettings.partnerId || "10042"})`
                          : `${otpSettings.provider} (Auto-Managed)`}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        Auto-Managed
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Gateway API Key / Token *
                  </label>
                  <input
                    type="password"
                    value={otpSettings.apiKey}
                    onChange={e => setOtpSettings({ ...otpSettings, apiKey: e.target.value })}
                    placeholder="atsk_live_sec_..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white"
                  />
                </div>

                {otpSettings.provider === "GenericHttp" && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Custom Gateway API Endpoint URL *
                    </label>
                    <input
                      type="text"
                      value={otpSettings.customUrl || ""}
                      onChange={e => setOtpSettings({ ...otpSettings, customUrl: e.target.value })}
                      placeholder="https://api.your-sms-provider.com/v1/send"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white"
                    />
                    <p className="text-[10.5px] text-slate-400 mt-1">Full HTTP endpoint that receives JSON payload with recipient, message, and sender ID.</p>
                  </div>
                )}

                {/* OTP Policies */}
                <div className="pt-2 border-t border-slate-100 space-y-4">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> 2. Security &amp; Expiry Policies
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Code Length</label>
                      <select
                        value={otpSettings.codeLength}
                        onChange={e => setOtpSettings({ ...otpSettings, codeLength: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900"
                      >
                        <option value={6}>6 Digits (Standard Kenyan Bank Grade)</option>
                        <option value={4}>4 Digits (Compact)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Validity (TTL)</label>
                      <select
                        value={otpSettings.expiryMinutes}
                        onChange={e => setOtpSettings({ ...otpSettings, expiryMinutes: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900"
                      >
                        <option value={3}>3 Minutes</option>
                        <option value={5}>5 Minutes (Recommended)</option>
                        <option value={10}>10 Minutes</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Max Failed Attempts</label>
                      <select
                        value={otpSettings.maxAttempts}
                        onChange={e => setOtpSettings({ ...otpSettings, maxAttempts: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900"
                      >
                        <option value={3}>3 Attempts</option>
                        <option value={5}>5 Attempts (Standard)</option>
                      </select>
                    </div>
                  </div>


                  {/* Template Editor */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">OTP SMS Template</label>
                    <textarea
                      rows={2}
                      value={otpSettings.otpTemplate}
                      onChange={e => setOtpSettings({ ...otpSettings, otpTemplate: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white"
                    />
                    <p className="text-[10.5px] text-slate-400 mt-1">Available placeholders: <code>{'{OTP}'}</code>, <code>{'{MINUTES}'}</code>, <code>{'{COLLEGE_NAME}'}</code>.</p>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Save OTP Gateway Policies
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column: Live OTP Test Console (5 Cols) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-blue-500/30 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-blue-800/60">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-white">Live OTP Verification Console</h4>
                      <p className="text-[10.5px] text-blue-200/80">Dispatch &amp; test 6-digit OTP codes</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono text-[10px] font-bold">
                    TEST SUITE
                  </span>
                </div>

                {/* Step 1: Send OTP */}
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-blue-200 font-bold mb-1">
                      Recipient Mobile Phone Number *
                    </label>
                    <input
                      type="text"
                      value={otpTestPhone}
                      onChange={e => setOtpTestPhone(e.target.value)}
                      placeholder="+254 7XX XXX XXX"
                      className="w-full bg-slate-800 border border-blue-500/30 rounded-xl p-2.5 font-mono text-xs font-bold text-white focus:outline-none focus:border-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-blue-200 font-bold mb-1">
                      Recipient Name
                    </label>
                    <input
                      type="text"
                      value={otpTestUserName}
                      onChange={e => setOtpTestUserName(e.target.value)}
                      className="w-full bg-slate-800 border border-blue-500/30 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleDispatchTestOtp}
                    disabled={otpTestSending}
                    className="w-full py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold rounded-xl text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className={`w-3.5 h-3.5 ${otpTestSending ? "animate-spin" : ""}`} />
                    <span>{otpTestSending ? "Dispatching OTP SMS..." : "Dispatch Test OTP via Gateway"}</span>
                  </button>

                  {otpTestResult && (
                    <div className={`p-3 rounded-xl text-xs space-y-1.5 ${
                      otpTestResult.success ? "bg-blue-950/80 border border-blue-500/40 text-blue-200" : "bg-rose-950/80 border border-rose-500/40 text-rose-200"
                    }`}>
                      <div className="font-bold flex items-center gap-1.5">
                        {otpTestResult.success ? <CheckCircle2 className="w-4 h-4 text-blue-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                        <span>{otpTestResult.message}</span>
                      </div>
                      {otpTestResult.providerUsed && (
                        <div className="text-[11px] text-indigo-300 font-mono">
                          Gateway Route: <strong>{otpTestResult.providerUsed}</strong>
                          {otpTestResult.details && <span className="text-slate-300"> • {otpTestResult.details}</span>}
                        </div>
                      )}
                      {otpTestResult.code && (
                        <div className="font-mono text-[11px] text-amber-300 bg-black/30 p-1.5 rounded-lg border border-amber-500/20 flex items-center justify-between">
                          <span>Dispatched Code: <strong>{otpTestResult.code}</strong> (Expires in {otpTestResult.expiresInSeconds}s)</span>
                          <button
                            type="button"
                            onClick={() => setOtpVerifyCode(otpTestResult.code || "")}
                            className="px-2 py-0.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded text-[10px] font-bold"
                          >
                            Copy Code
                          </button>
                        </div>
                      )}
                      {Boolean((otpTestResult as any).carrierResponse) && (
                        <details className="text-[10px] text-slate-400 pt-1">
                          <summary className="cursor-pointer text-blue-300 hover:underline">View Raw Carrier Response Payload</summary>
                          <pre className="mt-1 p-2 bg-black/60 rounded text-[9.5px] font-mono overflow-x-auto text-emerald-400">
                            {JSON.stringify((otpTestResult as any).carrierResponse, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  )}
                </div>

                {/* Step 2: Verify OTP */}
                <div className="pt-3 border-t border-blue-800/60 space-y-3 text-xs">
                  <div>
                    <label className="block text-blue-200 font-bold mb-1">
                      Enter 6-Digit Code to Verify
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpVerifyCode}
                      onChange={e => setOtpVerifyCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="Enter 6-digit code"
                      className="w-full bg-slate-800 border border-blue-500/30 rounded-xl p-2.5 font-mono text-center tracking-widest text-base font-black text-amber-400 focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleVerifyTestOtp}
                    disabled={otpVerifying || !otpVerifyCode.trim()}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle className={`w-3.5 h-3.5 ${otpVerifying ? "animate-spin" : ""}`} />
                    <span>{otpVerifying ? "Verifying with Daemon..." : "Verify OTP Code"}</span>
                  </button>

                  {otpVerifyResult && (
                    <div className={`p-3 rounded-xl text-xs space-y-1 ${
                      otpVerifyResult.success ? "bg-emerald-950/80 border border-emerald-500/40 text-emerald-200" : "bg-rose-950/80 border border-rose-500/40 text-rose-200"
                    }`}>
                      <div className="font-bold flex items-center gap-1.5">
                        {otpVerifyResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                        <span>{otpVerifyResult.message}</span>
                      </div>

                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB: NCBA BANK PAYMENT POOLING & AUTOMATED RECONCILIATION
          ========================================================= */}
      {activeTab === "ncba_pooling" && (
        <div className="space-y-6 font-sans animate-fadeIn">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-indigo-950 rounded-2xl p-6 text-white shadow-xl border border-emerald-500/30 relative overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-emerald-500/30">
                    <Building className="w-3.5 h-3.5 text-emerald-400" />
                    {ncbaSettings.bankName || "NCBA Bank Kenya PLC"} Integration Hub
                  </span>
                  <span className="text-xs text-slate-300 font-mono bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">A/C: {ncbaSettings.accountNumber}</span>
                  <span className="text-xs text-amber-300 font-mono bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/60">Paybill: {ncbaSettings.paybillNumber}</span>
                  <span className="text-[11px] text-cyan-300 font-mono bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/60">
                    {ncbaSettings.environment === "production" ? "PROD LIVE" : "SANDBOX"}
                  </span>
                </div>
                <h3 className="text-xl md:text-2xl font-black text-white flex items-center gap-2.5">
                  NCBA Real-Time Bank Integration, Payment Pooling &amp; STK Push
                </h3>
                <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
                  Real-time Host-to-Host (H2H) and Open Banking API synchronization engine. Seamlessly pools counter cash deposits, Pesalink, RTGS, EFT transfers, and M-Pesa Paybill (888880) payments directly from NCBA Bank Kenya PLC into student fee ledgers.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-4 py-3 bg-emerald-950/60 border border-emerald-500/30 rounded-xl text-left">
                  <div className="text-[10px] text-emerald-300 uppercase font-bold">Auto-Polling Engine</div>
                  <div className="text-base font-black text-white flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${ncbaSettings.enabled ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
                    {ncbaSettings.enabled ? `Active (Every ${ncbaSettings.pollingIntervalMinutes}m)` : "Disabled"}
                  </div>
                </div>

                <div className="px-4 py-3 bg-indigo-950/60 border border-indigo-500/30 rounded-xl text-left">
                  <div className="text-[10px] text-indigo-300 uppercase font-bold">Total Transactions</div>
                  <div className="text-base font-black text-amber-300">
                    {ncbaTransactions.length} <span className="text-xs font-normal text-slate-400">Pooled</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Sub-Tabs */}
            <div className="flex items-center gap-2 mt-6 pt-4 border-t border-emerald-800/40">
              <button
                type="button"
                onClick={() => setNcbaActiveSubtab("CONFIG")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  ncbaActiveSubtab === "CONFIG"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/50"
                    : "bg-slate-800/80 hover:bg-slate-800 text-slate-300"
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>Open Banking &amp; API Configuration</span>
              </button>

              <button
                type="button"
                onClick={() => setNcbaActiveSubtab("STK_PUSH")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  ncbaActiveSubtab === "STK_PUSH"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/50"
                    : "bg-slate-800/80 hover:bg-slate-800 text-slate-300"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>NCBA M-Pesa STK Push Prompt</span>
              </button>

              <button
                type="button"
                onClick={() => setNcbaActiveSubtab("SIMULATE_DEPOSIT")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  ncbaActiveSubtab === "SIMULATE_DEPOSIT"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/50"
                    : "bg-slate-800/80 hover:bg-slate-800 text-slate-300"
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Direct Remittance &amp; Counter Slip Feeder</span>
              </button>
            </div>

            {ncbaSaveStatus && (
              <div className="mt-4 p-3 bg-emerald-900/70 border border-emerald-500/60 rounded-xl text-xs text-emerald-100 flex items-center gap-2 animate-fadeIn shadow-lg">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span className="font-bold">{ncbaSaveStatus}</span>
              </div>
            )}
          </div>

          {/* Quick Metrics */}
          {(() => {
            const totalPooled = ncbaTransactions.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
            const reconciledList = ncbaTransactions.filter(t => t.status === "RECONCILED" || (t as any).status === "PROCESSED_CREDITED");
            const reconciledTotal = reconciledList.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
            const suspenseList = ncbaTransactions.filter(t => t.status === "SUSPENSE");
            const suspenseTotal = suspenseList.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

            return (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Bank Deposits Pooled</div>
                  <div className="text-xl font-black text-slate-900 mt-1">KES {totalPooled.toLocaleString()}</div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5">{ncbaTransactions.length} total bank transactions</div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                  <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Auto-Reconciled to Students</div>
                  <div className="text-xl font-black text-emerald-600 mt-1">KES {reconciledTotal.toLocaleString()}</div>
                  <div className="text-[10.5px] text-emerald-700 font-bold mt-0.5">{reconciledList.length} fee balances updated</div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                  <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Unmatched Suspense Vault</div>
                  <div className="text-xl font-black text-amber-600 mt-1">KES {suspenseTotal.toLocaleString()}</div>
                  <div className="text-[10.5px] text-amber-700 font-bold mt-0.5">{suspenseList.length} items awaiting bursar clearing</div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                  <div className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">Supported Channels</div>
                  <div className="text-sm font-black text-slate-800 mt-1 flex flex-wrap gap-1">
                    <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded text-[10px] font-bold">Pesalink</span>
                    <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-[10px] font-bold">RTGS</span>
                    <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-[10px] font-bold">EFT</span>
                    <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold">Paybill 888880</span>
                  </div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5">{ncbaSettings.branchName}</div>
                </div>
              </div>
            );
          })()}

          {/* SUBTAB 1: OPEN BANKING CONFIGURATION FORM */}
          {ncbaActiveSubtab === "CONFIG" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 7 Cols: Configuration Form */}
              <div className="lg:col-span-7">
                <form onSubmit={handleSaveNcbaSettings} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Key className="w-5 h-5 text-emerald-600" /> NCBA Bank Gateway &amp; Open Banking Settings
                      </h3>
                      <p className="text-xs text-slate-500">Every parameter entered here sticks and persists automatically to the core institutional database.</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700">Auto-Polling:</span>
                      <button
                        type="button"
                        onClick={() => setNcbaSettings({ ...ncbaSettings, enabled: !ncbaSettings.enabled })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                          ncbaSettings.enabled
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {ncbaSettings.enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                        <span>{ncbaSettings.enabled ? "ENABLED" : "PAUSED"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Section 1: Institutional Bank Account Details */}
                  <div className="space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Building className="w-3.5 h-3.5 text-slate-500" /> 1. Bank Account Profile
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Financial Institution Name *</label>
                        <input
                          type="text"
                          required
                          value={ncbaSettings.bankName}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, bankName: e.target.value })}
                          placeholder="NCBA Bank Kenya PLC"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Account Title / Ledger Name *</label>
                        <input
                          type="text"
                          required
                          value={ncbaSettings.accountTitle}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, accountTitle: e.target.value })}
                          placeholder="Tuition Collection Account"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">NCBA Account Number *</label>
                        <input
                          type="text"
                          required
                          value={ncbaSettings.accountNumber}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, accountNumber: e.target.value })}
                          placeholder="1002938475"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Paybill Shortcode *</label>
                        <input
                          type="text"
                          required
                          value={ncbaSettings.paybillNumber}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, paybillNumber: e.target.value })}
                          placeholder="888880"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Bank Branch Location *</label>
                        <input
                          type="text"
                          required
                          value={ncbaSettings.branchName}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, branchName: e.target.value })}
                          placeholder="Kericho Branch - Chai Plaza"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Gateway Credentials & Environment */}
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Key className="w-3.5 h-3.5 text-slate-500" /> 2. Open Banking API &amp; H2H Host Credentials
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Gateway Environment *</label>
                        <select
                          value={ncbaSettings.environment || "production"}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, environment: e.target.value as any })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:border-emerald-500"
                        >
                          <option value="production">Live Production (NCBA Core Banking H2H)</option>
                          <option value="sandbox">Sandbox / Test Simulator Mode</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">STK Push Primary Route *</label>
                        <select
                          value={ncbaSettings.stkRoutingMode || "NCBA_PAYBILL_888880"}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, stkRoutingMode: e.target.value as any })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:border-emerald-500"
                        >
                          <option value="NCBA_PAYBILL_888880">Route via NCBA Bank Paybill (888880)</option>
                          <option value="DARAJA_ONLINE">Direct Safaricom Daraja Online Passkey</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Open Banking Endpoint URL *</label>
                      <input
                        type="url"
                        required
                        value={ncbaSettings.apiEndpoint}
                        onChange={e => setNcbaSettings({ ...ncbaSettings, apiEndpoint: e.target.value })}
                        placeholder="https://api.ncbagroup.com/open-banking/v1/accounts/1002938475/transactions"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">NCBA Client ID / Consumer Key *</label>
                        <input
                          type="text"
                          required
                          value={ncbaSettings.clientId}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, clientId: e.target.value })}
                          placeholder="ncba_eitc_openbanking_..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">NCBA Client Secret *</label>
                        <input
                          type="password"
                          required
                          value={ncbaSettings.clientSecret}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, clientSecret: e.target.value })}
                          placeholder="••••••••••••••••••••"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">IPN Webhook Secret Signature</label>
                        <input
                          type="password"
                          value={ncbaSettings.webhookSecret}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, webhookSecret: e.target.value })}
                          placeholder="whsec_ncba_..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Polling Frequency Interval</label>
                        <select
                          value={ncbaSettings.pollingIntervalMinutes}
                          onChange={e => setNcbaSettings({ ...ncbaSettings, pollingIntervalMinutes: Number(e.target.value) })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:border-emerald-500"
                        >
                          <option value={1}>Every 1 minute (Instant High Frequency)</option>
                          <option value={2}>Every 2 minutes</option>
                          <option value={5}>Every 5 minutes (Recommended)</option>
                          <option value={15}>Every 15 minutes</option>
                          <option value={30}>Every 30 minutes</option>
                          <option value={60}>Every 1 hour</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Webhook URL */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">Bank Instant Payment Notification (IPN) Webhook URL</label>
                      <button
                        type="button"
                        onClick={() => {
                          const url = typeof window !== "undefined" ? `${window.location.origin}/api/ncba/ipn` : "http://localhost:3000/api/ncba/ipn";
                          navigator.clipboard.writeText(url);
                          alert("NCBA Webhook IPN URL copied to clipboard!");
                        }}
                        className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copy URL
                      </button>
                    </div>
                    <input
                      type="text"
                      readOnly
                      value={typeof window !== "undefined" ? `${window.location.origin}/api/ncba/ipn` : "http://localhost:3000/api/ncba/ipn"}
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-700 select-all"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Provide this IPN callback endpoint to NCBA Open Banking Portal for instantaneous deposit notifications.
                    </p>
                  </div>

                  {/* Section 4: Automated Accounting Rules */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="text-xs font-bold text-slate-900">Automated Accounting &amp; Academic Clearance Rules</div>
                    
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ncbaSettings.autoReconcile}
                        onChange={e => setNcbaSettings({ ...ncbaSettings, autoReconcile: e.target.checked })}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Auto-Credit Student Fee Bills &amp; Recalculate Balance</div>
                        <div className="text-[10.5px] text-slate-500">Automatically applies received funds to open term tuition invoices.</div>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ncbaSettings.autoIssueReceipt}
                        onChange={e => setNcbaSettings({ ...ncbaSettings, autoIssueReceipt: e.target.checked })}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Auto-Generate Official College Fee Receipt (RCP-2026-XXXX)</div>
                        <div className="text-[10.5px] text-slate-500">Immediately issues accredited college receipt for every verified bank payment.</div>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ncbaSettings.autoSendReceiptSms}
                        onChange={e => setNcbaSettings({ ...ncbaSettings, autoSendReceiptSms: e.target.checked, autoSmsNotify: e.target.checked })}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Dispatch Instant Fee Payment Receipt SMS</div>
                        <div className="text-[10.5px] text-slate-500">Sends SMS confirmation to student and payer with receipt code and new balance.</div>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ncbaSettings.autoClearExamDebarment}
                        onChange={e => setNcbaSettings({ ...ncbaSettings, autoClearExamDebarment: e.target.checked, autoRecalculateBalance: e.target.checked })}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Auto-Unlock Examination Card on 100% Fee Settlement</div>
                        <div className="text-[10.5px] text-slate-500">Automatically lifts financial exam debarment when student net balance reaches zero.</div>
                      </div>
                    </label>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Save NCBA Gateway Configuration
                    </button>
                  </div>
                </form>
              </div>

              {/* Right 5 Cols: Live Pool Sync & Matcher Info */}
              <div className="lg:col-span-5 space-y-6">
                {/* Manual Sync Trigger Card */}
                <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-emerald-500/30 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-emerald-800/60">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                        <RefreshCw className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-black text-sm text-white">Live NCBA Pool Sync</h4>
                        <p className="text-[10.5px] text-emerald-200/80">Fetch latest deposits from NCBA API</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                      ONLINE
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="p-3 bg-slate-800/80 rounded-xl border border-emerald-500/20 space-y-1">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Last Synchronized:</div>
                      <div className="font-mono text-emerald-300 font-bold">{ncbaSettings.lastPooledAt || "Never (Ready to Sync)"}</div>
                    </div>

                    <button
                      type="button"
                      onClick={handleTriggerNcbaSync}
                      disabled={isPoolingNcba}
                      className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 font-black rounded-xl text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 ${isPoolingNcba ? "animate-spin" : ""}`} />
                      <span>{isPoolingNcba ? "Querying NCBA Bank API..." : "Trigger Live NCBA Bank Pool Now"}</span>
                    </button>

                    {ncbaPoolResult && (
                      <div className={`p-3.5 rounded-xl text-xs space-y-1.5 ${
                        ncbaPoolResult.success ? "bg-emerald-950/90 border border-emerald-500/40 text-emerald-200" : "bg-rose-950/90 border border-rose-500/40 text-rose-200"
                      }`}>
                        <div className="font-bold flex items-center gap-1.5">
                          {ncbaPoolResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                          <span>{ncbaPoolResult.message}</span>
                        </div>
                        {ncbaPoolResult.newProcessed !== undefined && (
                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-800/60 font-mono text-[10.5px]">
                            <div>Processed: <strong>{ncbaPoolResult.newProcessed}</strong></div>
                            <div>Credited: <strong className="text-emerald-300">{ncbaPoolResult.creditedCount || 0}</strong></div>
                            <div>Suspense: <strong className="text-amber-300">{ncbaPoolResult.suspenseCount || 0}</strong></div>
                            <div>Amount: <strong>KES {(ncbaPoolResult.totalAmountPooled || 0).toLocaleString()}</strong></div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Multi-Strategy Matcher Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
                  <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
                    <Sparkles className="w-4 h-4 text-emerald-600" /> Multi-Strategy Reference Parser
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    The automated parser evaluates incoming bank narratives using 3 intelligent matching strategies:
                  </p>
                  <div className="space-y-2 text-[11px] text-slate-700">
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-start gap-2">
                      <span className="font-bold text-emerald-700 shrink-0">1.</span>
                      <span><strong>Standard Format:</strong> Matches canonical tokens like <code>EITC/CG/106/025</code> or <code>EITC-DICT-107-025</code>.</span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-start gap-2">
                      <span className="font-bold text-emerald-700 shrink-0">2.</span>
                      <span><strong>Sequence Index:</strong> Detects 3-to-4 digit sequence patterns (e.g. <code>106/025</code>).</span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-start gap-2">
                      <span className="font-bold text-emerald-700 shrink-0">3.</span>
                      <span><strong>Fuzzy Depositor Match:</strong> Resolves against student directory when reference is missing.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 2: NCBA M-PESA STK PUSH PROMPT DISPATCHER */}
          {ncbaActiveSubtab === "STK_PUSH" && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-emerald-600" /> NCBA M-Pesa STK Push Handshake Terminal
                  </h3>
                  <p className="text-xs text-slate-500">Initiate live Lipa Na M-Pesa Online prompt notifications directly to student and parent handsets routed via NCBA Paybill {ncbaSettings.paybillNumber}.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-mono text-xs font-bold">
                    Paybill: {ncbaSettings.paybillNumber}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 font-mono text-xs font-bold">
                    A/C: {ncbaSettings.accountNumber}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Form Controls */}
                <div className="lg:col-span-7">
                  <form onSubmit={handleTriggerNcbaStkPush} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Target Scholar / Account *</label>
                      <select
                        value={ncbaStkStudentId}
                        onChange={e => setNcbaStkStudentId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:border-emerald-500"
                      >
                        {students.map(s => (
                          <option key={s.id} value={s.id}>
                            {s.fullName} ({s.admissionNo}) — Arrears: KES {(s.balance || 0).toLocaleString()}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Recipient Mobile Phone *</label>
                        <input
                          type="tel"
                          required
                          value={ncbaStkPhone}
                          onChange={e => setNcbaStkPhone(e.target.value)}
                          placeholder="0757478077"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                        <p className="text-[10px] text-slate-400 mt-1">Accepts 07..., 01..., 254..., or +254... formats.</p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Amount to Prompt (KES) *</label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={ncbaStkAmount}
                          onChange={e => setNcbaStkAmount(Number(e.target.value))}
                          placeholder="10000"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={ncbaStkStatus === "SENDING" || ncbaStkStatus === "AWAITING_PIN"}
                      className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 disabled:opacity-50 text-white font-black rounded-xl text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>
                        {ncbaStkStatus === "SENDING" ? "Initiating STK Push..." :
                         ncbaStkStatus === "AWAITING_PIN" ? `Waiting for Handset PIN (${ncbaStkCountdown}s)...` :
                         `Dispatch NCBA M-Pesa STK Prompt (KES ${ncbaStkAmount.toLocaleString()})`}
                      </span>
                    </button>
                  </form>
                </div>

                {/* Status & Preview Card */}
                <div className="lg:col-span-5">
                  <div className="bg-slate-900 rounded-2xl p-6 text-white border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Live Prompt Telemetry</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        ncbaStkStatus === "AWAITING_PIN" ? "bg-amber-500/20 text-amber-300 animate-pulse" :
                        ncbaStkStatus === "SUCCESS" ? "bg-emerald-500/20 text-emerald-300" :
                        ncbaStkStatus === "FAILED" ? "bg-rose-500/20 text-rose-300" :
                        "bg-slate-800 text-slate-400"
                      }`}>
                        {ncbaStkStatus}
                      </span>
                    </div>

                    {ncbaStkStatus === "IDLE" && (
                      <div className="py-8 text-center text-xs text-slate-400 space-y-2">
                        <Smartphone className="w-8 h-8 text-slate-600 mx-auto" />
                        <p>Fill out the scholar and amount details and click dispatch to test or trigger live payment prompt.</p>
                      </div>
                    )}

                    {ncbaStkStatus === "AWAITING_PIN" && (
                      <div className="py-4 text-center space-y-3">
                        <div className="w-12 h-12 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin mx-auto" />
                        <div>
                          <div className="text-sm font-black text-white">Handset Prompt Dispatched!</div>
                          <div className="text-xs text-emerald-300 font-mono mt-1">Prompted +{ncbaStkPhone} for KES {ncbaStkAmount.toLocaleString()}</div>
                          <div className="text-[11px] text-slate-400 mt-2">Enter M-Pesa PIN on phone. Countdown: <strong className="text-amber-400 font-mono">{ncbaStkCountdown}s</strong></div>
                        </div>
                      </div>
                    )}

                    {ncbaStkStatus === "SUCCESS" && (
                      <div className="p-4 bg-emerald-950/70 border border-emerald-500/50 rounded-xl space-y-2 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>M-Pesa Payment Authorized &amp; Pooled!</span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-300">
                          Receipt Number: <strong className="text-white">{ncbaStkReceipt}</strong>
                        </div>
                        <div className="text-[11px] text-emerald-200">
                          Credited to tuition account. Official receipt issued and balance updated live in database.
                        </div>
                      </div>
                    )}

                    {ncbaStkStatus === "FAILED" && (
                      <div className="p-4 bg-rose-950/70 border border-rose-500/50 rounded-xl space-y-2 text-xs text-rose-200">
                        <div className="flex items-center gap-1.5 font-bold text-rose-300">
                          <AlertCircle className="w-4 h-4" />
                          <span>STK Push Failed or Expired</span>
                        </div>
                        <p className="text-[11px]">{ncbaStkMessage || "Customer did not authorize PIN or network timed out."}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 3: DIRECT INWARD REMITTANCE SIMULATOR */}
          {ncbaActiveSubtab === "SIMULATE_DEPOSIT" && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-indigo-600" /> Inward Remittance, Pesalink &amp; Counter Deposit Feeder
                  </h3>
                  <p className="text-xs text-slate-500">Test or record direct RTGS transfers, Pesalink settlements, EFT county bursaries, and branch counter cash slips into NCBA A/C {ncbaSettings.accountNumber}.</p>
                </div>
              </div>

              <form onSubmit={handleSimulateNcbaDeposit} className="space-y-4 max-w-2xl">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target Scholar *</label>
                  <select
                    value={ncbaSimStudentId}
                    onChange={e => setNcbaSimStudentId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500"
                  >
                    {students.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.admissionNo}) — Outstanding: KES {(s.balance || 0).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Settlement Channel *</label>
                    <select
                      value={ncbaSimChannel}
                      onChange={e => setNcbaSimChannel(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500"
                    >
                      <option value="NCBA_PESALINK">NCBA PesaLink Instant Bank-to-Bank</option>
                      <option value="NCBA_RTGS">Central Bank RTGS Inward Transfer</option>
                      <option value="NCBA_EFT">EFT / County Government Bursary Remittance</option>
                      <option value="NCBA_BRANCH_CASH">NCBA Kericho Chai Plaza Counter Slip Deposit</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Remittance Amount (KES) *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={ncbaSimAmount}
                      onChange={e => setNcbaSimAmount(Number(e.target.value))}
                      placeholder="15000"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Depositor / Remitter Name</label>
                    <input
                      type="text"
                      value={ncbaSimPayerName}
                      onChange={e => setNcbaSimPayerName(e.target.value)}
                      placeholder="e.g. Kiprotich Koech Jonathan"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Bank Narration / Slip Details</label>
                    <input
                      type="text"
                      value={ncbaSimNarrative}
                      onChange={e => setNcbaSimNarrative(e.target.value)}
                      placeholder="FEES EITC/CG/106/025 DORCAS CHEPKIRUI"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs text-slate-900 focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSimulatingNcba}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSimulatingNcba ? "Processing Inward Bank Remittance..." : "Process Inward Remittance"}</span>
                </button>

                {ncbaSimStatus && (
                  <div className={`p-3.5 rounded-xl text-xs space-y-1 ${
                    ncbaSimStatus.success ? "bg-emerald-50 border border-emerald-200 text-emerald-900" : "bg-rose-50 border border-rose-200 text-rose-900"
                  }`}>
                    <div className="font-bold flex items-center gap-1.5">
                      {ncbaSimStatus.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
                      <span>{ncbaSimStatus.message}</span>
                    </div>
                    {ncbaSimStatus.receiptNo && (
                      <div className="font-mono font-bold text-emerald-800">
                        Official Fee Receipt Issued: {ncbaSimStatus.receiptNo}
                      </div>
                    )}
                  </div>
                )}
              </form>
            </div>
          )}

          {/* Pooled Bank Transactions Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-600" /> Pooled NCBA Bank Transactions Ledger
                </h4>
                <p className="text-xs text-slate-500">Live feed of pooled bank counter deposits, Pesalink, RTGS, and Paybill settlements.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Search Input */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ncbaSearchQuery}
                    onChange={e => setNcbaSearchQuery(e.target.value)}
                    placeholder="Search ref, student, adm..."
                    className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-emerald-500 w-44"
                  />
                </div>

                {/* Status Filter */}
                <select
                  value={ncbaStatusFilter}
                  onChange={e => setNcbaStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:bg-white"
                >
                  <option value="ALL">All Status</option>
                  <option value="RECONCILED">Reconciled</option>
                  <option value="SUSPENSE">Suspense</option>
                </select>

                {/* Channel Filter */}
                <select
                  value={ncbaChannelFilter}
                  onChange={e => setNcbaChannelFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:bg-white"
                >
                  <option value="ALL">All Channels</option>
                  <option value="NCBA_PESALINK">PesaLink</option>
                  <option value="NCBA_RTGS">RTGS</option>
                  <option value="NCBA_EFT">EFT</option>
                  <option value="NCBA_BRANCH_CASH">Branch Cash</option>
                  <option value="NCBA_PAYBILL_888880">Paybill 888880</option>
                </select>

                {/* Export CSV Button */}
                <button
                  type="button"
                  onClick={handleExportNcbaCsv}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-200"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>

                <span className="text-xs text-slate-500 font-bold ml-1">{filteredNcbaTransactions.length} of {ncbaTransactions.length} Records</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 font-bold uppercase text-[10px] border-b border-slate-200">
                    <th className="p-3">Bank Ref &amp; Channel</th>
                    <th className="p-3">Depositor &amp; Narrative</th>
                    <th className="p-3">Matched Student</th>
                    <th className="p-3 text-right">Amount (KES)</th>
                    <th className="p-3 text-center">Net Balance Adjustment</th>
                    <th className="p-3">Receipt Issued</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3">Value Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredNcbaTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        No NCBA transactions matching the filter. Click &apos;Trigger Live NCBA Bank Pool Now&apos; to query deposits.
                      </td>
                    </tr>
                  ) : (
                    filteredNcbaTransactions.map(tx => {
                      const channel = tx.paymentChannel || (tx as any).channel || "NCBA_PESALINK";
                      const depositor = tx.payerName || (tx as any).depositorName || "Depositor";
                      const studentName = tx.resolvedStudentName || (tx as any).studentName;
                      const admissionNo = tx.resolvedAdmissionNo || tx.extractedAdmissionNo || (tx as any).admissionNo;
                      const isReconciled = tx.status === "RECONCILED" || (tx as any).status === "PROCESSED_CREDITED";

                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3">
                            <div className="font-mono font-bold text-slate-900">{tx.bankReference}</div>
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase mt-0.5 ${
                              channel === "NCBA_PESALINK" ? "bg-purple-100 text-purple-800" :
                              channel === "NCBA_RTGS" ? "bg-blue-100 text-blue-800" :
                              channel === "NCBA_BRANCH_CASH" ? "bg-amber-100 text-amber-800" :
                              channel === "NCBA_PAYBILL_888880" ? "bg-emerald-100 text-emerald-800" :
                              "bg-slate-100 text-slate-800"
                            }`}>
                              {channel.replace("NCBA_", "")}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900">{depositor}</div>
                            <div className="text-[10.5px] text-slate-500 italic max-w-xs truncate" title={tx.narrative}>
                              &quot;{tx.narrative}&quot;
                            </div>
                          </td>
                          <td className="p-3">
                            {studentName ? (
                              <div>
                                <div className="font-bold text-slate-900">{studentName}</div>
                                <div className="font-mono text-emerald-700 text-[10.5px]">{admissionNo}</div>
                              </div>
                            ) : (
                              <span className="text-amber-600 font-bold italic text-[11px]">Unmatched (Suspense Vault)</span>
                            )}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900">
                            KES {Number(tx.amount).toLocaleString()}
                          </td>
                          <td className="p-3 text-center">
                            {tx.previousBalance !== undefined && tx.newBalance !== undefined ? (
                              <div className="font-mono text-[11px]">
                                <span className="text-rose-600 line-through">KES {tx.previousBalance.toLocaleString()}</span>
                                <span className="mx-1 text-slate-400">&rarr;</span>
                                <span className="font-bold text-emerald-700">KES {tx.newBalance.toLocaleString()}</span>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[10.5px]">—</span>
                            )}
                          </td>
                          <td className="p-3 font-mono text-emerald-800 font-bold text-[11px]">
                            {tx.receiptNumber || "—"}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isReconciled
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}>
                              {isReconciled ? "RECONCILED" : "SUSPENSE"}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-[10.5px] text-slate-500">
                            {tx.valueDate || (tx as any).processedAt}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB: SUSPENSE & WRONG ACCOUNT NUMBER CLEARING HOUSE (ADMIN-ONLY)
          ========================================================= */}
      {activeTab === "suspense" && (
        <div className="space-y-6 font-sans animate-fadeIn">
          {/* Top Security & Compliance Authorization Banner */}
          <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-indigo-950 rounded-2xl p-6 text-white shadow-xl border border-amber-500/30 relative overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 max-w-3xl">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-amber-500/30">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                    Admin-Only Clearing House &amp; Segregation of Duties
                  </span>
                  <span className="text-xs text-slate-300 font-mono">ISO 27001 / TVETA Financial Standard</span>
                </div>
                <h3 className="text-xl md:text-2xl font-black text-white flex items-center gap-2.5">
                  Wrong Account Number Reallocation Clearing House
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  When a parent or sponsor enters an invalid, misspelled, or obsolete Student Admission Account Number via M-Pesa Paybill {paymentSettings.paybillNumber} or Bank Wire, funds are automatically quarantined here. To eliminate fraud and guarantee audit integrity, <strong>ONLY authorized Administrators</strong> can reallocate suspense funds to a validated student ledger.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                <div className="px-4 py-3 bg-slate-900/80 border border-slate-700/80 rounded-xl text-left w-full sm:w-auto">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Active Authority Context</div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5 mt-0.5">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{activeAdmin.fullName}</span>
                  </div>
                  <div className="text-[10.5px] font-mono text-indigo-300 mt-0.5">
                    Role: <span className="font-bold text-amber-300">{activeAdmin.role}</span>
                  </div>
                </div>

                <div className={`px-4 py-3 rounded-xl border flex items-center gap-2 w-full sm:w-auto ${
                  isAdmin
                    ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                    : "bg-rose-950/60 border-rose-500/40 text-rose-300"
                }`}>
                  {isAdmin ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                  <div className="text-xs">
                    <div className="font-bold">{isAdmin ? "Admin Resolution Authorized" : "Read-Only Audit Mode"}</div>
                    <div className="text-[10px] opacity-80">{isAdmin ? "Full Reallocation Clearance" : "Admin Clearance Required to Reallocate"}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Financial & Operational KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-amber-200 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between text-amber-600 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Unresolved Suspense</span>
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="text-2xl font-black text-amber-950 font-mono">
                KES {totalUnresolvedAmount.toLocaleString()}
              </div>
              <div className="text-xs text-amber-700 font-medium mt-1">
                {unresolvedSuspenseCount} {unresolvedSuspenseCount === 1 ? "payment" : "payments"} requiring Admin resolution
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-emerald-200 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between text-emerald-600 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Resolved &amp; Credited</span>
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="text-2xl font-black text-emerald-950 font-mono">
                KES {totalResolvedAmount.toLocaleString()}
              </div>
              <div className="text-xs text-emerald-700 font-medium mt-1">
                {resolvedSuspenseCount} reallocations confirmed &amp; receipted
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-indigo-200 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between text-indigo-600 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Total Quarantined Inflow</span>
                <DollarSign className="w-5 h-5" />
              </div>
              <div className="text-2xl font-black text-indigo-950 font-mono">
                KES {(totalUnresolvedAmount + totalResolvedAmount).toLocaleString()}
              </div>
              <div className="text-xs text-indigo-700 font-medium mt-1">
                {suspensePayments.length} total wrong-account transactions
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-600 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Audit Security Protocol</span>
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="text-base font-bold text-slate-900 mt-1">
                Mandatory Reason &amp; SMS
              </div>
              <div className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Generates official receipt, updates balance &amp; logs admin timestamp.
              </div>
            </div>
          </div>

          {/* Suspense Ledger Controls & Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" /> Quarantined Suspense Payments Ledger
                </h3>
                <p className="text-xs text-slate-500">
                  Real-time list of all payments received with unmatched or misspelled account numbers.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={suspenseSearchQuery}
                    onChange={e => setSuspenseSearchQuery(e.target.value)}
                    placeholder="Search ref, payer, phone, typo account..."
                    className="bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:bg-white focus:border-indigo-500 w-64"
                  />
                </div>

                <select
                  value={suspenseStatusFilter}
                  onChange={e => setSuspenseStatusFilter(e.target.value as any)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="ALL">All Statuses ({suspensePayments.length})</option>
                  <option value="Unresolved">Pending Unresolved ({unresolvedSuspenseCount})</option>
                  <option value="Resolved">Resolved to Student ({resolvedSuspenseCount})</option>
                </select>

                <button
                  type="button"
                  onClick={() => setSuspensePayments(PaymentAndSmsService.getSuspensePayments())}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
                  title="Reload Suspense Ledger"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Suspense Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 font-bold uppercase text-[10px] border-b border-slate-200">
                    <th className="p-3">Txn Ref &amp; Method</th>
                    <th className="p-3">Payer Name &amp; Contact</th>
                    <th className="p-3">Wrong Account Entered</th>
                    <th className="p-3 font-mono">Amount (KES)</th>
                    <th className="p-3">Quarantined Date</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {suspensePayments
                    .filter(s => {
                      if (suspenseStatusFilter !== "ALL" && s.status !== suspenseStatusFilter) return false;
                      if (!suspenseSearchQuery.trim()) return true;
                      const q = suspenseSearchQuery.toLowerCase();
                      return (
                        s.transactionCode.toLowerCase().includes(q) ||
                        s.payerName.toLowerCase().includes(q) ||
                        s.phoneNumber.includes(q) ||
                        s.originalEnteredAccount.toLowerCase().includes(q) ||
                        (s.resolvedStudentName && s.resolvedStudentName.toLowerCase().includes(q))
                      );
                    })
                    .map(item => {
                      const isUnresolved = item.status === "Unresolved";
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3">
                            <div className="font-mono font-bold text-slate-900 text-[11.5px]">{item.transactionCode}</div>
                            <div className="text-[10px] text-slate-500 font-medium">Paybill {item.paybillNumber} • {item.paymentMethod}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900">{item.payerName}</div>
                            <div className="font-mono text-slate-500 text-[10.5px]">{item.phoneNumber}</div>
                          </td>
                          <td className="p-3">
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-mono text-[11px] font-bold">
                              <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" />
                              <span>{item.originalEnteredAccount}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">{item.suspenseReason}</div>
                          </td>
                          <td className="p-3 font-mono font-extrabold text-slate-900 text-sm">
                            KES {Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                            {formatDate(item.timestamp)}
                          </td>
                          <td className="p-3 text-center">
                            {isUnresolved ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase tracking-wide border border-amber-200">
                                <AlertTriangle className="w-3 h-3 text-amber-600" />
                                <span>Unresolved</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold uppercase tracking-wide border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Resolved</span>
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            {isUnresolved ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setResolvingSuspenseItem(item);
                                  setResolutionStudentId("");
                                  setResolutionNotes(`Parent confirmed transaction ${item.transactionCode} was intended for student fee settlement.`);
                                  setResolutionResult(null);
                                }}
                                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-bold rounded-xl text-xs shadow-xs transition flex items-center gap-1.5 ml-auto cursor-pointer"
                              >
                                <Zap className="w-3.5 h-3.5 text-amber-200" />
                                <span>Resolve to Student</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setViewingAuditSuspenseItem(item)}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 font-bold rounded-xl text-xs border border-slate-200 transition flex items-center gap-1.5 ml-auto cursor-pointer"
                              >
                                <History className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Audit Details</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>

              {suspensePayments.length === 0 && (
                <div className="text-center py-12 text-slate-400 text-xs">
                  No quarantined suspense payments recorded.
                </div>
              )}
            </div>
          </div>

          {/* =========================================================
              MODAL 1: RESOLVE WRONG ACCOUNT PAYMENT (ADMIN ONLY)
              ========================================================= */}
          {resolvingSuspenseItem && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fadeIn">
              <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-scaleUp">
                {/* Modal Header */}
                <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-indigo-900 p-5 text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                      <ShieldAlert className="w-5 h-5 text-amber-200" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-white flex items-center gap-2">
                        Admin Resolution: Reallocate Suspense Payment
                      </h4>
                      <p className="text-xs text-amber-200">
                        Ref: <span className="font-mono font-bold text-white">{resolvingSuspenseItem.transactionCode}</span> • KES {Number(resolvingSuspenseItem.amount).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResolvingSuspenseItem(null);
                      setResolutionResult(null);
                    }}
                    className="p-2 hover:bg-white/20 rounded-xl transition text-white/80 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-5 text-xs">
                  {/* Quarantined Item Summary Box */}
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
                    <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Original Payment Details (Quarantined)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-800">
                      <div>
                        <div className="text-[10px] text-slate-500">M-Pesa Ref</div>
                        <div className="font-mono font-bold">{resolvingSuspenseItem.transactionCode}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Quarantined Amount</div>
                        <div className="font-mono font-black text-amber-900">KES {Number(resolvingSuspenseItem.amount).toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Wrong Account Entered</div>
                        <div className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 inline-block">
                          {resolvingSuspenseItem.originalEnteredAccount}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Payer Mobile</div>
                        <div className="font-mono">{resolvingSuspenseItem.phoneNumber}</div>
                      </div>
                    </div>
                  </div>

                  {/* Target Student Search & Selection */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-800">
                      Step 1: Select Verified Target Student to Credit *
                    </label>
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={resolutionSearchQuery}
                        onChange={e => setResolutionSearchQuery(e.target.value)}
                        placeholder="Search student by Name or Admission Number..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>

                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 divide-y divide-slate-100 border border-slate-200 rounded-xl p-2 bg-slate-50/50">
                      {students
                        .filter(s => {
                          if (!resolutionSearchQuery.trim()) return true;
                          const q = resolutionSearchQuery.toLowerCase();
                          return s.fullName.toLowerCase().includes(q) || s.admissionNo.toLowerCase().includes(q);
                        })
                        .slice(0, 15)
                        .map(s => {
                          const isSelected = resolutionStudentId === s.id;
                          return (
                            <div
                              key={s.id}
                              onClick={() => setResolutionStudentId(s.id)}
                              className={`p-2 rounded-lg flex items-center justify-between cursor-pointer transition ${
                                isSelected
                                  ? "bg-indigo-600 text-white font-bold"
                                  : "bg-white hover:bg-slate-100 text-slate-800"
                              }`}
                            >
                              <div>
                                <div className="text-xs font-bold">{s.fullName}</div>
                                <div className={`text-[10.5px] font-mono ${isSelected ? "text-indigo-200" : "text-slate-500"}`}>
                                  {s.admissionNo} • {s.classId}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className={`text-[11px] font-mono font-extrabold ${isSelected ? "text-emerald-200" : "text-amber-700"}`}>
                                  Bal: KES {(s.balance || 0).toLocaleString()}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Live Impact Preview if Student Selected */}
                  {resolutionStudentId && (() => {
                    const selectedStudent = students.find(s => s.id === resolutionStudentId);
                    if (!selectedStudent) return null;
                    const curBal = Number(selectedStudent.balance) || 0;
                    const amount = Number(resolvingSuspenseItem.amount) || 0;
                    const newBal = Math.max(0, curBal - amount);

                    return (
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 animate-fadeIn">
                        <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Financial Impact Calculation (Preview)
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="bg-white p-2 rounded-xl border border-emerald-100">
                            <div className="text-[10px] text-slate-500">Current Balance</div>
                            <div className="font-mono font-bold text-slate-800">KES {curBal.toLocaleString()}</div>
                          </div>
                          <div className="bg-white p-2 rounded-xl border border-emerald-100">
                            <div className="text-[10px] text-emerald-600 font-bold">Suspense Credit</div>
                            <div className="font-mono font-black text-emerald-600">- KES {amount.toLocaleString()}</div>
                          </div>
                          <div className="bg-white p-2 rounded-xl border border-emerald-100">
                            <div className="text-[10px] text-indigo-600 font-bold">New Balance</div>
                            <div className="font-mono font-black text-indigo-900">KES {newBal.toLocaleString()}</div>
                          </div>
                        </div>
                        <div className="text-[10.5px] text-emerald-800 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Generates official sequential receipt &bull; Offsets fee bills &bull; Sends confirmation SMS to student</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Mandatory Audit Justification Notes */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-800">
                      Step 2: Mandatory Audit Justification &amp; Resolution Notes *
                    </label>
                    <textarea
                      rows={3}
                      value={resolutionNotes}
                      onChange={e => setResolutionNotes(e.target.value)}
                      placeholder="e.g. Parent confirmed via phone call that SDK829104KL was intended for Kelvin Kuria Kamau who typed '0999' instead of '0241'..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Admin Authority Confirmation Box */}
                  <div className="p-3 rounded-xl bg-slate-900 text-slate-200 flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span>Authorizing Officer: <strong>{activeAdmin.fullName}</strong> ({activeAdmin.role})</span>
                    </div>
                    <span className="font-mono text-[10px] text-amber-300">ADMIN CLEARANCE</span>
                  </div>

                  {/* Result Feedback */}
                  {resolutionResult && (
                    <div className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 animate-fadeIn ${
                      resolutionResult.success
                        ? "bg-emerald-950/70 border-emerald-500/40 text-emerald-200"
                        : "bg-rose-950/70 border-rose-500/40 text-rose-200"
                    }`}>
                      {resolutionResult.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                      <span>{resolutionResult.message}</span>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setResolvingSuspenseItem(null);
                        setResolutionResult(null);
                      }}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleExecuteSuspenseResolution}
                      disabled={isSubmittingResolution || !resolutionStudentId || !resolutionNotes.trim() || !isAdmin}
                      className={`px-6 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                        isSubmittingResolution || !resolutionStudentId || !resolutionNotes.trim() || !isAdmin
                          ? "bg-slate-300 text-slate-600 cursor-not-allowed border border-slate-400"
                          : "bg-gradient-to-r from-amber-600 to-indigo-600 hover:from-amber-700 hover:to-indigo-700 text-white active:scale-95 shadow-indigo-500/25"
                      }`}
                    >
                      <Check className={`w-4 h-4 ${isSubmittingResolution ? "animate-spin" : ""}`} />
                      {isSubmittingResolution ? "Authorizing Reallocation..." : "Authorize & Credit to Student"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              MODAL 2: VIEW SUSPENSE AUDIT TRAIL
              ========================================================= */}
          {viewingAuditSuspenseItem && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fadeIn">
              <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-scaleUp">
                <div className="bg-slate-900 p-5 text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-white">Suspense Resolution Audit Record</h4>
                      <p className="text-xs text-slate-400 font-mono">Ref: {viewingAuditSuspenseItem.transactionCode}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingAuditSuspenseItem(null)}
                    className="p-2 hover:bg-slate-800 rounded-xl transition text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-4 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[10px] text-slate-500">M-Pesa Txn Code</div>
                        <div className="font-mono font-bold text-slate-900">{viewingAuditSuspenseItem.transactionCode}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Reallocated Amount</div>
                        <div className="font-mono font-black text-emerald-700 text-sm">
                          KES {Number(viewingAuditSuspenseItem.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Original Wrong Account</div>
                        <div className="font-mono font-bold text-rose-700">{viewingAuditSuspenseItem.originalEnteredAccount}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Payer Contact</div>
                        <div className="font-mono text-slate-800">{viewingAuditSuspenseItem.phoneNumber} ({viewingAuditSuspenseItem.payerName})</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                    <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Resolution &amp; Reallocation Ledger Entry
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[10px] text-slate-500">Credited Student</div>
                        <div className="font-bold text-slate-900">{viewingAuditSuspenseItem.resolvedStudentName || "Verified Student"}</div>
                        <div className="font-mono text-[10.5px] text-indigo-700">{viewingAuditSuspenseItem.resolvedStudentAdmissionNo}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Official Receipt Issued</div>
                        <div className="font-mono font-bold text-emerald-800">{viewingAuditSuspenseItem.resolvedReceiptId || "REC-2026-SUSP"}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Resolving Administrator</div>
                        <div className="font-bold text-slate-900">{viewingAuditSuspenseItem.resolvedByAdminName || "System Admin"}</div>
                        <div className="text-[10.5px] text-slate-500">{viewingAuditSuspenseItem.resolvedByAdminRole}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Resolution Timestamp</div>
                        <div className="font-mono text-[10.5px] text-slate-700">{viewingAuditSuspenseItem.resolvedAt}</div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-emerald-200">
                      <div className="text-[10px] text-slate-500 font-bold mb-0.5">Audit Justification Notes:</div>
                      <div className="text-[11px] text-slate-800 italic bg-white p-2.5 rounded-xl border border-emerald-100">
                        &quot;{viewingAuditSuspenseItem.resolutionNotes || "Reallocated by authorized finance controller after verification."}&quot;
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    {(() => {
                      const matchedStudent = students.find(s => s.id === viewingAuditSuspenseItem.resolvedStudentId || s.admissionNo === viewingAuditSuspenseItem.resolvedStudentAdmissionNo);
                      if (!matchedStudent) return <div />;
                      const mockReceipt: FeeReceipt = {
                        id: viewingAuditSuspenseItem.resolvedReceiptId || viewingAuditSuspenseItem.receiptNumber || "REC-2026-SUSP",
                        billId: `BILL-${matchedStudent.id}`,
                        studentId: matchedStudent.id,
                        amountPaid: viewingAuditSuspenseItem.amount,
                        paymentMethod: viewingAuditSuspenseItem.paymentMethod || "M-Pesa Paybill",
                        date: viewingAuditSuspenseItem.resolvedAt ? viewingAuditSuspenseItem.resolvedAt.split(" ")[0] : new Date().toISOString().split("T")[0],
                        receivedBy: viewingAuditSuspenseItem.resolvedByAdminName || "Administrator",
                        referenceNo: viewingAuditSuspenseItem.transactionCode,
                        notes: `Reallocated from Suspense. Original Account: ${viewingAuditSuspenseItem.originalEnteredAccount}`,
                        paymentReason: "Tuition Fees (Suspense Reallocation)"
                      };

                      return (
                        <div className="flex flex-wrap gap-2 items-center">
                          <button
                            type="button"
                            onClick={() => {
                              generateOfficialReceiptPDF({
                                receipt: mockReceipt,
                                student: matchedStudent,
                                feeBills,
                                paperSize: "a4",
                                payerName: viewingAuditSuspenseItem.payerName,
                                payerPhone: viewingAuditSuspenseItem.phoneNumber || viewingAuditSuspenseItem.payerPhone,
                                paymentChannel: `M-Pesa Paybill ${viewingAuditSuspenseItem.paybillNumber}`,
                                accountNo: viewingAuditSuspenseItem.resolvedStudentAdmissionNo || matchedStudent.admissionNo,
                                paybill: viewingAuditSuspenseItem.paybillNumber,
                                newBalance: matchedStudent.balance,
                                cashierName: viewingAuditSuspenseItem.resolvedByAdminName || "Administrator",
                                cashierRole: viewingAuditSuspenseItem.resolvedByAdminRole || "Finance Controller"
                              }, true);
                            }}
                            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Download PDF</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              printOfficial80mmReceipt({
                                receipt: mockReceipt,
                                student: matchedStudent,
                                feeBills,
                                paperSize: "80mm",
                                payerName: viewingAuditSuspenseItem.payerName,
                                payerPhone: viewingAuditSuspenseItem.phoneNumber || viewingAuditSuspenseItem.payerPhone,
                                paymentChannel: `M-Pesa Paybill ${viewingAuditSuspenseItem.paybillNumber}`,
                                accountNo: viewingAuditSuspenseItem.resolvedStudentAdmissionNo || matchedStudent.admissionNo,
                                paybill: viewingAuditSuspenseItem.paybillNumber,
                                newBalance: matchedStudent.balance,
                                cashierName: viewingAuditSuspenseItem.resolvedByAdminName || "Administrator",
                                cashierRole: viewingAuditSuspenseItem.resolvedByAdminRole || "Finance Controller"
                              });
                            }}
                            title="Print 80mm POS Thermal Slip"
                            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Printer className="w-3.5 h-3.5 text-emerald-200" />
                            <span>80mm POS Slip</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              printOfficialReceipt({
                                receipt: mockReceipt,
                                student: matchedStudent,
                                feeBills,
                                paperSize: "a4",
                                payerName: viewingAuditSuspenseItem.payerName,
                                payerPhone: viewingAuditSuspenseItem.phoneNumber || viewingAuditSuspenseItem.payerPhone,
                                paymentChannel: `M-Pesa Paybill ${viewingAuditSuspenseItem.paybillNumber}`,
                                accountNo: viewingAuditSuspenseItem.resolvedStudentAdmissionNo || matchedStudent.admissionNo,
                                paybill: viewingAuditSuspenseItem.paybillNumber,
                                newBalance: matchedStudent.balance,
                                cashierName: viewingAuditSuspenseItem.resolvedByAdminName || "Administrator",
                                cashierRole: viewingAuditSuspenseItem.resolvedByAdminRole || "Finance Controller"
                              });
                            }}
                            title="Print Standard A4 / A5 Receipt"
                            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer border border-slate-300"
                          >
                            <Printer className="w-3.5 h-3.5 text-slate-600" />
                            <span>A4 Print</span>
                          </button>
                        </div>
                      );
                    })()}

                    <button
                      type="button"
                      onClick={() => setViewingAuditSuspenseItem(null)}
                      className="px-5 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs hover:bg-slate-800 transition cursor-pointer"
                    >
                      Close Audit View
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 4: BULK SMS GATEWAY PROVIDER & DISPATCHER
          ========================================================= */}
      {activeTab === "sms" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: SMS Gateway Setup (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <form onSubmit={handleSaveSmsSettings} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 font-sans">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-indigo-600" /> Bulk SMS Gateway Provider Setup
                  </h3>
                  <p className="text-xs text-slate-500">Configure institutional SMS API keys, custom alphanumeric Sender ID, and automated triggers.</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="px-3 py-1 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                    <span>Balance:</span>
                    <span className="font-mono text-indigo-700 font-extrabold">{smsSettings.smsBalance.toLocaleString()} Units</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSyncCarrierBalance}
                    disabled={isFetchingCarrierBalance}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                    title="Connect to telecom carrier API and pull live remaining units for Eastport"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isFetchingCarrierBalance ? "animate-spin" : ""}`} />
                    <span>{isFetchingCarrierBalance ? "Syncing..." : "Sync Live Units"}</span>
                  </button>
                  <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold" title="Rate strictly set to KES 0.80 per SMS unit following telecommunication character rules">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>Rate: KES 0.80 / SMS</span>
                  </div>
                </div>
              </div>

              {carrierBalanceStatus && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 font-medium flex items-center gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{carrierBalanceStatus}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">SMS Gateway Provider *</label>
                  <select
                    value={smsSettings.provider}
                    onChange={e => {
                      const newProv = e.target.value as any;
                      const updated = { ...smsSettings, provider: newProv };
                      if (newProv === "OnfonMedia") {
                        updated.senderId = smsSettings.senderId || "EASTPORTINT";
                        updated.endpointUrl = "https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS";
                      }
                      setSmsSettings(updated);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-500"
                  >
                    <option value="OnfonMedia">Onfon Media Bulk SMS Gateway (Kenya / Safaricom SMPP)</option>
                    <option value="AfricasTalking">Africa&apos;s Talking API (Kenya / Pan-Africa)</option>
                    <option value="AdvantaAfrica">Advanta Africa Bulk SMS</option>
                    <option value="SafaricomBulk">Safaricom Direct Bulk SMS</option>
                    <option value="CelcomAfrica">Celcom Africa SMS Gateway</option>
                    <option value="Twilio">Twilio Global Messaging</option>
                    <option value="CustomHttp">Custom HTTP Gateway Endpoint</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Alphanumeric Sender ID *</label>
                  <input
                    type="text"
                    required
                    maxLength={11}
                    value={smsSettings.senderId}
                    onChange={e => setSmsSettings({ ...smsSettings, senderId: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-sm font-bold text-indigo-700 focus:bg-white focus:border-indigo-500"
                    placeholder="e.g. EASTPORTINT"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">11-character approved telecom Sender ID (e.g. EASTPORTINT).</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {smsSettings.provider === "OnfonMedia" ? "Onfon Client ID / Username *" : "API Username / Account ID *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={smsSettings.username}
                    onChange={e => setSmsSettings({ ...smsSettings, username: e.target.value, clientId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold text-slate-800"
                    placeholder={smsSettings.provider === "OnfonMedia" ? "e.g. ONFON_EITC_01" : "e.g. EASTPORTINT"}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {smsSettings.provider === "OnfonMedia" ? "Onfon API Key / Access Key *" : "API Key / Secret Token *"}
                  </label>
                  <input
                    type="password"
                    required
                    value={smsSettings.apiKey}
                    onChange={e => setSmsSettings({ ...smsSettings, apiKey: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Gateway Endpoint URL</label>
                <input
                  type="text"
                  value={smsSettings.endpointUrl || ""}
                  onChange={e => setSmsSettings({ ...smsSettings, endpointUrl: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono text-slate-800"
                  placeholder="https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS"
                />
              </div>

              <div className="pt-3 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Save Bulk SMS Configuration
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Live SMS Dispatcher & Mock Phone Preview (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                    <Send className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Instant SMS Dispatcher</h3>
                    <p className="text-[11px] text-slate-400">Test gateway delivery in real-time</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-mono font-bold">
                  {smsSettings.senderId}
                </span>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Recipient Mobile Phone</label>
                  <input
                    type="text"
                    value={testSmsPhone}
                    onChange={e => setTestSmsPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono font-bold focus:bg-white focus:border-indigo-500"
                    placeholder="+254 7XX XXX XXX"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Recipient Name</label>
                  <input
                    type="text"
                    value={testSmsName}
                    onChange={e => setTestSmsName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-bold focus:bg-white focus:border-indigo-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 font-bold">Message Content</label>
                    <span className="text-[11px] font-mono text-slate-500 font-semibold">{PaymentAndSmsService.calculateSmsUnits(testSmsMessage, smsSettings.smsCostPerUnit || 0.80).summary}</span>
                  </div>
                  <textarea
                    rows={4}
                    value={testSmsMessage}
                    onChange={e => setTestSmsMessage(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 text-xs focus:bg-white focus:border-indigo-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSendTestSms}
                  disabled={testSmsSending}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className={`w-4 h-4 ${testSmsSending ? "animate-spin" : ""}`} />
                  {testSmsSending ? "Dispatching via Gateway..." : "Send Live Test SMS"}
                </button>
              </div>

              {testSmsResult && (
                <div className={`p-4 rounded-xl text-xs space-y-2.5 border ${
                  testSmsSuccess
                    ? "bg-emerald-50/90 border-emerald-300 text-emerald-950"
                    : "bg-amber-50/90 border-amber-300 text-amber-950"
                }`}>
                  <div className="flex items-start gap-2.5">
                    {testSmsSuccess ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <div className="font-bold text-xs">{testSmsResult}</div>
                      {!testSmsSuccess && (
                        <p className="text-[11px] text-amber-800 mt-1">
                          Tip: Ensure your Provider API key, Client ID/Username, and approved Alphanumeric Sender ID match your carrier account portal.
                        </p>
                      )}
                    </div>
                  </div>

                  {testSmsRawResponse && (
                    <details className="mt-2 text-[11px] bg-white/90 p-2.5 rounded-lg border border-slate-200">
                      <summary className="cursor-pointer font-bold text-slate-700 hover:text-slate-900 select-none">
                        Inspect Raw Carrier Handshake Response
                      </summary>
                      <pre className="mt-2 p-2.5 bg-slate-900 text-emerald-400 font-mono text-[10.5px] rounded-lg overflow-x-auto leading-relaxed">
                        {typeof testSmsRawResponse === "object"
                          ? JSON.stringify(testSmsRawResponse, null, 2)
                          : String(testSmsRawResponse)}
                      </pre>
                    </details>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 5: PAYMENT & SMS AUDIT LOGS
          ========================================================= */}
      {activeTab === "logs" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" /> SMS Delivery &amp; Paybill Audit Logs
                </h3>
                <p className="text-xs text-slate-500">Chronological history of automated payment confirmations, fee reminders, and general broadcast deliveries.</p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={logFilterCategory}
                  onChange={e => setLogFilterCategory(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="ALL">All Event Categories ({smsLogs.length})</option>
                  <option value="Payment Receipt">Payment Receipt</option>
                  <option value="Fee Reminder">Fee Reminder</option>
                  <option value="Admission">Admission Welcome</option>
                  <option value="Exam Clearance">Exam Clearance</option>
                  <option value="Gate Biometric">Gate Clocking</option>
                  <option value="General Broadcast">General Broadcast</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 font-bold uppercase text-[10px] border-b border-slate-200">
                    <th className="p-3">Log ID</th>
                    <th className="p-3">Recipient &amp; Phone</th>
                    <th className="p-3">Message Type</th>
                    <th className="p-3">Reference / Code</th>
                    <th className="p-3 text-center">Delivery Status</th>
                    <th className="p-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {smsLogs
                    .filter(l => logFilterCategory === "ALL" || l.category === logFilterCategory)
                    .map(log => (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 font-mono text-slate-500 text-[11px] font-bold">{log.id}</td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{log.recipientName}</div>
                          <div className="font-mono text-slate-500 text-[10.5px]">{log.recipientPhone}</div>
                        </td>
                        <td className="p-3">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide inline-flex items-center gap-1.5 ${
                            log.category === "Payment Receipt"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : log.category === "Fee Reminder"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : log.category === "Admission"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : log.category === "Exam Clearance"
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : log.category === "Academic Results"
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                              : log.category === "Gate Biometric"
                              ? "bg-cyan-50 text-cyan-700 border border-cyan-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}>
                            {log.category}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-slate-600 text-[11px] font-medium">
                          {log.referenceNo || "AUTOSMS-EITC"}
                        </td>
                        <td className="p-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>{log.status}</span>
                          </span>
                        </td>
                        <td className="p-3 text-slate-400 font-mono text-[10.5px]">{formatDate(log.timestamp)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
