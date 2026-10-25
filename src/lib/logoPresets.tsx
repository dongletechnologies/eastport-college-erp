import React from "react";
import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "./eastportLogoBase64";

export { EASTPORT_OFFICIAL_LOGO_BASE64 };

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
    color: "#00a2e8", // Eastport Ocean Blue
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
        primaryColor: "#00a2e8", // Eastport Bright Blue
        primaryDark: "#001133", // Eastport Deep Navy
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

// Generate Raw SVG path / image string for specified logoUrl or default logo
export function getSchoolLogoSvgRaw(logoUrl: string | undefined, color = "#f59e0b", size = 24, x = 0, y = 0): string {
  const targetLogo = logoUrl && (logoUrl.startsWith("http") || logoUrl.startsWith("data:") || logoUrl.startsWith("/"))
    ? logoUrl
    : EASTPORT_OFFICIAL_LOGO_BASE64;
    
  return `<image href="${targetLogo}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet" />`;
}

interface SchoolLogoProps {
  logoUrl?: string;
  size?: number;
  className?: string;
  color?: string;
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({ logoUrl, size, className = "" }) => {
  const finalSrc = logoUrl && (logoUrl.startsWith("http") || logoUrl.startsWith("data:") || logoUrl.startsWith("/"))
    ? logoUrl
    : "/eastport_logo.png";
    
  return (
    <img
      src={finalSrc}
      alt="Eastport International Training College Logo"
      width={size}
      height={size}
      className={`object-contain ${className}`}
      style={size ? { width: `${size}px`, height: `${size}px` } : undefined}
      referrerPolicy="no-referrer"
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
  let reportCardWatermark = "OFFICIAL";
  let cardShadow = "shadow-lg";

  if (rcDesign === "academic-classic") {
    reportCardHeaderBg = "bg-slate-950 text-amber-100";
    reportCardBorder = "border-slate-800 border-double border-4";
    reportCardWatermark = "ACADEMIC RECORD";
    cardShadow = "shadow-md border-2 border-slate-900";
  } else if (rcDesign === "modern-sleek") {
    reportCardHeaderBg = "bg-slate-900 text-white";
    reportCardBorder = "border-sky-200 border-solid border";
    reportCardWatermark = "AUTHENTICATED";
    cardShadow = "shadow-xl border border-sky-100";
  } else if (rcDesign === "vintage-royal") {
    reportCardHeaderBg = "bg-amber-950 text-amber-200";
    reportCardBorder = "border-amber-700/40 border-dashed border-2";
    reportCardWatermark = "EXCELLENCE";
    cardShadow = "shadow-2xl border-4 border-amber-900/10 bg-amber-50/10";
  } else if (rcDesign === "tech-gradient") {
    reportCardHeaderBg = "bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-cyan-200";
    reportCardBorder = "border-cyan-500/20";
    reportCardWatermark = "VERIFIED";
    cardShadow = "shadow-none border border-indigo-500/30 font-mono";
  } else if (rcDesign === "scholarly-elegant") {
    reportCardHeaderBg = "bg-indigo-950 text-slate-100";
    reportCardBorder = "border-indigo-900/30";
    reportCardWatermark = "EASTPORT";
    cardShadow = "shadow-sm border border-indigo-950/20";
  }

  let primaryBrandColor = "#4f46e5"; // indigo-600
  let secondaryBrandColor = "#00a2e8"; // Eastport Bright Blue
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
  const finalLogo = logoUrl && (logoUrl.startsWith("data:") || logoUrl.startsWith("http") || logoUrl.startsWith("/"))
    ? logoUrl
    : EASTPORT_OFFICIAL_LOGO_BASE64;

  if (opacity !== undefined && doc && typeof doc.setGState === "function" && doc.GState) {
    try {
      doc.setGState(new doc.GState({ opacity }));
    } catch (e) {
      // Fallback
    }
  }

  // Draw crisp white backing disc with subtle gold border for contrast
  if (opacity === undefined || opacity >= 0.8) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.circle(cx, cy, r + 0.3, "F");
      doc.setDrawColor(245, 158, 11);
      doc.setLineWidth(0.2);
      doc.circle(cx, cy, r + 0.3, "S");
    } catch (e) {}
  }

  try {
    let format = "PNG";
    if (finalLogo.includes("image/jpeg") || finalLogo.includes("image/jpg")) format = "JPEG";
    else if (finalLogo.includes("image/png")) format = "PNG";
    else if (finalLogo.includes("image/webp")) format = "WEBP";

    doc.addImage(finalLogo, format, cx - r, cy - r, size, size, undefined, "NONE");
  } catch (e) {
    console.error("Error drawing school logo image in PDF", e);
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
 * Draws the official college central crest watermark onto a jsPDF document.
 * Drawn with high visual clarity (opacity ~0.14) so that it is clearly visible
 * even over white or tinted cards, while preserving 100% legibility of text and tables.
 */
export function drawOfficialDocumentWatermark(
  doc: any,
  options?: {
    opacity?: number;
    size?: number;
    cx?: number;
    cy?: number;
    logoUrl?: string;
  }
) {
  if (!doc) return;
  try {
    const width = doc.internal.pageSize.getWidth();
    const height = doc.internal.pageSize.getHeight();
    if (height < 120) return; // skip ID cards / small badges

    const isLandscape = width > height;
    const defaultSize = isLandscape ? Math.min(width * 0.32, 100) : Math.min(width * 0.46, 92);
    const size = options?.size ?? defaultSize;
    const cx = options?.cx ?? width / 2;
    const cy = options?.cy ?? height / 2;
    const opacity = options?.opacity ?? 0.14;

    const rawLogo = options?.logoUrl;
    const finalLogo = rawLogo && (rawLogo.startsWith("data:") || rawLogo.startsWith("http") || rawLogo.startsWith("/"))
      ? rawLogo
      : EASTPORT_OFFICIAL_LOGO_BASE64;

    doc.saveGraphicsState?.();
    if (typeof doc.setGState === "function" && doc.GState) {
      doc.setGState(new doc.GState({ opacity }));
    }

    let format = "PNG";
    if (finalLogo.includes("image/jpeg") || finalLogo.includes("image/jpg")) format = "JPEG";
    else if (finalLogo.includes("image/png")) format = "PNG";
    else if (finalLogo.includes("image/webp")) format = "WEBP";

    doc.addImage(finalLogo, format, cx - size / 2, cy - size / 2, size, size, undefined, "NONE");
    doc.restoreGraphicsState?.();
  } catch (err) {
    console.warn("Error drawing official document watermark in PDF", err);
  }
}

/**
 * Utility to add a uniform "Eastport International College (EPIC)" footer and
 * prominent institutional center watermark to every page of a jsPDF document.
 */
export function addEastportCollegeFooterToPdf(doc: any, schoolName?: string) {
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

      let activeProf: any = null;
      try {
        activeProf = EastportCollegeDatabase.get("profile");
        if (!activeProf && typeof localStorage !== "undefined") {
          const raw = localStorage.getItem("eastport_college_profile");
          if (raw) activeProf = JSON.parse(raw);
        }
      } catch {}
      activeProf = activeProf || {};

      // 1. Draw Central Institutional Watermark Logo on top of cards so it remains clearly visible
      drawOfficialDocumentWatermark(doc, { logoUrl: activeProf.logoUrl });

      const collegeName = schoolName || activeProf.name || "Eastport International Training College";
      const collegeAddress = activeProf.address || "Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD";
      const collegePhone = activeProf.phone || "0757 478 077 / 0787 185 959";
      const collegeEmail = activeProf.email || "info@eastportinternationalcollege.ac.ke";
      const tvetaReg = activeProf.moeRegNumber || "TVETA/REG/COLLEGE/00341";
      let lineY: number;
      let textY1: number;
      let textY2: number;
      let marginX = 8;

      if (height >= 250) {
        // A4 Portrait format (height ~ 297mm, frame bottom at 290mm)
        lineY = height - 19;
        textY1 = height - 14.5;
        textY2 = height - 10.5;
        marginX = 10;
      } else if (height >= 180) {
        // A4 Landscape format (height ~ 210mm, frame bottom at 204mm)
        lineY = height - 18;
        textY1 = height - 13.5;
        textY2 = height - 9.5;
        marginX = 10;
      } else {
        // Smaller formats like A5 (height ~ 148mm)
        lineY = height - 14;
        textY1 = height - 10;
        textY2 = height - 6.5;
        marginX = 8;
      }

      // Draw thin top divider line safely inside page margin
      doc.setDrawColor(203, 213, 225); // slate-300
      doc.setLineWidth(0.3);
      doc.line(marginX, lineY, width - marginX, lineY);

      // Left column: College Info & Contacts
      doc.setFont("helvetica", "bold");
      doc.setFontSize(5.8);
      doc.setTextColor(30, 41, 59); // slate-800
      doc.text(`${collegeName.toUpperCase()} • ${collegeAddress}`, marginX, textY1, { maxWidth: width - marginX * 2 - 60 });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(5.2);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text(`Tel: ${collegePhone}   |   Email: ${collegeEmail}`, marginX, textY2, { maxWidth: width - marginX * 2 - 60 });

      // Right column: Accreditation, Page Number & Eastport International Training College ERP
      const rightX = width - marginX;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(5.8);
      doc.setTextColor(180, 83, 9); // amber-700
      doc.text(`TVETA REG: ${tvetaReg}`, rightX, textY1, { align: "right" });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(5.2);
      doc.setTextColor(30, 58, 138); // navy blue
      doc.text(`Powered by Dongle Technologies   |   Page ${pageNum} of ${totalPages}`, rightX, textY2, { align: "right" });
    }
  } catch (err) {
    console.error("Error drawing Eastport College footer in PDF", err);
  }
}

/**
 * Standardized PDF Header generator for official college documents
 * Clean, modern, unified institutional header without heavy solid color fills.
 */
export function drawStandardPdfHeader(doc: any, options: { profile?: any; title: string; docRef?: string; subtitle?: string }) {
  if (!doc) return;
  try {
    const width = doc.internal.pageSize.getWidth();
    const isA5 = width < 160;
    const profile = options.profile || {};
    const schName = (profile.name || "Eastport International Training College").toUpperCase();
    const schMotto = profile.motto || "Excellence in Professional Skills, Technology & Innovation";
    const schAddress = profile.address || "Chai Plaza 2nd Floor, Kenyatta Street, P.O. Box 2112 - 20200, Kericho CBD";
    const schPhone = profile.phone || "0757 478 077 / 0787 185 959";
    const schEmail = profile.email || "Info@eastportinternationalcollege.ac.ke";
    const schMoeReg = profile.moeRegNumber || "TVETA/REG/COLLEGE/00341";
    const logoUrl = profile.logoUrl;

    const margin = isA5 ? 5.5 : 7;
    const bandHeight = isA5 ? 26 : 28;

    // Clean subtle header container (White background with top accent bar)
    doc.setFillColor(255, 255, 255);
    doc.rect(margin, margin, width - margin * 2, bandHeight, "F");

    // Top Accent Bars (Institutional Navy 1.2mm + Gold 0.4mm)
    doc.setFillColor(15, 23, 42); // Navy
    doc.rect(margin, margin, width - margin * 2, 1.2, "F");
    doc.setFillColor(217, 119, 6); // Gold
    doc.rect(margin, margin + 1.2, width - margin * 2, 0.4, "F");

    // Bottom subtle divider
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.setLineWidth(0.4);
    doc.line(margin, margin + bandHeight, width - margin, margin + bandHeight);

    // School Crest Logo
    const logoSize = isA5 ? 11 : 13;
    const logoX = margin + (isA5 ? 8 : 10);
    const logoY = margin + bandHeight / 2 + 0.8;
    drawSchoolLogoInPdf(doc, logoUrl, logoX, logoY, logoSize);

    // Left Details
    const textX = margin + (isA5 ? 18 : 23);
    const rightMargin = width - margin - (isA5 ? 4 : 6);
    const maxLeftWidth = isA5 ? 75 : 115;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(isA5 ? 9.5 : 11);
    doc.setTextColor(15, 23, 42); // Crisp slate-900
    doc.text(schName, textX, margin + (isA5 ? 6.5 : 7.5), { maxWidth: maxLeftWidth });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(isA5 ? 5.5 : 6.2);
    doc.setTextColor(180, 83, 9); // Amber Gold
    doc.text(`"${schMotto.toUpperCase()}"`, textX, margin + (isA5 ? 10.5 : 12.0), { maxWidth: maxLeftWidth });

    const schKraPin = profile.kraPin || "P051892341Z";
    const schNemis = profile.nemisCode || "TVET-COL-10023";
    const schKnec = profile.knecCode || "401002";

    doc.setFont("helvetica", "bold");
    doc.setFontSize(isA5 ? 4.8 : 5.2);
    doc.setTextColor(51, 65, 85); // Slate-700
    doc.text(`TVETA Accredited Institution  •  ${schMoeReg}  •  KNEC CENTRE: ${schKnec}`, textX, margin + (isA5 ? 14.5 : 16.2), { maxWidth: maxLeftWidth });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(isA5 ? 4.2 : 4.6);
    doc.setTextColor(100, 116, 139); // Slate-500
    doc.text(`Campus: ${schAddress}`, textX, margin + (isA5 ? 18.0 : 20.2), { maxWidth: maxLeftWidth });
    doc.text(`Tel: ${schPhone}   |   Email: ${schEmail}   |   KRA PIN: ${schKraPin}`, textX, margin + (isA5 ? 21.8 : 24.5), { maxWidth: maxLeftWidth });

    // Right Details Box / Document Identity Badge
    doc.setFont("helvetica", "bold");
    doc.setFontSize(isA5 ? 8.0 : 9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(options.title.toUpperCase(), rightMargin, margin + (isA5 ? 7.0 : 8.0), { align: "right" });

    if (options.docRef || options.subtitle) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(isA5 ? 5.8 : 6.5);
      doc.setTextColor(180, 83, 9); // Gold accent
      doc.text(options.docRef || options.subtitle || "", rightMargin, margin + (isA5 ? 11.5 : 13.0), { align: "right" });
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(isA5 ? 5.0 : 5.6);
    doc.setTextColor(71, 85, 105);
    doc.text(`NEMIS: ${schNemis}`, rightMargin, margin + (isA5 ? 15.5 : 17.5), { align: "right" });
    doc.text(`Printed: ${new Date().toLocaleDateString("en-KE")}`, rightMargin, margin + (isA5 ? 19.5 : 22.0), { align: "right" });
  } catch (err) {
    console.error("Error drawing standard PDF header", err);
  }
}

export const addEastportFooterToPdf = addEastportCollegeFooterToPdf;
export const addCollegeFooterToPdf = addEastportCollegeFooterToPdf;
export const addDongleFooterToPdf = addEastportCollegeFooterToPdf;

