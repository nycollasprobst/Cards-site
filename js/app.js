/* Switchboard: renders the tool cards, search, filters and shortcuts. */
(function () {
  'use strict';
  const API = window.API;
  const CFG = window.APP_CONFIG || {};
  const COLORS = window.CORD_COLORS;
  const $ = (s, r = document) => r.querySelector(s);

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const S = { lines: [], q: '', cat: 'all', dev: false, firstPaint: true };

  const els = {
    grid: $('#lines'), chips: $('#chips'), search: $('#search'), empty: $('#empty'), emptyQ: $('#emptyQ'),
    hint: $('#sub'), greet: $('#greet'), today: $('#today'), sync: $('#sync'), toast: $('#toast'), foot: $('#footNote')
  };

  /* ---------- helpers ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const hostOf = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return ''; } };
  const color = k => COLORS[k] || COLORS.blue;
  const isNew = l => l.createdAt && (Date.now() - new Date(l.createdAt).getTime()) < 14 * 864e5;
  const STATUS = { live: 'Live', beta: 'Beta', maintenance: 'Under maintenance' };
  // A tool's logo: the uploaded one, or the starting logo for the first three tools
  const logoOf = l => (l.logo === undefined ? ((window.DEFAULT_LOGOS || {})[l.id] || '') : (l.logo || ''));
  function tileHTML(l, cls) {
    const lg = logoOf(l);
    return lg
      ? `<span class="${cls} has-logo" aria-hidden="true"><img src="${esc(lg)}" alt="" loading="lazy" decoding="async"></span>`
      : `<span class="${cls}" aria-hidden="true">${esc(initials(l.title))}</span>`;
  }
  // Keeps the line breaks typed in the description: a blank line starts a new paragraph,
  // a single line break stays a line break.
  function descHTML(text) {
    const t = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (!t) return '<p>No description yet.</p>';
    return t.split(/\n\s*\n+/).map(par => '<p>' + esc(par.trim()).replace(/\n/g, '<br>') + '</p>').join('');
  }
  function initials(t) {
    const w = String(t || '').split(/[\s\-–_/]+/).filter(x => /^[\p{L}\p{N}]/u.test(x));
    return ((w[0] || '?')[0] + ((w[1] || '')[0] || '')).toUpperCase();
  }

  function toast(msg, kind) {
    els.toast.className = 'toast' + (kind === 'error' ? ' error' : '');
    els.toast.innerHTML = '<i></i><span>' + esc(msg) + '</span>';
    requestAnimationFrame(() => els.toast.classList.add('show'));
    clearTimeout(toast.t);
    toast.t = setTimeout(() => els.toast.classList.remove('show'), kind === 'error' ? 5200 : 2600);
  }

  function greeting() {
    const h = new Date().getHours();
    els.greet.textContent = h >= 5 && h < 12 ? 'Good morning.' : h >= 12 && h < 18 ? 'Good afternoon.' : 'Good evening.';
    els.today.textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    if (CFG.OWNER_NAME) els.foot.textContent = 'Missing a tool? Ask ' + CFG.OWNER_NAME + ' to add it here.';
  }

  function visibleLines() {
    const q = norm(S.q.trim());
    return S.lines.filter(l => {
      if (l.hidden && !S.dev) return false;
      if (S.cat !== 'all' && (l.category || 'Other') !== S.cat) return false;
      if (!q) return true;
      return norm([l.title, l.description, l.category, l.developer, hostOf(l.url)].join(' ')).includes(q);
    });
  }

  /* ---------- render ---------- */
  function renderChips() {
    const pool = S.lines.filter(l => S.dev || !l.hidden);
    const cats = {};
    pool.forEach(l => { const c = l.category || 'Other'; cats[c] = (cats[c] || 0) + 1; });
    const names = Object.keys(cats).sort();
    if (names.length < 2) { els.chips.hidden = true; S.cat = 'all'; return; }
    if (S.cat !== 'all' && !cats[S.cat]) S.cat = 'all';
    els.chips.hidden = false;
    els.chips.innerHTML = [['all', 'All tools', pool.length]].concat(names.map(n => [n, n, cats[n]]))
      .map(([v, label, n]) => `<button class="chip" type="button" data-cat="${esc(v)}" aria-pressed="${S.cat === v}">${esc(label)}<span class="chip-n">${n}</span></button>`).join('');
  }

  function cardHTML(l, i) {
    const c = color(l.color);
    const has = !!(l.url || '').trim();
    const status = has ? (l.status || 'live') : 'off';
    const statusText = has ? STATUS[status] || 'Live' : 'Coming soon';
    const opens = Number(l.opens) || 0;
    const opensText = !has ? '' : opens === 0 ? '' : opens === 1 ? '1 open' : opens.toLocaleString('en-GB') + ' opens';
    const dev = (l.developer || '').trim();
    const footLeft = dev
      ? `<span class="dev-by"><small>Developed by</small><span>${esc(dev)}</span></span>`
      : `<span class="host">${has ? '' : 'Link not added yet'}</span>`;
    const tag = has ? 'a' : 'div';
    const attrs = has
      ? `href="${esc(l.url)}"${l.newTab === false ? '' : ' target="_blank" rel="noopener"'}`
      : `role="link" aria-disabled="true" tabindex="0"`;
    const badges = (l.hidden ? '<span class="badge hidden-b">Hidden</span>' : '') + (isNew(l) && !l.hidden ? '<span class="badge">New</span>' : '');
    return `<div class="cell" style="--i:${i}"><${tag} class="line${l.hidden ? ' is-hidden' : ''}" ${attrs} data-id="${esc(l.id)}"
        style="--i:${i};--c:${c.main};--c-soft:${c.soft}"
        aria-label="${esc(l.title)}${has ? (l.newTab === false ? '' : ', opens in a new tab') : ', coming soon'}">
      <div class="line-top">
        ${tileHTML(l, 'tile')}
        <div class="top-meta">${badges}<span class="status ${status}"><i></i>${esc(statusText)}</span></div>
      </div>
      <div class="line-body">
        <h3>${esc(l.title)}</h3>
        ${l.category ? `<span class="cat">${esc(l.category)}</span>` : ''}
        <div class="desc-wrap"><div class="desc"><div class="desc-in">${descHTML(l.description)}</div></div></div>
        <div class="line-foot">
          ${footLeft}
          ${opensText ? `<span class="opens">${esc(opensText)}</span>` : '<span class="opens"></span>'}
          ${has ? '<span class="go" aria-hidden="true">Open<svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg></span>' : ''}
        </div>
      </div>
    </${tag}></div>`;
  }

  function render(opts) {
    opts = opts || {};
    renderChips();
    const vis = visibleLines();
    let html = vis.map((l, i) => cardHTML(l, i)).join('');
    if (S.dev && !S.q) {
      html += `<div class="cell" style="--i:${vis.length}"><button class="line add" type="button" id="addCard">
        <span class="plus"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span>
        Add a tool</button></div>`;
    }
    els.grid.innerHTML = html;
    els.grid.setAttribute('aria-busy', 'false');
    if (S.firstPaint && !calm.matches) {
      els.grid.classList.add('enter');
      setTimeout(() => els.grid.classList.remove('enter'), 800 + vis.length * 70);
    }
    S.firstPaint = false;

    const nAll = S.lines.filter(l => S.dev || !l.hidden).length;
    els.empty.hidden = !(vis.length === 0 && S.q);
    els.emptyQ.textContent = S.q;
    if (!nAll) els.hint.textContent = S.dev ? 'No tools yet. Add the first one.' : 'No tools have been added yet.';
    else {
      const keys = Math.min(vis.length, 9);
      els.hint.innerHTML = fine.matches && keys
        ? `Press <kbd>/</kbd> to search${keys ? `, <kbd>1</kbd>${keys > 1 ? `–<kbd>${keys}</kbd>` : ''} to open a tool` : ''}`
        : `${nAll} ${nAll === 1 ? 'tool' : 'tools'}`;
    }
    if (opts.focusId) { const el = els.grid.querySelector(`[data-id="${CSS.escape(opts.focusId)}"]`); if (el) el.focus(); }
  }

  function skeleton() {
    els.grid.innerHTML = [0, 1, 2].map(i => `<div class="cell"><div class="line skel" aria-hidden="true">
      <div class="line-top"><span class="tile bar-s"></span></div>
      <div class="line-body"><div class="bar-s" style="width:60%;height:22px"></div>
      <div class="bar-s" style="width:30%;height:12px;margin-top:8px"></div>
      <div class="line-foot"><div class="bar-s" style="width:45%;height:10px"></div></div></div></div></div>`).join('');
  }

  // Only shown when something needs attention (local mode, spreadsheet unreachable)
  const syncNote = t => { els.sync.textContent = t; els.sync.hidden = !t; };

  /* ---------- data ---------- */
  async function load(quiet) {
    const cache = API.cached();
    if (!quiet) {
      if (cache && cache.lines && cache.lines.length) { S.lines = cache.lines; render(); }
      else if (!API.isLocal) skeleton();
    }
    try {
      const lines = await API.list();
      const changed = JSON.stringify(lines) !== JSON.stringify(S.lines);
      S.lines = lines;
      if (changed || S.firstPaint) render();
      syncNote(API.isLocal ? 'Local mode: changes stay in this browser until the spreadsheet is connected.' : '');
    } catch (err) {
      console.error(err);
      if (!S.lines.length) { S.lines = (window.DEFAULT_LINES || []).slice(); render(); }
      syncNote('Couldn’t reach the spreadsheet, showing the last saved list.');
    }
  }

  /* ---------- card interactions ---------- */
  function cardFrom(e) { const el = e.target.closest('.line'); return el && !el.classList.contains('skel') && !el.classList.contains('add') ? el : null; }
  const lineById = id => S.lines.find(l => l.id === id);
  function cool(el) {
    el.classList.remove('is-hot', 'is-pressed');
    el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
  }

  els.grid.addEventListener('pointerover', e => {
    const el = cardFrom(e); if (!el || el.contains(e.relatedTarget)) return;
    if (e.pointerType === 'touch') return;
    // grow from the side that keeps the card inside the grid: left column grows right, right column grows left
    const g = els.grid.getBoundingClientRect(), r = el.getBoundingClientRect();
    el.style.setProperty('--ox', r.left - g.left < 8 ? '0%' : g.right - r.right < 8 ? '100%' : '50%');
    el.classList.add('is-hot');
  });
  els.grid.addEventListener('pointerout', e => {
    const el = cardFrom(e); if (!el || el.contains(e.relatedTarget)) return;
    cool(el);
  });
  els.grid.addEventListener('pointermove', e => {
    const el = cardFrom(e); if (!el || !fine.matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    if (calm.matches) return;
    el.style.setProperty('--ry', ((x - .5) * 4).toFixed(2) + 'deg');
    el.style.setProperty('--rx', ((.5 - y) * 3).toFixed(2) + 'deg');
  });
  els.grid.addEventListener('pointerdown', e => { const el = cardFrom(e); if (el) el.classList.add('is-pressed'); });
  els.grid.addEventListener('pointerup', e => { const el = cardFrom(e); if (el) el.classList.remove('is-pressed'); });
  els.grid.addEventListener('focusin', e => {
    const el = cardFrom(e); if (!el || !el.matches(':focus-visible')) return;
    const g = els.grid.getBoundingClientRect(), r = el.getBoundingClientRect();
    el.style.setProperty('--ox', r.left - g.left < 8 ? '0%' : g.right - r.right < 8 ? '100%' : '50%');
    el.classList.add('is-hot');
  });
  els.grid.addEventListener('focusout', e => { const el = cardFrom(e); if (el && !el.matches(':hover')) cool(el); });

  function activate(el) {
    const l = lineById(el.dataset.id); if (!l) return false;
    if (!(l.url || '').trim()) {
      if (S.dev && window.SBDev) window.SBDev.edit(l.id);
      else toast(l.title + ' is coming soon. Its link hasn’t been added yet.');
      return false;
    }
    el.classList.add('is-connecting');
    setTimeout(() => el.classList.remove('is-connecting'), 600);
    API.trackOpen(l.id);
    l.opens = (Number(l.opens) || 0) + 1;
    const o = el.querySelector('.opens'); if (o) o.textContent = l.opens === 1 ? '1 open' : l.opens.toLocaleString('en-GB') + ' opens';
    toast(l.newTab === false ? 'Opening ' + l.title + '…' : 'Opening ' + l.title + ' in a new tab');
    return true;
  }
  els.grid.addEventListener('click', e => {
    if (e.target.closest('#addCard')) { if (window.SBDev) window.SBDev.edit(null); return; }
    const el = cardFrom(e); if (!el) return;
    if (!activate(el)) e.preventDefault();
  });
  els.grid.addEventListener('keydown', e => {
    const el = cardFrom(e);
    if (el && el.getAttribute('aria-disabled') === 'true' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); activate(el); }
  });
  els.grid.addEventListener('auxclick', e => { const el = cardFrom(e); if (el && e.button === 1 && el.tagName === 'A') API.trackOpen(el.dataset.id); });

  /* ---------- search, filters, shortcuts ---------- */
  function openCard(el) {
    if (el.tagName === 'A') el.click(); // the browser treats it as a link the person opened
    else activate(el);
  }
  els.search.addEventListener('input', () => { S.q = els.search.value; render(); });
  els.search.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const first = els.grid.querySelector('.line[data-id]'); if (first) { e.preventDefault(); openCard(first); } }
    if (e.key === 'Escape') { els.search.value = ''; S.q = ''; render(); els.search.blur(); }
  });
  els.chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; S.cat = b.dataset.cat; render(); });

  document.addEventListener('keydown', e => {
    const a = document.activeElement;
    const typing = a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
    if (e.metaKey || e.ctrlKey || e.altKey || typing) return;
    if (document.querySelector('dialog[open]') || !$('#drawer').hidden) return;
    if (e.key === '/') { e.preventDefault(); els.search.focus(); return; }
    if (/^[1-9]$/.test(e.key)) {
      const el = els.grid.querySelectorAll('.line[data-id]')[Number(e.key) - 1];
      if (el) { e.preventDefault(); el.focus(); openCard(el); }
    }
  });

  window.addEventListener('focus', () => { if (Date.now() - (load.at || 0) > 60000) { load.at = Date.now(); load(true); } });

  /* ---------- shared with dev.js ---------- */
  window.SB = {
    S, render, toast, load, color, hostOf, esc, initials, logoOf, tileHTML,
    setDev(on) { S.dev = !!on; render(); }
  };

  greeting();
  S.dev = !!API.devKey;
  load.at = Date.now();
  load();
})();
