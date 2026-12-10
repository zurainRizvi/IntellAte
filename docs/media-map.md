# Media map (round 2): every clip is used exactly once

Sources:
- **Flow:** Google Flow, Veo 3.1 Lite, generated Dec 2026. Stored in `~/Downloads/intellate-flow/`.
- **Own:** the owner's existing clips, identified by sha1 prefix, catalogued in the scratch footage catalogue.

All clips are processed by `scripts/media/process-flow.mjs` to 720×1280 H.264, with audio stripped, plus a poster. `check-cards` fails if any file hash appears on two cards.

| Card | Slot | Source | Clip | Trim (s) |
|---|---|---|---|---|
| noor-e-safar | opening | Flow | noor-opening (Mughal arch to garden) | full |
| noor-e-safar | mehndi | Flow | noor-mehndi (miniature henna courtyard) | full |
| noor-e-safar | baraat | Flow | noor-baraat (miniature royal procession) | full |
| noor-e-safar | walima | Flow | noor-walima (miniature reception hall) | full |
| noor-e-safar | closing | Own | 41c05662 Mughal floral stage, curtains close | full |
| sitara | opening | Flow | sitara-opening (anime shooting stars) | full |
| sitara | mehndi | Flow | sitara-mehndi (anime rooftop marigolds) | full |
| sitara | baraat | Flow | sitara-baraat (anime lantern road) | full |
| sitara | walima | Flow | sitara-walima (anime moonlit canopy) | full |
| sitara | closing | Own | 27bab6fe outdoor stage, gold curtains close | full |
| sehra | opening | Own | 87b01a3c red swag curtains, rose arch | 4.0–15.5 |
| sehra | baraat | Flow | sehra-baraat (crimson lantern procession) | full |
| sehra | closing | Own | 9f8ceee1 top-down car through dhol procession | 0–4.2 |
| rang-mahal | opening | Own | 3352a063 night mehndi courtyard, dhol | full |
| rang-mahal | mehndi | Flow | rang-mahal-mehndi (claymation marigolds) | full |
| rang-mahal | baraat | Own | d5143a8d couple dancing, gold palace stairs | full |
| rang-mahal | closing | Own | d3c70a27 aerial flower car at dusk | 0–3.2 |
| gulnar | opening | Own | 79248f01 white marquee, fireworks to dawn | 3.8–10.0 |
| gulnar | baraat | Own | 4637e016 couple under domed pavilion, moon | full |
| gulnar | walima | Flow | gulnar-walima (watercolour pomegranate) | full |
| gulnar | closing | Own | 693ea98b lit truck through dancing crowd | 0–2.8 |
| shaam | opening | Own | c1b85fad candlelit floral stage, crescent moon | full |
| shaam | walima | Flow | shaam-walima (paper-cut lantern courtyard) | full |
| mehr | event (nikah) | Own | 803de266 curtains open to candlelit aisle, sunrise | full |
| mehr | closing | Own | fce676dc white-rose arch tunnel to palace | 7.0–10.0 |
| dholak-raat | event (dholki) | Own | 0f98171e marigold swing, dholak | full |
| dholak-raat | closing | Own | bc2c4e9e flat-vector car between dhol rows | 0–5.0 |
| kangan | event (engagement) | Own | 6038434a couple on divan, marigold canopy | full |
| chandi-saal | event (anniversary) | Own | c02fb307 couple descending moonlit stairs | full |
| northbeam-gala | opening | Flow | northbeam-gala-opening (Art Deco curtain) | full |

Code scenes carry the remaining visuals: Mehr, Dholak Raat, Kangan, Pehli Kiran, Jashn, Chandi Saal, Northbeam Opening and Northbeam Handover.

**Not used:**
- **Near-duplicates of clips above:** 14457957 (the same set as 87b01a3c) and 728115a5 (near-identical to 41c05662).
- **Excluded for privacy:** every clip with real names, dates, monograms, or a screen recording.
