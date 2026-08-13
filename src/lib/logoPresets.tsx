import React from "react";

// Beautiful predefined SVG presets for school logos and card designs
export interface LogoPreset {
  id: string;
  name: string;
  color: string;
  svgInner: string;
}

export const LOGO_PRESETS: LogoPreset[] = [
  {
    id: "preset-shield",
    name: "Classic Academy Shield",
    color: "#f59e0b", // Amber/Gold
    svgInner: `
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <polygon points="12,7 13.5,10.5 17,11 14.5,13.5 15,17 12,15 9,17 9.5,13.5 7,11 10.5,10.5" fill="currentColor"/>
    `
  },
  {
    id: "preset-laurel",
    name: "Royal Laurel & Crown",
    color: "#00a2e8", // Dongle Ocean Blue
    svgInner: `
      <path d="M6 19c-2-4-1-11 3-14c2 3 2 8-1 14z M18 19c2-4 1-11-3-14c-2 3-2 8 1 14z" fill="currentColor" opacity="0.3"/>
      <path d="M8 18l1-6 3 3 3-3 1 6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="12" cy="7" r="1.5" fill="currentColor"/>
      <circle cx="12" cy="18" r="1" fill="currentColor"/>
    `
  },
  {
    id: "preset-book",
    name: "Pinnacle Book of Knowledge",
    color: "#ef4444", // Crimson Red
    svgInner: `
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <path d="M12 6v8M9 9h6" stroke="currentColor" stroke-width="1.5"/>
    `
  },
  {
    id: "preset-tech",
    name: "Futuristic Tech Hexagon",
    color: "#06b6d4", // Cyan
    svgInner: `
      <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <line x1="12" y1="2" x2="12" y2="8" stroke="currentColor" stroke-width="1.5"/>
      <line x1="12" y1="16" x2="12" y2="22" stroke="currentColor" stroke-width="1.5"/>
      <line x1="3" y1="17" x2="8.5" y2="14" stroke="currentColor" stroke-width="1.5"/>
      <line x1="21" y1="7" x2="15.5" y2="10" stroke="currentColor" stroke-width="1.5"/>
    `
  },
  {
    id: "preset-global",
    name: "Global World Sphere",
    color: "#3b82f6", // Royal Blue
    svgInner: `
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <ellipse cx="12" cy="12" rx="9" ry="3" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <line x1="3" y1="12" x2="21" y2="12" stroke="currentColor" stroke-width="1.2"/>
    `
  },
  {
    id: "preset-compass",
    name: "Zen Compass Windrose",
    color: "#6366f1", // Indigo
    svgInner: `
      <polygon points="12,2 14,10 22,12 14,14 12,22 10,14 2,12 10,10" fill="currentColor"/>
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1" opacity="0.4"/>
    `
  }
];

export interface CardDesignColors {
  bg: string;
  bgHex: string;
  bgEndHex: string;
  isDark: boolean;
  textColor: string;
  primaryColor: string;
  primaryDark: string;
  secondaryColor: string;
  cardStroke: string;
  headerBg: string;
  footerBg: string;
  accentGlow: string;
}

export function getCardDesignColors(style = "navy"): CardDesignColors {
  switch (style) {
    case "emerald":
      return {
        bg: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
        bgHex: "#f8fafc",
        bgEndHex: "#e2e8f0",
        isDark: false,
        textColor: "#0f172a",
        primaryColor: "#00a2e8", // Dongle Bright Blue
        primaryDark: "#001133", // Dongle Deep Navy
        secondaryColor: "#0284c7", // Mid Blue
        cardStroke: "#00a2e8",
        headerBg: "#001133",
        footerBg: "#0f172a",
        accentGlow: "#00a2e815",
      };
    case "crimson":
      return {
        bg: "linear-gradient(135deg, #fffafb 0%, #ffe4e6 100%)",
        bgHex: "#fffafb",
        bgEndHex: "#ffe4e6",
        isDark: false,
        textColor: "#1e293b",
        primaryColor: "#ef4444", // red-500
        primaryDark: "#7f1d1d", // red-900
        secondaryColor: "#dc2626", // red-600
        cardStroke: "#ef4444",
        headerBg: "#7f1d1d",
        footerBg: "#1e293b",
        accentGlow: "#ef444415",
      };
    case "teal":
      return {
        bg: "linear-gradient(135deg, #0f172a 0%, #042f2e 100%)",
        bgHex: "#0f172a",
        bgEndHex: "#042f2e",
        isDark: true,
        textColor: "#f8fafc",
        primaryColor: "#06b6d4", // cyan-500
        primaryDark: "#0d9488", // teal-600
        secondaryColor: "#38bdf8", // sky-400
        cardStroke: "#06b6d4",
        headerBg: "#115e59",
        footerBg: "#0f172a",
        accentGlow: "#06b6d418",
      };
    case "navy":
    default:
      return {
        bg: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)",
        bgHex: "#0f172a",
        bgEndHex: "#1e1b4b",
        isDark: true,
        textColor: "#ffffff",
        primaryColor: "#3b82f6", // blue-500
        primaryDark: "#1e293b", // slate-800
        secondaryColor: "#60a5fa", // blue-400
        cardStroke: "#3b82f6",
        headerBg: "#1e293b",
        footerBg: "#111827",
        accentGlow: "#3b82f615",
      };
  }
}

// Generate Raw SVG path string for specified logoUrl/preset
export function getSchoolLogoSvgRaw(logoUrl: string | undefined, color = "#f59e0b", size = 24, x = 0, y = 0): string {
  const preset = LOGO_PRESETS.find(p => p.id === logoUrl);
  if (preset) {
    return `<g transform="translate(${x}, ${y}) scale(${size / 24})" color="${color}" fill="none" stroke="${color}">${preset.svgInner}</g>`;
  }
  
  if (logoUrl && (logoUrl.startsWith("http") || logoUrl.startsWith("data:") || logoUrl.startsWith("/"))) {
    // Return image element for external custom URLs
    return `<image href="${logoUrl}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet" />`;
  }
  
  // Default fallback: Shield (preset-shield)
  const defaultPreset = LOGO_PRESETS[0];
  return `<g transform="translate(${x}, ${y}) scale(${size / 24})" color="${color}" fill="none" stroke="${color}">${defaultPreset.svgInner}</g>`;
}

interface SchoolLogoProps {
  logoUrl?: string;
  size?: number;
  className?: string;
  color?: string;
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({ logoUrl = "preset-shield", size = 24, className = "", color }) => {
  const preset = LOGO_PRESETS.find(p => p.id === logoUrl);
  
  if (preset) {
    const finalColor = color || preset.color;
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={finalColor}
        className={className}
        style={{ color: finalColor }}
        dangerouslySetInnerHTML={{ __html: preset.svgInner }}
      />
    );
  }
  
  if (logoUrl && (logoUrl.startsWith("http") || logoUrl.startsWith("data:") || logoUrl.startsWith("/"))) {
    return (
      <img
        src={logoUrl}
        alt="School Logo"
        width={size}
        height={size}
        className={`object-contain ${className}`}
        referrerPolicy="no-referrer"
        onError={(e) => {
          // Fallback to shield preset on error
          e.currentTarget.style.display = "none";
        }}
      />
    );
  }
  
  // Fallback to shield preset
  const defaultPreset = LOGO_PRESETS[0];
  const finalColor = color || defaultPreset.color;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={finalColor}
      className={className}
      style={{ color: finalColor }}
      dangerouslySetInnerHTML={{ __html: defaultPreset.svgInner }}
    />
  );
};

export interface BrandOptions {
  fontFamilySans: string;
  fontFamilyDisplay: string;
  badgeStyleClass: string;
  badgeBorderRadius: string;
  reportCardHeaderBg: string;
  reportCardBorder: string;
  reportCardWatermark: string;
  cardShadow: string;
  primaryBrandColor: string;
  secondaryBrandColor: string;
  accentBrandColor: string;
}

export function getSchoolBrandOptions(profile: any): BrandOptions {
  const fontTheme = profile?.themeFont || (profile?.id === "school-2" ? "sleek" : "academic");
  const badgeStyle = profile?.badgeStyle || (profile?.id === "school-2" ? "pill" : "bordered");
  const rcDesign = profile?.reportCardDesign || (profile?.id === "school-2" ? "modern-sleek" : "academic-classic");

  let fontFamilySans = '"Inter", sans-serif';
  let fontFamilyDisplay = '"Space Grotesk", sans-serif';

  if (fontTheme === "academic") {
    fontFamilySans = '"Inter", sans-serif';
    fontFamilyDisplay = '"Playfair Display", Georgia, serif';
  } else if (fontTheme === "modern") {
    fontFamilySans = '"Inter", sans-serif';
    fontFamilyDisplay = '"Space Grotesk", sans-serif';
  } else if (fontTheme === "sleek") {
    fontFamilySans = '"Plus Jakarta Sans", sans-serif';
    fontFamilyDisplay = '"Outfit", sans-serif';
  } else if (fontTheme === "royal") {
    fontFamilySans = '"Cormorant Garamond", serif';
    fontFamilyDisplay = '"Cinzel", serif';
  } else if (fontTheme === "tech") {
    fontFamilySans = '"JetBrains Mono", monospace';
    fontFamilyDisplay = '"JetBrains Mono", monospace';
  } else if (fontTheme === "geometric") {
    fontFamilySans = '"Outfit", sans-serif';
    fontFamilyDisplay = '"Outfit", sans-serif';
  }

  let badgeStyleClass = "px-2 py-0.5 rounded border text-[10px] font-bold";
  let badgeBorderRadius = "rounded-md";
  if (badgeStyle === "pill") {
    badgeStyleClass = "px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs";
    badgeBorderRadius = "rounded-full";
  } else if (badgeStyle === "flat") {
    badgeStyleClass = "px-1.5 py-0.5 rounded-none text-[9px] font-extrabold uppercase tracking-wider";
    badgeBorderRadius = "rounded-none";
  } else if (badgeStyle === "bordered") {
    badgeStyleClass = "px-2 py-0.5 rounded-md border-2 text-[10px] font-bold";
    badgeBorderRadius = "rounded-md";
  } else if (badgeStyle === "shadow") {
    badgeStyleClass = "px-2 py-0.5 rounded-lg shadow-sm border border-slate-100 font-bold text-[10px]";
    badgeBorderRadius = "rounded-lg";
  } else if (badgeStyle === "neon") {
    badgeStyleClass = "px-2 py-0.5 rounded-full font-bold text-[9px] tracking-wide border uppercase ring-1 ring-offset-1";
    badgeBorderRadius = "rounded-full";
  }

  let reportCardHeaderBg = "bg-indigo-900 text-white";
  let reportCardBorder = "border-indigo-200";
  let reportCardWatermark = "🏛️";
  let cardShadow = "shadow-lg";

  if (rcDesign === "academic-classic") {
    reportCardHeaderBg = "bg-slate-950 text-amber-100";
    reportCardBorder = "border-slate-800 border-double border-4";
    reportCardWatermark = "📜";
    cardShadow = "shadow-md border-2 border-slate-900";
  } else if (rcDesign === "modern-sleek") {
    reportCardHeaderBg = "bg-slate-900 text-white";
    reportCardBorder = "border-sky-200 border-solid border";
    reportCardWatermark = "📘";
    cardShadow = "shadow-xl border border-sky-100";
  } else if (rcDesign === "vintage-royal") {
    reportCardHeaderBg = "bg-amber-950 text-amber-200";
    reportCardBorder = "border-amber-700/40 border-dashed border-2";
    reportCardWatermark = "👑";
    cardShadow = "shadow-2xl border-4 border-amber-900/10 bg-amber-50/10";
  } else if (rcDesign === "tech-gradient") {
    reportCardHeaderBg = "bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-cyan-200";
    reportCardBorder = "border-cyan-500/20";
    reportCardWatermark = "⚡";
    cardShadow = "shadow-none border border-indigo-500/30 font-mono";
  } else if (rcDesign === "scholarly-elegant") {
    reportCardHeaderBg = "bg-indigo-950 text-slate-100";
    reportCardBorder = "border-indigo-900/30";
    reportCardWatermark = "🎓";
    cardShadow = "shadow-sm border border-indigo-950/20";
  }

  let primaryBrandColor = "#4f46e5"; // indigo-600
  let secondaryBrandColor = "#00a2e8"; // Dongle Bright Blue
  let accentBrandColor = "#f59e0b"; // amber-500

  if (profile?.studentCardDesign === "emerald") {
    primaryBrandColor = "#001133"; // Analytics Deep Navy
    secondaryBrandColor = "#00a2e8"; // Analytics Sky Blue
    accentBrandColor = "#f59e0b";
  } else if (profile?.studentCardDesign === "crimson") {
    primaryBrandColor = "#b91c1c";
    secondaryBrandColor = "#dc2626";
    accentBrandColor = "#fb7185";
  } else if (profile?.studentCardDesign === "teal") {
    primaryBrandColor = "#0f766e";
    secondaryBrandColor = "#06b6d4";
    accentBrandColor = "#22d3ee";
  } else if (profile?.studentCardDesign === "navy" || !profile?.studentCardDesign) {
    primaryBrandColor = "#001133"; // Analytics Deep Navy
    secondaryBrandColor = "#00a2e8"; // Analytics Sky Blue
    accentBrandColor = "#f59e0b";
  }

  return {
    fontFamilySans,
    fontFamilyDisplay,
    badgeStyleClass,
    badgeBorderRadius,
    reportCardHeaderBg,
    reportCardBorder,
    reportCardWatermark,
    cardShadow,
    primaryBrandColor,
    secondaryBrandColor,
    accentBrandColor,
  };
}

/**
 * Draws the school's configured logo (preset or custom image URL) into a jsPDF document.
 */
export function drawSchoolLogoInPdf(doc: any, logoUrl: string | undefined, cx = 19, cy = 21, size = 12, opacity?: number) {
  const r = size / 2;
  const logoId = logoUrl || "preset-shield";

  if (opacity !== undefined && doc && typeof doc.setGState === "function" && doc.GState) {
    try {
      doc.setGState(new doc.GState({ opacity }));
    } catch (e) {
      // Fallback if GState constructor differs
    }
  }

  if (logoUrl && (logoUrl.startsWith("http") || logoUrl.startsWith("data:") || logoUrl.startsWith("/"))) {
    try {
      let format = "PNG";
      if (logoUrl.includes("image/jpeg") || logoUrl.includes("image/jpg")) format = "JPEG";
      else if (logoUrl.includes("image/png")) format = "PNG";
      else if (logoUrl.includes("image/webp")) format = "WEBP";

      doc.addImage(logoUrl, format, cx - r, cy - r, size, size);
    } catch (e) {
      // Fallback on image draw failure
      doc.setFillColor(251, 191, 36);
      doc.ellipse(cx, cy, r, r, "F");
      doc.setFillColor(15, 23, 42);
      doc.ellipse(cx, cy, r - 0.8, r - 0.8, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(Math.max(4, size / 3));
      doc.text("EIC", cx, cy + 1, { align: "center" });
    }
  } else if (logoId === "preset-shield") {
    // Elegant shield
    doc.setLineWidth(0.8);
    doc.setDrawColor(251, 191, 36); // Gold/Amber
    
    // Draw outer shield contour using segment approximation
    doc.line(cx, cy - r, cx + r - 1, cy - r + 1.5);
    doc.line(cx + r - 1, cy - r + 1.5, cx + r - 1, cy + 1);
    doc.line(cx + r - 1, cy + 1, cx, cy + r);
    doc.line(cx, cy + r, cx - r + 1, cy + 1);
    doc.line(cx - r + 1, cy + 1, cx - r + 1, cy - r + 1.5);
    doc.line(cx - r + 1, cy - r + 1.5, cx, cy - r);
    
    // Draw a star inside
    doc.setFillColor(251, 191, 36);
    doc.circle(cx, cy - 0.5, 1.8, "F");
    doc.setFillColor(255, 255, 255);
    doc.circle(cx, cy - 0.5, 0.8, "F");
  } else if (logoId === "preset-laurel") {
    // Royal Laurel & Crown
    doc.setLineWidth(0.6);
    doc.setDrawColor(0, 162, 232); // Dongle Ocean Blue
    
    // Laurel branches
    doc.ellipse(cx - 2.5, cy, 1.5, 4.5, "S");
    doc.ellipse(cx + 2.5, cy, 1.5, 4.5, "S");
    
    // Clear center
    doc.setFillColor(30, 41, 59); // background slate-800
    doc.circle(cx, cy, 2.5, "F");
    
    // Crown in center
    doc.setFillColor(0, 162, 232);
    doc.triangle(cx - 1.5, cy + 1, cx, cy - 1.5, cx + 1.5, cy + 1, "F");
    doc.circle(cx, cy - 2, 0.6, "F");
  } else if (logoId === "preset-book") {
    // Open Book
    doc.setLineWidth(0.8);
    doc.setDrawColor(239, 68, 68); // Crimson Red
    
    // Left page
    doc.line(cx, cy + r - 2, cx - r + 1, cy + r - 1);
    doc.line(cx - r + 1, cy + r - 1, cx - r + 1, cy - r + 2);
    doc.line(cx - r + 1, cy - r + 2, cx, cy - r + 1);
    doc.line(cx, cy - r + 1, cx, cy + r - 2);
    
    // Right page
    doc.line(cx, cy + r - 2, cx + r - 1, cy + r - 1);
    doc.line(cx + r - 1, cy + r - 1, cx + r - 1, cy - r + 2);
    doc.line(cx + r - 1, cy - r + 2, cx, cy - r + 1);
    
    // Bookmark
    doc.setFillColor(239, 68, 68);
    doc.rect(cx - 0.5, cy - r + 1, 1, 2 * r - 2, "F");
  } else if (logoId === "preset-tech") {
    // Futuristic Tech Hexagon
    doc.setLineWidth(0.8);
    doc.setDrawColor(6, 182, 212); // Cyan
    
    const angle = Math.PI / 3;
    for (let i = 0; i < 6; i++) {
      const x1 = cx + r * Math.cos(i * angle);
      const y1 = cy + r * Math.sin(i * angle);
      const x2 = cx + r * Math.cos((i + 1) * angle);
      const y2 = cy + r * Math.sin((i + 1) * angle);
      doc.line(x1, y1, x2, y2);
    }
    doc.circle(cx, cy, 2.5, "S");
    doc.setFillColor(6, 182, 212);
    doc.circle(cx, cy, 1, "F");
  } else if (logoId === "preset-global") {
    // Global World Sphere
    doc.setLineWidth(0.6);
    doc.setDrawColor(59, 130, 246); // Royal Blue
    
    doc.circle(cx, cy, r - 0.5, "S");
    doc.ellipse(cx, cy, r - 0.5, 2, "S");
    doc.ellipse(cx, cy, 2, r - 0.5, "S");
    doc.line(cx - r + 0.5, cy, cx + r - 0.5, cy);
  } else if (logoId === "preset-compass") {
    // Zen Compass Windrose
    doc.setFillColor(99, 102, 241); // Indigo
    doc.triangle(cx, cy - r, cx - 2, cy, cx + 2, cy, "F");
    doc.triangle(cx, cy + r, cx - 2, cy, cx + 2, cy, "F");
    doc.triangle(cx - r, cy, cx, cy - 2, cx, cy + 2, "F");
    doc.triangle(cx + r, cy, cx, cy - 2, cx, cy + 2, "F");
    
    doc.setLineWidth(0.5);
    doc.setDrawColor(255, 255, 255);
    doc.circle(cx, cy, 1.5, "S");
  } else {
    // Beautiful default crest fallback
    doc.setFillColor(251, 191, 36);
    doc.ellipse(cx, cy, r, r, "F");
    doc.setFillColor(30, 41, 59);
    doc.ellipse(cx, cy, r - 0.7, r - 0.7, "F");
    doc.setFillColor(79, 70, 229);
    doc.ellipse(cx, cy, r - 2, r - 2, "F");
    doc.setFillColor(255, 255, 255);
    doc.circle(cx, cy, 1.2, "F");
  }

  if (opacity !== undefined && doc && typeof doc.setGState === "function" && doc.GState) {
    try {
      doc.setGState(new doc.GState({ opacity: 1.0 }));
    } catch (e) {
      // Fallback
    }
  }
}

/**
 * Utility to add a uniform "Eastport International College • Powered by Dongle Technologies" footer to every page of a jsPDF document.
 */
export function addDongleFooterToPdf(doc: any, schoolName?: string) {
  if (!doc) return;
  try {
    const totalPages = typeof doc.getNumberOfPages === "function"
      ? doc.getNumberOfPages()
      : (doc.internal && typeof doc.internal.getNumberOfPages === "function" ? doc.internal.getNumberOfPages() : 1);

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      doc.setPage(pageNum);
      const width = doc.internal.pageSize.getWidth();
      const height = doc.internal.pageSize.getHeight();

      // Skip small ID cards / badges (height < 120mm) to prevent overlapping text on ID cards
      if (height < 120) continue;

      const collegeName = schoolName || "Eastport International College";
      let lineY: number;
      let textY1: number;
      let textY2: number;
      let marginX = 10;

      if (height >= 250) {
        // A4 Portrait format (height ~ 297mm)
        lineY = height - 15;
        textY1 = height - 11;
        textY2 = height - 7;
      } else if (height >= 180) {
        // A4 Landscape format (height ~ 210mm)
        lineY = height - 16;
        textY1 = height - 12;
        textY2 = height - 8;
      } else {
        // Smaller formats like A5
        lineY = height - 12;
        textY1 = height - 8.5;
        textY2 = height - 5;
        marginX = 6;
      }

      // Draw thin top divider line safely inside frame
      doc.setDrawColor(203, 213, 225); // slate-300
      doc.setLineWidth(0.3);
      doc.line(marginX, lineY, width - marginX, lineY);

      // Left column: College Info & Contacts
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.2);
      doc.setTextColor(30, 41, 59); // slate-800
      doc.text(`${collegeName.toUpperCase()} • Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD`, marginX, textY1);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(5.5);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text("Tel: +254 757 478 077 / +254 787 185 959   |   Email: eastportinternationalcollege@gmail.com   |   Web: www.eastportinternationalcollege.co.ke", marginX, textY2);

      // Right column: Accreditation & Page Number
      const rightX = width - marginX;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6);
      doc.setTextColor(180, 83, 9); // amber-700
      doc.text("TVETA REG: TVETA/MIS/2018/3421", rightX, textY1, { align: "right" });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(5.5);
      doc.setTextColor(71, 85, 105); // slate-600
      doc.text(`Official Document   |   Page ${pageNum} of ${totalPages}`, rightX, textY2, { align: "right" });
    }
  } catch (err) {
    console.error("Error drawing Eastport College footer in PDF", err);
  }
}

/**
 * Standardized PDF Header generator for official college documents
 */
export function drawStandardPdfHeader(doc: any, options: { profile?: any; title: string; docRef?: string; subtitle?: string }) {
  if (!doc) return;
  try {
    const width = doc.internal.pageSize.getWidth();
    const profile = options.profile || {};
    const schName = (profile.name || "Eastport International College").toUpperCase();
    const schMotto = profile.motto || "Excellence in Tertiary Education, Leadership & Innovation";
    const schAddress = profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, P.O. Box 2112 - 20200, Kericho Town CBD, Kenya";
    const schPhone = profile.phone || "+254 757 478 077 / +254 787 185 959";
    const schEmail = profile.email || "eastportinternationalcollege@gmail.com";
    const schWebsite = profile.website || "www.eastportinternationalcollege.co.ke";
    const logoUrl = profile.logoUrl;

    const margin = 7;
    const bandHeight = 30;

    // Header Band Background Navy
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(margin, margin, width - margin * 2, bandHeight, "F");

    // School Crest Logo
    drawSchoolLogoInPdf(doc, logoUrl, margin + 14, margin + 15, 14);

    // Left Details
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(schName, margin + 24, margin + 10);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(251, 191, 36); // Amber Gold
    doc.text(`"${schMotto.toUpperCase()}"`, margin + 24, margin + 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.setTextColor(226, 232, 240);
    doc.text(`${schAddress}   |   Tel: ${schPhone}`, margin + 24, margin + 20);
    doc.text(`Email: ${schEmail}   |   Web: ${schWebsite}`, margin + 24, margin + 25);

    // Right Details
    const rightX = width - margin - 5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text(options.title.toUpperCase(), rightX, margin + 10, { align: "right" });

    if (options.docRef || options.subtitle) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(203, 213, 225);
      doc.text(options.docRef || options.subtitle || "", rightX, margin + 16, { align: "right" });
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    doc.setTextColor(251, 191, 36);
    doc.text(`TVETA REG: TVETA/MIS/2018/3421`, rightX, margin + 21, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Printed: ${new Date().toLocaleDateString("en-KE")}`, rightX, margin + 26, { align: "right" });
  } catch (err) {
    console.error("Error drawing standard PDF header", err);
  }
}

export const addEastportFooterToPdf = addDongleFooterToPdf;
export const addCollegeFooterToPdf = addDongleFooterToPdf;

