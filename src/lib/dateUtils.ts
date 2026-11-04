/**
 * Utility functions for date formatting across the application.
 * Enforces Day-Month-Year (DD/MM/YYYY) as the authoritative date presentation format.
 */

/**
 * Formats a date string, Date object, or numeric timestamp
 * (e.g. "2026-10-15", "2026-10-15 08:30 AM", "2026-10-15T12:00:00Z", or Date)
 * to dd/mm/yyyy format (e.g. "15/10/2026" or "15/10/2026 08:30 AM").
 * If the input is empty or invalid, returns a fallback or the original string.
 */
export function formatDateDDMMYYYY(
  dateInput?: string | Date | number | null,
  fallback: string = "-"
): string {
  if (!dateInput && dateInput !== 0) return fallback;

  // Handle Date objects
  if (dateInput instanceof Date) {
    if (isNaN(dateInput.getTime())) return fallback;
    const day = String(dateInput.getDate()).padStart(2, "0");
    const month = String(dateInput.getMonth() + 1).padStart(2, "0");
    const year = dateInput.getFullYear();
    return `${day}/${month}/${year}`;
  }

  // Handle numeric timestamps
  if (typeof dateInput === "number") {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return fallback;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  // Handle string inputs
  if (typeof dateInput !== "string") return fallback;
  const trimmed = dateInput.trim();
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

  // Check if string is already dd/mm/yyyy or dd-mm-yyyy
  if (/^\d{2}[/-]\d{2}[/-]\d{4}/.test(trimmed)) {
    return trimmed.replace(/-/g, "/");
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
 * Short alias for formatDateDDMMYYYY (always starts with Day, then Month, then Year)
 */
export const formatDate = formatDateDDMMYYYY;
export const formatDateTime = formatDateDDMMYYYY;

/**
 * Strips any time component and returns strictly DD/MM/YYYY
 */
export function formatDateOnly(
  dateInput?: string | Date | number | null,
  fallback: string = "-"
): string {
  const formatted = formatDateDDMMYYYY(dateInput, fallback);
  if (formatted === fallback) return fallback;
  return formatted.split(" ")[0];
}
