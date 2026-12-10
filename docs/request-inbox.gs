/**
 * IntellAte request inbox — paste this whole file into a Google Apps Script
 * project attached to a Google Sheet (Extensions → Apps Script).
 *
 * - Each request from the website becomes a row in the Sheet and an email to
 *   the Google account that owns this script.
 * - Visitors' own files (videos, pictures, documents) are saved in Google Drive,
 *   in "IntellAte requests/<reference>".
 * - Run `setup` once from the editor: it creates the secret and shows it to you
 *   in the log. Paste that into Vercel as REQUEST_INBOX_SECRET.
 *
 * Nothing here contains your email or phone number.
 */

const ROOT_FOLDER = "IntellAte requests";
/** The Sheet's ID (from its URL), for a standalone script. Leave "" when the script is attached to the Sheet. */
const SHEET_ID = "";
const CHUNK = 3 * 1024 * 1024;

function setup() {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty("SECRET");
  if (!secret) {
    secret = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
    props.setProperty("SECRET", secret);
  }
  DriveApp.getRootFolder(); // asks for Drive access now, not on the first upload
  if (SHEET_ID) SpreadsheetApp.openById(SHEET_ID);
  MailApp.getRemainingDailyQuota();
  Logger.log("REQUEST_INBOX_SECRET = " + secret);
  Logger.log("Copy the value above into Vercel. Then Deploy → New deployment → Web app.");
}

function doPost(e) {
  const secret = PropertiesService.getScriptProperties().getProperty("SECRET");
  let data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return out_("bad json");
  }
  if (!secret || data.secret !== secret) return out_("no");
  delete data.secret;
  if (!/^IA-[A-Z0-9]{4,16}$/.test(String(data.id || ""))) return out_("bad id");
  if (data.action === "chunk") return chunk_(data);
  return request_(data);
}

function request_(data) {
  const sheet = (SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet()).getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Received", "Ref", "Kind", "Title", "Name", "Phone", "Email", "Prefers", "Notes", "Design link", "Files", "Summary"]);
  }
  const c = data.contact || {};
  const files = data.files || [];
  const folderUrl = files.length ? requestFolder_(data.id).getUrl() : "";
  sheet.appendRow([
    data.receivedAt, data.id, data.kind, data.title,
    c.contactName, "'" + (c.contactPhone || ""), c.contactEmail, c.preferredChannel, c.notes,
    data.draftLink || "", folderUrl, (data.summary || []).join("\n"),
  ]);
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: "IntellAte request " + data.id + ": " + data.title,
    body: [
      c.contactName + " · " + c.contactPhone + (c.contactEmail ? " · " + c.contactEmail : "") + " (prefers " + c.preferredChannel + ")",
      "",
    ]
      .concat(data.summary || [])
      .concat([
        "",
        data.draftLink ? "Open their design: " + data.draftLink : "",
        folderUrl ? "Their files (arriving now): " + folderUrl : "",
        c.notes ? "Notes: " + c.notes : "",
      ])
      .join("\n"),
  });
  return out_("ok");
}

/** One 3 MB piece of a visitor's file, appended with Drive's resumable upload. */
function chunk_(d) {
  if (!/^[a-z0-9-]{6,40}$/.test(String(d.fileId || ""))) return out_("bad file");
  const props = PropertiesService.getScriptProperties();
  const key = "up:" + d.id + ":" + d.fileId;
  let session = props.getProperty(key);
  const bytes = Utilities.base64Decode(d.data || "");
  if (d.part === 0) {
    const res = UrlFetchApp.fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable", {
      method: "post",
      contentType: "application/json; charset=UTF-8",
      headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "X-Upload-Content-Type": d.type || "application/octet-stream" },
      payload: JSON.stringify({ name: String(d.name || "file").slice(0, 120), parents: [requestFolder_(d.id).getId()] }),
      muteHttpExceptions: true,
    });
    const h = res.getHeaders();
    session = h.Location || h.location;
    if (!session) return out_("no session " + res.getResponseCode());
    props.setProperty(key, session);
  }
  if (!session) return out_("no session");
  const start = d.part * CHUNK;
  const end = start + bytes.length - 1;
  const last = d.part === d.parts - 1;
  const res = UrlFetchApp.fetch(session, {
    method: "put",
    payload: bytes,
    headers: { "Content-Range": "bytes " + start + "-" + end + "/" + (last ? end + 1 : "*") },
    muteHttpExceptions: true,
  });
  const code = res.getResponseCode();
  if (last) props.deleteProperty(key);
  return out_(code === 308 || code === 200 || code === 201 ? "ok" : "drive " + code);
}

function requestFolder_(id) {
  const roots = DriveApp.getFoldersByName(ROOT_FOLDER);
  const root = roots.hasNext() ? roots.next() : DriveApp.createFolder(ROOT_FOLDER);
  const found = root.getFoldersByName(id);
  return found.hasNext() ? found.next() : root.createFolder(id);
}

function out_(text) {
  return ContentService.createTextOutput(text);
}
