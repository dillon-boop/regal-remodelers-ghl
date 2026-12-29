declare global {
  interface Window {
    REGAL_EXPORT_CONFIG?: { apiOrigin?: string; requireExternalApi?: boolean };
  }
}

export function validateApiOrigin(value: string | undefined): string {
  if (!value?.trim()) return "";
  const url = new URL(value.trim());
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("The lead API setting must be an origin, not a credential or URL path.");
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
    throw new Error("The lead API origin must use HTTPS.");
  }
  return url.origin;
}

export function getLeadApiOrigin(): string {
  return validateApiOrigin(typeof window !== "undefined" ? window.REGAL_EXPORT_CONFIG?.apiOrigin : undefined);
}

export function assertLeadApiConfigured(): void {
  if (typeof window !== "undefined" && window.REGAL_EXPORT_CONFIG?.requireExternalApi && !getLeadApiOrigin()) {
    throw new Error("This page's lead service is not connected yet. Please call (225) 810-3388; your form has not been sent.");
  }
}
