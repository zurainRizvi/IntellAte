# Request inbox (owner setup, free)

Visitors never see your email or phone number. When they send a design or brief
from `/create`, the site posts it to **your own** Google Apps Script. The script
adds a row to a Google Sheet and emails you. You then contact the visitor
yourself. It costs nothing and needs no paid service.

## 1. Make the script (5 minutes)

1. Create a new Google Sheet (for example "IntellAte requests").
2. In the Sheet: **Extensions → Apps Script**. Delete what's there and paste the
   whole of [`request-inbox.gs`](request-inbox.gs). (For a standalone script, put
   the Sheet's ID from its URL in `SHEET_ID`.)
3. Pick `setup` in the function list and press **Run**. Google asks you to allow
   Sheets, Drive and sending email from your account: click through
   ("Advanced → Go to … (unsafe)" is normal for your own script).
   `setup` creates a random secret and prints it in the **Execution log** as
   `REQUEST_INBOX_SECRET = …`. Nobody else ever sees it.
4. **Deploy → New deployment → Web app**. Execute as: **Me**. Who has access:
   **Anyone**. Deploy and copy the URL (ends in `/exec`).

Each request becomes a row in the Sheet and an email to the Google account that
owns the script, so your address is never written in the site's code. Visitors'
own videos, pictures and documents are uploaded in 3 MB pieces and saved in your
Google Drive under **IntellAte requests/<reference>**; the row and the email link
to that folder. Files are limited to 45 MB each.

If you change the code later, use **Deploy → Manage deployments → Edit → New
version** so the `/exec` URL stays the same.

## 2. Tell the website about it

In Vercel → Project → Settings → Environment Variables (Production), add:

| Name | Value |
| --- | --- |
| `REQUEST_INBOX_URL` | the `/exec` URL from step 4 |
| `REQUEST_INBOX_SECRET` | the value `setup` printed in step 3 |

Redeploy. Until these are set, the live site can't deliver requests and tells
the visitor to try again later. On your own computer (`npm run dev`) every
request, with its files, is also saved to `.data/requests/` so you can test without the script.

## 3. The free assistant (optional)

The editor's assistant works fully on the visitor's device with no setup. To
let it use your free LLM keys from `~/LLM` as well, add any of these in Vercel:

| Name | What |
| --- | --- |
| `GROQ_API_KEY` | your Groq key (free tier) |
| `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` | Cloudflare Workers AI (free tier), used if Groq is busy |
| `INTELLATE_LLM_BASE_URL` + `INTELLATE_LLM_MODEL` (+ `INTELLATE_LLM_API_KEY`) | any other OpenAI-compatible endpoint, tried first |

Gemini is deliberately not used here: its free tier may use prompts for
training, and visitors type names and dates. When the free allowance runs out
or a provider is down, the editor quietly falls back to the on-device assistant.

The assistant's "skills" (system prompt + action schema) are generated from the
editor's code and published at `/api/assistant/skills`, so you can reuse them
in your own `~/LLM` setup.
