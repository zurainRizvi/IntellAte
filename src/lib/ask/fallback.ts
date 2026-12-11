import { getTiers, getVisibleDesigns } from "@/content";
import type { Design } from "@/content/schema";
import { languageOf, wantsCall, wantsReport, wantsSupport, type Lang } from "./knowledge";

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

/**
 * The reply for a clear problem report or general help request. These don't
 * need the model: the card does the work, so the answer is instant, in the
 * visitor's language, and can't go astray.
 */
export function supportReply(kind: "report" | "support" | "callback", question: string): string {
  const lang = languageOf(question);
  const t = (en: string, ru: string, ur: string) => (lang === "Roman Urdu" ? ru : lang === "Urdu script" ? ur : en);
  if (kind === "callback") {
    return t(
      "Of course! Pick a time that suits you and a designer will call you, free and with no obligation.\n[[callback]]",
      "Bilkul! Apni marzi ka waqt chun lein, hamara designer aapko call karega. Bilkul muft, koi pabandi nahi.\n[[callback]]",
      "بالکل! اپنی مرضی کا وقت چن لیں، ہمارا ڈیزائنر آپ کو کال کرے گا۔ بالکل مفت، کوئی پابندی نہیں۔\n[[callback]]",
    );
  }
  return kind === "report"
    ? t(
        "Sorry about that! Tell me what went wrong and it goes straight to the studio. A screenshot helps if you have one.\n[[report]]",
        "Maazrat, aapko takleef hui! Neeche bata dein kya hua, yeh seedha studio tak pohanch jayega. Screenshot ho to zaroor lagayein.\n[[report]]",
        "معذرت، آپ کو تکلیف ہوئی! نیچے بتا دیں کیا ہوا، یہ سیدھا اسٹوڈیو تک پہنچ جائے گا۔ اسکرین شاٹ ہو تو ضرور لگائیں۔\n[[report]]",
      )
    : t(
        "Happy to help! Most answers are in [our FAQ](/#faq): how soon your invitation is ready, how to pay, RSVPs, and changing things after sending. Can't find yours? Just ask me here, or tap **Schedule a call** at the top of this chat to talk to a designer.",
        "Zaroor madad karungi! Zyada tar jawab [hamare FAQ](/#faq) mein hain: card kitni jaldi tayyar hota hai, payment kaise hoti hai, RSVP, aur bhejne ke baad badlaav. Wahan na mile to mujh se yahin poochein, ya designer se baat ke liye is chat ke upar **Schedule a call** dabayein.",
        "ضرور مدد کروں گی! زیادہ تر جواب [ہمارے سوال و جواب](/#faq) میں ہیں: کارڈ کتنی جلدی تیار ہوتا ہے، ادائیگی، آر ایس وی پی، اور بھیجنے کے بعد تبدیلی۔ وہاں نہ ملے تو مجھ سے یہیں پوچھیں، یا ڈیزائنر سے بات کے لیے اس چیٹ کے اوپر **Schedule a call** دبائیں۔",
      );
}

export function fallbackAnswer(question: string, lang: Lang = languageOf(question)): string {
  const q = question.toLowerCase();
  /** The same answer in the visitor's language. */
  const t = (en: string, ru: string, ur: string) => (lang === "Roman Urdu" ? ru : lang === "Urdu script" ? ur : en);
  const designs = getVisibleDesigns();

  if (wantsReport(question)) return supportReply("report", question);
  if (wantsSupport(question)) return supportReply("support", question);
  // A design they named: what it is, and its card.
  const named = designs.find((d) => q.includes(d.title.toLowerCase()) || new RegExp(`\\b${d.slug.replace(/-/g, "[ -]?")}\\b`).test(q));
  const editing = /\b(edit|editor|khud|customi[sz]e|change|badal)/.test(q);
  if (named && !editing && !/\b(prices?|cost|how much|kitn[ae]|qeemat)\b/.test(q)) {
    return t(
      `**${named.title}**: ${named.summary}\n[[card:${named.slug}]]\n\nOpen it on the card above to see it live, or tap **Order** when you're ready.`,
      `**${named.title}**: ${named.summary}\n[[card:${named.slug}]]\n\nUpar card khol kar live dekhein, ya tayyar hon to **Order** dabayein.`,
      `**${named.title}**: ${named.summary}\n[[card:${named.slug}]]\n\nاوپر کارڈ کھول کر لائیو دیکھیں، یا تیار ہوں تو **Order** دبائیں۔`,
    );
  }
  // How ordering works, step by step.
  if (/\b(order|ordering|steps?|process|kaise|kese)\b|how do i (get|buy|book|start)|آرڈر|طریقہ/.test(q) && !wantsCall(question)) {
    return t(
      "Here's how it works:\n1. Open a design you like in [the collection](/invitations).\n2. Tap **Order** on it (or **Make it yours** to change it first).\n3. Add your names, dates and venue, then send it.\n4. The studio messages you on WhatsApp to confirm and share payment details. Nothing is charged on the website.",
      "Aise hota hai:\n1. [Saare designs](/invitations) mein se pasand ka design kholein.\n2. Us par **Order** dabayein (ya pehle badalne ke liye **Make it yours**).\n3. Apne naam, tareekh aur venue likh kar bhej dein.\n4. Studio aapko WhatsApp par confirm karega aur payment ki details dega. Website par koi payment nahi hoti.",
      "طریقہ یہ ہے:\n1. [سارے ڈیزائن](/invitations) میں سے پسند کا ڈیزائن کھولیں۔\n2. اس پر **Order** دبائیں۔\n3. اپنے نام، تاریخ اور جگہ لکھ کر بھیج دیں۔\n4. اسٹوڈیو آپ کو واٹس ایپ پر کنفرم کرے گا اور ادائیگی کی تفصیل دے گا۔",
    );
  }
  const asksPrice = /\b(prices?|pricing|costs?|how much|kitn[ae]|rates?|budget|packages?|qeemat|charges?|padega)\b|قیمت|پیکج|کتنے/.test(q);
  const studioWork = /website|web site|3d|cinematic|walk ?through|virtual|tour/.test(q);
  if (asksPrice && studioWork) {
    return t(
      "Websites and cinematic 3D projects are quoted personally, because each one is shaped around your business or venue. Tell the studio what you need and you'll get ideas and a quote: [brief a website](/create/website) or [brief a 3D experience](/create/cinematic). Nothing is charged on the website.",
      "Websites aur cinematic 3D projects ki qeemat har kaam ke hisaab se alag batayi jaati hai. Studio ko bata dein aapko kya chahiye, aapko ideas aur quote mil jayega: [website ka brief bhejein](/create/website) ya [3D ka brief bhejein](/create/cinematic). Website par koi payment nahi hoti.",
      "ویب سائٹ اور سنیمیٹک تھری ڈی کی قیمت ہر کام کے حساب سے الگ بتائی جاتی ہے۔ اسٹوڈیو کو بتا دیں آپ کو کیا چاہیے: [ویب سائٹ کا بریف بھیجیں](/create/website) یا [تھری ڈی کا بریف بھیجیں](/create/cinematic)۔ ویب سائٹ پر کوئی ادائیگی نہیں ہوتی۔",
    );
  }
  if (asksPrice) {
    const tiers = getTiers()
      .filter((t) => !t.quote)
      .map((t) => `**${t.name}** ${pkr(t.price.launch)}: ${t.promise.toLowerCase()}`)
      .join("\n");
    return t(
      `Happy to help! Our invitation packages:\n${tiers}\n\nWebsites, cinematic 3D and fully custom designs are quoted personally after a short brief. Nothing is charged on the website. [See the packages](/#packages) or [browse the collection](/invitations).`,
      `Zaroor! Hamare invitation packages:\n${tiers}\n\nWebsites, cinematic 3D aur bilkul custom designs ki qeemat brief ke baad batayi jaati hai. Website par koi payment nahi hoti. [Packages dekhein](/#packages) ya [saare designs dekhein](/invitations).`,
      `ضرور! ہمارے انویٹیشن پیکجز:\n${tiers}\n\nویب سائٹ، سنیمیٹک تھری ڈی اور کسٹم ڈیزائن کی قیمت بریف کے بعد بتائی جاتی ہے۔ ویب سائٹ پر کوئی ادائیگی نہیں ہوتی۔ [پیکجز دیکھیں](/#packages) یا [سارے ڈیزائن دیکھیں](/invitations)۔`,
    );
  }
  if (/\b(pay|payment|paying|bank|easypaisa|jazzcash)\b|card se|ادائیگی/.test(q)) {
    return t(
      "Nothing is charged on this website. Once you send an order or a brief, the studio confirms everything with you on WhatsApp, call or email and shares the payment details then. Want me to show you some designs first? [Browse the collection](/invitations)",
      "Is website par koi payment nahi hoti. Order ya brief bhejne ke baad studio aap se WhatsApp, call ya email par sab confirm karta hai aur tab payment ki details deta hai. Pehle kuch designs dikhaun? [Saare designs dekhein](/invitations)",
      "اس ویب سائٹ پر کوئی ادائیگی نہیں ہوتی۔ آرڈر بھیجنے کے بعد اسٹوڈیو آپ سے واٹس ایپ، کال یا ای میل پر سب کنفرم کرتا ہے اور تب ادائیگی کی تفصیل دیتا ہے۔ [سارے ڈیزائن دیکھیں](/invitations)",
    );
  }
  if (wantsCall(question) || /\b(contact|number|whatsapp|email|call|calls|phone|reach|baat|human|person|appointment|meeting|meet|consult|consultation|book|schedule)\b|رابطہ|کال/.test(q)) {
    return t(
      "Of course! Pick a time that suits you and a designer will call you, free and with no obligation.\n[[callback]]",
      "Bilkul! Apni marzi ka waqt chun lein, hamara designer aapko call karega. Bilkul muft, koi pabandi nahi.\n[[callback]]",
      "بالکل! اپنی مرضی کا وقت چن لیں، ہمارا ڈیزائنر آپ کو کال کرے گا۔ بالکل مفت، کوئی پابندی نہیں۔\n[[callback]]",
    );
  }
  if (/how long|\b(ready|deliver|delivery|days?)\b|kab tak|kitne din|next week|kitna time/.test(q)) {
    return t(
      "Template designs are usually ready to preview within 24–48 hours of your details, and personalised editions take 4–7 days. [Pick a design](/invitations) and we'll get going!",
      "Ready-made designs aam tor par details milne ke 24–48 ghante mein preview ke liye tayyar ho jaate hain, aur personalised designs 4–7 din lete hain. [Design chunein](/invitations) aur hum kaam shuru kar dete hain!",
      "تیار ڈیزائن عام طور پر تفصیل ملنے کے ۲۴ سے ۴۸ گھنٹوں میں تیار ہو جاتے ہیں، اور ذاتی ڈیزائن ۴ سے ۷ دن لیتے ہیں۔ [ڈیزائن چنیں](/invitations)!",
    );
  }
  if (/\b(edit|editor|khud|customi[sz]e|create)\b|own design|design my own|apna design/.test(q)) {
    // A named design opens in the editor as it is.
    const named = designs.find((d) => d.engine === "noor" && (q.includes(d.title.toLowerCase()) || new RegExp(`\\b${d.slug.replace(/-/g, "[ -]?")}\\b`).test(q)));
    if (named) {
      return t(
        `Yes! Open [${named.title} in the editor](/create/card?from=${named.slug}) and you can change the names, words, colours, music and more on a live phone preview. When you love it, send it to the studio for a quote.\n[[card:${named.slug}]]`,
        `Bilkul! [${named.title} ko editor mein kholein](/create/card?from=${named.slug}) aur naam, alfaaz, rang aur music live preview par badlein. Pasand aaye to quote ke liye studio ko bhej dein.\n[[card:${named.slug}]]`,
        `بالکل! [${named.title} کو ایڈیٹر میں کھولیں](/create/card?from=${named.slug}) اور نام، الفاظ، رنگ اور موسیقی بدلیں۔\n[[card:${named.slug}]]`,
      );
    }
    return t(
      "You can design your own right now in our live editor: describe your event, then change the words, colours, fonts, opening animation and music on a phone preview. [Open the editor](/create/card), and when you love it, send it for a quote.",
      "Aap abhi hamare live editor mein apna card khud bana sakte hain: apne event ke baare mein likhein, phir alfaaz, rang, fonts, animation aur music phone preview par badlein. [Editor kholein](/create/card), aur pasand aaye to quote ke liye bhej dein.",
      "آپ ابھی ہمارے لائیو ایڈیٹر میں اپنا کارڈ خود بنا سکتے ہیں: اپنے ایونٹ کے بارے میں لکھیں، پھر الفاظ، رنگ، فونٹ اور موسیقی بدلیں۔ [ایڈیٹر کھولیں](/create/card)۔",
    );
  }
  if (/\b(rsvp|guests?|map|calendar|urdu|music|countdown)\b/.test(q)) {
    return (
      t(
        "Every invitation is a private link that opens on any phone, with RSVP and a private guest list, venue map, add-to-calendar, music, and a one-tap English/Urdu switch. Have a look at one live:\n",
        "Har invitation ek private link hai jo kisi bhi phone par khulta hai, RSVP aur guest list, venue ka map, calendar, music aur English/Urdu switch ke saath. Ek live dekhiye:\n",
        "ہر انویٹیشن ایک پرائیویٹ لنک ہے جو کسی بھی فون پر کھلتا ہے، آر ایس وی پی، نقشہ، کیلنڈر، موسیقی اور اردو/انگریزی کے ساتھ۔ ایک لائیو دیکھیے:\n",
      ) + cards(designs.filter((d) => d.showcase))
    );
  }

  const hit = WORDS.find((w) => w.test.test(q));
  if (hit) {
    const list = designs.filter(hit.pick);
    const next = /website/.test(hit.line)
      ? "When you're ready, [send the studio a short brief](/create/website) and they'll come back with ideas and a quote."
      : /3D/.test(hit.line)
        ? "Want one for your own venue or office? [Brief the studio](/create/cinematic) and they'll come back with ideas and a quote."
        : t(
            "Open any of them, everything is live. Want me to narrow it down by colours or budget?",
            "Koi bhi khol kar dekhein, sab live hain. Rang ya budget ke hisaab se aur chhaant dun?",
            "کوئی بھی کھول کر دیکھیں، سب لائیو ہیں۔ رنگ یا بجٹ کے حساب سے اور چھانٹ دوں؟",
          );
    const line = t(hit.line, "Yeh designs dekhiye:", "یہ ڈیزائن دیکھیے:");
    if (list.length) return `${line}\n${cards(list)}\n\n${lang === "English" || !/website|3D/.test(hit.line) ? next : t("", "Jab tayyar hon, studio ko brief bhej dein, woh ideas aur quote bhejenge.", "جب تیار ہوں، اسٹوڈیو کو بریف بھیج دیں۔")}`;
  }

  const picks = cards(designs.filter((d) => d.showcase));
  return t(
    `I'd love to help you find the right one! Here are a few of our favourites:\n${picks}\n\nTell me the occasion (Mehndi, Baraat, Walima, Nikah, birthday, business event or a website) and the vibe you like, and I'll suggest the perfect match. You can also [browse everything](/invitations).`,
    `Main aapko behtareen design dhoondne mein madad karungi! Yeh hamare kuch pasandeeda hain:\n${picks}\n\nMujhe event bata dein (Mehndi, Baraat, Walima, Nikah, birthday, business ya website) aur kaisa andaaz pasand hai, main perfect design bataungi. [Saare designs dekhein](/invitations).`,
    `میں آپ کو بہترین ڈیزائن ڈھونڈنے میں مدد کروں گی! یہ ہمارے کچھ پسندیدہ ہیں:\n${picks}\n\nمجھے ایونٹ بتا دیں (مہندی، بارات، ولیمہ، نکاح، سالگرہ یا بزنس) اور کیسا انداز پسند ہے۔ [سارے ڈیزائن دیکھیں](/invitations)۔`,
  );
}
