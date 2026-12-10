/* Talks to the Apps Script. Without API_URL it runs in local mode (this browser only). */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const URL_ = (CFG.API_URL || '').trim();

  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
    json(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
  };

  const K = { key: 'sb.devkey', cache: 'sb.cache', local: 'sb.local.lines', recent: 'sb.recent' };
  let mem = null; // local-mode fallback when localStorage is blocked

  function localLines() {
    const v = LS.json(K.local, null) || mem;
    if (v) return v;
    const seed = JSON.parse(JSON.stringify(window.DEFAULT_LINES || []));
    saveLocal(seed);
    return seed;
  }
  function saveLocal(lines) { mem = lines; LS.set(K.local, JSON.stringify(lines)); }

  async function call(method, params) {
    let res;
    if (method === 'GET') {
      const q = new URLSearchParams(params).toString();
      res = await fetch(URL_ + (URL_.includes('?') ? '&' : '?') + q, { redirect: 'follow' });
    } else {
      res = await fetch(URL_, {
        method: 'POST', redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // no CORS preflight
        body: JSON.stringify(params)
      });
    }
    if (!res.ok) throw new Error('The spreadsheet answered with HTTP ' + res.status + '.');
    const j = await res.json();
    if (!j.ok) { const e = new Error(j.error || 'Something went wrong in the spreadsheet.'); e.code = j.code; throw e; }
    return j;
  }

  const API = {
    isLocal: !URL_,
    LS,
    devKey: LS.get(K.key) || '',
    setDevKey(k) { this.devKey = k || ''; k ? LS.set(K.key, k) : LS.del(K.key); },

    cached() { return LS.json(K.cache, null); },

    async list() {
      let lines;
      if (this.isLocal) lines = localLines();
      else lines = (await call('GET', this.devKey ? { action: 'list', key: this.devKey } : { action: 'list' })).lines;
      lines = lines.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
      LS.set(K.cache, JSON.stringify({ at: Date.now(), dev: !!this.devKey, lines }));
      return lines;
    },

    async checkKey(key) {
      if (this.isLocal) { if (!key) throw new Error('Type the password.'); return true; }
      await call('POST', { action: 'checkKey', key });
      return true;
    },

    async save(line) {
      if (this.isLocal) {
        const lines = localLines();
        const now = new Date().toISOString();
        const i = lines.findIndex(l => l.id === line.id);
        if (i >= 0) lines[i] = Object.assign({}, lines[i], line, { updatedAt: now });
        else lines.push(Object.assign({ opens: 0, createdAt: now, order: lines.length + 1 }, line, { updatedAt: now }));
        saveLocal(lines);
        return { line: lines.find(l => l.id === line.id) };
      }
      return call('POST', { action: 'save', key: this.devKey, line });
    },

    async remove(id) {
      if (this.isLocal) { saveLocal(localLines().filter(l => l.id !== id)); return {}; }
      return call('POST', { action: 'remove', key: this.devKey, id });
    },

    async reorder(ids) {
      if (this.isLocal) {
        const lines = localLines();
        ids.forEach((id, i) => { const l = lines.find(x => x.id === id); if (l) l.order = i + 1; });
        saveLocal(lines);
        return {};
      }
      return call('POST', { action: 'reorder', key: this.devKey, ids });
    },

    /* Counts an open. Fire-and-forget so it never delays the navigation. */
    trackOpen(id) {
      const recent = LS.json(K.recent, {});
      recent[id] = Date.now();
      LS.set(K.recent, JSON.stringify(recent));
      if (this.isLocal) {
        const lines = localLines(); const l = lines.find(x => x.id === id);
        if (l) { l.opens = (l.opens || 0) + 1; saveLocal(lines); }
        return;
      }
      const body = JSON.stringify({ action: 'open', id });
      try {
        if (navigator.sendBeacon && navigator.sendBeacon(URL_, new Blob([body], { type: 'text/plain;charset=utf-8' }))) return;
      } catch (e) { /* fall through */ }
      fetch(URL_, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body }).catch(() => {});
    },

    recent() { return LS.json(K.recent, {}); }
  };

  window.API = API;
})();
