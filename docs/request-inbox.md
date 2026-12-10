# Request inbox (owner setup, free)

Visitors never see your email or phone number. When they send a design or brief
from `/create`, the site posts it to **your own** Google Apps Script. The script
adds a row to a Google Sheet and emails you. You then contact the visitor
yourself. It costs nothing and needs no paid service.

## 1. Make the script (5 minutes)

1. Create a new Google Sheet (for example "IntellAte requests").
2. In the Sheet: **Extensions → Apps Script**. Delete what's there and paste the code below.
3. Change `SECRET` to a long random phrase only you know.
4. **Deploy → New deployment → Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and copy the URL (ends in `/exec`).
5. Approve the permissions Google asks for (Sheets + sending email from your account).

```js
const SECRET = "change-me-to-a-long-random-phrase";

function doPost(e) {
  const data = JSON.parse(e.postData.contents || "{}");
  if (data.secret !== SECRET) return ContentService.createTextOutput("no");
  delete data.secret;

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Received", "Ref", "Kind", "Title", "Name", "Phone", "Email", "Prefers", "Notes", "Design link", "Summary"]);
  }
  const c = data.contact || {};
  sheet.appendRow([
    data.receivedAt, data.id, data.kind, data.title,
    c.contactName, c.contactPhone, c.contactEmail, c.preferredChannel, c.notes,
    data.draftLink || "", (data.summary || []).join("\n"),
  ]);

  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: `IntellAte request ${data.id}: ${data.title}`,
    body: [
      `${c.contactName} · ${c.contactPhone}${c.contactEmail ? " · " + c.contactEmail : ""} (prefers ${c.preferredChannel})`,
      "",
      ...(data.summary || []),
      "",
      data.draftLink ? `Open their design: ${data.draftLink}` : "",
      c.notes ? `Notes: ${c.notes}` : "",
    ].join("\n"),
  });
  return ContentService.createTextOutput("ok");
}
```

The email goes to the Google account that owns the script, so your address is
never written in the site's code.

## 2. Tell the website about it

In Vercel → Project → Settings → Environment Variables (Production), add:

| Name | Value |
| --- | --- |
| `REQUEST_INBOX_URL` | the `/exec` URL from step 4 |
| `REQUEST_INBOX_SECRET` | the same phrase as `SECRET` |

Redeploy. Until these are set, the live site can't deliver requests and tells
the visitor to try again later. On your own computer (`npm run dev`) every
request is also saved to `.data/requests/` so you can test without the script.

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
