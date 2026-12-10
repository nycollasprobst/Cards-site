/* Switchboard: renders the tool cards, the patch cord, search and shortcuts. */
(function () {
  'use strict';
  const API = window.API;
  const CFG = window.APP_CONFIG || {};
  const COLORS = window.CORD_COLORS;
  const $ = (s, r = document) => r.querySelector(s);

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const S = {
    lines: [],
    q: '',
    cat: 'all',
    dev: false,          // developer mode unlocked in this browser
    firstPaint: true,
    source: 'none'       // where the current list came from: cache | live | local | defaults
  };

  const els = {
    grid: $('#lines'), chips: $('#chips'), search: $('#search'), empty: $('#empty'), emptyQ: $('#emptyQ'),
    sub: $('#sub'), greet: $('#greet'), today: $('#today'), sync: $('#sync'), toast: $('#toast'), foot: $('#footNote')
  };

  /* ---------- helpers ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const hostOf = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return ''; } };
  const color = k => COLORS[k] || COLORS.brass;
  const isNew = l => l.createdAt && (Date.now() - new Date(l.createdAt).getTime()) < 14 * 864e5;
  const STATUS = { live: 'Live', beta: 'Beta', maintenance: 'Under maintenance' };

  function toast(msg, kind) {
    els.toast.className = 'toast' + (kind === 'error' ? ' error' : '');
    els.toast.innerHTML = '<i></i><span>' + esc(msg) + '</span>';
    requestAnimationFrame(() => els.toast.classList.add('show'));
    clearTimeout(toast.t);
    toast.t = setTimeout(() => els.toast.classList.remove('show'), kind === 'error' ? 5200 : 2600);
  }

  function greeting() {
    const h = new Date().getHours();
    const g = h < 5 ? 'Good evening.' : h < 12 ? 'Good morning.' : h < 18 ? 'Good afternoon.' : 'Good evening.';
    els.greet.innerHTML = esc(g) + ' <span>Which line?</span>';
    els.today.textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    if (CFG.OWNER_NAME) els.foot.textContent = 'Missing a tool? Ask ' + CFG.OWNER_NAME + ' to connect it here.';
  }

  function visibleLines() {
    const q = norm(S.q.trim());
    return S.lines.filter(l => {
      if (l.hidden && !S.dev) return false;
      if (S.cat !== 'all' && (l.category || 'Other') !== S.cat) return false;
      if (!q) return true;
      return norm([l.title, l.description, l.category, hostOf(l.url)].join(' ')).includes(q);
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
      .map(([v, label, n]) => `<button class="chip" type="button" data-cat="${esc(v)}" aria-pressed="${S.cat === v}">${esc(label)} <span class="chip-n">${n}</span></button>`).join('');
  }

  function cardHTML(l, i, key) {
    const c = color(l.color);
    const has = !!(l.url || '').trim();
    const status = has ? (l.status || 'live') : 'off';
    const lampText = has ? STATUS[status] || 'Live' : 'Link coming soon';
    const opens = Number(l.opens) || 0;
    const opensText = !has ? '' : opens === 0 ? 'Not opened yet' : opens === 1 ? '1 open' : opens.toLocaleString('en-GB') + ' opens';
    const host = has ? hostOf(l.url) : 'Not published yet';
    const tag = has ? 'a' : 'div';
    const attrs = has
      ? `href="${esc(l.url)}"${l.newTab === false ? '' : ' target="_blank" rel="noopener"'}`
      : `role="link" aria-disabled="true" tabindex="0"`;
    const badges = (l.hidden ? '<span class="badge hidden-b">Hidden</span>' : '') + (isNew(l) && !l.hidden ? '<span class="badge">New</span>' : '');
    return `<${tag} class="line${l.hidden ? ' is-hidden' : ''}" ${attrs} data-id="${esc(l.id)}"
        style="--i:${i};--cord:${c.main};--cord-dark:${c.dark}"
        aria-label="${esc(l.title)}${has ? (l.newTab === false ? '' : ', opens in a new tab') : ', link coming soon'}">
      <div class="line-top">
        <span class="jack" aria-hidden="true"></span>
        ${key ? `<span class="key" aria-hidden="true" title="Press ${key} to open">${key}</span>` : ''}
        ${badges}
        <span class="lamp ${status}"><i></i>${esc(lampText)}</span>
      </div>
      <div class="line-body">
        ${l.category ? `<span class="cat">${esc(l.category)}</span>` : ''}
        <h3>${esc(l.title)}</h3>
        <div class="desc-wrap"><p class="desc"><span>${esc(l.description || 'No description yet.')}</span></p></div>
        <div class="line-foot">
          <span class="host">${esc(host)}</span>
          <span class="opens">${esc(opensText)}</span>
          <span class="go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </div>
      </div>
    </${tag}>`;
  }

  function render(opts) {
    opts = opts || {};
    renderChips();
    const vis = visibleLines();
    const animate = S.firstPaint && !calm.matches;
    let html = vis.map((l, i) => cardHTML(l, i, i < 9 ? i + 1 : 0)).join('');
    if (S.dev && !S.q) {
      html += `<button class="line add" type="button" id="addCard" style="--i:${vis.length}">
        <span class="plus"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span>
        Add a tool</button>`;
    }
    cord.reset();
    els.grid.innerHTML = html;
    els.grid.setAttribute('aria-busy', 'false');
    if (animate) {
      els.grid.classList.add('enter');
      setTimeout(() => els.grid.classList.remove('enter'), 900 + vis.length * 90);
    }
    // lamps power on one after another, once
    if (S.firstPaint) { requestAnimationFrame(() => requestAnimationFrame(() => els.grid.classList.add('powered'))); }
    else els.grid.classList.add('powered');
    S.firstPaint = false;

    const nAll = S.lines.filter(l => S.dev || !l.hidden).length;
    els.empty.hidden = !(vis.length === 0 && S.q);
    els.emptyQ.textContent = S.q;
    if (!nAll) els.sub.textContent = S.dev ? 'No tools yet. Add the first one with “Add a tool”.' : 'No tools are connected yet.';
    else {
      const n = vis.length;
      const keys = Math.min(n, 9);
      els.sub.innerHTML = fine.matches
        ? `${nAll} ${nAll === 1 ? 'tool' : 'tools'} connected. Point at a card to read what it does, click to open it${keys ? `, or press <kbd>1</kbd>${keys > 1 ? `–<kbd>${keys}</kbd>` : ''}` : ''}.`
        : `${nAll} ${nAll === 1 ? 'tool' : 'tools'} connected. Tap a card to open it.`;
    }
    if (opts.focusId) { const el = els.grid.querySelector(`[data-id="${CSS.escape(opts.focusId)}"]`); if (el) el.focus(); }
  }

  function skeleton() {
    els.grid.innerHTML = [0, 1, 2].map(i => `<div class="line skel" style="--i:${i}" aria-hidden="true">
      <div class="line-top"><span class="jack"></span></div>
      <div class="line-body"><div class="bar" style="width:30%;height:12px;margin-bottom:12px"></div>
      <div class="bar" style="width:70%;height:26px"></div>
      <div class="line-foot"><div class="bar" style="width:50%;height:12px"></div></div></div></div>`).join('');
  }

  function syncNote(text) { els.sync.textContent = text; }

  /* ---------- data ---------- */
  async function load(quiet) {
    const cache = API.cached();
    if (!quiet) {
      if (cache && cache.lines && cache.lines.length) { S.lines = cache.lines; S.source = 'cache'; render(); }
      else if (API.isLocal) { /* local list comes instantly */ }
      else skeleton();
    }
    try {
      const lines = await API.list();
      const changed = JSON.stringify(lines) !== JSON.stringify(S.lines);
      S.lines = lines;
      S.source = API.isLocal ? 'local' : 'live';
      if (changed || S.firstPaint) render();
      syncNote(API.isLocal ? 'Local mode: changes stay in this browser until the spreadsheet is connected.' : 'Up to date with the spreadsheet.');
    } catch (err) {
      console.error(err);
      if (!S.lines.length) { S.lines = (window.DEFAULT_LINES || []).slice(); S.source = 'defaults'; render(); }
      syncNote('Couldn’t reach the spreadsheet, showing the last saved list.');
    }
  }

  /* ---------- the patch cord ---------- */
  const cord = (function () {
    const layer = $('#cordLayer'), path = $('#cord'), outline = $('#cordOutline'), shadow = $('#cordShadow'), plug = $('#cordPlug');
    const mark = $('#brandMark');
    let hot = null, p = 0, dir = 0, raf = 0, last = 0;
    const end = { x: 0, y: 0, vx: 0, vy: 0 };
    const cp = { x: 0, y: 0, vx: 0, vy: 0 };
    let seeded = false;

    const enabled = () => fine.matches && !calm.matches;
    function srcPt() {
      const r = mark.getBoundingClientRect();
      return { x: r.left + r.width * (33 / 48), y: r.top + r.height * (34 / 48) };
    }
    function jackPt(el) {
      const j = el.querySelector('.jack'); const r = j.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    function spring(o, tx, ty, k, d, dt) {
      const ax = (tx - o.x) * k - o.vx * d, ay = (ty - o.y) * k - o.vy * d;
      o.vx += ax * dt; o.vy += ay * dt; o.x += o.vx * dt; o.y += o.vy * dt;
    }
    const ease = t => 1 - Math.pow(1 - t, 3);

    function frame(now) {
      const dt = Math.min(.033, (now - (last || now)) / 1000) || .016; last = now;
      p = Math.max(0, Math.min(1, p + dir * dt / (dir > 0 ? .42 : .26)));
      const s = srcPt();
      if (hot && document.body.contains(hot)) {
        const t = jackPt(hot);
        if (!seeded) { end.x = t.x; end.y = t.y; end.vx = end.vy = 0; }
        spring(end, t.x, t.y, 260, 24, dt);
      }
      // the cord bows out to one side of the straight line and droops a little, like real slack
      const dx = end.x - s.x, dy = end.y - s.y, dist = Math.hypot(dx, dy) || 1;
      let nx = dy / dist, ny = -dx / dist;
      if (ny < 0) { nx = -nx; ny = -ny; }
      const sag = Math.min(190, 36 + dist * .2);
      const tcx = s.x + dx / 2 + nx * sag, tcy = s.y + dy / 2 + ny * sag + sag * .3;
      if (!seeded) { cp.x = tcx; cp.y = tcy; cp.vx = cp.vy = 0; seeded = true; }
      spring(cp, tcx, tcy, 90, 9, dt);

      const d = `M${s.x.toFixed(1)},${s.y.toFixed(1)} Q${cp.x.toFixed(1)},${cp.y.toFixed(1)} ${end.x.toFixed(1)},${end.y.toFixed(1)}`;
      path.setAttribute('d', d); outline.setAttribute('d', d); shadow.setAttribute('d', d);
      const len = path.getTotalLength();
      const e = ease(p);
      [path, outline, shadow].forEach(el => { el.style.strokeDasharray = len; el.style.strokeDashoffset = len * (1 - e); });
      const pt = path.getPointAtLength(len * e);
      plug.setAttribute('cx', pt.x); plug.setAttribute('cy', pt.y);
      layer.classList.toggle('show', p > .02);
      if (hot) hot.classList.toggle('is-plugged', p >= 1 && dir > 0);

      const settled = Math.abs(cp.vx) + Math.abs(cp.vy) + Math.abs(end.vx) + Math.abs(end.vy) < .5;
      if (p === 0 && dir <= 0) { stop(); return; }
      if (p === 1 && dir > 0 && settled && !hot) { stop(); return; }
      raf = requestAnimationFrame(frame);
    }
    function run() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function stop() {
      cancelAnimationFrame(raf); raf = 0;
      if (p === 0) {
        layer.classList.remove('show'); seeded = false;
        [path, outline, shadow].forEach(el => el.setAttribute('d', ''));
        if (hot) hot.classList.remove('is-plugged');
        hot = null;
      }
    }
    return {
      connect(el) {
        if (!enabled()) return;
        if (hot && hot !== el) hot.classList.remove('is-plugged');
        hot = el;
        const c = getComputedStyle(el);
        layer.style.setProperty('--cord-main', c.getPropertyValue('--cord'));
        layer.style.setProperty('--cord-dark', c.getPropertyValue('--cord-dark'));
        if (p === 0) seeded = false;
        dir = 1; run();
      },
      release(el) {
        if (!enabled() || hot !== el) return;
        el.classList.remove('is-plugged');
        dir = -1; run();
      },
      reset() { p = 0; dir = 0; stop(); }
    };
  })();

  /* ---------- card interactions ---------- */
  function cardFrom(e) { const el = e.target.closest('.line'); return el && !el.classList.contains('skel') && !el.classList.contains('add') ? el : null; }
  const lineById = id => S.lines.find(l => l.id === id);

  els.grid.addEventListener('pointerover', e => {
    const el = cardFrom(e); if (!el || el.contains(e.relatedTarget)) return;
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') { el.classList.add('is-hot'); cord.connect(el); }
  });
  els.grid.addEventListener('pointerout', e => {
    const el = cardFrom(e); if (!el || el.contains(e.relatedTarget)) return;
    el.classList.remove('is-hot', 'is-pressed');
    el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    cord.release(el);
  });
  els.grid.addEventListener('pointermove', e => {
    const el = cardFrom(e); if (!el || !fine.matches || calm.matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', ((x - .5) * 9).toFixed(2) + 'deg');
    el.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg');
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
  });
  els.grid.addEventListener('pointerdown', e => { const el = cardFrom(e); if (el) el.classList.add('is-pressed'); });
  els.grid.addEventListener('pointerup', e => { const el = cardFrom(e); if (el) el.classList.remove('is-pressed'); });
  els.grid.addEventListener('focusin', e => { const el = cardFrom(e); if (el && el.matches(':focus-visible')) { el.classList.add('is-hot'); cord.connect(el); } });
  els.grid.addEventListener('focusout', e => { const el = cardFrom(e); if (el && !el.matches(':hover')) { el.classList.remove('is-hot'); cord.release(el); } });

  function activate(el, viaKey) {
    const l = lineById(el.dataset.id); if (!l) return false;
    if (!(l.url || '').trim()) {
      if (S.dev && window.SBDev) window.SBDev.edit(l.id);
      else toast(l.title + ' isn’t published yet. Its link will appear here soon.');
      return false;
    }
    el.classList.add('is-connecting', 'is-plugged');
    setTimeout(() => el.classList.remove('is-connecting'), 800);
    API.trackOpen(l.id);
    l.opens = (Number(l.opens) || 0) + 1;
    const o = el.querySelector('.opens'); if (o) o.textContent = l.opens === 1 ? '1 open' : l.opens.toLocaleString('en-GB') + ' opens';
    toast(l.newTab === false ? 'Connecting you to ' + l.title + '…' : 'Opening ' + l.title + ' in a new tab');
    if (viaKey) el.click();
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

  /* ---------- search, chips, shortcuts ---------- */
  els.search.addEventListener('input', () => { S.q = els.search.value; render(); });
  els.search.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const first = els.grid.querySelector('.line[data-id]'); if (first) { e.preventDefault(); openViaKey(first); } }
    if (e.key === 'Escape') { els.search.value = ''; S.q = ''; render(); els.search.blur(); }
  });
  els.chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; S.cat = b.dataset.cat; render(); });

  function openViaKey(el) {
    const l = lineById(el.dataset.id); if (!l) return;
    if (!(l.url || '').trim()) { activate(el); return; }
    // Trigger the anchor itself so the browser treats it as a user-opened link.
    el.click();
  }

  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName) || (document.activeElement && document.activeElement.isContentEditable);
    if (e.metaKey || e.ctrlKey || e.altKey || typing) return;
    if (document.querySelector('dialog[open]') || !$('#drawer').hidden) return;
    if (e.key === '/') { e.preventDefault(); els.search.focus(); return; }
    if (/^[1-9]$/.test(e.key)) {
      const el = els.grid.querySelectorAll('.line[data-id]')[Number(e.key) - 1];
      if (el) { e.preventDefault(); el.focus({ preventScroll: false }); openViaKey(el); }
    }
  });

  window.addEventListener('focus', () => { if (Date.now() - (load.at || 0) > 60000) { load.at = Date.now(); load(true); } });

  /* ---------- public for dev.js ---------- */
  window.SB = {
    S, render, toast, load, color, hostOf, esc,
    setDev(on) { S.dev = !!on; render(); }
  };

  greeting();
  S.dev = !!API.devKey;
  load.at = Date.now();
  load();
})();
