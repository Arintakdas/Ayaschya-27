/**
 * Google Apps Script Web App for Ayaschya 27 (Database + Free Email via MailApp + Sheet Redesign)
 * Deploy as Web App -> Execute as: Me, Who has access: Anyone
 * Set Script Property: WEBAPP_SECRET = <matching GOOGLE_SHEETS_WEBAPP_SECRET>
 */

var PRIMARY_TABS = {
  student_summary: '#22F08C',
  games: '#22F08C',
  organizers: '#22F08C',
  sponsors: '#22F08C',
  payments: '#0B7A3E',
  registrations: '#0B7A3E',
  users: '#0B7A3E',
  settings: '#475569',
  email_logs: '#475569',
  audit_log: '#475569',
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Ayaschya 27')
    .addItem('Redesign & Format All Sheets', 'redesignAllSheets')
    .addToUi();
}

function styleSheet_(sheet) {
  var lastRow = Math.max(sheet.getLastRow(), 1);
  var lastCol = Math.max(sheet.getLastColumn(), 1);

  sheet.setFrozenRows(1);
  sheet.setHiddenGridlines(false);

  var tabColor = PRIMARY_TABS[sheet.getName()];
  if (tabColor) {
    sheet.setTabColor(tabColor);
  }

  // Header styling: Dark bunker emerald + neon green bold text
  var headerRange = sheet.getRange(1, 1, 1, lastCol);
  headerRange
    .setBackground('#0A1913')
    .setFontColor('#39FF88')
    .setFontWeight('bold')
    .setFontFamily('Roboto')
    .setFontSize(10)
    .setHorizontalAlignment('left')
    .setVerticalAlignment('middle')
    .setWrap(true);
  sheet.setRowHeight(1, 34);

  if (lastRow > 1) {
    var bodyRange = sheet.getRange(2, 1, lastRow - 1, lastCol);
    bodyRange
      .setFontFamily('Roboto')
      .setFontSize(10)
      .setFontColor('#0F172A')
      .setVerticalAlignment('middle')
      .setWrap(true);

    // Subtle alternating row colors
    var bandings = sheet.getBandings();
    for (var b = 0; b < bandings.length; b++) {
      bandings[b].remove();
    }
    sheet
      .getRange(1, 1, lastRow, lastCol)
      .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREEN, true, false);
    headerRange.setBackground('#0A1913').setFontColor('#39FF88');

    // Status conditional formatting (PAID / FREE / SENT / PENDING / FAILED)
    var rules = [
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('PAID')
        .setBackground('#D1FAE5')
        .setFontColor('#065F46')
        .setBold(true)
        .setRanges([bodyRange])
        .build(),
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('SENT')
        .setBackground('#D1FAE5')
        .setFontColor('#065F46')
        .setBold(true)
        .setRanges([bodyRange])
        .build(),
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('FREE')
        .setBackground('#DBEAFE')
        .setFontColor('#1E40AF')
        .setBold(true)
        .setRanges([bodyRange])
        .build(),
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('PENDING')
        .setBackground('#FEF3C7')
        .setFontColor('#92400E')
        .setBold(true)
        .setRanges([bodyRange])
        .build(),
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('FAILED')
        .setBackground('#FEE2E2')
        .setFontColor('#991B1B')
        .setBold(true)
        .setRanges([bodyRange])
        .build(),
    ];
    sheet.setConditionalFormatRules(rules);
  }

  // Clean borders + sensible column widths
  sheet
    .getRange(1, 1, lastRow, lastCol)
    .setBorder(true, true, true, true, true, true, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);

  for (var c = 1; c <= lastCol; c++) {
    sheet.autoResizeColumn(c);
    var w = sheet.getColumnWidth(c);
    if (w < 110) sheet.setColumnWidth(c, 110);
    if (w > 320) sheet.setColumnWidth(c, 320);
  }
}

function ensureColumn_(sheet, colName) {
  var lastCol = sheet.getLastColumn();
  if (lastCol === 0) return;
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i]).trim() === colName) return;
  }
  sheet.getRange(1, lastCol + 1).setValue(colName);
}

function splitOrganizerRows_(sheet) {
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return;

  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0].map(function (h) { return String(h).trim(); });
  var idCol = headers.indexOf('id');
  var nameCol = headers.indexOf('name');
  var phoneCol = headers.indexOf('phone');
  var waCol = headers.indexOf('whatsapp');
  var emailCol = headers.indexOf('email');
  var activeCol = headers.indexOf('active');
  if (nameCol === -1) return;

  var newRows = [values[0]];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var rawName = String(row[nameCol] || '').trim();
    if (!rawName) continue;

    var names = rawName.split(/\s*(?:&&|&)\s*/).filter(function (n) { return n.trim().length > 0; });
    if (names.length <= 1) {
      var single = row.slice();
      if (idCol !== -1 && !String(single[idCol] || '').trim()) {
        single[idCol] = 'org_' + Utilities.getUuid().replace(/-/g, '').slice(0, 20);
      }
      if (activeCol !== -1 && String(single[activeCol] || '').trim() === '') {
        single[activeCol] = 'TRUE';
      }
      newRows.push(single);
      continue;
    }

    for (var k = 0; k < names.length; k++) {
      var copy = row.slice();
      copy[nameCol] = names[k].trim();
      if (k === 0) {
        if (idCol !== -1 && !String(copy[idCol] || '').trim()) {
          copy[idCol] = 'org_' + Utilities.getUuid().replace(/-/g, '').slice(0, 20);
        }
      } else {
        if (idCol !== -1) copy[idCol] = 'org_' + Utilities.getUuid().replace(/-/g, '').slice(0, 20);
        if (phoneCol !== -1) copy[phoneCol] = '';
        if (waCol !== -1) copy[waCol] = '';
        if (emailCol !== -1) copy[emailCol] = '';
      }
      if (activeCol !== -1 && String(copy[activeCol] || '').trim() === '') {
        copy[activeCol] = 'TRUE';
      }
      newRows.push(copy);
    }
  }

  sheet.clearContents();
  sheet.getRange(1, 1, newRows.length, lastCol).setValues(newRows);
}

function redesignAllSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // Ensure sponsors tab exists
  var sponsors = ss.getSheetByName('sponsors');
  if (!sponsors) {
    sponsors = ss.insertSheet('sponsors');
    sponsors.getRange(1, 1, 1, 7).setValues([['id', 'name', 'tier', 'logoUrl', 'websiteUrl', 'sort', 'active']]);
  }

  // Ensure organizers has imageUrl and linkedinUrl columns and split 2-name rows into single-name rows
  var organizers = ss.getSheetByName('organizers');
  if (organizers) {
    ensureColumn_(organizers, 'imageUrl');
    ensureColumn_(organizers, 'linkedinUrl');
    splitOrganizerRows_(organizers);
  }

  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    styleSheet_(sheets[i]);
  }
}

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

  // Action: Redesign & Format All Sheets
  if (body.action === 'format_sheets') {
    redesignAllSheets();
    return ContentService.createTextOutput(JSON.stringify({ ok: true, formatted: true }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Default Action: Write Sheet Table
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var existingSheet = ss.getSheetByName(body.table);
  var isNew = !existingSheet;
  var sheet = existingSheet || ss.insertSheet(body.table);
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
  if (isNew) {
    styleSheet_(sheet);
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
