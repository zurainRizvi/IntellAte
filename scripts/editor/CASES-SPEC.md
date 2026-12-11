# How the assistant's blind test cases are written

You write realistic messages that visitors type into the chat assistant of a
Pakistani digital-invitation editor, and what a sensible designer would do
with each one. Write them from your own imagination of real visitors (English,
Roman Urdu, Urdu script, mixed, typos, WhatsApp shorthand). Do NOT read code
under src/ or scripts/*.ts. You MAY skim the existing case files
(scripts/editor/assistant-*.json) only to avoid repeating them: every case must be new.
Today is 5 January 2027 (avoid dates 12–14 Jan 2027). Fictional names only.

## A. Card cases (format: "card")
JSON array of { "id": unique-kebab, "start": ..., "say": "...", "expect": {...} }.
start:
- "first": blank card; the message is the visitor's first description (card is built from it).
- "nikah": existing card: Nikah of Amal & Hadi, 16 Oct 2027, 4 PM, Pearl Garden Hall, Lahore, navy palette.
- "wedding": existing card: Ayaan & Zara, Islamabad: mehndi 19 Nov 2027, baraat 20 Nov, waleema 21 Nov.
- "gallery:<slug>": a gallery design opened as-is (slugs: noor-e-safar, sehra, rang-mahal, sitara, gulnar).
expect keys (assert only what a sensible designer would definitely do; ≥1 per case):
names "Primary|Secondary" (secondary may be empty: "Ayesha|") · occasion (wedding|nikah|mehndi|dholki|engagement|aqiqah|birthday|anniversary|corporate) · city
eventDate {kind,date:"YYYY-MM-DD"} · eventTime {kind,time:"4:00 PM"} · eventVenue {kind,includes} · eventAddress {kind,includes}
(event kinds: mehndi baraat waleema nikah dholki engagement aqiqah birthday anniversary opening handover gala)
eventsCount n · hasEvent kind · noEvent kind
paletteMode "dark"|"light" · paletteChanged true|false · basePalette true · tone warm|formal|playful · localeDefault "en"|"ur"
musicOff true · musicOn true · entrance curtain|seal|jharoka|ribbon|scroll|lantern|petals|gate|starfield
visual film|backdrop|lineart-arch|kaleidoscope|sketch-rings|papercut-mobile|fireworks|sketch-couple|blueprint|isometric-house
motif petals|birds|lanterns|stars|confetti|leaves|fireflies|none
section {name: blessing|scratch|countdown|schedule|farewell|rsvp, on: true|false}
layoutFirst blessing|scratch|countdown|events|farewell · schedulesTogether true · headline "exact text" · fontChanged true
base <slug> · stylesOffered true · wish true (a request the editor can't do is noted for the studio) · noChange true · undo true
replyMatches "regex" · replyNotMatches "regex"

## B. File cases (format: "files")
JSON array of { "id", "start": "nikah"|"wedding"|"first", "had"?: [...], "attach"?: [...], "say": "...", "expect": {...} }.
Files: { "name": "IMG_2041.jpg", "kind": "image"|"video"|"doc", "colors"?: ["#RRGGBB",...] }; in "had" (sent earlier) also "role": "use"|"reference"|"unused" and "slot" (when role is use).
Slots: "opening" (intro film, videos only), "closing" (last page; photo or video), "event:<kind>".
Rules: a file is USED on the card in a slot, kept as a REFERENCE (inspiration for the studio, never on the card), or UNUSED/removed.
- Reference words (reference, inspo, like this, similar, same vibe, isi tarah, aisa hi, jaisa, idea ke liye, sirf dekhne ke liye, my friend's card, pinterest, screenshot of a card, don't put it on the card…) → reference.
- "use/put/add/laga do … opening / on the mehndi page / last page" → used there. A photo asked for the opening goes on an event page instead (the opening takes a video).
- No words: a filename that looks like a screenshot/another invite/inspiration (Screenshot_…, invite-sample, pinterest-…, inspo…, card-design…, reference…) → reference; other photos → first event page with no photo yet; other videos → opening.
- Aspects of a reference: colours, style, layout, font, opening, wording, music, venue, outfit, overall. "Colours like this photo / isi photo ke rang" also recolours the card from that picture's colours.
- Later messages can change roles, move files, pick files by ordinal ("second one", "last two", "the middle one", "all except the last"), by name hints ("the sherwani pic") or by place ("the closing photo").
- "Delete/remove the reference photo" → removed (not a reference anymore). "It was just a reference, take it off the card" → reference.
- Can't tell which file ("use it" with several new files and no hint) → asks, places nothing.
- Download requests for the studio's films/other people's files → refused (reply says can't), no change.
- Documents (pdf/docx) are read for details, not placed; "for reference" makes them references.
expect keys: references [names] · notReferences [names] · used [{name, slot: "opening"|"closing"|"event:<kind>"|"any"}] · notUsed [names]
aspects {name: [aspects]} · paletteFrom name (give that file colors) · paletteChanged false · asks true · noCardChange true
names · eventDate · entrance · motif (as in A, for messages that also change the card) · replyMatches · replyNotMatches

Make them genuinely hard but fair: what a careful human designer would do. Valid JSON, no comments.
