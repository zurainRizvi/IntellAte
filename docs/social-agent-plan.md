# IntellAte Social Agent: plan

A social media team that runs inside our own assistant (`~/LLM`, the IntellAte app).
It uses only free tools: Groq, then Cloudflare Workers AI as the language model, ffmpeg for video,
and free platform APIs. It never spends money and never boosts posts or runs ads.

## What has been decided

- **Instagram and Facebook only, for now.** TikTok and YouTube come later.
- **Orders come by email only.** Every post points to the site's order or create page.
  The existing request inbox (Apps Script → Google Sheet + email) receives them, and the owner
  calls or messages each buyer personally. No WhatsApp Business.
- **Tracking is on.** Every link the agent posts carries UTM tags
  (`utm_source=instagram|facebook`, `utm_medium=social`, `utm_campaign=<week>`, `utm_content=<post-id>`).
  The site saves them with each order request, and the Meta Pixel records visits and order requests.
  The Analyst can then say which post brought which order.
- **Payment:** 50% advance once the order is placed, by bank transfer, SadaPay or Raast ID.
  The account details live only in the owner's email reply template. They never appear in posts,
  on the site or in code.
- **The owner handles their own personal network.** The agent handles everything public.
- The owner's phone number and email never appear in any post, bio or reply.

## The team

**Social Lead** is the orchestrator. Each week it reads the results, plans the calendar and starts
a specialist agent for each job with a short brief. It can propose a new specialist role.
Every new role goes to the owner for approval before it runs.

| Agent | Job | Acts alone? |
|---|---|---|
| **Strategist** | Weekly calendar: 4–5 reels plus stories. Picks the design, hook and occasion (shaadi season, Eid, mehndi). | Yes (plan only) |
| **Video Producer** | Makes 9:16 reels from `public/cards/<slug>/*.mp4`, the cards' original music and screen recordings of the live demos (Playwright). Adds on-screen text in Urdu or English. | Yes (makes files) |
| **Copywriter** | Captions in English, Urdu and Roman Urdu, hashtags, and the closing line "Order at the link in bio". | Yes (drafts) |
| **Reviewer** | Checks every post before it can go out: no owner contact details, no real client names, prices match `src/content/data.ts`, no false claims, brand style. | Yes (can block) |
| **Publisher** | Posts to Instagram and the Facebook Page through the Meta Graph API at the scheduled time, with UTM-tagged links. | After approval |
| **Community Manager** | Reads comments and DMs on Instagram and Facebook, drafts replies that point to the order page, and adds hot leads to the Sheet. | Drafts only |
| **Outreach Drafter** | Finds wedding photographers, makeup artists, planners and marquees from public pages. Drafts personal DMs or emails with a referral offer. | Drafts only; the owner sends |
| **Groups Helper** | Drafts helpful posts for wedding and bridal Facebook groups. | Drafts only; the owner posts |
| **Analyst** | Weekly report: reach, saves, shares and comments per reel, plus requests from the Sheet. Tells the Strategist what to repeat. | Yes (report) |

## What the platforms allow (checked December 2026)

- **Instagram and Facebook Page:** auto-posting of Reels works through the free Graph API,
  up to 100 API posts per 24 hours. This needs a professional Instagram account linked to the
  Facebook Page, plus a free Meta developer app. Reading comments and DMs works the same way.
- **TikTok and YouTube (later):** API posting is private-only until each platform audits the app,
  so those would start as manual uploads.
- **Facebook groups:** Meta shut down the Groups API in April 2024, so group posts are drafts only.
- **DMs to vendors:** sending automated cold DMs breaks Instagram's rules and gets accounts
  restricted. The agent drafts them and the owner sends each one.

## Safety rules

1. An **approval queue** in the IntellAte app: the owner sees each reel, caption and reply,
   then approves, edits or rejects it.
   For weeks 1–2 everything needs approval. After that, Instagram and Facebook posts that pass
   the Reviewer may go out by themselves. Replies always need approval.
2. No ads permission is requested, so the agent cannot spend money even by mistake.
3. Limits: at most 2 posts a day per platform, and no more than 30 drafted replies a day.
4. A **Pause** switch in Settings stops all posting at once.
5. Visitor and buyer data stays with Groq and Cloudflare only, never Gemini (Gemini's free tier
   may train on prompts).
6. Every action is logged to `~/LLM/logs/social/`.

## Phase 1 launch (3 weeks, free)

- **Week 1:** set up the accounts and bio link. Post 5 reels from the existing card videos
  (open-the-invite, three-event set, Cinematic 3D, paper card vs. digital, price reveal).
  The Outreach Drafter prepares 20 vendor messages.
- **Week 2:** the Analyst picks the top two hooks, and the Strategist makes three new versions
  of each. Groups Helper drafts are posted in 5 groups.
- **Week 3:** keep doing what worked. Decide whether to add paid ads based on saves, shares,
  DMs and email requests per reel.

## Build order

| Step | What | Size |
|---|---|---|
| M1 | Reel factory (ffmpeg + card videos + text) and caption writer, with an approval queue in the IntellAte app. The owner posts by hand. **Done 11 Dec 2026:** `~/LLM/social.py`, the Social tab in the panel, `test_social.py`. | 2–3 days |
| M2 | Meta Graph API publisher with a schedule (launchd runs it while the Mac is on). **Built 11 Dec 2026:** `~/LLM/publisher.py`, Schedule / Post now in the Social tab; waiting on the owner's system-user token. | 1–2 days |
| M3 | Comment and DM reader, draft replies, leads into the Sheet. | 1–2 days |
| M4 | Analyst report, Outreach Drafter, Groups Helper; the Social Lead that starts specialists. | 2 days |

## Owner setup (free, done once)

Done on 11 Dec 2026:

- Instagram **@intell_ate** is a Business account (category Software company), linked to the
  IntellAte Facebook Page. Instagram DMs show in the Page inbox.
- Business portfolio **IntellAte** (ID 963374746713723) holds the Page and the Instagram account.
- Meta Pixel **IntellAte Website** (ID 1185383104437076) is live on the site through
  `NEXT_PUBLIC_META_PIXEL_ID` in Vercel (production).
- Meta developer app **IntellAte Studio** (App ID 1498756452184962), in development mode, in the
  IntellAte portfolio. Use cases: Instagram API (content publish, comments, messages) and Page
  management. Development mode is enough to post to our own accounts.

Still to do:

1. When the agent is built (M1), the owner generates a never-expiring system-user token in
   Business settings → Users → System users, with the Page and @intell_ate assigned, and pastes it
   into `~/LLM/settings.json` (never in git, never in chat).
2. Write the payment reply template in Gmail with your bank, SadaPay and Raast details.
