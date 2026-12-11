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

## Posting plan

One reel a day at 8:00 pm Pakistan time, to Instagram and the Facebook Page together, in this order.
Organic only: no paid boosts. After each one goes up, share it to your Story with a link sticker to
the site, and send it to your network with the message at the end.

| Reel | Goes up |
|------|---------|
| 1 · Meet IntellAte | Sat 12 Dec, 8 pm |
| 2 · Still sending a PDF? | Sun 13 Dec, 8 pm |
| 3 · How to order | Mon 14 Dec, 8 pm |
| 4 · What guests see | Tue 15 Dec, 8 pm |
| 5 · If you can imagine it | Wed 16 Dec, 8 pm |

## Captions

Instagram gets the caption as written ("link in bio"). Facebook gets the same caption with the
"link in bio" line swapped for the tracked link shown under it.

### 1 · Meet IntellAte

Your invitation shouldn't be a PDF. It should be a premiere. 🎬

IntellAte makes invitations that open like a film: music, venue map, live RSVP, English and Urdu, all in one link. And if you can imagine it, we can build it into your card.

Follow along for the series, and play every design live at the link in bio.

Facebook link: https://intellate.vercel.app/?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-1

#IntellAte #DigitalInvitation #WeddingInvitation #PakistaniWedding #ShaadiSeason

### 2 · Still sending a PDF?

"Which venue?" "What time?" "Can someone send the location?" 😅

A PDF starts a hundred questions. An IntellAte link answers them: directions, date, calendar, RSVP, in English or Urdu. Plans change? The same link updates.

Open any design and try it on your own phone. Link in bio.

Facebook link: https://intellate.vercel.app/invitations?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-2

#IntellAte #DigitalInvitation #EInvite #WeddingPlanning #PakistaniWedding

### 3 · How to order

Your invitation in three steps:
1️⃣ Pick a design. Every one is live, so play it.
2️⃣ Make it yours: names, dates, venues, your photos.
3️⃣ We craft it and send you a private link, ready to share.

Designs from the collection are ready to preview in 24–48 hours. From PKR 10,000 per event.

Start yours at the link in bio.

Facebook link: https://intellate.vercel.app/invitations?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-3

#IntellAte #DigitalInvitation #WeddingInvitation #NikahInvitation #ShaadiSeason

### 4 · What your guests see

This is what your guests get when they tap your link: a film, a date to scratch, directions, and RSVP in one tap.

And you see every reply live, with the headcount ready for the caterer.

See it on your own phone. Link in bio.

Facebook link: https://intellate.vercel.app/invitations?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-4

#IntellAte #DigitalInvitation #RSVP #WeddingPlanning #PakistaniWedding

### 5 · If you can imagine it

A live stream of the nikah for family abroad. A voice note from Nani. Your pre-wedding film, your song, a letter from your parents. Or a 3D world your guests walk through.

If you can imagine it, it can be in your card. Tell us the idea, we'll build it. ✨

One event PKR 10,000 · two events PKR 20,000 · three events PKR 30,000. 3D and new ideas are quoted.

Start at the link in bio.

Facebook link: https://intellate.vercel.app/create?utm_source=facebook&utm_medium=social&utm_campaign=campaign-1&utm_content=reel-5

#IntellAte #DigitalInvitation #VirtualTour #CustomInvitation #WeddingInvitation

## Message for the owner's network

> Hi! I've started IntellAte: digital invitations that open like a film, with music, maps and live RSVP in one link. I'm posting a short series this week. Would mean a lot if you followed @intell_ate on Instagram and the IntellAte page on Facebook, and shared it with anyone planning an event.
