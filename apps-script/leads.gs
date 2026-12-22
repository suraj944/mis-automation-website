/**
 * DataPilot website leads -> Google Sheet (+ email alert)
 *
 * Setup:
 * 1. Create a new Google Sheet named "DataPilot Leads".
 * 2. Extensions > Apps Script. Delete the sample code and paste this file.
 * 3. Click Deploy > New deployment > Select type: Web app.
 *    Execute as: Me.  Who has access: Anyone.  Click Deploy and allow access.
 * 4. Copy the Web app URL (ends in /exec).
 * 5. In index.html (and each service page), set:  const LEADS_URL='PASTE_URL_HERE';
 */
const NOTIFY_EMAIL = 'surajsingh511921@gmail.com';

function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Date', 'Name', 'Phone', 'Company', 'Need', 'Details', 'Page', 'Status']);
  }
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) {}
  const clean = v => String(v || '').slice(0, 500).replace(/^[=+\-@]/, "'$&"); // stop formula injection
  const row = [new Date(), clean(d.name), clean(d.phone), clean(d.company), clean(d.need), clean(d.details), clean(d.page), 'New'];
  sheet.appendRow(row);
  try {
    MailApp.sendEmail(NOTIFY_EMAIL, 'New website lead: ' + row[1],
      'Name: ' + row[1] + '\nPhone: ' + row[2] + '\nCompany: ' + row[3] + '\nNeed: ' + row[4] + '\nDetails: ' + row[5] + '\nPage: ' + row[6]);
  } catch (err) {}
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
