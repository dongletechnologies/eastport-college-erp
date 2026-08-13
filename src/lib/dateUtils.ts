/**
 * Utility functions for date formatting across the application.
 */

/**
 * Formats a date string (e.g. "2026-08-06", "2026-08-06 08:30 AM", or "2026-08-06T12:00:00Z") 
 * to dd/mm/yyyy format (e.g. "06/08/2026 08:30 AM").
 * If the input is empty or invalid, returns a fallback or the original string.
 */
export function formatDateDDMMYYYY(dateStr?: string | null, fallback: string = "-"): string {
  if (!dateStr || typeof dateStr !== "string") return fallback;
  
  // Trim white spaces
  const trimmed = dateStr.trim();
  if (!trimmed) return fallback;

  // Check if string matches YYYY-MM-DD or YYYY/MM/DD with optional time tail
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(.*)$/);
  if (isoMatch) {
    const yyyy = isoMatch[1];
    const mm = isoMatch[2].padStart(2, "0");
    const dd = isoMatch[3].padStart(2, "0");
    let rest = isoMatch[4] ? isoMatch[4].replace(/^T/, " ") : "";
    rest = rest.replace(/\.000Z$/, "").replace(/Z$/, "");
    return `${dd}/${mm}/${yyyy}${rest}`;
  }

  // Check if string is already dd/mm/yyyy
  if (/^\d{2}\/\d{2}\/\d{4}/.test(trimmed)) {
    return trimmed;
  }

  // Fallback: try parsing using JavaScript Date object
  try {
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    }
  } catch {
    // Ignore errors
  }

  return trimmed;
}

/**
 * Short alias for formatDateDDMMYYYY
 */
export const formatDate = formatDateDDMMYYYY;
export const formatDateTime = formatDateDDMMYYYY;

