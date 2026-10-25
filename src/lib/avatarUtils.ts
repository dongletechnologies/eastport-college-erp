import { EASTPORT_OFFICIAL_LOGO_BASE64 } from "./eastportLogoBase64";

export const DEFAULT_INSTITUTIONAL_LOGO = "/eastport_logo.png";

/**
 * Returns a high quality portrait photo URL for dossiers, ID cards, and user accounts.
 * If photoUrl is present and non-empty, returns photoUrl.
 * Otherwise, defaults strictly to the official Eastport International College school logo.
 */
export function getProfilePhotoUrl(
  name?: string,
  gender?: string,
  roleOrType?: string,
  photoUrl?: string
): string {
  if (photoUrl && photoUrl.trim().length > 5) {
    return photoUrl.trim();
  }

  // Institutional default is always the official Eastport International College school logo
  return DEFAULT_INSTITUTIONAL_LOGO;
}

/**
 * Asynchronously converts any image URL (relative path, remote HTTP/HTTPS, or blob)
 * to a base64 Data URL. If conversion is prevented by browser CORS or network issues,
 * gracefully falls back to the embedded institutional base64 logo so SVG rendering
 * to canvas never throws a SecurityError or taint the canvas.
 */
export async function resolveImageToDataUrl(url?: string): Promise<string> {
  if (!url || typeof url !== "string") {
    return EASTPORT_OFFICIAL_LOGO_BASE64;
  }

  const trimmed = url.trim();
  if (trimmed.startsWith("data:image")) {
    return trimmed;
  }

  return new Promise<string>((resolve) => {
    let resolved = false;
    const safeResolve = (dataUri: string) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timer);
        resolve(dataUri || EASTPORT_OFFICIAL_LOGO_BASE64);
      }
    };

    const timer = setTimeout(() => {
      safeResolve(EASTPORT_OFFICIAL_LOGO_BASE64);
    }, 3500);

    const tryBlobFetch = () => {
      fetch(trimmed, { mode: "cors" })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.blob();
        })
        .then((blob) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === "string" && reader.result.startsWith("data:image")) {
              safeResolve(reader.result);
            } else {
              safeResolve(EASTPORT_OFFICIAL_LOGO_BASE64);
            }
          };
          reader.onerror = () => safeResolve(EASTPORT_OFFICIAL_LOGO_BASE64);
          reader.readAsDataURL(blob);
        })
        .catch(() => safeResolve(EASTPORT_OFFICIAL_LOGO_BASE64));
    };

    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width || 120;
        canvas.height = img.naturalHeight || img.height || 150;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL("image/png");
          if (dataUrl && dataUrl.startsWith("data:image")) {
            safeResolve(dataUrl);
            return;
          }
        }
      } catch (err) {
        console.warn("Canvas toDataURL failed, attempting blob fetch:", err);
      }
      tryBlobFetch();
    };

    img.onerror = () => {
      tryBlobFetch();
    };

    img.src = trimmed;
  });
}

