import React, { useState, useEffect, useCallback } from "react";
import { Database, Server, RefreshCw, Activity, CheckCircle2, AlertCircle, ShieldAlert, Cpu, Wifi } from "lucide-react";
import { formatDate } from "../lib/dateUtils";

interface VpsDatabaseDiagnosticWidgetProps {
  isSuperAdmin: boolean;
}

interface DiagnosticState {
  connected: boolean;
  message: string;
  timestamp: string;
  latencyMs: number;
  socketActive: boolean;
  connectedSocketsCount: number;
  isPinging: boolean;
  errorCount: number;
}

export const VpsDatabaseDiagnosticWidget: React.FC<VpsDatabaseDiagnosticWidgetProps> = ({ isSuperAdmin }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [diag, setDiag] = useState<DiagnosticState>({
    connected: false,
    message: "Initializing VPS Database Diagnostic Ping...",
    timestamp: new Date().toISOString(),
    latencyMs: 0,
    socketActive: false,
    connectedSocketsCount: 0,
    isPinging: false,
    errorCount: 0,
  });

  const pingVpsDatabase = useCallback(async () => {
    setDiag(prev => ({ ...prev, isPinging: true }));
    const startTime = performance.now();

    try {
      const response = await fetch("/api/vps-db-status", {
        method: "GET",
        headers: { "Cache-Control": "no-cache" },
      });
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (response.ok) {
        const data = await response.json();
        setDiag({
          connected: data.connected ?? false,
          message: data.message || "Connected to VPS PostgreSQL Engine",
          timestamp: new Date().toISOString(),
          latencyMs: latency,
          socketActive: data.socketActive ?? true,
          connectedSocketsCount: data.connectedSocketsCount ?? 1,
          isPinging: false,
          errorCount: 0,
        });
      } else {
        setDiag(prev => ({
          ...prev,
          connected: false,
          message: `HTTP ${response.status} - VPS API server error`,
          timestamp: new Date().toISOString(),
          latencyMs: latency,
          isPinging: false,
          errorCount: prev.errorCount + 1,
        }));
      }
    } catch (err: any) {
      const endTime = performance.now();
      setDiag(prev => ({
        ...prev,
        connected: false,
        message: err.message || "Failed to reach Novahost VPS endpoint",
        timestamp: new Date().toISOString(),
        latencyMs: Math.round(endTime - startTime),
        isPinging: false,
        errorCount: prev.errorCount + 1,
      }));
    }
  }, []);

  // Ping interval every 12 seconds for super admins
  useEffect(() => {
    if (!isSuperAdmin) return;

    pingVpsDatabase();

    const interval = setInterval(() => {
      pingVpsDatabase();
    }, 12000);

    return () => clearInterval(interval);
  }, [isSuperAdmin, pingVpsDatabase]);

  if (!isSuperAdmin) {
    return null;
  }

  const getStatusColor = () => {
    if (diag.isPinging) return "bg-amber-500 text-amber-950 border-amber-300";
    if (diag.connected) return "bg-emerald-950 text-emerald-100 border-emerald-800";
    return "bg-rose-950 text-rose-100 border-rose-800";
  };

  const getDotColor = () => {
    if (diag.isPinging) return "bg-amber-400 animate-spin";
    if (diag.connected) return "bg-emerald-400 animate-pulse";
    return "bg-rose-500 animate-ping";
  };

  return (
    <div className="relative inline-block text-left font-sans select-none">
      {/* Diagnostic Header Badge */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-3xs cursor-pointer ${getStatusColor()}`}
        title="Super Admin VPS PostgreSQL Health Monitor"
      >
        <Server className={`w-3.5 h-3.5 shrink-0 ${diag.connected ? "text-emerald-400" : "text-rose-400"}`} />
        <span className="hidden sm:inline font-mono text-[11px] font-semibold tracking-tight">
          VPS DB: {diag.connected ? "ONLINE" : "OFFLINE"}
        </span>
        <span className="sm:hidden font-mono text-[11px]">VPS</span>
        
        {diag.latencyMs > 0 && (
          <span className="text-[10px] font-mono text-slate-300 bg-slate-900/60 px-1.5 py-0.5 rounded border border-slate-700/50">
            {diag.latencyMs}ms
          </span>
        )}

        <span className={`w-2 h-2 rounded-full shrink-0 ${getDotColor()}`}></span>
      </button>

      {/* Popover Diagnostic Telemetry Panel */}
      {isOpen && (
        <>
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          ></div>

          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl z-50 p-4 text-slate-100 font-sans backdrop-blur-md">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
                    VPS PostgreSQL Diagnostics
                  </h4>
                  <p className="text-[10px] text-slate-400 font-mono">Super Admin System Monitor</p>
                </div>
              </div>

              <button
                type="button"
                onClick={pingVpsDatabase}
                disabled={diag.isPinging}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
                title="Ping Database Now"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${diag.isPinging ? "animate-spin text-amber-400" : ""}`} />
              </button>
            </div>

            {/* Live Metrics Grid */}
            <div className="grid grid-cols-2 gap-2 my-3">
              {/* Connection Status */}
              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">
                  Status
                </span>
                <div className="flex items-center gap-1.5 mt-1">
                  {diag.connected ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="text-xs font-bold text-emerald-400">Connected</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="text-xs font-bold text-rose-400">Disconnected</span>
                    </>
                  )}
                </div>
              </div>

              {/* Latency */}
              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">
                  Latency
                </span>
                <div className="flex items-center gap-1.5 mt-1">
                  <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="text-xs font-bold font-mono text-cyan-300">
                    {diag.latencyMs} ms
                  </span>
                </div>
              </div>

              {/* Active WebSockets */}
              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">
                  Connected Sockets
                </span>
                <div className="flex items-center gap-1.5 mt-1">
                  <Wifi className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="text-xs font-bold font-mono text-indigo-300">
                    {diag.connectedSocketsCount} Users Active
                  </span>
                </div>
              </div>

              {/* Last Ping */}
              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">
                  Last Ping
                </span>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-xs font-mono text-slate-300">
                    {formatDate(diag.timestamp)}
                  </span>
                </div>
              </div>
            </div>

            {/* Connection Message / Error Trace */}
            <div className="bg-slate-950/90 p-2.5 rounded-xl border border-slate-800 mb-3 text-[11px] font-mono leading-relaxed">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Diagnostic Output
              </span>
              <p className={diag.connected ? "text-slate-300" : "text-amber-300"}>
                {diag.message}
              </p>
            </div>

            {/* Novahost VPS Config Info */}
            <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800/60 text-[10px] text-slate-400 flex items-center justify-between">
              <span className="truncate">Target: Novahost VPS PostgreSQL (Port 5432)</span>
              <span className="font-mono text-emerald-400/90 font-bold ml-2 shrink-0">Auto-ping: 12s</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
export default VpsDatabaseDiagnosticWidget;
