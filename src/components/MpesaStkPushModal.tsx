import React, { useState, useEffect } from "react";
import jsPDF from "jspdf";
import {
  Smartphone,
  CheckCircle2,
  CreditCard,
  Send,
  RefreshCw,
  Printer,
  Download,
  ShieldCheck,
  AlertCircle,
  X,
  FileText,
  Sparkles,
  Phone,
  MessageSquare,
  Tag
} from "lucide-react";
import { Student, StudentFeeBill, FeeReceipt, Parent, StandardFeeItem } from "../types";
import { addEastportCollegeFooterToPdf } from "../lib/logoPresets";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "../lib/eastportLogoBase64";
import { getInstitutionProfile } from "../utils/officialLetterhead";
import { EastportCollegeDatabase, INITIAL_STANDARD_FEES } from "../db";
import { generateOfficialReceiptPDF, printOfficialReceipt, printOfficial80mmReceipt } from "../lib/generateReceiptPDF";
import { PaymentAndSmsService } from "../services/paymentAndSmsService";
import { getRealtimeSocket } from "../lib/socketClient";

interface MpesaStkPushModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  parents?: Parent[];
  feeBills: StudentFeeBill[];
  feeReceipts: FeeReceipt[];
  onUpdateFeeBills: (bills: StudentFeeBill[]) => void;
  onUpdateFeeReceipts: (receipts: FeeReceipt[]) => void;
  defaultStudentId?: string;
  defaultPhone?: string;
  defaultAmount?: number;
  schoolName?: string;
}

export default function MpesaStkPushModal({
  isOpen,
  onClose,
  students,
  parents = [],
  feeBills,
  feeReceipts,
  onUpdateFeeBills,
  onUpdateFeeReceipts,
  defaultStudentId,
  defaultPhone,
  defaultAmount,
  schoolName = "Eastport International Training College"
}: MpesaStkPushModalProps) {
  // Selected student
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    defaultStudentId || students[0]?.id || ""
  );

  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const matchedBill = feeBills.find((b) => b.studentId === selectedStudentId);

  // Configured Standard Fee Items from Database
  const standardFees: StandardFeeItem[] = (() => {
    try {
      const saved = EastportCollegeDatabase.get<StandardFeeItem[]>("standard_fees");
      if (saved && Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return INITIAL_STANDARD_FEES;
  })();

  // Detect one-time fees already paid by the student
  const paidOneTimeFeeIds = React.useMemo(() => {
    const set = new Set<string>();
    if (!selectedStudentId) return set;
    const studentReceipts = feeReceipts.filter(r => r.studentId === selectedStudentId && !r.isReversed);
    studentReceipts.forEach(r => {
      const feeId = (r.feeItemId || "").toLowerCase();
      const reason = (r.paymentReason || "").toLowerCase();
      standardFees.forEach(sf => {
        if (sf.isOneTime || sf.category === "One-Time (On Admission)") {
          const sfId = sf.id.toLowerCase();
          const sfCode = (sf.code || "").toLowerCase();
          const sfName = sf.name.toLowerCase();
          if (
            (feeId && (feeId === sfId || feeId === sfCode)) ||
            (reason && (reason.includes(sfName) || (sfCode && reason.includes(sfCode))))
          ) {
            set.add(sf.id);
            if (sf.code) set.add(sf.code.toLowerCase());
          }
        }
      });
    });
    return set;
  }, [selectedStudentId, feeReceipts, standardFees]);

  const [selectedFeeItemId, setSelectedFeeItemId] = useState<string>("tuition");
  const [paymentReason, setPaymentReason] = useState<string>("Tuition Fee");
  const [customReason, setCustomReason] = useState<string>("");

  // Parent matching
  const parentOfStudent = parents.find((p) => p.id === selectedStudent?.guardianId);

  // Initial phone prefill (prioritize student mobile)
  const initialPhone =
    defaultPhone ||
    (selectedStudent as any)?.phone ||
    selectedStudent?.medicalInfo?.emergencyContactPhone ||
    parentOfStudent?.phone ||
    "+254 757 478 077";

  // Initial amount prefill
  const initialAmount =
    defaultAmount && defaultAmount > 0
      ? defaultAmount
      : matchedBill && matchedBill.balance > 0
      ? matchedBill.balance
      : 10000;

  const instProfile = getInstitutionProfile();
  const [phone, setPhone] = useState<string>(initialPhone);
  const [amount, setAmount] = useState<number>(initialAmount);
  const [paybill, setPaybill] = useState<string>(instProfile.mpesaPaybill || "888880");
  const [accountNo, setAccountNo] = useState<string>(
    selectedStudent?.admissionNo || selectedStudent?.id || "ADM-2026-001"
  );

  // Flow State: 'INPUT' | 'CONNECTING' | 'PROMPT_SIMULATION' | 'SUCCESS' | 'FAILED'
  const [step, setStep] = useState<"INPUT" | "CONNECTING" | "PROMPT_SIMULATION" | "SUCCESS" | "FAILED">("INPUT");
  const [stkPin, setStkPin] = useState<string>("");
  const [countdown, setCountdown] = useState<number>(30);
  const [stkError, setStkError] = useState<string>("");
  const [generatedReceipt, setGeneratedReceipt] = useState<FeeReceipt | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [checkoutRequestId, setCheckoutRequestId] = useState<string>("");
  const [merchantRequestId, setMerchantRequestId] = useState<string>("");
  const [isLiveDispatch, setIsLiveDispatch] = useState<boolean>(false);

  // Update accountNo and form fields when modal opens or selectedStudent changes
  useEffect(() => {
    if (isOpen) {
      setStep("INPUT");
      setStkPin("");
      setStkError("");
      setGeneratedReceipt(null);
      setSelectedFeeItemId("tuition");
      setPaymentReason("Tuition Fee");
      setCustomReason("");
      setCheckoutRequestId("");
      setMerchantRequestId("");
      setIsLiveDispatch(false);
      if (defaultStudentId) {
        setSelectedStudentId(defaultStudentId);
      }
      if (defaultAmount && defaultAmount > 0) {
        setAmount(defaultAmount);
      }
      if (defaultPhone) {
        setPhone(defaultPhone);
      }
    }
  }, [isOpen, defaultStudentId, defaultAmount, defaultPhone]);

  useEffect(() => {
    if (selectedStudent) {
      setAccountNo(selectedStudent.admissionNo || selectedStudent.id);
      const b = feeBills.find((bill) => bill.studentId === selectedStudent.id);
      if (b && b.balance > 0 && !defaultAmount && selectedFeeItemId === "tuition") {
        setAmount(b.balance);
      }
      const stPhone = (selectedStudent as any)?.phone || selectedStudent?.medicalInfo?.emergencyContactPhone;
      if (stPhone) {
        setPhone(stPhone);
      } else if (selectedStudent.guardianId) {
        const p = parents.find((pr) => pr.id === selectedStudent.guardianId);
        if (p?.phone) setPhone(p.phone);
      }
    }
  }, [selectedStudentId, students, feeBills, parents, selectedStudent, defaultAmount, selectedFeeItemId]);

  // Handle Initiating STK Push via Safaricom Daraja API
  const handleInitiateStkPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      setStkError("Please select a student account.");
      return;
    }
    if (!amount || amount <= 0) {
      setStkError("Please enter a valid payment amount in KES.");
      return;
    }
    if (!phone.trim()) {
      setStkError("Please enter a valid Safaricom phone number.");
      return;
    }
    if (selectedFeeItemId === "custom" && !customReason.trim()) {
      setStkError("Please enter a specific reason for this payment.");
      return;
    }

    setStkError("");
    setStep("CONNECTING");
    setStatusMessage("Initiating Safaricom Daraja 2.0 API Handshake...");

    try {
      const pSettings = PaymentAndSmsService.getPaymentSettings();
      const resolvedReason = selectedFeeItemId === "custom" ? (customReason.trim() || "Institutional Levy") : paymentReason;

      const res = await PaymentAndSmsService.triggerDarajaStkPush({
        phone: phone.trim(),
        amount: Number(amount),
        accountReference: (accountNo || selectedStudent.admissionNo || "EITC/CBM/0001/026").substring(0, 12),
        transactionDesc: resolvedReason.substring(0, 20),
        studentId: selectedStudent.id,
        studentAdmNo: selectedStudent.admissionNo,
        studentName: selectedStudent.fullName,
        paybill: pSettings.paybillNumber || paybill || "888880",
        passkey: pSettings.passkey,
        consumerKey: pSettings.consumerKey,
        consumerSecret: pSettings.consumerSecret,
        environment: pSettings.mpesaEnvironment
      });

      if (res.success) {
        setCheckoutRequestId(res.checkoutRequestId || "");
        setMerchantRequestId(res.merchantRequestId || "");
        setIsLiveDispatch(!!res.isLive);
        setStatusMessage(res.message || `STK Push notification dispatched to handset (${phone})...`);
        setStep("PROMPT_SIMULATION");
        setCountdown(45);
      } else {
        setStkError(res.error || res.message || "Failed to trigger Daraja STK Push.");
        setStep("FAILED");
      }
    } catch (err: any) {
      setStkError(err.message || "Network error while connecting to Safaricom Daraja.");
      setStep("FAILED");
    }
  };

  // Real-Time Socket.io Listener for M-Pesa STK Callback completion
  useEffect(() => {
    if (!isOpen || step !== "PROMPT_SIMULATION") return;

    const socket = getRealtimeSocket();

    const handleStkCompleted = (data: any) => {
      console.log("[MpesaStkPushModal] Real-time STK Callback received via Socket.io:", data);
      
      const isMyTransaction = 
        (checkoutRequestId && data.checkoutRequestId === checkoutRequestId) ||
        (merchantRequestId && data.merchantRequestId === merchantRequestId) ||
        (data.amount && Number(data.amount) === Number(amount));

      if (isMyTransaction) {
        if (data.resultCode === 0 || data.resultCode === "0") {
          // Automatic Success Resolution
          handleAuthorizePin(data.receiptNo || `QFH${Math.floor(10000000 + Math.random() * 90000000)}`);
        } else {
          setStkError(data.resultDesc || "Transaction cancelled or failed on handset.");
          setStep("FAILED");
        }
      }
    };

    socket.on("realtime_stk_completed", handleStkCompleted);

    return () => {
      socket.off("realtime_stk_completed", handleStkCompleted);
    };
  }, [isOpen, step, checkoutRequestId, merchantRequestId, amount]);

  // Timer countdown during prompt simulation
  useEffect(() => {
    let timer: any = null;
    if (step === "PROMPT_SIMULATION" && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setStkError("STK Push session timed out on handset. Please try again.");
            setStep("FAILED");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, countdown]);

  if (!isOpen) return null;

  // Handle Authorizing / Submitting M-Pesa PIN
  const handleAuthorizePin = (customReceiptNo?: string) => {
    if (!customReceiptNo && stkPin.length < 4) {
      setStkError("Please enter a valid 4-digit M-Pesa PIN.");
      return;
    }

    setStkError("");
    setStatusMessage("Processing M-Pesa PIN verification & clearing transaction...");

    setTimeout(() => {
      if (!selectedStudent) return;

      // 1. Calculate or create fee bill
      let targetBill = feeBills.find((b) => b.studentId === selectedStudent.id);
      let updatedBills = [...feeBills];

      if (!targetBill) {
        targetBill = {
          id: `BILL-${selectedStudent.id}`,
          studentId: selectedStudent.id,
          termId: "Term II 2026",
          totalBilled: amount,
          discount: 0,
          scholarship: 0,
          paidAmount: 0,
          balance: amount
        };
        updatedBills.push(targetBill);
      }

      const nextPaid = targetBill.paidAmount + amount;
      const nextBalance = Math.max(0, targetBill.totalBilled - nextPaid);

      const updatedBill: StudentFeeBill = {
        ...targetBill,
        paidAmount: nextPaid,
        balance: nextBalance
      };

      const finalBills = updatedBills.map((b) =>
        b.studentId === selectedStudent.id ? updatedBill : b
      );
      onUpdateFeeBills(finalBills);

      // 2. Generate Safaricom M-Pesa Receipt
      const receiptId = `RCP-${Date.now()}`;
      const randomMpesaCode = customReceiptNo || `QFH${Math.floor(10000000 + Math.random() * 90000000)}`;
      const currentDateStr = new Date().toISOString().split("T")[0];

      const resolvedReason = selectedFeeItemId === "custom" ? (customReason.trim() || "Other Institutional Levy") : paymentReason;

      const newReceipt: FeeReceipt = {
        id: receiptId,
        studentId: selectedStudent.id,
        billId: updatedBill.id,
        amountPaid: amount,
        paymentMethod: "M-Pesa",
        referenceNo: randomMpesaCode,
        date: currentDateStr,
        receivedBy: "M-Pesa Express STK (Safaricom Direct Gateway)",
        payerName: parentOfStudent?.fullName || selectedStudent.fullName,
        paymentReason: resolvedReason,
        voteheadAccount: selectedFeeItemId !== "tuition" && selectedFeeItemId !== "custom" 
          ? standardFees.find(f => f.id === selectedFeeItemId)?.voteheadAccount || standardFees.find(f => f.id === selectedFeeItemId)?.code 
          : "TUITION-MAIN",
        feeItemId: selectedFeeItemId
      };

      onUpdateFeeReceipts([newReceipt, ...feeReceipts]);
      setGeneratedReceipt(newReceipt);
      setStep("SUCCESS");
    }, 1800);
  };

  // Helper to format phone display
  const formatKenyanPhone = (raw: string) => {
    let clean = raw.replace(/\D/g, "");
    if (clean.startsWith("0")) clean = "254" + clean.substring(1);
    if (!clean.startsWith("254")) clean = "254" + clean;
    return "+" + clean;
  };

  // Print M-Pesa Receipt with Official Institutional Letterhead & Footer (A4 / A5)
  const handlePrintReceipt = () => {
    if (!generatedReceipt || !selectedStudent) return;
    printOfficialReceipt({
      receipt: generatedReceipt,
      student: selectedStudent,
      feeBills,
      paperSize: "a4",
      payerPhone: formatKenyanPhone(phone),
      payerName: `${selectedStudent.fullName} (Student / Sponsor)`,
      paymentChannel: `Lipa na M-Pesa (NCBA Paybill ${paybill})`,
      accountNo: accountNo || selectedStudent.admissionNo,
      paybill,
      priorBalance: (currentBalance + generatedReceipt.amountPaid),
      newBalance: currentBalance,
      cashierName: "Safaricom Daraja API STK Gateway",
      cashierRole: "Automated M-Pesa Collector"
    });
  };

  // Print 80mm POS Thermal Slip
  const handlePrint80mmReceipt = () => {
    if (!generatedReceipt || !selectedStudent) return;
    printOfficial80mmReceipt({
      receipt: generatedReceipt,
      student: selectedStudent,
      feeBills,
      paperSize: "80mm",
      payerPhone: formatKenyanPhone(phone),
      payerName: `${selectedStudent.fullName} (Student / Sponsor)`,
      paymentChannel: `Lipa na M-Pesa (NCBA Paybill ${paybill})`,
      accountNo: accountNo || selectedStudent.admissionNo,
      paybill,
      priorBalance: (currentBalance + generatedReceipt.amountPaid),
      newBalance: currentBalance,
      cashierName: "Safaricom Daraja API STK Gateway",
      cashierRole: "Automated M-Pesa Collector"
    });
  };

  // Download Official PDF Receipt matching standard college downloadables
  const handleDownloadReceiptPdf = () => {
    if (!generatedReceipt || !selectedStudent) return;
    try {
      generateOfficialReceiptPDF({
        receipt: generatedReceipt,
        student: selectedStudent,
        feeBills,
        paperSize: "a4",
        payerPhone: formatKenyanPhone(phone),
        payerName: `${selectedStudent.fullName} (Student / Sponsor)`,
        paymentChannel: `Lipa na M-Pesa (NCBA Paybill ${paybill})`,
        accountNo: accountNo || selectedStudent.admissionNo,
        paybill,
        priorBalance: (currentBalance + generatedReceipt.amountPaid),
        newBalance: currentBalance,
        cashierName: "Safaricom Daraja API STK Gateway",
        cashierRole: "Automated M-Pesa Collector"
      }, true);
    } catch (e) {
      console.error("PDF generation error:", e);
    }
  };

  const currentStudentBill = feeBills.find((b) => b.studentId === selectedStudentId);
  const currentBalance = currentStudentBill ? currentStudentBill.balance : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8">
        
        {/* Header Bar with Safaricom Brand Identity */}
        <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-green-600 p-5 text-white flex justify-between items-center relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-white/10 rounded-full blur-xl pointer-events-none"></div>
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 backdrop-blur-md rounded-xl flex items-center justify-center text-white border border-white/20 shadow-xs">
              <Smartphone className="w-6 h-6 text-emerald-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base tracking-wide text-white">M-PESA STK Push</h3>
                <span className="bg-emerald-800/80 text-emerald-100 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border border-emerald-400/30">
                  Instant Pay
                </span>
              </div>
              <p className="text-xs text-emerald-100/90 font-medium">
                Direct Lipa Na M-Pesa Handset Prompt for Students
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6">
          {/* STEP 1: INPUT FORM */}
          {step === "INPUT" && (
            <form onSubmit={handleInitiateStkPush} className="space-y-4">
              
              {/* Student Selector / Account Summary */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  1. Select Student / Account *
                </label>
                {students.length > 1 ? (
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  >
                    {students.map((s) => {
                      const b = feeBills.find((bill) => bill.studentId === s.id);
                      return (
                        <option key={s.id} value={s.id}>
                          {s.fullName} ({s.admissionNo || s.id}) — Class {s.classId} [Bal: KES {b ? b.balance.toLocaleString() : 0}]
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-center justify-between">
                    <div>
                      <strong className="text-slate-900 font-bold text-xs block">
                        {selectedStudent?.fullName || "Student"}
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        Adm No: {selectedStudent?.admissionNo || selectedStudent?.id} • Class {selectedStudent?.classId}
                      </span>
                    </div>
                    <span className="bg-amber-100 text-amber-800 font-extrabold text-[11px] px-2.5 py-1 rounded-lg">
                      Bal: KES {currentBalance.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Student Fee Summary Card */}
              {selectedStudent && (
                <div className="p-3 bg-emerald-50/60 border border-emerald-100 rounded-xl grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Total Billed</span>
                    <strong className="text-slate-800 font-mono">
                      KES {currentStudentBill ? currentStudentBill.totalBilled.toLocaleString() : 0}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Amount Paid</span>
                    <strong className="text-emerald-700 font-mono">
                      KES {currentStudentBill ? currentStudentBill.paidAmount.toLocaleString() : 0}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Fee Due</span>
                    <strong className="text-rose-700 font-mono">
                      KES {currentBalance.toLocaleString()}
                    </strong>
                  </div>
                </div>
              )}

              {/* 2. Reason for Payment / Configured Fee Item */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-emerald-600" />
                    <span>2. Reason for Payment / Fee Item *</span>
                  </label>
                  <span className="text-[10px] text-emerald-700 font-extrabold uppercase bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Configured Items
                  </span>
                </div>

                <select
                  value={selectedFeeItemId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedFeeItemId(val);
                    if (val === "tuition") {
                      setPaymentReason("Tuition Fee");
                      if (matchedBill && matchedBill.balance > 0) {
                        setAmount(matchedBill.balance);
                      }
                    } else if (val === "custom") {
                      setPaymentReason(customReason || "Other Institutional Levy");
                    } else {
                      const item = standardFees.find((f) => f.id === val);
                      if (item) {
                        setPaymentReason(item.name);
                        if (item.amount > 0) {
                          setAmount(item.amount);
                        }
                      }
                    }
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all cursor-pointer"
                >
                  <optgroup label="Official Eastport College Voteheads (Priority Order)">
                    {standardFees
                      .sort((a, b) => (a.priority || 99) - (b.priority || 99))
                      .map((sf) => {
                        const isPaid = (sf.isOneTime || sf.category === "One-Time (On Admission)") && (paidOneTimeFeeIds.has(sf.id) || (sf.code && paidOneTimeFeeIds.has(sf.code.toLowerCase())));
                        return (
                          <option
                            key={sf.id}
                            value={sf.id}
                            disabled={isPaid}
                            className={isPaid ? "text-slate-400 bg-slate-100" : ""}
                          >
                            P{sf.priority || 1} • {sf.name} ({sf.code || sf.id}) {isPaid ? "— [PAID • INACTIVE]" : `— KES ${sf.amount.toLocaleString()}`}
                          </option>
                        );
                      })}
                  </optgroup>

                  <optgroup label="Other Institutional Purposes">
                    <option value="custom">Custom Reason / Specific Purpose</option>
                  </optgroup>
                </select>

                {/* Custom reason input when 'custom' is selected */}
                {selectedFeeItemId === "custom" && (
                  <div className="mt-2">
                    <input
                      type="text"
                      value={customReason}
                      onChange={(e) => {
                        setCustomReason(e.target.value);
                        setPaymentReason(e.target.value || "Other Institutional Levy");
                      }}
                      placeholder="Type custom payment reason e.g. Graduation Gown, Certificate Verification..."
                      className="w-full p-2.5 bg-slate-50 border border-emerald-400 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                    />
                  </div>
                )}

                {/* Quick Selection Chips */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {standardFees
                    .slice(0, 7)
                    .map((p) => {
                      const isPaid = (p.isOneTime || p.category === "One-Time (On Admission)") && (paidOneTimeFeeIds.has(p.id) || (p.code && paidOneTimeFeeIds.has(p.code.toLowerCase())));
                      const isSelected = selectedFeeItemId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={isPaid}
                          onClick={() => {
                            if (isPaid) return;
                            setSelectedFeeItemId(p.id);
                            setPaymentReason(p.name);
                            if (p.amount > 0) setAmount(p.amount);
                          }}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition-all ${
                            isPaid
                              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through opacity-70"
                              : isSelected
                              ? "bg-emerald-700 text-white border-emerald-700 shadow-2xs font-extrabold cursor-pointer"
                              : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200 cursor-pointer"
                          }`}
                          title={isPaid ? `${p.name} has already been paid by student` : `Select ${p.name}`}
                        >
                          P{p.priority} {p.code || p.name.substring(0, 8)} {isPaid ? "(Paid)" : ""}
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* M-Pesa Phone Number */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  3. Student Safaricom Phone Number *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600 font-bold text-xs">
                    +254
                  </div>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="712 345 678"
                    className="w-full pl-16 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  The M-Pesa STK PIN prompt popup will be pushed directly to this line.
                </span>
              </div>

              {/* Amount to Pay */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    4. Payment Amount (KES) *
                  </label>
                  {currentBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount(currentBalance)}
                      className="text-[10px] text-emerald-700 font-extrabold hover:underline"
                    >
                      Pay Full Due (KES {currentBalance.toLocaleString()})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min="1"
                  value={amount || ""}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  placeholder="Enter amount e.g. 10000"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono font-black text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />

                {/* Quick Amount Chips */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[2000, 2500, 3500, 5000, 10000, 15000, currentBalance].filter((val, idx, arr) => val > 0 && arr.indexOf(val) === idx).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmount(val)}
                      className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg border transition-all ${
                        amount === val
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                      }`}
                    >
                      KES {val.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Business Paybill Details */}
              <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl text-[11px] grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 font-bold uppercase block text-[9px]">Lipa Na M-Pesa Paybill</span>
                  <strong className="text-emerald-950 font-mono font-black text-xs">{paybill}</strong>
                </div>
                <div>
                  <span className="text-slate-500 font-bold uppercase block text-[9px]">Account Number (Adm No)</span>
                  <strong className="text-emerald-700 font-mono font-black text-xs truncate block">{accountNo}</strong>
                </div>
              </div>

              {stkError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{stkError}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-extrabold py-3.5 px-4 rounded-xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 text-xs uppercase tracking-wider transition-all transform active:scale-98 cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>Trigger Lipa Na M-Pesa STK Push</span>
              </button>
            </form>
          )}

          {/* STEP 2: CONNECTING / DISPATCHING */}
          {step === "CONNECTING" && (
            <div className="py-12 text-center space-y-4">
              <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-emerald-200 animate-ping opacity-75"></div>
                <div className="relative w-14 h-14 bg-emerald-600 rounded-full flex items-center justify-center text-white shadow-lg">
                  <RefreshCw className="w-7 h-7 animate-spin" />
                </div>
              </div>
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm">{statusMessage}</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Connecting to Safaricom Daraja API gateway for line {formatKenyanPhone(phone)}
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: PROMPT SIMULATION (HANDSET SCREEN OVERLAY) */}
          {step === "PROMPT_SIMULATION" && (
            <div className="space-y-5">
              
              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-[11px] font-black px-3 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  STK Push Live on Handset
                </div>
                <p className="text-xs text-slate-600">
                  Please check device <strong>{formatKenyanPhone(phone)}</strong> and enter M-Pesa PIN.
                </p>
              </div>

              {/* Realistic Safaricom Mobile STK Dialog Box */}
              <div className="max-w-xs mx-auto bg-slate-900 text-white p-5 rounded-2xl shadow-2xl border-2 border-emerald-500 relative overflow-hidden font-sans space-y-4">
                
                {/* Smartphone Status Bar */}
                <div className="flex justify-between items-center text-[10px] text-slate-400 border-b border-slate-800 pb-2">
                  <span className="font-bold">M-PESA SIM Toolkit</span>
                  <span className="text-emerald-400 font-mono font-semibold">{countdown}s timeout</span>
                </div>

                {/* Safaricom Prompt Banner */}
                <div className="bg-emerald-950/80 p-3 rounded-xl border border-emerald-500/40 text-center space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 block">
                    Paybill {paybill}
                  </span>
                  <h4 className="text-sm font-black text-white">{schoolName}</h4>
                  <div className="bg-emerald-900/80 border border-emerald-500/40 text-emerald-200 text-[10.5px] font-bold py-0.5 px-2 rounded-md inline-block">
                    For: {selectedFeeItemId === "custom" ? (customReason || "Other Institutional Levy") : paymentReason}
                  </div>
                  <div className="text-emerald-300 text-base font-extrabold font-mono pt-0.5">
                    KES {amount.toLocaleString()}
                  </div>
                  <span className="text-[10px] text-slate-300 block font-mono">
                    Acc: {accountNo}
                  </span>
                </div>

                {/* PIN Input field */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] uppercase font-bold text-slate-300 text-center">
                    Enter M-Pesa PIN
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={stkPin}
                    onChange={(e) => setStkPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="• • • •"
                    className="w-full text-center bg-slate-800 border border-slate-700 rounded-xl py-2.5 text-lg font-mono tracking-widest text-emerald-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Buttons inside Handset Prompt */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("FAILED");
                      setStkError("STK payment cancelled by parent on handset.");
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2 rounded-xl text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAuthorizePin}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-2 rounded-xl text-xs shadow-md shadow-emerald-600/30"
                  >
                    Send / Authorize
                  </button>
                </div>

                {/* Auto-fill PIN helper button for testing */}
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStkPin("1234");
                      setTimeout(() => handleAuthorizePin(), 200);
                    }}
                    className="text-[10px] text-emerald-400 underline font-mono hover:text-emerald-300"
                  >
                    Fast-Test: Auto-Enter PIN (1234) & Complete
                  </button>
                </div>
              </div>

              {stkError && (
                <p className="text-center text-xs font-bold text-rose-600">{stkError}</p>
              )}
            </div>
          )}

          {/* STEP 4: SUCCESS CONFIRMATION */}
          {step === "SUCCESS" && generatedReceipt && (
            <div className="space-y-5 text-center py-2 animate-in fade-in zoom-in-95 duration-200">
              
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">
                  Payment Successful &amp; Confirmed
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                  KES {generatedReceipt.amountPaid.toLocaleString()} Received
                </h3>
                <div className="mt-1 flex items-center justify-center gap-1.5">
                  <span className="bg-emerald-50 text-emerald-900 border border-emerald-300 text-xs font-bold px-2.5 py-0.5 rounded-lg">
                    Reason: <strong>{generatedReceipt.paymentReason || "Tuition Fee"}</strong>
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Receipt Ref: <strong className="font-mono text-emerald-700">{generatedReceipt.referenceNo}</strong>
                </p>
              </div>

              {/* M-Pesa SMS Confirmation Banner */}
              <div className="bg-slate-900 text-slate-200 p-4 rounded-xl text-left font-mono text-[11px] leading-relaxed border border-slate-800 relative">
                <div className="text-[9px] uppercase font-bold text-emerald-400 mb-1 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Safaricom M-Pesa SMS Broadcast Logged</span>
                </div>
                <p className="text-slate-300">
                  Confirmed. KES {generatedReceipt.amountPaid.toLocaleString()} paid to {schoolName} Paybill {paybill} for {generatedReceipt.paymentReason || "Tuition Fee"} — {selectedStudent?.fullName} ({accountNo}) on {generatedReceipt.date}. Ref: {generatedReceipt.referenceNo}. Fee balance updated to KES {currentBalance.toLocaleString()}.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadReceiptPdf}
                  className="sm:col-span-2 bg-slate-900 hover:bg-slate-800 text-white font-extrabold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Download PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint80mmReceipt}
                  title="Print 80mm POS Thermal Slip"
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold py-2.5 px-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-emerald-300 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-600" />
                  <span>80mm POS</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  title="Print Standard A4 / A5 Receipt"
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 px-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-slate-300 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  <span>A4 Print</span>
                </button>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-colors cursor-pointer"
                >
                  <span>Done &amp; Close</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: FAILED / TIMED OUT */}
          {step === "FAILED" && (
            <div className="space-y-4 text-center py-4">
              <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-extrabold text-slate-900 text-base">STK Payment Failed</h4>
                <p className="text-xs text-rose-600 mt-1 font-semibold">{stkError || "STK session failed or timed out."}</p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep("INPUT")}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
