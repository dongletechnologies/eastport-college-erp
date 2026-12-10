/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * ERP Screen Viewport Simulator Modal
 * Eastport International College (EITC)
 * 
 * Provides live, authentic multi-device viewport testing for the ERP:
 * - Mobile Phone (375px iPhone / Android with Touch Frame & Dynamic Island)
 * - Tablet (768px iPad / Android Tablet with Camera Bezel)
 * - Laptop (1280px MacBook / Standard Display)
 * - Desktop Widescreen (1440px)
 * - Device Rotation (Portrait & Landscape)
 * - Live Reload & New Window Launcher
 */

import React, { useState } from "react";
import {
  Monitor,
  Laptop,
  Tablet,
  Smartphone,
  RotateCw,
  RefreshCw,
  ExternalLink,
  X,
  Eye,
  Check,
  Maximize2
} from "lucide-react";

export type ViewportDeviceMode = "mobile" | "tablet" | "laptop" | "desktop";

interface ErpScreenViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab?: string;
}

export const ErpScreenViewModal: React.FC<ErpScreenViewModalProps> = ({
  isOpen,
  onClose,
  currentTab = "dashboard"
}) => {
  const [deviceMode, setDeviceMode] = useState<ViewportDeviceMode>("mobile");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [previewKey, setPreviewKey] = useState(0);

  if (!isOpen) return null;

  const toggleOrientation = () => {
    setOrientation((prev) => (prev === "portrait" ? "landscape" : "portrait"));
  };

  // Dimensions computation
  const getDeviceDimensions = () => {
    if (deviceMode === "mobile") {
      return orientation === "portrait"
        ? { width: 385, height: 812, label: "375 × 812px (Mobile Portrait)" }
        : { width: 812, height: 385, label: "812 × 375px (Mobile Landscape)" };
    }
    if (deviceMode === "tablet") {
      return orientation === "portrait"
        ? { width: 768, height: 980, label: "768 × 1024px (Tablet Portrait)" }
        : { width: 1024, height: 720, label: "1024 × 768px (Tablet Landscape)" };
    }
    if (deviceMode === "laptop") {
      return { width: 1280, height: 800, label: "1280 × 800px (Laptop Standard)" };
    }
    return { width: 1440, height: 880, label: "1440 × 900px (Desktop Widescreen)" };
  };

  const currentDims = getDeviceDimensions();

  // Target URL for preview (keeps current tab context without "#")
  const targetUrl = `/portal?erp_preview=true${currentTab !== "dashboard" ? `&tab=${encodeURIComponent(currentTab)}` : ""}`;

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-between p-2 sm:p-4 animate-fadeIn overflow-hidden select-none font-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Controller Bar */}
      <div className="w-full max-w-6xl bg-slate-900 border border-slate-800 text-white rounded-2xl p-3 sm:px-5 sm:py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xl shrink-0 z-20">
        
        {/* Left: Branding & Active Viewport Badge */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Eye className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-xs sm:text-sm tracking-wide text-white uppercase">
                ERP Screen Viewport Simulator
              </h3>
              <span className="text-[9px] font-black bg-indigo-500 text-white px-2 py-0.5 rounded-full uppercase">
                Live Interactive
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Testing active viewport: <strong className="font-mono text-amber-300 font-bold">{currentDims.label}</strong>
            </p>
          </div>
        </div>

        {/* Center: Device Form-Factor Buttons */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {/* Mobile */}
          <button
            type="button"
            onClick={() => setDeviceMode("mobile")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              deviceMode === "mobile"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
            title="Switch to Mobile Smartphone View (375px)"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile</span>
          </button>

          {/* Tablet */}
          <button
            type="button"
            onClick={() => setDeviceMode("tablet")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              deviceMode === "tablet"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
            title="Switch to Tablet / iPad View (768px)"
          >
            <Tablet className="w-3.5 h-3.5" />
            <span>Tablet</span>
          </button>

          {/* Laptop */}
          <button
            type="button"
            onClick={() => setDeviceMode("laptop")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              deviceMode === "laptop"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
            title="Switch to Laptop View (1280px)"
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>Laptop</span>
          </button>

          {/* Desktop */}
          <button
            type="button"
            onClick={() => setDeviceMode("desktop")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              deviceMode === "desktop"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
            title="Switch to Desktop Widescreen View (1440px)"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop</span>
          </button>
        </div>

        {/* Right Actions: Rotate, Reload, Popout, Close */}
        <div className="flex items-center gap-2">
          {(deviceMode === "mobile" || deviceMode === "tablet") && (
            <button
              type="button"
              onClick={toggleOrientation}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg text-xs font-bold border border-slate-700 cursor-pointer transition-all"
              title={`Rotate Device to ${orientation === "portrait" ? "Landscape" : "Portrait"}`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="capitalize hidden sm:inline">{orientation}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setPreviewKey((k) => k + 1)}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 cursor-pointer transition-all"
            title="Reload Viewport Frame"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => window.open(targetUrl, "_blank")}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 cursor-pointer transition-all"
            title="Open Live ERP in New Full Browser Tab"
          >
            <ExternalLink className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg cursor-pointer transition-colors"
            title="Close Simulator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Device Stage Container */}
      <div className="flex-1 w-full flex items-center justify-center p-2 sm:p-4 overflow-auto">
        <div
          style={{
            width: `${currentDims.width}px`,
            maxWidth: "96vw",
            height: `${Math.min(currentDims.height, window.innerHeight - 130)}px`
          }}
          className={`relative bg-slate-900 shadow-2xl transition-all duration-300 flex flex-col overflow-hidden ${
            deviceMode === "mobile"
              ? "rounded-[44px] border-[10px] border-slate-800 ring-2 ring-slate-700"
              : deviceMode === "tablet"
              ? "rounded-[32px] border-[8px] border-slate-800 ring-2 ring-slate-700"
              : deviceMode === "laptop"
              ? "rounded-2xl border-[6px] border-slate-700 ring-1 ring-slate-600"
              : "rounded-xl border-4 border-slate-700 ring-1 ring-slate-600"
          }`}
        >
          {/* Mobile Hardware Top Notch / Dynamic Island */}
          {deviceMode === "mobile" && orientation === "portrait" && (
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-4 bg-slate-950 rounded-full z-30 flex items-center justify-center shadow-inner pointer-events-none">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-800 shrink-0" />
            </div>
          )}

          {/* Tablet Camera Dot */}
          {deviceMode === "tablet" && (
            <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-slate-950 border border-slate-800 z-30 pointer-events-none" />
          )}

          {/* Embedded Live ERP Iframe */}
          <iframe
            key={previewKey}
            src={targetUrl}
            title="Eastport College ERP Live Responsive View"
            className="w-full h-full border-0 bg-white"
          />

          {/* Mobile Bottom Home Bar Indicator */}
          {deviceMode === "mobile" && (
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-28 h-1 bg-slate-600 rounded-full z-30 pointer-events-none" />
          )}
        </div>
      </div>

      {/* Bottom Hint Footer */}
      <footer className="text-center text-[11px] text-slate-400 py-1 font-medium shrink-0">
        Eastport College ERP is 100% responsive across mobile (<span className="text-amber-300 font-mono">375px</span>), tablet (<span className="text-amber-300 font-mono">768px</span>), laptop (<span className="text-amber-300 font-mono">1280px</span>), and desktop (<span className="text-amber-300 font-mono">1440px+</span>).
      </footer>
    </div>
  );
};
