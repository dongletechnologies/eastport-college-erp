/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * ERP Screen Viewport Controller & Multi-Device Simulator
 * Eastport International College (EITC)
 * 
 * Allows administrators and developers to test, inspect, and operate the live ERP
 * across all major viewport form-factors:
 * - Native Full Screen (100% Fluid Breakpoints)
 * - Desktop Widescreen (1440px)
 * - Standard Laptop (1280px)
 * - Tablet / iPad (768px Portrait & Landscape)
 * - Mobile Phone (375px iPhone / Android Portrait & Landscape)
 */

import React, { useState, useEffect } from "react";
import {
  Monitor,
  Laptop,
  Tablet,
  Smartphone,
  Maximize2,
  Minimize2,
  RotateCw,
  X,
  Sliders,
  Check,
  Eye,
  Info,
  Sparkles
} from "lucide-react";

export type ErpScreenViewport = "native" | "desktop" | "laptop" | "tablet" | "mobile";
export type ErpDisplayDensity = "compact" | "normal" | "comfortable";

interface ErpScreenViewControllerProps {
  activeViewport: ErpScreenViewport;
  onSelectViewport: (vp: ErpScreenViewport) => void;
  orientation: "portrait" | "landscape";
  onToggleOrientation: () => void;
  density: ErpDisplayDensity;
  onSelectDensity: (d: ErpDisplayDensity) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const ErpScreenViewController: React.FC<ErpScreenViewControllerProps> = ({
  activeViewport,
  onSelectViewport,
  orientation,
  onToggleOrientation,
  density,
  onSelectDensity,
  isOpen,
  onClose
}) => {
  const [windowDimensions, setWindowDimensions] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 1440,
    height: typeof window !== "undefined" ? window.innerHeight : 900
  });

  useEffect(() => {
    const handleResize = () => {
      setWindowDimensions({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!isOpen) return null;

  // Resolve active Tailwind breakpoint label
  const getBreakpointLabel = (w: number) => {
    if (w >= 1536) return "2xl (Ultra Wide)";
    if (w >= 1280) return "xl (Large Desktop)";
    if (w >= 1024) return "lg (Desktop / Laptop)";
    if (w >= 768) return "md (Tablet Landscape)";
    if (w >= 640) return "sm (Tablet Portrait)";
    return "xs (Mobile Phone)";
  };

  const getEffectiveViewportDimensions = () => {
    switch (activeViewport) {
      case "mobile":
        return orientation === "portrait" ? { w: 375, h: 812 } : { w: 812, h: 375 };
      case "tablet":
        return orientation === "portrait" ? { w: 768, h: 1024 } : { w: 1024, h: 768 };
      case "laptop":
        return { w: 1280, h: 800 };
      case "desktop":
        return { w: 1440, h: 900 };
      case "native":
      default:
        return { w: windowDimensions.width, h: windowDimensions.height };
    }
  };

  const currentDims = getEffectiveViewportDimensions();

  return (
    <aside
      aria-label="ERP Screen Viewport Simulator"
      className="bg-slate-900 text-white border-b-2 border-indigo-500 shadow-xl px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs z-[80] shrink-0 font-sans animate-fadeIn select-none"
    >
      {/* Left info badge */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="flex items-center gap-1.5 bg-indigo-950/80 border border-indigo-400/40 px-2.5 py-1 rounded-lg text-indigo-200 font-bold text-[11px] shadow-inner">
          <Eye className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          <span>ERP Screen View Simulator</span>
        </div>

        <div className="text-[11px] text-slate-300 font-medium flex items-center gap-1.5 flex-wrap">
          <span>Active:</span>
          <span className="font-mono font-bold text-amber-300 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
            {currentDims.w} × {currentDims.h}px
          </span>
          <span className="text-slate-400 font-mono text-[10px]">
            [{getBreakpointLabel(currentDims.w)}]
          </span>
        </div>
      </div>

      {/* Center Viewport Selector Buttons */}
      <div className="flex items-center gap-1.5 bg-slate-950/70 p-1 rounded-xl border border-slate-800 shadow-inner flex-wrap">
        {/* 1. Native Full Screen (100% Fluid) */}
        <button
          type="button"
          onClick={() => onSelectViewport("native")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
            activeViewport === "native"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800"
          }`}
          title="Native 100% Full Screen Browser View"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Full Fluid</span>
        </button>

        {/* 2. Desktop Widescreen (1440px) */}
        <button
          type="button"
          onClick={() => onSelectViewport("desktop")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
            activeViewport === "desktop"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800"
          }`}
          title="1440px Desktop Widescreen Screen View"
        >
          <Monitor className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Desktop</span>
          <span className="text-[9.5px] font-mono text-indigo-200">1440px</span>
        </button>

        {/* 3. Laptop View (1280px) */}
        <button
          type="button"
          onClick={() => onSelectViewport("laptop")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
            activeViewport === "laptop"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800"
          }`}
          title="1280px Standard Laptop Display View (MacBook / PC)"
        >
          <Laptop className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Laptop</span>
          <span className="text-[9.5px] font-mono text-indigo-200">1280px</span>
        </button>

        {/* 4. Tablet View (768px) */}
        <button
          type="button"
          onClick={() => onSelectViewport("tablet")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
            activeViewport === "tablet"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800"
          }`}
          title="768px Tablet / iPad Display View"
        >
          <Tablet className="w-3.5 h-3.5" />
          <span>Tablet</span>
          <span className="text-[9.5px] font-mono text-indigo-200">768px</span>
        </button>

        {/* 5. Mobile View (375px) */}
        <button
          type="button"
          onClick={() => onSelectViewport("mobile")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
            activeViewport === "mobile"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800"
          }`}
          title="375px Smartphone View (iPhone / Android Touch)"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Mobile</span>
          <span className="text-[9.5px] font-mono text-indigo-200">375px</span>
        </button>
      </div>

      {/* Right Controls: Orientation, Density, and Close */}
      <div className="flex items-center gap-2">
        {/* Rotate orientation for mobile / tablet */}
        {(activeViewport === "mobile" || activeViewport === "tablet") && (
          <button
            type="button"
            onClick={onToggleOrientation}
            className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg text-[11px] font-bold border border-slate-700 transition-all cursor-pointer"
            title={`Rotate Device to ${orientation === "portrait" ? "Landscape" : "Portrait"}`}
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="capitalize">{orientation}</span>
          </button>
        )}

        {/* Display Density Switcher */}
        <div className="hidden lg:flex items-center gap-1 bg-slate-800/80 px-2 py-0.5 rounded-lg border border-slate-700 text-[10.5px]">
          <span className="text-slate-400">Density:</span>
          {(["compact", "normal", "comfortable"] as ErpDisplayDensity[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onSelectDensity(d)}
              className={`px-1.5 py-0.5 rounded capitalize font-medium cursor-pointer transition-colors ${
                density === d ? "bg-indigo-600 text-white font-bold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        {/* Close Viewport Simulator Bar */}
        <button
          type="button"
          onClick={() => {
            onSelectViewport("native");
            onClose();
          }}
          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          title="Close Simulator & Return to Standard Full View"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
