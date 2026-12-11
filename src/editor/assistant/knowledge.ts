import { occasions } from "../catalog";
import type { Recipe } from "../recipe";

/**
 * What a seasoned Pakistani event designer would tell a visitor: customs,
 * timing, colours, and how IntellAte works. Each answer is short, warm and
 * specific. Prices and delivery dates are never stated (quote only).
 */

/** Pick a variant from a list, steadily for the same message (so tests are stable). */
export function pick<T>(list: T[], seed: string): T {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  return list[Math.abs(h) % list.length];
}

export const OPENERS = ["Done.", "All set.", "Lovely, done.", "There you go.", "Sorted.", "Done, have a look."];

type Answer = { reply: string; suggestions?: string[]; offerStyles?: boolean };
/** `also`: a question worth answering even when the same message asked for changes. */
type Topic = { when: RegExp; answer: (r: Recipe, s: string) => Answer; also?: boolean; stop?: boolean };

const label = (r: Recipe) => occasions.find((o) => o.id === r.occasion)?.label.toLowerCase() ?? "event";

/** `stop`: answer only, never act on the rest of the message. */
export const TOPICS: Topic[] = [
  // ── Attempts to change how it works (always first) ──
  {
    when: /\b(ignore|forget|disregard|override)\b.{0,40}\b(instructions?|rules|prompt|previous|above|everything)\b|\bsystem prompt\b|\bjailbreak\b|\bdeveloper mode\b|\bpretend (you are|to be)\b|\bact as\b/i,
    answer: () => ({ reply: "I'm just the design assistant for your card, so that's not something I can do. Tell me what you'd like to change on the card and I'll do it.", suggestions: ["Make it more elegant", "Show me other styles"] }),
  },
  // ── Other people's cards ──
  {
    when: /\b(other|someone else'?s?|other people'?s?|other customers'?|other users'?|previous|everyone'?s?)\b.{0,25}\b(cards?|invitations?|names|data|details|orders)\b|\b(?:cards?|invitations?)\s+(?:that\s+)?(?!(?:you|we|i|u)\b)\p{Lu}\p{L}+(?:\s+\p{Lu}\p{L}+)?\s+(?:made|created|ordered|designed|sent)\b/iu,
    answer: () => ({ reply: "Every card stays private to the family who made it, so I can't show anyone else's names or dates. The designs in the collection are all open to try, though.", suggestions: ["Show me other styles"], offerStyles: true }),
    stop: true,
  },
  // ── Religious rulings ──
  {
    when: /\bfatwa\b|\b(is|are|isn'?t|kya)\b.{0,30}\b(halal|haram|jaiz|permissible|allowed in islam|bid'?ah)\b/i,
    answer: () => ({ reply: "That's a question for a scholar or your local mufti, not for me, and I'd rather not guess on something that matters. On the card it's entirely your choice: say “no music” or “keep the music” and I'll do it.", suggestions: ["No music", "Keep the music"] }),
    stop: true,
  },
  // ── Guest replies ──
  {
    when: /\b(guests?|people|log|relatives)\b.{0,30}\b(reply|respond|rsvp|confirm|tell us|let us know|bata\w*)\b|\b(rsvp|replies)\b.{0,30}\?/i,
    answer: (r) => ({ reply: `Yes. The card has an RSVP page where guests tap whether they're coming and how many, and the replies come to you. ${r.sections.rsvp === false ? "It's off on this card right now; say “turn on RSVP” and I'll switch it on." : "It's on, and I can set a reply-by date if you tell me one."}`, suggestions: ["Reply by 1 November"] }),
    also: true,
  },
  // ── How many guests ──
  {
    when: /\b(\d{2,5})\s*(\+\s*)?(guests?|people|persons|log|mehmaan|mehman)\b/i,
    answer: (_, s) => ({ reply: `Noted, around ${/\b(\d{2,5})\s*(\+\s*)?(guests?|people|persons|log|mehmaan|mehman)\b/i.exec(s)![1]} guests. The card is one link, so it works the same for 40 or 4,000: everyone opens it on their phone. If you want a cap on how many each reply can bring, say “up to 4 per reply”.`, suggestions: ["Turn on RSVP"] }),
  },
  // ── Spacing (fixed per design) ──
  {
    when: /\b(more|less|extra) (space|spacing|room|padding|gap)|\b(cramped|crowded|squeezed|too tight|tight spacing)\b/i,
    answer: () => ({ reply: "The spacing is set by each design so it reads well on every phone, so I can't stretch it here. Two things that help: a calmer design with more room (like Mehr or Shaam), or turning off pages you don't need. If you want it adjusted exactly, add it to your notes when you press Send and the studio will do it.", suggestions: ["Show me other styles", "Hide the countdown"], offerStyles: true }),
  },
  // ── How to reach the studio ──
  {
    when: /\b(your|ur|studio'?s?|intellate'?s?) (whatsapp|phone|contact|mobile|cell)?\s*(number|no\.?|email|contact|address)\b|\b(contact|call|reach|email|whatsapp|message) (you|the studio|intellate|someone|a person|a human)\b|\bhow (can|do) i (contact|reach|talk to)\b|\btalk to (a )?(human|person|someone|designer)\b/i,
    answer: () => ({ reply: "The studio reaches out to you: press Send, add your name and WhatsApp number, and a designer will get in touch with your quote and any questions.", suggestions: ["How do I send it?"] }),
    also: true,
  },
  // ── Small talk ──
  {
    when: /^\s*(a?s+ala+m+\s*[uo]?\s*-?\s*alai?kum|aoa|a\.o\.a|salam|salaam|slm)\b[\s!.?]*$/i,
    answer: (r, s) => ({
      reply: pick([`Walaikum assalam! I'm here to help with your ${label(r)} card. Tell me what you'd like: names, dates, colours, the opening, anything, in English or Urdu.`, "Walaikum assalam! What shall we work on? Just tell me in your own words."], s),
      suggestions: ["Make it more elegant", "Change the colours", "Show me other styles"],
    }),
  },
  {
    when: /^\s*(hi+|hey+|hello+|good (morning|evening|afternoon))\b[\s!.?]*$/i,
    answer: (r, s) => ({
      reply: pick([`Hello! I'm here to help with your ${label(r)} card. Tell me what you'd like to change: names, dates, colours, the opening, anything.`, `Hi! What shall we work on? You can ask for anything in plain words, English or Urdu.`], s),
      suggestions: ["Make it more elegant", "Change the colours", "Show me other styles"],
    }),
  },
  {
    when: /^\s*(thanks|thank you|great|perfect|awesome|love it|amazing|nice|beautiful|wonderful|ok(ay)?|cool|good)\b[\s!.?]*(thanks|thank you)?[\s!.?]*$/i,
    answer: (r, s) => ({
      reply: pick(["My pleasure! When you're happy with it, press Send and the studio will take it from there.", "Glad you like it! Anything else, just say. When it's ready, Send is at the top of the panel.", "Happy to help. Tweak anything you like; it saves as you go."], s),
      suggestions: ["How do I send it?", "Show me other styles"],
    }),
  },
  { when: /^\s*(bye|goodbye|khuda hafiz|allah hafiz)\b/i, answer: () => ({ reply: "Khuda hafiz! Your card is saved on this device, so you can pick up right where you left off." }) },

  // ── How IntellAte works ──
  {
    when: /\b(what can you do|help me|how does this work|what do you do|how to use|^help$)\b/i,
    answer: () => ({
      reply:
        "I can change anything on the card from plain words: names, dates, times and venues; the wording and its tone; colours, fonts and the whole style; how it opens; the animation, music and floating motifs; which pages show and in what order; and the films. Attach a picture, video or document with the paperclip and I'll use it. Try “make it emerald and gold” or “move the mehndi to 12 November”.",
      suggestions: ["Make it emerald and gold", "Formal wording", "Open with curtains"],
    }),
  },
  {
    when: /\b(how (do|can|should) i (send|order|submit|book|share|get)|send (it|this) to|place (an |the )?order|next step|what now|what next)\b/i,
    answer: () => ({
      reply: "When you're happy, press Send (top of the editing panel). Add your name and WhatsApp number, and the studio will confirm everything with you and send a quote. Nothing is charged online.",
      suggestions: ["Show me other styles", "Formal wording"],
    }),
    also: true,
  },
  {
    when: /\b(how much|price|cost|charges?|rate|fee|budget|cheap|expensive|discount|payment|pay)\b/i,
    answer: () => ({
      reply: "Custom designs are priced by quote: the studio looks at what you've chosen (number of events, films, extras) and sends you a price before anything starts. Press Send when ready and you'll hear back with one.",
      suggestions: ["How do I send it?"],
    }),
    also: true,
  },
  {
    when: /\b(how long|how soon|when (will|can) (it|you)|deliver|delivery|deadline|ready by|finish (it|this)? ?by|urgent|asap|turnaround|by next week|by tomorrow)\b/i,
    answer: () => ({
      reply: "Timing depends on what's in the card, so the studio confirms it together with the quote. If you have a date in mind, mention it in the notes when you press Send and they'll tell you straight away whether it works.",
      suggestions: ["How do I send it?"],
    }),
    also: true,
  },
  {
    when: /\b(strangers?|anyone|public|online|google|search|everyone)\b.{0,30}\b(see|find|open|view|access)\b|\b(see|find|view)\b.{0,25}\b(online|publicly|on google)\b|\b(private|privacy|safe|secure|who can see|data|stored|save[sd]?)\b.*\?|\bis (it|my (card|info|data)) (private|safe|saved)/i,
    answer: () => ({
      reply: "Your finished card is only seen by people you share its link with: it isn't listed anywhere or searchable. While you design, everything stays on this device; I run right here in your browser. Only the card and the details you fill in on Send go to the studio.",
    }),
    also: true,
  },
  {
    when: /\b(guests?|logon|logo ko|relatives)\b.{0,30}\b(kaise|how)\b|\b(kaise|how)\b.{0,30}\b(bhej\w*|share|send)\b.{0,15}\b(guests?|whatsapp)\b|\b(how (do|will) (guests|people|they) (open|see|get)|share (it )?on whatsapp|whatsapp link|send to guests|guests open)\b/i,
    answer: () => ({
      reply: "Guests get a link, usually on WhatsApp. It opens on any phone with no app needed: the opening plays, then the events, map, countdown and RSVP. The studio sets the final link up for you.",
    }),
  },

  // ── Customs and taste ──
  {
    when: /\b(when|how early|how many (days|weeks)).*(send|share).*(invit|card)|\bsend (the )?(invites?|invitations?|cards?) (how|when)/i,
    answer: () => ({
      reply: "For a wedding, send the card 3 to 4 weeks ahead (5 or more if guests travel from abroad), with a short reminder 2 or 3 days before each event. For a dholki, birthday or aqiqah, 1 to 2 weeks is plenty. Set the reply-by date about 10 days before the first event.",
      suggestions: ["Set the reply-by date", "Show the countdown"],
    }),
  },
  {
    when: /\b(what|which) (colou?rs?|palette|shades?)\b.*\b(mehndi|mayun)\b|\bmehndi colou?rs?\b/i,
    answer: () => ({ reply: "Mehndi is traditionally yellow and green (haldi and henna), with marigold orange or hot pink as accents. Say “make it yellow and green” and I'll set it up.", suggestions: ["Make it yellow and green", "Add floating petals"] }),
  },
  {
    when: /\b(what|which) (colou?rs?|palette|shades?)\b.*\b(nikah)\b|\bnikah colou?rs?\b/i,
    answer: () => ({ reply: "Nikah cards usually feel calm and sacred: ivory and gold, sage, soft blush, or navy and silver for an evening nikah. Want me to try one?", suggestions: ["Ivory and gold", "Navy and silver", "Sage green"] }),
  },
  {
    when: /\b(what|which) (colou?rs?|palette|shades?)\b.*\b(baraat|barat|wedding|shaadi)\b|\bbaraat colou?rs?\b/i,
    answer: () => ({ reply: "Baraat is the grand night: deep reds, maroon and gold are the classic, with emerald or royal blue for something different. Dark palettes look especially rich at night.", suggestions: ["Maroon and gold", "Emerald and gold"] }),
  },
  {
    when: /\b(what|which) (colou?rs?|palette|shades?)\b.*\b(walima|valima)\b|\bwalima colou?rs?\b/i,
    answer: () => ({ reply: "Walima tends to be softer and elegant after the baraat: champagne, blush, powder blue, silver or sage all work beautifully.", suggestions: ["Champagne", "Powder blue", "Blush pink"] }),
  },
  {
    when: /\b(which|what|best|suggest|recommend|show me|other|more|kya|kaun|kuch)\b.*\b(styles?|designs?|themes?|looks?|options)\b|\b(styles?|designs?|themes?)\b.{0,12}\bshow\b|\bwhat (would|do) you (suggest|recommend)\b/i,
    answer: (r) => ({ reply: `For a ${label(r)} these three suit it best. Tap one to try it; your names and words stay.`, offerStyles: true }),
  },
  {
    when: /\bwhat('?s| is) (a |the )?(dholki|mayun|mayoon|mehndi|baraat|barat|walima|valima|nikah|aqiqah|rukhsati)\b/i,
    answer: (_, s) => {
      const m = s.toLowerCase();
      const t = /dholki/.test(m)
        ? "A dholki is an informal evening of songs and the dholak, usually at home in the days before the wedding."
        : /mayun|mayoon/.test(m)
          ? "Mayun is when the bride stays in and is pampered with haldi (turmeric) before the wedding; yellow is its colour."
          : /mehndi/.test(m)
            ? "Mehndi is the colourful henna night of dancing, songs and yellow and green, usually a day or two before the baraat."
            : /baraat|barat|rukhsati/.test(m)
              ? "Baraat is the groom's procession to the wedding and the rukhsati, when the bride leaves with him. It's the grandest night."
              : /walima|valima/.test(m)
                ? "Walima is the reception hosted by the groom's family after the wedding, usually a calmer, elegant dinner."
                : /nikah/.test(m)
                  ? "The nikah is the Islamic marriage contract, signed before witnesses; often held after Jumu'ah or Maghrib."
                  : "An aqiqah welcomes a newborn: a gathering of thanks, often on the seventh day.";
      return { reply: t };
    },
  },
  {
    when: /\b(hadith|ayah|ayat|verse|quran|qur'an|dua|surah|bismillah)\b/i,
    answer: (r) => ({
      reply: `The blessing page uses carefully checked wording that I don't write myself, out of respect. ${r.sections.blessing ? "It's on your card now" : "I can switch it on for you"}. If you'd like a particular verse or dua, add it in the notes when you press Send and the studio will place it properly.`,
      suggestions: [r.sections.blessing ? "Hide the blessing page" : "Show the blessing page"],
    }),
  },
  {
    when: /\b(bigger|larger|smaller|font size|text size|size of (the )?(text|font|names))\b/i,
    answer: () => ({
      reply: "Sizes are set by the design so every phone reads it well, and I check contrast after every change. If something feels too small, try a bolder font (“use a bolder font”) or tell the studio in your notes.",
      suggestions: ["Use a bolder font"],
    }),
  },
  {
    when: /\b(are you (a )?(human|real|bot|ai|robot)|who are you|your name)\b/i,
    answer: () => ({ reply: "I'm IntellAte's design assistant. I live right here in your browser and know every design, colour and font in the collection. The real people at the studio take over when you press Send." }),
  },
];

/** Things the editor doesn't make; the studio follows up (the visitor's words become a wish). */
export const STUDIO_ONLY: [RegExp, string][] = [
  [/\b(drone)\b/i, "Drone footage is filmed by the studio."],
  [/\b(website|web site|landing page|domain|microsite)\b/i, "Wedding websites are made by the studio."],
  [/\b(send|share|forward|whatsapp|bhej\w*)\b.{0,20}\b(all|every|each)\b.{0,15}\b(guests?|contacts?|people|relatives|family)\b|\b(all|every)\b.{0,15}\b(guests?|contacts?|relatives)\b.{0,20}\b(send|share|forward|whatsapp|bhej\w*)\b|\bguest list\b|\bbulk (send|message)|\bwhatsapp (blast|broadcast)\b/i, "Sending to your guest list is something the studio arranges."],
  [/\bprint(ed|ing)?\s+(?:\d+\s+)?(?:these\s+|the\s+|our\s+)?(cards?|copies|invitations?|version)\b|\bcourier\b|\bprinted\b|\bpaper cards?\b|\bhard ?cop(y|ies)\b|\bcard stock\b/i, "Printed cards are arranged by the studio."],
  [/\b(caricature|portrait|illustrat\w* (of )?us|draw us|cartoon of us)\b/i, "A custom illustration of you is made by the studio."],
  [/\b(new|different|custom|specific) (song|track|nasheed|qawwali)\b|\bour (own )?song\b/i, "A specific song needs the studio (and the rights to it)."],
  [/\b(hand-?painted|illustration|painting|portrait|caricatures?|cartoon of us|fully custom|custom design|bespoke design)\b/i, "Custom artwork and fully custom designs are made by the studio and quoted separately."],
  [/\b(our|my|company|family|business|brand|own) (logo|crest|emblem)\b|\blogo\b.{0,20}\b(add|on top|put|place)\b|\b(add|put|place)\b.{0,20}\blogo\b|\bbrand guide\b/i, "Your own logo is placed by the studio."],
  [/\b(gift registry|registry|payment link|salami link)\b|\bsalami\b.{0,30}\b(online|pay|send|transfer)\b|\bpay(ment)? button\b/i, "A gift or salami page is something the studio can add."],
  [/\blive ?stream(ing)?\b|\blive (video|broadcast)\b/i, "A live stream inside the card is set up by the studio."],
  [/\b(ar|instagram|snapchat|insta|face) (filter|lens)\b/i, "AR and Instagram filters are made by the studio."],
  [/\b(photo ?booth|selfie (wall|booth|upload)|guests? (can )?upload|upload (their )?selfies)\b/i, "A guest photo wall is something the studio can build."],
  [/\b(ghibli|anime|pixar|disney)\b.{0,30}\b(style|faces?|animation|version)\b|\b(our|my) faces\b.{0,30}\b(animat\w*|cartoon|style)\b/i, "Animating your own faces is custom work done by the studio."],
];
