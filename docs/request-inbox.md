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
to that folder. Videos can be up to 100 MB; pictures and documents up to 10 MB.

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

## 3. The assistant

The editor's assistant runs entirely on the visitor's device. It has no API
keys, no paid service and no usage limits, so a visitor can never run up a bill
or talk it into spending anything. Nothing they type leaves their browser until
they press Send. No environment variables are needed for it. If `GROQ_API_KEY`
is still set in Vercel, it's unused and can be deleted.

### How it learns

- **On each device.** When the assistant doesn't understand a message and the
  visitor then shows it (by rephrasing, or by making the change in a tab), it
  remembers that for next time, on that device only. It learns looks
  (colours, fonts, openings, music and similar), never names, dates or venues.
- **For everyone, through you.** When a visitor presses Send, what the
  assistant missed and learned on their device travels with the request, with
  digits, phone numbers and emails removed. In the Sheet these are the
  `Assistant missed:` and `Assistant lesson:` lines. Nothing a stranger types
  changes the assistant for other visitors until you decide it should.
- **Into the code and your LLM.** To collect them, download the Sheet as CSV
  and run:

  ```
  npx tsx scripts/editor/export-lessons.ts path/to/sheet.csv
  ```

  This writes `.data/assistant-lessons.jsonl` (also reading local test
  requests in `.data/requests/`). Each line is a phrase and what it should do.
  Good ones become new rules in `src/editor/assistant/` and examples for the
  model in `~/LLM`.

### Checking it

```
npx tsx scripts/editor/check-assistant.ts
npx tsx scripts/editor/check-assistant-blind.ts
npx tsx scripts/editor/check-assistant-blind.ts scripts/editor/assistant-holdout.json
npx tsx scripts/editor/check-assistant-blind.ts scripts/editor/assistant-fresh.json
npx tsx scripts/editor/check-assistant-blind.ts scripts/editor/assistant-edge.json
npx tsx scripts/editor/check-assistant-blind.ts scripts/editor/assistant-everyday.json
npx tsx scripts/editor/check-assistant-blind.ts scripts/editor/assistant-final.json
npx tsx scripts/editor/check-editor.ts
```

The first is the assistant's own regression list. The six case files were
written by separate reviewers who never saw the code, from how people actually
type (English, Roman Urdu, Urdu script, typos). When a new kind of message
fails, add it as a case before fixing it, so it stays fixed.

## Deleting a request (kept 30 days)

Type `delete` in a request's **Deleted** column (M), or run `deleteRequest("IA-XXXX")`.
Its Drive folder goes to the Drive trash and the row is stamped with the date. Both
can be restored for 30 days (`restoreRequest("IA-XXXX")`, or Drive → Trash); after
that the daily `cleanUp` removes the row and Google empties the trash. After pasting
the updated script, run `setup` once more so the daily trigger is added (the secret
doesn't change).

On the website, files a visitor removes in the editor stay on their device for 30 days
under **Media → Recently removed**, where they can be restored.

## Files can't be downloaded from the site

`src/proxy.ts` refuses the studio's films and pictures (`/cards/…`) when they're
opened on their own in a tab, saved with "Save video as", or shown on another site.
Videos have no download button or picture-in-picture, and no right-click menu.
Visitors' files go only to the private Drive folder.
