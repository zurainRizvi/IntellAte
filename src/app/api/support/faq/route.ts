import { getFaqs } from "@/content";

/** The site's FAQ for Noor's Help & support card. Built once, served from the CDN. */
export const dynamic = "force-static";

export function GET() {
  return Response.json(getFaqs().map((f) => ({ q: f.q, a: f.a })));
}
