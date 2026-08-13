import React, { useState, useEffect } from "react";
import { Database, CheckCircle2, AlertTriangle, ExternalLink, Copy, Check, RefreshCw, X, ShieldCheck, Key, Globe, Layers, UploadCloud, Cpu, Server, Zap, Radio } from "lucide-react";
import { getStoredCredentials, saveStoredCredentials, isSupabaseConfigured, testSupabaseConnection, syncMockDataToSupabase, SUPABASE_SQL_SCHEMA } from "../lib/supabase";
import { getApiModeConfig, saveApiModeConfig, testVpsApiEndpoint, evaluateSystemExecutionMode, ApiModeConfig, ExecutionMode } from "../lib/apiMode";
import { DTSchoolManagementDatabase } from "../db";

interface SupabaseConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onModeChange?: () => void;
}

export default function SupabaseConnectModal({ isOpen, onClose, onModeChange }: SupabaseConnectModalProps) {
  const [url, setUrl] = useState("");
  const [anonKey, setAnonKey] = useState("");
  const [vpsConfig, setVpsConfig] = useState<ApiModeConfig>(getApiModeConfig());
  const [isTesting, setIsTesting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [vpsTestResult, setVpsTestResult] = useState<{ success: boolean; latencyMs: number; message: string } | null>(null);
  const [syncResult, setSyncResult] = useState<{ success: boolean; message: string; details: string[] } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [activeTab, setActiveTab] = useState<"auto_mode" | "credentials" | "sql" | "guide">("auto_mode");
  const [evalResult, setEvalResult] = useState<{ activeMode: 'simulator' | 'live_vps'; status: string; details: string; latencyMs: number } | null>(null);

  useEffect(() => {
    if (isOpen) {
      const creds = getStoredCredentials();
      setUrl(creds.url || "");
      setAnonKey(creds.anonKey || "");
      const config = getApiModeConfig();
      setVpsConfig(config);
      setTestResult(null);
      setSyncResult(null);
      setVpsTestResult(null);
      
      evaluateSystemExecutionMode().then(res => setEvalResult(res));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    const res = await testSupabaseConnection(url, anonKey);
    setTestResult(res);
    setIsTesting(false);
    
    evaluateSystemExecutionMode().then(r => setEvalResult(r));
    if (onModeChange) onModeChange();
  };

  const handleTestVpsEndpoint = async () => {
    setIsTesting(true);
    setVpsTestResult(null);
    const res = await testVpsApiEndpoint(vpsConfig.vpsApiUrl, vpsConfig.vpsApiKey);
    setVpsTestResult(res);
    setIsTesting(false);

    evaluateSystemExecutionMode().then(r => setEvalResult(r));
    if (onModeChange) onModeChange();
  };

  const handleSave = () => {
    saveStoredCredentials(url.trim(), anonKey.trim());
    saveApiModeConfig(vpsConfig);
    handleTestConnection();
    if (vpsConfig.vpsApiUrl) handleTestVpsEndpoint();
    if (onModeChange) onModeChange();
  };

  const handleUpdateMode = (mode: ExecutionMode) => {
    const updated = { ...vpsConfig, mode };
    setVpsConfig(updated);
    saveApiModeConfig({ mode });
    evaluateSystemExecutionMode().then(r => setEvalResult(r));
    if (onModeChange) onModeChange();
  };

  const handleSyncMockData = async () => {
    setIsSyncing(true);
    setSyncResult(null);

    DTSchoolManagementDatabase.logAction("Database Sync", "Admin User", "Triggered dataset save & sync to Live VPS / Supabase Production", "System");

    const result = await syncMockDataToSupabase((key: string) => DTSchoolManagementDatabase.get(key));
    setSyncResult(result);
    setIsSyncing(false);
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const isConnected = isSupabaseConfigured() || (evalResult?.activeMode === "live_vps");

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 md:p-6 animate-fadeIn font-sans">
      <div className="bg-white w-full max-w-3xl max-h-[92vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 border border-emerald-400/30 rounded-xl text-emerald-400">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white font-display">System Execution & VPS Production Gateway</h3>
                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase font-mono ${
                  evalResult?.activeMode === 'live_vps'
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30" 
                    : "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                }`}>
                  {evalResult?.activeMode === 'live_vps' ? "🟢 Live Production VPS Connected" : "🧪 Simulator Mode Active"}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">Automatic transition between Local Simulator Engine and Live VPS Production API</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="bg-slate-100 border-b border-slate-200 px-5 flex items-center gap-2 text-xs font-bold overflow-x-auto">
          <button
            onClick={() => setActiveTab("auto_mode")}
            className={`px-4 py-3 border-b-2 transition-all flex items-center gap-2 shrink-0 ${
              activeTab === "auto_mode"
                ? "border-emerald-600 text-emerald-800 font-extrabold bg-white"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Zap className="w-4 h-4 text-emerald-600" />
            Automatic Transition & VPS Mode
          </button>
          <button
            onClick={() => setActiveTab("credentials")}
            className={`px-4 py-3 border-b-2 transition-all flex items-center gap-2 shrink-0 ${
              activeTab === "credentials"
                ? "border-emerald-600 text-emerald-800 font-extrabold bg-white"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Key className="w-4 h-4 text-emerald-600" />
            Supabase Credentials
          </button>
          <button
            onClick={() => setActiveTab("sql")}
            className={`px-4 py-3 border-b-2 transition-all flex items-center gap-2 shrink-0 ${
              activeTab === "sql"
                ? "border-emerald-600 text-emerald-800 font-extrabold bg-white"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Layers className="w-4 h-4 text-emerald-600" />
            PostgreSQL SQL Schema
          </button>
          <button
            onClick={() => setActiveTab("guide")}
            className={`px-4 py-3 border-b-2 transition-all flex items-center gap-2 shrink-0 ${
              activeTab === "guide"
                ? "border-emerald-600 text-emerald-800 font-extrabold bg-white"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Globe className="w-4 h-4 text-emerald-600" />
            Setup Guide
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 flex-1 overflow-y-auto space-y-5">
          {activeTab === "auto_mode" && (
            <div className="space-y-5">
              
              {/* Active Evaluation Banner */}
              <div className="p-4 rounded-xl border bg-slate-900 text-white space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Live Health Diagnostic</span>
                  </div>
                  {evalResult && evalResult.latencyMs > 0 && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      ⚡ Latency: {evalResult.latencyMs}ms
                    </span>
                  )}
                </div>
                <div className="text-xs leading-relaxed font-mono text-slate-200">
                  {evalResult?.details || "Evaluating Live API and VPS Production status..."}
                </div>
              </div>

              {/* Mode Selection Cards */}
              <div className="space-y-3">
                <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                  Execution Mode Strategy
                </label>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => handleUpdateMode("auto")}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      vpsConfig.mode === "auto"
                        ? "bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-500/20"
                        : "bg-white border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Zap className={`w-4 h-4 ${vpsConfig.mode === "auto" ? "text-indigo-600" : "text-slate-400"}`} />
                      {vpsConfig.mode === "auto" && <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">Active</span>}
                    </div>
                    <strong className="text-xs font-bold text-slate-900 block">Auto-Transition</strong>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">Auto-detects live VPS / Supabase backend. Switches to Live API when reachable, falls back to Simulator offline.</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleUpdateMode("live_vps")}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      vpsConfig.mode === "live_vps"
                        ? "bg-emerald-50/70 border-emerald-400 ring-2 ring-emerald-500/20"
                        : "bg-white border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Server className={`w-4 h-4 ${vpsConfig.mode === "live_vps" ? "text-emerald-600" : "text-slate-400"}`} />
                      {vpsConfig.mode === "live_vps" && <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">Active</span>}
                    </div>
                    <strong className="text-xs font-bold text-slate-900 block">Force Live VPS</strong>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">Requires active VPS / Supabase API endpoint. Enforces direct production database communication.</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleUpdateMode("simulator")}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      vpsConfig.mode === "simulator"
                        ? "bg-amber-50/70 border-amber-400 ring-2 ring-amber-500/20"
                        : "bg-white border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Cpu className={`w-4 h-4 ${vpsConfig.mode === "simulator" ? "text-amber-600" : "text-slate-400"}`} />
                      {vpsConfig.mode === "simulator" && <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Active</span>}
                    </div>
                    <strong className="text-xs font-bold text-slate-900 block">Force Simulator</strong>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">Local high-speed offline simulation mode. Uses browser storage without external API dependencies.</p>
                  </button>
                </div>
              </div>

              {/* Custom VPS REST API Endpoint Configuration */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                    <Server className="w-4 h-4 text-indigo-600" /> Custom VPS REST API Gateway
                  </h4>
                  <span className="text-[10px] text-slate-500 font-medium">Node / Express / Laravel / Django</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">VPS Base URL Endpoint</label>
                    <input
                      type="url"
                      placeholder="https://api.eastportcollege.ac.ke/v1"
                      value={vpsConfig.vpsApiUrl}
                      onChange={(e) => setVpsConfig({ ...vpsConfig, vpsApiUrl: e.target.value })}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">VPS Authorization Bearer Token</label>
                    <input
                      type="password"
                      placeholder="vps_live_secret_key_..."
                      value={vpsConfig.vpsApiKey}
                      onChange={(e) => setVpsConfig({ ...vpsConfig, vpsApiKey: e.target.value })}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                {vpsTestResult && (
                  <div className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                    vpsTestResult.success ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-rose-50 border-rose-300 text-rose-800"
                  }`}>
                    {vpsTestResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
                    <span className="font-semibold">{vpsTestResult.message}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleTestVpsEndpoint}
                    disabled={isTesting || !vpsConfig.vpsApiUrl}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Test VPS Health Endpoint
                  </button>
                </div>
              </div>

              {/* M-Pesa & Gateway Environment Settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <label className="font-extrabold text-slate-800 block text-xs">M-Pesa Express STK Gateway</label>
                  <select
                    value={vpsConfig.mpesaEnvironment}
                    onChange={(e) => {
                      const mpesaEnvironment = e.target.value as 'sandbox' | 'production';
                      const updated = { ...vpsConfig, mpesaEnvironment };
                      setVpsConfig(updated);
                      saveApiModeConfig({ mpesaEnvironment });
                    }}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium text-slate-800 cursor-pointer"
                  >
                    <option value="production">🟢 Live Daraja Production API (Safaricom Paybill / Till)</option>
                    <option value="sandbox">🧪 Safaricom Daraja Sandbox Test</option>
                  </select>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <label className="font-extrabold text-slate-800 block text-xs">SMS Broadcast Gateway Mode</label>
                  <select
                    value={vpsConfig.smsGatewayMode}
                    onChange={(e) => {
                      const smsGatewayMode = e.target.value as 'simulator' | 'live_at';
                      const updated = { ...vpsConfig, smsGatewayMode };
                      setVpsConfig(updated);
                      saveApiModeConfig({ smsGatewayMode });
                    }}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium text-slate-800 cursor-pointer"
                  >
                    <option value="live_at">📡 Live Eastport College API (Direct SMS Outbound)</option>
                    <option value="simulator">🧪 Simulated SMS Gateway (Local Logs)</option>
                  </select>
                </div>
              </div>

            </div>
          )}

          {activeTab === "credentials" && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-300 p-4 rounded-xl flex items-start justify-between gap-3 text-xs text-amber-950 shadow-xs">
                <div className="flex items-start gap-2.5">
                  <Database className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-extrabold block text-amber-950">If your Supabase Database has no tables yet:</strong>
                    <span>Copy our auto-generated SQL setup script and run it inside your Supabase project's <strong>SQL Editor</strong> to instantly create all 8 database tables (<code className="font-mono text-[10px]">students, staff, parents, fee_bills, fee_receipts, mpesa_stk_transactions, procurement_requisitions, supplier_invoices</code>).</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px] px-3 py-2 rounded-lg shrink-0 flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5 text-amber-200" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSql ? "Copied SQL!" : "Copy SQL Script"}</span>
                </button>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-start gap-3 text-xs text-emerald-900">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-extrabold block text-emerald-950">Supabase Cloud Database Ready</strong>
                  You can connect your project directly by pasting your <strong>Supabase Project URL</strong> and <strong>Anon Public Key</strong> below, or by setting <code className="bg-emerald-100/80 px-1 py-0.5 rounded font-mono">VITE_SUPABASE_URL</code> in environment configuration.
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                    Supabase Project URL
                  </label>
                  <div className="relative">
                    <input
                      type="url"
                      placeholder="https://your-project-id.supabase.co"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
                    />
                    <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                    Supabase Anon Public API Key
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                      value={anonKey}
                      onChange={(e) => setAnonKey(e.target.value)}
                      className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
                    />
                    <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  </div>
                </div>
              </div>

              {testResult && (
                <div className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                  testResult.success
                    ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                    : "bg-rose-50 border-rose-300 text-rose-800"
                }`}>
                  {testResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span className="font-semibold">{testResult.message}</span>
                </div>
              )}

              {/* Save Seed Data to Database Block */}
              <div className="bg-slate-900 text-slate-100 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
                      <UploadCloud className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-white">Sync Registered Schools & Seed Data</h4>
                      <p className="text-[11px] text-slate-400">Sync all registered school profiles, accounts, students, staff, fee receipts, requisitions, and invoices to Supabase database tables.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSyncMockData}
                    disabled={isSyncing}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                    <span>{isSyncing ? "Syncing..." : "Sync Data Now"}</span>
                  </button>
                </div>

                {syncResult && (
                  <div className={`p-3 rounded-lg text-xs space-y-1.5 ${
                    syncResult.success ? "bg-emerald-950/60 border border-emerald-800/80 text-emerald-200" : "bg-rose-950/60 border border-rose-800/80 text-rose-200"
                  }`}>
                    <div className="font-bold flex items-center gap-2">
                      {syncResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
                      <span>{syncResult.message}</span>
                    </div>
                    {syncResult.details && syncResult.details.length > 0 && (
                      <ul className="pl-6 space-y-0.5 text-[11px] list-disc text-slate-300 font-mono">
                        {syncResult.details.map((detail, i) => (
                          <li key={i}>{detail}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={isTesting || !url || !anonKey}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? "animate-spin text-emerald-600" : ""}`} />
                  {isTesting ? "Testing..." : "Test Supabase Connection"}
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Save Configuration
                </button>
              </div>
            </div>
          )}

          {activeTab === "sql" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-800">Database Table DDL Script</h4>
                  <p className="text-[11px] text-slate-500">Run this SQL in your Supabase SQL Editor to create required PostgreSQL tables.</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSql ? "Copied SQL!" : "Copy SQL Script"}</span>
                </button>
              </div>

              <div className="bg-slate-950 text-slate-100 p-4 rounded-xl font-mono text-[11px] max-h-72 overflow-y-auto border border-slate-800 leading-relaxed shadow-inner">
                <pre>{SUPABASE_SQL_SCHEMA}</pre>
              </div>
            </div>
          )}

          {activeTab === "guide" && (
            <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
              <h4 className="font-extrabold text-slate-900 text-sm">How to Connect Supabase Step-by-Step</h4>
              <ol className="space-y-3 list-decimal list-inside">
                <li className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <strong className="text-slate-900">Create a free Supabase project:</strong> Visit <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-emerald-600 underline font-bold inline-flex items-center gap-1">supabase.com <ExternalLink className="w-3 h-3" /></a> and start a new project.
                </li>
                <li className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <strong className="text-slate-900">Copy API keys:</strong> Navigate to <strong>Project Settings → API</strong> in Supabase dashboard. Copy the <strong>Project URL</strong> and <strong>anon public key</strong>.
                </li>
                <li className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <strong className="text-slate-900">Execute SQL schema:</strong> Go to <strong>SQL Editor</strong> in Supabase, paste the script from the <strong>Database SQL Schema</strong> tab above, and click <strong>Run</strong>.
                </li>
              </ol>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-medium">Automatic Execution Switcher & VPS Production Gateway Active</span>
          <button
            type="button"
            onClick={() => {
              handleSave();
              onClose();
            }}
            className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer"
          >
            Done & Apply
          </button>
        </div>
      </div>
    </div>
  );
}
