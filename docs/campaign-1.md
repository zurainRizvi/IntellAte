# Campaign 1: first five reels (free, organic)

Goal: introduce IntellAte to the owner's network, show what it makes, and show how to order.
Made in code in `film/` (Remotion), 1080×1920 at 30 fps, with music from the cards' own original tracks.
Render: `cd film && node render-campaign.mjs` (files land in `film/out/campaign/`, which git ignores).

Post one every day or two, in this order. Instagram captions end with "link in bio". Facebook captions
carry the tracked link (`utm_campaign=campaign-1`, `utm_content` = reel number), so orders show which
reel they came from.

| # | File | Length | What it shows |
|---|------|--------|---------------|
| 1 | `1-meet-intellate.mp4` | 39 s | The logo; "Ideas that run themselves"; five designs full screen; one link with map, calendar, RSVP and two languages; a live stream, a voice note and a personal video inside cards |
| 2 | `2-not-a-pdf.mp4` | 38 s | A family chat full of questions about a PDF, then the link that answers them: directions, RSVP, English or Urdu, and a link that updates |
| 3 | `3-how-to-order.mp4` | 37 s | Pick a design (scrolling the collection), make it yours (typing into a live card), add photos, we craft and send, the link shared in the family chat |
| 4 | `4-what-guests-see.mp4` | 36 s | A film opens, scratch the date, directions and calendar, English or Urdu, RSVP, and the host's guest list counting up |
| 5 | `5-imagine-it.mp4` | 62 s | Each idea shown inside a card: nikah live stream with comments from abroad, Nani's voice note, a pre-wedding film, a photo story, your song, a letter from parents; then a 3D world to walk through; then prices |

Every scene is built in `film/src/campaign/`: `look.tsx` (backdrops, floating phones, text), `screens.tsx`
(what each idea looks like inside a card) and `Reels.tsx` (the five timelines). Names, venues and messages in
the demos are made up.

## Captions

### 1 · Meet IntellAte

IntellAte stands for Intellectual Automations: we turn ideas into things that run themselves.

First up: invitations that open like a film, with music, a venue map, a calendar button and live RSVP, in English and Urdu. All in one link.

Follow along, more is coming.

- Instagram: add "Order at the link in bio."
- Facebook: https://intellate.vercel.app/?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-1

`#IntellAte #DigitalInvitation #WeddingInvitation #PakistaniWedding #ShaadiSeason`

### 2 · Still sending a PDF?

"Which venue is this?" "What time does it start?" "Can someone send the location?"

A PDF leaves every guest with questions. An IntellAte invitation is one link that answers them: map, date and time, add to calendar, RSVP, on any phone. And if plans change, the same link updates.

- Facebook: https://intellate.vercel.app/invitations?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-2

`#IntellAte #DigitalInvitation #EInvite #WeddingPlanning #PakistaniWedding`

### 3 · How to order

Your invitation in three steps:

1. Pick a design. Every design on the site is live, so open one and play it.
2. Make it yours. Add names, dates and venues and watch the card change.
3. We craft and send. We confirm by email, you pay 50% to start, and your private link arrives ready to share.

Designs from the collection are ready to preview in 24–48 hours.

- Facebook: https://intellate.vercel.app/invitations?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-3

`#IntellAte #DigitalInvitation #WeddingInvitation #ShaadiSeason #NikahInvitation`

### 4 · What your guests see

What happens when a guest taps your link: a film opens, they scratch to reveal the date, get directions and save it to their calendar in one tap, and RSVP right inside the card.

You see every reply live: who's coming, who's not, and the headcount.

- Facebook: https://intellate.vercel.app/invitations?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-4

`#IntellAte #DigitalInvitation #RSVP #WeddingPlanning #PakistaniWedding`

### 5 · If you can imagine it

If you can imagine it, it can be in your card.

A live stream of the nikah for family abroad. A voice note from Nani. Your pre-wedding film, a photo story of how you met, your own song as the card opens, a letter from your parents. Or a 3D world guests walk through: your venue, your office, or a place that doesn't exist yet.

One event PKR 10,000, two events PKR 20,000, three events PKR 30,000. 3D, websites and custom ideas are quoted per project. Your photos, videos and voice notes are included.

Tell us the idea. We'll build it.

- Facebook: https://intellate.vercel.app/create?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-5

`#IntellAte #DigitalInvitation #VirtualTour #WeddingInvitation #CustomInvitation`

## Message for the owner's network

> Hi! I've started IntellAte: digital invitations that open like a film, with music, maps and live RSVP in one link. I'm posting a short series this week. Would mean a lot if you followed @intell_ate on Instagram and the IntellAte page on Facebook, and shared it with anyone planning an event.
