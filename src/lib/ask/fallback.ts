import { getTiers, getVisibleDesigns } from "@/content";
import type { Design } from "@/content/schema";

/**
 * Answers without any model, for when every free model is busy. Matches the
 * question against the catalogue and the common questions, so the visitor
 * still gets a useful reply with real cards and the right page.
 */

const pkr = (n: number) => `PKR ${new Intl.NumberFormat("en-PK").format(n)}`;

const WORDS: { test: RegExp; pick: (d: Design) => boolean; line: string }[] = [
  { test: /mehndi|mayun|mehendi|haldi|مہندی/i, pick: (d) => d.eventLabels.some((e) => /mehndi/i.test(e)), line: "For a Mehndi, these bring the colour and the dholak:" },
  { test: /baraat|barat|بارات/i, pick: (d) => d.eventLabels.some((e) => /baraat/i.test(e)), line: "For a Baraat night, these feel truly regal:" },
  { test: /walima|valima|waleema|ولیمہ/i, pick: (d) => d.eventLabels.some((e) => /wal[ie]e?ma/i.test(e)), line: "For a Walima, these are elegant and calm:" },
  { test: /nikah|nikkah|نکاح/i, pick: (d) => d.occasions.includes("nikah"), line: "For a Nikah, simple and beautiful:" },
  { test: /dholki|dholak|ڈھولکی/i, pick: (d) => d.occasions.includes("dholki"), line: "For a dholki, here's the fun one:" },
  { test: /engage|mangni|ring|منگنی/i, pick: (d) => d.occasions.includes("engagement"), line: "For an engagement:" },
  { test: /aqiqah|aqeeqa|baby|عقیقہ/i, pick: (d) => d.occasions.includes("aqiqah"), line: "To welcome the little one:" },
  { test: /birthday|bday|saalgirah|سالگرہ/i, pick: (d) => d.occasions.includes("birthday"), line: "For a birthday:" },
  { test: /anniversar/i, pick: (d) => d.occasions.includes("anniversary"), line: "For an anniversary:" },
  { test: /website|web site|site for|ویب سائٹ/i, pick: (d) => d.category === "websites", line: "Here are our website examples, each one live:" },
  { test: /3d|cinematic|walk ?through|virtual|tour/i, pick: (d) => d.category === "cinematic", line: "These are our cinematic 3D worlds, open them and walk around:" },
  { test: /business|corporate|opening|launch|gala|office|company|handover/i, pick: (d) => d.category === "business", line: "For business events:" },
  { test: /wedding|shaadi|shadi|شادی/i, pick: (d) => d.category === "wedding", line: "Our wedding favourites:" },
];

const cards = (list: Design[]) => list.slice(0, 3).map((d) => `[[card:${d.slug}]]`).join("\n");

export function fallbackAnswer(question: string): string {
  const q = question.toLowerCase();
  const designs = getVisibleDesigns();

  const asksPrice = /\b(prices?|pricing|costs?|how much|kitn[ae]|rates?|budget|packages?|qeemat|charges?|padega)\b|قیمت|پیکج|کتنے/.test(q);
  const studioWork = /website|web site|3d|cinematic|walk ?through|virtual|tour/.test(q);
  if (asksPrice && studioWork) {
    return "Websites and cinematic 3D projects are quoted personally, because each one is shaped around your business or venue. Tell the studio what you need and you'll get ideas and a quote: [brief a website](/create/website) or [brief a 3D experience](/create/cinematic). Nothing is charged on the website.";
  }
  if (asksPrice) {
    const tiers = getTiers()
      .filter((t) => !t.quote)
      .map((t) => `**${t.name}** ${pkr(t.price.launch)}: ${t.promise.toLowerCase()}`)
      .join("\n");
    return `Happy to help! Our invitation packages:\n${tiers}\n\nWebsites, cinematic 3D and fully custom designs are quoted personally after a short brief. Nothing is charged on the website. [See the packages](/#packages) or [browse the collection](/invitations).`;
  }
  if (/\b(pay|payment|paying|bank|easypaisa|jazzcash)\b|card se|ادائیگی/.test(q)) {
    return "Nothing is charged on this website. Once you send an order or a brief, the studio confirms everything with you on WhatsApp, call or email and shares the payment details then. Want me to show you some designs first? [Browse the collection](/invitations)";
  }
  if (/\b(contact|number|whatsapp|email|call|calls|phone|reach|baat|human|person|appointment|meeting|meet|consult|consultation|book|schedule)\b|رابطہ|کال/.test(q)) {
    return "Of course! Pick a time that suits you and a designer will call you, free and with no obligation.\n[[callback]]";
  }
  if (/how long|\b(ready|deliver|delivery|days?)\b|kab tak|kitne din|next week|kitna time/.test(q)) {
    return "Template designs are usually ready to preview within 24–48 hours of your details, and personalised editions take 4–7 days. [Pick a design](/invitations) and we'll get going!";
  }
  if (/\b(edit|editor|khud|customi[sz]e|create)\b|own design|design my own|apna design/.test(q)) {
    return "You can design your own right now in our live editor: describe your event, then change the words, colours, fonts, opening animation and music on a phone preview. [Open the editor](/create/card), and when you love it, send it for a quote.";
  }
  if (/\b(rsvp|guests?|map|calendar|urdu|music|countdown)\b/.test(q)) {
    return "Every invitation is a private link that opens on any phone, with RSVP and a private guest list, venue map, add-to-calendar, music, and a one-tap English/Urdu switch. Have a look at one live:\n" + cards(designs.filter((d) => d.showcase));
  }

  const hit = WORDS.find((w) => w.test.test(q));
  if (hit) {
    const list = designs.filter(hit.pick);
    const next = /website/.test(hit.line)
      ? "When you're ready, [send the studio a short brief](/create/website) and they'll come back with ideas and a quote."
      : /3D/.test(hit.line)
        ? "Want one for your own venue or office? [Brief the studio](/create/cinematic) and they'll come back with ideas and a quote."
        : "Open any of them, everything is live. Want me to narrow it down by colours or budget?";
    if (list.length) return `${hit.line}\n${cards(list)}\n\n${next}`;
  }

  return `I'd love to help you find the right one! Here are a few of our favourites:\n${cards(designs.filter((d) => d.showcase))}\n\nTell me the occasion (Mehndi, Baraat, Walima, Nikah, birthday, business event or a website) and the vibe you like, and I'll suggest the perfect match. You can also [browse everything](/invitations).`;
}
