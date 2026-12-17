/**
 * Google Apps Script Web App for Ayaschya 27 (Database + Free Email via MailApp)
 * Deploy as Web App -> Execute as: Me, Who has access: Anyone
 * Set Script Property: WEBAPP_SECRET = <matching GOOGLE_SHEETS_WEBAPP_SECRET>
 */
function doGet(e) {
  var table = (e && e.parameter && e.parameter.table) || 'games';
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(table);
  if (!sheet) {
    return ContentService.createTextOutput(JSON.stringify({ rows: [] }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) {
    return ContentService.createTextOutput(JSON.stringify({ rows: [] }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  var headers = values[0];
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      obj[headers[c]] = String(values[r][c] === undefined ? '' : values[r][c]);
    }
    rows.push(obj);
  }
  return ContentService.createTextOutput(JSON.stringify({ rows: rows }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var body = JSON.parse(e.postData.contents);
  var expected = PropertiesService.getScriptProperties().getProperty('WEBAPP_SECRET') || '';
  if (expected && body.secret !== expected) {
    return ContentService.createTextOutput(JSON.stringify({ error: 'Unauthorized' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Action: Send Email via Google MailApp (no Resend/SMTP required)
  if (body.action === 'send_email') {
    MailApp.sendEmail({
      to: body.to,
      subject: body.subject,
      body: body.text || '',
      htmlBody: body.html || '',
      name: 'Ayaschya 27 — GCETTS',
      replyTo: body.replyTo || 'ayaschya1908@gcetts.ac.in',
    });
    return ContentService.createTextOutput(JSON.stringify({ ok: true, emailed: true }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Default Action: Write Sheet Table
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(body.table) || ss.insertSheet(body.table);
  sheet.clearContents();
  var matrix = [body.headers];
  for (var i = 0; i < body.rows.length; i++) {
    var row = [];
    for (var j = 0; j < body.headers.length; j++) {
      var v = body.rows[i][body.headers[j]];
      row.push(v === null || v === undefined ? '' : String(v));
    }
    matrix.push(row);
  }
  sheet.getRange(1, 1, matrix.length, body.headers.length).setValues(matrix);
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
