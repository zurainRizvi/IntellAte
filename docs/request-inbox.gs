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
/**
 * The Sheet's ID (the long part of its URL between /d/ and /edit), for a script
 * that isn't attached to the Sheet. Run `setup` once after filling it in: the ID
 * is remembered, so pasting a newer version of this file later keeps working.
 */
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
  if (SHEET_ID) props.setProperty("SHEET_ID", SHEET_ID);
  sheet_(); // fails here, with a clear message, if the Sheet can't be found
  MailApp.getRemainingDailyQuota();
  addCleanUpTrigger_();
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
  const sheet = sheet_();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Received", "Ref", "Kind", "Title", "Name", "Phone", "Email", "Prefers", "Notes", "Design link", "Files", "Summary", "Deleted"]);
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

/* ------------------------------------------------------------ deleting
 * Deleting a request keeps it for 30 days before it's gone for good:
 *  1. In the Sheet, type "delete" in the request's "Deleted" column (M), or
 *     run deleteRequest("IA-XXXX") from the editor.
 *  2. Its Drive folder moves to the Drive trash (Google keeps trash for 30
 *     days, and you can restore it from there), and the row is stamped.
 *  3. cleanUp (run daily by the trigger `setup` adds) removes rows stamped
 *     more than 30 days ago. To undo within 30 days, run restoreRequest(id).
 */
const KEEP_DAYS = 30;

function sheet_() {
  const id = SHEET_ID || PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  const book = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw new Error("No Sheet: put the Sheet's ID in SHEET_ID at the top, then run setup once.");
  return book.getSheets()[0];
}

function rowOf_(sheet, id) {
  const ids = sheet.getRange(1, 2, Math.max(1, sheet.getLastRow()), 1).getValues();
  for (let i = 0; i < ids.length; i++) if (ids[i][0] === id) return i + 1;
  return 0;
}

function deleteRequest(id) {
  const sheet = sheet_();
  const row = rowOf_(sheet, id);
  if (!row) return Logger.log("No request " + id);
  const folders = DriveApp.getFoldersByName(ROOT_FOLDER);
  if (folders.hasNext()) {
    const found = folders.next().getFoldersByName(id);
    while (found.hasNext()) found.next().setTrashed(true);
  }
  sheet.getRange(row, 13).setValue("Deleted " + new Date().toISOString());
  Logger.log(id + " deleted; it can be restored for " + KEEP_DAYS + " days with restoreRequest");
}

function restoreRequest(id) {
  const sheet = sheet_();
  const row = rowOf_(sheet, id);
  if (row) sheet.getRange(row, 13).setValue("");
  const trashed = DriveApp.getTrashedFolders();
  while (trashed.hasNext()) {
    const f = trashed.next();
    if (f.getName() === id) f.setTrashed(false);
  }
  Logger.log(id + " restored");
}

/** Daily: act on "delete" typed in column M, and remove rows deleted more than 30 days ago. */
function cleanUp() {
  const sheet = sheet_();
  const last = sheet.getLastRow();
  if (last < 2) return;
  const marks = sheet.getRange(2, 13, last - 1, 1).getValues();
  const ids = sheet.getRange(2, 2, last - 1, 1).getValues();
  const cutoff = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000;
  for (let i = marks.length - 1; i >= 0; i--) {
    const v = String(marks[i][0] || "").trim();
    if (/^delete$/i.test(v)) deleteRequest(ids[i][0]);
    const m = v.match(/^Deleted (.+)$/);
    if (m && new Date(m[1]).getTime() < cutoff) sheet.deleteRow(i + 2);
  }
}

function addCleanUpTrigger_() {
  if (ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === "cleanUp")) return;
  ScriptApp.newTrigger("cleanUp").timeBased().everyDays(1).atHour(3).create();
}

function out_(text) {
  return ContentService.createTextOutput(text);
}
