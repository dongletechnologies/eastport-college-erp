/**
 * Academic Transcript PDF Generator (Compatibility Re-Export)
 * Eastport International Training College Portal
 * 
 * Re-exports the unified academic transcript generator from generateTranscriptPDF.ts
 */

export * from "./generateTranscriptPDF";
export { generateUnifiedTranscriptPDF as generateUnifiedReportCardPDF } from "./generateTranscriptPDF";
