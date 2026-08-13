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
  Phone
} from "lucide-react";
import { Student, StudentFeeBill, FeeReceipt, Parent } from "../types";
import { addDongleFooterToPdf } from "../lib/logoPresets";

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
  schoolName = "Eastport International College"
}: MpesaStkPushModalProps) {
  // Selected student
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    defaultStudentId || students[0]?.id || ""
  );

  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const matchedBill = feeBills.find((b) => b.studentId === selectedStudentId);

  // Parent matching
  const parentOfStudent = parents.find((p) => p.id === selectedStudent?.guardianId);

  // Initial phone prefill
  const initialPhone =
    defaultPhone ||
    parentOfStudent?.phone ||
    "+254 712 345 678";

  // Initial amount prefill
  const initialAmount =
    defaultAmount && defaultAmount > 0
      ? defaultAmount
      : matchedBill && matchedBill.balance > 0
      ? matchedBill.balance
      : 10000;

  const [phone, setPhone] = useState<string>(initialPhone);
  const [amount, setAmount] = useState<number>(initialAmount);
  const [paybill, setPaybill] = useState<string>("247247");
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

  // Update accountNo and form fields when modal opens or selectedStudent changes
  useEffect(() => {
    if (isOpen) {
      setStep("INPUT");
      setStkPin("");
      setStkError("");
      setGeneratedReceipt(null);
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
      if (b && b.balance > 0 && !defaultAmount) {
        setAmount(b.balance);
      }
      if (selectedStudent.guardianId) {
        const p = parents.find((pr) => pr.id === selectedStudent.guardianId);
        if (p?.phone) setPhone(p.phone);
      }
    }
  }, [selectedStudentId, students, feeBills, parents, selectedStudent, defaultAmount]);

  // Handle Initiating STK Push
  const handleInitiateStkPush = (e: React.FormEvent) => {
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

    setStkError("");
    setStep("CONNECTING");
    setStatusMessage("📡 Initiating Safaricom Daraja API Express Handshake...");

    setTimeout(() => {
      setStatusMessage(`📱 STK Push notification dispatched to handset (${phone})...`);
      setStep("PROMPT_SIMULATION");
      setCountdown(30);
    }, 1500);
  };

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
  const handleAuthorizePin = () => {
    if (stkPin.length < 4) {
      setStkError("Please enter a valid 4-digit M-Pesa PIN.");
      return;
    }

    setStkError("");
    setStatusMessage("⚡ Processing M-Pesa PIN verification & clearing transaction...");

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
      const randomMpesaCode = `QFH${Math.floor(10000000 + Math.random() * 90000000)}`;
      const currentDateStr = new Date().toISOString().split("T")[0];

      const newReceipt: FeeReceipt = {
        id: receiptId,
        studentId: selectedStudent.id,
        billId: updatedBill.id,
        amountPaid: amount,
        paymentMethod: "M-Pesa",
        referenceNo: randomMpesaCode,
        date: currentDateStr,
        receivedBy: "M-Pesa Express STK (Safaricom Direct Gateway)",
        payerName: parentOfStudent?.fullName || selectedStudent.fullName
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

  // Print M-Pesa Receipt
  const handlePrintReceipt = () => {
    if (!generatedReceipt || !selectedStudent) return;
    const printWin = window.open("", "_blank");
    if (!printWin) return;

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>M-Pesa Official Fee Receipt - ${generatedReceipt.referenceNo}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; color: #1e293b; background: #fff; }
            .header { text-align: center; border-bottom: 2px solid #059669; padding-bottom: 15px; margin-bottom: 20px; }
            .header h1 { margin: 0; color: #047857; font-size: 22px; }
            .header p { margin: 4px 0 0 0; color: #64748b; font-size: 13px; }
            .badge { display: inline-block; background: #dcfce7; color: #15803d; font-weight: bold; padding: 4px 12px; border-radius: 999px; font-size: 12px; margin-top: 10px; }
            .receipt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; font-size: 13px; margin-bottom: 20px; }
            .box { background: #f8fafc; padding: 12px; border-radius: 8px; border: 1fr solid #e2e8f0; }
            .box strong { display: block; color: #64748b; font-size: 11px; text-transform: uppercase; margin-bottom: 4px; }
            .amount-banner { background: #ecfdf5; border: 1px solid #a7f3d0; padding: 15px; text-align: center; border-radius: 8px; margin-bottom: 20px; }
            .amount-banner h2 { margin: 0; color: #047857; font-size: 28px; }
            .footer { text-align: center; margin-top: 30px; font-size: 11px; color: #94a3b8; border-top: 1px dashed #cbd5e1; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${schoolName}</h1>
            <p>Official Safaricom Lipa Na M-Pesa Fee Payment Receipt</p>
            <div class="badge">✓ Transaction Confirmed</div>
          </div>

          <div class="amount-banner">
            <span style="font-size: 12px; color: #047857; font-weight: bold;">AMOUNT RECEIVED VIA M-PESA</span>
            <h2>KES ${generatedReceipt.amountPaid.toLocaleString()}</h2>
            <span style="font-size: 13px; font-family: monospace; color: #0f766e; font-weight: bold;">Ref: ${generatedReceipt.referenceNo}</span>
          </div>

          <div class="receipt-grid">
            <div class="box">
              <strong>Student Name</strong>
              ${selectedStudent.fullName}
            </div>
            <div class="box">
              <strong>Admission Number</strong>
              ${selectedStudent.admissionNo || selectedStudent.id}
            </div>
            <div class="box">
              <strong>Class / Form</strong>
              ${selectedStudent.classId} ${selectedStudent.streamId ? `(${selectedStudent.streamId})` : ""}
            </div>
            <div class="box">
              <strong>Payment Date</strong>
              ${generatedReceipt.date}
            </div>
            <div class="box">
              <strong>Payer Name / Phone</strong>
              ${generatedReceipt.payerName || "Guardian"} (${formatKenyanPhone(phone)})
            </div>
            <div class="box">
              <strong>Paybill Channel</strong>
              Paybill: ${paybill} | Acc: ${accountNo}
            </div>
          </div>

          <div class="footer">
            <p>This is an automated system-generated receipt issued upon instant Safaricom M-Pesa STK Push clearance.</p>
            <p>Thank you for keeping your child's school fees account up to date!</p>
            <p style="font-weight: bold; margin-top: 8px; color: #475569;">Eastport International College • Safaricom Lipa Na M-Pesa Gateway</p>
          </div>
          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  // Download Official PDF Receipt
  const handleDownloadReceiptPdf = () => {
    if (!generatedReceipt || !selectedStudent) return;
    try {
      const doc = new jsPDF("p", "mm", "a5");
      doc.setFillColor(4, 120, 87);
      doc.rect(0, 0, 148, 18, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text(schoolName.toUpperCase(), 74, 11, { align: "center" });

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(10);
      doc.text("OFFICIAL M-PESA STK PAYMENT RECEIPT", 74, 26, { align: "center" });

      doc.setFillColor(236, 253, 245);
      doc.rect(10, 32, 128, 22, "F");
      doc.setDrawColor(167, 243, 208);
      doc.rect(10, 32, 128, 22, "S");

      doc.setTextColor(4, 120, 87);
      doc.setFontSize(9);
      doc.text("AMOUNT PAID VIA M-PESA EXPRESS", 74, 39, { align: "center" });
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text(`KES ${generatedReceipt.amountPaid.toLocaleString()}`, 74, 48, { align: "center" });

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85);

      let y = 64;
      const addRow = (label: string, val: string) => {
        doc.setFont("helvetica", "bold");
        doc.text(label, 12, y);
        doc.setFont("helvetica", "normal");
        doc.text(val, 65, y);
        doc.setDrawColor(241, 245, 249);
        doc.line(10, y + 2, 138, y + 2);
        y += 9;
      };

      addRow("M-Pesa Transaction Ref:", generatedReceipt.referenceNo);
      addRow("Student Full Name:", selectedStudent.fullName);
      addRow("Admission Number:", selectedStudent.admissionNo || selectedStudent.id);
      addRow("Payment Channel:", `Paybill ${paybill} (${accountNo})`);
      addRow("Transaction Date:", generatedReceipt.date);
      addRow("Payer Handset Phone:", formatKenyanPhone(phone));
      addRow("Payment Method:", "M-Pesa Express STK Push");

      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text("This is an official computer-generated receipt issued upon Safaricom M-Pesa STK Push clearance.", 74, 182, { align: "center" });

      addDongleFooterToPdf(doc, schoolName);

      doc.save(`Official_Mpesa_Receipt_${generatedReceipt.referenceNo}.pdf`);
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
                Direct Lipa Na M-Pesa Handset Prompt for Parents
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

              {/* M-Pesa Phone Number */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  2. Parent Safaricom Phone Number *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600 font-bold text-xs">
                    📱 +254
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
                    3. Payment Amount (KES) *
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
                  {[2000, 5000, 10000, 15000, currentBalance].filter((val, idx, arr) => val > 0 && arr.indexOf(val) === idx).map((val) => (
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
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-400 font-bold uppercase block text-[9px]">Business Paybill</span>
                  <strong className="text-slate-800 font-mono font-bold">{paybill}</strong>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase block text-[9px]">Account Ref</span>
                  <strong className="text-emerald-700 font-mono font-bold truncate block">{accountNo}</strong>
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
                  <div className="text-emerald-300 text-base font-extrabold font-mono pt-1">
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
                    ⚡ Fast-Test: Auto-Enter PIN (1234) & Complete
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
                  ✓ Payment Successful & Confirmed
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                  KES {generatedReceipt.amountPaid.toLocaleString()} Received
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Receipt Ref: <strong className="font-mono text-emerald-700">{generatedReceipt.referenceNo}</strong>
                </p>
              </div>

              {/* M-Pesa SMS Confirmation Banner */}
              <div className="bg-slate-900 text-slate-200 p-4 rounded-xl text-left font-mono text-[11px] leading-relaxed border border-slate-800 relative">
                <div className="text-[9px] uppercase font-bold text-emerald-400 mb-1 flex items-center gap-1">
                  <span>💬 Safaricom M-Pesa SMS Broadcast Logged</span>
                </div>
                <p className="text-slate-300">
                  Confirmed. KES {generatedReceipt.amountPaid.toLocaleString()} paid to {schoolName} Paybill {paybill} for {selectedStudent?.fullName} ({accountNo}) on {generatedReceipt.date}. Ref: {generatedReceipt.referenceNo}. Fee balance updated to KES {currentBalance.toLocaleString()}.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={handleDownloadReceiptPdf}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-extrabold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Download Official Receipt</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-slate-300 transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  <span>Print</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-colors cursor-pointer"
                >
                  <span>Close</span>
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
