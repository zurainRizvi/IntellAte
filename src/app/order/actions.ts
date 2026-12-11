"use server";

import { orderRequestSchema, type OrderRequest } from "@/content/schema";
import { deliver, inboxConfigured } from "@/lib/inbox";

export type OrderActionState =
  | { ok: true; id: string; stored: boolean }
  | { ok: false; error: string }
  | null;

const field = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" && v !== "" ? v : undefined;
};

/**
 * Validates an order request, gives it a reference and sends it to the owner's
 * inbox (Sheet row + email, with where the buyer came from). The owner then
 * contacts the buyer; the 50% advance is arranged by the owner directly.
 */
export async function submitOrderRequest(_prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  const raw = {
    source: field(formData, "source") ?? "design",
    designSlug: field(formData, "designSlug"),
    tier: field(formData, "tier"),
    edition: field(formData, "edition"),
    occasion: field(formData, "occasion"),
    eventCount: field(formData, "eventCount"),
    names: field(formData, "names"),
    eventDate: field(formData, "eventDate"),
    style: field(formData, "style"),
    colors: field(formData, "colors"),
    notes: field(formData, "notes"),
    cardDraft: field(formData, "cardDraft"),
    contactName: field(formData, "contactName"),
    contactEmail: field(formData, "contactEmail"),
    contactPhone: field(formData, "contactPhone"),
    preferredChannel: field(formData, "preferredChannel"),
  };

  const parsed = orderRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue ? `${issue.path.join(".") || "Form"}: ${issue.message}` : "Please check the form and try again." };
  }
  if (parsed.data.source === "design" && !parsed.data.designSlug) {
    return { ok: false, error: "Choose a design or switch to a custom request." };
  }

  const id = `IA-${Date.now().toString(36).toUpperCase()}`;
  const payload: OrderRequest & { id: string; receivedAt: string } = { ...parsed.data, id, receivedAt: new Date().toISOString() };

  const d = parsed.data;
  const result = await deliver(id, {
    id,
    receivedAt: payload.receivedAt,
    kind: d.source === "design" ? "order" : "custom order",
    title: `${d.source === "design" ? `Order · ${d.designSlug}` : "Custom order"} · ${d.names ?? d.contactName}`,
    contact: { contactName: d.contactName, contactPhone: d.contactPhone, contactEmail: d.contactEmail, preferredChannel: d.preferredChannel, notes: d.notes },
    files: [],
    summary: [
      d.designSlug ? `Design: ${d.designSlug}` : "",
      d.tier ? `Tier: ${d.tier} (${d.edition})` : "",
      d.occasion ? `Occasion: ${d.occasion}` : "",
      d.eventCount ? `Events: ${d.eventCount}` : "",
      d.names ? `Names: ${d.names}` : "",
      d.eventDate ? `Date(s): ${d.eventDate}` : "",
      d.style ? `Style: ${d.style}` : "",
      d.colors ? `Colours: ${d.colors}` : "",
      d.cardDraft ? `Card changes: ${d.cardDraft.slice(0, 1500)}` : "",
    ].filter(Boolean),
    order: payload,
  });
  if (!result.delivered && !result.stored) {
    console.error(`[order] ${id} not delivered${inboxConfigured() ? "" : ": REQUEST_INBOX_URL is not set"}`);
    return { ok: false, error: "We couldn't send your order just now. Please try again in a few minutes." };
  }
  const stored = result.delivered || result.stored;

  return { ok: true, id, stored };
}
