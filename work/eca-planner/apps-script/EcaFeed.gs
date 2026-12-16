/** @OnlyCurrentDoc */
/**
 * HeadStart ECA Catalog Browser: read-only feed from the ECA master sheet.
 *
 * Source of truth: apps-script/eca-feed/EcaFeed.gs in the headstart-wp repo. It is its own file in the
 * sheet's Apps Script project (Extensions > Apps Script), next to the team's own files, which it doesn't touch.
 * @OnlyCurrentDoc (above) limits the project to this one spreadsheet. Never edit it only in Google.
 *
 * Deployed as a web app, it returns JSON with ONLY the columns and rows parents see on the website:
 * code, programme, day, time, location, group size, type, fees per term and the year-group ticks,
 * plus the section each row sits in and the campus banner. Staff names, teachers, accounting codes,
 * hours, Engage status and the sheet row number never leave Google. Rows marked Cancelled or Remove ECA,
 * and internal rows (staff duties, pastoral meetings, ECA monitoring, rainy-day cover; see isInternal_),
 * are left out here. The WordPress plugin (0.3.1) filters the same rows again, so keep the two in step.
 */
var FEED_VERSION = 1;
var TABS = { chaofah: 'ChaofahCity ECAs (ALL)', cherngtalay: 'Cherngtalay ECAs (ALL)' };
var DESCRIPTIONS_TAB = 'WebsiteDesciptions';
var HEADER_ROW = 4;
var BANNER_ROW = 3;
// Columns by position (0 = column A). Both campus tabs share this layout; the header check below stops the
// feed if a column moves, so the website keeps its last good copy instead of showing wrong data.
var COL = {
  code: 0, title: 3, status: 4, day: 11, time: 13, location: 14, capacity: 15, type: 16,
  t1Weeks: 18, t1PerSession: 19, t1Admin: 20, t1Total: 21,
  t23Weeks: 24, t23PerSession: 25, t23Admin: 26, t23Total: 27,
  years: 33 // Pre School, Early Years, Reception, Year 1 ... Year 13 (16 columns)
};
var EXPECT = { 0: 'unique code', 3: 'programme', 4: 'engage status', 11: 'day of the week', 13: 'time',
  14: 'location', 21: 't1 fees', 27: 't2&3 fees', 33: 'pre school', 48: 'year 13' };
var LAST_COL = 49;
var EXCLUDE_STATUS = /cancelled|remove eca/i;

// Internal rows, never public. Same rules as hs_eca_planner_is_internal_row() in the plugin and as the browser.
function isInternal_(type, section, title) {
  return /duty/i.test(type) || /rainy day|staff dut|for parents|leadership/i.test(section) ||
    /leadership|\blead\b|meeting|monitoring/i.test(title) || /^eca monitoring/i.test(section);
}

function doGet() {
  try {
    return json_(buildFeed_());
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}

function buildFeed_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var descriptions = readDescriptions_(book);
  var campuses = {};
  Object.keys(TABS).forEach(function (campus) {
    var sheet = book.getSheetByName(TABS[campus]);
    if (!sheet) throw new Error('Tab not found: ' + TABS[campus]);
    var values = sheet.getRange(1, 1, sheet.getLastRow(), LAST_COL).getDisplayValues();
    var header = values[HEADER_ROW - 1].map(function (h) { return String(h).trim().toLowerCase(); });
    Object.keys(EXPECT).forEach(function (i) {
      if (header[i].indexOf(EXPECT[i]) !== 0) {
        throw new Error(TABS[campus] + ': column ' + (Number(i) + 1) + ' is "' + header[i] + '", expected "' + EXPECT[i] + '". The sheet layout changed.');
      }
    });
    var rows = [];
    var section = '';
    for (var r = HEADER_ROW; r < values.length; r++) {
      var v = values[r];
      var code = String(v[COL.code]).trim();
      var title = String(v[COL.title]).trim();
      if (!code) {
        if (title) section = title;
        continue;
      }
      if (code.toLowerCase() === 'unique code') continue; // a copy of the header row
      if (EXCLUDE_STATUS.test(String(v[COL.status]))) continue;
      if (isInternal_(t_(v[COL.type]), section, title)) continue;
      rows.push({
        code: code, title: title, section: section,
        day: t_(v[COL.day]), time: t_(v[COL.time]), location: t_(v[COL.location]),
        capacity: t_(v[COL.capacity]), type: t_(v[COL.type]),
        t1: [t_(v[COL.t1Weeks]), t_(v[COL.t1PerSession]), t_(v[COL.t1Admin]), t_(v[COL.t1Total])],
        t23: [t_(v[COL.t23Weeks]), t_(v[COL.t23PerSession]), t_(v[COL.t23Admin]), t_(v[COL.t23Total])],
        years: v.slice(COL.years, COL.years + 16).map(function (x) { return String(x).trim().toUpperCase() === 'TRUE' || String(x).trim() === '1'; }),
        description: descriptions[code] || ''
      });
    }
    var banner = values[BANNER_ROW - 1].map(t_).filter(String).join(' ').replace(/\s+/g, ' ').trim();
    campuses[campus] = { banner: banner, rows: rows };
  });
  return { feedVersion: FEED_VERSION, generatedAt: new Date().toISOString(), campuses: campuses };
}

function readDescriptions_(book) {
  var sheet = book.getSheetByName(DESCRIPTIONS_TAB);
  var out = {};
  if (!sheet || sheet.getLastRow() < 1) return out;
  sheet.getRange(1, 1, sheet.getLastRow(), 2).getDisplayValues().forEach(function (r) {
    var code = String(r[0]).trim();
    var text = String(r[1]).trim();
    if (code && text && code.toLowerCase() !== 'unique code') out[code] = text;
  });
  return out;
}

function t_(x) { return String(x == null ? '' : x).trim(); }

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

/** Run this from the editor to check the feed without deploying: View > Logs shows the row counts. */
function testFeed() {
  var feed = buildFeed_();
  Object.keys(feed.campuses).forEach(function (c) { Logger.log(c + ': ' + feed.campuses[c].rows.length + ' rows'); });
}
