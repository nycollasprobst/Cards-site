/* Developer mode: hidden unless unlocked with the developer key.
   Ways in: add ?dev to the address, press Ctrl+Shift+D (Cmd+Shift+D on Mac),
   or click the logo five times quickly. */
(function () {
  'use strict';
  const API = window.API, SB = window.SB, COLORS = window.CORD_COLORS;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = SB.esc;

  const el = {
    devOpen: $('#devOpen'), brand: $('#brand'),
    keyModal: $('#keyModal'), keyForm: $('#keyForm'), keyInput: $('#keyInput'), keyError: $('#keyError'), keyCancel: $('#keyCancel'), keySubmit: $('#keySubmit'),
    drawer: $('#drawer'), scrim: $('#scrim'), close: $('#drawerClose'),
    listView: $('#drawerList'), list: $('#devList'), add: $('#addLine'), lock: $('#lockDev'), modeNote: $('#modeNote'),
    form: $('#editForm'), formTitle: $('#formTitle'), back: $('#backToList'), cancel: $('#cancelEdit'), save: $('#saveLine'),
    del: $('#deleteLine'), confirm: $('#confirmDelete'), confirmName: $('#confirmName'), keep: $('#keepLine'), really: $('#reallyDelete'),
    formError: $('#formError'), swatches: $('#swatches'), descCount: $('#descCount'), catList: $('#catList')
  };
  let editingId = null;
  let lastFocus = null;

  /* ---------- unlock ---------- */
  function showDevButton(on) { el.devOpen.hidden = !on; }

  function askKey() {
    if (API.devKey) { openDrawer(); return; }
    el.keyError.hidden = true; el.keyInput.value = '';
    el.keyModal.showModal();
    setTimeout(() => el.keyInput.focus(), 30);
  }
  el.keyCancel.addEventListener('click', () => el.keyModal.close());
  el.keyForm.addEventListener('submit', async e => {
    e.preventDefault();
    const key = el.keyInput.value.trim();
    if (!key) { showErr(el.keyError, 'Type your developer key.'); return; }
    el.keySubmit.disabled = true; el.keySubmit.textContent = 'Checking…';
    try {
      await API.checkKey(key);
      API.setDevKey(key);
      el.keyModal.close();
      showDevButton(true);
      SB.setDev(true);
      await SB.load(true);
      SB.toast('Developer mode unlocked on this browser');
      openDrawer();
    } catch (err) {
      showErr(el.keyError, err.code === 'bad_key' ? 'That key doesn’t match. Check it and try again.' : err.message);
    } finally {
      el.keySubmit.disabled = false; el.keySubmit.textContent = 'Unlock';
    }
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'D' || e.key === 'd')) { e.preventDefault(); askKey(); }
    if (e.key === 'Escape' && !el.drawer.hidden) {
      if (!el.confirm.hidden) { el.confirm.hidden = true; return; }
      closeDrawer();
    }
  });
  let clicks = [];
  el.brand.addEventListener('click', () => {
    const now = Date.now();
    clicks = clicks.filter(t => now - t < 2000).concat(now);
    if (clicks.length >= 5) { clicks = []; askKey(); }
  });
  el.devOpen.addEventListener('click', openDrawer);

  /* ---------- drawer ---------- */
  function openDrawer() {
    lastFocus = document.activeElement;
    showList();
    el.drawer.hidden = false; el.scrim.hidden = false;
    requestAnimationFrame(() => { el.drawer.classList.add('show'); el.scrim.classList.add('show'); });
    el.modeNote.textContent = API.isLocal ? 'Local mode: saved in this browser only.' : 'Changes save to the spreadsheet.';
    setTimeout(() => el.add.focus(), 50);
  }
  function closeDrawer() {
    el.drawer.classList.remove('show'); el.scrim.classList.remove('show');
    setTimeout(() => { el.drawer.hidden = true; el.scrim.hidden = true; }, 380);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  el.close.addEventListener('click', closeDrawer);
  el.scrim.addEventListener('click', closeDrawer);

  function showList() {
    el.form.hidden = true; el.listView.hidden = false; el.confirm.hidden = true;
    renderList();
  }

  const ICON = {
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1"/></svg>',
    grip: '<svg viewBox="0 0 16 16"><circle cx="5" cy="3" r="1.4"/><circle cx="11" cy="3" r="1.4"/><circle cx="5" cy="8" r="1.4"/><circle cx="11" cy="8" r="1.4"/><circle cx="5" cy="13" r="1.4"/><circle cx="11" cy="13" r="1.4"/></svg>'
  };

  function renderList() {
    const lines = SB.S.lines;
    if (!lines.length) { el.list.innerHTML = '<li class="muted small">No tools yet.</li>'; return; }
    el.list.innerHTML = lines.map(l => {
      const c = SB.color(l.color);
      const sub = [l.category, l.url ? SB.hostOf(l.url) : 'No link yet'].filter(Boolean).join(', ');
      return `<li class="dev-item${l.hidden ? ' is-hidden' : ''}" draggable="true" data-id="${esc(l.id)}">
        <button class="handle" type="button" aria-label="Move ${esc(l.title)}. Use the up and down arrow keys.">${ICON.grip}</button>
        <span class="sw" style="background:${c.soft};color:${c.main}">${esc(SB.initials(l.title))}</span>
        <div class="dev-main"><div class="dev-title">${esc(l.title)}${l.hidden ? ' <span class="badge hidden-b">Hidden</span>' : ''}</div><div class="dev-sub">${esc(sub)}</div></div>
        <button class="icon-btn" type="button" data-act="hide" aria-label="${l.hidden ? 'Show' : 'Hide'} ${esc(l.title)}" title="${l.hidden ? 'Show on the public page' : 'Hide from the public page'}">${l.hidden ? ICON.eyeOff : ICON.eye}</button>
        <button class="icon-btn" type="button" data-act="edit" aria-label="Edit ${esc(l.title)}" title="Edit">${ICON.edit}</button>
      </li>`;
    }).join('');
  }

  el.list.addEventListener('click', async e => {
    const item = e.target.closest('.dev-item'); if (!item) return;
    const act = e.target.closest('[data-act]'); if (!act) return;
    const l = SB.S.lines.find(x => x.id === item.dataset.id); if (!l) return;
    if (act.dataset.act === 'edit') edit(l.id);
    if (act.dataset.act === 'hide') {
      const next = Object.assign({}, l, { hidden: !l.hidden });
      try {
        act.disabled = true;
        await persist(next);
        SB.toast(next.hidden ? l.title + ' is hidden from the public page' : l.title + ' is visible again');
      } catch (err) { fail(err); } finally { act.disabled = false; }
    }
  });

  /* drag to reorder */
  let dragId = null;
  el.list.addEventListener('dragstart', e => {
    const item = e.target.closest('.dev-item'); if (!item) return;
    dragId = item.dataset.id; item.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', dragId); } catch (x) { /* ignore */ }
  });
  el.list.addEventListener('dragover', e => {
    const item = e.target.closest('.dev-item'); if (!item || !dragId) return;
    e.preventDefault();
    el.list.querySelectorAll('.drop-before,.drop-after').forEach(n => n.classList.remove('drop-before', 'drop-after'));
    if (item.dataset.id === dragId) return;
    const r = item.getBoundingClientRect();
    item.classList.add(e.clientY < r.top + r.height / 2 ? 'drop-before' : 'drop-after');
  });
  el.list.addEventListener('dragend', () => {
    dragId = null;
    el.list.querySelectorAll('.dragging,.drop-before,.drop-after').forEach(n => n.classList.remove('dragging', 'drop-before', 'drop-after'));
  });
  el.list.addEventListener('drop', e => {
    e.preventDefault();
    const item = e.target.closest('.dev-item'); if (!item || !dragId || item.dataset.id === dragId) return;
    const before = item.classList.contains('drop-before');
    const ids = SB.S.lines.map(l => l.id).filter(id => id !== dragId);
    let at = ids.indexOf(item.dataset.id); if (!before) at += 1;
    ids.splice(at, 0, dragId);
    reorder(ids);
  });
  el.list.addEventListener('keydown', e => {
    const h = e.target.closest('.handle'); if (!h || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const id = h.closest('.dev-item').dataset.id;
    const ids = SB.S.lines.map(l => l.id);
    const i = ids.indexOf(id), j = i + (e.key === 'ArrowUp' ? -1 : 1);
    if (j < 0 || j >= ids.length) return;
    ids.splice(i, 1); ids.splice(j, 0, id);
    reorder(ids, id);
  });

  async function reorder(ids, refocusId) {
    const prev = SB.S.lines.slice();
    SB.S.lines = ids.map((id, i) => Object.assign(SB.S.lines.find(l => l.id === id), { order: i + 1 }));
    renderList(); SB.render();
    if (refocusId) { const h = el.list.querySelector(`[data-id="${CSS.escape(refocusId)}"] .handle`); if (h) h.focus(); }
    try { await API.reorder(ids); }
    catch (err) { SB.S.lines = prev; renderList(); SB.render(); fail(err); }
  }

  /* ---------- form ---------- */
  el.swatches.innerHTML = Object.keys(COLORS).map(k =>
    `<label title="${COLORS[k].name}"><input type="radio" name="color" value="${k}" aria-label="${COLORS[k].name}"><span style="background:${COLORS[k].main}"></span></label>`).join('');

  function edit(id) {
    if (el.drawer.hidden) openDrawer();
    const l = id ? SB.S.lines.find(x => x.id === id) : null;
    editingId = l ? l.id : null;
    const f = el.form;
    f.reset();
    el.formTitle.textContent = l ? 'Edit ' + l.title : 'Add a tool';
    f.elements.title.value = l ? l.title : '';
    f.elements.url.value = l ? (l.url || '') : '';
    f.elements.description.value = l ? (l.description || '') : '';
    f.elements.category.value = l ? (l.category || '') : '';
    f.elements.status.value = l ? (l.status || 'live') : 'live';
    f.elements.newTab.value = l && l.newTab === false ? 'false' : 'true';
    f.elements.hidden.checked = !!(l && l.hidden);
    const used = SB.S.lines.map(x => x.color);
    const col = l ? (l.color || 'blue') : (Object.keys(COLORS).find(k => !used.includes(k)) || 'blue');
    f.querySelector(`input[name=color][value="${col}"]`).checked = true;
    el.catList.innerHTML = [...new Set(SB.S.lines.map(x => x.category).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join('');
    el.del.hidden = !l; el.confirm.hidden = true; el.formError.hidden = true;
    count();
    el.listView.hidden = true; f.hidden = false;
    f.scrollTop = 0;
    setTimeout(() => f.elements.title.focus(), 30);
  }
  function count() { el.descCount.textContent = el.form.elements.description.value.length + '/160'; }
  el.form.elements.description.addEventListener('input', count);
  el.back.addEventListener('click', showList);
  el.cancel.addEventListener('click', showList);
  el.add.addEventListener('click', () => edit(null));

  function slug(s) {
    return (String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'tool') + '-' + Math.random().toString(36).slice(2, 6);
  }

  el.form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = el.form;
    const title = f.elements.title.value.trim();
    let url = f.elements.url.value.trim();
    if (!title) { showErr(el.formError, 'Give the tool a name.'); f.elements.title.focus(); return; }
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (url) { try { new URL(url); } catch (x) { showErr(el.formError, 'That link doesn’t look like a web address. It should start with https://'); f.elements.url.focus(); return; } }
    const old = editingId ? SB.S.lines.find(x => x.id === editingId) : null;
    const line = Object.assign({}, old || {}, {
      id: editingId || slug(title),
      title, url,
      description: f.elements.description.value.trim(),
      category: f.elements.category.value.trim(),
      status: f.elements.status.value,
      color: (f.querySelector('input[name=color]:checked') || {}).value || 'blue',
      newTab: f.elements.newTab.value !== 'false',
      hidden: f.elements.hidden.checked
    });
    el.save.disabled = true; el.save.textContent = 'Saving…'; el.formError.hidden = true;
    try {
      await persist(line);
      SB.toast((old ? 'Saved ' : 'Added ') + title);
      showList();
    } catch (err) { fail(err, el.formError); }
    finally { el.save.disabled = false; el.save.textContent = 'Save tool'; }
  });

  async function persist(line) {
    const r = await API.save(line);
    const saved = (r && r.line) || line;
    const i = SB.S.lines.findIndex(x => x.id === saved.id);
    if (i >= 0) SB.S.lines[i] = saved; else SB.S.lines.push(saved);
    SB.S.lines.sort((a, b) => (a.order || 0) - (b.order || 0));
    renderList(); SB.render();
  }

  el.del.addEventListener('click', () => {
    const l = SB.S.lines.find(x => x.id === editingId); if (!l) return;
    el.confirmName.textContent = l.title; el.confirm.hidden = false;
    el.keep.focus();
  });
  el.keep.addEventListener('click', () => { el.confirm.hidden = true; el.del.focus(); });
  el.really.addEventListener('click', async () => {
    const l = SB.S.lines.find(x => x.id === editingId); if (!l) return;
    el.really.disabled = true; el.really.textContent = 'Deleting…';
    try {
      await API.remove(l.id);
      SB.S.lines = SB.S.lines.filter(x => x.id !== l.id);
      SB.render(); showList();
      SB.toast('Deleted ' + l.title);
    } catch (err) { fail(err, el.formError); }
    finally { el.really.disabled = false; el.really.textContent = 'Delete tool'; }
  });

  el.lock.addEventListener('click', async () => {
    API.setDevKey('');
    showDevButton(false);
    closeDrawer();
    SB.setDev(false);
    await SB.load(true);
    SB.toast('Developer mode locked. This browser sees the public page again.');
  });

  /* ---------- errors ---------- */
  function showErr(node, msg) { node.textContent = msg; node.hidden = false; }
  function fail(err, node) {
    console.error(err);
    if (err.code === 'bad_key') {
      API.setDevKey(''); showDevButton(false); SB.setDev(false); closeDrawer();
      SB.toast('Your developer key changed. Unlock again with the new key.', 'error');
      return;
    }
    const msg = err.message === 'Failed to fetch' ? 'Couldn’t reach the spreadsheet. Check your connection and try again.' : err.message;
    if (node) showErr(node, msg); else SB.toast(msg, 'error');
  }

  /* ---------- start ---------- */
  showDevButton(!!API.devKey);
  const params = new URLSearchParams(location.search);
  if (params.has('dev')) {
    params.delete('dev');
    history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash);
    setTimeout(askKey, 300);
  }

  window.SBDev = { edit, open: openDrawer };
})();
