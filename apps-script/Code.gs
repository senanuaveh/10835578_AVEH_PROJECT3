/**
 * Joyabo French Online Classes — admission form receiver.
 *
 * Paste this into the Apps Script editor of the Google Sheet that should hold
 * the applications (Extensions → Apps Script), then deploy it as a web app.
 * Full walkthrough: README.md → "Step 2: Connect the Google Sheet".
 */

/* ===========================================================================
   Settings
   =========================================================================== */
var SETTINGS = {
  // Tab the applications are written to. Created automatically if missing.
  sheetName: 'Applications',

  // Email address that gets a note each time somebody applies.
  // Leave '' for no notification.
  notifyEmail: '',

  // Send the applicant a confirmation email with their reference number.
  emailApplicant: true,

  // Name the applicant sees as the sender of that confirmation.
  fromName: 'Joyabo French Classes',

  // Drawn signatures are saved as PNG files in this Drive folder and linked
  // from the sheet. Set to '' to skip saving signature images.
  signatureFolder: 'Joyabo French Admissions — Signatures'
};

/* Column order in the sheet. Add a row here and it appears in new sheets;
   for a sheet that already has a header row, add the header manually too. */
var COLUMNS = [
  ['Received',            function (d) { return new Date(); }],
  ['Reference',           'reference'],
  ['Full name',           'fullName'],
  ['Phone / WhatsApp',    'phone'],
  ['Email',               'email'],
  ['Date of birth',       'dob'],
  ['Gender',              'gender'],
  ['Category',            'category'],
  ['Category detail',     function (d) {
    return d.categoryUniversity || d.categorySHS || d.categoryProfession || d.categoryOther || '';
  }],
  ['French level',        'level'],
  ['Class time',          'slot'],
  ['Time requested',      'slotRequest'],
  ['Heard about us via',  function (d) {
    return d.source === 'Other' && d.sourceOther ? 'Other — ' + d.sourceOther : (d.source || '');
  }],
  ['Goal with French',    'goal'],
  ['Internet & device',   'internet'],
  ['Content focus',       'focus'],
  ['Declaration agreed',  function (d) { return d.declaration ? 'Yes' : 'No'; }],
  ['Signature (typed)',   'signature'],
  ['Signed on',           'signedOn'],
  ['Signature image',     '__signatureLink'],
  ['Status',              function (d) { return 'New'; }],
  ['Device',              'userAgent']
];

/* ===========================================================================
   Web app entry points
   =========================================================================== */

function doPost(e) {
  try {
    var data = readSubmission(e);

    if (!data.fullName || !data.phone) {
      return reply({ ok: false, error: 'The name and phone number were missing.' });
    }
    if (data.website) { // honeypot on the form — only bots fill it
      return reply({ ok: true, reference: data.reference || '', skipped: true });
    }

    data.__signatureLink = saveSignature(data);

    var sheet = getSheet();
    var row = COLUMNS.map(function (col) {
      var source = col[1];
      var value = typeof source === 'function' ? source(data) : data[source];
      return value === undefined || value === null ? '' : value;
    });
    sheet.appendRow(row);

    notify(data);

    return reply({ ok: true, reference: data.reference || '', row: sheet.getLastRow() });
  } catch (err) {
    // Keep a copy of anything that failed, so no application is ever lost.
    try {
      logFailure(err, e);
    } catch (ignored) {}
    return reply({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doGet() {
  return reply({
    ok: true,
    service: 'Joyabo French admission form',
    message: 'This endpoint is working. The form posts applications here.'
  });
}

/* ===========================================================================
   Helpers
   =========================================================================== */

function readSubmission(e) {
  var data = {};
  if (e && e.parameter) {
    Object.keys(e.parameter).forEach(function (k) { data[k] = e.parameter[k]; });
  }
  // The form falls back to a JSON body if the browser blocks the form post.
  if (e && e.postData && e.postData.contents && e.postData.type === 'application/json') {
    try {
      var json = JSON.parse(e.postData.contents);
      Object.keys(json).forEach(function (k) { data[k] = json[k]; });
    } catch (ignored) {}
  }
  return data;
}

function getSheet() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SETTINGS.sheetName);

  if (!sheet) {
    sheet = book.insertSheet(SETTINGS.sheetName);
  }
  if (sheet.getLastRow() === 0) {
    var headers = COLUMNS.map(function (col) { return col[0]; });
    sheet.appendRow(headers);
    var head = sheet.getRange(1, 1, 1, headers.length);
    head.setFontWeight('bold')
        .setBackground('#1B50A8')
        .setFontColor('#FFFFFF')
        .setVerticalAlignment('middle');
    sheet.setRowHeight(1, 34);
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 150); // Received
    sheet.setColumnWidth(2, 140); // Reference
    sheet.setColumnWidth(3, 190); // Full name
    sheet.setColumnWidth(14, 320); // Goal with French
    sheet.getRange(2, 1, sheet.getMaxRows() - 1, headers.length).setVerticalAlignment('top');
  }
  return sheet;
}

function saveSignature(data) {
  var dataUrl = data.signatureImage;
  delete data.signatureImage; // never write the raw image into a cell
  if (!dataUrl || !SETTINGS.signatureFolder) return '';
  if (dataUrl.indexOf('data:image/png;base64,') !== 0) return '';

  try {
    var bytes = Utilities.base64Decode(dataUrl.substring('data:image/png;base64,'.length));
    var safeName = String(data.fullName || 'applicant').replace(/[^\w\s-]/g, '').trim() || 'applicant';
    var blob = Utilities.newBlob(bytes, 'image/png',
      (data.reference || 'signature') + ' — ' + safeName + '.png');
    return folder().createFile(blob).getUrl();
  } catch (err) {
    return ''; // a missing signature image must never block the application
  }
}

function folder() {
  var found = DriveApp.getFoldersByName(SETTINGS.signatureFolder);
  return found.hasNext() ? found.next() : DriveApp.createFolder(SETTINGS.signatureFolder);
}

function notify(data) {
  var detail = data.categoryUniversity || data.categorySHS ||
               data.categoryProfession || data.categoryOther || '';

  if (SETTINGS.notifyEmail) {
    var lines = [
      'New French class application',
      '',
      'Reference:  ' + (data.reference || ''),
      'Name:       ' + (data.fullName || ''),
      'Phone:      ' + (data.phone || ''),
      'Email:      ' + (data.email || ''),
      'Category:   ' + (data.category || '') + (detail ? ' (' + detail + ')' : ''),
      'Level:      ' + (data.level || ''),
      'Class time: ' + (data.slot || '') + (data.slotRequest ? ' — asked for: ' + data.slotRequest : ''),
      'Focus:      ' + (data.focus || ''),
      'Internet:   ' + (data.internet || ''),
      'Heard via:  ' + (data.source || '') + (data.sourceOther ? ' (' + data.sourceOther + ')' : ''),
      '',
      'Goal with French:',
      data.goal || '',
      '',
      SpreadsheetApp.getActiveSpreadsheet().getUrl()
    ];
    MailApp.sendEmail({
      to: SETTINGS.notifyEmail,
      subject: 'French class application — ' + (data.fullName || 'new applicant'),
      body: lines.join('\n'),
      name: SETTINGS.fromName
    });
  }

  if (SETTINGS.emailApplicant && data.email && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(data.email)) {
    var first = String(data.fullName || '').split(' ')[0] || 'there';
    var body = [
      'Hello ' + first + ',',
      '',
      'We have received your admission form for Joyabo French Online Classes.',
      '',
      'Your reference: ' + (data.reference || ''),
      'Class time you chose: ' + (data.slot || ''),
      '',
      'What happens next:',
      '1. We confirm your class slot by WhatsApp or a call.',
      '2. You pay the first month\'s tuition before classes begin.',
      '3. You get the class link, and day one starts with your assessment.',
      '',
      'A bientot,',
      SETTINGS.fromName
    ].join('\n');
    try {
      MailApp.sendEmail({
        to: data.email,
        subject: 'We received your French class application (' + (data.reference || '') + ')',
        body: body,
        name: SETTINGS.fromName
      });
    } catch (err) {
      // Out of daily email quota, or a bad address — the application still stands.
    }
  }
}

function logFailure(err, e) {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName('Errors') || book.insertSheet('Errors');
  if (sheet.getLastRow() === 0) sheet.appendRow(['When', 'Error', 'Raw submission']);
  var raw = '';
  try {
    raw = e && e.parameter ? JSON.stringify(e.parameter).slice(0, 40000) : '';
  } catch (ignored) {}
  sheet.appendRow([new Date(), String(err), raw]);
}

function reply(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ===========================================================================
   Run this once from the editor to check the sheet is set up correctly.
   It writes a test row you can delete afterwards.
   =========================================================================== */
function testWithSampleRow() {
  var result = doPost({
    parameter: {
      reference: 'JFC-TEST-0001',
      fullName: 'Test Applicant',
      phone: '0201234567',
      email: '',
      dob: '2001-04-12',
      gender: 'Female',
      category: 'University student',
      categoryUniversity: 'Level 300',
      level: 'A1 — Beginner',
      slot: 'Option 1 — 5:30 PM to 7:30 PM',
      source: 'Instagram',
      goal: 'Pass DELF B1 and work with francophone clients.',
      internet: 'Yes',
      focus: 'General / everyday and work',
      declaration: 'Yes',
      signature: 'Test Applicant',
      signedOn: '2026-01-01',
      userAgent: 'Apps Script test'
    }
  });
  Logger.log(result.getContent());
}
