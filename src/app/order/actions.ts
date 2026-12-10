"use server";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { orderRequestSchema, type OrderRequest } from "@/content/schema";

export type OrderActionState =
  | { ok: true; id: string; stored: boolean }
  | { ok: false; error: string }
  | null;

const field = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" && v !== "" ? v : undefined;
};

/**
 * Validates an order request and gives it a reference.
 * Local development keeps a JSON copy in .data/orders; hosted deployments have
 * no writable store yet, so the buyer completes the hand-off on WhatsApp/email.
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

  let stored = false;
  if (process.env.NODE_ENV !== "production") {
    try {
      const inboxDir = path.join(process.cwd(), ".data", "orders");
      await mkdir(inboxDir, { recursive: true });
      await writeFile(path.join(inboxDir, `${id}.json`), JSON.stringify(payload, null, 2), "utf8");
      stored = true;
    } catch {
      stored = false;
    }
  }

  return { ok: true, id, stored };
}
