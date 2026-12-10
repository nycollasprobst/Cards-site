/**
 * Switchboard: backend in Google Apps Script.
 * Keeps the list of tools in the "Tools" tab of this spreadsheet.
 *
 * Anyone can READ the list and count an open (no login).
 * Adding, editing, hiding, reordering or deleting needs DEV_KEY.
 */

const DEV_KEY = 'change-this-key';      // <- SUA SENHA DE DESENVOLVEDOR (troque aqui, mantendo as aspas)
const SHEET_NAME = 'Tools';

const HEAD = ['id', 'order', 'title', 'description', 'url', 'category', 'status', 'color',
              'newTab', 'hidden', 'opens', 'lastOpened', 'createdAt', 'updatedAt'];

const SEED = [
  ['ame-ledger', 1, 'AME Ledger',
   'Weekly AME trackers. Upload the raw Excel export and the tables, totals and email-ready reports update on their own.',
   'https://nycollasprobst.github.io/AME-ledger/', 'Billing', 'live', 'blue'],
  ['expired-rtdd', 2, 'Expired RTDD - Dashboard',
   'Orders past their RTDD: charge-up follow-ups, ODM replies and the orders still waiting for an answer.',
   '', 'Orders', 'live', 'brass'],
  ['cara-tickets', 3, 'CARA Tickets dashboard',
   'CARA tickets in one view: what is open, who opened it and how long it has been waiting.',
   '', 'Tickets', 'live', 'violet']
];

const STATUSES = ['live', 'beta', 'maintenance'];
const COLORS = ['brass', 'red', 'blue', 'green', 'violet', 'ivory'];

/* ---------------- entry points ---------------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'ping') return out({ ok: true, at: new Date().toISOString() });
    if (p.action === 'list' || !p.action) {
      const dev = !!p.key && p.key === DEV_KEY;
      const lines = readAll().filter(l => dev || !l.hidden);
      if (!dev) lines.forEach(l => { delete l.lastOpened; });
      return out({ ok: true, dev: dev, lines: lines });
    }
    return out({ ok: false, error: 'Unknown action.' });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return out({ ok: false, error: 'The request was not valid JSON.' }); }

  try {
    if (body.action === 'open') return out(countOpen(body.id));

    if (body.key !== DEV_KEY) return out({ ok: false, code: 'bad_key', error: 'Wrong developer key.' });

    switch (body.action) {
      case 'checkKey': return out({ ok: true });
      case 'save':     return out(withLock(() => saveLine(body.line)));
      case 'remove':   return out(withLock(() => removeLine(body.id)));
      case 'reorder':  return out(withLock(() => reorder(body.ids)));
      default:         return out({ ok: false, error: 'Unknown action.' });
    }
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

/* ---------------- actions ---------------- */

function saveLine(line) {
  if (!line || !line.id) throw new Error('The tool has no id.');
  const title = clip(line.title, 60);
  if (!title) throw new Error('Give the tool a name.');
  const url = clip(line.url, 500);
  if (url && !/^https?:\/\//i.test(url)) throw new Error('The link must start with https:// or http://');

  const sh = sheet();
  const rows = sh.getDataRange().getValues();
  const now = new Date().toISOString();
  let rowIdx = -1;
  for (let i = 1; i < rows.length; i++) if (String(rows[i][0]) === String(line.id)) { rowIdx = i; break; }

  const prev = rowIdx > 0 ? toObj(rows[rowIdx]) : null;
  const maxOrder = rows.slice(1).reduce((m, r) => Math.max(m, Number(r[1]) || 0), 0);
  const obj = {
    id: clip(line.id, 60),
    order: prev ? prev.order : maxOrder + 1,
    title: title,
    description: clip(line.description, 160),
    url: url,
    category: clip(line.category, 30),
    status: STATUSES.indexOf(line.status) >= 0 ? line.status : 'live',
    color: COLORS.indexOf(line.color) >= 0 ? line.color : 'blue',
    newTab: line.newTab !== false,
    hidden: !!line.hidden,
    opens: prev ? prev.opens : 0,
    lastOpened: prev ? prev.lastOpened : '',
    createdAt: prev ? prev.createdAt : now,
    updatedAt: now
  };
  const row = HEAD.map(h => obj[h]);
  if (rowIdx > 0) sh.getRange(rowIdx + 1, 1, 1, HEAD.length).setValues([row]);
  else sh.appendRow(row);
  return { ok: true, line: obj };
}

function removeLine(id) {
  const sh = sheet();
  const ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  for (let i = ids.length - 1; i >= 1; i--) {
    if (String(ids[i][0]) === String(id)) { sh.deleteRow(i + 1); return { ok: true }; }
  }
  return { ok: true };
}

function reorder(ids) {
  if (!Array.isArray(ids)) throw new Error('Missing the new order.');
  const sh = sheet();
  const n = sh.getLastRow() - 1;
  if (n < 1) return { ok: true };
  const range = sh.getRange(2, 1, n, 2);
  const vals = range.getValues();
  vals.forEach(r => { const i = ids.indexOf(String(r[0])); if (i >= 0) r[1] = i + 1; });
  range.setValues(vals);
  return { ok: true };
}

function countOpen(id) {
  if (!id) return { ok: false, error: 'Missing id.' };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return { ok: true, skipped: true }; // never block the visitor
  try {
    const sh = sheet();
    const n = sh.getLastRow() - 1;
    if (n < 1) return { ok: true };
    const ids = sh.getRange(2, 1, n, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        const c = sh.getRange(i + 2, HEAD.indexOf('opens') + 1, 1, 2);
        const v = c.getValues()[0];
        c.setValues([[(Number(v[0]) || 0) + 1, new Date().toISOString()]]);
        return { ok: true };
      }
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------------- sheet helpers ---------------- */

function sheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
    // createdAt stays empty for the starting tools so they don't get the "New" badge
    const rows = SEED.map(s => s.concat([true, false, 0, '', '', '']));
    sh.getRange(2, 1, rows.length, HEAD.length).setValues(rows);
    sh.getRange('D:D').setWrap(true);
    sh.autoResizeColumns(1, HEAD.length);
  }
  return sh;
}

function readAll() {
  const sh = sheet();
  const rows = sh.getDataRange().getValues();
  return rows.slice(1).filter(r => r[0] !== '').map(toObj).sort((a, b) => a.order - b.order);
}

function toObj(r) {
  const o = {};
  HEAD.forEach((h, i) => { o[h] = r[i]; });
  o.id = String(o.id);
  o.order = Number(o.order) || 0;
  o.opens = Number(o.opens) || 0;
  o.newTab = !(o.newTab === false || String(o.newTab).toLowerCase() === 'false');
  o.hidden = o.hidden === true || String(o.hidden).toLowerCase() === 'true';
  ['createdAt', 'updatedAt', 'lastOpened'].forEach(k => { if (o[k] instanceof Date) o[k] = o[k].toISOString(); });
  ['title', 'description', 'url', 'category', 'status', 'color'].forEach(k => { o[k] = o[k] == null ? '' : String(o[k]); });
  return o;
}

function withLock(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error('The spreadsheet is busy. Try again in a few seconds.');
  try { return fn(); } finally { lock.releaseLock(); }
}

function clip(v, n) { return String(v == null ? '' : v).trim().slice(0, n); }

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor: creates the "Tools" tab with your three tools. */
function setup() {
  sheet();
  Logger.log('Ready: ' + readAll().length + ' tools in the "' + SHEET_NAME + '" tab.');
}
