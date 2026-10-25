/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Direct High-Fidelity PDF Printing Utility
 * Eastport International College (EITC)
 * TVETA Accredited Institution | TVETA/REG/COLLEGE/00341
 * 
 * Replaces popup 'about:blank' HTML printing with direct vector PDF printing.
 * Guarantees 100% pixel-perfect identity between printed paper and downloaded PDFs.
 */

import { jsPDF } from "jspdf";

/**
 * Direct PDF printer that sends a jsPDF instance straight to the browser printer dialog.
 * Eliminates 'about:blank' completely by printing through native PDF blob channels.
 */
export function printDirectPdf(doc: jsPDF, documentTitle: string = "Official_Document"): void {
  try {
    // 1. Enable standard PDF auto-print instruction inside document catalog
    if (typeof (doc as any).autoPrint === "function") {
      (doc as any).autoPrint();
    }

    // 2. Generate PDF binary blob & object URL
    const blob = doc.output("blob");
    const blobUrl = URL.createObjectURL(blob);

    // 3. Create hidden iframe to silently trigger native print dialog without opening empty about:blank windows
    const iframe = document.createElement("iframe");
    iframe.name = `print_frame_${Date.now()}`;
    iframe.title = documentTitle;
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    iframe.src = blobUrl;

    document.body.appendChild(iframe);

    let printed = false;
    const triggerPrint = () => {
      if (printed) return;
      printed = true;
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.warn("Hidden iframe direct print fallback to blob window:", err);
        const printWindow = window.open(blobUrl, "_blank");
        if (printWindow) {
          printWindow.document.title = documentTitle;
        }
      } finally {
        setTimeout(() => {
          try {
            if (iframe.parentNode) {
              document.body.removeChild(iframe);
            }
            URL.revokeObjectURL(blobUrl);
          } catch {}
        }, 60000);
      }
    };

    iframe.onload = () => {
      setTimeout(triggerPrint, 300);
    };

    // Safety fallback timer if onload doesn't fire for application/pdf in certain browsers
    setTimeout(triggerPrint, 1000);
  } catch (e) {
    console.error("Direct PDF print failed, falling back to download", e);
    doc.save(`${documentTitle}.pdf`);
  }
}
