# "Create your own" editor: plan

Status: **approved with changes** (11 Dec 2026). The owner's decisions below override anything later in this document.

## 0. Owner decisions (11 Dec 2026)
1. **Contact details stay hidden.** The site never shows the owner's email or phone, and they are never committed to code. Visitors submit a request; the owner reaches out. Requests are delivered by a server-side inbox:
   - a Google Apps Script web app in the owner's own Google account (free): it appends a row to a Sheet and emails the owner;
   - its URL lives only in the `REQUEST_INBOX_URL` env var;
   - in development, requests are also written to `.data/requests/`.

   The WhatsApp/email "send it yourself" hand-off is removed from the editor.
2. **The LLM is free: the owner's existing setup.** The "personal LLM" is the IntellAte assistant in `~/LLM`. It writes with free **Groq** models first (gpt-oss-120b, qwen3.8-27b, gpt-oss-20b), then free **Cloudflare Workers AI** (gpt-oss-120b/20b), then Gemini, with Qwen on the Mac as a last resort. Both Groq and Cloudflare expose OpenAI-compatible endpoints, so the website uses the same chain: `GROQ_API_KEY`, then `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`, then the rule-based assistant. Optionally `INTELLATE_LLM_BASE_URL` points at any other OpenAI-compatible endpoint, e.g. the Mac's Qwen through a free Cloudflare Tunnel.

   Gemini is **not** used on the website: its free tier may use prompts for training, and visitors' names and dates should not go there.
3. **Custom designs are quote only.** The editor shows "Quote on request", not a price. The request carries an internal tier estimate for the owner.
4. **Anything the editor can't make** (or that is very hard) is captured as a wish. The assistant adds it to the request notes, the visitor submits, and the owner follows up.
5. **Footage-led looks:** do the best the editor can. The preview shows the direction's own film. The request flags "new film needed" so the studio can make a fresh one; code-scene looks need nothing extra.

---

Original draft follows (superseded where §0 says otherwise).

The editor is where a visitor makes an invitation to their own taste, sees it live on a real phone, and orders it. An assistant helps them. It runs on the same Noor engine and design rules as the 15 catalogue cards, so whatever a visitor makes is something the studio can deliver.

Hard constraints this plan keeps:
- **No spending.** No paid APIs, AI Gateway, image/video generation or hosting add-ons.
- **Works with no LLM at all.** A rule-based assistant built on the design system does the whole job.
- **No user data leaves the browser** unless the owner has configured where it goes (their LLM, their order inbox).
- **Legibility is enforced, not hoped for.** Every draft passes the same WCAG check as `scripts/media/check-cards.ts` before it reaches the phone.

---

## 1. Editor UX

### Entry: `/create`
The "Create your own" nav link moves from `/custom` to `/create`. The first screen asks one question: **what are we making?**

| Choice | What happens |
|---|---|
| **Invitation card** (wedding, nikah, dholki, engagement, aqiqah, birthday, anniversary, business event) | The full editor below. Fixed price by tier. |
| **Cinematic 3D** (Lantern Journey style) | A guided brief with the Lantern Journey demo beside it. Quote request. |
| **Website** (Northbeam style) | A guided brief with the three Northbeam directions to pick from. Quote request. |

### The card editor
Desktop: three columns. Tablet and phone: the phone preview sits on top with a "Hide preview" toggle, and the panels stack below.

```
┌───────────────┬──────────────────┬───────────────────────────┐
│  Assistant    │   Live phone     │  Panels (tabs)            │
│  (chat +      │   390×844,       │  Start · People & words · │
│  suggestion   │   ScaledFrame    │  Events · Look · Opening  │
│  chips)       │                  │  & motion · Music · Order │
└───────────────┴──────────────────┴───────────────────────────┘
          sticky footer: running price · tier badge · "Order this card"
```

**Step 1: describe it (or skip).** A single box: *"Tell me about your event."* For example: "A calm navy and silver nikah for Amal and Hadi in Lahore, 15 October, after Jumu'ah". Occasion chips sit under it for people who would rather click. The assistant reads the sentence and fills in what it can: occasion, names, date, time, city, mood and colours.

**Step 2: pick a direction.** The assistant shows **three directions** as mini phone tiles. Each is one of the 15 catalogue designs, re-coloured and re-worded for this visitor, e.g. "Mehr: gold ink, quiet", "Sitara: night sky, dreamy", "Shaam: paper lanterns, warm". Picking one loads it into the live phone. They can change direction at any time without losing their names, dates or wording.

**Step 3: refine.** Two ways, and they always agree:
- **Talk to the assistant**, e.g. "make it more pink", "add a mehndi on the 14th", "Urdu first", "something less formal", "open with a curtain".
- **Use the panels:**
  - **People & words:** names and monogram in English and Urdu, host line, headline, greeting, main message and farewell. Each field has a "Suggest" button that rotates through wording templates for the occasion and tone (formal, warm, playful, religious, corporate), all with Urdu.
  - **Events:** add, remove or reorder up to 6. Each has type, date (the weekday fills itself in), time, venue, area, city, map search, dress code and a schedule builder.
  - **Look:**
    - **Palette:** 15 house palettes, plus "start from one colour" (a picker that derives the full palette from that colour).
    - **Font pair:** curated pairs from the font registry, shown as live type specimens.
    - **Ambient motif.**
  - **Opening & motion:**
    - **Entrance gesture:** all 9, each with a short animated thumbnail.
    - **Signature visual:** one of the 8 code scenes, or a "backdrop only" gradient.
    - **Sections on/off:** blessing, scratch reveal, countdown, schedule, farewell and RSVP.
  - **Music:** off, or one of the 15 original loops, grouped by mood with a play button. Previews are muted until the visitor presses play.
- **Legibility guard.** When a choice would make text hard to read, the editor fixes it automatically, e.g. by darkening the ink, and says so in one line: "Adjusted the gold so the names stay readable (4.6:1)". The colour picker shows a green or amber contrast chip, never a silent failure.
- **Undo / redo,** "Reset to direction", and a **version strip** of the last 10 assistant changes. Each change is one click to revert.

**Step 4: order.** The sticky footer always shows the price and why ("Signature: 2 events, custom entrance"). "Order this card" opens a short sheet with name, email, phone, preferred channel and notes. Then comes the hand-off (§2.6).

**Drafts.** Autosaved on the device (localStorage, as the order studio does now). "Copy link to this draft" makes a URL that reopens the exact card on any device without a server (§2.5).

**Both themes.** Every editor surface uses the site tokens from `globals.css` (`--surface`, `--ink`, etc.). The card inside the phone keeps its own palette. Screenshots in light and dark are part of done.

### Cinematic 3D and Website briefs (v1)
These are step-by-step forms, not free text, so the quote is fast:
- **Cinematic:** names (EN/UR), up to 3 nights with date and venue, chapter picks from the Lantern Journey story beats (arrival, courtyard, lantern release, night sky, farewell), mood and colour, music feel, reference links, deadline. The Lantern Journey demo plays beside the form.
- **Website:** business type, pages needed, a direction picked from Northbeam **Classic / Viking / Cinematic** (live previews beside the form), brand colours and fonts (the same palette and font pickers as cards), content readiness, domain, deadline.

The assistant helps here too: it drafts the brief from one sentence and suggests pages for the business type. Both briefs go through the same order hand-off, marked "quote".

---

## 2. Architecture

### 2.1 Where things live
```
src/editor/                    pure TS, no React; usable from browser, server and scripts
  actions.ts     EditorAction: a zod discriminated union. This is the editor's "skill API"
  apply.ts       applyAction(config, action) → config (immutable, uses draft.ts get/set)
  compose.ts     composeCard(intent, baseSlug) → CardConfig (re-skin a catalogue design)
  palette.ts     derive a PaletteSeed from 1–2 colours or a house palette; fixLegibility()
  fonts.ts       curated display/body pairs from fontRegistry (+ script/italic/weight flags)
  wording.ts     EN + UR templates per occasion × tone; event-name/subtitle/schedule presets
  intent.ts      rule-based parser: text → Intent {occasion, names, dates, time, city, mood, colours, tone}
  directions.ts  intent → ranked 3 base designs (occasion fit, mood words, colour distance)
  pricing.ts     CardConfig (+ base) → {tier, reasons[], price}
  share.ts       encode/decode a draft as {base, patch} → compressed URL fragment
  assistant/
    types.ts     Assistant interface: respond({messages, draft}) → {reply, actions[], suggestions[]}
    rules.ts     deterministic assistant (runs in the browser)
    llm.ts       client for /api/assistant (owner's LLM), falls back to rules.ts
    skills.ts    builds the "IntellAte skills" system prompt + tool schema from the registries
src/app/create/
  page.tsx       entry ("what are we making?")
  card/…         the card editor (client component; reuses ScaledFrame, PhoneFrame, LiveCard)
  cinematic/…    brief
  website/…      brief
  preview/page.tsx   neutral live preview (LiveCard live=1), so no catalogue card flashes first
src/app/api/assistant/route.ts   proxy to the owner's LLM; 404 when unconfigured
```

### 2.2 One state, one path for every change
The draft is a full `CardConfig` plus a `base` slug. **Every change, from a panel, the rule assistant or the LLM, is an `EditorAction`** run through `applyAction`, then `fixLegibility`, then `cardConfig.safeParse`. Only a valid config is posted to the phone (`intellate:card-draft`, same-origin, as now). This gives:
- undo/redo and the version strip for free (an action log);
- an LLM that cannot break the card: it can only emit typed actions, never raw JSON config;
- a tiny share link and order payload (base + action log or diff).

Example actions: `setPeople`, `setHost`, `setWording` (field + EN/UR), `setEvent` / `addEvent` / `removeEvent` / `moveEvent`, `setSchedule`, `setPalette` (house id or seed colours), `setFonts` (pair id), `setMotif`, `setScene`, `setEntrance`, `setMusic`, `toggleSection`, `setLocale`, `switchBase` (keeps people, events and wording; takes the look from another design), `suggestWording` (template id).

### 2.3 Composing a card from the design system
`composeCard` starts from a catalogue config (the base), so every draft inherits a complete, art-directed look that already passes `check-cards`. It then:
1. swaps in the visitor's people, host, events, dates (weekday computed), city and wording;
2. re-skins with the chosen palette through the existing `palette()` and `look()` builders in `src/cards/kit.ts` (moved or re-exported so the editor and cards share them);
3. sets fonts, motif, scene, entrance and music;
4. runs `fixLegibility`.

**Media rule for custom cards.** A base's own footage is shown in the preview so the visitor sees the real thing. Code scenes, gradients and music are free to reuse in a one-off customer card; the "no shared media" rule protects the public catalogue. Two exceptions:
- Footage-led looks (Noor e Safar, Sehra, Rang Mahal, Sitara, Gulnar, Shaam, Northbeam Gala) are marked "**studio films a new version for you**" and price as Classic+.
- Music is either the base's loop or a **fresh variation** that the studio renders after the order with `compose.mjs` (same preset, new seed/key/tempo). This costs nothing, but it needs ffmpeg locally, so it can't run on Vercel.

### 2.4 Legibility enforcement
`fixLegibility(config)` runs `renderedPairs()` from `src/engine/noor/legibility.ts`, exactly as `check-cards` does. For each failing pair it nudges the foreground in OKLCH lightness toward the ink side (darker on light pages, lighter on dark pages), keeping hue and chroma, until it reaches 4.5:1 (body) or 3:1 (display). Then it re-checks.
- If a palette still can't pass (e.g. mid-grey page), it is **rejected**: the action is refused with a reason, and the assistant offers the nearest passing palette.
- A unit-style script, `scripts/editor/check-editor.ts`, runs every house palette × every font pair × sample intents through `composeCard` and asserts 0 contrast failures. It runs next to `check-cards`.

### 2.5 Drafts and sharing, free
- **On device:** localStorage (`intellate-create:v1`), validated on load.
- **Share link:** `/create/card#d=<payload>`. The payload is `{v, base, diff}`: only the fields that differ from the base, deflated with the browser's built-in `CompressionStream` and base64url-encoded (typically 1–3 KB). It lives in the URL fragment, so it never reaches a server log. Opening the link rebuilds and validates the config.

### 2.6 Order hand-off (no paid storage)
The order action (`src/app/order/actions.ts`) gains `source: "editor"`, a `draftLink`, and the computed tier and price, still validated with zod. After submit:
1. **WhatsApp / email hand-off** (works today, when the contact numbers are set). The message includes the reference, names, dates, tier, price, a 6-line summary and the **draft link**. Opening the link puts the exact card in front of the designer.
2. **"Download card file"** gives the full validated `CardConfig` as JSON. The designer drops it into `src/cards/` and it renders as is.
3. **Optional free inbox, owner-configured.** If `ORDER_WEBHOOK_URL` is set, the server posts the order JSON there. A free target is a Google Apps Script web app that appends to a Google Sheet in the owner's own account. Unset means nothing is sent anywhere. In development, orders are still written to `.data/orders/` as now.

### 2.7 Pricing by features
The price comes from the highest tier any chosen feature needs (aligned with the tier copy in `src/content/data.ts`):

| Feature chosen | Needs |
|---|---|
| 1 event, code scene or backdrop, any palette/font from the editor, music, bilingual, countdown, RSVP | Essential, PKR 5,000 |
| Scratch reveal or blessing page; detailed schedule; a footage-led look (new film) | Classic, PKR 12,000 |
| 2 events; an entrance gesture other than the base design's | Signature, PKR 20,000 |
| 3–6 events; opening/closing films | Premium, PKR 30,000 |

The footer shows the tier and the reasons, with a one-click "drop to Classic" style hint ("Remove the 2nd event to save PKR 8,000"). **Open question:** is a design made in the editor a "Personalised Edition" (+3k to +10k)? My proposal is **no**: the visitor did the creative work, and the surcharge stays for briefs the studio designs from scratch.

---

## 3. The assistant

### 3.1 One interface, two brains
```ts
interface Assistant {
  respond(input: { messages: Msg[]; draft: CardConfig; base: string }): Promise<{
    reply: string;            // short, friendly, EN (or UR if the visitor writes in Urdu)
    actions: EditorAction[];  // applied through applyAction + fixLegibility
    suggestions: string[];    // 2–4 follow-up chips
  }>;
}
```
- **`rules` (default, always available, runs in the browser):** the intent parser plus a phrase table that maps to actions. Examples:
  - "pink / blush / rose", "navy", "make it darker" → palette shifts;
  - "formal / fun / religious" → tone for wording;
  - "add mehndi on 14 Oct" → `addEvent`;
  - "open with curtain" → `setEntrance`;
  - "Urdu first" → `setLocale`;
  - "no music" → `setMusic(off)`;
  - "more elegant / playful / modern / traditional" → a font pair and scene ranked by mood tags.
  
  Anything it can't parse gets an honest reply plus clickable suggestions, never a fake answer.
- **`llm` (when the owner configures it):** the same contract, so the UI doesn't change. The server route builds the request; the browser never sees the endpoint or key.

### 3.2 Provider adapter (owner's LLM)
`/api/assistant` reads environment variables only:
```
INTELLATE_LLM_BASE_URL   e.g. https://my-llm.example.com/v1   (OpenAI-compatible /chat/completions)
INTELLATE_LLM_API_KEY    optional bearer token
INTELLATE_LLM_MODEL      model name the endpoint expects
INTELLATE_LLM_MODE       "tools" (native function calling) | "json" (JSON-in-text, for models without tools)
INTELLATE_LLM_TIMEOUT_MS default 20000
```
- **Unset:** the route returns 404 and the UI shows "Assistant: on-device".
- **Set:**
  - The UI shows "Assistant: IntellAte AI" with a one-line notice that messages go to IntellAte's assistant.
  - The route sends the system prompt (skills), the last ~12 messages and a **slim draft summary**. Guest lists and contact details are never sent.
- **Untrusted output.** Model output is treated as untrusted:
  - parsed with the `EditorAction` zod schema;
  - unknown or invalid actions are dropped;
  - text is length-capped and rendered as plain text;
  - failure or timeout falls back to the rule assistant.
- **Abuse limits.** A per-IP rate limit (in-memory, best effort) and a max message length.

The adapter is OpenAI-compatible because that shape is what Ollama, LM Studio, llama.cpp server, vLLM, Text Generation Inference, LocalAI and most hosted runtimes expose. Other shapes get a small adapter file next to it.

### 3.3 "Teaching IntellAte's skills"
`src/editor/assistant/skills.ts` generates, from code (so it never drifts), these pieces:
- the **system prompt**:
  - house rules from `docs/design-brief.md` (legibility first, one display + one body face, one ornament language, motion with purpose);
  - occasions and their customs: nikah wording, dholki tone, aqiqah blessing, and so on;
  - the catalogue of 15 directions with mood tags;
  - fonts, scenes, entrances, motifs and music moods;
  - how to write Urdu;
  - the tier rules;
- the **tool schema**, the JSON Schema of `EditorAction` (via `z.toJSONSchema`);
- **few-shot examples:** 20 request → actions pairs, built from the 15 catalogue cards.

All three are exported as **`/api/assistant/skills`** (JSON) and `npm run skills:export` → `docs/intellate-skills.{md,json}`. The owner can paste them into their LLM's system prompt, a Modelfile (Ollama) or a fine-tune / LoRA dataset. Improving the skills means editing code once; both brains get it.

### 3.4 Later, also free
- **In-browser model (WebLLM / transformers.js)** as a third brain: a small model downloaded once to the visitor's device. Private and free, but a heavy download (≥1 GB), so it is opt-in only.
- **Rule-assistant learning loop:** unparsed phrases are logged locally in dev only, to grow the phrase table.

---

## 4. Cinematic and Website: what is realistically templatable

**Cinematic 3D (Lantern Journey).**
- **v1:** brief + reference + quote, as above.
- **Path to a template:** Lantern Journey's content (couple, seal initials, hosts, 3 nights, venues, dates, RSVP date) is already data, not geometry. A `?config=` / `postMessage` loader in the `lantern-journey` repo (same-origin-checked, zod-validated, like `LiveCard`) would let the editor preview a visitor's names and dates inside the real 3D scene. That makes a **fixed-price "Lantern Journey with your details"** product (Premium). New chapters, scenes or characters stay quote-only.
- **Work needed:** the loader in that repo, plus a palette/lighting preset set (3–4 moods) exposed the same way.

**Websites (Northbeam).**
- **v1:** structured brief → quote.
- **Path to a template:** move the Northbeam Classic site's copy, colours, logo text, pages and images into one `site.json` with a zod schema, using the same "config-driven + live preview" approach as cards. The editor then edits it, and the preview iframe shows the real site. Classic first (simplest), then Viking. Cinematic stays bespoke.
- **Pricing:** a fixed "starter site" price could follow once two have been delivered from the template.

---

## 5. What ships in v1 and what comes later

**v1 (this branch)**
- `/create` entry; the nav link points there. `/custom` redirects or keeps the plain form as "Talk to a designer".
- Card editor: the 4 steps, all panels, live phone, undo/redo, autosave, share link, legibility guard, price footer.
- Rule-based assistant: parse a sentence → 3 directions; ~60 refine phrases; wording suggestions in EN/UR for every occasion × 3–5 tones.
- `/api/assistant` OpenAI-compatible adapter, off until env is set; skills prompt + tool schema + export.
- Order hand-off: WhatsApp/email message with draft link, JSON download, optional `ORDER_WEBHOOK_URL`.
- Cinematic and Website guided briefs → the same hand-off as quotes.
- `scripts/editor/check-editor.ts` (0 contrast failures across all palettes × pairs); tsc, lint and `check-cards` clean.
- Screenshots: light and dark, desktop and phone.

**Later**
- Lantern Journey config loader → fixed-price cinematic template.
- Northbeam Classic `site.json` → website editor.
- Studio pipeline: "render a fresh music variation" and "new footage" job lists generated from orders.
- In-browser model option; Urdu-first assistant replies; voice input.
- Free persistent store if volume grows (Google Sheet via Apps Script first; a database only if the owner chooses one).
- Guest-list/RSVP back end (currently localStorage on the guest's device in the demos).

---

## 6. Questions for the owner

1. **Your LLM: how do we connect to it?**
   - **Where it runs:** your own computer (Ollama / LM Studio), a server or VPS, a free host (Hugging Face Space, Colab), or a hosted API?
   - **Reachability:** the live site runs on Vercel, so the model needs an internet-reachable HTTPS address. A laptop can be exposed for free with a Cloudflare Tunnel, but then it only works while the laptop is on.
   - **API shape:** OpenAI-compatible `/v1/chat/completions`? Does it support tool/function calling, or only plain text?
   - **Model and limits:** which model and size, context length, rough speed, and any per-request cost or rate limit.
   - **Urdu:** can it write Urdu well, or should Urdu come from our templates?

   Until we know, v1 ships with the rule assistant on, and the adapter ready for env vars.
2. **Personalised surcharge:** should editor-made cards be charged at tier price only (my proposal), or tier + Personalised Edition?
3. **Footage-led looks:** do you agree that picking one means "studio films a new version" and Classic minimum? Or should the editor offer code scenes only?
4. **Contact details:** WhatsApp and email are still `null` in `src/content/data.ts`, so the hand-off currently falls back to "we'll reply". Do you have numbers to add, or should v1 also offer the free `ORDER_WEBHOOK_URL` (Google Sheet) inbox?
5. **`/custom`:** should it redirect to `/create`, or stay as a "talk to a designer" form?
