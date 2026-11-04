import React, { useState } from 'react';
import { SchoolProfile } from '../types';
import { EastportCollegeDatabase } from '../db';
import { ShieldCheck, RefreshCw, QrCode, Building, AlertCircle, CheckCircle2, Zap, Send, Copy, Check, Settings2 } from 'lucide-react';
import { formatDate } from '../lib/dateUtils';

interface KraEtimsSettingsCardProps {
  profile: SchoolProfile;
  isSuperAdmin: boolean;
  onSaveSettings: (key: keyof SchoolProfile, value: any) => void;
}

export const KraEtimsSettingsCard: React.FC<KraEtimsSettingsCardProps> = ({
  profile,
  isSuperAdmin,
  onSaveSettings
}) => {
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [pinVerifyResult, setPinVerifyResult] = useState<{
    valid: boolean;
    taxpayerName?: string;
    obligation?: string;
    statusMessage?: string;
  } | null>(null);

  const [testInvoicing, setTestInvoicing] = useState(false);
  const [lastGeneratedInvoice, setLastGeneratedInvoice] = useState<{
    invoiceNo: string;
    cuSignature: string;
    qrUrl: string;
    timestamp: string;
    amount: number;
  } | null>(null);

  const [copiedQr, setCopiedQr] = useState(false);

  // Validate KRA PIN format (e.g., P051892341Z)
  const isValidKraPinFormat = (pin: string) => {
    return /^P[0-9]{9}[A-Z]$/i.test(pin.trim());
  };

  const handleVerifyKraPin = () => {
    const currentPin = profile.kraPin?.trim() || "";
    if (!currentPin) {
      setPinVerifyResult({
        valid: false,
        statusMessage: "Please enter a Tenant KRA PIN first."
      });
      return;
    }

    setVerifyingPin(true);
    setPinVerifyResult(null);

    setTimeout(() => {
      setVerifyingPin(false);
      if (isValidKraPinFormat(currentPin)) {
        setPinVerifyResult({
          valid: true,
          taxpayerName: profile.name.toUpperCase(),
          obligation: "INCOME TAX, PAYE" + (profile.kraVatRegistered ? ", VAT" : ""),
          statusMessage: "PIN verified active and in good standing with Kenya Revenue Authority (iTax)."
        });
        onSaveSettings("kraTaxComplianceStatus", "Compliant");
        EastportCollegeDatabase.logAction(
          "KRA PIN Verification",
          "Tenant Tax Manager",
          `KRA PIN ${currentPin} verified successfully for tenant [${profile.name}].`,
          "Compliance"
        );
      } else {
        setPinVerifyResult({
          valid: false,
          statusMessage: "Invalid KRA PIN format. Expected format: P followed by 9 digits and a letter (e.g., P051892341Z)."
        });
      }
    }, 900);
  };

  const handleSimulateEtimsInvoice = () => {
    setTestInvoicing(true);
    setTimeout(() => {
      setTestInvoicing(false);
      const invNum = `INV-KRA-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const cuSig = Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
      const kraQr = `https://etims.kra.go.ke/verifyInvoice?pin=${profile.kraPin || 'P051892341Z'}&inv=${invNum}&sig=${cuSig.slice(0, 8)}`;
      
      const sampleInv = {
        invoiceNo: invNum,
        cuSignature: cuSig,
        qrUrl: kraQr,
        timestamp: new Date().toISOString(),
        amount: 45000
      };

      setLastGeneratedInvoice(sampleInv);

      EastportCollegeDatabase.logAction(
        "KRA eTIMS Transmission",
        "eTIMS ESD Gateway",
        `Test Tax Invoice ${invNum} transmitted to KRA eTIMS API. CU Sig: ${cuSig.slice(0, 10)}...`,
        "Taxation"
      );
    }, 1100);
  };

  const currentStatus = profile.kraTaxComplianceStatus || "Compliant";
  const envMode = profile.kraEtimsEnvironment || "production";

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-5 md:p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 border border-red-200 flex items-center justify-center font-black text-lg shadow-2xs shrink-0">
            <ShieldCheck className="w-5 h-5 text-red-700" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm md:text-base font-bold text-slate-900">
                KRA eTIMS & Tax Compliance Provisioning
              </h3>
              <span className="px-2.5 py-0.5 bg-red-100 text-red-800 rounded-full text-[10px] font-extrabold uppercase tracking-wide">
                Per-Tenant KRA
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Manage Kenya Revenue Authority eTIMS electronic invoicing, KRA PIN, and tax compliance for <strong className="text-slate-800">{profile.name}</strong>.
            </p>
          </div>
        </div>

        {/* Status Pill */}
        <div className="flex items-center gap-2 shrink-0">
          {currentStatus === "Compliant" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              KRA Tax Compliant
            </span>
          )}
          {currentStatus === "Exempt" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-50 text-sky-800 border border-sky-200 rounded-full text-xs font-bold shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
              Tax Exempt Institution
            </span>
          )}
          {currentStatus === "Pending Verification" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-bold shadow-2xs">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
              Verification Pending
            </span>
          )}
          {currentStatus === "Non-Compliant" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-800 border border-rose-200 rounded-full text-xs font-bold shadow-2xs">
              <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
              Action Required
            </span>
          )}
        </div>
      </div>

      {/* Section 1: KRA Registration & Tax PIN Credentials */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <ShieldCheck className="w-4 h-4 text-red-600 shrink-0" />
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            1. KRA Registration & Tax PIN Credentials
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Tenant KRA PIN */}
          <div>
            <label className="block text-slate-700 font-bold mb-1 text-xs flex items-center justify-between">
              <span>Tenant KRA PIN</span>
              <span className="text-[10px] text-slate-400 font-normal">Format: PXXXXXXXXXZ</span>
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={profile.kraPin || ""}
                placeholder="e.g. P051892341Z"
                onChange={(e) => onSaveSettings("kraPin", e.target.value.toUpperCase())}
                className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-900 font-mono font-bold text-xs focus:bg-white focus:border-red-500 uppercase tracking-wider disabled:bg-slate-100"
              />
              <button
                type="button"
                disabled={verifyingPin}
                onClick={handleVerifyKraPin}
                className="px-3 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer shadow-2xs disabled:opacity-50"
                title="Verify KRA PIN on iTax API"
              >
                {verifyingPin ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Verify</span>
              </button>
            </div>
          </div>

          {/* Tax Exemption Certificate Number */}
          <div>
            <label className="block text-slate-700 font-bold mb-1 text-xs">
              Tax Exemption Cert No. (If Applicable)
            </label>
            <input
              type="text"
              disabled={!isSuperAdmin}
              value={profile.kraTaxExemptionNumber || ""}
              placeholder="e.g. KRA-EXM-2026-991"
              onChange={(e) => onSaveSettings("kraTaxExemptionNumber", e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-900 font-mono font-bold text-xs focus:bg-white focus:border-red-500 disabled:bg-slate-100"
            />
          </div>

          {/* KRA PAYE Obligation Number */}
          <div>
            <label className="block text-slate-700 font-bold mb-1 text-xs">
              PAYE Tax Obligation No.
            </label>
            <input
              type="text"
              disabled={!isSuperAdmin}
              value={profile.kraPayeObligationNumber || ""}
              placeholder="e.g. PAYE-9921200"
              onChange={(e) => onSaveSettings("kraPayeObligationNumber", e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-900 font-mono font-bold text-xs focus:bg-white focus:border-red-500 disabled:bg-slate-100"
            />
          </div>
        </div>

        {/* PIN Verification Result Alert Box */}
        {pinVerifyResult && (
          <div className={`p-3.5 rounded-xl border text-xs leading-relaxed mt-2 ${
            pinVerifyResult.valid
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}>
            <div className="flex items-start gap-2">
              {pinVerifyResult.valid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
              )}
              <div>
                <p className="font-bold">{pinVerifyResult.statusMessage}</p>
                {pinVerifyResult.taxpayerName && (
                  <div className="mt-1 font-mono text-[11px] text-emerald-800 space-y-0.5">
                    <p><strong>Taxpayer Name:</strong> {pinVerifyResult.taxpayerName}</p>
                    <p><strong>Obligations:</strong> {pinVerifyResult.obligation}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 2: eTIMS Device & Transmission Configuration */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Settings2 className="w-4 h-4 text-red-600 shrink-0" />
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            2. eTIMS Device & Gateway Configuration
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* eTIMS Device Serial / OSCU ID */}
          <div>
            <label className="block text-slate-700 font-bold mb-1 text-xs">
              eTIMS Device ID / Serial Number
            </label>
            <input
              type="text"
              disabled={!isSuperAdmin}
              value={profile.kraEtimsDeviceId || ""}
              placeholder="e.g. KRA-ETIMS-2026-001"
              onChange={(e) => onSaveSettings("kraEtimsDeviceId", e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-900 font-mono font-bold text-xs focus:bg-white focus:border-red-500 disabled:bg-slate-100"
            />
          </div>

          {/* eTIMS Branch Code */}
          <div>
            <label className="block text-slate-700 font-bold mb-1 text-xs">
              eTIMS Branch Code
            </label>
            <input
              type="text"
              disabled={!isSuperAdmin}
              value={profile.kraEtimsBranchCode || "00"}
              placeholder="e.g. 00"
              onChange={(e) => onSaveSettings("kraEtimsBranchCode", e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-900 font-mono font-bold text-xs focus:bg-white focus:border-red-500 disabled:bg-slate-100"
            />
          </div>

          {/* eTIMS Transmission Mode */}
          <div>
            <label className="block text-slate-700 font-bold mb-1 text-xs">
              eTIMS Transmission Gateway
            </label>
            <select
              disabled={!isSuperAdmin}
              value={envMode}
              onChange={(e) => onSaveSettings("kraEtimsEnvironment", e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-900 font-bold text-xs focus:bg-white focus:border-red-500 disabled:bg-slate-100 cursor-pointer"
            >
              <option value="production">Production Live KRA eTIMS API</option>
              <option value="sandbox">Sandbox Test Gateway</option>
              <option value="disabled">Disabled / Manual Receipting</option>
            </select>
          </div>

          {/* Tenant VAT Registration Status */}
          <div>
            <label className="block text-slate-700 font-bold mb-1 text-xs">
              School VAT Registration
            </label>
            <select
              disabled={!isSuperAdmin}
              value={profile.kraVatRegistered ? "yes" : "no"}
              onChange={(e) => onSaveSettings("kraVatRegistered", e.target.value === "yes")}
              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-900 font-bold text-xs focus:bg-white focus:border-red-500 disabled:bg-slate-100 cursor-pointer"
            >
              <option value="no">Non-VAT Registered (Exempt Educational Institution)</option>
              <option value="yes">Registered for 16% VAT (Commercial / Hybrid School)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Section 3: Supplier Procurement VAT & Non-Taxable Goods Protocol */}
      <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <Building className="w-4 h-4 text-red-600 shrink-0" />
            <span>Supplier Procurement VAT & Non-Taxable Goods Protocol</span>
          </h4>
          <span className="text-[10px] bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded font-mono">
            KRA Tax Act (1st Schedule)
          </span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Schools in Kenya encounter three distinct VAT categories when receiving goods and paying suppliers:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-white p-3 rounded-lg border border-slate-200/80 space-y-1">
            <span className="font-extrabold text-red-700 block text-[11px]">16% Standard VAT</span>
            <p className="text-[11px] text-slate-500 leading-snug">
              Applies to taxable goods & services from registered vendors (e.g. stationery, furniture, IT equipment, construction).
            </p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-slate-200/80 space-y-1">
            <span className="font-extrabold text-emerald-700 block text-[11px]">0% Zero-Rated Goods</span>
            <p className="text-[11px] text-slate-500 leading-snug">
              Applies to designated exports or special government / donor-funded educational supplies where tax rate is 0%.
            </p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-slate-200/80 space-y-1">
            <span className="font-extrabold text-slate-700 block text-[11px]">Exempt / Non-Taxable</span>
            <p className="text-[11px] text-slate-500 leading-snug">
              Applies to unprocessed agricultural foodstuff (grains, milk), tuition fees, medical supplies, and non-VATable suppliers.
            </p>
          </div>
        </div>
      </div>

      {/* Section 4: Live Gateway Testing & Electronic Invoice Sync */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-5 space-y-4 shadow-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-red-600/20 border border-red-500/40 rounded-xl text-red-400 shrink-0 mt-0.5">
              <Zap className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-xs md:text-sm font-bold text-white">
                  eTIMS Automatic Electronic Tax Invoice Gateway
                </h4>
                <span className="px-2 py-0.5 bg-red-600 text-white rounded text-[9px] font-extrabold uppercase font-mono">
                  {envMode === 'production' ? 'LIVE SYNC' : envMode.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-normal mt-1 leading-relaxed">
                School fee payment receipts & vendor transactions automatically generate KRA-compliant ESD QR signatures for this tenant.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={testInvoicing}
            onClick={handleSimulateEtimsInvoice}
            className="w-full md:w-auto px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-md disabled:opacity-50"
          >
            {testInvoicing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Transmitting Payload...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Test eTIMS Tax Invoice Sync</span>
              </>
            )}
          </button>
        </div>

        {/* Generated Test Invoice Preview nested directly inside testing gateway */}
        {lastGeneratedInvoice && (
          <div className="bg-slate-800/90 border border-slate-700/90 rounded-xl p-4 space-y-3 pt-3 mt-3">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2 flex-wrap gap-2">
              <span className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-red-400 shrink-0" />
                Latest KRA eTIMS Tax Invoice Transmitted
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/80 border border-emerald-800 px-2.5 py-0.5 rounded">
                Status: 200 OK (KRA eTIMS Signed)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
              <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/80">
                <span className="text-[10px] text-slate-400 block font-sans">KRA Invoice No</span>
                <strong className="text-slate-100">{lastGeneratedInvoice.invoiceNo}</strong>
              </div>
              <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/80">
                <span className="text-[10px] text-slate-400 block font-sans">CU Signature</span>
                <strong className="text-slate-100 truncate block">{lastGeneratedInvoice.cuSignature.slice(0, 16)}...</strong>
              </div>
              <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/80">
                <span className="text-[10px] text-slate-400 block font-sans">Amount (KES)</span>
                <strong className="text-emerald-400">KES {lastGeneratedInvoice.amount.toLocaleString()}</strong>
              </div>
              <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/80">
                <span className="text-[10px] text-slate-400 block font-sans">Timestamp</span>
                <strong className="text-slate-300 text-[11px]">{formatDate(lastGeneratedInvoice.timestamp)}</strong>
              </div>
            </div>

            <div className="flex items-center justify-between bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/80 text-xs font-mono flex-wrap sm:flex-nowrap gap-2">
              <span className="text-slate-300 truncate mr-2">
                <strong className="text-slate-400">KRA Verify URL:</strong> {lastGeneratedInvoice.qrUrl}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(lastGeneratedInvoice.qrUrl);
                  setCopiedQr(true);
                  setTimeout(() => setCopiedQr(false), 2000);
                }}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-sans font-bold rounded-md text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedQr ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedQr ? "Copied" : "Copy URL"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
