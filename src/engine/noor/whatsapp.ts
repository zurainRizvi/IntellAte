function digitsOnly(value: string) {
  return value.replace(/[^\d]/g, "");
}

export function isAndroidDevice() {
  return typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
}

/** Share a message with anyone (no recipient): opens WhatsApp's contact picker. */
export function whatsappShareUrl(message: string): string {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
}

/** Click-to-chat with a specific host number. Callers must hide this when there is no number. */
export function whatsappChatUrl(phone: string, message: string): string {
  return `https://api.whatsapp.com/send?phone=${digitsOnly(phone)}&text=${encodeURIComponent(message)}`;
}

/**
 * Android: prefer the system share sheet (reliable into WhatsApp).
 * Elsewhere, or if sharing fails, the caller lets the real <a href> navigate.
 * Returns true when the share sheet handled it.
 */
export async function shareViaSheet(title: string, message: string): Promise<boolean> {
  if (!isAndroidDevice() || typeof navigator.share !== "function") return false;
  try {
    const data: ShareData = { title, text: message };
    if (typeof navigator.canShare === "function" && !navigator.canShare(data)) return false;
    await navigator.share(data);
    return true;
  } catch (err) {
    return err instanceof Error && err.name === "AbortError";
  }
}
