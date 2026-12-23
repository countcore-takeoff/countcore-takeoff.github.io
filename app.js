(function () {
  const cfg = window.APP_CONFIG;
  const L = window.I18N;
  const A = window.TakeoffApi;
  const t = L.t;
  const root = document.getElementById('app');
  // Moving to another page puts the keyboard at the start of the new page's content, where a screen reader
  // reads it from. A page drawn again in place (after loading, or in the other language) keeps the focus on
  // the same control when it is still there, or else puts it at the start of the content. The first page
  // after loading takes no focus.
  let shownRoute = null;
  let moved = false;
  function focusKey(a) {
    if (!a || a === document.body || !root.contains(a)) return null;
    if (a.id) return '#' + CSS.escape(a.id);
    const tg = a.closest('.toggles');
    if (tg) return '.toggles > :nth-child(' + (Array.prototype.indexOf.call(tg.children, a.closest('.toggles > *')) + 1) + ')';
    // A control with no id of its own is found again by its kind, its text and its place among the same ones:
    // inside its row when it belongs to one (a person, a product, a share), otherwise inside its section.
    const label = (a.textContent || '').trim();
    const like = (box) => Array.prototype.filter.call(box.querySelectorAll(a.tagName), (n) => (n.textContent || '').trim() === label);
    const sec = a.closest('section[aria-labelledby]');
    const head = sec ? sec.getAttribute('aria-labelledby') : null;
    const row = a.closest('[data-key]');
    if (row) {
      const key = (n) => (n && n.dataset ? n.dataset.key || null : null);
      return { head, row: key(row), next: key(row.nextElementSibling), prev: key(row.previousElementSibling), tag: a.tagName, label, at: Math.max(0, like(row).indexOf(a)) };
    }
    if (sec) return { head, tag: a.tagName, label, at: Math.max(0, like(sec).indexOf(a)) };
    return '#main';
  }
  // A spot that holds the keyboard and does nothing when Enter is pressed: a row's first cell, or a heading.
  function quietSpot(n) {
    const spot = n.matches('tr') ? n.cells[0] : n;
    if (spot && !spot.hasAttribute('tabindex')) spot.setAttribute('tabindex', '-1');
    return spot;
  }
  const usable = (n) => !n.disabled && !n.closest('[hidden]');
  const byKey = (k) => (k ? root.querySelector('[data-key="' + CSS.escape(k) + '"]') : null);
  const secOf = (k) => (k && k.head ? root.querySelector('section[aria-labelledby="' + CSS.escape(k.head) + '"]') : null);
  // The same control again, or null. In a row only that row is searched: the same button in another person's
  // row is never a match, so a second Enter cannot act on someone else.
  function findKey(key) {
    if (typeof key === 'string') return root.querySelector(key);
    const box = key.row ? byKey(key.row) : secOf(key);
    if (!box) return null;
    const same = Array.prototype.filter.call(box.querySelectorAll(key.tag), (n) => (n.textContent || '').trim() === key.label && usable(n));
    return same.length ? same[Math.min(key.at, same.length - 1)] : null;
  }
  // Where the keyboard goes when that control is gone. A row's action hands it to the row, or to the row beside
  // it if the row left the list, never to a button. Otherwise the heading of the section it was in.
  function fallbackFor(key) {
    if (!key || typeof key === 'string') return null;
    if (key.row) {
      const n = byKey(key.row) || byKey(key.next) || byKey(key.prev);
      if (n) return quietSpot(n);
    }
    const sec = secOf(key);
    const head = sec ? sec.querySelector('#' + CSS.escape(key.head)) : null;
    return head ? quietSpot(head) : null;
  }
  const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';
  // The last control the keyboard was on, and where to find it again. A button that disables itself while it
  // works, or a control that is removed, drops the focus to the page body; the redraw that follows then starts
  // from this one instead.
  // Only focus the keyboard put there is followed: a mouse user who clicked a control and then the page is never
  // pulled back to that control by a redraw.
  let lastIn = null;
  let lastKey = null;
  const forget = () => { lastIn = null; lastKey = null; };
  root.addEventListener('focusin', (e) => {
    if (e.target.matches(':focus-visible')) { lastIn = e.target; lastKey = focusKey(e.target); } else forget();
  });
  // A key pressed on a control also counts: whoever clicked it is now using the keyboard there.
  root.addEventListener('keydown', () => {
    const a = document.activeElement;
    if (a && a !== lastIn && root.contains(a)) { lastIn = a; lastKey = focusKey(a); }
  }, true);
  // Any mouse or touch press leaves the keyboard path. Some browsers (Safari, Firefox on a Mac) do not focus a
  // clicked button, so the focusin above cannot be relied on to notice it. A click into a text box is followed
  // again by the focusin that comes after.
  document.addEventListener('pointerdown', forget, true);
  const focusLost = () => { const a = document.activeElement; return !a || a === document.body; };
  function focusNow() {
    if (focusLost() && lastIn && (lastIn.disabled || !lastIn.isConnected)) return lastKey || '#main';
    return focusKey(document.activeElement);
  }
  // Controls the person typed in or changed since the page was last drawn. Changes made by the page's own code
  // send no events, so only the person's count.
  const touched = new Set();
  root.addEventListener('input', (e) => touched.add(e.target), true);
  root.addEventListener('change', (e) => touched.add(e.target), true);
  function mount(node) {
    const key = moved ? '#main' : focusNow();
    moved = false;
    touched.clear();
    // Nothing had the focus: the redraw leaves it that way, and the controls it removes are not followed.
    if (!key) forget();
    root.replaceChildren(node);
    if (!key) return;
    const target = findKey(key) || fallbackFor(key) || document.getElementById('main');
    if (target) land(target);
  }
  // A cell or heading that held the keyboard is drawn again without its tabindex, so it is given one again.
  function land(n) {
    if (!n.matches(FOCUSABLE) && !n.hasAttribute('tabindex')) n.setAttribute('tabindex', '-1');
    n.focus({ preventScroll: true });
  }
  // Without a redraw: a button enabled again after a failed request takes back the focus it lost when it was
  // disabled, and a control that removed itself hands the focus on in its section.
  new MutationObserver((list) => {
    if (!focusLost() || !lastIn) return;
    if (lastIn.isConnected) {
      if (!lastIn.disabled && list.some((m) => m.target === lastIn)) lastIn.focus({ preventScroll: true });
      return;
    }
    // The control was removed. In order: the same control drawn again; for a row, the row; otherwise the first
    // control that replaced it, or the next control after the place it was; last, its section's heading.
    let to = lastKey ? findKey(lastKey) : null;
    if (!to && lastKey && lastKey.row) to = fallbackFor(lastKey);
    if (!to) to = nearest(list, lastIn);
    if (!to) to = fallbackFor(lastKey);
    if (to) land(to);
  }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });
  function nearest(list, gone) {
    const m = list.find((r) => Array.prototype.some.call(r.removedNodes, (n) => n === gone || (n.contains && n.contains(gone))));
    if (!m || !m.target.isConnected) return null;
    for (const n of m.addedNodes) {
      const c = n.nodeType === 1 ? (n.matches(FOCUSABLE) ? n : n.querySelector(FOCUSABLE)) : null;
      if (c && usable(c)) return c;
    }
    const after = m.nextSibling && m.nextSibling.isConnected ? m.nextSibling : null;
    const scope = m.target.closest('section, form, #main') || root;
    const follows = (c) => (after
      ? after === c || after.contains(c) || !!(after.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)
      : !!(m.target.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) && !m.target.contains(c));
    return Array.prototype.find.call(scope.querySelectorAll(FOCUSABLE), (c) => usable(c) && c.getClientRects().length && follows(c)) || null;
  }
  let printOpened = [];
  window.addEventListener('beforeprint', () => {
    printOpened = Array.prototype.filter.call(root.querySelectorAll('details:not([open])'), (d) => { d.open = true; return true; });
  });
  window.addEventListener('afterprint', () => { printOpened.forEach((d) => { d.open = false; }); printOpened = []; });
  const announcer = document.getElementById('announce');
  const SESSION_KEY = 'countcore-takeoff-session';
  const DOMAIN = '@' + cfg.allowedDomain;
  const DAY = 86400000;
  let user = null;
  let api = null;
  let signInError = null;
  let homePlayed = false;
  let keepChoice = false;
  let productCache = null;
  // The reviewer's batches of unit costs, read once each time the Products page opens and again after a decision.
  let priceBatches = null;
  let directory = null;
  const peopleState = { f: 'pending' };
  let draft = null;
  let flash = null;
  let seq = 0;
  let service = null;
  let servicePending = null;
  // The takeoff PC's state, asked for with the check of a saved sign-in: { mine, p }, taken by the first serviceLine.
  let serviceFirst = null;
  const listState = { q: '', f: 'all' };
  const productState = { q: '', sys: '' };
  const recState = { q: '' };
  // A page someone asked for before signing in, opened once they are in.
  let wanted = null;
  function takeWanted(guest) {
    const w = wanted;
    wanted = null;
    if (!w) return null;
    return guest === w.startsWith('/shared/') ? w : null;
  }
  const pageUrls = new Map();
  // Concerns written but not sent yet: one list for the send-back of the version in the check and one for an issue on
  // the latest version, each with its general text. They stay while the visitor moves between the project page, the
  // viewer and the check view, and a list made on another version is dropped.
  const concernDrafts = new Map();

  // What is being written is kept in this tab while the page is reloaded: the new project form without its files, which
  // a browser does not hand over, and the concerns not sent yet. It is written as the page goes and read once when the
  // same person's session starts again; signing out or closing the tab drops it.
  const WRITING_KEY = 'countcore-takeoff-writing';
  const FORM_KEYS = ['step', 'reached', 'team', 'outside', 'project', 'client', 'date', 'due', 'unit', 'legend', 'rfp', 'scope', 'scopeHand',
    'scopeFind', 'specs', 'specsFrom', 'products', 'notes', 'keepHours', 'drawingsLater', 'docsLater', 'reviewCheck'];
  function keepWriting() {
    try {
      if (!user || user.guest) return;
      const out = { who: user.email, concerns: [] };
      if (draft && !draft.sending) {
        out.form = {};
        FORM_KEYS.forEach((k) => { out.form[k] = draft[k]; });
        out.files = draft.drawings.concat(draft.docs).map((f) => f.name).concat(draft.lost || []);
      }
      concernDrafts.forEach((d) => {
        const list = d.list.concat(d.open || []);
        if (list.length || d.text.trim()) out.concerns.push({ key: d.key, v: d.v, list, text: d.text });
      });
      if (out.form || out.concerns.length) sessionStorage.setItem(WRITING_KEY, JSON.stringify(out));
      else sessionStorage.removeItem(WRITING_KEY);
    } catch (e) { /* storage blocked or full */ }
  }
  function dropWriting() {
    try { sessionStorage.removeItem(WRITING_KEY); } catch (e) { /* storage blocked */ }
  }
  function takeWriting() {
    let kept = null;
    try { kept = JSON.parse(sessionStorage.getItem(WRITING_KEY) || 'null'); } catch (e) { /* storage blocked, or not ours */ }
    dropWriting();
    if (!kept || !user || user.guest || kept.who !== user.email) return;
    if (kept.form && !draft) {
      draft = newDraft();
      FORM_KEYS.forEach((k) => { if (kept.form[k] !== undefined) draft[k] = kept.form[k]; });
      // The files have to be chosen again, so the form opens no further than the step that asks for them.
      draft.lost = Array.isArray(kept.files) ? kept.files : [];
      if (draft.lost.length) { draft.step = Math.min(draft.step, FILES_STEP); draft.reached = Math.min(draft.reached, FILES_STEP); }
    }
    (kept.concerns || []).forEach((c) => {
      if (!concernDrafts.has(c.key)) concernDrafts.set(c.key, { key: c.key, v: c.v, list: c.list || [], text: c.text || '', subs: new Set() });
    });
  }
  const FILES_STEP = 2;
  window.addEventListener('pagehide', keepWriting);
  // A phone may drop a hidden tab without telling the page that it goes.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepWriting(); });

  // ---------- small helpers ----------

  function el(tag, props, ...kids) {
    const node = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      node.append(kid.nodeType ? kid : String(kid));
    }
    return node;
  }

  const SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, ...kids) {
    const node = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) node.setAttribute(k, v);
    for (const kid of kids.flat()) if (kid != null) node.append(kid.nodeType ? kid : String(kid));
    return node;
  }

  // Latin runs (emails, project numbers, file names) keep their own direction inside Arabic text.
  // An address may break after its @ when the space is narrow, rather than at whatever letter reaches the edge.
  const ltr = (text) => {
    const s = text == null ? '' : String(text);
    const at = s.indexOf('@');
    return at > 0 && at < s.length - 1 ? el('span', { dir: 'ltr' }, s.slice(0, at + 1), el('wbr'), s.slice(at + 1)) : el('span', { dir: 'ltr', text });
  };

  // A sentence with values dropped in. Each value is isolated so mixed scripts read correctly.
  function tpl(raw, params) {
    const out = [];
    let last = 0;
    raw.replace(/\{(\w+)\}/g, (m, k, at) => {
      out.push(raw.slice(last, at));
      const v = params ? params[k] : undefined;
      // Numbers stay in the text so "V{n}" keeps reading as V2 in Arabic; other values are isolated.
      out.push(v == null ? m : v.nodeType ? v : typeof v === 'number' ? String(v) : el('bdi', { text: String(v) }));
      last = at + m.length;
      return m;
    });
    out.push(raw.slice(last));
    return out.filter((x) => x !== '');
  }
  const tn = (key, params) => tpl(t(key), params);

  const fmtDate = (s) => (s ? new Date(s).toLocaleDateString(L.locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const fmtShort = (s) => (s ? new Date(s).toLocaleDateString(L.locale(), { day: 'numeric', month: 'short' }) : '');
  const fmtTime = (s) => new Date(s).toLocaleString(L.locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  // A share ends at the last second of its day in the company's time zone. Printed in that zone, it reads as the
  // day that was picked wherever the reader is.
  const fmtEnd = (s, year) => (s ? new Date(s).toLocaleDateString(L.locale(), year === false
    ? { day: 'numeric', month: 'short', timeZone: cfg.timeZone || undefined }
    : { day: 'numeric', month: 'short', year: 'numeric', timeZone: cfg.timeZone || undefined }) : '');
  // The needed-by date is a day, kept as midnight UTC by the backend, so it is printed in UTC to stay that day
  // for readers in any time zone.
  const fmtDue = (s, year) => (s ? new Date(s).toLocaleDateString(L.locale(), year === false ? { day: 'numeric', month: 'short', timeZone: 'UTC' } : { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
  const fmtDay = (ymd) => (ymd ? new Date(ymd + 'T00:00:00').toLocaleDateString(L.locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const fmtReadyTime = (ms) => new Date(ms).toLocaleString(L.locale(), { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function fmtSize(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(1) + ' GB';
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e8 ? 0 : 1) + ' MB';
    if (n >= 1e3) return Math.round(n / 1e3) + ' KB';
    return n + ' B';
  }
  const today = () => A.todayIso();
  function addDays(ymd, n) {
    const d = new Date(ymd + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // The local calendar day of a recorded time, to compare with a date someone entered.
  function dayOf(isoTime) {
    const d = new Date(isoTime);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  const daysUntil = (s) => Math.max(0, Math.round((Date.parse(dayOf(s) + 'T12:00:00') - Date.parse(today() + 'T12:00:00')) / DAY));
  const shortName = (email) => String(email || '').split('@')[0];
  // A position's name in the visitor's language, from the list in config.js.
  const posName = (id) => {
    const pos = cfg.positions.find((x) => x.id === id);
    return pos ? (L.lang === 'ar' ? pos.ar : pos.en) : '';
  };
  const posDept = (id, dept) => (id ? posName(id) + (L.lang === 'ar' ? '، ' : ', ') + L.dept(dept) : '');
  const listJoin = (arr) => arr.join(L.lang === 'ar' ? '، ' : ', ');
  // A list of addresses: each one isolated, so two or more keep their order in an Arabic sentence, and each breaks
  // after the @ first.
  const listNodes = (arr) => arr.map((x, i) => [i ? (L.lang === 'ar' ? '، ' : ', ') : '', ltr(x)]);
  const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isDemo = () => A.isDemo();
  // Google sign-in for people outside the company is optional and needs its own client ID.
  const guestGoogleOn = () => !!cfg.googleClientId;
  const route = () => location.hash.replace(/^#/, '') || '/';
  const needsDetails = () => !!user && !user.guest && (!user.profile || user.profile.termsVersion !== cfg.termsVersion);
  const displayName = () => (user.profile && user.profile.name) || user.name || shortName(user.email);
  const ext = (name) => (String(name).match(/\.([A-Za-z0-9]+)$/) || ['', ''])[1].toLowerCase();
  const accepts = (list, name) => list.split(',').includes('.' + ext(name));
  // A released project nobody confirms is deleted this long after the sender or a collaborator first opens its
  // latest version. Until someone does, there is no date.
  function unconfirmedDeleteOn(j) {
    const list = j.versions || [];
    const latest = list[list.length - 1];
    if (j.status !== 'ready' || !j.releasedOn || !latest || !latest.receivedOn) return null;
    return new Date(new Date(latest.receivedOn).getTime() + cfg.unconfirmedDeleteDays * DAY).toISOString();
  }
  // How many hours a version's files stay after it is first opened: 24, or 72 when the sender chose that.
  const keptHours = (x) => (x && x.keepHours === 72 ? 72 : 24);
  // Pages that load data check this before drawing, so a slow reply never lands on a page the visitor left.
  function stillHere() {
    const mine = seq;
    return () => mine === seq;
  }

  // A page seen before in this sign-in is drawn at once from the answer kept then (api.kept), and the backend is
  // asked again in the background. onNewer(data) draws the newer answer, only if it differs, and only once the
  // person is not in the middle of something on the page. An answer loaded ahead a few seconds before is shown as
  // it is, as it is as new as asking again would give.
  async function keptRead(name, args, live, onNewer) {
    const mine = api;
    const had = mine.kept ? mine.kept(name, ...args) : undefined;
    if (had === undefined) return mine[name](...args);
    if (!(mine.fresh && mine.fresh(name, ...args))) freshen(name, args, live, had, onNewer);
    return had;
  }
  // Asks again in the background for what the page shows (shown) and draws the answer if it differs. An answer
  // that was on its way while something was written, or after the page changed, is left.
  function freshen(name, args, live, shown, onNewer) {
    const mine = api;
    if (!mine.quietly) return;
    const at = mine.gen();
    mine.quietly(name, ...args).then((fresh) => {
      if (JSON.stringify(fresh) === JSON.stringify(shown)) return;
      whenFree(() => api === mine && live() && mine.gen() === at, () => onNewer(fresh));
    }).catch(() => { /* the page keeps what it shows */ });
  }
  // Forms and lists someone opened, a confirmation waiting for an answer, and files picked to send.
  const OPENED = '.ask-first, .team-edit, form.lg-fix, .pd-form, .ed-form, .ad-form, .imp-preview, details[open]:not(.more), ul.files > li';
  const TYPING = 'input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable]';
  // Whether a redraw now would lose something: an open dialog, the keyboard in a text box or list, a form or
  // details someone opened, or a box with typing in it, a ticked box or a picked file.
  function inUse() {
    if (document.querySelector('dialog[open]')) return true;
    const a = document.activeElement;
    if (a && a !== document.body && root.contains(a) && a.matches(TYPING)) return true;
    if (root.querySelector(OPENED)) return true;
    for (const c of touched) {
      if (!c.isConnected) continue;
      if (c.type === 'checkbox' || c.type === 'radio' || c.type === 'file') return true;
      if (c.matches('textarea, input:not([type=search])') && c.value.trim()) return true;
    }
    return false;
  }
  // Runs draw once nothing on the page is in use, and only while still() holds. It tries again when the person
  // leaves a box, clicks, types, closes something, and once a second. The page stays where it was scrolled to.
  function whenFree(still, draw) {
    const EVENTS = ['focusout', 'click', 'keyup', 'change', 'toggle', 'close'];
    const soon = () => setTimeout(go, 0);
    const timer = setInterval(go, 1000);
    EVENTS.forEach((e) => document.addEventListener(e, soon, true));
    function stop() {
      clearInterval(timer);
      EVENTS.forEach((e) => document.removeEventListener(e, soon, true));
    }
    function go() {
      if (!still()) { stop(); return; }
      if (inUse()) return;
      stop();
      const y = window.scrollY;
      draw();
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: 'instant' });
    }
    go();
  }

  // ---------- reading ahead

  // The first page's read, sent with the check of a saved sign-in so both answers come back in one wait. It is read
  // ahead (api.ahead): it changes nothing on the page, the page takes its answer from what the tab keeps, and the
  // answer is dropped if the check fails or the details form comes first. The viewer and the check view are left out,
  // as opening a version writes a receipt.
  function readFirst(a, u) {
    if (!a.ahead) return;
    const h = route();
    const go = (name, ...args) => { a.ahead(name, ...args).catch(() => { /* the page asks again */ }); };
    const m = h.match(/^\/job\/([A-Za-z0-9-]+)$/);
    if (h === '/' || (h === '/check' && u.reviewer)) go('listJobs');
    else if (m) go('getJobPage', m[1]);
    else if (h === '/records') { go('listRecords'); if (u.reviewer) go('accuracy'); }
    else if (h === '/products') go('listProducts');
    if (a.serviceStatus) {
      const p = a.serviceStatus({ quiet: true, ahead: true });
      p.catch(() => { /* the page asks again */ });
      serviceFirst = { mine: a, p };
    }
  }

  // A project the person may open next is read ahead into what the tab keeps, so its page draws at once: the first
  // few on the project list a moment after it shows, and one the pointer rests on or the keyboard reaches. Only
  // projects the person reaches as their own are read ahead. Opening a project through a position writes the access
  // log, and the log is for projects someone opened, so those wait for the click. Nothing is read ahead while the
  // tab is hidden or the browser asks to save data, a project is not read ahead twice in a minute, and no more than
  // AHEAD_MAX are read ahead in ten minutes.
  const AHEAD_TOP = 3;
  const AHEAD_AT_ONCE = 2;
  const AHEAD_AFTER_MS = 300;
  const AHEAD_REST_MS = 100;
  const AHEAD_AGAIN_MS = 60000;
  const AHEAD_MAX = 60;
  // own: the projects the person reaches as their own, from the latest list. at: when each was last read ahead.
  // queue: { id, still, link } waiting for a free place, link marking a project the pointer or the keyboard is on.
  // sent: the times of the reads ahead in the last ten minutes.
  const aheadState = () => ({ own: new Set(), at: new Map(), queue: [], busy: 0, sent: [], timer: 0, rest: 0 });
  let ahead = aheadState();
  function noteOwn(jobs) {
    ahead.own = new Set((jobs || []).filter((j) => j.access === 'own').map((j) => j.id));
  }
  function aheadOk() {
    return !!api && !!api.ahead && !!user && !user.guest && !needsDetails() && document.visibilityState === 'visible'
      && !(navigator.connection && navigator.connection.saveData);
  }
  function aheadWanted(id) {
    if (!ahead.own.has(id)) return false;
    const at = ahead.at.get(id);
    if (at && Date.now() - at < AHEAD_AGAIN_MS) return false;
    return api.kept('getJobPage', id) === undefined && !api.going('getJobPage', id);
  }
  // Starts the reads waiting, two at a time. A hidden tab leaves them waiting until it shows again.
  function aheadPump() {
    const st = ahead;
    st.sent = st.sent.filter((x) => Date.now() - x < 600000);
    while (st.busy < AHEAD_AT_ONCE && st.queue.length && st.sent.length < AHEAD_MAX && aheadOk()) {
      const { id, still } = st.queue.shift();
      if (!still() || !aheadWanted(id)) continue;
      st.at.set(id, Date.now());
      st.sent.push(Date.now());
      st.busy++;
      api.ahead('getJobPage', id).catch(() => { /* the page asks again */ }).then(() => {
        st.busy--;
        if (ahead === st) aheadPump();
      });
    }
  }
  // The first projects of the list as drawn (table), read ahead while the list is still the page (still).
  function aheadTop(table, still) {
    clearTimeout(ahead.timer);
    ahead.timer = setTimeout(() => {
      if (!still()) return;
      const ids = [...table.querySelectorAll('tbody td.num a')].slice(0, AHEAD_TOP).map(linkedJob).filter(Boolean);
      ahead.queue = ahead.queue.filter((x) => x.link).concat(ids.map((id) => ({ id, still })));
      aheadPump();
    }, AHEAD_AFTER_MS);
  }
  // The project a link opens, when it opens the project page itself.
  function linkedJob(node) {
    const a = node && node.closest ? node.closest('a[href^="#/job/"]') : null;
    const m = a && /^#\/job\/([A-Za-z0-9-]+)$/.exec(a.getAttribute('href'));
    return m ? m[1] : null;
  }
  // A link the pointer rests on or the keyboard stays on goes first, in place of any such link before it.
  function aheadRest(e) {
    const id = linkedJob(e.target);
    clearTimeout(ahead.rest);
    if (!id || e.pointerType === 'touch' || !ahead.own.has(id)) return;
    ahead.rest = setTimeout(() => {
      ahead.queue = [{ id, still: () => true, link: true }].concat(ahead.queue.filter((x) => !x.link));
      aheadPump();
    }, AHEAD_REST_MS);
  }
  function aheadLeave(e) {
    if (linkedJob(e.target)) clearTimeout(ahead.rest);
  }
  document.addEventListener('pointerover', aheadRest);
  document.addEventListener('pointerout', aheadLeave);
  document.addEventListener('focusin', aheadRest);
  document.addEventListener('focusout', aheadLeave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') aheadPump(); });

  function say(text) {
    announcer.textContent = '';
    setTimeout(() => { announcer.textContent = text; }, 30);
  }
  function errText(err) {
    if (err && err.key && L.has(err.key)) {
      const params = Object.assign({}, err.params);
      if (err.key === 'e_product' && params.why) params.why = t(params.why);
      // A batch of unit costs refused for one reason has a message of its own for it.
      if (err.key === 'e_prices' && params.why && L.has('e_prices_' + params.why)) {
        return t('e_prices_' + params.why, Array.isArray(params.lines) ? Object.assign({}, params, { lines: listJoin(params.lines.map(String)) }) : params);
      }
      // e_too_many also refuses a share past the day's limit for one person; that one has a message of its own.
      if (err.key === 'e_too_many' && params.what === 'shares') return t('e_too_many_shares', params);
      // Where Google sign-in is offered to people outside the company, a few messages also point to it.
      return t(guestGoogleOn() && L.has(err.key + '_google') ? err.key + '_google' : err.key, params);
    }
    return err && err.message ? err.message : String(err);
  }
  function errorBox(err) {
    return el('p', { class: 'error', role: 'alert', text: errText(err) });
  }
  function problemBox(head, items) {
    return el('div', { class: 'error', role: 'alert' }, el('p', { text: head }), el('ul', null, items.map((p) => el('li', null, p))));
  }
  // A failed check marks the controls it found wrong, points each at the message that says why, and moves the
  // keyboard to the first of them. Called with no controls, it takes the marks off again.
  let errIds = 0;
  function flagFields(scope, bad, box) {
    scope.querySelectorAll('[aria-invalid]').forEach((c) => {
      c.removeAttribute('aria-invalid');
      const ids = (c.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && !x.startsWith('err-'));
      if (ids.length) c.setAttribute('aria-describedby', ids.join(' ')); else c.removeAttribute('aria-describedby');
    });
    const list = (bad || []).filter(Boolean);
    if (!list.length || !box) return;
    if (!box.id) box.id = 'err-' + (++errIds);
    list.forEach((c) => {
      c.setAttribute('aria-invalid', 'true');
      c.setAttribute('aria-describedby', ((c.getAttribute('aria-describedby') || '') + ' ' + box.id).trim());
    });
    const first = list[0].matches('fieldset') ? list[0].querySelector('input:checked, input') : list[0];
    if (first) first.focus();
  }
  const revMark = (n) => el('span', { class: 'rev', dir: 'ltr', text: 'V' + n });
  // A version sent while questions waited for answers. The mark goes once the last one is answered; a project closed
  // before then keeps it, worded for what happened.
  const draftMark = (j) => el('span', { class: 'draft-mark', text: t(j && isFinished(j) ? 'v_draft_closed' : 'v_draft') });
  const draftNow = (j) => { const last = (j.versions || [])[j.versions.length - 1]; return !!(last && last.draft); };
  // A version staff have while the manual check is still open: the reviewer may still release it or send it back.
  // Reviewers see the version to check as before, with no mark.
  const uncheckedFor = (v) => !!(v && v.unchecked) && !user.reviewer;
  // A version a newer one replaced before its manual check ended stays marked for everyone, reviewers too.
  const notChecked = (v) => !!(v && v.replaced) || uncheckedFor(v);
  const uncheckedMark = (v) => el('span', { class: 'unchecked-mark', text: t(v.replaced ? 'v_replaced' : 'v_unchecked') });
  const uncheckedLine = (v, cls) => el('p', { class: 'unchecked-why ' + (cls || 'hint'), text: t(v.replaced ? 'v_replaced_why' : 'v_unchecked_why') });
  // Whether this person sees the version waiting for the manual check: a reviewer, or staff on the project, marked.
  const seesCheck = (j) => j.status === 'checking' && (!!user.reviewer || uncheckedFor((j.versions || [])[j.versions.length - 1]));
  // The name of the zip of a version's files, marked while the version is not checked yet.
  const zipNameOf = (project, v) => project + ' V' + v.v + (notChecked(v) ? ' ' + t('v_unchecked_zip') : '');
  // After a row is taken off a list, the keyboard goes to the same place in the list, or to the box for adding.
  function refocus(list, sel, i, fallback) {
    const all = list.querySelectorAll(sel);
    const to = all[Math.min(i, all.length - 1)] || fallback;
    if (to) to.focus();
  }
  const caution = (key) => el('p', { class: 'caution', text: t(key || 'v_caution') });

  const STATUS_TONE = { awaiting: 'ask', received: 'wait', counting: 'work', questions: 'ask', checking: 'work', ready: 'done', confirmed: 'closed', closed: 'closed' };
  // A version out as a draft while the project waits on answers: the status says so, since the team can open it now.
  const draftOut = (j) => (j.status === 'counting' || j.status === 'received') && draftNow(j) && !isFinished(j);
  // A finished version the takeoff PC keeps until the team has answered, or sent the files still to come.
  const heldNow = (j) => !!j.held && !isFinished(j) && (j.versions || []).length < j.held.v;
  function statusText(j) {
    const team = onProject(j) ? '' : '_team';
    if (heldNow(j)) return t((j.answersDue ? 'pj_held' : 'pj_held_files') + team, { n: j.held.v });
    if (draftOut(j)) return t('pj_draft', { n: j.versions.length });
    if (j.status === 'ready') {
      const by = unconfirmedDeleteOn(j);
      return by ? t('st_ready_by', { n: j.versions.length, date: fmtShort(by) }) : t('st_ready', { n: j.versions.length });
    }
    // Confirmed since files go at confirmation: they are gone already. Older confirmations keep their date.
    if (j.status === 'confirmed') return j.filesDeletedOn ? t('st_confirmed_gone') : t('st_confirmed', { date: fmtShort(j.deleteOn) });
    if (j.status === 'closed') return t('st_closed', { date: fmtShort(j.deleteOn) });
    return t('st_' + j.status + (j.status === 'questions' ? team : ''));
  }
  const statusTag = (j) => el('span', { class: 'tag tag-' + (heldNow(j) || draftOut(j) ? 'ask' : STATUS_TONE[j.status] || 'wait') }, statusText(j));
  // Confirmed and closed projects are finished: no more versions, questions, marks or issues.
  const isFinished = (j) => j.status === 'confirmed' || j.status === 'closed';
  // The sender, a reviewer, or someone who reaches the project through their position may skip the manual check,
  // turn it on or off, and close the project, as the backend allows.
  const mayDecide = (j) => j.sentBy === user.email || !!user.reviewer || j.access === 'position';
  // The sender and the collaborators, the people the output is made for: only they confirm receipt, as the backend
  // allows. A reviewer or someone who reaches the project through their position does not see the receipt block.
  const onProject = (j) => !!user && (j.sentBy === user.email || (j.team || []).includes(user.email));
  // What a project waits on from this person. Its sender and collaborators answer the questions, add the files still to
  // come and confirm receipt; a reviewer checks the version waiting for the manual check. Anyone else who can see the
  // project is not asked for anything.
  const waitsOnMe = (j) => !!user && ((onProject(j) && (j.status === 'questions' || j.status === 'ready' || j.status === 'awaiting' || !!j.answersDue || heldNow(j)))
    || (!!user.reviewer && j.status === 'checking'));
  // Who may end a share: the sender, the person who made it and the reviewers, as the backend allows.
  const mayEndShare = (j, s) => !!user && (j.sentBy === user.email || s.by === user.email || !!user.reviewer);
  // The states a project can be closed from: once it is sent and until it is confirmed.
  const CLOSABLE = ['awaiting', 'received', 'counting', 'questions', 'checking', 'ready'];
  // The teams staff belong to (cfg.units), named in the page's language, and the systems each one starts a project with.
  const unitOf = (id) => (cfg.units || []).find((u) => u.id === id) || null;
  const unitName = (id) => { const u = unitOf(id); return u ? (L.lang === 'ar' ? u.ar : u.en) : ''; };
  const unitScope = (id) => { const u = unitOf(id); return u ? cfg.scopes.filter((s) => u.scope.includes(s)) : []; };

  function setTitle(page) {
    document.title = page ? page + ' | ' + cfg.appName : cfg.appName;
  }

  function field(id, label, control, hint) {
    // The hint is read with the field: its id is added to the control's description.
    const box = control && control.id === id ? control : control && control.querySelector ? control.querySelector('#' + CSS.escape(id)) : null;
    if (hint && box) {
      const ids = (box.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
      if (!ids.includes(id + '-hint')) box.setAttribute('aria-describedby', ids.concat([id + '-hint']).join(' '));
    }
    return el('div', { class: 'field' },
      el('label', { for: id, text: label }), control, hint ? el('p', { class: 'hint', id: id + '-hint', text: hint }) : null);
  }

  // A date box filled with today. The site keeps the real time beside whatever date is entered.
  function dateBox(id, value) {
    return el('input', { id, type: 'date', required: true, value: value || today(), min: addDays(today(), -365), max: addDays(today(), 365), 'aria-describedby': id + '-hint' });
  }
  const dateOk = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= addDays(today(), -365) && v <= addDays(today(), 365);
  // The needed-by date is optional; when given it is from today to a year ahead.
  const dueOk = (v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= today() && v <= addDays(today(), 365));

  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  // Downloads show their progress in one bar at the foot of the window. Notes about work that finished while the
  // person was on another page go there too.
  const tray = el('div', { class: 'tray', role: 'status', hidden: true });
  document.body.append(tray);
  // The panel's height, for the back-to-top button to sit above it on narrow screens.
  // A resize observer also sees the panel wrap to more lines when the window narrows.
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--tray-h', (tray.hidden ? 0 : tray.offsetHeight + 10) + 'px');
    }).observe(tray);
  }
  // Takes a line off the corner panel. If its button had the keyboard, the keyboard goes to the next line's
  // button, or to the start of the content when it was the last line.
  function trayRemove(line) {
    const had = line.contains(document.activeElement);
    const next = line.nextElementSibling || line.previousElementSibling;
    line.remove();
    if (!tray.children.length) tray.hidden = true;
    if (!had) return;
    const to = (next && next.querySelector('button')) || document.getElementById('main');
    if (to) to.focus({ preventScroll: true });
  }
  // A call to the backend that has gone a few seconds without an answer gets one line here, so a greyed-out
  // button has a reason. The line goes when every such call has ended.
  let slowLine = null;
  window.addEventListener('takeoff:slow', (e) => {
    if (e.detail.calls > 0 && !slowLine) {
      slowLine = el('p', { class: 'tray-line', text: t('server_slow') });
      tray.append(slowLine);
      tray.hidden = false;
    } else if (e.detail.calls <= 0 && slowLine) {
      const line = slowLine;
      slowLine = null;
      trayRemove(line);
    }
  });
  // Downloads in the tray, by what each one fetches. A second click on a file that is already coming does not
  // fetch it twice: the keyboard goes to the Stop button on its line.
  const fetching = new Map();
  // A browser lets a page save a file by itself only just after a click and quietly blocks the rest, so a file
  // that arrives later waits in the tray with a Save button: the person's click on it saves the file.
  const mayAutoSave = () => !!(navigator.userActivation && navigator.userActivation.isActive);
  // One line in the tray for a download: work(progress, stop) fetches and returns { blob, name } to save. Stop
  // drops the line and asks for no more pieces. Tied to the session that asked for it: a file that arrives after
  // sign-out is dropped, not saved.
  function trayJob(key, name, total, work) {
    const busy = fetching.get(key);
    if (busy) {
      const stopBtn = busy.querySelector('button');
      if (stopBtn) stopBtn.focus();
      say(t('dl_already', { name }));
      return;
    }
    const mine = api;
    const stop = { stopped: false };
    const text = el('span', null, tn('downloading', { name, a: '0 B', b: total ? fmtSize(total) : '' }));
    const line = el('p', { class: 'tray-line' }, text, ' ',
      el('button', { type: 'button', class: 'link', text: t('dl_stop'), 'aria-label': t('dl_stop_of', { name }), onclick: () => {
        stop.stopped = true;
        fetching.delete(key);
        trayRemove(line);
      } }));
    fetching.set(key, line);
    tray.append(line);
    tray.hidden = false;
    const progress = (a, b) => text.replaceChildren(...tn('downloading', { name, a: fmtSize(a), b: fmtSize(b) }));
    (async () => {
      try {
        const out = await work(progress, stop);
        if (stop.stopped || api !== mine) return;
        fetching.delete(key);
        if (mayAutoSave()) {
          saveBlob(out.blob, out.name);
          trayRemove(line);
          return;
        }
        const keyHad = line.contains(document.activeElement);
        const saveBtn = el('button', { type: 'button', class: 'link', text: t('dl_save'), 'aria-label': t('dl_save_of', { name }), onclick: () => {
          saveBlob(out.blob, out.name);
          trayRemove(line);
        } });
        line.replaceChildren(el('span', null, tn('dl_ready', { name, size: fmtSize(out.blob.size) })), ' ', saveBtn, ' ',
          el('button', { type: 'button', class: 'link', text: t('remove'), 'aria-label': t('remove_file', { name }), onclick: () => trayRemove(line) }));
        line.classList.add('tray-ready');
        if (keyHad) saveBtn.focus();
      } catch (err) {
        if (stop.stopped || api !== mine) {
          if (line.isConnected) trayRemove(line);
          return;
        }
        fetching.delete(key);
        line.replaceChildren(el('span', { text: errText(err) }), ' ',
          el('button', { type: 'button', class: 'link', text: t('remove'), onclick: () => trayRemove(line) }));
        line.classList.add('tray-error');
      } finally {
        if (fetching.get(key) === line && !line.isConnected) fetching.delete(key);
        if (!tray.children.length) tray.hidden = true;
      }
    })();
  }
  // A file fetcher can carry its own key (project, version, part and name); otherwise its name is the key.
  const fetcher = (key, fn) => Object.assign(fn, { key });
  function download(name, fetchBlob) {
    trayJob('file|' + (fetchBlob.key || name), name, 0, async (progress, stop) =>
      ({ blob: await fetchBlob(progress, stop), name: isDemo() ? name + ' (demo).txt' : name }));
  }
  // A note in the corner panel for something that finished while the person was on another page. It stays until
  // they close it.
  function trayNote(kids, error) {
    const line = el('p', { class: 'tray-line' + (error ? ' tray-error' : '') }, kids, ' ',
      el('button', { type: 'button', class: 'link', text: t('dismiss'), onclick: () => trayRemove(line) }));
    tray.append(line);
    tray.hidden = false;
  }
  // A tab left open for days, or brought back by the browser from its cache, can go on running an old copy of
  // the site. Soon after load, every ten minutes and whenever the tab comes back into view, the page reads the
  // current index.html, and when its version marker differs from the one running it offers a reload.
  const running = (/[?&]v=([^&#]+)/.exec((document.querySelector('script[src*="app.js"]') || {}).src || '') || [])[1] || '';
  let newerShown = false;
  // The version marker of the site now published, when it differs from the one running. Empty otherwise, and
  // when it cannot be read.
  async function newerMark() {
    if (!running || !/^https?:$/.test(location.protocol)) return '';
    try {
      const r = await fetch(new URL('index.html', location.href), { cache: 'no-store' });
      if (!r.ok) return '';
      const m = /app\.js\?v=([^"'&#]+)/.exec(await r.text());
      return m && m[1] !== running ? m[1] : '';
    } catch (e) { return ''; /* no connection: the next check tries again */ }
  }
  async function checkNewer() {
    if (newerShown) return;
    const mark = await newerMark();
    if (!mark || newerShown) return;
    newerShown = true;
    trayNote([t('newer_line'), ' ', el('button', { type: 'button', class: 'link', text: t('newer_reload'), onclick: () => location.reload() })]);
  }
  // The backend asks for the details form when the terms changed after this page loaded, or when this tab runs an
  // old copy of the site that still thinks the old terms are current. A newer copy is loaded once; otherwise the
  // details page opens with the terms to read and accept.
  let detailsAsked = false;
  window.addEventListener('takeoff:details', async () => {
    if (detailsAsked || !user || user.guest) return;
    detailsAsked = true;
    const mark = await newerMark();
    let tried = '';
    try { tried = sessionStorage.getItem('cc-reload-for') || ''; } catch (e) { /* storage blocked */ }
    if (mark && tried !== mark) {
      try { sessionStorage.setItem('cc-reload-for', mark); } catch (e) { /* storage blocked */ }
      location.reload();
      return;
    }
    if (!user || user.guest) return;
    if (user.profile) user.profile = Object.assign({}, user.profile, { termsVersion: '' });
    if (route() === '/profile') render(); else location.hash = '#/profile';
  });
  setTimeout(checkNewer, 5000);
  setInterval(checkNewer, 10 * 60000);
  setInterval(tickClocks, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkNewer(); });
  // A file name that downloads the file. file-link keeps the name on paper, where other buttons are left out.
  const dlButton = (label, name, fetchBlob, cls) => el('button', { type: 'button', class: cls || 'link file-link', dir: 'auto', onclick: () => download(name, fetchBlob) }, label);
  // Download all: every file still on the site, fetched one after the other and saved as one zip, so the version
  // can be checked on the person's own computer. One line in the tray shows how far it has got.
  function allButton(files, fetchFor, cls, zipName) {
    const size = files.reduce((s, f) => s + (f.size || 0), 0);
    const btn = el('button', { type: 'button', class: cls, onclick: () => zipDownload(btn, files, fetchFor, zipName) },
      el('span', null, t('v_zip'), ' ', el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(size) })));
    return btn;
  }
  // A name the computer can save: no characters a file name cannot hold.
  const fileSafe = (s) => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  function zipDownload(btn, files, fetchFor, zipName) {
    const name = (fileSafe(zipName) || 'files') + '.zip';
    const total = files.reduce((s, f) => s + (f.size || 0), 0);
    trayJob('zip|' + zipName, name, total, async (progress, stop) => {
      if (total > ZIP_MAX) throw Object.assign(new Error('e_zip_big'), { key: 'e_zip_big' });
      const got = [];
      let done = 0;
      for (const f of files) {
        if (stop.stopped) throw Object.assign(new Error('e_stopped'), { key: 'e_stopped' });
        const blob = await fetchFor(f)((a) => progress(done + a, total), stop);
        done += f.size || blob.size;
        // In the demo each file is a short note, so it is named as one inside the zip too.
        got.push({ name: isDemo() ? f.name + ' (demo).txt' : f.name, blob });
      }
      return { blob: await zipBlob(got), name: isDemo() ? name.slice(0, -4) + ' (demo).zip' : name };
    });
  }
  // A zip of the given files, each stored as it is: drawings, PDFs and workbooks are already compressed, so
  // packing them again would only take time. Names are marked as UTF-8 so Arabic names keep their letters. The
  // plain zip format stops at 4 GB; past that the files are downloaded one at a time.
  const ZIP_MAX = 0xfffffffe;
  const CRC_TABLE = (() => {
    const tb = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      tb[n] = c >>> 0;
    }
    return tb;
  })();
  // The checksum is read in slices, so a large drawing set is never held twice in memory.
  async function crcOf(blob) {
    let c = 0xffffffff;
    const SLICE = 8 * 1024 * 1024;
    for (let at = 0; at < blob.size; at += SLICE) {
      const bytes = new Uint8Array(await blob.slice(at, at + SLICE).arrayBuffer());
      for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  // A zip record of the given length, starting with its signature.
  function head32(sig, len) {
    const d = new DataView(new ArrayBuffer(len));
    d.setUint32(0, sig, true);
    return d;
  }
  async function zipBlob(entries) {
    const enc = new TextEncoder();
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const parts = [];
    const central = [];
    const used = new Set();
    let offset = 0;
    for (const e of entries) {
      // A name used twice gets a number, and no name can make a folder or climb out of one.
      const plain = String(e.name).replace(/[\\/]+/g, '_').replace(/^\.+/, '_') || 'file';
      let base = plain;
      for (let k = 2; used.has(base.toLowerCase()); k++) base = plain.replace(/(\.[^.]*)?$/, ' (' + k + ')$1');
      used.add(base.toLowerCase());
      const nameBytes = enc.encode(base);
      const size = e.blob.size;
      const crc = await crcOf(e.blob);
      const local = head32(0x04034b50, 30);
      [[4, 20], [6, 0x0800], [8, 0], [10, time], [12, date], [26, nameBytes.length], [28, 0]].forEach(([at, v]) => local.setUint16(at, v, true));
      [[14, crc], [18, size], [22, size]].forEach(([at, v]) => local.setUint32(at, v, true));
      parts.push(local, nameBytes, e.blob);
      const cen = head32(0x02014b50, 46);
      [[4, 20], [6, 20], [8, 0x0800], [10, 0], [12, time], [14, date], [28, nameBytes.length]].forEach(([at, v]) => cen.setUint16(at, v, true));
      [[16, crc], [20, size], [24, size], [42, offset]].forEach(([at, v]) => cen.setUint32(at, v, true));
      central.push(cen, nameBytes);
      offset += 30 + nameBytes.length + size;
      if (offset > ZIP_MAX) throw Object.assign(new Error('e_zip_big'), { key: 'e_zip_big' });
    }
    const cenSize = central.reduce((s, p) => s + p.byteLength, 0);
    const end = head32(0x06054b50, 22);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, cenSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  }
  // One file of a version: a button that downloads it, or its name and a note once it has left the site.
  const fileRow = (f, fetchBlob) => el('li', null,
    f.gone ? el('bdi', { text: f.name }) : dlButton(f.name, f.name, fetchBlob),
    el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }),
    f.gone ? el('span', { class: 'muted', text: t('g_file_gone') }) : null);

  function progressBar() {
    const bar = el('div', { class: 'progress-bar' });
    const txt = el('span', { class: 'progress-text' });
    const node = el('div', { class: 'upload-progress', hidden: true }, el('div', { class: 'progress-track' }, bar), txt);
    return {
      node,
      set(a, b, label) {
        node.hidden = false;
        bar.style.width = Math.round((a / Math.max(b, 1)) * 100) + '%';
        txt.textContent = label;
      },
      done() { node.hidden = true; bar.style.width = '0'; }
    };
  }

  // Closing or reloading the page while files go up would stop them part way, so the browser asks first. The
  // listener is on only while an upload runs: at other times the page leaves and comes back as fast as before.
  let uploadsRunning = 0;
  function holdPage(e) {
    e.preventDefault();
    e.returnValue = '';
  }
  async function whileUploading(run) {
    if (uploadsRunning++ === 0) window.addEventListener('beforeunload', holdPage);
    try {
      return await run();
    } finally {
      if (--uploadsRunning === 0) window.removeEventListener('beforeunload', holdPage);
    }
  }

  // A request id for one send: a UUID where the browser makes one, or else the time and random hex.
  function requestId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Date.now().toString(36) + '-' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function forgetPages() {
    for (const url of pageUrls.values()) URL.revokeObjectURL(url);
    pageUrls.clear();
  }

  // ---------- theme and language ----------

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function setTheme(theme, remember) {
    document.documentElement.setAttribute('data-theme', theme);
    if (remember) { try { localStorage.setItem('cc-theme', theme); } catch (e) { /* storage blocked */ } }
    document.querySelectorAll('.theme-btn').forEach(paintThemeButton);
    repaintGsi();
  }
  function paintThemeButton(b) {
    const dark = currentTheme() === 'dark';
    b.textContent = dark ? t('theme_light') : t('theme_dark');
    b.setAttribute('aria-label', dark ? t('theme_to_light') : t('theme_to_dark'));
  }

  function toggles() {
    const themeBtn = el('button', { type: 'button', class: 'toggle theme-btn', onclick: () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true) });
    paintThemeButton(themeBtn);
    const other = L.lang === 'ar' ? 'en' : 'ar';
    const langBtn = el('button', {
      type: 'button', class: 'toggle', lang: other, title: t('lang_switch_label'), text: t('lang_switch'),
      onclick: () => { L.set(other); render(); }
    });
    return el('div', { class: 'toggles' }, langBtn, themeBtn);
  }

  // ---------- brand ----------

  function wordmark() {
    const [first, ...rest] = cfg.appName.split(' ');
    return el('span', { class: 'wordmark', dir: 'ltr' }, el('b', { text: first }), rest.length ? ' ' + rest.join(' ') : null);
  }
  // Accounts outside the company made by open sign-in see the app alone, like guests.
  const staffSignedIn = () => !!user && !user.guest && !isDemo() && !outsideAccount();
  function companyLogo(cls) {
    return el('span', { class: cls },
      el('img', { class: 'on-light', src: cfg.companyLogo, alt: cfg.company }),
      el('img', { class: 'on-dark', src: cfg.companyLogoOnDark, alt: '' }));
  }

  // ---------- session ----------

  function decodeJwt(token) {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(atob(part).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
    return JSON.parse(json);
  }
  // Kept for this tab only, or on this device when "keep me signed in" was ticked.
  function saveSession(u) {
    try {
      const s = JSON.stringify(u);
      if (u.remember) { localStorage.setItem(SESSION_KEY, s); sessionStorage.removeItem(SESSION_KEY); }
      else { sessionStorage.setItem(SESSION_KEY, s); localStorage.removeItem(SESSION_KEY); }
    } catch (e) { /* storage blocked */ }
  }
  function clearSession() {
    try { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY); } catch (e) { /* storage blocked */ }
  }
  function loadSession() {
    for (const name of ['sessionStorage', 'localStorage']) {
      try {
        const u = JSON.parse(window[name].getItem(SESSION_KEY) || 'null');
        // A demo session saved before the site was connected to the backend is not brought back.
        if (u && (u.demo ? isDemo() : u.exp && u.exp * 1000 > Date.now())) return u;
      } catch (e) { /* storage blocked */ }
    }
    clearSession();
    return null;
  }
  function endSession() {
    clearSession();
    forgetPages();
    if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
    user = null;
    if (api && api.retire) api.retire();
    api = null;
    productCache = null;
    priceBatches = null;
    draft = null;
    concernDrafts.clear();
    dropWriting();
    keepChoice = false;
    listState.q = '';
    listState.f = 'all';
    productState.q = '';
    productState.sys = '';
    recState.q = '';
    peopleState.f = 'pending';
    viewerTab = 'boq';
    fetching.clear();
    tray.replaceChildren();
    tray.hidden = true;
    service = null;
    serviceFirst = null;
    clearTimeout(ahead.timer);
    clearTimeout(ahead.rest);
    ahead = aheadState();
    directory = null;
  }
  // Signs out here and in every other open tab that holds the same sign-in.
  function signOut() {
    tabs.out(user);
    signOutHere();
  }
  function signOutHere() {
    const home = user && user.guest ? '/shared' : '/';
    endSession();
    wanted = null;
    if (route() !== home) location.hash = '#' + home;
    else render();
  }
  function showSignInError(err, guest) {
    const was = route();
    const keep = !user && keepChoice;
    endSession();
    keepChoice = keep;
    signInError = err;
    // A session that ran out comes back to the page it was on.
    if (!['/', '/signin', '/shared', '/terms', '/guide', '/about'].includes(was)) wanted = was;
    const to = guest ? '/shared' : '/signin';
    if (route() !== to) location.hash = '#' + to;
    else render();
  }
  async function startSession(u, fresh) {
    const a = A.create(u);
    if (!fresh) {
      // The first page's read goes out with the check of the saved sign-in, not after it.
      if (!u.guest) readFirst(a, u);
      try {
        const me = await a.me();
        u.reviewer = !!me.reviewer;
        u.name = me.name || u.name;
        u.profile = me.profile || null;
        u.approver = !!me.approver;
        u.level = me.level || 1;
      } catch (err) {
        // Whatever the first read brings is dropped with this sign-in.
        if (a.forget) a.forget();
        serviceFirst = null;
        clearSession();
        if (err.key === 'e_signed_out') { user = null; api = null; render(); return; }
        showSignInError(err, u.guest);
        return;
      }
    }
    user = u;
    api = a;
    // The details form comes first: nothing read before it is kept.
    if (needsDetails() && a.forget) a.forget();
    saveSession(user);
    takeWriting();
    if (fresh) {
      moved = true;
      say(t('signed_in_say'));
      const h = route();
      let to = h;
      const w = takeWanted(!!user.guest);
      if (user.guest) to = w || '/shared';
      else if (w) to = w;
      else if (['/terms', '/about', '/guide', '/shared', '/signin'].includes(h) || h.startsWith('/shared/')) to = '/';
      if (to !== h) location.hash = '#' + to;
      else render();
      return;
    }
    render();
  }
  function startDemo() {
    startSession({ email: 'demo.user' + DOMAIN, name: 'Demo user', reviewer: true, demo: true, remember: keepChoice, profile: undefined }, false);
  }

  // ---------- one sign-in for the open tabs ----------

  // A sign-in not kept on this device stays with the tab, so a shared computer forgets it once every tab of the site
  // is closed. While a tab is signed in, a tab opened after it (a link in an email, say) asks it for the sign-in over
  // a BroadcastChannel, which only this site's pages in the same browser can hear, and opens signed in too. Signing
  // out in one tab ends that sign-in in every tab that holds it.
  const tabs = (() => {
    let ch = null;
    try { if (typeof BroadcastChannel === 'function') ch = new BroadcastChannel('countcore-takeoff-tabs'); } catch (e) { ch = null; }
    const who = (u) => (u ? { session: u.session || '', email: u.email || '', guest: !!u.guest, demo: !!u.demo } : null);
    const same = (a, b) => !!a && !!b && (a.session || '') === (b.session || '') && (a.email || '') === (b.email || '') &&
      !!a.guest === !!b.guest && !!a.demo === !!b.demo;
    // A sign-in worth handing over or taking: a demo one only in the demo, a real one only while it has time left.
    const good = (u) => !!u && typeof u === 'object' && !!u.email &&
      (u.demo ? isDemo() : !isDemo() && !!u.session && u.exp * 1000 > Date.now() + 60000);
    // This tab's sign-in as it saved it, while the tab is signed in with it.
    function held() {
      if (!user) return null;
      for (const name of ['sessionStorage', 'localStorage']) {
        try {
          const u = JSON.parse(window[name].getItem(SESSION_KEY) || 'null');
          if (good(u) && same(u, user)) return u;
        } catch (e) { /* storage blocked */ }
      }
      return null;
    }
    let asking = null;
    if (ch) {
      ch.onmessage = (e) => {
        const m = e.data || {};
        if (m.t === 'ask') {
          const u = held();
          if (u) ch.postMessage({ t: 'have', id: m.id, u });
        } else if (m.t === 'have') {
          if (asking && m.id === asking.id) asking.take(m.u);
        } else if (m.t === 'out') {
          if (user && same(m.u, who(user))) signOutHere();
        }
      };
    }
    return {
      // Asks the open tabs for their sign-in. done(u) is called with the first one that answers within waitMs, or with
      // null. One that answers later is still taken while this tab is signed out and nobody has clicked or typed in it.
      ask(done, waitMs) {
        if (!ch) { done(null); return; }
        let answered = false;
        let touched = false;
        const touch = () => { touched = true; };
        const stop = () => {
          asking = null;
          document.removeEventListener('pointerdown', touch, true);
          document.removeEventListener('keydown', touch, true);
        };
        document.addEventListener('pointerdown', touch, true);
        document.addEventListener('keydown', touch, true);
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
        const timer = setTimeout(() => { if (!answered) { answered = true; done(null); } }, waitMs);
        const late = setTimeout(stop, 10000);
        asking = {
          id,
          take(u) {
            if (!good(u)) return;
            clearTimeout(late);
            stop();
            if (!answered) { answered = true; clearTimeout(timer); done(u); return; }
            if (!user && !api && !touched && !msPending) done(u);
          }
        };
        ch.postMessage({ t: 'ask', id });
      },
      // Tells the other tabs this sign-in has ended.
      out(u) {
        if (ch && u) ch.postMessage({ t: 'out', u: who(u) });
      }
    };
  })();

  // ---------- Microsoft sign-in for staff ----------

  // Set while the code from Microsoft is on its way to the backend, so the home page says so in place of the button.
  let msPending = false;

  // The four squares of the Microsoft logo, in Microsoft's colours and layout.
  function microsoftLogo() {
    return svgEl('svg', { class: 'ms-logo', viewBox: '0 0 21 21', width: 21, height: 21, 'aria-hidden': 'true', focusable: 'false' },
      svgEl('rect', { x: 1, y: 1, width: 9, height: 9, fill: '#F25022' }),
      svgEl('rect', { x: 11, y: 1, width: 9, height: 9, fill: '#7FBA00' }),
      svgEl('rect', { x: 1, y: 11, width: 9, height: 9, fill: '#00A4EF' }),
      svgEl('rect', { x: 11, y: 11, width: 9, height: 9, fill: '#FFB900' }));
  }

  // "Sign in with Microsoft" as Microsoft's sign-in button guidance draws it: the logo and the words on white
  // with a grey edge in the light theme, on dark grey in the dark theme. In the demo, the plain demo button.
  function microsoftButton() {
    if (isDemo()) return el('div', { class: 'gsi' }, el('button', { type: 'button', class: 'btn btn-big', text: t('demo_open'), onclick: startDemo }));
    if (msPending) return el('div', { class: 'gsi' }, el('p', { class: 'ms-wait', role: 'status', text: t('ms_signing_in') }));
    // Without the Microsoft app's IDs there is no button to show.
    if (!cfg.microsoftClientId || !cfg.microsoftTenantId) return null;
    const msg = el('div');
    const btn = el('button', { type: 'button', class: 'ms-btn', onclick: async () => {
      msg.replaceChildren();
      btn.disabled = true;
      try {
        location.assign(await A.microsoftStart({ remember: keepChoice, route: route() }));
      } catch (err) {
        msg.replaceChildren(errorBox(err));
        btn.disabled = false;
      }
    } }, microsoftLogo(), el('span', { text: t('ms_sign_in') }));
    return el('div', null, el('div', { class: 'gsi' }, btn), msg);
  }
  // Coming back from Microsoft's page with the browser's Back button can show this page from the cache as it was left.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) document.querySelectorAll('.ms-btn').forEach((b) => { b.disabled = false; });
  });

  // Back from Microsoft. The address has already lost its query; the code goes to the backend once.
  async function finishMicrosoft(back) {
    keepChoice = back.remember;
    if (back.error) { showSignInError(back.error, false); return; }
    msPending = true;
    render();
    try {
      const s = await back.signIn();
      msPending = false;
      startSession(Object.assign(s, { remember: back.remember }), true);
    } catch (err) {
      msPending = false;
      showSignInError(err, false);
    }
  }

  // ---------- Google sign-in for people outside the company ----------

  // Optional, on Files shared with you only, while config.js has a Google client ID.
  let gsiPromise = null;
  let gsiReady = false;
  // Google's buttons on the page, drawn again when the theme changes.
  const gsiSlots = new Set();
  function loadGsi() {
    if (!gsiPromise) {
      gsiPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.onload = resolve;
        s.onerror = reject;
        document.head.append(s);
      });
    }
    return gsiPromise;
  }
  // Any Google account is signed in as someone outside the company, and the backend refuses it unless
  // something is shared with it. An account in a company Google Workspace still goes the staff route.
  async function onGoogleSignIn(resp) {
    const onShared = route().startsWith('/shared');
    let claims;
    try { claims = decodeJwt(resp.credential); } catch (e) { showSignInError(new Error(t('gsi_unreadable')), onShared); return; }
    const staff = claims.hd === cfg.allowedDomain || A.companyEmail(claims.email);
    try {
      const s = staff ? await A.signIn(resp.credential, keepChoice) : await A.guestGoogle(resp.credential, keepChoice);
      startSession(Object.assign(s, { remember: keepChoice }), true);
    } catch (err) {
      showSignInError(err, onShared);
    }
  }
  function setUpGsi() {
    if (gsiReady) return;
    google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: onGoogleSignIn });
    gsiReady = true;
  }
  // Google draws its own button in the site's language. Its white outline style stands out on the graphite
  // page and its filled black style on the light one.
  function paintGsi(slot) {
    slot.replaceChildren();
    google.accounts.id.renderButton(slot, {
      type: 'standard', theme: currentTheme() === 'dark' ? 'outline' : 'filled_black', size: 'large',
      text: 'signin_with', shape: 'rectangular', width: 280, locale: L.lang === 'ar' ? 'ar' : 'en'
    });
  }
  function repaintGsi() {
    for (const slot of gsiSlots) {
      if (slot.isConnected && window.google && google.accounts && google.accounts.id) paintGsi(slot);
      else gsiSlots.delete(slot);
    }
  }
  function mountGsi(slot, msg) {
    loadGsi().then(() => {
      if (!slot.isConnected) return;
      setUpGsi();
      for (const s of gsiSlots) if (!s.isConnected) gsiSlots.delete(s);
      gsiSlots.add(slot);
      paintGsi(slot);
    }).catch(() => msg.append(errorBox(new Error(t('gsi_failed')))));
  }

  // Google's button when it is set up, nothing otherwise. The demo has its plain button that signs in as
  // the example partner.
  function googleButton(onDemo) {
    if (isDemo()) return el('div', { class: 'gsi' }, el('button', { type: 'button', class: 'btn btn-big', text: t('demo_open'), onclick: onDemo }));
    if (!guestGoogleOn()) return null;
    const slot = el('div', { class: 'gsi' });
    const msg = el('div');
    mountGsi(slot, msg);
    return el('div', null, slot, msg);
  }

  function keepBox(days) {
    const box = el('input', { type: 'checkbox', id: 'keep-signed-in', 'aria-describedby': 'keep-signed-in-hint', onchange: () => { keepChoice = box.checked; } });
    box.checked = keepChoice;
    return el('div', { class: 'keep' },
      el('label', { class: 'check' }, box, el('span', { text: t('keep_signed_in', { days: L.days(days) }) })),
      el('p', { class: 'hint', id: 'keep-signed-in-hint', text: t('keep_hint') }));
  }

  // Until real sign-in is set up, the way in for staff is the demo, and the buttons say so.
  const entryLabel = () => (isDemo() ? t('demo_access', { company: cfg.company }) : t('sign_in'));
  function signInButton() {
    return el('button', { type: 'button', class: 'nav-signin', text: entryLabel(), onclick: () => { location.hash = '#/signin'; } });
  }

  // Staff on the Invited tab can also ask for a code by email, when the site allows it. Never in the demo.
  const staffCodeOn = () => !isDemo() && !!cfg.staffCodeSignIn;
  // Open sign-in: the same code form takes any email address, and the backend makes an account with the code.
  const openSignInOn = () => staffCodeOn() && !!cfg.openSignIn;
  // An account made by open sign-in for an address outside the company.
  const outsideAccount = () => !!(user && !user.guest && user.email && !user.email.endsWith(DOMAIN));
  const microsoftOn = () => !!(cfg.microsoftClientId && cfg.microsoftTenantId);

  function signInBlock(beside) {
    const box = el('div', { class: 'signin', id: 'signin' });
    if (signInError) { box.append(errorBox(signInError)); signInError = null; }
    const ms = microsoftButton();
    box.append(el('div', { class: 'cta-row' }, ms, beside || null));
    // While the Microsoft sign-in finishes, the code form stays away.
    if (staffCodeOn() && !msPending) {
      const step = el('div', { class: 'code-step staff-code' });
      if (ms) box.append(el('p', { class: 'guest-or', text: t('g_or') }));
      box.append(step);
      const open = openSignInOn();
      codeFlow(step, {
        ids: ['s-email', 's-code'],
        label: t(open ? 's_email_any' : 's_email'),
        open,
        check: open ? null : (v) => (v.endsWith(DOMAIN) ? '' : t('s_not_work')),
        sent: (email) => [el('p', { class: 'ok', role: 'status' }, tn(open ? 's_code_sent_open' : 's_code_sent', { email: ltr(email) })),
          el('p', { class: 'hint', text: t('s_junk') })]
      });
    }
    if (isDemo()) box.append(el('p', { class: 'fine', text: t('demo_note') }));
    box.append(keepBox(cfg.rememberDays),
      el('p', { class: 'fine' }, tn('outsider_link', { link: el('a', { href: '#/shared', text: t('outsider_link_text') }) })));
    return box;
  }

  // Both sign-in pages sit on the drafting grid beside the example sheet from the home page, which counts
  // itself again in the background. The sheet is decoration here, so screen readers skip it.
  let signPlayed = false;
  function signScene(cls, labelId, ...content) {
    const stage = heroStage();
    stage.node.classList.add('sign-stage');
    stage.node.setAttribute('aria-hidden', 'true');
    const node = el('section', { class: 'sign-page ' + cls, 'aria-labelledby': labelId },
      el('div', { class: 'sign-panel' }, ...content), stage.node);
    return { node, play: () => { stage.play(!signPlayed); signPlayed = true; } };
  }

  // The line over the sign-in form when a staff page was asked for first, which opens once signed in: the project's
  // number for a link to a project, otherwise the page in general.
  function wantedLine() {
    if (user || !wanted || wanted.startsWith('/shared')) return null;
    const m = wanted.match(/^\/job\/([A-Za-z0-9-]+)/);
    return el('p', { class: 'lede', id: 'si-for' }, m ? tn('si_open_job', { id: ltr(m[1]) }) : t('si_open_page'));
  }
  // Whether the page shown is a sign-in page, so the bar leaves out its Sign in button.
  const signInShown = () => ['/shared', '/signin'].includes(route()) || (!user && !isDemo() && !!wanted && route() === wanted);

  function renderSignIn() {
    setTitle(t('sign_in'));
    const scene = signScene('staff-sign', 'si-h',
      el('h1', { id: 'si-h', text: t('sign_in') }),
      el('p', { class: 'lede', text: t(openSignInOn() ? (microsoftOn() ? 'open_both' : 'open_code') : staffCodeOn() ? (microsoftOn() ? 'only_domain_both' : 'only_domain_code') : 'only_domain') }),
      wantedLine(),
      signInBlock(null));
    mount(shell('signin', scene.node));
    scene.play();
  }

  // ---------- layout ----------

  function shell(active, ...content) {
    const bare = needsDetails();
    let links;
    if (!user) links = null;
    else if (user.guest) links = [['#/shared', t('nav_shared'), 'shared']];
    else if (bare) links = [];
    else {
      links = [
        ['#/', t('nav_projects'), 'projects'],
        user.reviewer ? ['#/check', t('nav_check'), 'check'] : null,
        ['#/records', t('nav_records'), 'records'],
        ['#/products', t('nav_products'), 'products'],
        user.approver ? ['#/people', t('nav_people'), 'people'] : null,
        ['#/guide', t('nav_guide'), 'guide']
      ].filter(Boolean);
    }
    let right;
    if (!user) right = [toggles(), signInShown() ? null : signInButton()];
    else {
      right = [toggles(),
        user.guest ? el('span', { class: 'who-name', dir: 'ltr', text: user.email })
          : bare ? null : el('a', { class: 'who-name', href: '#/profile', dir: 'auto', 'aria-current': active === 'profile' ? 'page' : null, title: user.email, text: displayName() }),
        el('button', { class: 'link', type: 'button', onclick: signOutPressed, text: t('sign_out') })];
    }

    const brandTo = user ? (user.guest ? '#/shared' : '#/about') : '#/';
    const note = flash;
    flash = null;
    requestAnimationFrame(fitNav);
    return el('div', { class: 'page' },
      el('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); const m = document.getElementById('main'); if (m) m.focus(); }, text: t('skip') }),
      el('div', { class: 'progress', 'aria-hidden': 'true' }),
      el('header', { class: 'top' },
        el('div', { class: 'top-in' },
          // The name always leads to the home page, also once signed in; the projects are one link away in the
          // bar. People outside the company have only their shared list, so it leads there.
          el('div', { class: 'brand' },
            el('a', { class: 'brand-app', href: brandTo, onclick: (e) => {
              // Already there: back to the top of the page instead of nothing happening.
              if (route() === brandTo.slice(1)) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); }
            } }, wordmark()),
            user && isDemo() ? el('span', { class: 'brand-demo', text: t('demo_tag') }) : null),
          // Before sign-in the links jump to the home page's sections; the guide and terms are in the footer.
          !links ? el('nav', { class: 'nav nav-jump', 'aria-label': t('nav_main') },
            JUMPS.map(([id, key]) => el('a', { href: '#/', 'data-jump': id, onclick: (e) => { e.preventDefault(); jumpTo(id); }, text: t(key) })))
            : links.length ? el('nav', { class: 'nav', 'aria-label': t('nav_main') },
              links.map(([href, label, key]) => el('a', { href, class: key === active ? 'on' : null, 'aria-current': key === active ? 'page' : null, text: label }))) : null,
          el('div', { class: 'who' }, right),
          // The company logo shows only while a member of staff is signed in with their own account, at the far
          // end of the bar, apart from the application name. Signed-out pages, the demo and people outside the
          // company see the app alone.
          staffSignedIn() ? companyLogo('brand-co') : null)),
      user && isDemo() ? el('div', { class: 'demo' }, el('div', { class: 'demo-in' },
        el('p', { text: t('demo_banner') }),
        bare || user.guest ? null : el('button', { class: 'link', type: 'button', text: t('demo_reset'), onclick: () => { api.reset(); productCache = null; priceBatches = null; render(); say(t('demo_was_reset')); } }))) : null,
      user && !user.guest && !bare ? serviceLine() : null,
      el('main', { id: 'main', class: 'main', tabindex: '-1' }, note, content),
      footer(bare));
  }

  // The home page's sections that the links before sign-in jump to, by heading id.
  const JUMPS = [['how-h', 'nav_how'], ['sys-h', 'nav_systems'], ['acc-h', 'nav_accuracy'], ['files-h', 'nav_security']];
  let pendingJump = null;
  function jumpTo(id) {
    const head = document.getElementById(id);
    if (!head) { pendingJump = id; location.hash = '#/'; return; }
    head.closest('section').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    head.setAttribute('tabindex', '-1');
    head.focus({ preventScroll: true });
  }

  // The links move to a row of their own when they do not fit beside the name and buttons. How many fit
  // depends on the language and on how many links the person has, so it is measured, before the page paints.
  // The sticky bar's height, kept in --top-h so the page scrolls a focused control clear of it.
  const topWatch = window.ResizeObserver ? new ResizeObserver((list) => {
    const h = list[0] && list[0].target.offsetHeight;
    if (h) document.documentElement.style.setProperty('--top-h', h + 'px');
  }) : null;
  function fitNav() {
    const bar = document.querySelector('.top-in');
    const top = bar && bar.closest('.top');
    if (topWatch && top) { topWatch.disconnect(); topWatch.observe(top); }
    const nav = bar && bar.querySelector('.nav');
    if (!nav) return;
    if (!nav.dataset.watch) {
      nav.dataset.watch = '1';
      nav.addEventListener('focusin', (e) => { if (e.target.scrollIntoView) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    }
    bar.classList.remove('nav-row');
    bar.classList.toggle('nav-row', nav.scrollWidth > nav.clientWidth + 1);
    // On a phone the links scroll sideways; the current page's link is brought into view.
    const on = nav.querySelector('.on');
    if (!on) return;
    const box = nav.getBoundingClientRect();
    const link = on.getBoundingClientRect();
    if (link.left < box.left) nav.scrollLeft -= box.left - link.left + 16;
    else if (link.right > box.right) nav.scrollLeft += link.right - box.right + 16;
  }

  // The takeoff PC checks in with the backend. When it has been away too long, staff pages say so in one line.
  // The answer is kept for five minutes so moving between pages does not ask again.
  function serviceLine() {
    if (!api || !api.serviceStatus) return null;
    const slot = el('div');
    withService((w) => {
      // Off: no word from the PC for a few minutes (workerOffMinutes), so new projects and counts wait for it. A
      // backend from before that setting never says off, and the older lines show as before. Paused: the PC has been
      // silent for a while and a project waits to be collected, before it counts as away.
      slot.replaceChildren(w && (w.off || w.stale || w.paused) ? el('div', { class: 'svc', role: 'status' }, el('p', { class: 'svc-in' },
        w.paused ? el('strong', { class: 'svc-paused', text: t('svc_paused') }) : null, w.paused ? ' ' : null,
        w.off ? (w.seenOn ? t('svc_off', { when: fmtTime(w.seenOn) }) : t('svc_off_never')) + ' ' + t('pc_off_ask')
          : w.seenOn ? t('svc_away', { when: fmtTime(w.seenOn) }) : t('svc_never'))) : '');
    });
    return slot;
  }

  // The takeoff PC's state, for paint: at once from the answer kept, or when the one asked for comes. Only signed-in
  // staff ask; the lines that need it on one page share one request.
  function withService(paint) {
    if (!api || !api.serviceStatus || !user || user.guest) return;
    if (service && Date.now() - service.at < 5 * 60000) { paint(service.worker); return; }
    if (!servicePending) {
      const mine = api;
      // The first answer may be on its way already, asked for with the check of the saved sign-in.
      const early = serviceFirst && serviceFirst.mine === mine ? serviceFirst.p : null;
      serviceFirst = null;
      servicePending = (early ? early.catch(() => mine.serviceStatus()) : mine.serviceStatus())
        .then((r) => { if (api === mine) service = { at: Date.now(), worker: r.worker }; })
        .catch(() => { if (api === mine) service = { at: Date.now(), worker: null }; })
        .then(() => { servicePending = null; });
    }
    servicePending.then(() => paint(service && service.worker));
  }

  // A line that shows only while the takeoff PC is off, made of the sentences named by keys.
  function pcOffLine(tag, cls, keys) {
    const line = el(tag, { class: cls, hidden: true });
    withService((w) => {
      if (!w || !w.off) return;
      line.textContent = keys.map((k) => t(k)).join(' ');
      line.hidden = false;
    });
    return line;
  }

  function footer(bare) {
    const staff = user && !user.guest && !bare;
    return el('footer', { class: 'foot' }, el('div', { class: 'foot-in' },
      staffSignedIn() ? companyLogo('foot-logo') : null,
      // The company is named only to people who are signed in.
      user ? el('p', { class: 'foot-for' }, tn('foot_for', { provider: cfg.provider, company: cfg.company })) : null,
      el('p', { class: 'foot-links' },
        user && user.guest ? null : el('a', { href: user ? '#/about' : '#/', text: t('nav_about') }),
        user && user.guest ? null : el('a', { href: '#/guide', text: t('nav_guide') }),
        el('a', { href: '#/terms', text: t('nav_terms') }),
        staff ? el('a', { href: '#/profile', text: t('nav_profile') }) : null)));
  }

  // ---------- home page ----------

  // The example sheet: a floor plan on paper, tilted like a drawing on a desk, where each device is circled
  // and numbered the way the completed drawings come back, with the count beside it.
  function heroStage() {
    const syms = [
      ['data', 60, 80], ['data', 160, 200], ['ap', 110, 140], ['data', 200, 70], ['cam', 255, 70], ['data', 310, 200],
      ['data', 350, 200], ['ap', 400, 140], ['data', 450, 70], ['data', 590, 90], ['cam', 590, 205, true], ['data', 500, 200],
      ['cam', 62, 255], ['ap', 320, 255],
      ['data', 60, 450], ['data', 180, 300], ['ap', 120, 380], ['data', 222, 450], ['cam', 292, 450], ['data', 360, 300],
      ['data', 440, 450], ['ap', 440, 370], ['data', 590, 300], ['data', 522, 450], ['cam', 590, 450, true]
    ].sort((a, b) => a[1] - b[1] || a[2] - b[2]);

    function symbol(kind, x, y, flip) {
      if (kind === 'data') return svgEl('path', { class: 'p-sym', d: `M${x - 8} ${y - 6}H${x + 8}L${x} ${y + 7}Z` });
      if (kind === 'ap') {
        return svgEl('g', { class: 'p-ap' },
          svgEl('circle', { cx: x, cy: y, r: 9.5 }),
          svgEl('text', { x, y: y + 3, 'text-anchor': 'middle' }, 'AP'));
      }
      return svgEl('g', { class: 'p-sym', transform: flip ? `translate(${2 * x} 0) scale(-1 1)` : null },
        svgEl('rect', { x: x - 9, y: y - 5, width: 12, height: 10 }),
        svgEl('path', { d: `M${x + 3} ${y - 2}L${x + 10} ${y - 6}V${y + 6}L${x + 3} ${y + 2}Z` }));
    }

    const counter = { data: 0, ap: 0, cam: 0 };
    const marks = syms.map(([kind, x, y]) => {
      const n = ++counter[kind];
      const tx = x > 560 ? x - 34 : x + 14;
      const ty = y - 26;
      const g = svgEl('g', { class: 'p-mark' },
        svgEl('circle', { class: 'p-ring', cx: x, cy: y, r: 17 }),
        svgEl('rect', { class: 'p-tag', x: tx, y: ty, width: 20, height: 14 }),
        svgEl('text', { class: 'p-num', x: tx + 10, y: ty + 10.5, 'text-anchor': 'middle' }, String(n)));
      return { kind, g };
    });

    const ticks = [40, 180, 330, 470, 610].map((x) => `M${x} 28V40`).join('');
    const svg = svgEl('svg', { class: 'plan', viewBox: '0 0 800 520', role: 'img', 'aria-label': t('h_plan_label') },
      svgEl('rect', { class: 'p-paper', x: 0, y: 0, width: 800, height: 520 }),
      svgEl('rect', { class: 'p-frame', x: 16, y: 16, width: 768, height: 488 }),
      svgEl('path', { class: 'p-thin', d: `M40 34H610${ticks}M630 16V504M630 380H784M630 420H784M630 460H784M700 420V460M642 480H770M642 492H738` }),
      svgEl('text', { class: 'p-tb', x: 642, y: 405 }, t('h_sheet')),
      svgEl('text', { class: 'p-tb', x: 642, y: 446 }, 'E-101'),
      svgEl('text', { class: 'p-tb', x: 712, y: 446 }, '1:100'),
      svgEl('g', { class: 'p-wall' },
        svgEl('rect', { x: 40, y: 50, width: 570, height: 420 }),
        svgEl('path', { d: 'M180 50V230M330 50V230M470 50V230M200 280V470M380 280V470M500 280V470' +
          'M40 230H90M130 230H230M270 230H380M420 230H520M560 230H610M40 280H100M140 280H270M310 280H420M460 280H530M570 280H610' })),
      svgEl('path', { class: 'p-door', d: 'M90 230V194A36 36 0 0 1 126 230M230 230V194A36 36 0 0 1 266 230M380 230V194A36 36 0 0 1 416 230M520 230V194A36 36 0 0 1 556 230' +
        'M100 280V316A36 36 0 0 0 136 280M270 280V316A36 36 0 0 0 306 280M420 280V316A36 36 0 0 0 456 280M530 280V316A36 36 0 0 0 566 280' }),
      syms.map(([kind, x, y, flip]) => symbol(kind, x, y, flip)),
      marks.map((m) => m.g));

    const qty = {};
    const rows = [['data', 'h_sym_data'], ['ap', 'h_sym_ap'], ['cam', 'h_sym_cam']].map(([k, label]) => {
      qty[k] = el('td', { class: 'qty', text: '0' });
      return el('tr', null,
        el('td', { class: 'sym-cell' }, svgEl('svg', { class: 'legend-sym', viewBox: '0 0 24 20', 'aria-hidden': 'true' }, symbol(k, k === 'cam' ? 11 : 12, 10))),
        el('th', { scope: 'row', text: t(label) }),
        qty[k]);
    });
    const total = el('span', { class: 'sheet-total' });

    const node = el('figure', { class: 'hero-stage' },
      el('div', { class: 'stage-tilt' },
        el('div', { class: 'stage-grid', 'aria-hidden': 'true' }),
        el('div', { class: 'sheet3d', dir: 'ltr' }, svg)),
      el('div', { class: 'readout' },
        el('div', { class: 'sheet-strip' }, el('span', { text: t('h_sched') }), total),
        el('table', { class: 'sched' },
          el('caption', { class: 'sr-only', text: t('h_sched') }),
          el('thead', { class: 'sr-only' }, el('tr', null, el('td'), el('th', { scope: 'col', text: t('h_item') }), el('th', { scope: 'col', class: 'qty', text: t('h_qty') }))),
          el('tbody', null, rows))),
      el('figcaption', { class: 'sr-only', text: t('h_plan_note') }));

    function play(animate) {
      const seen = { data: 0, ap: 0, cam: 0 };
      let shown = 0;
      const step = () => {
        const m = marks[shown++];
        m.g.classList.add('on');
        qty[m.kind].textContent = String(++seen[m.kind]);
        total.textContent = t('h_counted', { n: shown });
      };
      total.textContent = t('h_counted', { n: 0 });
      if (!animate || reduceMotion()) { node.classList.add('settled'); while (shown < marks.length) step(); return; }
      requestAnimationFrame(() => requestAnimationFrame(() => node.classList.add('settled')));
      marks.forEach((m, i) => setTimeout(() => { if (node.isConnected && shown < marks.length) step(); }, 1000 + i * 85));
    }
    return { node, play };
  }

  // A small drawing for each of the five steps. Each plays its part when its step comes up (motion.js runs
  // them in turn) and rests in its finished state otherwise, so it reads the same with motion turned off.
  function stepPicture(i) {
    const s = (name, attrs, ...kids) => svgEl(name, attrs, ...kids);
    // When each part starts, set below through the style object, which the page's security policy allows.
    const d = (sec) => ({ 'data-d': sec });
    const sheet = (x, y, w, h) => s('rect', { class: 'v-paper', x, y, width: w, height: h });
    const tri = (x, y) => s('path', { class: 'v-sym', d: `M${x - 6} ${y - 4.5}H${x + 6}L${x} ${y + 5}Z` });
    const ring = (x, y, sec) => s('circle', Object.assign({ class: 'v-ring v-draw', cx: x, cy: y, r: 11, pathLength: 1 }, d(sec)));
    const plan = () => [sheet(10, 10, 200, 120),
      s('path', { class: 'v-wall', d: 'M22 22H198V118H22ZM110 22V66M22 66H88M132 66H198' })];
    const pts = [[46, 44], [84, 44], [150, 44], [60, 94], [112, 96], [168, 94]];
    let kids;
    if (i === 0) {
      // Start: the drawings go into one zip, the team is added, and it is sent.
      const person = (x, sec) => s('g', Object.assign({ class: 'v-pop v-person' }, d(sec)),
        s('circle', { cx: x, cy: 40, r: 7 }), s('path', { d: `M${x - 12} 66A12 12 0 0 1 ${x + 12} 66Z` }));
      kids = [
        s('g', Object.assign({ class: 'v-drop' }, d(0)), sheet(38, 36, 70, 88)),
        s('g', Object.assign({ class: 'v-drop' }, d(0.15)), sheet(28, 26, 70, 88)),
        s('g', Object.assign({ class: 'v-drop' }, d(0.3)), sheet(18, 16, 70, 88),
          s('path', { class: 'v-thin', d: 'M28 32H76M28 42H66M28 52H72M28 62H60' }),
          s('rect', { class: 'v-tag', x: 28, y: 80, width: 32, height: 17, rx: 2 }),
          s('text', { class: 'v-tag-t', x: 44, y: 92.5, 'text-anchor': 'middle' }, 'ZIP')),
        person(138, 0.6), person(166, 0.75), person(194, 0.9),
        s('path', Object.assign({ class: 'v-arrow v-draw', d: 'M112 104H204M195 96L204 104L195 112', pathLength: 1 }, d(1.2)))];
    } else if (i === 1) {
      // Count: each symbol is circled in turn; one that is not in the legend gets a question.
      kids = [...plan(), ...pts.slice(0, 5).map(([x, y]) => tri(x, y)),
        s('path', { class: 'v-sym', d: 'M168 87L175 94L168 101L161 94Z' }),
        ...pts.slice(0, 5).map(([x, y], k) => ring(x, y, 0.2 + k * 0.22)),
        s('g', Object.assign({ class: 'v-pop' }, d(1.5)),
          s('circle', { class: 'v-ask-ring', cx: 168, cy: 94, r: 11 }),
          s('rect', { class: 'v-ask', x: 178, y: 72, width: 17, height: 17, rx: 2 }),
          s('text', { class: 'v-ask-t', x: 186.5, y: 85, 'text-anchor': 'middle' }, '?'))];
    } else if (i === 2) {
      // Check: the reviewer goes over the circled sheet, ticks it and it becomes V1.
      kids = [...plan(), ...pts.map(([x, y]) => tri(x, y)),
        ...pts.map(([x, y]) => s('circle', { class: 'v-ring', cx: x, cy: y, r: 11 })),
        s('path', Object.assign({ class: 'v-tick v-draw', d: 'M68 74L96 100L150 38', pathLength: 1 }, d(0.3))),
        s('g', Object.assign({ class: 'v-pop' }, d(1.1)),
          s('rect', { class: 'v-tag', x: 152, y: 96, width: 40, height: 24, rx: 2 }),
          s('text', { class: 'v-tag-t v-tag-big', x: 172, y: 113, 'text-anchor': 'middle' }, 'V1'))];
    } else if (i === 3) {
      // Use: the BOQ fills in line by line, and everything comes down as one zip.
      const rows = [40, 54, 68, 82, 96, 110];
      kids = [sheet(10, 10, 148, 120), s('rect', { class: 'v-head', x: 18, y: 18, width: 132, height: 12 }),
        ...rows.map((y, k) => s('g', Object.assign({ class: 'v-grow' }, d(0.15 + k * 0.14)),
          s('path', { class: 'v-cell', d: `M24 ${y}H${92 + (k * 17) % 22}` }),
          s('path', { class: 'v-qty', d: `M126 ${y}H${144 - (k % 3) * 4}` }))),
        s('path', { class: 'v-tray', d: 'M172 108V122H208V108' }),
        s('g', Object.assign({ class: 'v-dl' }, d(1.1)),
          s('path', { class: 'v-arrow', d: 'M190 62V110M180 100L190 110L200 100' }))];
    } else {
      // Confirm: receipt is confirmed, the files go after the set days, and one line stays on record.
      kids = [
        s('rect', Object.assign({ class: 'v-btn v-press', x: 14, y: 46, width: 84, height: 40, rx: 5 }, d(0.2))),
        s('path', Object.assign({ class: 'v-ok v-draw', d: 'M42 66L52 76L72 56', pathLength: 1 }, d(0.5))),
        s('g', Object.assign({ class: 'v-gone' }, d(1.3)), sheet(126, 14, 46, 58), sheet(146, 26, 46, 58)),
        s('g', Object.assign({ class: 'v-pop' }, d(1.9)),
          s('rect', { class: 'v-rec', x: 124, y: 100, width: 80, height: 18, rx: 2 }),
          s('path', { class: 'v-rec-line', d: 'M132 109H178' }))];
    }
    const svg = s('svg', { class: 'vig', viewBox: '0 0 220 140', 'aria-hidden': 'true', focusable: 'false' }, ...kids);
    svg.querySelectorAll('[data-d]').forEach((n) => n.style.setProperty('--d', n.getAttribute('data-d') + 's'));
    return svg;
  }

  function renderHome() {
    setTitle(user ? t('nav_about') : '');
    const days = L.days(cfg.deleteAfterDays);
    const days30 = L.days(cfg.unconfirmedDeleteDays);
    const stage = heroStage();
    const seeHow = el('a', { class: 'see-how', href: '#/', onclick: (e) => { e.preventDefault(); jumpTo('how-h'); }, text: t('h_see_how') });
    // Each section: the heading on one side, what it says on the other.
    const block = (id, title, cls, ...body) => el('section', { class: 'home-block' + (cls ? ' ' + cls : ''), 'aria-labelledby': id },
      el('h2', { id }, ...[].concat(title)), el('div', { class: 'hb-body' }, ...body));
    mount(shell('about',
      el('section', { class: homePlayed ? 'hero' : 'hero intro', 'aria-labelledby': 'h-title' },
        el('div', { class: 'hero-copy' },
          el('h1', { id: 'h-title', class: 'hero-title', text: t('h_title') }),
          svgEl('svg', { class: 'hero-stroke', viewBox: '0 0 240 14', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
            svgEl('path', { d: 'M3 9C62 4.5 140 3.5 237 7' })),
          el('p', { class: 'hero-lede', text: t('h_lede') }),
          el('div', { class: 'hero-go cta-row' }, user ? el('a', { class: 'btn btn-big', href: '#/', text: t('h_go_projects') })
            : el('a', { class: 'btn btn-big', href: '#/signin', text: entryLabel() }), seeHow)),
        stage.node),

      block('out-h', t('h_out_title'), null,
        el('p', { class: 'lead', text: t('h_zip') }),
        el('table', { class: 'register outs' },
          el('thead', null, el('tr', null, ['h_out_file', 'h_out_format', 'h_out_what'].map((h) => el('th', { scope: 'col', text: t(h) })))),
          el('tbody', null, L.get('h_outs').map(([name, format, what]) => el('tr', null,
            el('th', { scope: 'row', 'data-label': t('h_out_file'), text: name }),
            el('td', { 'data-label': t('h_out_format') }, el('span', { class: 'fmt', dir: 'ltr', text: format })),
            el('td', { 'data-label': t('h_out_what'), text: what }))))),
        el('p', { class: 'after', text: t('h_out_after') })),

      block('how-h', t('h_how_title'), 'how',
        el('p', { class: 'lead', text: t('h_start') }),
        el('div', { class: 'steps-wrap' },
          el('span', { class: 'runner', 'aria-hidden': 'true' }),
          el('ol', { class: 'steps' }, L.get('h_steps').map(([title, text], i) => el('li', null,
            stepPicture(i),
            el('span', { class: 'step-no', 'aria-hidden': 'true', text: String(i + 1) }),
            el('h3', { text: title }),
            el('p', { text: L.fill(text, { days, days30 }) }))))),
        el('p', { class: 'after steps-after' },
          el('a', { href: '#/guide', text: t('h_guide_link') }))),

      block('sys-h', t('h_sys_title'), null,
        el('ul', { class: 'systems' }, cfg.scopes.map((s) => el('li', { text: L.scope(s) }))),
        el('p', { class: 'after', text: t('h_sys_note') })),

      block('acc-h', t('h_acc_title'), 'trust',
        el('p', { class: 'lead', text: t('h_acc_body') }),
        el('p', { text: t('h_acc_body2') })),

      block('next-h', [el('span', { text: t('h_next_title') }), el('span', { class: 'planned', text: t('h_next_tag') })], 'next',
        el('p', { class: 'lead', text: t('h_next_body') }),
        el('p', { text: t('h_next_body2') })),

      block('files-h', t('h_files_title'), 'home-files',
        el('p', { class: 'lead', text: t('h_files_body', { provider: cfg.provider }) }),
        el('p', { text: t('h_files_body2', { days, days30 }) }),
        el('p', null, el('a', { href: '#/terms', text: t('h_terms_link') })))));
    stage.play(!homePlayed);
    homePlayed = true;
  }

  // ---------- terms, rules and the guide ----------

  function textParams() {
    return {
      // Signed-out readers of the terms and the guide see no company name or address.
      app: cfg.appName, provider: cfg.provider, company: user ? cfg.company : t('co_generic'), Company: user ? cfg.company : t('co_generic_start'),
      acct: user ? t('acct_domain', { d: DOMAIN }) : t('acct_company'), d: DOMAIN, days: L.days(cfg.deleteAfterDays), days30: L.days(cfg.unconfirmedDeleteDays),
      max: L.days(cfg.shareMaxDays), remember: L.days(cfg.rememberDays), guest_how: guestHow()
    };
  }
  // How people outside the company sign in, as the terms, the guide and the sharing hints put it.
  const guestHow = () => t(guestGoogleOn() ? 'guest_how_google' : 'guest_how_code');

  function renderTerms() {
    setTitle(t('terms_title'));
    const params = textParams();
    mount(shell('terms', el('article', { class: 'terms', 'aria-labelledby': 'terms-h' },
      el('h1', { id: 'terms-h', text: t('terms_title') }),
      el('p', { class: 'terms-date', text: t('terms_updated', { date: fmtDay(cfg.termsVersion) }) }),
      el('p', { class: 'terms-intro' }, tn('terms_intro', params)),
      el('ol', { class: 'clauses' }, L.get('terms').map((sec) => el('li', null,
        el('h2', { text: sec.h }),
        el('ol', { class: 'subclauses' }, sec.items.map((item) => el('li', null, el('span', null, tpl(item, params)))))))))));
  }

  function renderGuide() {
    setTitle(t('gd_title'));
    const params = textParams();
    mount(shell('guide', el('article', { class: 'terms guide', 'aria-labelledby': 'gd-h' },
      el('h1', { id: 'gd-h', text: t('gd_title') }),
      el('p', { class: 'terms-intro', text: t('gd_intro') }),
      el('ol', { class: 'clauses' }, L.get('guide').map((sec) => el('li', null,
        el('h2', { text: sec.h }),
        el('ul', { class: 'guide-items' }, sec.items.map((item) => el('li', null, tpl(item, params))))))),
      user && !user.guest && !needsDetails() ? el('p', { class: 'guide-go' }, el('a', { class: 'btn', href: '#/new', text: t('pj_new') })) : null)));
  }

  // ---------- details after sign-in ----------

  const westernDigits = (s) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6F0));

  function renderDetails() {
    setTitle(t('w_title'));
    const p = user.profile || {};
    const first = !user.profile;
    const again = !first && user.profile.termsVersion !== cfg.termsVersion;
    const mustAccept = first || again;

    const name = el('input', { id: 'pf-name', autocomplete: 'name', dir: 'auto', required: true, value: p.name || user.name || '' });
    // The site's administrators, the people on the Approvers tab, may hold no position, so nobody has to approve one.
    // The top clearance holds none at all: nobody is above it to approve one, and the backend keeps it empty.
    const admin = !!user.approver;
    const top = user.level >= 5;
    // An account outside the company holds no position, so the form does not ask for one.
    const outside = outsideAccount();
    const position = el('select', { id: 'pf-position', required: !admin || null, disabled: top || null, 'aria-describedby': 'pf-position-hint' },
      el('option', { value: '', text: admin ? t('pf_position_admin') : t('pf_position_pick') }),
      [1, 2, 3, 4].filter(() => !top).map((level) => el('optgroup', { label: t('pf_level', { n: level }) },
        cfg.positions.filter((x) => x.level === level).map((x) => el('option', { value: x.id, selected: p.position === x.id, text: posName(x.id) })))));
    const dept = el('select', { id: 'pf-dept', required: true },
      el('option', { value: '', text: t('pf_dept_pick') }),
      cfg.departments.map((d) => el('option', { value: d, selected: p.dept === d, text: L.dept(d) })));
    const unit = el('select', { id: 'pf-unit' },
      el('option', { value: '', text: t('pf_unit_none') }),
      (cfg.units || []).map((u) => el('option', { value: u.id, selected: p.unit === u.id, text: unitName(u.id) })));
    const mobile = el('input', { id: 'pf-mobile', type: 'tel', autocomplete: 'tel', inputmode: 'tel', dir: 'ltr', value: p.mobile || '' });
    const office = el('input', { id: 'pf-office', autocomplete: 'off', dir: 'auto', value: p.office || '' });
    const updAll = el('input', { type: 'radio', name: 'pf-updates', value: 'all', checked: p.emailUpdates !== 'action' });
    const updAct = el('input', { type: 'radio', name: 'pf-updates', value: 'action', checked: p.emailUpdates === 'action' });
    const accept = el('input', { type: 'checkbox', id: 'pf-accept' });
    const msg = el('div');
    const statusSlot = el('div', null, first ? null : positionStatus(user.profile));
    const saveBtn = el('button', { class: 'btn', type: 'submit', text: first ? t('pf_save_first') : t('pf_save') });

    async function submit(e) {
      e.preventDefault();
      msg.replaceChildren();
      const phone = westernDigits(mobile.value).trim();
      const missing = [];
      const bad = [];
      if (!name.value.trim()) { missing.push(t('pf_name')); bad.push(name); }
      if (!position.value && !admin && !outside) { missing.push(t('pf_position')); bad.push(position); }
      if (!dept.value) { missing.push(t('pf_dept')); bad.push(dept); }
      const problems = [];
      if (missing.length) problems.push(t('pf_missing', { list: listJoin(missing) }));
      if (phone && !/^\+?[0-9 ]{7,20}$/.test(phone)) { problems.push(t('pf_mobile_bad')); bad.push(mobile); }
      if (mustAccept && !accept.checked) { problems.push(t('pf_must_accept')); bad.push(accept); }
      const errs = problems.length ? el('div', { class: 'error', role: 'alert' }, problems.map((x) => el('p', { text: x }))) : null;
      if (errs) msg.replaceChildren(errs);
      flagFields(e.target, bad, errs);
      if (errs) return;
      const profile = {
        name: name.value.trim(), position: outside ? '' : position.value, dept: dept.value, mobile: phone, office: office.value.trim(),
        // An account outside the company has no team; leaving it out keeps what the backend has.
        unit: outside || !(cfg.units || []).length ? undefined : unit.value,
        termsVersion: mustAccept ? cfg.termsVersion : p.termsVersion,
        acceptedOn: mustAccept ? new Date().toISOString() : p.acceptedOn,
        emailUpdates: updAct.checked ? 'action' : 'all',
        lang: L.lang
      };
      saveBtn.disabled = true;
      try {
        user.profile = await api.saveProfile(profile);
        saveSession(user);
        say(t('pf_saved'));
        if (mustAccept) {
          if (route() === '/profile') location.hash = '#/';
          else render();
          return;
        }
        msg.replaceChildren(el('p', { class: 'ok', role: 'status', text: t('pf_saved') }));
        statusSlot.replaceChildren(positionStatus(user.profile) || '');
        document.querySelectorAll('a.who-name').forEach((a) => { a.textContent = displayName(); });
        mobile.value = phone;
      } catch (err) {
        msg.replaceChildren(errorBox(err));
      } finally {
        saveBtn.disabled = false;
      }
    }

    const form = el('form', { class: 'details-form', novalidate: true, onsubmit: submit },
      el('div', { class: 'pf-grid' },
        field('pf-name', t('pf_name'), name),
        el('div', { class: 'field' },
          el('span', { class: 'label', text: t('pf_email') }),
          el('p', { class: 'pf-email' }, ltr(user.email)),
          el('p', { class: 'hint', text: t('pf_from_account') })),
        outside ? null : field('pf-position', t('pf_position'), position, top ? t('pf_position_hint_top') : admin ? t('pf_position_hint_admin') : t('pf_position_hint')),
        field('pf-dept', t('pf_dept'), dept),
        outside || !(cfg.units || []).length ? null : field('pf-unit', t('pf_unit'), unit, t('pf_unit_hint')),
        field('pf-mobile', t('pf_mobile'), mobile, t('pf_mobile_hint')),
        field('pf-office', t('pf_office'), office, t('pf_office_hint'))),
      el('fieldset', { class: 'radios' },
        el('legend', { text: t('pf_updates') }),
        el('label', { class: 'check' }, updAll, el('span', { text: t('pf_updates_all') })),
        el('label', { class: 'check' }, updAct, el('span', { text: t('pf_updates_action') })),
        el('p', { class: 'hint', text: t('pf_updates_hint') })),
      el('section', { class: 'rules', 'aria-labelledby': 'rules-h' },
        el('h2', { id: 'rules-h', text: t('pf_rules_title') }),
        el('ol', null, L.get('rules').map((r) => el('li', { text: L.fill(r, { days: L.days(cfg.deleteAfterDays), days30: L.days(cfg.unconfirmedDeleteDays) }) }))),
        mustAccept
          ? el('div', { class: 'accept' }, accept,
              el('label', { for: 'pf-accept' }, tn('pf_accept', { terms: el('a', { href: '#/terms', target: '_blank', rel: 'noopener', text: t('pf_terms_link') }) })))
          : p.acceptedOn ? el('p', { class: 'hint', text: t('pf_accepted_on', { date: fmtDate(p.acceptedOn) }) }) : null),
      el('div', { class: 'send-row' }, saveBtn),
      msg);

    const devices = mustAccept ? null : el('section', { class: 'block devices', 'aria-labelledby': 'dev-h' },
      el('h2', { id: 'dev-h', text: t('pf_devices_h') }),
      el('p', { text: t('pf_devices_body') }),
      el('p', { class: 'send-row' }, el('button', { type: 'button', class: 'btn btn-quiet', text: t('pf_sign_out_all'), onclick: signOutEverywhere })));

    mount(shell('profile', el('section', { class: 'details-page', 'aria-labelledby': 'w-h' },
      el('h1', { id: 'w-h', text: t('w_title') }),
      el('p', { class: 'lede', text: first ? t('w_intro') : again ? t('w_intro_again') : t('w_edit_intro') }),
      statusSlot,
      form, devices)));
  }

  // Where the person's position stands, in plain words. Until one is approved they work at level 1.
  function positionStatus(p) {
    if (!p) return null;
    if (outsideAccount()) return el('div', { class: 'pos-status', role: 'status' }, el('p', { text: t('ps_outside') }));
    const lines = [];
    const now = posDept(p.approved, p.approvedDept);
    if (p.pending && p.approved) lines.push(t('ps_change', { want: posDept(p.position, p.dept), now }));
    else if (p.pending) lines.push(t('ps_waiting', { want: posDept(p.position, p.dept) }));
    else if (p.approved) {
      lines.push(t('ps_approved', { now, date: fmtDate(p.approvedOn) }));
      if (p.level >= 4) lines.push(t('ps_reach_4'));
      else if (p.level === 3) lines.push(t('ps_reach_3', { dept: L.dept(p.approvedDept) }));
      else if (p.level === 2) lines.push(t('ps_reach_2', { dept: L.dept(p.approvedDept) }));
    } else if (user && user.approver) lines.push(t('ps_admin'));
    else lines.push(t('ps_none'));
    if (user && user.level >= 5) lines.push(t('ps_top'));
    if (p.positionNote) lines.push(t('ps_rejected', { why: p.positionNote }));
    const settled = (p.approved || (user && user.approver)) && !p.pending;
    return el('div', { class: settled ? 'pos-status' : 'pos-status pos-wait', role: 'status' }, lines.map((x) => el('p', { text: x })));
  }

  // The Sign out button. The backend is told first, so the session stops working there too and a copy of it is no use
  // to anyone (plan row N13). The page signs out at once without waiting for the answer; a session already ended or
  // run out changes nothing.
  function signOutPressed() {
    if (api && api.endSession) api.endSession().catch(() => {});
    signOut();
  }

  async function signOutEverywhere() {
    if (!confirm(t('pf_sign_out_all_q'))) return;
    try { await api.signOutAll(); } catch (err) { /* the local sign-out still happens */ }
    signOut();
  }

  // ---------- projects ----------

  const FILTERS = {
    all: () => true,
    act: (j) => waitsOnMe(j),
    ready: (j) => j.status === 'ready',
    work: (j) => ['received', 'counting', 'questions', 'checking'].includes(j.status),
    // Finished: confirmed, or closed by someone who no longer needed the count.
    done: (j) => j.status === 'confirmed' || j.status === 'closed'
  };

  async function renderProjects() {
    setTitle(t('pj_title'));
    const live = stillHere();
    const slot = el('div', null, el('p', { class: 'muted', text: t('loading_projects') }));
    const pp = user.profile || {};
    // An administrator with no position has nothing waiting and nothing to choose.
    const level1 = pp.approved || (user.approver && !pp.pending) || outsideAccount() ? null : el('p', { class: 'pos-line' },
      pp.pending ? t('pj_pos_waiting', { want: posName(pp.position) }) : tn('pj_pos_none', { link: el('a', { href: '#/profile', text: t('nav_profile') }) }));
    mount(shell('projects',
      el('div', { class: 'page-head' },
        el('h1', { text: t('pj_title') }),
        el('a', { class: 'btn', href: '#/new', text: t('pj_new') })),
      level1,
      slot));
    let jobs;
    try { jobs = await keptRead('listJobs', [], live, (fresh) => { jobs = fresh; show(); }); } catch (err) { if (live()) slot.replaceChildren(errorBox(err)); return; }
    if (!live()) return;
    const q = el('input', { type: 'search', id: 'pj-q', dir: 'auto', value: listState.q, placeholder: t('pj_search'), 'aria-label': t('pj_search') });
    const f = el('select', { id: 'pj-f' }, ['all', 'act', 'ready', 'work', 'done'].map((k) => el('option', { value: k, selected: listState.f === k, text: t('pj_f_' + k) })));
    const count = el('p', { class: 'count', 'aria-live': 'polite' });
    const tableSlot = el('div');
    function draw() {
      listState.q = q.value;
      listState.f = f.value;
      const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const list = jobs.filter(FILTERS[f.value] || FILTERS.all).filter((j) => {
        const hay = [j.id, j.project, j.client, j.sentBy].concat(j.team).join(' ').toLowerCase();
        return words.every((w) => hay.includes(w));
      });
      count.textContent = t('pj_count', { n: list.length, total: jobs.length });
      tableSlot.replaceChildren(list.length ? jobTable(list) : el('p', { class: 'empty', text: t('no_match') }));
    }
    q.addEventListener('input', draw);
    f.addEventListener('change', draw);
    const filters = el('div', { class: 'filters' },
      el('div', { class: 'filter-q' }, q),
      el('div', { class: 'filter-f' }, el('label', { for: 'pj-f', text: t('pj_show') }), f),
      count);
    function show() {
      noteOwn(jobs);
      if (!jobs.length) {
        slot.replaceChildren(el('div', { class: 'start-empty' }, el('p', { text: t('no_projects') }), el('p', null, el('a', { href: '#/guide', text: t('h_guide_link') }))));
        return;
      }
      if (filters.parentNode !== slot) slot.replaceChildren(filters, tableSlot);
      draw();
      aheadTop(tableSlot, live);
    }
    show();
  }

  // A project needed by a day already past while its team still waits on it: no version is out for them to use.
  const overdue = (j) => !!j.due && !['ready', 'confirmed', 'closed'].includes(j.status) && String(j.due).slice(0, 10) < today();
  const dueCell = (j, year) => (overdue(j) ? [fmtDue(j.due, year), el('span', { class: 'sub late-line', text: t('pj_overdue') })] : fmtDue(j.due, year));

  function jobTable(jobs) {
    const order = { questions: 0, ready: 1, checking: 2, counting: 3, received: 4, confirmed: 5, closed: 5 };
    // Open projects of one status come by the date they are needed, soonest first, and those with no date after
    // them; confirmed and closed ones newest first.
    const dueKey = (j) => (order[j.status] < 5 && j.due ? String(j.due).slice(0, 10) : '9999-12-31');
    jobs = jobs.slice().sort((a, b) => (order[a.status] - order[b.status]) || dueKey(a).localeCompare(dueKey(b)) || (b.sentOn > a.sentOn ? 1 : -1));
    const head = ['col_project_no', 'col_project', 'col_sent_by', 'col_date', 'col_due', 'col_status', 'col_time'];
    return el('table', { class: 'register' },
      el('thead', null, el('tr', null, head.map((h) => el('th', { scope: 'col', text: t(h) })))),
      el('tbody', null, jobs.map((j) => el('tr', { class: j.status === 'questions' ? 'row-ask' : null },
        el('td', { class: 'num', 'data-label': t('col_project_no') }, el('a', { href: '#/job/' + j.id, dir: 'ltr', text: j.id })),
        el('td', { class: 'proj', 'data-label': t('col_project') },
          el('a', { href: '#/job/' + j.id, dir: 'auto', text: j.project }),
          j.client ? el('span', { class: 'sub', dir: 'auto', text: j.client }) : null),
        el('td', { 'data-label': t('col_sent_by') }, j.sentBy === user.email ? t('you') : ltr(shortName(j.sentBy))),
        el('td', { 'data-label': t('col_date'), text: j.dateGiven ? fmtDay(j.dateGiven) : fmtShort(j.sentOn) }),
        el('td', { 'data-label': t('col_due') }, dueCell(j, false)),
        el('td', { 'data-label': t('col_status') }, statusTag(j),
          draftNow(j) && !isFinished(j) && !draftOut(j) ? el('span', { class: 'sub draft-line', text: t('pj_draft', { n: j.versions.length }) }) : null,
          j.answersDue ? el('span', { class: 'sub wait-line', text: t(onProject(j) ? 'pj_waiting' : 'pj_waiting_team', { date: fmtShort(j.answersDue.since) }) }) : null),
        el('td', { class: 'time', 'data-label': t('col_time') }, timeTaken(j))))));
  }

  // ---------- time taken

  // A project's time, from the backend, by stage. The total is the app's own time: waiting for the takeoff PC,
  // counting and the app's check of its own work. Waiting for answers and the manual check are people's time,
  // kept by stage but left out of the total, which stands still while they run. A backend from before the timing
  // sends none, and then the time runs from sending to the latest release, with no stages.
  const APP_STAGES = ['wait', 'count', 'appcheck'];
  function timingOf(j) {
    if (j.timing) return j.timing;
    const sent = Date.parse(j.sentOn);
    if (isNaN(sent)) return null;
    const released = (j.status === 'ready' || j.status === 'confirmed' || j.status === 'closed') && Date.parse(j.releasedOn);
    if (released) return { took: Math.max(0, Math.round((released - sent) / 1000)), stage: '', since: '' };
    if (j.status === 'closed') return { took: 0, stage: '', since: '' };
    const stage = { received: 'wait', counting: 'count', questions: 'ask', checking: 'check' }[j.status] || '';
    return { took: 0, stage, since: stage && stage !== 'check' ? j.sentOn : '' };
  }
  // Hours, minutes and seconds, the hours running on past a day, as on a stopwatch.
  function clockText(secs) {
    const s = Math.max(0, Math.floor(secs));
    return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  // A clock that is running carries the seconds taken and when it started, and tickClocks moves it on each second.
  function clock(secs, since) {
    const at = since ? Date.parse(since) : NaN;
    const running = !isNaN(at);
    return el('span', { class: 'clock', dir: 'ltr', role: running ? 'timer' : null, 'data-took': running ? secs : null, 'data-since': running ? at : null,
      text: clockText(running ? secs + (Date.now() - at) / 1000 : secs) });
  }
  function tickClocks() {
    const now = Date.now();
    document.querySelectorAll('.clock[data-since]').forEach((n) => { n.textContent = clockText(Number(n.dataset.took) + (now - Number(n.dataset.since)) / 1000); });
  }
  // The total from the stages when the backend sends them, so a backend that still added people's time in is read
  // the same way, and a clock that runs only while the app has the project.
  function appTime(tm) {
    const staged = tm.wait !== undefined;
    return { took: staged ? APP_STAGES.reduce((sum, k) => sum + (tm[k] || 0), 0) : tm.took, since: APP_STAGES.includes(tm.stage) ? tm.since : '' };
  }
  function totalNote(tm) {
    return t(!tm.stage ? 'tm_total' : APP_STAGES.includes(tm.stage) ? 'tm_so_far' : 'tm_paused_' + tm.stage);
  }
  function timeTaken(j) {
    const tm = timingOf(j);
    if (!tm) return null;
    const total = appTime(tm);
    return [clock(total.took, total.since), el('span', { class: 'sub', text: totalNote(tm) })];
  }
  // The project page: the total, the app's stages that make it up, and apart from them the time spent waiting for
  // answers. The manual check has no clock: the total only says it is paused for it.
  function timeBlock(j) {
    const tm = timingOf(j);
    if (!tm) return null;
    const total = appTime(tm);
    const shown = (keys) => keys.filter((k) => tm[k] || tm.stage === k);
    const list = (keys) => el('ul', { class: 'tm-stages' }, keys.map((k) => el('li', { class: tm.stage === k ? 'now' : null },
      el('span', { class: 'tm-stage', text: t('tm_' + k) }), clock(tm[k] || 0, tm.stage === k ? tm.since : ''))));
    const app = shown(APP_STAGES), people = shown(['ask']);
    return el('div', { class: 'tm' },
      el('span', { class: 'tm-total' }, clock(total.took, total.since), ' ', el('span', { class: 'muted', text: totalNote(tm) })),
      app.length ? list(app) : null,
      people.length ? el('div', { class: 'tm-people' }, el('span', { class: 'muted', text: t('tm_people') }), list(people)) : null);
  }

  // ---------- new project ----------

  const SPEC_SCOPES = { recordDays: ['CCTV'], recordHours: ['CCTV'], displaySize: ['AV'], speakerSpacing: ['AV', 'Public address'] };

  function newDraft() {
    // The sender's team fills in the team and ticks its systems. Both stay editable; the systems follow a change of
    // team until the sender ticks them by hand (scopeHand).
    const unit = user && user.profile && unitOf(user.profile.unit) ? user.profile.unit : '';
    return {
      step: 0, reached: 0, team: [], outside: [], project: '', client: '', date: today(), due: '', unit,
      drawings: [], docs: [], legend: '', rfp: '', scope: unitScope(unit), scopeHand: false, scopeFind: '', specs: {}, specsFrom: '', products: {}, notes: '', keepHours: 24,
      // The drawings, or the documents, come later from the project page.
      drawingsLater: false, docsLater: false,
      // Off unless the sender asks: each version then reaches the team as soon as the takeoff PC sends it.
      reviewCheck: false
    };
  }
  // The systems a draft covers: the ones ticked, or every system when the sender left them to the takeoff team.
  const draftScope = (d) => (d.scopeFind === 'all' ? cfg.scopes.slice() : d.scope);
  // Specs can come from the documents only when there is one: a file sent as a document, an RFP answered yes, or
  // documents to follow.
  const docsIn = (d) => d.docs.length > 0 || d.rfp === 'yes' || !!d.docsLater;
  const specsFromDocs = (d) => d.specsFrom === 'documents' && docsIn(d);

  async function loadProducts() {
    if (productCache) return productCache;
    const mine = api;
    const data = await mine.listProducts();
    if (api === mine) productCache = data;
    return data;
  }

  // ---------- a project sent before ----------

  // A send that repeats an open project costs a whole count on the takeoff PC, so Send first looks through the open
  // projects the person can see. Two names match when they are the same once case, accents, spaces and punctuation
  // are set aside and revision marks are taken off the end: a bare number (2), a revision word on its own or with a
  // number or letter (rev 2, revision B, version 3, R 2, v3, R02). A file matches when a project already holds one
  // of the same name and size. A project reached through a position is listed without its files, so only its name
  // is compared.
  const REV_WORDS = new Set(['rev', 'revision', 'revised', 'ver', 'version', 'مراجعة', 'اصدار', 'نسخة']);
  function nameKey(name) {
    const words = String(name || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const num = (w) => /^\p{Nd}+$/u.test(w);
    while (words.length > 1) {
      const last = words[words.length - 1];
      const before = words[words.length - 2];
      if (words.length > 2 && (REV_WORDS.has(before) ? num(last) || /^\p{L}$/u.test(last) : (before === 'r' || before === 'v') && num(last))) words.splice(-2);
      else if (num(last) || REV_WORDS.has(last) || /^(r|v|rev|ver)\p{Nd}+$/u.test(last)) words.pop();
      else break;
    }
    return words.join('');
  }
  // A file name as the backend keeps it, which may tidy it, with its size.
  const fileKey = (name, size) => String(name || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 200).toLowerCase() + '|' + size;
  // The form as it was when its sender chose to send it anyway: the same form sent again is not asked about again.
  const sendSeen = (d) => JSON.stringify([nameKey(d.project), d.drawings.concat(d.docs).map((f) => fileKey(f.name, f.size)).sort()]);
  // The open projects that look like the form, each with whether the name matched and the files it already holds.
  // The project an earlier try of this form made is never one of them.
  function lookAlikes(jobs, d) {
    const key = nameKey(d.project);
    const picked = new Set(d.drawings.concat(d.docs).map((f) => fileKey(f.name, f.size)));
    const out = [];
    for (const j of jobs || []) {
      if (!CLOSABLE.includes(j.status) || (d.again && d.again.id === j.id)) continue;
      const files = [];
      for (const f of j.files || []) if (picked.has(fileKey(f.name, f.size)) && !files.includes(f.name)) files.push(f.name);
      const named = !!key && nameKey(j.project) === key;
      if (named || files.length) out.push({ job: j, named, files });
    }
    return out;
  }
  // The projects the person can see, read now. The answer kept from an earlier read stands in when the read fails;
  // with neither, the send goes on unchecked.
  async function projectsNow(mine) {
    try { return await mine.listJobs(); } catch (err) { return (mine.kept && mine.kept('listJobs')) || null; }
  }
  // The warning on the send form: the projects that matched, with links, and the two choices.
  const DUP_SHOWN = 8;
  function dupPanel(matches, onSend, onBack) {
    const id = 'ask-' + (++askSeq);
    const shown = matches.slice(0, DUP_SHOWN);
    const back = el('button', { type: 'button', class: 'link dup-back', text: t('dup_back'), onclick: onBack });
    const panel = el('div', { class: 'ask-first dup-ask', role: 'group', 'aria-labelledby': id },
      el('p', { id, text: t('dup_ask') }),
      el('p', { text: t('dup_why') }),
      el('ul', { class: 'plain dup-list' }, shown.map((m) => el('li', null,
        el('a', { href: '#/job/' + m.job.id }, ltr(m.job.id), ' ', el('bdi', { text: m.job.project })),
        statusTag(m.job),
        m.named ? el('span', { class: 'sub', text: t('dup_named') }) : null,
        m.files.length ? el('span', { class: 'sub' }, tn('dup_files', { list: el('span', null, listNodes(m.files)) })) : null))),
      matches.length > shown.length ? el('p', { text: t('dup_more', { n: matches.length - shown.length }) }) : null,
      el('div', { class: 'send-row' }, el('button', { type: 'button', class: 'btn dup-send', text: t('dup_send'), onclick: onSend }), back));
    return { panel, back };
  }

  function renderNew() {
    if (!draft) draft = newDraft();
    const d = draft;
    setTitle(t('np_title'));
    const steps = L.get('np_steps');
    const msg = el('div');
    const body = el('div', { class: 'np-body' });
    const back = el('button', { type: 'button', class: 'btn btn-quiet', text: t('np_back'), onclick: () => go(d.step - 1, false) });
    const next = el('button', { type: 'submit', class: 'btn', text: d.step === steps.length - 1 ? t('send_btn') : t('np_next') });
    const progress = progressBar();
    const form = el('form', { class: 'np', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (d.sending || d.checking) return; d.step === steps.length - 1 ? send() : go(d.step + 1, true); } },
      body,
      msg,
      // Before Send, while the takeoff PC is off: sending still works and the project waits for it.
      d.step === steps.length - 1 ? pcOffLine('p', 'warn np-pc-off', ['np_pc_off', 'pc_off_ask']) : null,
      el('div', { class: 'np-actions' },
        d.step > 0 ? back : el('a', { class: 'btn btn-quiet', href: '#/', onclick: () => { if (!d.sending) draft = null; }, text: t('np_cancel') }),
        next,
        progress.node));

    const stepper = el('ol', { class: 'stepper', 'aria-label': t('np_step_of', { i: d.step + 1, n: steps.length }) },
      steps.map((label, i) => {
        const state = i < d.step ? 'done' : i === d.step ? 'now' : '';
        const inner = [el('span', { class: 'st-no', text: String(i + 1) }), el('span', { class: 'st-label', text: label })];
        return el('li', { class: state || null, 'aria-current': i === d.step ? 'step' : null },
          i !== d.step && i <= d.reached && !d.sending ? el('button', { type: 'button', class: 'st-btn', onclick: () => go(i, i > d.step) }, inner) : el('span', { class: 'st-btn' }, inner));
      }));
    // Drawn again while the files are going up (another language, or back from another page): the form stays
    // locked and the bar carries on.
    d.bar = progress;
    if (d.sending || d.checking) {
      next.disabled = true;
      back.disabled = true;
      if (d.prog) progress.set(d.prog[0], d.prog[1], t('uploading', { a: fmtSize(d.prog[0]), b: fmtSize(d.prog[1]) }));
    }
    if (d.sendError) { msg.replaceChildren(errorBox(d.sendError)); d.sendError = null; }
    // An open project looks like this one: the warning stays, through a redraw, until the sender picks.
    let dupFocus = null;
    if (d.dupWarn && d.step === steps.length - 1) {
      const { panel, back: stay } = dupPanel(d.dupWarn, () => {
        d.dupWarn = null;
        d.dupOk = sendSeen(d);
        msg.replaceChildren();
        send();
      }, () => {
        d.dupWarn = null;
        msg.replaceChildren();
        next.focus();
      });
      msg.replaceChildren(panel);
      if (d.dupFocus) dupFocus = stay;
      d.dupFocus = false;
    }

    const builders = [stepPeople, stepProject, stepFiles, stepScope];
    const check = builders[d.step](d, body);

    function stop(problems) {
      const box = problemBox(t('before_next'), problems);
      msg.replaceChildren(box);
      flagFields(body, problems.fields, box);
    }
    function go(i, validate) {
      // The form stays where it is while Send looks for a project like it.
      if (d.checking) return;
      msg.replaceChildren();
      d.dupWarn = null;
      if (validate) {
        // Every step up to the one asked for must pass.
        for (let s = d.step; s < i; s++) {
          const problems = s === d.step ? check() : [];
          if (problems.length) { stop(problems); return; }
        }
      } else if (i > d.step) {
        const problems = check();
        if (problems.length) { stop(problems); return; }
      } else {
        check();
      }
      d.step = Math.max(0, Math.min(steps.length - 1, i));
      d.reached = Math.max(d.reached, d.step);
      renderNew();
      const h = document.querySelector('.np-body h2');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
    }

    async function send() {
      msg.replaceChildren();
      d.dupWarn = null;
      const problems = check();
      // The earlier steps are checked again, in case anything was changed in another language or tab.
      if (!d.project.trim()) problems.push(t('p_project'));
      if (!dateOk(d.date)) problems.push(t('p_date'));
      if (!dueOk(d.due)) problems.push(t('p_due'));
      if (!d.drawings.length && !d.drawingsLater) problems.push(t('p_files'));
      if (!d.legend) problems.push(t('p_legend'));
      if (!d.rfp) problems.push(t('p_rfp'));
      if (problems.length) { stop(problems); return; }
      // Before anything goes up, the open projects are read now and compared with the form. A match stops here
      // with the warning on the form; a form its sender already chose to send anyway is not asked about again.
      if (d.dupOk !== sendSeen(d)) {
        const asking = api;
        next.disabled = true;
        back.disabled = true;
        d.checking = true;
        let jobs;
        try { jobs = await projectsNow(asking); } finally { d.checking = false; }
        // Signed out, or the form cancelled, meanwhile: nothing is sent.
        if (api !== asking || draft !== d) return;
        const matches = lookAlikes(jobs, d);
        if (matches.length) {
          d.dupWarn = matches;
          d.dupFocus = true;
          if (draft === d && route() === '/new') renderNew();
          else trayNote(tn('dup_away', { project: d.project.trim(), link: el('a', { href: '#/new', text: t('np_title') }) }), true);
          return;
        }
      }
      const meta = Object.assign(draftMeta(d), {
        team: d.team.slice(), keepHours: keptHours(d), reviewCheck: !!d.reviewCheck,
        drawingsLater: !d.drawings.length && !!d.drawingsLater, docsLater: !d.docs.length && !!d.docsLater
      });
      const files = d.drawings.map((file) => ({ file, kind: 'drawing' })).concat(d.docs.map((file) => ({ file, kind: 'document' })));
      next.disabled = true;
      back.disabled = true;
      d.sending = true;
      d.prog = null;
      // Everything below belongs to the session that pressed Send. If that person signs out meanwhile, the rest is
      // dropped: no shares made with another session, no message, no move.
      const mine = api;
      // One request id for as long as this form is open, made at the first Send. Send pressed again after a failure
      // reuses it, so a project made by a try whose answer was lost is found and not made twice, and the files that
      // try stored are not sent again. It is kept here only, never in the browser's storage.
      if (!d.again) d.again = { requestId: requestId(), id: '', up: new Map() };
      let job;
      try {
        job = await whileUploading(() => mine.createJob(meta, files, (a, b) => {
          d.prog = [a, b];
          if (d.bar && d.bar.node.isConnected) d.bar.set(a, b, t('uploading', { a: fmtSize(a), b: fmtSize(b) }));
        }, d.again));
      } catch (err) {
        if (api !== mine) return;
        d.sending = false;
        d.prog = null;
        // Shown on the form, wherever it is drawn now. Someone on another page also gets a note in the corner.
        d.sendError = err;
        if (draft === d && route() === '/new') renderNew();
        else trayNote(tn('send_failed_away', { project: d.project.trim(), link: el('a', { href: '#/new', text: t('np_title') }) }), true);
        return;
      }
      if (api !== mine) return;
      const shared = [];
      const failed = [];
      const drawingNames = job.files.filter((f) => f.kind !== 'document').map((f) => f.name);
      for (const o of d.outside) {
        if (api !== mine) return;
        const parts = { input: o.parts.input ? drawingNames : [], boq: o.parts.boq, drawings: o.parts.drawings, zip: o.parts.zip };
        try {
          await mine.createShare({ id: job.id, email: o.email, follow: parts.boq || parts.drawings || parts.zip, v: 0, parts, expires: o.until, note: '', lang: L.lang, webmail: !!o.webmail });
          shared.push(o.email);
        } catch (err) {
          failed.push([o.email, errText(err)]);
        }
      }
      if (api !== mine) return;
      const here = draft === d && route() === '/new';
      if (draft === d) draft = null;
      say(t('sent_say'));
      // Someone still on the form is taken to the new project with the message on top. Anyone who moved on stays
      // where they are, undisturbed, and gets the message in the corner with a link to the project.
      if (here) {
        flash = el('div', { class: 'ok flash', role: 'status' },
          el('p', null, tn(job.status === 'awaiting' ? 'sent_ok_later' : 'sent_ok', { link: el('span', null, ltr(job.id), ' ', el('bdi', { text: job.project })) })),
          shared.length ? el('p', null, tn('sent_shares', { list: el('span', null, listNodes(shared)) })) : null,
          failed.map(([email, why]) => el('p', { class: 'warn-line', text: t('sent_share_failed', { email, why }) })));
        location.hash = '#/job/' + job.id;
      } else {
        trayNote([tn(job.status === 'awaiting' ? 'sent_ok_later' : 'sent_ok', { link: el('a', { href: '#/job/' + job.id }, ltr(job.id), ' ', el('bdi', { text: job.project })) }),
          job.eta && job.eta.by ? [' ', etaSentence(job.eta)] : null,
          shared.length ? [' ', tn('sent_shares', { list: el('span', null, listNodes(shared)) })] : null]);
        failed.forEach(([email, why]) => trayNote(t('sent_share_failed', { email, why }), true));
      }
    }

    mount(shell('projects',
      el('p', { class: 'back' }, el('a', { href: '#/', text: t('all_projects') })),
      el('div', { class: 'np-head' },
        el('h1', { text: t('np_title') }),
        el('p', { class: 'np-count', text: t('np_step_of', { i: d.step + 1, n: steps.length }) })),
      d.sending ? null : unitAsk(d),
      stepper,
      form));
    // The keyboard goes to Go back when the warning first shows, so a second press of Enter sends nothing.
    if (dupFocus) dupFocus.focus();
  }

  // What the send form and the edit form send about the project, from the draft: the systems, or every one when they
  // are left to the takeoff team, the specs of the systems ticked, and the products of those systems.
  function draftMeta(d) {
    const scope = draftScope(d);
    const findAll = d.scopeFind === 'all';
    const fromDocs = specsFromDocs(d);
    const specs = {};
    // Only the specs of the systems still ticked, and none when they come from the documents.
    for (const [k, v] of fromDocs ? [] : Object.entries(d.specs)) {
      if (SPEC_SCOPES[k] && !SPEC_SCOPES[k].some((s) => scope.includes(s))) continue;
      if (v !== '' && v != null && isFinite(Number(v))) specs[k] = Number(v);
    }
    // With the systems left to the team, the team picks the products too.
    const products = {};
    for (const s of findAll ? [] : scope) for (const slot of cfg.productSlots[s] || []) {
      const p = d.products[slot.key];
      if (p && (p.maker || p.model)) products[slot.key] = { maker: p.maker || '', model: p.model || '' };
    }
    return {
      project: d.project.trim(), client: d.client.trim(), due: d.due, dateGiven: d.date, scope: scope.slice(), unit: d.unit || '',
      specs, products, notes: d.notes.trim(), legend: d.legend, rfp: d.rfp,
      scopeFind: findAll ? 'all' : '', specsFrom: fromDocs ? 'documents' : ''
    };
  }

  // Asked once on the send form of someone with no team: which one they are in. The answer goes on Your details and
  // fills in this project. Not now, or an answer, and it is not asked again in this browser.
  function unitAsk(d) {
    if (!(cfg.units || []).length || !user || user.guest || outsideAccount() || (user.profile && unitOf(user.profile.unit))) return null;
    const key = 'unitAsked:' + user.email;
    try { if (localStorage.getItem(key)) return null; } catch (e) { return null; }
    const mark = () => { try { localStorage.setItem(key, '1'); } catch (e) { /* asked again next time */ } };
    const msg = el('div');
    const buttons = (cfg.units || []).map((u) => el('button', { type: 'button', class: 'btn btn-quiet', text: unitName(u.id), onclick: async () => {
      buttons.forEach((b) => { b.disabled = true; });
      msg.replaceChildren();
      try {
        user.profile = await api.setUnit(u.id);
        saveSession(user);
      } catch (err) {
        buttons.forEach((b) => { b.disabled = false; });
        msg.replaceChildren(errorBox(err));
        return;
      }
      mark();
      if (!d.unit) {
        d.unit = u.id;
        if (!d.scopeHand) d.scope = unitScope(u.id);
      }
      say(t('unit_ask_saved', { unit: unitName(u.id) }));
      if (draft === d && route() === '/new') renderNew();
    } }));
    const box = el('aside', { class: 'note-box unit-ask', 'aria-labelledby': 'unit-ask-h' },
      el('h2', { id: 'unit-ask-h', text: t('unit_ask_h') }),
      el('p', { text: t('unit_ask') }),
      el('div', { class: 'send-row' }, buttons,
        el('button', { type: 'button', class: 'link', text: t('unit_ask_later'), onclick: () => { mark(); box.remove(); } })),
      msg);
    return box;
  }

  // Step 1: who works on the project.
  function stepPeople(d, body) {
    const teamInput = el('input', { id: 'np-team', type: 'email', dir: 'ltr', autocomplete: 'off', placeholder: 'name' + DOMAIN, 'aria-describedby': 'np-team-hint', list: 'staff-list' });
    const picker = staffList();
    const teamList = el('ul', { class: 'chips' });
    const teamMsg = el('div');
    function drawTeam() {
      teamList.replaceChildren(...(d.team.length ? d.team.map((m) => el('li', { class: 'chip' },
        personLabel(m, findStaff(m)),
        el('button', { type: 'button', class: 'chip-x', 'aria-label': t('np_remove', { email: m }), text: '×', onclick: () => { const at = d.team.indexOf(m); d.team = d.team.filter((x) => x !== m); drawTeam(); refocus(teamList, '.chip-x', at, teamInput); } })))
        : [el('li', { class: 'muted', text: t('np_none_team') })]));
    }
    function addTeam() {
      teamMsg.replaceChildren();
      const raw = teamInput.value.split(/[,;\s،]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
      const bad = raw.filter((m) => !A.isEmail(m) || !A.companyEmail(m));
      for (const m of raw) if (!bad.includes(m) && !d.team.includes(m) && m !== user.email) d.team.push(m);
      teamInput.value = bad.join(', ');
      const teamPart = teamInput.closest('.np-part') || body;
      if (bad.length) {
        const errs = errorBox(new Error(t('p_team', { d: DOMAIN, list: bad.join(', ') })));
        teamMsg.replaceChildren(errs);
        flagFields(teamPart, [teamInput], errs);
      } else flagFields(teamPart, []);
      if (raw.includes(user.email)) teamMsg.append(el('p', { class: 'hint', role: 'status', text: t('np_team_self') }));
      drawTeam();
      return bad;
    }
    teamInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addTeam(); } });

    const oEmail = el('input', { id: 'np-out', type: 'email', dir: 'ltr', autocomplete: 'off', placeholder: 'name@example.com' });
    const partBoxes = ['input', 'boq', 'drawings', 'zip'].map((k) => {
      const box = el('input', { type: 'checkbox', value: k });
      box.checked = k === 'boq' || k === 'drawings';
      return { k, box, label: el('label', { class: 'check' }, box, el('span', { text: t('part_' + k) })) };
    });
    const oUntil = el('input', { id: 'np-until', type: 'date', value: addDays(today(), cfg.shareDefaultDays), min: addDays(today(), 1), max: addDays(today(), cfg.shareMaxDays) });
    const outList = el('ul', { class: 'out-list' });
    const outMsg = el('div');
    function drawOut() {
      outList.replaceChildren(...(d.outside.length ? d.outside.map((o, i) => el('li', null,
        Object.assign(ltr(o.email), { className: 'out-email' }),
        el('span', { class: 'out-what', text: listJoin(['input', 'boq', 'drawings', 'zip'].filter((k) => o.parts[k]).map((k) => t('part_' + k))) }),
        el('span', { class: 'out-until', text: t('sh_state_on', { date: fmtDay(o.until) }) }),
        el('button', { type: 'button', class: 'link', 'aria-label': t('np_remove', { email: o.email }), text: t('remove'), onclick: () => { d.outside.splice(i, 1); drawOut(); refocus(outList, 'button', i, oEmail); } })))
        : [el('li', { class: 'muted', text: t('np_none_outside') })]));
    }
    function addOut() {
      outMsg.replaceChildren();
      const email = oEmail.value.trim().toLowerCase();
      const outPart = oEmail.closest('.np-part') || body;
      if (!email) { flagFields(outPart, []); return []; }
      const problems = [];
      const bad = [];
      const parts = {};
      for (const p of partBoxes) parts[p.k] = p.box.checked;
      if (!A.isEmail(email)) { problems.push(t('p_email', { list: email })); bad.push(oEmail); }
      else if (A.companyEmail(email)) { problems.push(t('p_outside_company', { list: email })); bad.push(oEmail); }
      if (!Object.values(parts).some(Boolean)) { problems.push(t('p_outside_parts', { email })); bad.push(partBoxes[0].box); }
      if (!(oUntil.value >= addDays(today(), 1) && oUntil.value <= addDays(today(), cfg.shareMaxDays))) { problems.push(t('p_until', { email, max: L.days(cfg.shareMaxDays) })); bad.push(oUntil); }
      // A personal address needs a reviewer, who confirms it (plan row N8).
      const personal = A.isEmail(email) && !A.companyEmail(email) && A.webmail(email);
      if (personal && !user.reviewer) { problems.push(t('e_webmail')); bad.push(oEmail); }
      if (problems.length) {
        const errs = problemBox(t('before_next'), problems);
        outMsg.replaceChildren(errs);
        flagFields(outPart, bad, errs);
        problems.fields = bad;
        return problems;
      }
      flagFields(outPart, []);
      if (personal && !d.outside.some((o) => o.email === email) && !confirm(t('sh_webmail_q', { email }))) { oEmail.value = ''; return []; }
      d.outside = d.outside.filter((o) => o.email !== email).concat([{ email, parts, until: oUntil.value, webmail: personal }]);
      oEmail.value = '';
      drawOut();
      return [];
    }
    oEmail.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addOut(); } });

    body.replaceChildren(
      el('h2', { text: t('np_people_h') }),
      el('p', { class: 'hint', text: t('np_people_intro') }),
      el('section', { class: 'np-part' },
        el('h3', null, tn('np_team', { company: cfg.company })),
        el('p', { class: 'hint', id: 'np-team-hint' }, tn('np_team_hint', { d: DOMAIN })),
        el('div', { class: 'add-row' },
          el('label', { class: 'sr-only', for: 'np-team', text: t('np_team', { company: cfg.company }) }),
          teamInput, picker,
          el('button', { type: 'button', class: 'btn btn-quiet', text: t('np_add'), onclick: addTeam })),
        teamMsg, teamList),
      el('section', { class: 'np-part' },
        el('h3', { text: t('np_outside') }),
        el('p', { class: 'hint', text: t('np_outside_hint', { guest_how: guestHow() }) }),
        el('div', { class: 'out-add' },
          field('np-out', t('np_outside_email'), oEmail),
          el('fieldset', { class: 'out-parts' }, el('legend', { text: t('np_outside_what') }), partBoxes.map((p) => p.label)),
          field('np-until', t('np_until'), oUntil),
          el('div', { class: 'out-btn' }, el('button', { type: 'button', class: 'btn btn-quiet', text: t('np_add'), onclick: addOut }))),
        outMsg, outList));
    drawTeam();
    drawOut();
    loadDirectory().then(drawTeam);
    // Anything typed but not yet added is added when moving on.
    return () => {
      const problems = [];
      problems.fields = [];
      if (teamInput.value.trim() && addTeam().length) {
        teamMsg.replaceChildren();
        problems.push(t('p_team', { d: DOMAIN, list: teamInput.value }));
        problems.fields.push(teamInput);
      }
      if (oEmail.value.trim()) {
        const out = addOut();
        if (out.length) {
          outMsg.replaceChildren();
          problems.push(...out);
          problems.fields.push(...out.fields);
        }
      }
      return problems;
    };
  }

  // Step 2: name, client, team and dates. On the edit form (o.edit) a date chosen long ago stays as it was, and a
  // change of team leaves the systems as they are.
  function stepProject(d, body, o) {
    o = o || {};
    const project = el('input', { id: 'f-project', required: true, autocomplete: 'off', dir: 'auto', value: d.project, maxlength: '120' });
    const client = el('input', { id: 'f-client', autocomplete: 'off', dir: 'auto', value: d.client, maxlength: '120' });
    const date = dateBox('f-date', d.date);
    const due = el('input', { id: 'f-due', type: 'date', value: d.due, min: today(), max: addDays(today(), 365) });
    const units = cfg.units || [];
    const unit = el('select', { id: 'f-unit' },
      el('option', { value: '', text: t('f_unit_none') }),
      units.map((u) => el('option', { value: u.id, selected: d.unit === u.id, text: unitName(u.id) })));
    unit.addEventListener('change', () => {
      d.unit = unit.value;
      if (!o.edit && !d.scopeHand) d.scope = unitScope(d.unit);
    });
    const keep = () => { d.project = project.value; d.client = client.value; d.date = date.value; d.due = due.value; };
    [project, client, date, due].forEach((x) => x.addEventListener('input', keep));
    body.replaceChildren(
      el(o.edit ? 'h3' : 'h2', { text: t('np_project_h') }),
      el('div', { class: 'grid2' },
        field('f-project', t('f_project'), project),
        field('f-client', t('f_client'), client, t('optional')),
        units.length ? field('f-unit', t('f_unit'), unit, o.edit ? null : t('f_unit_hint')) : null,
        field('f-date', t('f_date'), date, o.edit ? null : t('f_date_hint')),
        field('f-due', t('f_due'), due, t('optional'))));
    if (!o.edit) setTimeout(() => {
      const a = document.activeElement;
      const arriving = !a || a === document.body || a.id === 'main' || a.matches('.np-body h2');
      if (!project.value && arriving) project.focus();
    }, 0);
    const was = o.was || {};
    return () => {
      keep();
      const problems = [];
      problems.fields = [];
      if (!d.project.trim()) { problems.push(t('p_project')); problems.fields.push(project); }
      if (!(o.edit && d.date === was.date) && !dateOk(d.date)) { problems.push(t('p_date')); problems.fields.push(date); }
      if (!(o.edit && d.due === was.due) && !dueOk(d.due)) { problems.push(t('p_due')); problems.fields.push(due); }
      return problems;
    };
  }

  // Step 3: the drawings and the documents that go with them.
  function stepFiles(d, body) {
    const input = el('input', { type: 'file', id: 'np-files', multiple: true, accept: cfg.drawingFiles, class: 'sr-only' });
    const docInput = el('input', { type: 'file', id: 'np-docs', multiple: true, accept: cfg.documentFiles, class: 'sr-only' });
    const list = el('ul', { class: 'files' });
    const docList = el('ul', { class: 'files' });
    const warn = el('div');
    const msg = el('div');
    const docMsg = el('div');
    const lostNote = el('div', { class: 'np-lost' });
    const LOST_SHOWN = 5;
    const drop = el('label', { class: 'drop', for: 'np-files' },
      el('span', { class: 'drop-main', text: t('drop_main') }),
      el('span', { class: 'drop-sub' }, tn('drop_sub', { pick: el('span', { class: 'drop-pick', text: t('drop_pick') }) })));

    const taken = (name) => d.drawings.some((f) => f.name === name) || d.docs.some((f) => f.name === name);
    function add(files, into, types, box) {
      const refused = [];
      for (const f of files) {
        if (!accepts(types, f.name)) { refused.push(f.name); continue; }
        if (!taken(f.name)) into.push(f);
      }
      if (d.lost) d.lost = d.lost.filter((name) => !taken(name));
      box.replaceChildren(refused.length ? errorBox(new Error(t('p_type', { list: refused.join(', ') }))) : '');
      draw();
    }
    const row = (f, arr) => el('li', null,
      el('span', { class: 'f-name', dir: 'auto', text: f.name }),
      el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }),
      el('button', { type: 'button', class: 'link', 'aria-label': t('remove_file', { name: f.name }), text: t('remove'), onclick: () => {
        const i = arr.indexOf(f);
        arr.splice(i, 1);
        draw();
        refocus(arr === d.drawings ? list : docList, 'button', i, arr === d.drawings ? input : docInput);
      } }));
    const { legendAsk, legendNote, rfpAsk, rfpNote, paintRfp } = setAsks(d);
    // Drawings or documents that come later, from the project page. Offered while none are picked.
    const drawLater = el('input', { type: 'checkbox', id: 'np-draw-later', checked: !!d.drawingsLater, 'aria-describedby': 'np-draw-later-hint' });
    drawLater.addEventListener('change', () => { d.drawingsLater = drawLater.checked; draw(); });
    const drawLaterAsk = el('div', { class: 'np-later' },
      el('label', { class: 'check' }, drawLater, el('span', { text: t('draw_later') })),
      el('p', { class: 'hint', id: 'np-draw-later-hint', text: t('draw_later_hint') }));
    const docsLater = el('input', { type: 'checkbox', id: 'np-docs-later', checked: !!d.docsLater });
    docsLater.addEventListener('change', () => { d.docsLater = docsLater.checked; paintRfp(); });
    const docsLaterAsk = el('div', { class: 'np-later' }, el('label', { class: 'check' }, docsLater, el('span', { text: t('docs_later') })));

    function draw() {
      paintRfp();
      list.replaceChildren(...d.drawings.map((f) => row(f, d.drawings)));
      docList.replaceChildren(...d.docs.map((f) => row(f, d.docs)));
      // Files picked before a reload: the browser does not keep them, so they are named until they are picked again.
      const lost = d.lost || [];
      lostNote.replaceChildren(lost.length ? el('p', { class: 'warn', role: 'status' }, tn('np_lost', { n: lost.length,
        list: el('span', null, listNodes(lost.slice(0, LOST_SHOWN)), lost.length > LOST_SHOWN ? ' …' : null) })) : '');
      drawLaterAsk.hidden = d.drawings.length > 0;
      docsLaterAsk.hidden = d.docs.length > 0;
      drop.hidden = !d.drawings.length && !!d.drawingsLater;
      drop.classList.toggle('drop-has', d.drawings.length > 0);
      warn.replaceChildren(d.drawings.length > 1 ? el('p', { class: 'warn', role: 'status', text: t('zip_warn', { n: d.drawings.length }) }) : '');
    }
    input.addEventListener('change', () => { add(input.files, d.drawings, cfg.drawingFiles, msg); input.value = ''; });
    docInput.addEventListener('change', () => { add(docInput.files, d.docs, cfg.documentFiles, docMsg); docInput.value = ''; });
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drop-over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('drop-over'); }));
    drop.addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files) add(e.dataTransfer.files, d.drawings, cfg.drawingFiles, msg); });

    body.replaceChildren(
      el('h2', { text: t('np_files_h') }),
      el('aside', { class: 'note-box', 'aria-labelledby': 'zip-h' },
        el('h3', { id: 'zip-h', text: t('zip_advice_h') }),
        el('p', { text: t('zip_advice') })),
      lostNote, input, drop, warn, list, msg, drawLaterAsk,
      legendAsk, legendNote,
      el('section', { class: 'np-part' },
        el('h3', { text: t('docs_h') }),
        el('p', { class: 'hint', text: t('docs_hint') }),
        rfpAsk, rfpNote,
        docInput,
        el('label', { class: 'btn btn-quiet file-btn', for: 'np-docs', text: t('docs_pick') }),
        docMsg, docList, docsLaterAsk));
    draw();
    return () => {
      const problems = [];
      problems.fields = [];
      if (!d.drawings.length && !d.drawingsLater) { problems.push(t('p_files')); problems.fields.push(input); }
      if (!d.legend) { problems.push(t('p_legend')); problems.fields.push(legendAsk); }
      if (!d.rfp) { problems.push(t('p_rfp')); problems.fields.push(rfpAsk); }
      return problems;
    };
  }

  // The two questions about the set, on the Files step and on the edit form. On the send form both need an answer
  // before the next step. onRfp hears a change of the RFP answer.
  function setAsks(d, onRfp) {
    function choice(name, key, options, onPick) {
      return el('fieldset', { class: 'radios ask', id: 'np-' + name, role: 'radiogroup', 'aria-labelledby': 'np-' + name + '-l' },
        el('legend', { id: 'np-' + name + '-l', text: t(key) }),
        options.map((o) => {
          const r = el('input', { type: 'radio', name: 'np-' + name, value: o, checked: d[name] === o });
          r.addEventListener('change', () => { d[name] = o; onPick(); });
          return el('label', { class: 'check' }, r, el('span', { text: t(key + '_' + o) }));
        }));
    }
    const legendNote = el('div');
    const rfpNote = el('div');
    const paintLegend = () => legendNote.replaceChildren(d.legend === 'no' ? el('p', { class: 'warn', role: 'status', text: t('np_legend_note_no') })
      : d.legend === 'unsure' ? el('p', { class: 'hint', text: t('np_legend_note_unsure') }) : '');
    const paintRfp = () => rfpNote.replaceChildren(d.rfp === 'yes' && !d.docs.length && !d.docsLater ? el('p', { class: 'hint', text: t('np_rfp_add') }) : '');
    const legendAsk = choice('legend', 'np_legend', ['yes', 'no', 'unsure'], paintLegend);
    const rfpAsk = choice('rfp', 'np_rfp', ['yes', 'no'], () => { paintRfp(); if (onRfp) onRfp(); });
    paintLegend();
    paintRfp();
    return { legendAsk, legendNote, rfpAsk, rfpNote, paintRfp };
  }

  // Step 4: systems, client specs, preferred products and notes. On the edit form (o.edit) the questions of how long
  // files stay and of the manual check are left out, as each has its own control on the project page, and o.specs
  // is given the function that draws the specs again.
  function stepScope(d, body, o) {
    o = o || {};
    const specSlot = el('div');
    const prodSlot = el('div');
    const notes = el('textarea', { id: 'f-notes', rows: '3', dir: 'auto', maxlength: '4000', text: d.notes });
    notes.addEventListener('input', () => { d.notes = notes.value; });
    const boxes = cfg.scopes.map((s) => {
      const box = el('input', { type: 'checkbox', name: 'scope', value: s, checked: d.scope.includes(s) });
      box.addEventListener('change', () => {
        d.scope = cfg.scopes.filter((x) => (x === s ? box.checked : d.scope.includes(x)));
        d.scopeHand = true;
        scopeChanged();
      });
      return el('label', { class: 'check' }, box, el('span', { text: L.scope(s) }));
    });
    const boxInputs = boxes.map((b) => b.querySelector('input'));
    // Ticks every system, or clears them all once every one is ticked.
    const allBtn = el('button', { type: 'button', class: 'link scope-all', onclick: () => {
      d.scope = d.scope.length === cfg.scopes.length ? [] : cfg.scopes.slice();
      d.scopeHand = true;
      scopeChanged();
    } });
    // For a sender who does not know which systems the client wants. The ticks they made stay under it, so
    // taking it off again brings them back.
    const find = el('input', { type: 'checkbox', id: 'np-find', checked: d.scopeFind === 'all', 'aria-describedby': 'np-find-hint' });
    find.addEventListener('change', () => {
      d.scopeFind = find.checked ? 'all' : '';
      scopeChanged();
    });
    function syncScope() {
      const findAll = d.scopeFind === 'all';
      boxInputs.forEach((b) => { b.checked = findAll || d.scope.includes(b.value); b.disabled = findAll; });
      allBtn.hidden = findAll;
      allBtn.textContent = d.scope.length === cfg.scopes.length ? t('scope_clear') : t('scope_all');
    }
    function scopeChanged() {
      syncScope();
      drawSpecs();
      drawProducts();
    }

    function drawSpecs() {
      const scope = draftScope(d);
      const fromDocs = specsFromDocs(d);
      const shown = cfg.specDefaults.filter((sd) => !SPEC_SCOPES[sd.key] || SPEC_SCOPES[sd.key].some((s) => scope.includes(s)));
      const inputs = shown.map((sd) => {
        const inp = el('input', { id: 'spec-' + sd.key, type: 'number', min: '0', step: 'any', inputmode: 'decimal', dir: 'ltr', value: d.specs[sd.key] != null ? d.specs[sd.key] : '', placeholder: sd.value === '' ? t('as_drawn') : String(sd.value), disabled: fromDocs });
        inp.addEventListener('input', () => { d.specs[sd.key] = inp.value; });
        return { sd, inp };
      });
      const grid = el('div', { class: 'spec-grid' + (fromDocs ? ' spec-off' : '') }, inputs.map(({ sd, inp }) =>
        el('div', { class: 'spec' }, el('label', { for: inp.id, text: L.spec(sd.key) }), el('div', { class: 'unit' }, inp, el('span', { text: L.unit(sd.unit) })))));
      // The boxes stay filled in while the specs come from the documents, and count again if that is taken off.
      let from;
      if (docsIn(d)) {
        const tick = el('input', { type: 'checkbox', id: 'np-specs-from', checked: fromDocs, 'aria-describedby': 'np-specs-from-hint' });
        tick.addEventListener('change', () => {
          d.specsFrom = tick.checked ? 'documents' : '';
          inputs.forEach(({ inp }) => { inp.disabled = tick.checked; });
          grid.classList.toggle('spec-off', tick.checked);
        });
        from = el('div', { class: 'specs-from' },
          el('label', { class: 'check' }, tick, el('span', { text: t('specs_from') })),
          el('p', { class: 'hint', id: 'np-specs-from-hint', text: t('specs_from_hint') }));
      } else {
        from = el('p', { class: 'hint specs-from', text: t('specs_from_need') });
      }
      specSlot.replaceChildren(el('details', { class: 'specs', open: fromDocs || Object.keys(d.specs).some((k) => d.specs[k] !== '') || null },
        el('summary', { text: t('specs_summary') }),
        el('p', { class: 'hint', text: t('specs_hint') }),
        from,
        grid));
    }

    async function drawProducts() {
      prodSlot.replaceChildren(el('h3', { text: t('pr_h') }), el('p', { class: 'hint', text: t('pr_hint') }));
      if (d.scopeFind === 'all') { prodSlot.append(el('p', { class: 'muted', text: t('pr_find') })); return; }
      if (!d.scope.length) { prodSlot.append(el('p', { class: 'muted', text: t('pr_tick_scope') })); return; }
      const loading = el('p', { class: 'muted', text: t('loading') });
      prodSlot.append(loading);
      let list;
      try { list = (await loadProducts()).products; } catch (err) { loading.replaceWith(errorBox(err)); return; }
      if (!loading.isConnected) return;
      loading.replaceWith(...d.scope.filter((s) => (cfg.productSlots[s] || []).length).map((s) => productGroup(s, list, d)));
    }

    // How long each version's files stay on the site once someone on the project opens it.
    const keepAsk = el('fieldset', { class: 'radios ask', id: 'np-keep', role: 'radiogroup', 'aria-labelledby': 'np-keep-l', 'aria-describedby': 'np-keep-hint' },
      el('legend', { id: 'np-keep-l', text: t('np_keep') }),
      [24, 72].map((h) => {
        const r = el('input', { type: 'radio', name: 'np-keep', value: String(h), checked: keptHours(d) === h });
        r.addEventListener('change', () => { d.keepHours = h; });
        return el('label', { class: 'check' }, r, el('span', { text: t('np_keep_' + h) }));
      }));
    // A reviewer's check before each version reaches the team. Off by default: the team can check the version
    // themselves on the site or in the zip.
    const checkBox = el('input', { type: 'checkbox', id: 'np-check', checked: !!d.reviewCheck, 'aria-describedby': 'np-check-hint' });
    checkBox.addEventListener('change', () => { d.reviewCheck = checkBox.checked; });
    const checkAsk = el('div', { class: 'ask np-check' },
      el('label', { class: 'check' }, checkBox, el('span', { text: t('np_check') })),
      el('p', { class: 'hint', id: 'np-check-hint', text: t('np_check_hint') }));
    o.specs = drawSpecs;
    body.replaceChildren(
      el(o.edit ? 'h3' : 'h2', { text: t('np_scope_h') }),
      el('fieldset', { class: 'scope' },
        el('legend', { text: t('f_scope') }),
        allBtn,
        el('div', { class: 'checks' }, boxes),
        el('div', { class: 'scope-find' },
          el('label', { class: 'check' }, find, el('span', { text: t('scope_find') })),
          el('p', { class: 'hint', id: 'np-find-hint', text: t('scope_find_hint') }))),
      specSlot,
      el('section', { class: 'np-part products-pick' }, prodSlot),
      field('f-notes', t('f_notes'), notes, t('f_notes_hint')),
      ...(o.edit ? [] : [keepAsk, el('p', { class: 'hint', id: 'np-keep-hint', text: t('np_keep_hint') }), checkAsk]));
    syncScope();
    drawSpecs();
    drawProducts();
    return () => {
      const problems = [];
      problems.fields = [];
      if (!d.scope.length && d.scopeFind !== 'all') { problems.push(t('p_scope')); problems.fields.push(body.querySelector('input[name=scope]')); }
      return problems;
    };
  }

  // The products of one system that fit a slot, preferred first.
  function slotProducts(system, slot, list) {
    const cats = slot.categories.map((c) => c.toLowerCase());
    return list.filter((p) => p.system === system && (!cats.length || cats.includes(String(p.category).toLowerCase())));
  }

  function productGroup(system, list, d) {
    const rows = (cfg.productSlots[system] || []).map((slot) => {
      const items = slotProducts(system, slot, list);
      const id = 'pr-' + slot.key;
      if (!items.length) {
        return el('div', { class: 'slot' }, el('span', { class: 'slot-name', text: L.slot(slot.key) }), el('span', { class: 'muted slot-empty', text: t('pr_empty') }));
      }
      const makers = new Map();
      for (const p of items) {
        const k = p.maker.toLowerCase();
        const m = makers.get(k) || { name: p.maker, preferred: false };
        m.preferred = m.preferred || p.preferred;
        makers.set(k, m);
      }
      const makerList = [...makers.values()].sort((a, b) => (b.preferred - a.preferred) || a.name.localeCompare(b.name));
      const chosen = d.products[slot.key] || { maker: '', model: '' };
      const maker = el('select', { id: id + '-maker', 'aria-label': L.slot(slot.key) + ', ' + t('pr_maker') },
        el('option', { value: '', text: t('pr_decide') }),
        makerList.map((m) => el('option', { value: m.name, selected: chosen.maker.toLowerCase() === m.name.toLowerCase(), text: m.preferred ? m.name + ' (' + t('pr_preferred') + ')' : m.name })));
      const model = el('select', { id: id + '-model', 'aria-label': L.slot(slot.key) + ', ' + t('pr_model') });
      function fillModels() {
        const mk = maker.value.toLowerCase();
        const models = items.filter((p) => p.maker.toLowerCase() === mk).sort((a, b) => (b.preferred - a.preferred) || a.model.localeCompare(b.model)).slice(0, 400);
        model.replaceChildren(el('option', { value: '', text: t('pr_any_model') }),
          ...models.map((p) => el('option', { value: p.model, selected: chosen.model === p.model, text: (p.model + (p.name ? ', ' + p.name : '')).slice(0, 90) })));
        model.disabled = !maker.value;
      }
      maker.addEventListener('change', () => { chosen.maker = maker.value; chosen.model = ''; d.products[slot.key] = chosen; fillModels(); });
      model.addEventListener('change', () => { chosen.model = model.value; d.products[slot.key] = chosen; });
      fillModels();
      return el('div', { class: 'slot' },
        el('span', { class: 'slot-name', text: L.slot(slot.key) }),
        maker, model);
    });
    return el('fieldset', { class: 'slot-group' }, el('legend', { text: L.scope(system) }), rows);
  }

  // ---------- project page ----------

  async function renderJob(id) {
    setTitle(id);
    const live = stillHere();
    // A message from the page before (such as "sent") waits for the project, not the loading line.
    let firstNote = flash;
    flash = null;
    // The project, its questions and its legend list come in one answer. A project seen before in this sign-in
    // is drawn at once from the answer kept then.
    if (!api.kept || api.kept('getJobPage', id) === undefined) mount(shell('projects', el('p', { class: 'muted', text: t('loading_project') })));
    let page;
    try {
      page = await keptRead('getJobPage', [id], live, (fresh) => drawJob(fresh.job, fresh));
    } catch (err) {
      if (live()) mount(shell('projects', backLink(), el('h1', { dir: 'ltr', text: id }), errorBox(err)));
      return;
    }
    if (!live()) return;
    let job = page.job;
    let shares = job.shares || [];
    let draws = 0;
    // The More section starts closed on each visit and stays as the person left it while they are on the page.
    const more = { open: false };
    drawJob(job, page);

    // parts, when given, holds the questions and the legend list read with the project, so their panels need no
    // read of their own. A redraw after a change has none, and an open panel reads them afresh.
    function drawJob(j, parts) {
      if (!live()) return;
      draws++;
      if (j.shares) shares = j.shares;
      j.shares = shares;
      job = j;
      setTitle(j.id + ' ' + j.project);
      const open = j.versions.length && !isFinished(j) && j.status !== 'checking';
      if (firstNote) { flash = firstNote; firstNote = null; }
      const asks = askBlocks(j, drawJob, parts);
      // At the top: the project and its status, the questions waiting on the team, the versions, adding files and
      // confirming receipt. Everything else is under More, closed until someone opens it.
      mount(shell('projects',
        backLink(),
        titleBlock(j),
        j.access === 'position' ? el('p', { class: 'pos-line pos-note' }, t('pos_reach')) : null,
        track(j),
        asks.open.length ? el('section', { class: 'block qy-box', 'aria-labelledby': 'qy-h' },
          el('h2', { id: 'qy-h', text: t('qy_title') }),
          heldNow(j) ? heldNote(j) : el('p', { class: 'hint', text: t('qy_hint') }),
          asks.open.map(demote)) : heldNow(j) ? el('section', { class: 'block qy-box' }, heldNote(j)) : null,
        versionsBlock(j, drawJob),
        draftBlock(j),
        addBlock(j, drawJob),
        j.status === 'ready' && onProject(j) ? receiptBlock(j, drawJob) : null,
        j.status === 'confirmed' ? deletionNote(j) : null,
        j.status === 'closed' ? closedNote(j) : null,
        moreBlock(more, [
        detailsBlock(j, drawJob),
        teamBlock(j, drawJob),
        sharesBlock(j, (next) => {
          // A revoke answers with the whole list; a new share is added to the list as it is now, so two share
          // actions that overlap cannot drop or double a row.
          const list = typeof next === 'function' ? next(shares) : next;
          shares = list;
          job.shares = list;
          drawJob(job);
          if (!live()) return;
          // The project is read again in the background so Activity shows the share. Only that section is
          // replaced, and only if nothing else redrew the page in the meantime. If the list on the server differs
          // from the one shown, the page is drawn again from the server's.
          const at = draws;
          const mine = api;
          mine.getJob(j.id).then((fresh) => {
            if (api !== mine || !live() || draws !== at) return;
            const sig = (l) => JSON.stringify((l || []).map((s) => [s.id, !!s.active]));
            if (fresh.shares && sig(fresh.shares) !== sig(shares)) { drawJob(fresh); return; }
            if (!fresh.activity) return;
            job.activity = fresh.activity;
            const old = document.querySelector('#main section[aria-labelledby="a-h"]');
            if (old) old.replaceWith(activityBlock(job));
          }).catch(() => { /* the new list alone still shows */ });
        }),
        accessBlock(j),
        open ? issueBlock(j, drawJob) : null,
        j.issues.length ? issuesList(j) : null,
        checkBlock(j, drawJob),
        reviewerBlock(j, drawJob),
        closeBlock(j, drawJob),
        asks.rest,
        activityBlock(j)])));
    }
  }

  // The takeoff's questions, the legend list and the questions on the count. Each one with something still open goes
  // in the Questions for you box at the top, where the legend list and the questions on the count say in one short
  // line how many are left; the others, all answered or marked, go under More as they were.
  function askBlocks(j, redraw, parts) {
    const shut = isFinished(j);
    // The legend list and the questions on the count were deleted with the project's files.
    const gone = !!j.filesDeletedOn;
    const sm = j.symbols;
    const on = {
      q: !shut && j.questions.some((q) => !q.answer),
      lg: !shut && !!sm && sm.n - (sm.ok || 0) - (sm.fixed || 0) > 0,
      qc: !shut && !!j.queries && j.queries.open > 0
    };
    const list = [
      [questionsBlock(j, redraw), on.q],
      [gone ? null : legendBlock(j, parts && parts.symbols, on.lg), on.lg],
      [gone ? null : queriesBlock(j, parts && parts.queries, on.qc), on.qc]
    ].filter(([node]) => node);
    return { open: list.filter(([, on]) => on).map(([node]) => node), rest: list.filter(([, on]) => !on).map(([node]) => node) };
  }
  // A section inside the Questions for you box: its heading one level down.
  function demote(sec) {
    const h = sec.querySelector('h2');
    if (h) h.replaceWith(el('h3', { id: h.id, class: h.className || null, text: h.textContent }));
    return sec;
  }

  // Everything below the top of the project page.
  function moreBlock(state, parts) {
    const box = el('details', { class: 'more', open: state.open || null },
      el('summary', null, el('span', { class: 'more-h', text: t('more_h') }), el('span', { class: 'more-hint', text: t('more_hint') })),
      el('div', { class: 'more-body' }, parts));
    box.addEventListener('toggle', () => { state.open = box.open; });
    return box;
  }

  function backLink() {
    return el('p', { class: 'back' }, el('a', { href: '#/', text: t('all_projects') }));
  }

  function fileLinks(j, files, withNote) {
    if (!files.length) return null;
    // A file added after sending says when and by whom.
    const added = (f) => (f.added ? el('span', { class: 'muted f-added', text: t('tb_added', { date: fmtDate(f.added), by: shortName(f.by || '') }) }) : null);
    // Once the takeoff PC has the files they leave the site's storage. The names stay for the record. Confirming
    // receipt deletes them everywhere, the PC's copy too.
    if (j.inputGone || j.filesDeletedOn) {
      return el('div', null,
        el('ul', { class: 'tb-files' }, files.map((f) => el('li', null,
          el('bdi', { text: f.name }),
          el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }), added(f)))),
        withNote ? el('p', { class: 'muted files-gone', text: j.filesDeletedOn ? t('files_deleted', { date: fmtTime(j.filesDeletedOn) }) : t('files_on_pc', { date: fmtTime(j.inputGone) }) }) : null);
    }
    // Files added after the takeoff PC collected the others: those it has are marked one by one.
    return el('ul', { class: 'tb-files' }, files.map((f) => el('li', null,
      f.gone ? el('bdi', { text: f.name })
        : dlButton(f.name, f.name, fetcher(j.id + '|input|' + f.name, (p, s) => api.readBlob({ id: j.id, part: 'input', name: f.name }, p, s))),
      el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }),
      f.gone ? el('span', { class: 'muted f-gone', text: t('f_on_pc') }) : null,
      added(f))));
  }

  // One cell of the title block or of the project details: a label over its value, or "None".
  function tbCell(label, value, cls) {
    return el('div', { class: 'tb-cell ' + (cls || '') },
      el('span', { class: 'tb-label', text: label }),
      el('span', { class: 'tb-value' }, value || el('span', { class: 'muted', text: t('none') })));
  }

  // The time taken as on the list of projects, on one line: the clock and whether it runs, stands or is done.
  function tookLine(j) {
    const took = timeTaken(j);
    return took ? el('span', { class: 'tb-took-line' }, took[0], ' ', el('span', { class: 'muted', text: took[1].textContent })) : null;
  }

  // The backend's estimate of when the first version is ready (j.eta): made from the files sent, again from the
  // sheets to count once the takeoff PC has read the drawings, and from the devices once its draft count is done. The time is rounded up to the next quarter hour, as in
  // the email. Every project is counted as soon as it is collected, so the estimate stands on its own.
  const etaTime = (iso) => fmtReadyTime(Math.ceil(Date.parse(iso) / 900000) * 900000);
  function etaBasis(e) {
    const b = e.basis || {};
    const what = e.devices ? L.count('devices', e.devices) : e.read ? L.count('sheets', e.toCount) : L.count('files', b.files || 0) + ' (' + (b.bytes < 1048576 ? t('eta_small') : fmtSize(b.bytes)) + ')';
    return listJoin([what, e.scope === 'all' ? t('eta_all') : listJoin((e.scope || []).map(L.scope))]);
  }
  // The same estimate in one sentence, for the note shown on sending.
  function etaSentence(e) {
    return e && e.by && e.total ? t('sent_eta', { time: etaTime(e.by), span: L.span(e.total[0], e.total[1]), basis: etaBasis(e) }) : '';
  }
  // The Expected by cell: the time, how long from sending and what the estimate rests on, and where the project
  // stands: not collected, collected but not started, counting, waiting on answers or the timed manual check. Once
  // the project runs past its estimate the time goes and the cell says so. Shown only with a time or past it: a
  // first version waiting for a manual check that has not been timed shows the time taken instead.
  const hasEta = (j) => heldNow(j) || (!!j.eta && (!!j.eta.by || j.eta.state === 'late'));
  function etaCell(j) {
    const e = j.eta;
    const note = (k, p) => el('span', { class: 'tb-eta-note muted', text: t(k, p) });
    // Counted already: it goes out when the answers or files are in, and at this time at the latest.
    if (heldNow(j)) {
      return tbCell(t('tb_expected'), el('span', { class: 'tb-eta' },
        el('span', { class: 'tb-eta-by', text: t('eta_held', { time: fmtTime(j.held.until) }) }),
        note(j.answersDue ? 'eta_held_note' : 'eta_held_files')), 'tb-expected');
    }
    const head = e.state === 'late' ? t('eta_late') : t('eta_by', { time: etaTime(e.by) });
    const where = e.state === 'late' ? note('eta_late_note', { basis: etaBasis(e) })
      : e.state === 'check' ? note('eta_check_in', { d: L.duration(e.checkHours) })
      : e.state === 'collect' ? note('eta_collect')
      : e.state === 'start' ? note('eta_start')
      : e.state === 'asking' ? note('eta_asking')
      : note(e.read ? 'eta_read' : 'eta_counting');
    const check = e.state === 'check' || e.state === 'late' ? null
      : e.check === 'out' ? note('eta_check_out') : e.check === 'in' ? note('eta_check_in', { d: L.duration(e.checkHours) }) : null;
    // While the project waits on the takeoff PC (to collect it, to start or while counting) and the PC is off.
    const off = ['collect', 'start', 'counting'].includes(e.state) ? pcOffLine('span', 'tb-eta-note tb-eta-off warn-line', ['eta_pc_off']) : null;
    return tbCell(t('tb_expected'), el('span', { class: 'tb-eta' },
      el('span', { class: 'tb-eta-by', text: head }),
      e.total ? note('eta_span_line', { span: L.span(e.total[0], e.total[1]), basis: etaBasis(e) }) : null,
      where, off, check), 'tb-expected');
  }

  // The top of the project page: the name and number, the client, the status, the date it is needed by, and when it
  // is expected while the first version is on its way or, with no estimate, the time taken so far on one line. Everything else is in Project details.
  function titleBlock(j) {
    return el('section', { class: 'titleblock', 'aria-label': t('tb_label') },
      el('div', { class: 'tb-head' },
        // The name is isolated inside the heading, so in Arabic an English name still lines up with the page.
        el('h1', { class: 'tb-project' }, el('bdi', { text: j.project })),
        el('div', { class: 'tb-no' }, el('span', { class: 'tb-label', text: t('tb_no') }), el('span', { class: 'tb-id', dir: 'ltr', text: j.id }))),
      el('div', { class: 'tb-grid tb-top' },
        tbCell(t('tb_client'), j.client ? el('bdi', { text: j.client }) : null),
        tbCell(t('tb_status'), statusTag(j)),
        tbCell(t('tb_due'), j.due ? dueCell(j) : null),
        hasEta(j) ? etaCell(j) : tookCell(j)));
  }
  // The time taken, for a project with no estimate shown. A project that waits on the takeoff PC (sent, or counting
  // a later version) says so while the PC is off.
  function tookCell(j) {
    const took = tookLine(j);
    const off = took && ['received', 'counting'].includes(j.status) ? pcOffLine('span', 'tb-eta-note tb-took-off warn-line', ['job_pc_off']) : null;
    return tbCell(t('tb_time'), took ? [took, off] : null, 'tb-took');
  }

  // The rest of what was sent and what happened to it, at the top of More, in the title block's cells.
  function detailsGrid(j) {
    const cell = tbCell;
    const list = (arr) => (arr.length ? listNodes(arr) : null);
    const drawings = j.files.filter((f) => f.kind !== 'document');
    const docs = j.files.filter((f) => f.kind === 'document');
    return el('div', { class: 'tb-grid job-details' },
      cell(t('tb_sent_by'), ltr(j.sentBy)),
      cell(t('tb_date'), j.dateGiven ? fmtDay(j.dateGiven) : null),
      cell(t('tb_recorded'), fmtTime(j.sentOn)),
      (cfg.units || []).length ? cell(t('tb_unit'), j.unit ? unitName(j.unit) || j.unit : null) : null,
      cell(t('tb_time'), timeBlock(j), 'tb-wide'),
      cell(t('tb_scope'), j.scopeFind === 'all' ? t('tb_scope_find') : listJoin(j.scope.map(L.scope)), 'tb-wide'),
      cell(t('tb_legend'), j.legend ? t('tb_legend_' + j.legend) : null),
      cell(t('tb_rfp'), j.rfp ? t('tb_rfp_' + j.rfp) : null),
      cell(t('tb_check'), checkCell(j), 'tb-wide'),
      cell(t('tb_team'), list(j.team), 'tb-wide'),
      cell(t('tb_specs'), j.specsFrom === 'documents' ? t('tb_specs_docs') : specsText(j.specs), 'tb-wide'),
      cell(t('tb_products'), productsText(j), 'tb-full'),
      cell(t('tb_notes'), j.notes ? el('bdi', { class: 'pre', text: j.notes }) : null, 'tb-full'),
      cell(t('tb_files'), fileLinks(j, drawings, true), 'tb-full'),
      cell(t('tb_docs'), fileLinks(j, docs, !drawings.length), 'tb-full'));
  }

  // Whether a reviewer checks each version before the team gets it, with a switch for the sender, a reviewer or
  // someone who reaches the project through their position, except while a version waits for the check or once the
  // project is confirmed or closed.
  function checkCell(j, redraw) {
    const on = j.reviewCheck !== false;
    const text = el('span', { text: t(on ? 'tb_check_on' : 'tb_check_off') });
    const may = mayDecide(j) && j.status !== 'checking' && !isFinished(j);
    if (!may || !redraw) return text;
    const msg = el('div');
    const btn = el('button', { type: 'button', class: 'link tb-switch', text: t(on ? 'tb_check_stop' : 'tb_check_start'), onclick: async () => {
      btn.disabled = true;
      try {
        redraw(await api.setReviewCheck(j.id, !on));
        say(t(on ? 'tb_check_off' : 'tb_check_on'));
      } catch (err) { btn.disabled = false; msg.replaceChildren(errorBox(err)); }
    } });
    return el('div', { class: 'tb-check' }, text, ' ', btn, msg);
  }

  function specsText(specs) {
    const parts = cfg.specDefaults.filter((d) => specs && specs[d.key] != null)
      .map((d) => L.spec(d.key) + ' ' + specs[d.key] + ' ' + L.unit(d.unit));
    return parts.length ? listJoin(parts) : t('company_defaults');
  }

  function productsText(j) {
    const chosen = Object.entries(j.products || {}).filter(([, p]) => p && (p.maker || p.model));
    if (!chosen.length) return t('decide_rfp');
    return el('ul', { class: 'plain' }, chosen.map(([k, p]) => el('li', null, L.slot(k) + ': ', ltr([p.maker, p.model].filter(Boolean).join(' ')))));
  }

  // What a finished version waits for, and by when it goes out anyway. Above the questions when there are any.
  function heldNote(j) {
    const asks = !!j.answersDue;   // the legend list can be open with no question left
    const files = (j.later || []).some((w) => w === 'drawings' || w === 'documents');
    return el('p', { class: 'held-note', text: t(asks ? (files ? 'held_both' : 'held_answers') : 'held_files', { n: j.held.v, date: fmtTime(j.held.until) }) });
  }

  function track(j) {
    // The order the work runs in: received, counting, the app's check of its own work, ready, the manual check when
    // one was asked for, changes if necessary, confirmed and the files deleted. Once a version is out, the project
    // sits at changes: the team reports an issue or confirms, and a version being made again is a change. A closed
    // project ends at closed in place of confirmed, and the steps it never reached say so.
    const acts = j.activity || [];
    const closed = j.status === 'closed';
    // The first version out: ready from the app, or released when an older record has no ready line.
    const firstReady = acts.findIndex((a) => a.kind === 'ready' || a.kind === 'released');
    const again = firstReady >= 0 && ['received', 'counting', 'questions'].includes(j.status);
    const stage = j.timing ? j.timing.stage : '';
    const now = j.status === 'confirmed' ? 'tr_confirmed'
      : closed ? 'tr_closed'
      : j.status === 'checking' ? 'tr_manual'
      : j.status === 'ready' || again ? 'tr_changes'
      : stage === 'appcheck' ? 'tr_appcheck'
      : j.status === 'received' || j.status === 'awaiting' ? 'tr_received' : 'tr_counting';
    const steps = ['tr_received', 'tr_counting', 'tr_appcheck', 'tr_ready', 'tr_manual', 'tr_changes', closed ? 'tr_closed' : 'tr_confirmed', 'tr_deleted'];
    const at = steps.indexOf(now);
    // The two steps that do not always happen: passed without happening, or still to come only if needed.
    const happened = {
      tr_manual: j.status === 'checking' || acts.some((a) => a.kind === 'released' && a.by && !a.auto),
      tr_changes: firstReady >= 0 && acts.slice(firstReady).some((a) => a.kind === 'sentback' || a.kind === 'issue')
    };
    // The latest version went to the team with its manual check skipped.
    const lastRelease = acts.filter((a) => a.kind === 'released').pop();
    const skippedLast = !!(lastRelease && lastRelease.skipped);
    const did = (kinds) => acts.some((a) => kinds.includes(a.kind));
    const unreached = closed ? {
      tr_counting: !did(['counting', 'appcheck', 'questions', 'symbols', 'queries', 'ready', 'released']),
      tr_appcheck: !did(['appcheck', 'ready', 'released']),
      tr_ready: firstReady < 0, tr_manual: firstReady < 0, tr_changes: firstReady < 0
    } : {};
    // What a step already passed says when it did not happen as usual.
    const passed = (s) => (unreached[s] ? 'tr_not_reached'
      : s === 'tr_manual' && skippedLast ? 'tr_skipped'
      : s in happened && !happened[s] ? (s === 'tr_manual' ? 'tr_not_asked' : 'tr_none') : '');
    // Confirming receipt deletes the files at once: that step is done as soon as the project is confirmed.
    const doneWith = (s) => s === 'tr_deleted' && !!j.filesDeletedOn;
    const sub = (s, i) => {
      if (i > at && doneWith(s)) return el('span', { class: 'track-sub', text: t('tr_at_confirm') });
      if (i === at) {
        if (j.status === 'questions') return el('span', { class: 'track-flag', text: t('tr_flag') });
        if (j.status === 'awaiting') return el('span', { class: 'track-flag', text: t('tr_flag_awaiting') });
        if (s === 'tr_changes') return el('span', { class: 'track-flag', text: again ? t('tr_flag_next', { n: j.versions.length + 1 }) : t('tr_flag_ready') });
        return null;
      }
      if (i < at) return passed(s) ? el('span', { class: 'track-sub', text: t(passed(s)) }) : null;
      if (!(s in happened) || happened[s]) return null;
      return s === 'tr_manual' && j.reviewCheck !== false ? null : el('span', { class: 'track-sub', text: t(s === 'tr_manual' ? 'tr_if_asked' : 'tr_if_needed') });
    };
    return el('ol', { class: 'track', 'aria-label': t('tr_label') }, steps.map((s, i) => el('li', {
      class: i < at ? (passed(s) ? 'past missed' : 'past') : i === at ? 'now' : doneWith(s) ? 'past' : null, 'aria-current': i === at ? 'step' : null
    }, el('span', { text: t(s) }), sub(s, i))));
  }

  // How long a version's files stay on the site. The person who started the project can switch between 24 and
  // 72 hours while the files are still there.
  function keptLine(j, v, redraw) {
    if (j.filesDeletedOn) return el('p', { class: 'hint v-kept', text: t('v_files_deleted', { date: fmtTime(j.filesDeletedOn) }) });
    if (v.filesGoneOn) return el('p', { class: 'hint v-kept', text: t('v_files_gone', { date: fmtDate(v.filesGoneOn) }) });
    // The latest version of a closed project stays until the project is deleted.
    if (j.status === 'closed' && v.v === j.versions.length && j.deleteOn) return el('p', { class: 'hint v-kept', text: t('v_files_until', { date: fmtDate(j.deleteOn) }) });
    const hours = keptHours(v);
    const text = v.receivedOn ? t('v_files_until', { date: fmtTime(Date.parse(v.receivedOn) + hours * 3600000) }) : t('v_files_wait', { hours });
    if (j.sentBy !== user.email || !redraw) return el('p', { class: 'hint v-kept', text });
    const other = hours === 24 ? 72 : 24;
    const msg = el('span');
    const btn = el('button', { type: 'button', class: 'link', text: t('v_keep_' + other), onclick: async () => {
      // Going down to 24 hours more than 24 hours after the version was opened removes the files at once.
      if (other === 24 && v.receivedOn && Date.parse(v.receivedOn) + 24 * 3600000 <= Date.now() && !confirm(t('v_keep_now', { n: v.v }))) return;
      btn.disabled = true;
      msg.replaceChildren();
      try {
        redraw(await api.setKeepHours(j.id, v.v, other));
        say(t('v_keep_say', { n: v.v, hours: other }));
      } catch (err) {
        msg.replaceChildren(' ', el('span', { class: 'error', role: 'alert', text: errText(err) }));
        btn.disabled = false;
      }
    } });
    return el('p', { class: 'hint v-kept' }, text, ' ', btn, msg);
  }

  function versionsBlock(j, redraw) {
    const visible = j.versions;
    const contents = (v) => [v.lines ? L.count('lines', v.lines) : null, v.pageCount && !v.filesGoneOn ? L.count('pages', v.pageCount) : null].filter(Boolean);
    const fetchFor = (v) => (f) => fetcher(j.id + '|' + v.v + '|file|' + f.name, (p, s) => api.readBlob({ id: j.id, v: v.v, part: 'file', name: f.name }, p, s));
    const left = (v) => v.files.filter((f) => !f.gone);
    const unreleased = (v) => !!user.reviewer && j.status === 'checking' && v.v === j.versions.length;
    const body = visible.length
      ? el('table', { class: 'revs' },
          el('thead', null, el('tr', null, ['v_col', 'v_issued', 'v_files', 'v_note'].map((h) => el('th', { scope: 'col', text: t(h) })), el('th', { scope: 'col', class: 'sr-col' }, el('span', { class: 'sr-only', text: t('v_view') })))),
          el('tbody', null, visible.slice().reverse().map((v) => el('tr', { class: unreleased(v) ? 'row-check' : notChecked(v) ? 'row-unchecked' : null },
            el('td', { class: 'rev-cell', 'data-label': t('v_col') }, revMark(v.v), v.draft ? draftMark(j) : null, notChecked(v) ? uncheckedMark(v) : null),
            el('td', { 'data-label': t('v_issued'), text: fmtDate(v.issuedOn) }),
            el('td', { 'data-label': t('v_files') },
              contents(v).length ? el('p', { class: 'v-contents', text: listJoin(contents(v)) }) : null,
              el('details', { class: 'v-files' },
                el('summary', { text: t('v_files') + ' (' + v.files.length + ')' }),
                el('ul', { class: 'dl' }, v.files.map((f) => fileRow(f, fetchFor(v)(f))))),
              unreleased(v) ? null : notChecked(v) ? uncheckedLine(v, 'hint v-kept') : keptLine(j, v, redraw)),
            el('td', { 'data-label': t('v_note') }, v.note ? el('bdi', { text: v.note }) : ''),
            el('td', { class: 'v-actions' },
              j.filesDeletedOn ? null : el('a', { class: 'btn btn-small', href: '#/job/' + j.id + '/v/' + v.v + (unreleased(v) ? '/check' : ''), text: unreleased(v) ? t('rv_view', { n: v.v }) : t('v_view') }),
              left(v).length > 1 ? allButton(left(v), fetchFor(v), 'btn btn-quiet btn-small', zipNameOf(j.project, v)) : null)))))
      : el('p', { class: 'empty', text: j.status === 'checking' ? t('v_checking') : t('v_none') });
    return el('section', { class: 'block', 'aria-labelledby': 'v-h' },
      el('h2', { id: 'v-h', text: t('versions') }),
      visible.length ? caution() : null,
      draftNow(j) && !isFinished(j) ? el('p', { class: 'hint draft-hint', text: t('v_draft_hint', { n: j.versions.length }) }) : null,
      uncheckedFor(visible[visible.length - 1]) ? el('p', { class: 'hint unchecked-hint', text: t('v_unchecked_hint', { n: visible[visible.length - 1].v }) }) : null,
      body);
  }

  // ---------- the draft count before V1 ----------

  // The first version issued after the draft count was sent, among the versions the person sees. It replaces the draft.
  const draftReplacedBy = (j) => (j.machineDraft ? (j.versions || []).find((v) => v.issuedOn >= j.machineDraft.sentOn) || null : null);

  // What the draft count is, said alike on the project page and on its own page: a first count by the machine that no
  // one has checked, which the counting team checks before the next version; once a version came after it, that the
  // version replaced it.
  function draftLabel(j) {
    const by = draftReplacedBy(j);
    if (by) {
      return [el('p', { class: 'md-label' }, el('span', { class: 'md-mark md-replaced', text: t('md_replaced_tag', { n: by.v }) })),
        el('p', { class: 'hint md-why' }, tn('md_replaced', { n: by.v, when: fmtDate(by.issuedOn) }))];
    }
    const before = (j.versions || []).filter((v) => v.issuedOn < j.machineDraft.sentOn).length;
    return [el('p', { class: 'md-label' }, el('span', { class: 'md-mark', text: t('md_label') })),
      el('p', { class: 'hint md-why', text: before ? t('md_why_next', { n: before }) : t('md_why') })];
  }

  const draftSum = (d) => [t('md_sum', { marks: d.marks, families: d.families }), d.held ? t('md_held_sum', { n: d.held, marks: d.heldMarks }) : '',
    t('md_sheets', { read: Math.max(0, d.sheets - (d.notRead || 0)), n: d.sheets })].filter(Boolean).join(' ');

  // On the project page, under the versions: the draft count the takeoff PC sent, with a link to read it.
  function draftBlock(j) {
    const d = j.machineDraft;
    if (!d || j.filesDeletedOn) return null;
    return el('section', { class: 'block md-block', 'aria-labelledby': 'md-h' },
      el('h2', { id: 'md-h', text: t('md_title') }),
      draftLabel(j),
      el('p', { class: 'md-sum', text: draftSum(d) }),
      el('p', { class: 'muted md-made', text: t('md_made', { when: fmtTime(d.sentOn) }) }),
      el('p', { class: 'send-row' }, el('a', { class: 'btn btn-quiet btn-small', href: '#/job/' + j.id + '/draft', text: t('md_open') })));
  }

  let draftTab = 'families';

  // The draft count on a page of its own: the families with their pictures and counts per sheet, the held ones apart,
  // and the marked sheets in the drawing viewer. It is no version: no number, no BOQ and no file to download.
  async function renderDraft(id) {
    setTitle(id + ' ' + t('md_title'));
    const live = stillHere();
    mount(shell('projects', el('p', { class: 'muted', text: t('loading') })));
    let job;
    let data;
    try {
      [job, data] = await Promise.all([api.getJob(id), api.getDraft(id)]);
    } catch (err) {
      if (live()) mount(shell('projects', backLink(), el('h1', { dir: 'ltr', text: id }), errorBox(err)));
      return;
    }
    if (!live()) return;
    setTitle(job.project + ', ' + t('md_title'));
    const tabs = ['families'].concat(data.pages.length ? ['drawings'] : []);
    if (!tabs.includes(draftTab)) draftTab = tabs[0];
    const panel = el('div', { class: 'vw-panel', role: 'tabpanel', id: 'md-panel', tabindex: '0' });
    const tabBtns = tabs.map((k) => el('button', {
      type: 'button', role: 'tab', id: 'md-tab-' + k, class: 'vw-tab', 'aria-controls': 'md-panel',
      onclick: () => show(k),
      onkeydown: (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const step = (e.key === 'ArrowRight') === (L.lang !== 'ar') ? 1 : -1;
        const to = (tabs.indexOf(k) + step + tabs.length) % tabs.length;
        show(tabs[to]);
        tabBtns[to].focus();
      }
    }, t(k === 'families' ? 'md_tab_families' : 'md_tab_drawings')));
    function show(k) {
      draftTab = k;
      tabBtns.forEach((b, i) => {
        b.setAttribute('aria-selected', tabs[i] === k ? 'true' : 'false');
        b.tabIndex = tabs[i] === k ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', 'md-tab-' + k);
      panel.replaceChildren(k === 'families' ? draftFamilies(data)
        : pagesPanel({ key: id + '|draft|' + data.sentOn, page: (name) => api.readBlob({ id, part: 'draft', name }) }, data.pages, []));
    }
    mount(shell('projects', el('article', { class: 'viewer md-view', 'aria-labelledby': 'md-title' },
      el('p', { class: 'back' }, el('a', { href: '#/job/' + id, text: t('vw_back') })),
      el('header', { class: 'vw-head' },
        el('h1', { id: 'md-title' }, el('bdi', { text: job.project }), ' ', el('span', { class: 'md-h-sub', text: t('md_title') })),
        el('p', { class: 'vw-meta' }, ltr(job.id), ', ', t('md_made', { when: fmtTime(data.sentOn) }))),
      job.machineDraft ? el('div', { class: 'md-note', role: 'note' }, draftLabel(job), el('p', { class: 'hint', text: t('md_not_version') })) : null,
      el('p', { class: 'md-sum', text: job.machineDraft ? draftSum(job.machineDraft) : '' }),
      el('div', { class: 'vw-tabs', role: 'tablist', 'aria-label': t('md_title') }, tabBtns),
      panel)));
    show(draftTab);
  }

  // The families of the draft count in a table, each with its picture, what it looks like and its count per sheet; the
  // families the machine held back follow under a heading of their own, with why each was held; then the sheets it
  // could not read.
  function draftFamilies(d) {
    const sheet = (s) => el('bdi', { dir: 'ltr', text: s });
    const perSheet = (f) => {
      const keys = Object.keys(f.sheets || {});
      return keys.length ? el('ul', { class: 'md-per' }, keys.map((s) => el('li', null, sheet(s), ': ', String(f.sheets[s])))) : el('span', { class: 'muted', text: t('none') });
    };
    const pic = (f) => (f.pic
      ? el('span', { class: 'lg-pic md-pic' }, el('img', { src: f.pic, alt: t('md_pic_of', { code: f.code }) }))
      : el('span', { class: 'lg-pic lg-nopic md-pic', text: t('lg_no_pic') }));
    const table = (list, held) => el('table', { class: 'register md-table' },
      el('thead', null, el('tr', null, ['md_col_pic', 'md_col_family', 'md_col_count', 'md_col_sheets'].map((h) => el('th', { scope: 'col', text: t(h) })))),
      el('tbody', null, list.map((f) => el('tr', null,
        el('td', { 'data-label': t('md_col_pic') }, pic(f)),
        el('td', { 'data-label': t('md_col_family') },
          el('p', { class: 'md-code' }, ltr(f.code)),
          f.describe ? el('p', null, el('bdi', { text: f.describe })) : null,
          f.title ? el('p', { class: 'muted' }, tn('md_titled', { title: f.title })) : null,
          held && f.note ? el('p', { class: 'hint' }, el('bdi', { text: f.note })) : null),
        el('td', { class: 'num', 'data-label': t('md_col_count') }, String(f.count)),
        el('td', { 'data-label': t('md_col_sheets') }, perSheet(f))))));
    const notRead = d.sheets.filter((s) => s.error);
    return el('div', { class: 'md-panel' },
      d.families.length ? table(d.families, false) : el('p', { class: 'empty', text: t('md_none') }),
      d.held.length ? el('section', { class: 'md-held', 'aria-labelledby': 'md-held-h' },
        el('h2', { id: 'md-held-h', text: t('md_held_title') }),
        el('p', { class: 'hint', text: t('md_held_hint') }),
        table(d.held, true)) : null,
      notRead.length ? el('section', { class: 'md-notread', 'aria-labelledby': 'md-nr-h' },
        el('h2', { id: 'md-nr-h', text: t('md_not_read') }),
        el('ul', null, notRead.map((s) => el('li', null, sheet(s.id), ' (', el('bdi', { text: s.error }), ')')))) : null);
  }

  function dateGivenField(id) {
    const box = dateBox(id);
    return { box, node: field(id, t('f_date_given'), box, t('f_date_given_hint')) };
  }

  function questionsBlock(j, redraw) {
    if (!j.questions.length) return null;
    // Once the project is closed, a question left open stays unanswered.
    const shut = isFinished(j);
    const open = shut ? [] : j.questions.filter((q) => !q.answer);
    const boxes = {};
    const msg = el('div');
    const date = dateGivenField('q-date');
    const btn = el('button', { class: 'btn', type: 'submit', text: t('q_send') });
    const form = el('form', { class: 'qs', novalidate: true, onsubmit: async (e) => {
      e.preventDefault();
      const answers = {};
      for (const [id, box] of Object.entries(boxes)) answers[id] = box.value;
      const bad = !Object.values(answers).some((a) => a.trim()) ? [Object.values(boxes)[0], t('q_empty')]
        : !dateOk(date.box.value) ? [date.box, t('p_date')] : null;
      const errs = bad ? errorBox(new Error(bad[1])) : null;
      msg.replaceChildren(errs || '');
      flagFields(e.target, bad ? [bad[0]] : [], errs);
      if (bad) return;
      btn.disabled = true;
      try { redraw(await api.answerQuestions(j.id, answers, date.box.value)); say(t('q_say')); } catch (err) { msg.replaceChildren(errorBox(err)); btn.disabled = false; }
    } },
    el('ol', { class: 'q-list' }, j.questions.map((q) => {
      const box = el('textarea', { id: 'a-' + q.id, rows: '2', dir: 'auto', maxlength: '2000' });
      if (!q.answer) boxes[q.id] = box;
      return el('li', null,
        el('p', { class: 'q-text', dir: 'auto', text: q.text }),
        q.files && q.files.length ? el('div', { class: 'q-files' },
          el('p', { class: 'muted q-files-h', text: t('q_files') }),
          el('ul', { class: 'dl' }, q.files.map((f) => fileRow(f, fetcher(j.id + '|ask|' + q.id + '|' + f.name, (p, s) => api.readBlob({ id: j.id, part: 'ask', q: q.id, name: f.name }, p, s)))))) : null,
        q.answer
          ? el('p', { class: 'q-answer' }, el('span', { class: 'muted', text: t('q_answered') + ' ' }), el('bdi', { text: q.answer }),
              q.answerDate ? el('span', { class: 'muted' }, ' (', t('date_given', { date: fmtDay(q.answerDate) }), ')') : null)
          : shut ? el('p', { class: 'q-answer muted', text: t(j.status === 'confirmed' ? 'q_unanswered_confirmed' : 'q_unanswered') })
          : el('div', null, el('label', { class: 'sr-only', for: 'a-' + q.id, text: t('q_answer') }), box));
    })),
    open.length ? el('div', { class: 'date-send' }, date.node, btn) : null,
    msg);
    return el('section', { class: 'block block-ask', 'aria-labelledby': 'q-h' },
      el('h2', { id: 'q-h', text: open.length || (shut && j.questions.some((q) => !q.answer)) ? t('q_title') : t('q_done') }),
      // On a ready project the questions hold nothing: its version stays to download and to confirm.
      open.length ? el('p', { class: 'hint', text: j.status === 'ready' ? t('q_hint_ready', { n: j.versions.length }) : t('q_hint') }) : null,
      form);
  }

  function receiptBlock(j, redraw) {
    const msg = el('div');
    const n = j.versions.length;
    const days = L.days(cfg.deleteAfterDays);
    const date = dateGivenField('r-date');
    const btn = el('button', { class: 'btn', type: 'button', text: t('r_btn'), onclick: async () => {
      const scope = btn.closest('section') || document.body;
      if (!dateOk(date.box.value)) { const errs = errorBox(new Error(t('p_date'))); msg.replaceChildren(errs); flagFields(scope, [date.box], errs); return; }
      flagFields(scope, []);
      msg.replaceChildren();
      if (!confirm(t('r_confirm', { n, days }))) return;
      btn.disabled = true;
      try { redraw(await api.confirmReceipt(j.id, date.box.value)); say(t('r_say')); } catch (err) { msg.replaceChildren(errorBox(err)); btn.disabled = false; }
    } });
    const by = unconfirmedDeleteOn(j);
    const left = by ? daysUntil(by) : 0;
    // Confirming deletes every file at once, so the files of the version still on the site are offered here first.
    // A link-styled button: the block's one button is the one that confirms.
    const last = j.versions[n - 1];
    const still = last ? last.files.filter((f) => !f.gone) : [];
    const fetchFor = (f) => fetcher(j.id + '|' + n + '|file|' + f.name, (p, s) => api.readBlob({ id: j.id, v: n, part: 'file', name: f.name }, p, s));
    return el('section', { class: 'block block-receipt', 'aria-labelledby': 'r-h' },
      el('h2', { id: 'r-h', text: t('r_title') }),
      el('p', null, tn('r_body', { n, days })),
      still.length ? el('p', { class: 'r-dl' }, t('r_dl', { n }), ' ', allButton(still, fetchFor, 'link', j.project + ' V' + n)) : null,
      by ? el('p', { class: left <= 7 ? 'clock clock-near' : 'clock' },
        tn(left <= 0 ? 'r_clock_today' : 'r_clock', { date: fmtDate(by), days: L.days(cfg.unconfirmedDeleteDays), n, left: L.days(left) }))
        : el('p', { class: 'hint', text: t('r_clock_wait', { n, days: L.days(cfg.unconfirmedDeleteDays) }) }),
      el('div', { class: 'date-send' }, date.node, btn), msg);
  }

  // A closed project: who closed it and when, the note they left, and when the rest of it is deleted.
  function closedNote(j) {
    const left = daysUntil(j.deleteOn);
    const when = left <= 0 ? t('d_today') : left === 1 ? t('d_tomorrow') : t('d_in', { days: L.days(left) });
    return el('section', { class: 'block block-receipt', 'aria-labelledby': 'cl-done-h' },
      el('h2', { id: 'cl-done-h', text: t('cl_title') }),
      el('p', null, tn('cl_body', { by: ltr(j.closedBy || ''), a: fmtDate(j.closedOn), b: fmtDate(j.deleteOn), when })),
      j.closeNote ? el('p', null, tn('cl_note', { note: el('bdi', { class: 'pre', text: j.closeNote }) })) : null,
      j.keepForTesting ? el('p', { class: 'hint', text: t('d_keep') }) : null);
  }

  // Asks on the page before a step that cannot be undone, in place of the browser's confirm(): the words, any field
  // that goes with them, the button that does it and Cancel, which hands the keyboard back to the button that
  // opened the panel.
  let askSeq = 0;
  function askFirst(slot, opener, lines, extra, yesText, onYes) {
    const id = 'ask-' + (++askSeq);
    const msg = el('div');
    const yes = el('button', { type: 'button', class: 'btn', text: yesText });
    const cancel = el('button', { type: 'button', class: 'link', text: t('pd_cancel'), onclick: () => {
      slot.replaceChildren();
      if (opener.isConnected) opener.focus();
    } });
    yes.addEventListener('click', async () => {
      yes.disabled = true;
      cancel.disabled = true;
      msg.replaceChildren();
      try {
        await onYes();
      } catch (err) {
        yes.disabled = false;
        cancel.disabled = false;
        msg.replaceChildren(errorBox(err));
      }
    });
    slot.replaceChildren(el('div', { class: 'ask-first', role: 'group', 'aria-labelledby': id },
      lines.filter(Boolean).map((text, i) => el('p', { id: i === 0 ? id : null, text })),
      extra, el('div', { class: 'send-row' }, yes, cancel), msg));
    yes.focus();
  }

  // Skipping the manual check of version n: the team gets it as the takeoff PC sent it.
  // unsent gives a line for what a reviewer wrote and has not sent, and done runs once the skip is through.
  function skipButton(j, n, redraw, cls, unsent, done) {
    const slot = el('div', { class: 'ask-slot' });
    const btn = el('button', { type: 'button', class: cls, text: t('sk_btn'), onclick: () => askFirst(slot, btn, [t('sk_ask', { n }), unsent ? unsent() : ''], null, t('sk_yes'), async () => {
      const next = await api.skipCheck(j.id, n);
      if (done) done();
      redraw(next);
      say(t('sk_say', { n }));
    }) });
    return [btn, slot];
  }

  // The manual check under More: the switch that asks for it or stops asking, and, for the sender, a manager or a
  // director while a version waits for the check, the skip. Staff on the project already have that version, marked as
  // not checked yet; shares outside the company do not. A reviewer has the same skip beside release and send back.
  function checkBlock(j, redraw) {
    if (mayDecide(j) && j.status !== 'checking' && !isFinished(j)) {
      return el('section', { class: 'block', 'aria-labelledby': 'mc-h' },
        el('h2', { id: 'mc-h', text: t('tb_check') }),
        checkCell(j, redraw));
    }
    return skipBlock(j, redraw);
  }

  function skipBlock(j, redraw) {
    if (j.status !== 'checking' || user.reviewer || !mayDecide(j)) return null;
    const n = seesCheck(j) ? j.versions.length : j.versions.length + 1;
    return el('section', { class: 'block', 'aria-labelledby': 'sk-h' },
      el('h2', { id: 'sk-h', text: t('sk_title') }),
      el('p', { class: 'hint', text: t('sk_wait', { n }) }),
      skipButton(j, n, redraw, 'btn btn-quiet'));
  }

  // Closing a project nobody needs counted any more, with a note for the others on it. It cannot be reopened.
  function closeBlock(j, redraw) {
    if (!CLOSABLE.includes(j.status) || !mayDecide(j)) return null;
    const slot = el('div', { class: 'ask-slot' });
    // The version the others will have. One waiting for the check goes to them on closing; staff who see it now have
    // it marked as not checked yet.
    const n = j.status === 'checking' && !seesCheck(j) ? j.versions.length + 1 : j.versions.length;
    const btn = el('button', { type: 'button', class: 'btn btn-quiet', text: t('cl_btn'), onclick: () => {
      const date = fmtDate(new Date(Date.now() + cfg.deleteAfterDays * DAY).toISOString());
      const note = el('textarea', { id: 'close-note', rows: '3', dir: 'auto', maxlength: String(CLOSE_NOTE_MAX), 'aria-describedby': 'close-note-hint' });
      const field = el('div', { class: 'field' },
        el('label', { for: 'close-note', text: t('cl_note_label') }),
        el('p', { id: 'close-note-hint', class: 'hint', text: t('cl_note_hint', { max: CLOSE_NOTE_MAX.toLocaleString(L.locale()) }) }),
        note);
      askFirst(slot, btn, [
        n ? t('cl_ask', { project: j.project, n, date }) : t('cl_ask_none', { project: j.project, date }),
        j.status === 'checking' ? t('cl_ask_check', { n }) : ''
      ], field, t('cl_yes'), async () => {
        redraw(await api.closeProject(j.id, note.value.trim()));
        say(t('cl_say'));
      });
    } });
    return el('section', { class: 'block', 'aria-labelledby': 'cl-h' },
      el('h2', { id: 'cl-h', text: t('cl_h') }),
      el('p', { class: 'hint', text: t('cl_hint') }),
      btn, slot);
  }

  // The longest note someone can leave when they close a project, as the backend's maxCloseNote.
  const CLOSE_NOTE_MAX = 1000;

  function deletionNote(j) {
    if (j.filesDeletedOn) {
      return el('section', { class: 'block block-receipt', 'aria-labelledby': 'd-h' },
        el('h2', { id: 'd-h', text: t('d_title') }),
        el('p', null, t('d_gone', { a: j.confirmDate ? fmtDay(j.confirmDate) : fmtDate(j.confirmedOn), b: fmtTime(j.filesDeletedOn) })),
        j.keepForTesting ? el('p', { class: 'hint', text: t('d_kept') }) : null);
    }
    const left = daysUntil(j.deleteOn);
    const when = left <= 0 ? t('d_today') : left === 1 ? t('d_tomorrow') : t('d_in', { days: L.days(left) });
    return el('section', { class: 'block block-receipt', 'aria-labelledby': 'd-h' },
      el('h2', { id: 'd-h', text: t('d_title') }),
      el('p', null, tn('d_body', { a: j.confirmDate ? fmtDay(j.confirmDate) : fmtDate(j.confirmedOn), b: fmtDate(j.deleteOn), when })),
      j.keepForTesting ? el('p', { class: 'hint', text: t('d_keep') }) : null);
  }

  // ---------- concerns: points on the pages of a version ----------

  // A send-back or an issue can carry concerns besides its general text: each on the page of the drawing the person was
  // looking at, with a numbered pin on the spot or without one. They are numbered in the order they were added, and a
  // pin carries its concern's number. The backend takes at most CONCERN_MAX, each up to CONCERN_TEXT_MAX characters,
  // and the general text with every concern within REVIEW_NOTE_MAX.
  const CONCERN_MAX = 50;
  const CONCERN_TEXT_MAX = 2000;
  function concernDraft(id, kind, v) {
    const key = id + '|' + kind;
    let d = concernDrafts.get(key);
    if (!d || d.v !== v) {
      d = { key, v, list: [], text: '', subs: new Set() };
      concernDrafts.set(key, d);
    }
    return d;
  }
  // Each part that shows a draft hears its changes until the next page is drawn, even while it is put aside, as the
  // check view does with the parts of its side panel.
  function watchDraft(d, fn) {
    d.subs.add(fn);
  }
  const draftChanged = (d) => [...d.subs].forEach((fn) => fn());
  // A concern typed but not added yet (d.open) joins the list when its page goes away, so the words are not lost.
  const settleOpen = (d) => {
    if (d.open && d.list.length < CONCERN_MAX) d.list.push(d.open);
    d.open = null;
  };
  const draftTotal = (d, text) => String(text || '').trim().length + d.list.reduce((n, c) => n + c.text.length, 0);
  const draftPayload = (d) => d.list.map((c) => {
    const out = { v: d.v, page: c.page, label: c.label, text: c.text };
    if (c.x != null) { out.x = c.x; out.y = c.y; }
    return out;
  });
  const pageName = (p) => (p ? p.label || p.name : '');

  // The concerns of a draft, in the form that sends them: each with its sheet, its pin number and its text, to edit or
  // remove before sending. empty says how to add one where the form is; open links to the drawings from a page that has
  // none.
  function concernList(d, opts) {
    const box = el('div', { class: 'ct-box', role: 'group', 'aria-labelledby': 'ct-h-' + opts.id });
    let editing = -1;
    function item(c, k) {
      const n = k + 1;
      const where = el('span', { class: 'ct-where' }, el('span', { class: 'ct-n', text: n + '.' }), ' ', ltr(c.label || ''),
        el('span', { class: 'muted' }, ', ', c.x != null ? t('ct_pin_n', { n }) : t('ct_no_pin')));
      if (editing === k) {
        const id = 'ct-edit-' + opts.id + '-' + n;
        const box2 = el('textarea', { id, rows: '3', dir: 'auto', maxlength: String(CONCERN_TEXT_MAX) });
        box2.value = c.text;
        const msg = el('div');
        const save = () => {
          const v = box2.value.trim();
          if (!v) { const errs = errorBox(new Error(t('ct_empty'))); msg.replaceChildren(errs); flagFields(row, [box2], errs); return; }
          c.text = v;
          editing = -1;
          draftChanged(d);
          say(t('ct_saved', { n }));
        };
        const row = el('li', { 'data-key': 'ct-' + n, class: 'ct-item ct-editing' }, where,
          el('label', { class: 'sr-only', for: id, text: t('ct_on', { n, label: c.label || '' }) }), box2,
          el('div', { class: 'ct-acts' },
            el('button', { type: 'button', class: 'btn btn-small', text: t('ct_save_edit'), onclick: save }),
            el('button', { type: 'button', class: 'btn btn-quiet btn-small', text: t('ct_cancel'), onclick: () => { editing = -1; draw(); } })),
          msg);
        requestAnimationFrame(() => { if (box2.isConnected) box2.focus(); });
        return row;
      }
      return el('li', { 'data-key': 'ct-' + n, class: 'ct-item' }, where,
        el('bdi', { class: 'pre ct-text', text: c.text }),
        el('div', { class: 'ct-acts' },
          el('button', { type: 'button', class: 'link', 'aria-label': t('ct_edit_name', { n }), text: t('ct_edit'), onclick: () => { editing = k; draw(); } }),
          el('button', { type: 'button', class: 'link', 'aria-label': t('ct_remove_name', { n }), text: t('remove'), onclick: () => {
            d.list.splice(k, 1);
            editing = -1;
            draftChanged(d);
            say(t('ct_removed', { n }));
          } })));
    }
    function draw() {
      const n = d.list.length;
      box.replaceChildren(...[
        el('h3', { class: 'ct-h', id: 'ct-h-' + opts.id, text: t('ct_title', { n }) }),
        n ? el('ol', { class: 'ct-list' }, d.list.map(item)) : el('p', { class: 'hint ct-none', text: opts.empty }),
        opts.open ? el('p', { class: 'ct-open' }, opts.open) : null].filter(Boolean));
    }
    watchDraft(d, () => { editing = Math.min(editing, d.list.length - 1); draw(); });
    draw();
    return box;
  }

  // The part of the drawing panel that adds a concern on the page shown: a button in the drawing's tools, and a strip
  // above the drawing with the concern's text. While the strip is open, one click or tap on the drawing puts the
  // numbered pin there, and another moves it. Everything but the pin works from the keyboard. ctl tells it the page
  // shown and draws the pins again. c.onStart runs when a concern is started, so the form listing them can show.
  function concernTool(c, ctl) {
    const d = c.draft;
    let pending = null;
    const label = el('label', { for: 'ct-new-text', class: 'ct-new-h', text: t('ct_add_title') });
    const hint = el('p', { class: 'hint ct-new-hint', id: 'ct-new-hint' });
    const text = el('textarea', { id: 'ct-new-text', rows: '2', dir: 'auto', maxlength: String(CONCERN_TEXT_MAX), 'aria-describedby': 'ct-new-hint' });
    const msg = el('div', { class: 'ct-new-msg' });
    const unpin = el('button', { type: 'button', class: 'link ct-unpin', text: t('ct_unpin'), onclick: () => {
      pending.x = pending.y = undefined;
      hold();
      paint();
      ctl.redraw();
      text.focus();
    } });
    const strip = el('div', { class: 'ct-new', role: 'group', 'aria-labelledby': 'ct-new-h', hidden: true },
      el('span', { class: 'sr-only', id: 'ct-new-h', text: t('ct_add_title') }),
      label, hint, text,
      el('div', { class: 'ct-new-row' },
        unpin,
        el('span', { class: 'ct-new-btns' },
          el('button', { type: 'button', class: 'btn btn-small', text: t('ct_save'), onclick: () => finish(true) }),
          el('button', { type: 'button', class: 'btn btn-quiet btn-small', text: t('ct_cancel'), onclick: () => finish(false) }))),
      msg);
    // The concern as typed so far, kept with the draft until it is added or dropped.
    function hold() {
      const v = pending ? text.value.trim() : '';
      d.open = v ? { page: pending.i + 1, label: pending.label, text: v } : null;
      if (v && pending.x != null) { d.open.x = pending.x; d.open.y = pending.y; }
    }
    text.addEventListener('input', hold);
    text.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); finish(false); } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); finish(true); }
    });
    const button = el('button', { type: 'button', class: 'btn btn-quiet btn-small ct-add', 'aria-label': t('ct_add_title'), title: t('ct_add_title'), 'aria-expanded': 'false', 'aria-controls': 'ct-new-text', onclick: start },
      viewIcon('pin'), el('span', { text: t('ct_add') }));
    function paint() {
      if (!pending) return;
      label.replaceChildren(...tn('ct_on', { n: d.list.length + 1, label: pending.label || pending.name }));
      hint.textContent = t(pending.x != null ? 'ct_pin_set' : 'ct_pin_hint');
      unpin.hidden = pending.x == null;
    }
    function start() {
      const { i, p } = ctl.where();
      if (!p) return;
      if (d.list.length >= CONCERN_MAX) { msg.replaceChildren(errorBox(new Error(t('ct_full')))); strip.hidden = false; return; }
      pending = { i, label: p.label || '', name: pageName(p) };
      msg.replaceChildren();
      text.value = '';
      text.removeAttribute('aria-invalid');
      strip.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      paint();
      ctl.redraw();
      if (c.onStart) c.onStart();
      text.focus();
    }
    function finish(keep) {
      if (keep && pending) {
        const v = text.value.trim();
        if (!v) { const errs = errorBox(new Error(t('ct_empty'))); msg.replaceChildren(errs); flagFields(strip, [text], errs); return; }
        hold();
        d.list.push(d.open);
        say(t('ct_added', { n: d.list.length, label: pending.name }));
      }
      pending = null;
      d.open = null;
      msg.replaceChildren();
      strip.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      ctl.redraw();
      if (keep) draftChanged(d);
      button.focus();
    }
    watchDraft(d, () => { paint(); ctl.redraw(); });
    const round = (n) => Math.round(Math.min(1, Math.max(0, n)) * 10000) / 10000;
    return {
      button, strip,
      pinning: () => !!pending,
      place(pt) {
        pending.x = round(pt.x);
        pending.y = round(pt.y);
        hold();
        paint();
        ctl.redraw();
        say(t('ct_pin_set'));
      },
      // A concern being written follows the page shown; a pin put on the page before is left behind.
      pageChanged(i, p) {
        if (!pending || pending.i === i) return;
        pending = { i, label: p.label || '', name: pageName(p) };
        paint();
      },
      pins(i, p) {
        const out = [];
        d.list.forEach((x, k) => {
          if (x.page === i + 1 && x.label === (p.label || '') && x.x != null) out.push({ n: k + 1, x: x.x, y: x.y, text: x.text, name: t('ct_on', { n: k + 1, label: pageName(p) }) });
        });
        if (pending && pending.i === i && pending.x != null) out.push({ n: d.list.length + 1, x: pending.x, y: pending.y, cls: 'new', name: t('ct_on', { n: d.list.length + 1, label: pageName(p) }) });
        return out;
      }
    };
  }

  // ---------- fixes to the marks on the drawings ----------

  // With a version the takeoff PC sends the marks of its page images, in the page's points. Anyone on the project can
  // fix them on the latest version: select a mark to say it is not a device, or choose an item and place one that was
  // missed. A fix is saved at once and waits for the takeoff PC, which applies the fixes and sends the version again
  // with the BOQ, the marked sheets and their pages updated, and the list of what changed. Fixes it cannot apply go
  // into the next version. m: { id, v, fixes (from viewVersion), onApplied, onReleased }.
  // While the version waits for the manual check only a reviewer fixes it, and may also change a mark's type; the
  // strip then shows the counts with the fixes and can show one type at a time (docs/fixes-during-check.md).
  let marksShown = false;
  const MARK_REACH = 16;   // pixels on screen within which a click selects a mark

  function marksTool(m, ctl) {
    const mine = api;
    let data = null;
    let loading = null;
    let chosen = '';       // the key of the mark selected on the page shown (keyOf)
    let adding = '';       // the code being placed
    let only = '';         // the one type shown, or '' for all
    let poll = 0;
    let busy = false;
    const msg = el('div', { class: 'mk-msg' });
    const state = el('div', { class: 'mk-state' });
    const pick = el('select', { id: 'mk-pick' });
    const reject = el('button', { type: 'button', class: 'btn btn-small', text: t('mk_reject'), onclick: () => chosen && send([rejectOf(chosen)]) });
    const leave = el('button', { type: 'button', class: 'link', text: t('mk_leave'), onclick: () => select('') });
    const codes = el('select', { id: 'mk-code' });
    const place = el('button', { type: 'button', class: 'btn btn-quiet btn-small', 'aria-pressed': 'false', onclick: () => setAdding(adding ? '' : codes.value) });
    const typeTo = el('select', { id: 'mk-type' });
    const retype = el('button', { type: 'button', class: 'btn btn-quiet btn-small', text: t('mk_type_btn'),
      onclick: () => chosen && typeTo.value && send([Object.assign(rejectOf(chosen), { kind: 'type', to: typeTo.value })]) });
    const showOnly = el('select', { id: 'mk-show' });
    const hint = el('p', { class: 'hint mk-hint' });
    const tally = el('div', { class: 'mk-tally' });
    const list = el('div', { class: 'mk-list' });
    const showRow = el('div', { class: 'mk-row' }, el('label', { for: 'mk-show', text: t('mk_show') }), showOnly);
    const pickRow = el('div', { class: 'mk-row' }, el('label', { for: 'mk-pick', text: t('mk_pick') }), pick, reject, leave);
    const copyLine = el('p', { class: 'hint mk-copy', role: 'status', hidden: true });
    const typeRow = el('div', { class: 'mk-row mk-type-row' }, el('label', { for: 'mk-type', text: t('mk_type_label') }), typeTo, retype);
    const addRow = el('div', { class: 'mk-row' }, el('label', { for: 'mk-code', text: t('mk_add_label') }), codes, place);
    const strip = el('div', { class: 'mk-strip', id: 'mk-strip', role: 'group', 'aria-labelledby': 'mk-h', hidden: true },
      el('p', { class: 'mk-h', id: 'mk-h', text: t('mk_title') }), hint, state, showRow, pickRow, copyLine, typeRow, addRow, msg, tally, list);
    const button = el('button', { type: 'button', class: 'btn btn-quiet btn-small mk-add', 'aria-expanded': 'false', 'aria-controls': 'mk-strip',
      onclick: () => show(!marksShown) }, viewIcon('mark'), el('span', { text: t('mk_button') }));
    pick.addEventListener('change', () => select(pick.value));
    codes.addEventListener('change', () => { if (adding) setAdding(codes.value); });
    showOnly.addEventListener('change', () => { only = showOnly.value; paint(); ctl.redraw(); });

    const pageName_ = () => (ctl.where().p || {}).name;
    const pageOf = (name) => (data ? data.pages.find((x) => x.page === name) : null);
    const itemName = (c) => {
      const k = data && data.codes[c];
      return !k || k.label === c ? c : k.label + ' (' + c + ')';
    };
    const open = (e) => !e.done && !e.failed && !e.undone;
    // A mark is known by its code and number: two marks can carry one label. Marks sent before they had numbers are
    // known by their label.
    const keyOf = (x) => (Number.isInteger(x.n) ? x.code + '#' + x.n : 'label:' + x.label);
    const markOf = (key) => ((pageOf(pageName_()) || {}).marks || []).find((x) => keyOf(x) === key) || null;
    const rejectOf = (key) => {
      const mk = markOf(key) || {};
      return Object.assign({ kind: 'reject', page: pageName_(), mark: mk.label }, Number.isInteger(mk.n) ? { code: mk.code, n: mk.n } : {});
    };
    // The name of a call that failed, used again when the same fixes are sent again, so a call whose answer was lost
    // makes its fixes once.
    let lastTry = null;
    // Whether the mark x on the page has a fix taking it off.
    const off = (page, x) => data.edits.some((e) => e.kind === 'reject' && open(e) && e.page === page
      && (Number.isInteger(e.n) && Number.isInteger(x.n) ? e.n === x.n && e.code === x.code : e.mark === x.label));
    // canEdit is false during the manual check, for a site from before; canEditCheck is the reviewer's then.
    const canEdit = () => !!(data && (data.canEdit || data.canEditCheck));
    const inCheck = () => !!(data && data.check);
    const shown = (code) => !only || code === only;
    // The other half of a change of type, while both wait.
    const partner = (e) => (e.pair ? data.edits.find((x) => x.id === e.pair && open(x)) || null : null);

    async function load() {
      if (data || loading) return loading;
      state.replaceChildren(el('p', { class: 'muted', text: t('mk_loading') }));
      loading = mine.getMarks(m.id, m.v).then((d) => {
        if (api !== mine) return;
        data = d;
        paint();
        ctl.redraw();
        watch();
      }, (err) => {
        loading = null;
        if (api === mine) state.replaceChildren(errorBox(err));
      });
      return loading;
    }
    function show(on) {
      marksShown = on;
      strip.hidden = !on;
      button.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (!on) { chosen = ''; adding = ''; }
      if (on) load();
      paint();
      ctl.redraw();
    }
    function select(key) {
      chosen = key;
      if (key) adding = '';
      paint();
      ctl.redraw();
      const mk = key ? markOf(key) : null;
      if (mk) say(t(mk.dup ? 'mk_copy_sel' : 'mk_selected', { label: mk.label }));
    }
    function setAdding(code) {
      adding = code || '';
      if (adding) chosen = '';
      paint();
      ctl.redraw();
      if (adding) say(t('mk_hint_add', { item: itemName(adding) }));
    }
    function paint() {
      if (!marksShown) return;
      if (!data) return;
      const p = ctl.where().p || {};
      const dp = pageOf(p.name);
      const marks = dp ? dp.marks.filter((x) => !off(dp.page, x) && shown(x.code)) : [];
      if (chosen && !marks.some((x) => keyOf(x) === chosen)) chosen = '';
      // A change of type waits as one fix.
      const pending = data.edits.filter((e) => open(e) && !(e.kind === 'add' && partner(e))).length;
      const held = inCheck() ? 'mk_held_check_' : 'mk_held_';
      state.replaceChildren(...[
        data.held ? el('p', { class: 'mk-held', role: 'status', text: data.held.why === 'failed' ? t(held + 'failed', { error: data.held.error || '-' }) : t(held + 'norecipe') }) : null,
        !data.held && data.due && pending ? el('p', { class: 'mk-due', role: 'status', text: t('mk_due', { n: pending }) }) : null,
        !data.held && data.due && pending ? pcOffLine('p', 'mk-pc-off warn-line', ['mk_pc_off', 'pc_off_ask']) : null].filter(Boolean));
      const closedKey = { next: 'mk_closed_next', run: 'mk_closed_run', check: 'mk_closed_check' }[data.closed] || 'mk_read_only';
      hint.textContent = !canEdit() ? t(closedKey) : adding ? t('mk_hint_add', { item: itemName(adding) }) : dp ? t(inCheck() ? 'mk_hint_check' : 'mk_hint') : t('mk_none_page');
      pickRow.hidden = !canEdit() || !dp || !marks.length;
      pick.replaceChildren(el('option', { value: '', text: t('mk_pick_none') }), ...marks.map((x) => el('option', { value: keyOf(x),
        text: x.label + ', ' + itemName(x.code) + (x.dup ? ', ' + t('mk_copy_tag') : '') })));
      pick.value = chosen;
      // A copy of a symbol counted on another sheet is not counted here, so it is not taken off or changed here.
      const mk = chosen ? markOf(chosen) : null;
      copyLine.hidden = !(mk && mk.dup);
      if (mk && mk.dup) copyLine.textContent = t('mk_copy_sel', { label: mk.label });
      reject.disabled = !chosen || busy || !!(mk && mk.dup);
      leave.hidden = !chosen;
      addRow.hidden = !canEdit() || !dp;
      const codeList = Object.keys(data.codes).sort();
      // A change of type, during the check: the other types the version lists.
      typeRow.hidden = !canEdit() || !inCheck() || !mk || !!mk.dup;
      if (mk) {
        const others = codeList.filter((c) => c !== mk.code);
        const keep = others.includes(typeTo.value) ? typeTo.value : '';
        typeTo.replaceChildren(...others.map((c) => el('option', { value: c, text: itemName(c) })));
        if (keep) typeTo.value = keep;
        retype.disabled = busy || !others.length;
      }
      // One type at a time, on the check view and wherever the version waits for the check.
      const used = codeList.filter((c) => data.pages.some((x) => (x.marks || []).some((y) => y.code === c)) || data.edits.some((e) => e.kind === 'add' && open(e) && e.code === c));
      if (only && !used.includes(only)) only = '';
      showRow.hidden = !inCheck() || used.length < 2;
      showOnly.replaceChildren(el('option', { value: '', text: t('mk_show_all') }), ...used.map((c) => el('option', { value: c, text: itemName(c) })));
      showOnly.value = only;
      tally.replaceChildren(...(inCheck() ? tallyTable(used) : []));
      if (codes.options.length !== codeList.length) codes.replaceChildren(...codeList.map((c) => el('option', { value: c, text: itemName(c) })));
      if (adding) codes.value = adding;
      place.textContent = t(adding ? 'mk_add_stop' : 'mk_add_start');
      place.setAttribute('aria-pressed', adding ? 'true' : 'false');
      place.disabled = busy || !codeList.length;
      list.replaceChildren(...editsList(), ...logList());
    }
    // Per type, before the takeoff PC rebuilds: counted is what the pages show now, then the fixes still waiting.
    function tallyTable(used) {
      const rows = used.filter(shown).map((c) => {
        const counted = data.pages.reduce((n, x) => n + (x.marks || []).filter((y) => y.code === c && !y.dup).length, 0);
        const offN = data.edits.filter((e) => e.kind === 'reject' && open(e) && e.code === c).length;
        const added = data.edits.filter((e) => e.kind === 'add' && open(e) && e.code === c).length;
        return { c, counted, offN, added, total: counted - offN + added };
      });
      if (!rows.length) return [];
      const n = (v) => el('td', { class: 'n', text: num(v) });
      return [el('p', { class: 'mk-sub', id: 'mk-tally-h', text: t('mk_tally') }), el('p', { class: 'hint mk-tally-hint', text: t('mk_tally_hint') }),
        el('div', { class: 'chg-wrap mk-tally-wrap' }, el('table', { class: 'boq mk-tally-table', 'aria-labelledby': 'mk-tally-h' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: t('mk_col_type') }),
            ...['mk_col_counted', 'mk_col_off', 'mk_col_added', 'mk_col_total'].map((k) => el('th', { scope: 'col', class: 'n', text: t(k) })))),
          el('tbody', null, rows.map((r) => el('tr', { class: r.offN || r.added ? 'chg-moved' : null },
            el('th', { scope: 'row' }, el('bdi', { text: itemName(r.c) })), n(r.counted), n(r.offN), n(r.added), n(r.total))))))];
    }
    function editsList() {
      if (!data.edits.length) return [];
      // A change of type is one row, under its reject, with one undo for both halves.
      const rows = data.edits.filter((e) => !(e.kind === 'add' && e.pair && data.edits.some((x) => x.id === e.pair && x.kind === 'reject')));
      return [el('p', { class: 'mk-sub', text: t('mk_list_title') }), el('ul', { class: 'mk-items' }, rows.map((e) => {
        const what = e.kind === 'reject' && e.pair && e.to ? t('mk_edit_type', { mark: e.mark, from: itemName(e.code), to: itemName(e.to) })
          : e.kind === 'reject' ? t('mk_edit_reject', { mark: e.mark }) : t('mk_edit_add', { item: itemName(e.code) });
        const st = e.undone ? t('mk_state_undone') : e.done ? t('mk_state_done') : e.failed ? t('mk_state_failed', { why: e.failed })
          : e.taken ? t('mk_state_taken') : t('mk_state_wait');
        return el('li', null,
          el('span', null, el('bdi', { text: what }), ' ', el('span', { class: 'muted' }, t('mk_on_page', { page: e.label || e.page }), ', ', ltr(shortName(e.by)), ', ', fmtTime(e.at), ': ', st)),
          open(e) && !e.taken && canEdit() ? el('button', { type: 'button', class: 'link mk-undo', text: t('mk_undo'), 'aria-label': t('mk_undo_of', { what }), onclick: () => send([{ kind: 'undo', edit: e.id }]) }) : null);
      }))];
    }
    function logList() {
      if (!data.log || !data.log.length) return [];
      return [el('p', { class: 'mk-sub', text: t('mk_log_title') }), el('ul', { class: 'mk-items' }, data.log.slice().reverse().map((g) => el('li', null,
        el('span', { text: t('mk_log_line', { when: fmtTime(g.at) }) }),
        el('ul', { class: 'log-changes' }, (g.changes || []).map((c) => el('li', null, c.kind === 'type'
          ? tn('mk_change_type', { mark: el('bdi', { text: c.mark }), item: el('bdi', { text: itemName(c.to) }), sheet: ltr(c.sheet || c.label || '-'), by: ltr(shortName(c.by)) })
          : c.kind === 'reject'
          ? tn('mk_change_reject', { mark: el('bdi', { text: c.mark }), sheet: ltr(c.sheet || c.label || '-'), by: ltr(shortName(c.by)) })
          : tn('mk_change_add', { item: el('bdi', { text: itemName(c.code) }), sheet: ltr(c.sheet || c.label || '-'), by: ltr(shortName(c.by)) })))))))];
    }
    async function send(edits) {
      if (busy) return;
      busy = true;
      paint();
      const before = data.edits.length;
      const key = JSON.stringify(edits);
      const rid = lastTry && lastTry.key === key ? lastTry.rid : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      let next;
      try {
        next = await mine.fixMarks(m.id, m.v, edits, rid);
        lastTry = null;
      } catch (err) {
        busy = false;
        lastTry = { key, rid };
        if (api !== mine) return;
        // A change of type sent once the version had left the check: nothing was saved, and the page shows the
        // version as it is now.
        if (err && err.key === 'e_fix_type_check') {
          lastTry = null;
          trayNote(t('e_fix_type_check'), true);
          const then = m.onReleased || m.onApplied;
          if (then) { then(); return; }
        }
        msg.replaceChildren(errorBox(err));
        paint();
        return;
      }
      busy = false;
      if (api !== mine) return;
      const wasCheck = inCheck();
      data = next;
      msg.replaceChildren();
      // The version left the check: taking back the last fix of a release that waited released it (released), or it
      // was released meanwhile in another way. The fix is saved either way; the page shows the version released.
      if (wasCheck && !data.check) {
        const said = t(next.released ? 'mk_released_now' : 'mk_released_other', { v: m.v });
        say(said);
        trayNote(said);
        const then = m.onReleased || m.onApplied;
        if (then) then();
        return;
      }
      const e = edits[0];
      chosen = '';
      paint();
      ctl.redraw();
      say(e.kind === 'undo' ? t('mk_undone') : e.kind === 'type' ? t('mk_saved_type', { label: e.mark, item: itemName(e.to) })
        : e.kind === 'reject' ? t('mk_saved_reject', { label: e.mark }) : t('mk_saved_add', { item: itemName(e.code) }));
      if (data.edits.length >= before) watch();
    }
    // While fixes wait, the change list is read again now and then; once the takeoff PC has sent the version again,
    // the viewer opens afresh with the new pages and BOQ.
    function watch() {
      if (poll || !data || !data.due || data.held) return;
      const started = Date.now();
      const seen = (data.log || []).length;
      const tick = async () => {
        poll = 0;
        if (!strip.isConnected || api !== mine || Date.now() - started > 30 * 60000) return;
        let d = null;
        try { d = await mine.getMarks(m.id, m.v); } catch (e) { d = null; }
        if (!strip.isConnected || api !== mine) return;
        if (d && (d.log || []).length > seen) {
          say(t('mk_updated'));
          if (m.onApplied) m.onApplied();
          return;
        }
        if (d) { data = d; paint(); ctl.redraw(); }
        if (d && (!d.due || d.held)) return;
        poll = setTimeout(tick, 20000);
      };
      poll = setTimeout(tick, 20000);
    }
    function tap(pt) {
      if (!data || !canEdit() || busy) return;
      const p = ctl.where().p || {};
      const dp = pageOf(p.name);
      if (!dp || !dp.w || !dp.h) return;
      if (adding) {
        send([{ kind: 'add', page: dp.page, code: adding, x: Math.round(pt.x * dp.w * 100) / 100, y: Math.round(pt.y * dp.h * 100) / 100 }]);
        return;
      }
      const { sx, sy } = ctl.spans();
      let best = null;
      dp.marks.forEach((x) => {
        if (off(dp.page, x) || !shown(x.code)) return;
        const d = Math.hypot((x.x / dp.w - pt.x) * sx, (x.y / dp.h - pt.y) * sy);
        if (d <= MARK_REACH && (!best || d < best.d)) best = { d, key: keyOf(x) };
      });
      if (best) select(best.key);
      else say(t('mk_none_here'));
    }
    // Left on when the viewer opens again; the marks are drawn once they have loaded.
    if (marksShown) {
      strip.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      load();
    }
    return {
      button, strip, tap,
      active: () => marksShown && canEdit(),
      pageChanged() { chosen = ''; paint(); },
      pins(i, p) {
        if (!marksShown || !data) return [];
        const dp = pageOf(p.name);
        if (!dp || !dp.w || !dp.h) return [];
        const colour = (c) => (data.codes[c] || {}).colour || '#c92f26';
        const out = dp.marks.filter((x) => shown(x.code)).map((x) => {
          const gone = off(dp.page, x);
          return { mark: true, label: x.label, x: x.x / dp.w, y: x.y / dp.h, colour: colour(x.code),
            cls: 'mk' + (gone ? ' off' : '') + (x.dup ? ' dup' : '') + (keyOf(x) === chosen ? ' on' : ''),
            name: t(gone ? 'mk_name_off' : x.dup ? 'mk_name_copy' : 'mk_name_mark', { label: x.label }) };
        });
        data.edits.filter((e) => e.kind === 'add' && open(e) && e.page === dp.page && shown(e.code)).forEach((e) => {
          out.push({ mark: true, label: (data.codes[e.code] || {}).label || e.code, x: e.x / dp.w, y: e.y / dp.h, colour: colour(e.code),
            cls: 'mk add', name: t(e.pair && e.from ? 'mk_name_type' : 'mk_name_add', { item: itemName(e.code) }) });
        });
        return out;
      }
    };
  }

  // The concerns of a note sent, grouped by sheet in page order with the general ones last. A concern on a page links
  // to the viewer of its version on that page with its pin, while that version is on the site with its drawings.
  function sentConcerns(j, ref, concerns) {
    if (!ref || !concerns || !concerns.length) return null;
    const groups = new Map();
    concerns.forEach((c, k) => {
      const key = c.page ? (c.label || '#' + c.page) : '';
      if (!groups.has(key)) groups.set(key, { page: c.page || Infinity, label: c.label || '', items: [] });
      groups.get(key).items.push({ c, n: k + 1 });
    });
    const shown = (v) => j.versions.some((x) => x.v === v && x.pageCount && !x.filesGoneOn);
    return el('div', { class: 'ct-sent' }, [...groups.values()].sort((a, b) => a.page - b.page).map((g) => el('div', { class: 'ct-group' },
      el('p', { class: 'ct-sheet' }, g.page === Infinity ? t('ct_general') : (g.label ? ltr(g.label) : t('ct_page', { n: g.page }))),
      el('ul', { class: 'ct-items' }, g.items.map(({ c, n }) => el('li', null,
        c.page && shown(c.v)
          ? el('a', { href: '#/job/' + j.id + '/v/' + c.v + '/c/' + ref + '/' + n, 'aria-label': t(c.x != null ? 'ct_go_pin' : 'ct_go', { n, label: c.label || '' }), text: t('ct_n', { n }) })
          : el('span', { class: 'ct-n-text', text: t('ct_n', { n }) }),
        c.x != null ? el('span', { class: 'muted' }, ' (', t('ct_pin_n', { n }), ')') : null,
        ': ', el('bdi', { class: 'pre', text: c.text })))))));
  }

  function issueBlock(j, redraw, inViewer) {
    const files = [];
    const v = j.versions.length;
    const d = concernDraft(j.id, 'issue', v);
    const latest = j.versions[v - 1];
    const text = el('textarea', { id: 'issue-text', rows: '4', dir: 'auto', maxlength: '4000', 'aria-describedby': 'issue-text-hint' });
    text.value = d.text;
    text.addEventListener('input', () => { d.text = text.value; });
    const fileInput = el('input', { type: 'file', id: 'issue-files', multiple: true, accept: cfg.issueFiles, 'aria-describedby': 'issue-files-hint', class: 'sr-only' });
    const fileMsg = el('div');
    const list = el('ul', { class: 'files' });
    const msg = el('div');
    const date = dateGivenField('i-date');
    const btn = el('button', { class: 'btn btn-quiet', type: 'submit', text: t('i_send') });
    fileInput.addEventListener('change', () => {
      const refused = [];
      for (const f of fileInput.files) {
        if (!accepts(cfg.issueFiles, f.name)) refused.push(f.name);
        else if (!files.some((x) => x.name === f.name)) files.push(f);
      }
      fileMsg.replaceChildren(refused.length ? errorBox(new Error(t('p_type', { list: refused.join(', ') }))) : '');
      fileInput.value = '';
      list.replaceChildren(...files.map((f, i) => el('li', null, el('span', { class: 'f-name', dir: 'auto', text: f.name }), el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }),
        el('button', { type: 'button', class: 'link', 'aria-label': t('remove_file', { name: f.name }), text: t('remove'), onclick: () => { files.splice(i, 1); fileInput.dispatchEvent(new Event('change')); } }))));
    });
    const canOpen = !inViewer && latest && latest.pageCount && !latest.filesGoneOn;
    const concerns = concernList(d, { id: inViewer ? 'iv' : 'ip', empty: t(inViewer ? 'ct_none_view' : canOpen ? 'ct_none_page' : 'ct_none_no_pages'),
      open: canOpen ? el('a', { href: '#/job/' + j.id + '/v/' + v, text: t('ct_open_view') }) : null });
    const form = el('form', { class: 'issue', novalidate: true, onsubmit: async (e) => {
      e.preventDefault();
      const said = text.value.trim();
      const bad = !said && !d.list.length ? [text, t('i_empty')] : draftTotal(d, said) > REVIEW_NOTE_MAX ? [text, t('ct_too_long', { max: REVIEW_NOTE_MAX.toLocaleString(L.locale()) })]
        : !dateOk(date.box.value) ? [date.box, t('p_date')] : null;
      const errs = bad ? errorBox(new Error(bad[1])) : null;
      msg.replaceChildren(errs || '');
      flagFields(e.target, bad ? [bad[0]] : [], errs);
      if (bad) return;
      btn.disabled = true;
      try {
        const next = await whileUploading(() => api.reportIssue(j.id, said, files, date.box.value, draftPayload(d)));
        concernDrafts.delete(d.key);
        redraw(next);
        say(t('i_say'));
      } catch (err) { msg.replaceChildren(errorBox(err)); btn.disabled = false; }
    } },
    concerns,
    el('div', { class: 'field' }, el('label', { for: 'issue-text', text: t('i_what') }), text, el('p', { class: 'hint', id: 'issue-text-hint', text: t('i_hint') })),
    el('div', { class: 'field' }, el('label', { for: 'issue-files', text: t('i_attach') }),
      el('div', { class: 'file-pick' }, fileInput, el('label', { class: 'btn btn-quiet file-btn', for: 'issue-files', text: t('files_add') })),
      el('p', { class: 'hint', id: 'issue-files-hint', text: t('i_types', { list: cfg.issueFiles.split(',').map((x) => x.slice(1).toUpperCase()).join(' ') }) }), fileMsg, list),
    el('div', { class: 'date-send' }, date.node, btn), msg);
    return el('section', { class: 'block', 'aria-labelledby': 'i-h' }, el('h2', { id: 'i-h', text: t('i_title') }), form);
  }

  function issuesList(j) {
    return el('section', { class: 'block', 'aria-labelledby': 'il-h' },
      el('h2', { id: 'il-h', text: t('i_list') }),
      el('ul', { class: 'log' }, j.issues.map((i) => el('li', null,
        el('span', { class: 'log-at', text: fmtTime(i.at) }),
        el('span', null, i.text ? el('bdi', { text: i.text }) : t('ct_only', { n: (i.concerns || []).length }), ' ', el('span', { class: 'muted', dir: 'ltr', text: shortName(i.by) }),
          i.date && i.date !== dayOf(i.at) ? el('span', { class: 'muted' }, ' (', t('date_given', { date: fmtDay(i.date) }), ')') : null,
          i.files.length ? el('span', { class: 'muted' }, ' (', ltr(i.files.map((f) => f.name).join(', ')), ')') : null,
          sentConcerns(j, i.id, i.concerns))))));
  }

  // Project details, at the top of More: what was sent and when, in the title block's cells. Edit details changes it
  // with the send form's fields and checks, for the same people as the collaborators, until the project is confirmed
  // or closed. Only the fields changed are sent, and the backend puts each in the activity with its old value.
  function detailsBlock(j, redraw) {
    const finished = isFinished(j);
    const may = !finished && mayDecide(j);
    const grid = detailsGrid(j);
    const area = el('div');
    const btn = may ? el('button', { type: 'button', class: 'link', text: t('ed_btn'), onclick: open }) : null;
    function draftOf() {
      return {
        project: j.project, client: j.client || '', date: j.dateGiven || '', due: String(j.due || '').slice(0, 10), unit: j.unit || '',
        legend: j.legend || '', rfp: j.rfp || '', scope: j.scope.slice(), scopeHand: true, scopeFind: j.scopeFind === 'all' ? 'all' : '',
        specs: Object.assign({}, j.specs || {}), specsFrom: j.specsFrom === 'documents' ? 'documents' : '',
        products: JSON.parse(JSON.stringify(j.products || {})), notes: j.notes || '',
        drawings: j.files.filter((f) => f.kind !== 'document'), docs: j.files.filter((f) => f.kind === 'document'),
        docsLater: (j.later || []).includes('documents')
      };
    }
    function open() {
      const d = draftOf();
      const was = { date: d.date, due: d.due };
      const before = draftMeta(draftOf());
      const msg = el('div');
      const projBody = el('div', { class: 'ed-part' });
      const setBody = el('div', { class: 'ed-part' });
      const scopeBody = el('div', { class: 'ed-part' });
      const so = { edit: true };
      const checks = [stepProject(d, projBody, { edit: true, was }), stepScope(d, scopeBody, so)];
      // A change of the RFP answer decides whether the specs can come from the documents.
      const sets = setAsks(d, () => { if (so.specs) so.specs(); });
      setBody.replaceChildren(el('h3', { text: t('ed_set_h') }), sets.legendAsk, sets.legendNote, sets.rfpAsk, sets.rfpNote);
      const n = j.versions.length;
      const note = j.status === 'checking' ? t('ed_check', { n: seesCheck(j) ? n : n + 1 })
        : j.status === 'ready' && n ? t('ed_redo', { v: n, n: n + 1 }) : '';
      const save = el('button', { type: 'submit', class: 'btn', text: t('ed_save') });
      const key = (v) => (v == null ? '' : Array.isArray(v) ? JSON.stringify(v.map(String).sort())
        : typeof v === 'object' ? JSON.stringify(Object.keys(v).sort().map((k) => [k, key(v[k])])) : String(v));
      const form = el('form', { class: 'ed-form', novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        msg.replaceChildren();
        const problems = [];
        problems.fields = [];
        for (const c of checks) { const p = c(); problems.push(...p); problems.fields.push(...p.fields); }
        if (problems.length) {
          const box = problemBox(t('before_next'), problems);
          msg.replaceChildren(box);
          flagFields(form, problems.fields, box);
          return;
        }
        flagFields(form, []);
        const after = draftMeta(d);
        const meta = {};
        for (const k of Object.keys(after)) if (key(after[k]) !== key(before[k])) meta[k] = after[k];
        // The systems go with the choice to leave them to the team, and the specs with the choice to take them from
        // the documents, so the backend reads each pair as one.
        if ('scope' in meta || 'scopeFind' in meta) { meta.scope = after.scope; meta.scopeFind = after.scopeFind; }
        if ('specs' in meta || 'specsFrom' in meta) { meta.specs = after.specs; meta.specsFrom = after.specsFrom; }
        if (!Object.keys(meta).length) { msg.replaceChildren(el('p', { class: 'hint', role: 'status', text: t('ed_same') })); return; }
        save.disabled = true;
        try {
          redraw(await api.editDetails(j.id, meta));
          say(t('ed_saved'));
        } catch (err) {
          save.disabled = false;
          msg.replaceChildren(errorBox(err));
        }
      } },
        el('p', { class: 'hint', text: t('ed_intro') }),
        note ? el('p', { class: 'warn', text: note }) : null,
        projBody, setBody, scopeBody,
        el('div', { class: 'send-row' }, save, el('button', { type: 'button', class: 'link', text: t('pd_cancel'), onclick: () => redraw(j) })),
        msg);
      btn.hidden = true;
      grid.hidden = true;
      area.replaceChildren(form);
      const first = form.querySelector('#f-project');
      if (first) first.focus();
    }
    return el('section', { class: 'block details-block', 'aria-labelledby': 'ed-h' },
      el('div', { class: 'block-head' }, el('h2', { id: 'ed-h', text: t('ed_h') }), btn),
      grid,
      may || finished ? null : el('p', { class: 'hint' }, tn('ed_only', { email: ltr(j.sentBy) })),
      area);
  }

  // The longest note that goes with files added to a project, as the backend's maxAddNote.
  const ADD_NOTE_MAX = 1000;
  // The project and the files it was just given, for the line that says so after the page is drawn again.
  let addedTo = '';
  // Adding drawings or documents after sending, as files or one zip, with an optional note. Anyone on the project
  // may, as for an issue. While a version waits for the manual check the files wait too. The section also says
  // what is still to come, and asks for the RFP or specification when the project has one and it has not come.
  function addBlock(j, redraw) {
    if (isFinished(j)) return null;
    const later = j.later || [];
    // Documents still to come get their own button. The page asks for no RFP or specification while takeoffs
    // cover counting only.
    const docsLater = later.indexOf('documents') >= 0;
    const done = addedTo === j.id;
    addedTo = '';
    const head = [
      el('h2', { id: 'ad-h', text: t('ad_h') }),
      done ? el('p', { class: 'ok', role: 'status', text: t('ad_say') }) : null,
      later.length ? el('p', { class: 'later-line' }, t('later_h', { list: listJoin(later.map((x) => t('later_' + x))) })) : null
    ];
    if (j.status === 'checking') {
      const n = seesCheck(j) ? j.versions.length : j.versions.length + 1;
      return el('section', { class: 'block ad-block', 'aria-labelledby': 'ad-h' }, head, el('p', { class: 'hint', text: t('ad_check', { n }) }));
    }
    const slot = el('div', { id: 'ad-slot' });
    const btn = el('button', { type: 'button', class: 'btn ad-open', 'aria-controls': 'ad-slot', 'aria-expanded': 'false', text: t('ad_btn'), onclick: () => open('') });
    const docBtn = docsLater ? el('button', { type: 'button', class: 'btn btn-quiet ad-docs', 'aria-controls': 'ad-slot', 'aria-expanded': 'false', text: t('ad_docs'), onclick: () => open('document') }) : null;
    const opener = (kind) => (kind === 'document' ? docBtn : btn);
    function close(kind) {
      slot.replaceChildren();
      [btn, docBtn].filter(Boolean).forEach((b) => { b.hidden = false; b.setAttribute('aria-expanded', 'false'); });
      opener(kind).focus();
    }
    // kind 'document' sends every file as a document; otherwise each goes by its type, a drawing unless it can only
    // be a document.
    function open(kind) {
      const types = kind === 'document' ? cfg.documentFiles : [...new Set((cfg.drawingFiles + ',' + cfg.documentFiles).split(','))].join(',');
      const files = [];
      // What an earlier try of this form sent, while the form is open.
      let again = null;
      const input = el('input', { type: 'file', id: 'ad-files', multiple: true, accept: types, class: 'sr-only', 'aria-describedby': 'ad-files-hint' });
      const list = el('ul', { class: 'files' });
      const fileMsg = el('div');
      const note = el('textarea', { id: 'ad-note', rows: '2', dir: 'auto', maxlength: String(ADD_NOTE_MAX), 'aria-describedby': 'ad-note-hint' });
      const msg = el('div');
      const bar = progressBar();
      const send = el('button', { type: 'submit', class: 'btn', text: t('ad_send') });
      const cancel = el('button', { type: 'button', class: 'link', text: t('pd_cancel'), onclick: () => close(kind) });
      function draw() {
        list.replaceChildren(...files.map((f, i) => el('li', null, el('span', { class: 'f-name', dir: 'auto', text: f.name }), el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }),
          el('button', { type: 'button', class: 'link', 'aria-label': t('remove_file', { name: f.name }), text: t('remove'), onclick: () => { files.splice(i, 1); draw(); refocus(list, 'button', i, input); } }))));
      }
      input.addEventListener('change', () => {
        const refused = [];
        for (const f of input.files) {
          if (!accepts(types, f.name)) refused.push(f.name);
          else if (!files.some((x) => x.name === f.name)) files.push(f);
        }
        fileMsg.replaceChildren(refused.length ? errorBox(new Error(t('p_type', { list: refused.join(', ') }))) : '');
        input.value = '';
        draw();
      });
      const form = el('form', { class: 'ad-form', novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        msg.replaceChildren();
        if (!files.length) {
          const errs = errorBox(new Error(t('ad_empty')));
          msg.replaceChildren(errs);
          flagFields(form, [input], errs);
          return;
        }
        flagFields(form, []);
        send.disabled = true;
        cancel.disabled = true;
        const mine = api;
        const said = note.value.trim();
        // Pressed again after a failure with the same files and note, the add carries on where it stopped. Any change
        // starts a new one.
        if (!again || again.note !== said || again.list.length !== files.length || again.list.some((f, i) => f !== files[i])) {
          again = { list: files.slice(), note: said, addId: '', kept: null, up: new Map() };
        }
        try {
          const next = await whileUploading(() => mine.addFiles(j.id, files, said, (a, b) => bar.set(a, b, t('uploading', { a: fmtSize(a), b: fmtSize(b) })), kind || undefined, again));
          if (api !== mine) return;
          addedTo = j.id;
          redraw(next);
          say(t('ad_say'));
        } catch (err) {
          if (api !== mine) return;
          bar.done();
          send.disabled = false;
          cancel.disabled = false;
          msg.replaceChildren(errorBox(err));
        }
      } },
        kind === 'document' ? el('p', { class: 'hint', text: t('ad_docs_intro') }) : null,
        el('div', { class: 'field' },
          el('div', { class: 'file-pick' }, input, el('label', { class: 'btn btn-quiet file-btn', for: 'ad-files', text: t('ad_pick') })),
          el('p', { class: 'hint', id: 'ad-files-hint', text: kind === 'document' ? t('docs_hint') : t('ad_types') }), fileMsg, list),
        el('div', { class: 'field' },
          el('label', { for: 'ad-note', text: t('ad_note') }),
          el('p', { class: 'hint', id: 'ad-note-hint', text: t('ad_note_hint', { max: ADD_NOTE_MAX.toLocaleString(L.locale()) }) }),
          note),
        el('div', { class: 'send-row' }, send, cancel),
        bar.node,
        msg);
      [btn, docBtn].filter(Boolean).forEach((b) => { b.hidden = true; b.setAttribute('aria-expanded', 'true'); });
      slot.replaceChildren(form);
      form.querySelector('.file-btn').focus();
    }
    const n = j.versions.length;
    const hint = j.status === 'awaiting' ? t('ad_start') : j.status === 'ready' && n ? t('ad_next', { n: n + 1 }) : '';
    return el('section', { class: 'block ad-block', 'aria-labelledby': 'ad-h' },
      head,
      el('p', { class: 'hint', text: t('ad_intro') }),
      hint ? el('p', { class: 'hint', text: hint }) : null,
      el('div', { class: 'send-row' }, btn, docBtn),
      slot);
  }

  function teamBlock(j, redraw) {
    const mayEdit = j.sentBy === user.email || user.reviewer || j.access === 'position';
    const known = {};
    for (const x of j.people || []) known[x.email] = x;
    const people = el('ul', { class: 'chips' }, [j.sentBy].concat(j.team).map((m) => el('li', { class: 'chip' + (m === j.sentBy ? ' chip-owner' : '') }, personLabel(m, known[m]))));
    const area = el('div');
    const msg = el('div');
    const editBtn = mayEdit ? el('button', { type: 'button', class: 'link', text: t('team_edit'), onclick: edit }) : null;
    function edit() {
      const list = j.team.slice();
      const input = el('input', { id: 'team-add', type: 'email', dir: 'ltr', autocomplete: 'off', placeholder: 'name' + DOMAIN, list: 'staff-list' });
      const picker = staffList();
      const chips = el('ul', { class: 'chips' });
      const save = el('button', { type: 'button', class: 'btn', text: t('team_save') });
      function draw() {
        chips.replaceChildren(...list.map((m) => el('li', { class: 'chip' }, personLabel(m, findStaff(m) || known[m]),
          el('button', { type: 'button', class: 'chip-x', 'aria-label': t('np_remove', { email: m }), text: '×', onclick: () => { const at = list.indexOf(m); list.splice(at, 1); draw(); refocus(chips, '.chip-x', at, input); } }))));
      }
      function add() {
        msg.replaceChildren();
        const raw = input.value.split(/[,;\s،]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
        const bad = raw.filter((m) => !A.isEmail(m) || !A.companyEmail(m));
        for (const m of raw) if (!bad.includes(m) && !list.includes(m) && m !== j.sentBy) list.push(m);
        input.value = bad.join(', ');
        const scope = input.closest('.team-edit') || area;
        if (bad.length) {
          const errs = errorBox(new Error(t('p_team', { d: DOMAIN, list: bad.join(', ') })));
          msg.replaceChildren(errs);
          flagFields(scope, [input], errs);
        } else flagFields(scope, []);
        if (raw.includes(j.sentBy)) msg.append(el('p', { class: 'hint', role: 'status', text: t('team_owner', { email: j.sentBy }) }));
        draw();
        return bad.length === 0;
      }
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      save.addEventListener('click', async () => {
        if (input.value.trim() && !add()) return;
        save.disabled = true;
        try { redraw(await api.setTeam(j.id, list)); say(t('team_saved')); } catch (err) { msg.replaceChildren(errorBox(err)); save.disabled = false; }
      });
      draw();
      loadDirectory().then(draw);
      editBtn.hidden = true;
      area.replaceChildren(el('div', { class: 'team-edit' },
        chips,
        el('div', { class: 'add-row' }, el('label', { class: 'sr-only', for: 'team-add', text: t('np_team', { company: cfg.company }) }), input, picker,
          el('button', { type: 'button', class: 'btn btn-quiet', text: t('np_add'), onclick: add })),
        el('p', { class: 'hint' }, tn('np_team_hint', { d: DOMAIN })),
        el('div', { class: 'send-row' }, save, el('button', { type: 'button', class: 'link', text: t('pd_cancel'), onclick: () => redraw(j) }))));
      input.focus();
    }
    return el('section', { class: 'block', 'aria-labelledby': 'team-h' },
      el('div', { class: 'block-head' }, el('h2', { id: 'team-h', text: t('team_h') }), editBtn),
      people,
      mayEdit ? null : el('p', { class: 'hint' }, tn('team_only_owner', { email: ltr(j.sentBy) })),
      area, msg);
  }

  // ---------- people at the company ----------

  // Names and approved positions of staff, for picking collaborators. Asked for once per sign-in.
  async function loadDirectory() {
    if (!directory && api.staffDirectory) {
      const mine = api;
      let list;
      try { list = await mine.staffDirectory(); } catch (err) { list = []; }
      if (api !== mine) return list;
      directory = list;
    }
    return directory || [];
  }
  const findStaff = (email) => (directory || []).find((x) => x.email === email) || null;
  // Suggestions under a collaborator box: each address with the name and approved position beside it.
  function staffList() {
    const box = el('datalist', { id: 'staff-list' });
    loadDirectory().then((list) => box.replaceChildren(...list.filter((x) => x.email !== user.email).map((x) =>
      el('option', { value: x.email, label: [x.name, posName(x.position)].filter(Boolean).join(L.lang === 'ar' ? '، ' : ', ') }))));
    return box;
  }
  // A person in a chip: the name if known, the approved position beside it, and the address.
  function personLabel(email, info) {
    const pos = info && info.position ? posName(info.position) : '';
    return el('span', { class: 'person', title: email },
      info && info.name ? el('bdi', { class: 'person-name', text: info.name }) : ltr(email),
      pos ? el('span', { class: 'person-pos', text: pos }) : null);
  }

  function partsList(s) {
    const out = [];
    if (s.parts.input.length) out.push(t('sh_input') + ' (' + s.parts.input.length + ')');
    if (s.parts.boq) out.push(t('sh_boq'));
    if (s.parts.drawings) out.push(t('sh_drawings'));
    if (s.parts.zip) out.push(t('sh_zip'));
    if (s.parts.files.length) out.push(s.parts.files.join(', '));
    return listJoin(out);
  }

  function shareState(s) {
    if (s.revoked) return t('sh_state_ended', { date: fmtShort(s.revoked) });
    if (!s.active) return t('sh_state_ran_out', { date: fmtEnd(s.expires, false) });
    return t('sh_state_on', { date: fmtEnd(s.expires) });
  }

  // Makes a share. A personal email address needs a reviewer: the backend asks a reviewer to confirm the address first
  // (e_webmail_confirm) and the page asks them; anyone else is told to ask a reviewer (plan row N8). null when the
  // reviewer says no.
  async function shareAsked(body) {
    try {
      return await api.createShare(body);
    } catch (err) {
      if (err.key !== 'e_webmail_confirm') throw err;
      if (!confirm(t('sh_webmail_q', { email: body.email }))) return null;
      return api.createShare(Object.assign({}, body, { webmail: true }));
    }
  }

  function sharesBlock(j, update) {
    const shares = j.shares || [];
    // A draft waiting on answers stays inside the company until the answers are in, and a version waiting for the
    // manual check until it is released.
    const released = j.versions.filter((v) => !v.draft && !v.replaced && !(seesCheck(j) && v.v === j.versions.length));
    const msg = el('div');
    const listNode = shares.length
      ? el('table', { class: 'register shares' },
          el('thead', null, el('tr', null, ['sh_email', 'sh_what', 'sh_which', 'sh_until'].map((h) => el('th', { scope: 'col', text: t(h) })), el('th', { scope: 'col' }, el('span', { class: 'sr-only', text: t('sh_end') })))),
          el('tbody', null, shares.slice().reverse().map((s) => el('tr', { class: s.active ? null : 'row-off', 'data-key': 'sh:' + s.id },
            el('td', { 'data-label': t('sh_email') }, ltr(s.email), s.note ? el('span', { class: 'sub', dir: 'auto', text: s.note }) : null,
              s.accepted ? el('span', { class: 'sub', text: t('sh_accepted', { date: fmtShort(s.accepted) }) })
                : s.active ? el('span', { class: 'sub', text: t('sh_not_accepted') }) : null),
            el('td', { 'data-label': t('sh_what'), text: partsList(s) }),
            el('td', { 'data-label': t('sh_which'), text: s.v === -1 ? t('sh_follow') : s.v ? t('sh_only', { n: s.v }) : t('none') }),
            el('td', { 'data-label': t('sh_until'), text: shareState(s) }),
            el('td', { class: 'v-actions' }, s.active && mayEndShare(j, s) ? el('button', { type: 'button', class: 'link', text: t('sh_end'), onclick: async () => {
              if (!confirm(t('sh_end_q', { email: s.email }))) return;
              try { update(await api.revokeShare(j.id, s.id)); say(t('sh_ended')); } catch (err) { msg.replaceChildren(errorBox(err)); }
            } }) : null)))))
      : el('p', { class: 'empty', text: t('sh_none') });

    const email = el('input', { id: 'sh-email', type: 'email', dir: 'ltr', autocomplete: 'off', placeholder: 'name@example.com' });
    const which = el('select', { id: 'sh-which' },
      el('option', { value: 'follow', text: t('sh_follow') }),
      released.slice().reverse().map((v) => el('option', { value: String(v.v), text: t('sh_only', { n: v.v }) })));
    const parts = (j.inputGone ? ['boq', 'drawings', 'zip'] : ['input', 'boq', 'drawings', 'zip']).map((k) => {
      const box = el('input', { type: 'checkbox', value: k });
      box.checked = k === 'boq';
      return { k, box, node: el('label', { class: 'check' }, box, el('span', { text: t('sh_' + k) })) };
    });
    const until = el('input', { id: 'sh-until', type: 'date', value: addDays(today(), cfg.shareDefaultDays), min: addDays(today(), 1), max: addDays(today(), cfg.shareMaxDays) });
    const note = el('input', { id: 'sh-note', dir: 'auto', maxlength: '500' });
    const btn = el('button', { type: 'submit', class: 'btn', text: t('sh_btn') });
    const form = el('form', { class: 'share-form', novalidate: true, onsubmit: async (e) => {
      e.preventDefault();
      msg.replaceChildren();
      const addr = email.value.trim().toLowerCase();
      const want = {};
      for (const p of parts) want[p.k] = p.box.checked;
      const problems = [];
      const bad = [];
      if (!A.isEmail(addr)) { problems.push(t('p_email', { list: addr || '...' })); bad.push(email); }
      else if (A.companyEmail(addr)) { problems.push(t('p_outside_company', { list: addr })); bad.push(email); }
      const who = A.isEmail(addr) ? addr : t('p_them');
      if (!Object.values(want).some(Boolean)) { problems.push(t('p_outside_parts', { email: who })); bad.push(parts[0].box); }
      if (!(until.value >= addDays(today(), 1) && until.value <= addDays(today(), cfg.shareMaxDays))) { problems.push(t('p_until', { email: who, max: L.days(cfg.shareMaxDays) })); bad.push(until); }
      const errs = problems.length ? problemBox(t('before_next'), problems) : null;
      if (errs) msg.replaceChildren(errs);
      flagFields(e.target, bad, errs);
      if (errs) return;
      const follow = which.value === 'follow';
      const body = {
        id: j.id, email: addr, follow, v: follow ? 0 : Number(which.value), expires: until.value, note: note.value.trim(), lang: L.lang,
        parts: { input: want.input ? j.files.filter((f) => f.kind !== 'document').map((f) => f.name) : [], boq: want.boq, drawings: want.drawings, zip: want.zip, files: [] }
      };
      btn.disabled = true;
      try {
        const s = await shareAsked(body);
        if (!s) { btn.disabled = false; return; }
        say(t('sh_made', { email: addr }));
        update((cur) => cur.filter((x) => x.id !== s.id).concat([s]));
      } catch (err) {
        msg.replaceChildren(errorBox(err));
        btn.disabled = false;
      }
    } },
    el('h3', { text: t('sh_btn') }),
    el('div', { class: 'share-grid' },
      field('sh-email', t('sh_email'), email),
      field('sh-which', t('sh_which'), which),
      el('fieldset', { class: 'share-parts' }, el('legend', { text: t('sh_what') }), parts.map((p) => p.node)),
      field('sh-until', t('sh_until'), until),
      field('sh-note', t('sh_note'), note, t('optional'))),
    released.length ? null : el('p', { class: 'hint', text: t('sh_no_version') }),
    el('div', { class: 'send-row' }, btn),
    msg);

    return el('section', { class: 'block', 'aria-labelledby': 'sh-h' },
      el('h2', { id: 'sh-h', text: t('sh_h') }),
      el('p', { class: 'hint lede-hint', text: t('sh_intro', { guest_how: guestHow() }) + ' ' + t('sh_rules', { days: L.days(cfg.shareDefaultDays), max: L.days(cfg.shareMaxDays) }) }),
      listNode,
      isFinished(j) ? null : form);
  }

  // A file name or version stays left to right. A read that started part way through a file, and the page
  // images of a version, are said in the page's language.
  function axDetail(detail, action) {
    const d = detail.replace(/^(zip|file|input|page) /, '');
    // Details the log writes in words are said in the page's language: the files in a sent project, and
    // whether a deleted project had been confirmed (the backend writes "unconfirmed", the demo "not confirmed").
    const count = action === 'project sent' && d.match(/^(\d+) files$/);
    if (count) return [el('span', { class: 'muted', text: count[1] === '1' ? t('ax_file_one') : t('ax_files', { n: count[1] }) })];
    if (action === 'files deleted' && d === 'confirmed') return [el('span', { class: 'muted', text: t('ax_was_confirmed') })];
    if (action === 'files deleted' && d === 'closed') return [el('span', { class: 'muted', text: t('ax_was_closed') })];
    if (action === 'files deleted' && (d === 'unconfirmed' || d === 'not confirmed')) return [el('span', { class: 'muted', text: t('ax_not_confirmed') })];
    const from = d.match(/^(.*) from byte (\d+)$/);
    const pages = d.match(/^(V\d+) pages$/);
    const name = from ? from[1] : pages ? pages[1] : d;
    const extra = from ? t('ax_from_byte', { n: from[2] }) : pages ? t('ax_pages') : '';
    return [el('span', { class: 'muted', dir: 'ltr', text: name }), extra ? el('span', { class: 'muted', text: ' ' + extra }) : null];
  }

  function accessBlock(j) {
    const slot = el('div');
    const btn = el('button', { type: 'button', class: 'btn btn-quiet', text: t('ax_btn'), onclick: async () => {
      btn.disabled = true;
      slot.replaceChildren(el('p', { class: 'muted', text: t('loading') }));
      try {
        const rows = await api.jobAccess(j.id);
        const had = document.activeElement === btn || focusLost();
        btn.hidden = true;
        sec.classList.add('ax-loaded');
        slot.replaceChildren(rows.length ? el('ul', { class: 'log' }, rows.map((r) => el('li', null,
          el('span', { class: 'log-at', text: fmtTime(r.at) }),
          el('span', null, r.email ? ltr(r.email) : null, ' ',
            r.action === 'position access' ? [L.axPos(r.detail), ' ', el('span', { class: 'muted', text: L.ax(r.action) })]
              : [L.ax(r.action), ' ', r.detail && r.action !== 'confidentiality accepted' ? axDetail(r.detail, r.action) : null]))))
          : el('p', { class: 'empty', text: t('ax_none') }));
        const head = document.getElementById('ax-h');
        if (had && head) { head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true }); }
      } catch (err) {
        btn.disabled = false;
        slot.replaceChildren(errorBox(err));
      }
    } });
    // On paper the section shows only once the list is loaded: the button that loads it does not print.
    const sec = el('section', { class: 'block ax-block', 'aria-labelledby': 'ax-h' }, el('h2', { id: 'ax-h', text: t('ax_h') }), btn, slot);
    return sec;
  }

  function reviewerBlock(j, redraw, inCheck) {
    // Keeping for testing is decided before confirming: once the files are deleted there is nothing left to keep.
    if (!user.reviewer || j.filesDeletedOn) return null;
    const msg = el('div');
    const keep = el('input', { type: 'checkbox', id: 'keep', onchange: async () => {
      try { redraw(await api.setKeepForTesting(j.id, keep.checked)); } catch (err) { keep.checked = !keep.checked; msg.replaceChildren(errorBox(err)); }
    } });
    keep.checked = !!j.keepForTesting;
    const n = j.versions.length;
    const parts = [];
    if (j.status === 'checking') {
      // The note can run to paragraphs: the box grows with it, and the count says how much room is left.
      // The concerns put on the pages count toward the same limit as the note.
      const d = concernDraft(j.id, 'back', n);
      const note = el('textarea', { id: 'sendback-note', rows: '6', dir: 'auto', maxlength: String(REVIEW_NOTE_MAX), 'aria-describedby': 'sendback-hint sendback-count' });
      note.value = d.text;
      const count = el('span', { id: 'sendback-count', class: 'hint rv-count' });
      const counted = () => {
        count.textContent = t('rv_count', { n: draftTotal(d, note.value).toLocaleString(L.locale()), max: REVIEW_NOTE_MAX.toLocaleString(L.locale()) });
      };
      const sized = () => {
        counted();
        note.style.height = 'auto';
        note.style.height = Math.min(note.scrollHeight + 4, Math.round(window.innerHeight * 0.6)) + 'px';
      };
      note.addEventListener('input', () => { d.text = note.value; sized(); });
      requestAnimationFrame(sized);
      watchDraft(d, counted);
      const concerns = concernList(d, { id: 'rv', empty: t(inCheck ? 'ct_none_check' : 'ct_none_back'),
        open: inCheck ? null : el('a', { href: '#/job/' + j.id + '/v/' + n + '/check', text: t('ct_open_check', { n }) }) });
      // Concerns and a note go to the takeoff team only with Send back. Releasing or skipping drops them, so a
      // reviewer who has written any is asked first, on the page.
      const unsent = () => {
        const k = d.list.length + (d.open ? 1 : 0) + (note.value.trim() ? 1 : 0);
        return k ? t('rv_unsent', { n: k }) : '';
      };
      const releaseAsk = el('div', { class: 'ask-slot' });
      // While fixes to the marks wait, Release only marks the version to go once the takeoff PC has applied them
      // (docs/fixes-during-check.md). how 'asIs' lets go of the fixes the PC skipped, and the version goes once the
      // ones still waiting are in; 'drop' takes back the fixes still waiting too and releases at once.
      const release = async (how) => {
        let next;
        try {
          // Letting go of skipped fixes names how many the page showed.
          next = await api.releaseVersion(j.id, n, how === 'drop', how === 'asIs', how && wait ? wait.skipped : undefined);
        } catch (err) {
          // The takeoff PC skipped more since the page was drawn: they are shown before anything is let go.
          if (!err || err.key !== 'e_skips_changed') throw err;
          trayNote(t('e_skips_changed'), true);
          redraw(await api.getJob(j.id));
          return;
        }
        concernDrafts.delete(d.key);
        redraw(next);
        say(t(next && next.releaseWait ? 'rv_release_waits' : 'rv_released'));
      };
      const wait = j.releaseWait && j.releaseWait.v === n ? j.releaseWait : null;
      const waitParts = [];
      if (wait) {
        const pc = el('p', { class: 'rv-pc', hidden: true });
        if (!wait.held && !wait.skipped) {
          withService((w) => {
            if (!w) return;
            pc.textContent = t(w.off ? 'rv_pc_off' : 'rv_pc_on');
            pc.className = 'rv-pc' + (w.off ? ' warn-line' : '');
            pc.hidden = false;
          });
        }
        const said = wait.held ? t('rv_wait_held_' + (wait.held.why === 'failed' ? 'failed' : 'norecipe'), { n, error: wait.held.error || '-' })
          : wait.skipped ? t(wait.n ? 'rv_wait_skipped_open' : 'rv_wait_skipped', { n, k: wait.skipped, m: wait.n }) : t('rv_wait_fixes', { n, k: wait.n });
        const act = (label, cls, run) => el('button', { class: cls, type: 'button', text: label, onclick: async (e) => {
          const b = e.currentTarget;
          msg.replaceChildren();
          b.disabled = true;
          try { await run(); } catch (err) { msg.replaceChildren(errorBox(err)); b.disabled = false; }
        } });
        waitParts.push(el('p', { class: wait.held || wait.skipped ? 'rv-wait mk-held' : 'rv-wait mk-due', role: 'status', text: said }), pc,
          el('div', { class: 'send-row' },
            wait.held || wait.skipped ? act(t(wait.held ? 'rv_drop_release' : 'rv_as_is', { n }), 'btn', () => release(wait.held ? 'drop' : 'asIs')) : null,
            act(t('rv_cancel_wait'), 'btn btn-quiet', async () => {
              const next = await api.cancelRelease(j.id, n);
              redraw(next);
              say(t('rv_wait_cancelled', { n }));
            })));
      }
      const releaseBtn = el('button', { class: 'btn', type: 'button', text: t('rv_release', { n }), onclick: async () => {
        msg.replaceChildren();
        const words = unsent();
        if (words) { askFirst(releaseAsk, releaseBtn, [t('rv_unsent_ask', { n }), words], null, t('rv_unsent_yes'), release); return; }
        try { await release(); } catch (err) { msg.replaceChildren(errorBox(err)); }
      } });
      // Skipping sits beside release: the team gets the version as the takeoff PC sent it.
      const skip = skipButton(j, n, redraw, 'btn btn-quiet', unsent, () => concernDrafts.delete(d.key));
      parts.push(el('p', null, tn('rv_wait', { n })),
        inCheck ? null : el('p', null, el('a', { href: '#/job/' + j.id + '/v/' + n + '/check', text: t('rv_view', { n }) })),
        ...(wait ? waitParts : [el('div', { class: 'send-row' },
          releaseBtn,
          skip[0]),
        releaseAsk,
        skip[1]]),
        concerns,
        el('div', { class: 'field rv-back' },
          el('label', { for: 'sendback-note', text: t('rv_change') }),
          el('p', { id: 'sendback-hint', class: 'hint', text: t('rv_change_hint') }),
          note,
          el('div', { class: 'rv-back-row' }, count,
            el('button', { class: 'btn btn-quiet', type: 'button', text: t('rv_back'), onclick: async (e) => {
              const scope = note.closest('section') || document.body;
              const said = note.value.trim();
              const bad = !said && !d.list.length ? t('rv_back_empty') : draftTotal(d, said) > REVIEW_NOTE_MAX ? t('ct_too_long', { max: REVIEW_NOTE_MAX.toLocaleString(L.locale()) }) : '';
              if (bad) { const errs = errorBox(new Error(bad)); msg.replaceChildren(errs); flagFields(scope, [note], errs); return; }
              flagFields(scope, []);
              const sent = e.currentTarget;
              sent.disabled = true;
              try {
                const next = await api.sendBack(j.id, said, draftPayload(d), n);
                concernDrafts.delete(d.key);
                redraw(next);
                say(t('rv_sent_back'));
              } catch (err) { msg.replaceChildren(errorBox(err)); sent.disabled = false; }
            } }))));
    }
    parts.push(el('label', { class: 'check' }, keep, el('span', { text: t('rv_keep') })));
    return el('section', { class: 'block block-review', 'aria-labelledby': 'rv-h' }, el('h2', { id: 'rv-h', text: t('rv_title') }), parts, msg);
  }

  // The longest note a reviewer can send back, as the backend's maxReviewNote.
  const REVIEW_NOTE_MAX = 10000;

  function activityText(a) {
    if (!a.kind) return [el('bdi', { text: a.text || '' })];
    // A change of the details lists each field with its old and new value.
    if (a.kind === 'edited') {
      const out = tn(a.redo ? 'a_edited_redo' : 'a_edited', { by: a.by ? ltr(a.by) : '' });
      out.push(el('ul', { class: 'log-changes' }, (a.changes || []).map((c) => el('li', null,
        tn('ed_change', { field: t(EDIT_LABEL[c.f] || 'none'), from: editValue(c.f, c.from), to: editValue(c.f, c.to) })))));
      return out;
    }
    if (a.kind === 'points') {
      const out = tn('a_points', { by: a.by ? ltr(a.by) : '', v: a.v });
      out.push(el('ul', { class: 'log-changes' }, (a.changes || []).map((c) => el('li', null,
        tn('dp_change_line', { label: el('bdi', { text: c.label }), was: c.was || t('dp_none'), n: c.n })))));
      return out;
    }
    if (a.kind === 'filesadded') {
      const out = tn(a.redo ? 'a_filesadded_redo' : 'a_filesadded', { by: a.by ? ltr(a.by) : '', names: ltr((a.names || []).join(', ')) });
      if (a.note) out.push(el('bdi', { class: 'pre log-note', text: a.note }));
      return out;
    }
    // A share ended by a block typed into the Staff tab names the blocked person, not someone who ended it.
    if (a.kind === 'unshared' && a.blocked) return tn('a_unshared_blocked', { by: a.by ? ltr(a.by) : '', to: a.to ? ltr(a.to) : '' });
    // A send-back note and a closing note keep their paragraphs, on lines of their own under the entry.
    const note = (a.kind === 'sentback' || a.kind === 'closed') && a.note ? el('bdi', { class: 'pre log-note', text: a.note }) : a.note;
    // A version the PC sent on a project without the reviewer check, and legend marks that undid some, have lines
    // of their own.
    const key = a.kind === 'fixesheld' ? 'a_fixesheld_' + (a.check ? 'check_' : '') + (a.why === 'failed' ? 'failed' : 'norecipe')
      : a.kind === 'releasewait' && a.s ? (a.n ? 'a_releasewait_sn' : 'a_releasewait_s')
      : a.kind === 'fixes' && a.t ? (a.c ? 'a_fixes_tc' : 'a_fixes_t')
      : a.kind === 'fixes' && a.c ? 'a_fixes_c' : a.kind === 'fixesdone' && a.m ? 'a_fixesdone_m'
      : a.kind === 'linesheld' ? 'a_linesheld_' + (a.why === 'failed' ? 'failed' : 'norecipe')
      : a.kind === 'lines' && a.c ? 'a_lines_c' : a.kind === 'linesdone' && a.h ? (a.m ? 'a_linesdone_hm' : 'a_linesdone_h')
      : a.kind === 'linesdone' && a.m ? 'a_linesdone_m' : a.kind === 'boqcompared' && a.m ? 'a_boqcompared_m'
      : a.kind === 'released' && a.skipped ? 'a_released_skipped' : a.kind === 'released' && a.auto ? 'a_released_auto'
      : a.kind === 'sentback' && !a.note ? 'a_sentback_only' : a.kind === 'closed' && a.note ? 'a_closed_note' : a.kind === 'symbolmarks' && a.c ? 'a_symbolmarks_c'
      : a.kind === 'held' && !a.n ? 'a_held_files'
      : a.kind === 'replies' && a.c ? 'a_replies_c' : a.kind === 'queriesnew' && a.m ? 'a_queriesnew_m'
      : a.kind === 'sent' && (a.later || []).includes('drawings') ? 'a_sent_later' : 'a_' + a.kind;
    const out = tn(key, { by: a.by ? ltr(a.by) : '', to: a.to ? ltr(a.to) : '', v: a.v, n: a.kind === 'sentback' ? (a.concerns || []).length : a.n, m: a.m, c: a.c, r: a.r, h: a.h, t: a.t, s: a.s, note, hours: a.hours });
    if (a.date && a.date !== dayOf(a.at)) out.push(el('span', { class: 'muted' }, ' (', t('date_given', { date: fmtDay(a.date) }), ')'));
    return out;
  }

  // The fields a change of the details names, and their values as the page's language says them.
  const EDIT_LABEL = { project: 'f_project', client: 'tb_client', unit: 'tb_unit', dateGiven: 'tb_date', due: 'tb_due', scope: 'tb_scope',
    legend: 'tb_legend', rfp: 'tb_rfp', specs: 'tb_specs', products: 'tb_products', notes: 'tb_notes' };
  function editValue(f, v) {
    if (f === 'products') {
      const chosen = Object.entries(v || {}).filter(([, p]) => p && (p.maker || p.model));
      return chosen.length ? ltr(listJoin(chosen.map(([k, p]) => L.slot(k) + ': ' + [p.maker, p.model].filter(Boolean).join(' ')))) : t('decide_rfp');
    }
    if (f === 'specs') return v === 'documents' ? t('tb_specs_docs') : specsText(v || {});
    if (v === '' || v == null) return el('span', { class: 'muted', text: t('none') });
    if (f === 'due' || f === 'dateGiven') return fmtDay(String(v).slice(0, 10));
    if (f === 'legend') return t('np_legend_' + v);
    if (f === 'rfp') return t('np_rfp_' + v);
    if (f === 'unit') return unitName(v) || v;
    if (f === 'scope') return v === 'all' ? t('tb_scope_find') : listJoin([].concat(v).map(L.scope));
    return el('bdi', { text: String(v) });
  }

  // The concerns of a send-back are listed under it. A concern on a page opens the version made after the send-back,
  // since the one sent back has left the site.
  function activityBlock(j) {
    return el('section', { class: 'block', 'aria-labelledby': 'a-h' },
      el('h2', { id: 'a-h', text: t('activity') }),
      el('ul', { class: 'log' }, j.activity.slice().reverse().map((a) => el('li', null,
        el('span', { class: 'log-at', text: fmtTime(a.at) }), el('span', null, activityText(a),
          a.kind === 'sentback' ? sentConcerns(j, a.id, a.concerns) : null)))));
  }

  // ---------- legend list ----------

  // The symbols the takeoff read from the legend and the drawings, each with its picture, its reading, its system
  // and how many were counted. Anyone on the project confirms a reading or gives the right one; a correction
  // reaches the takeoff PC with the project while the counting goes on. The panel loads the list itself, and
  // changed(list) hears each mark saved.
  let legendShow = 'all';
  let legendSeq = 0;
  const LEGEND_PIC = /^data:image\/(png|jpeg|webp|svg\+xml);base64,/;
  function legendCounts(entries) {
    const ok = entries.filter((e) => e.mark && e.mark.ok).length;
    const fixed = entries.filter((e) => e.mark && !e.mark.ok).length;
    return { n: entries.length, ok, fixed, left: Math.max(0, entries.length - ok - fixed) };
  }
  const legendSum = (c) => tn('lg_sum', { n: c.n, ok: c.ok, fixed: c.fixed, left: c.left });
  const legendShort = (c) => tn(c.left ? 'lg_short' : 'lg_short_done', { n: c.n, left: c.left });
  const legendIcon = () => viewIcon('legend');

  // read, when given, is the list already read with the project. brief: the block above already gives the count, so
  // the panel leaves out its own summary and how-to line.
  function legendPanel(id, changed, read, brief) {
    const uid = 'lg' + (++legendSeq);
    const box = el('div', { class: 'lg-panel' }, el('p', { class: 'muted', text: t('loading') }));
    const msg = el('div', { class: 'lg-msg' });
    const mine = api;
    let data = read || null;
    let editing = '';
    if (!data) (async () => {
      try { data = await mine.getSymbols(id); } catch (err) { if (api === mine) box.replaceChildren(errorBox(err)); return; }
      if (api === mine) draw();
    })();
    const shownOf = () => data.entries.filter((e) => legendShow === 'all'
      || (legendShow === 'left' ? !e.mark : legendShow === 'ok' ? e.mark && e.mark.ok : e.mark && !e.mark.ok));

    function draw(focusKey) {
      if (!data.entries.length) { box.replaceChildren(el('p', { class: 'empty', text: t('lg_empty') })); return; }
      const c = legendCounts(data.entries);
      const sel = el('select', { id: uid + '-show' }, [['all', c.n], ['left', c.left], ['ok', c.ok], ['fixed', c.fixed]]
        .map(([k, n]) => el('option', { value: k, selected: legendShow === k, text: t('lg_show_' + k, { n }) })));
      sel.addEventListener('change', () => { legendShow = sel.value; editing = ''; draw(); });
      const shown = shownOf();
      box.replaceChildren(
        brief && data.canMark ? '' : el('p', { class: 'lg-sum' }, legendSum(c)),
        brief && data.canMark ? '' : el('p', { class: 'hint lg-intro', text: t(data.canMark ? 'lg_intro' : 'lg_closed') }),
        el('div', { class: 'lg-bar' },
          el('label', { for: uid + '-show', text: t('lg_show') }), sel,
          data.updatedOn ? el('span', { class: 'muted lg-when', text: t('lg_updated', { when: fmtTime(data.updatedOn) }) }) : null),
        msg,
        shown.length ? el('ol', { class: 'lg-list' }, shown.map((e) => row(e, data.entries.indexOf(e))))
          : el('p', { class: 'empty', text: t('lg_none_shown') }));
      if (focusKey) {
        const li = [...box.querySelectorAll('li[data-key]')].find((n) => n.dataset.key === focusKey);
        if (li) land(li.querySelector('form.lg-fix input') || li.querySelector('.lg-acts button') || li);
      }
    }

    function row(e, idx) {
      const m = e.mark;
      const name = e.label;
      const pic = LEGEND_PIC.test(e.pic || '')
        ? el('button', { type: 'button', class: 'lg-pic', 'aria-pressed': 'false', title: t('lg_bigger'), 'aria-label': t('lg_bigger_of', { name }),
          onclick: (ev) => {
            const b = ev.currentTarget;
            const big = b.closest('li').classList.toggle('big');
            b.setAttribute('aria-pressed', String(big));
            b.title = t(big ? 'lg_smaller' : 'lg_bigger');
          } }, el('img', { src: e.pic, alt: '' }))
        : el('span', { class: 'lg-pic lg-nopic', text: t('lg_no_pic') });
      const counted = e.count == null ? t('lg_not_counted') : t('lg_counted', { n: Number(e.count).toLocaleString(L.locale()) });
      const state = !m ? el('p', { class: 'lg-state', text: t('lg_none') })
        : m.ok ? el('p', { class: 'lg-state ok' }, tn('lg_ok_by', { by: ltr(shortName(m.by)) }))
          : el('p', { class: 'lg-state fixed' }, tn('lg_fixed_by', { by: ltr(shortName(m.by)), fix: m.fix }));
      const acts = data.canMark ? el('div', { class: 'lg-acts' },
        m && m.ok ? null : el('button', { type: 'button', class: 'btn btn-small', 'aria-label': t('lg_right_of', { name }), text: t('lg_right'), onclick: () => save(e.key, { ok: true }) }),
        el('button', { type: 'button', class: 'btn btn-quiet btn-small', 'aria-expanded': editing === e.key ? 'true' : 'false', 'aria-label': t('lg_fix_of', { name }), text: t('lg_fix'),
          onclick: () => { editing = editing === e.key ? '' : e.key; msg.replaceChildren(); draw(e.key); } }),
        m ? el('button', { type: 'button', class: 'link lg-undo', 'aria-label': t('lg_undo_of', { name }), text: t('lg_undo'), onclick: () => save(e.key, null) }) : null) : null;
      return el('li', { value: String(idx + 1), 'data-key': e.key, class: m ? (m.ok ? 'is-ok' : 'is-fixed') : null },
        pic,
        el('div', { class: 'lg-body' },
          el('p', { class: 'lg-reading' }, el('bdi', { text: name })),
          el('p', { class: 'lg-meta' }, e.system ? el('bdi', { text: e.system }) : null, e.system ? ', ' : null, counted),
          e.note ? el('p', { class: 'lg-note' }, el('bdi', { text: e.note })) : null,
          state,
          acts,
          editing === e.key && data.canMark ? fixForm(e, idx) : null));
    }

    function fixForm(e, idx) {
      const fid = uid + '-fix-' + idx;
      const input = el('input', { id: fid, type: 'text', dir: 'auto', maxlength: '300', autocomplete: 'off', value: e.mark && !e.mark.ok ? e.mark.fix : '' });
      const form = el('form', { class: 'lg-fix', novalidate: true, onsubmit: (ev) => {
        ev.preventDefault();
        const v = input.value.trim();
        if (!v) {
          const errs = errorBox(new Error(t('lg_fix_empty')));
          msg.replaceChildren(errs);
          flagFields(form, [input], errs);
          return;
        }
        save(e.key, { ok: false, fix: v });
      } },
        el('label', { for: fid, text: t('lg_fix_label') }),
        input,
        el('div', { class: 'lg-fix-row' },
          el('button', { type: 'submit', class: 'btn btn-small', text: t('lg_save') }),
          el('button', { type: 'button', class: 'link', text: t('lg_cancel'), onclick: () => { editing = ''; msg.replaceChildren(); draw(e.key); } })));
      return form;
    }

    async function save(key, value) {
      msg.replaceChildren();
      const order = shownOf().map((x) => x.key);
      const at = order.indexOf(key);
      let next;
      try { next = await mine.markSymbols(id, { [key]: value }); } catch (err) { if (api === mine) msg.replaceChildren(errorBox(err)); return; }
      if (api !== mine) return;
      data = next;
      editing = '';
      // The keyboard goes on down the list after a confirmation, and stays on the symbol after a correction or an
      // undo, or moves on when the symbol has left the list shown.
      const after = shownOf().map((x) => x.key);
      const rest = order.slice(at + 1).filter((k) => after.includes(k));
      const here = after.includes(key) ? key : '';
      draw(value && value.ok ? rest[0] || here || after[0] : here || rest[0] || after[0]);
      say(t(value === null ? 'lg_undone' : value.ok ? 'lg_confirmed' : 'lg_corrected'));
      if (changed) changed(data);
    }
    if (read) draw();
    return box;
  }

  // The legend list on its own, over the page, for the viewer: the icon in the version's heading opens it.
  function openLegend(j, changed) {
    const head = el('h2', { id: 'lg-dlg-h' }, t('lg_title'), ' ', el('bdi', { class: 'muted', text: j.project }));
    const close = el('button', { type: 'button', class: 'btn btn-quiet btn-small', text: t('lg_close'), onclick: () => dlg.close() });
    const dlg = el('dialog', { class: 'lg-dialog', 'aria-labelledby': 'lg-dlg-h' },
      el('div', { class: 'lg-dlg-head' }, head, close),
      legendPanel(j.id, changed));
    const from = document.activeElement;
    dlg.addEventListener('close', () => { dlg.remove(); if (from && from.isConnected) from.focus(); });
    document.body.append(dlg);
    dlg.showModal();
  }

  // The project page: how far the team got with the legend list, and the list itself under a button.
  let legendOpenFor = '';
  // brief: in the Questions for you box, one short line in place of the summary and the reasons.
  function legendBlock(j, read, brief) {
    const sm = j.symbols;
    if (!sm) return null;
    const summary = el('p', { class: 'lg-sum' });
    const paint = (c) => summary.replaceChildren(...(brief ? legendShort(c) : legendSum(c)));
    paint({ n: sm.n, ok: sm.ok || 0, fixed: sm.fixed || 0, left: Math.max(0, sm.n - (sm.ok || 0) - (sm.fixed || 0)) });
    const slot = el('div', { id: 'lg-slot', class: 'lg-slot' });
    const label = el('span');
    const btn = el('button', { type: 'button', class: 'btn btn-quiet lg-open', 'aria-controls': 'lg-slot' }, legendIcon(), label);
    const set = (open) => {
      legendOpenFor = open ? j.id : '';
      slot.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      label.textContent = t(open ? 'lg_hide' : 'lg_open');
      if (open && !slot.firstChild) slot.append(legendPanel(j.id, (data) => paint(legendCounts(data.entries)), read, brief));
    };
    btn.addEventListener('click', () => set(slot.hidden));
    set(legendOpenFor === j.id);
    // A list opened later is read afresh.
    read = null;
    return el('section', { class: 'block lg-block', 'aria-labelledby': 'lg-h' },
      el('h2', { id: 'lg-h', text: t('lg_title') }),
      brief ? el('div', { class: 'lg-line' }, summary, btn) : [summary, el('p', { class: 'hint', text: t('lg_why') }), el('p', { class: 'send-row' }, btn)],
      slot);
  }

  // ---------- questions on the count ----------

  // What the takeoff could not settle from the drawings. Each question says what the count uses now, so counting
  // goes on. Anyone on the project says the call is right, picks one of the choices given or writes the answer;
  // an answer reaches the takeoff PC with the project. The panel loads the questions itself, and changed(list)
  // hears each answer saved.
  let queriesShow = 'all';
  let queriesSeq = 0;
  // The longest answer, as the backend's maxQueryText.
  const QUERY_MAX = 2000;
  function queryCounts(entries) {
    const done = entries.filter((e) => e.answer).length;
    return { n: entries.length, done, left: entries.length - done };
  }
  const querySum = (c) => tn('qc_sum', { n: c.n, done: c.done, left: c.left });
  const queryShort = (c) => tn(c.left ? 'qc_short' : 'qc_short_done', { n: c.n, left: c.left });
  const queryIcon = () => viewIcon('ask');

  // read, when given, is the list already read with the project. brief: as for the legend list.
  function queriesPanel(id, changed, read, brief) {
    const uid = 'qc' + (++queriesSeq);
    const box = el('div', { class: 'lg-panel qc-panel' }, el('p', { class: 'muted', text: t('loading') }));
    const msg = el('div', { class: 'lg-msg' });
    const mine = api;
    let data = read || null;
    let editing = '';
    if (!data) (async () => {
      try { data = await mine.getQueries(id); } catch (err) { if (api === mine) box.replaceChildren(errorBox(err)); return; }
      if (api === mine) draw();
    })();
    const shownOf = () => data.entries.filter((e) => queriesShow === 'all' || (queriesShow === 'open' ? !e.answer : !!e.answer));

    function draw(focusKey) {
      if (!data.entries.length) { box.replaceChildren(el('p', { class: 'empty', text: t('qc_empty') })); return; }
      const c = queryCounts(data.entries);
      const sel = el('select', { id: uid + '-show' }, [['all', c.n], ['open', c.left], ['done', c.done]]
        .map(([k, n]) => el('option', { value: k, selected: queriesShow === k, text: t('qc_show_' + k, { n }) })));
      sel.addEventListener('change', () => { queriesShow = sel.value; editing = ''; draw(); });
      const shown = shownOf();
      box.replaceChildren(
        brief && data.canAnswer ? '' : el('p', { class: 'lg-sum' }, querySum(c)),
        brief && data.canAnswer ? '' : el('p', { class: 'hint lg-intro', text: t(data.canAnswer ? 'qc_intro' : 'qc_closed') }),
        el('div', { class: 'lg-bar' },
          el('label', { for: uid + '-show', text: t('lg_show') }), sel,
          data.updatedOn ? el('span', { class: 'muted lg-when', text: t('lg_updated', { when: fmtTime(data.updatedOn) }) }) : null),
        msg,
        shown.length ? el('ol', { class: 'lg-list qc-list' }, shown.map((e) => row(e, data.entries.indexOf(e))))
          : el('p', { class: 'empty', text: t('qc_none_shown') }));
      if (focusKey) {
        const li = [...box.querySelectorAll('li[data-key]')].find((n) => n.dataset.key === focusKey);
        if (li) land(li.querySelector('form.qc-form input:checked') || li.querySelector('form.qc-form input, form.qc-form textarea') || li.querySelector('.lg-acts button') || li);
      }
    }

    function row(e, idx) {
      const a = e.answer;
      const n = idx + 1;
      const pic = LEGEND_PIC.test(e.pic || '')
        ? el('button', { type: 'button', class: 'lg-pic', 'aria-pressed': 'false', title: t('qc_bigger'), 'aria-label': t('qc_bigger_of', { n }),
          onclick: (ev) => {
            const b = ev.currentTarget;
            const big = b.closest('li').classList.toggle('big');
            b.setAttribute('aria-pressed', String(big));
            b.title = t(big ? 'qc_smaller' : 'qc_bigger');
          } }, el('img', { src: e.pic, alt: '' }))
        : null;
      const said = a && !a.ok ? (a.choice >= 0 ? e.choices[a.choice] || '' : a.text) : '';
      const state = !a ? el('p', { class: 'lg-state', text: t('qc_none') })
        : a.ok ? el('p', { class: 'lg-state ok' }, el('span', null, tn('qc_ok_by', { by: ltr(shortName(a.by)) })))
          : el('p', { class: 'lg-state fixed' }, el('span', { class: 'pre' }, tn('qc_ans_by', { by: ltr(shortName(a.by)), answer: el('bdi', { text: said }) })));
      const note = a && !a.ok && a.choice >= 0 && a.text ? el('p', { class: 'lg-note pre' }, tn('qc_note', { note: el('bdi', { text: a.text }) })) : null;
      const acts = data.canAnswer ? el('div', { class: 'lg-acts' },
        e.call && !(a && a.ok) ? el('button', { type: 'button', class: 'btn btn-small', 'aria-label': t('qc_right_of', { n }), text: t('qc_right'), onclick: () => save(e.key, { ok: true }) }) : null,
        el('button', { type: 'button', class: 'btn btn-quiet btn-small', 'aria-expanded': editing === e.key ? 'true' : 'false',
          'aria-label': t(a ? 'qc_change_of' : 'qc_answer_of', { n }), text: t(a ? 'qc_change' : 'qc_answer'),
          onclick: () => { editing = editing === e.key ? '' : e.key; msg.replaceChildren(); draw(e.key); } }),
        a ? el('button', { type: 'button', class: 'link lg-undo', 'aria-label': t('qc_undo_of', { n }), text: t('lg_undo'), onclick: () => save(e.key, null) }) : null) : null;
      return el('li', { value: String(n), 'data-key': e.key, class: [pic ? '' : 'nopic', a ? (a.ok ? 'is-ok' : 'is-fixed') : ''].filter(Boolean).join(' ') || null },
        pic,
        el('div', { class: 'lg-body' },
          el('p', { class: 'qc-q pre' }, el('bdi', { text: e.text })),
          e.sheet ? el('p', { class: 'lg-meta' }, tn('qc_sheet', { sheet: el('bdi', { text: e.sheet }) })) : null,
          e.call ? el('p', { class: 'qc-call' }, tn('qc_call', { call: el('bdi', { text: e.call }) })) : null,
          e.choices && e.choices.length && !(editing === e.key && data.canAnswer)
            ? el('p', { class: 'lg-meta' }, tn('qc_choices', { list: el('bdi', { text: e.choices.join('; ') }) })) : null,
          state,
          note,
          acts,
          editing === e.key && data.canAnswer ? answerForm(e, idx) : null));
    }

    // With choices: pick one, with a note if needed, or write another answer. Without: write the answer.
    function answerForm(e, idx) {
      const fid = uid + '-a-' + idx;
      const a = e.answer && !e.answer.ok ? e.answer : null;
      const choices = e.choices || [];
      const area = el('textarea', { id: fid, dir: 'auto', rows: '3', maxlength: String(QUERY_MAX) });
      area.value = a ? a.text : '';
      const areaLabel = el('label', { for: fid });
      let radios = [];
      const pickedOf = () => { const r = radios.find((x) => x.checked); return r ? Number(r.value) : -2; };
      const paintLabel = () => { areaLabel.textContent = t(choices.length && pickedOf() >= 0 ? 'qc_note_label' : 'qc_text_label'); };
      let group = null;
      if (choices.length) {
        const name = fid + '-pick';
        const opts = choices.map((c, i) => [String(i), c]).concat([['-1', t('qc_other')]]);
        radios = opts.map(([v]) => el('input', { type: 'radio', name, value: v,
          checked: a ? (a.choice >= 0 ? String(a.choice) === v : v === '-1') : false }));
        radios.forEach((r) => r.addEventListener('change', paintLabel));
        group = el('fieldset', { class: 'radios qc-pick', role: 'radiogroup', 'aria-labelledby': fid + '-l' },
          el('legend', { id: fid + '-l', text: t('qc_pick') }),
          opts.map(([, text], i) => el('label', { class: 'check' }, radios[i], el('span', null, el('bdi', { text })))));
      }
      paintLabel();
      const form = el('form', { class: 'lg-fix qc-form', novalidate: true, onsubmit: (ev) => {
        ev.preventDefault();
        const picked = pickedOf();
        const text = area.value.trim();
        if (choices.length && picked === -2) {
          const errs = errorBox(new Error(t('qc_pick_empty')));
          msg.replaceChildren(errs);
          flagFields(form, [radios[0]], errs);
          return;
        }
        if (picked < 0 && !text) {
          const errs = errorBox(new Error(t('qc_text_empty')));
          msg.replaceChildren(errs);
          flagFields(form, [area], errs);
          return;
        }
        save(e.key, picked >= 0 ? { choice: picked, text } : { text });
      } },
        group,
        areaLabel,
        area,
        el('div', { class: 'lg-fix-row' },
          el('button', { type: 'submit', class: 'btn btn-small', text: t('lg_save') }),
          el('button', { type: 'button', class: 'link', text: t('lg_cancel'), onclick: () => { editing = ''; msg.replaceChildren(); draw(e.key); } })));
      return form;
    }

    async function save(key, value) {
      msg.replaceChildren();
      const order = shownOf().map((x) => x.key);
      const at = order.indexOf(key);
      let next;
      try { next = await mine.answerQueries(id, { [key]: value }); } catch (err) { if (api === mine) msg.replaceChildren(errorBox(err)); return; }
      if (api !== mine) return;
      data = next;
      editing = '';
      // As in the legend list: the keyboard goes on to the next question after an answer, and stays on the
      // question after an undo, or moves on when it has left the list shown.
      const after = shownOf().map((x) => x.key);
      const rest = order.slice(at + 1).filter((k) => after.includes(k));
      const here = after.includes(key) ? key : '';
      draw(value ? rest[0] || here || after[0] : here || rest[0] || after[0]);
      say(t(value === null ? 'qc_undone' : value.ok ? 'qc_confirmed' : 'qc_saved'));
      if (changed) changed(data);
    }
    if (read) draw();
    return box;
  }

  // The project page: how many questions are answered, and the questions themselves, open while any are open
  // unless the person closed them.
  const queriesChosen = new Map();
  // brief: as for the legend list. The questions show at once while any is open.
  function queriesBlock(j, read, brief) {
    const qs = j.queries;
    if (!qs) return null;
    const summary = el('p', { class: 'lg-sum' });
    const paint = (c) => summary.replaceChildren(...(brief ? queryShort(c) : querySum(c)));
    paint({ n: qs.n, done: qs.answered || 0, left: Math.max(0, qs.n - (qs.answered || 0)) });
    const slot = el('div', { id: 'qc-slot', class: 'lg-slot' });
    const label = el('span');
    const btn = el('button', { type: 'button', class: 'btn btn-quiet lg-open', 'aria-controls': 'qc-slot' }, queryIcon(), label);
    const set = (open) => {
      slot.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      label.textContent = t(open ? 'qc_hide' : 'qc_open');
      if (open && !slot.firstChild) slot.append(queriesPanel(j.id, (data) => paint(queryCounts(data.entries)), read, brief));
    };
    btn.addEventListener('click', () => {
      queriesChosen.set(j.id, slot.hidden);
      set(slot.hidden);
    });
    set(queriesChosen.has(j.id) ? queriesChosen.get(j.id) : qs.open > 0);
    // Questions opened later are read afresh.
    read = null;
    return el('section', { class: 'block lg-block qc-block', 'aria-labelledby': 'qc-h' },
      el('h2', { id: 'qc-h', text: t('qc_title') }),
      brief ? el('div', { class: 'lg-line' }, summary, btn) : [summary, el('p', { class: 'hint', text: t('qc_why') }), el('p', { class: 'send-row' }, btn)],
      slot);
  }

  // ---------- viewer: BOQ and completed drawings ----------

  let viewerTab = 'boq';

  // at, from a link to a concern sent, names the note (an issue or a send-back) and the concern's number in it.
  async function renderViewer(id, v, at) {
    setTitle(id + ' V' + v);
    const live = stillHere();
    mount(shell('projects', el('p', { class: 'muted', text: t('loading') })));
    let job;
    let data;
    try {
      [job, data] = await Promise.all([api.getJob(id), api.viewVersion(id, v)]);
    } catch (err) {
      if (live()) mount(shell('projects', backLink(), el('h1', { dir: 'ltr', text: id + ' V' + v }), errorBox(err)));
      return;
    }
    if (!live()) return;
    setTitle(job.project + ' V' + v);
    const focus = at ? concernFocus(job, at) : null;
    if (focus) viewerTab = 'drawings';
    // Someone on the project can raise an issue on the version the team has, with concerns on its pages.
    const canIssue = v === job.versions.length && !isFinished(job) && job.status !== 'checking';
    const draft = canIssue ? concernDraft(id, 'issue', v) : null;
    mount(shell('projects', viewer({
      key: id + '|' + v,
      project: job.project,
      id: job.id,
      back: el('a', { href: '#/job/' + id, text: t('vw_back') }),
      job,
      check: '#/job/' + id + '/v/' + v + '/check',
      data,
      focus,
      concerns: draft ? { draft } : null,
      // The marks of the version, to fix while it is the latest; others show them without fixing.
      marks: data.fixes && data.fixes.has ? { id, v, fixes: data.fixes, onApplied: () => { if (live()) render(); } } : null,
      // The typed count block, for the sheet list of the drawings; a backend from before it says nothing of it.
      counts: data.counts ? () => api.getCounts(id, v) : null,
      onApplied: () => { if (live()) render(); },
      page: (name) => api.readBlob({ id, v, part: 'page', name }),
      file: (part, name) => fetcher(id + '|' + v + '|' + part + '|' + name, (p, s) => api.readBlob({ id, v, part, name }, p, s))
    }), canIssue ? issueBlock(job, () => { location.hash = '#/job/' + id; }, true) : null));
  }

  // The concern a link names, with the others of its note for their pins. A send-back's concerns were on the
  // version sent back, which has left the site; the link opens the version made after it.
  function concernFocus(j, at) {
    const issue = (j.issues || []).find((i) => i.id === at.ref);
    const back = issue ? null : (j.activity || []).find((a) => a.kind === 'sentback' && a.id === at.ref);
    const list = (issue || back || {}).concerns || [];
    const c = list[at.n - 1];
    if (!c || !c.page) return null;
    return { n: at.n, c, v: c.v, back: !!back, items: list.map((x, k) => ({ c: x, n: k + 1 })) };
  }

  function viewer(o) {
    const d = o.data;
    const tabs = [];
    if (d.boq && d.boq.sheets && d.boq.sheets.length) tabs.push('boq');
    if (d.pages && d.pages.length) tabs.push('drawings');
    if (d.files.length || !tabs.length) tabs.push('files');
    if (!tabs.includes(viewerTab)) viewerTab = tabs[0];
    const panel = el('div', { class: 'vw-panel', role: 'tabpanel', id: 'vw-panel', tabindex: '0' });
    const tabBtns = tabs.map((k) => el('button', {
      type: 'button', role: 'tab', id: 'vw-tab-' + k, class: 'vw-tab', 'aria-controls': 'vw-panel',
      onclick: () => show(k),
      onkeydown: (e) => {
        const i = tabs.indexOf(k);
        const dirStep = L.lang === 'ar' ? -1 : 1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const nextI = (i + (e.key === 'ArrowRight' ? dirStep : -dirStep) + tabs.length) % tabs.length;
          show(tabs[nextI]);
          tabBtns[nextI].focus();
        }
      }
    }, t(k === 'boq' ? 'vw_boq' : k === 'drawings' ? 'vw_drawings' : 'vw_files')));

    function show(k) {
      viewerTab = k;
      tabBtns.forEach((b, i) => {
        const on = tabs[i] === k;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', 'vw-tab-' + k);
      panel.replaceChildren(k === 'boq' ? boqPanel(d.boq, o.id ? { id: o.id, v: d.v, changes: !!d.changes, applied: o.onApplied || null } : null)
        : k === 'drawings' ? pagesPanel(o, d.pages, d.files) : filesPanel(o, d));
    }

    const node = el('article', { class: 'viewer', 'aria-labelledby': 'vw-h' },
      el('p', { class: 'back' }, o.back),
      el('header', { class: 'vw-head' },
        el('h1', { id: 'vw-h' }, el('bdi', { text: o.project }), ' ', revMark(d.v), d.draft ? ' ' : null, d.draft ? draftMark(o.job) : null,
          notChecked(d) ? ' ' : null, notChecked(d) ? uncheckedMark(d) : null),
        el('p', { class: 'vw-meta' }, o.id ? ltr(o.id) : null, o.id ? ', ' : null, t('v_issued') + ' ' + fmtDate(d.issuedOn)),
        notChecked(d) ? uncheckedLine(d, 'vw-unchecked') : null,
        d.note ? el('p', { class: 'vw-note' }, el('bdi', { text: d.note })) : null,
        o.check ? el('p', { class: 'vw-acts' },
          el('a', { class: 'btn btn-small vw-check', href: o.check }, viewIcon('full'), el('span', { text: t('ck_open') })),
          o.job && o.job.symbols ? el('button', { type: 'button', class: 'btn btn-quiet btn-small vw-legend', onclick: () => openLegend(o.job) }, legendIcon(), el('span', { text: t('lg_title') })) : null) : null),
      caution(),
      el('div', { class: 'vw-tabs', role: 'tablist', 'aria-label': t('vw_title', { n: d.v }) }, tabBtns),
      panel);
    show(viewerTab);
    return node;
  }

  // ---------- the count lines of a BOQ, the changes from the version before, and the sheets of the drawings ----------

  // As the backend's maxLineQty and maxBoqCheckBytes.
  const LINE_MAX = 1000000;
  const BOQ_CHECK_MB = 25;
  // A long table shows this many count lines; the search finds the others.
  const LINES_SHOWN = 200;
  let lineSeq = 0;
  const lineOpen = (e) => e.kind !== 'right' && !e.done && !e.failed && !e.undone;
  // The refusals a line mark can meet are named for the marks on the drawings; here they say it of the lines.
  const LINE_ERR = { e_fix_taken: 'ln_e_taken', e_fix_next: 'ln_closed_next', e_fix_run: 'ln_closed_run' };
  const lineError = (err) => errorBox(err && LINE_ERR[err.key] ? new Error(t(LINE_ERR[err.key])) : err);
  const num = (n) => Number(n || 0).toLocaleString(L.locale());
  // A change in a count, with its sign: +2 or −3 (the minus sign, not a hyphen).
  const signed = (d) => (d > 0 ? '+' : d < 0 ? '−' : '') + num(Math.abs(d));

  // The count lines of a version's BOQ, for anyone on the project to check (plan row M18): each line right or with
  // the number it should be, a line the count missed, and a corrected BOQ for the takeoff PC to compare line by line.
  // Counts only. The PC sets the numbers in this version's workbook and sends it again, as it does with the fixes to
  // the marks; a missing line goes into the next version. applied(d) takes the version the PC sent again.
  function linesBlock(boq, where, applied) {
    const mine = api;
    let data = boq.check;
    let editing = '';
    let busy = false;
    let lastTry = null;
    let poll = 0;
    const seq = ++lineSeq;
    // The number typed for a line, kept while the table is drawn again.
    const typed = new Map();
    const lines = () => boq.lines || [];
    const canEdit = () => !!(data && data.canEdit);
    const msg = el('div', { class: 'ln-msg' });
    const state = el('div', { class: 'ln-state' });
    const sum = el('span', { class: 'ln-sum' });
    const find = el('input', { type: 'search', id: 'ln-q-' + seq, dir: 'auto', placeholder: t('ln_find'), 'aria-label': t('ln_find') });
    const table = el('div', { class: 'ln-wrap', tabindex: '0', role: 'region', 'aria-label': t('ln_title') });
    const more = el('p', { class: 'hint ln-more' });
    const missing = el('div', { class: 'ln-missing' });
    const ups = el('div', { class: 'ln-ups' });
    const log = el('div', { class: 'ln-log' });

    // The mark a line has now: the newest one not taken back, right or a wrong number.
    const markOf = (key) => data.edits.filter((e) => e.kind !== 'missing' && e.key === key && !e.undone).pop() || null;
    // A line the PC cannot make by itself waits for a hand fix on the takeoff PC, in this version.
    const stateWord = (e) => (e.undone ? t('mk_state_undone') : e.done ? t(e.kind === 'missing' ? 'ln_state_added' : 'mk_state_done')
      : e.hand ? t('ln_state_hand', { why: e.failed || '-' }) : e.next ? t('ln_state_next')
      : e.failed ? t('mk_state_failed', { why: e.failed }) : e.taken ? t('mk_state_taken') : t('mk_state_wait'));
    const stateOf = (e) => (e.kind === 'right' ? tn('ln_state_right', { by: ltr(shortName(e.by)) })
      : tn('ln_state_qty', { n: num(e.n), by: ltr(shortName(e.by)), state: stateWord(e) }));

    async function send(edits, said, focusKey) {
      if (busy) return;
      busy = true;
      paint();
      const key = JSON.stringify(edits);
      // rid names the call, so one sent again after a lost answer makes its marks once.
      const rid = lastTry && lastTry.key === key ? lastTry.rid : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      let next;
      try {
        next = await mine.markLines(where.id, where.v, edits, rid);
        lastTry = null;
      } catch (err) {
        busy = false;
        lastTry = { key, rid };
        if (api !== mine) return false;
        msg.replaceChildren(lineError(err));
        paint(focusKey);
        return false;
      }
      busy = false;
      if (api !== mine) return false;
      data = next;
      boq.check = next;
      editing = '';
      typed.clear();
      msg.replaceChildren();
      paint(focusKey);
      say(said);
      watch();
      return true;
    }

    function qtyForm(l) {
      const fid = 'ln-n-' + seq;
      const input = el('input', { id: fid, class: 'dp-input ln-input', type: 'number', min: '0', max: String(LINE_MAX), step: '1', inputmode: 'numeric',
        value: typed.has(l.key) ? typed.get(l.key) : String(l.qty) });
      input.addEventListener('input', () => typed.set(l.key, input.value));
      const cancel = () => { editing = ''; typed.delete(l.key); msg.replaceChildren(); drawTable(l.key); };
      input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); cancel(); } });
      const form = el('form', { class: 'dp-form ln-form', novalidate: true, onsubmit: (ev) => {
        ev.preventDefault();
        const raw = input.value.trim();
        const n = Number(raw);
        const bad = !/^\d{1,7}$/.test(raw) || n > LINE_MAX ? t('ln_bad', { max: num(LINE_MAX) }) : n === l.qty ? t('ln_same') : '';
        if (bad) {
          const errs = errorBox(new Error(bad));
          msg.replaceChildren(errs);
          flagFields(form, [input], errs);
          return;
        }
        send([{ kind: 'qty', line: l.key, n }], t('ln_saved_qty', { item: l.item, n: num(n) }), l.key);
      } },
        el('label', { for: fid, class: 'sr-only', text: t('ln_should_of', { item: l.item }) }),
        input,
        el('button', { type: 'submit', class: 'btn btn-small', disabled: busy, text: t('dp_save') }),
        el('button', { type: 'button', class: 'link', text: t('dp_cancel'), onclick: cancel }));
      return form;
    }

    function row(l) {
      const e = markOf(l.key);
      // A mark the takeoff PC has not taken can be taken back; a line marked right is a record and waits for nothing.
      const back = e && !e.taken && (e.kind === 'right' || lineOpen(e));
      const mark = editing === l.key && canEdit() ? qtyForm(l) : el('div', { class: 'ln-mark' },
        e ? el('span', { class: 'ln-st' }, stateOf(e)) : null,
        canEdit() ? el('span', { class: 'ln-acts' },
          el('button', { type: 'button', class: 'btn btn-quiet btn-small ln-right', 'aria-pressed': e && e.kind === 'right' ? 'true' : 'false',
            disabled: busy || !!(e && e.kind === 'right'), 'aria-label': t('ln_right_of', { item: l.item }), text: t('ln_right'),
            onclick: () => send([{ kind: 'right', line: l.key }], t('ln_saved_right', { item: l.item }), l.key) }),
          el('button', { type: 'button', class: 'btn btn-quiet btn-small ln-wrong', disabled: busy, 'aria-label': t('ln_wrong_of', { item: l.item, n: num(l.qty) }), text: t('ln_wrong'),
            onclick: () => { editing = l.key; msg.replaceChildren(); drawTable(l.key); } }),
          back ? el('button', { type: 'button', class: 'link ln-undo', disabled: busy, 'aria-label': t('ln_undo_of', { item: l.item }), text: t('mk_undo'),
            onclick: () => send([{ kind: 'undo', edit: e.id }], t('ln_undone'), l.key) }) : null) : null);
      const cls = e ? (e.kind === 'right' ? 'ln-ok' : lineOpen(e) ? 'ln-wait' : '') : '';
      return el('tr', { 'data-key': l.key, class: cls || null },
        el('td', null, el('bdi', { class: 'ln-item', text: l.item }), l.section ? el('span', { class: 'ln-sec', dir: 'auto', text: l.section }) : null),
        el('td', { class: 'n' }, num(l.qty), l.unit ? el('span', { class: 'ln-unit', dir: 'auto', text: ' ' + l.unit }) : null),
        el('td', { class: 'ln-td' }, mark));
    }

    function drawTable(focusKey) {
      const words = find.value.trim().toLowerCase();
      const all = lines();
      const hits = words ? all.filter((l) => (l.item + ' ' + l.section).toLowerCase().includes(words)) : all;
      const shown = hits.slice(0, LINES_SHOWN);
      more.textContent = hits.length > shown.length ? t('ln_more', { n: num(shown.length), all: num(hits.length) }) : words && !hits.length ? t('ln_none_find') : '';
      more.hidden = !more.textContent;
      table.replaceChildren(el('table', { class: 'boq ln-table' },
        el('thead', null, el('tr', null, el('th', { scope: 'col', text: t('ln_col_line') }), el('th', { scope: 'col', class: 'n', text: t('ln_col_qty') }),
          el('th', { scope: 'col', text: t('ln_col_mark') }))),
        el('tbody', null, shown.map(row))));
      if (focusKey) {
        const tr = [...table.querySelectorAll('tr[data-key]')].find((n) => n.dataset.key === focusKey);
        if (tr) land(tr.querySelector('input') || tr.querySelector('button:not([disabled])') || tr);
      }
    }

    // A line the count left out, with its number. It goes into the next version.
    const mSec = el('input', { id: 'ln-ms-' + seq, type: 'text', dir: 'auto', maxlength: '120', autocomplete: 'off', list: 'ln-ml-' + seq });
    const mItem = el('input', { id: 'ln-mi-' + seq, type: 'text', dir: 'auto', maxlength: '200', autocomplete: 'off' });
    const mN = el('input', { id: 'ln-mn-' + seq, type: 'number', min: '1', max: String(LINE_MAX), step: '1', inputmode: 'numeric' });
    const addForm = el('form', { class: 'ln-add', novalidate: true, onsubmit: async (ev) => {
      ev.preventDefault();
      const item = mItem.value.trim();
      const raw = mN.value.trim();
      const n = Number(raw);
      const bad = [];
      const said = [];
      if (!item) { bad.push(mItem); said.push(t('ln_m_bad_item')); }
      if (!/^\d{1,7}$/.test(raw) || n < 1 || n > LINE_MAX) { bad.push(mN); said.push(t('ln_m_bad_n', { max: num(LINE_MAX) })); }
      if (bad.length) {
        const errs = errorBox(new Error(said.join(' ')));
        msg.replaceChildren(errs);
        flagFields(addForm, bad, errs);
        return;
      }
      flagFields(addForm, []);
      if (await send([{ kind: 'missing', section: mSec.value.trim(), item, n }], t('ln_saved_missing', { item }))) {
        mItem.value = '';
        mN.value = '';
      }
    } },
      el('p', { class: 'ln-sub', text: t('ln_missing_title') }),
      el('p', { class: 'hint', text: t('ln_missing_hint') }),
      el('div', { class: 'ln-fields' },
        el('div', { class: 'ln-f' }, el('label', { for: 'ln-ms-' + seq, text: t('ln_m_section') }), mSec,
          el('datalist', { id: 'ln-ml-' + seq }, [...new Set(lines().map((l) => l.section).filter(Boolean))].slice(0, 200).map((s) => el('option', { value: s })))),
        el('div', { class: 'ln-f ln-f-item' }, el('label', { for: 'ln-mi-' + seq, text: t('ln_m_item') }), mItem),
        el('div', { class: 'ln-f ln-f-n' }, el('label', { for: 'ln-mn-' + seq, text: t('ln_m_n') }), mN),
        el('button', { type: 'submit', class: 'btn btn-small', text: t('ln_m_add') })));

    function missingList() {
      const list = data.edits.filter((e) => e.kind === 'missing');
      if (!list.length) return [];
      return [el('p', { class: 'ln-sub', text: t('ln_missing_list') }), el('ul', { class: 'mk-items' }, list.map((e) => el('li', null,
        el('span', null, el('bdi', { text: e.item }), e.section ? el('span', { class: 'muted', dir: 'auto', text: ' (' + e.section + ')' }) : null, ': ', num(e.n), ' ',
          el('span', { class: 'muted' }, ltr(shortName(e.by)), ', ', fmtTime(e.at), ': ', stateWord(e))),
        canEdit() && !e.taken && lineOpen(e) ? el('button', { type: 'button', class: 'link ln-undo', disabled: busy, 'aria-label': t('ln_undo_of', { item: e.item }), text: t('mk_undo'),
          onclick: () => send([{ kind: 'undo', edit: e.id }], t('ln_undone')) }) : null)))];
    }

    // A corrected BOQ: the takeoff PC compares it with this version and marks the lines that differ.
    const upInput = el('input', { type: 'file', id: 'ln-up-' + seq, class: 'sr-only', accept: '.xlsx,.xlsm' });
    const upGoing = el('span', { class: 'ln-going muted', role: 'status' });
    const upRow = el('div', { class: 'ln-up' },
      el('p', { class: 'ln-sub', text: t('ln_up_title') }),
      el('p', { class: 'hint', text: t('ln_up_hint', { mb: BOQ_CHECK_MB }) }),
      el('div', { class: 'file-pick' }, upInput, el('label', { class: 'btn btn-quiet btn-small file-btn', for: 'ln-up-' + seq, text: t('ln_up_pick') }), upGoing));
    upInput.addEventListener('change', async () => {
      const f = upInput.files[0];
      upInput.value = '';
      if (!f || busy) return;
      if (!/\.(xlsx|xlsm)$/i.test(f.name) || f.size < 1 || f.size > BOQ_CHECK_MB * 1024 * 1024) {
        msg.replaceChildren(errorBox(new Error(t('ln_up_bad', { mb: BOQ_CHECK_MB }))));
        return;
      }
      busy = true;
      msg.replaceChildren();
      paint();
      upGoing.textContent = t('ln_up_going', { name: f.name, pct: 0 });
      let next;
      try {
        next = await mine.checkBoq(where.id, where.v, f, (n, total) => { upGoing.textContent = t('ln_up_going', { name: f.name, pct: Math.floor((n / (total || 1)) * 100) }); });
      } catch (err) {
        busy = false;
        upGoing.textContent = '';
        if (api !== mine) return;
        msg.replaceChildren(lineError(err));
        paint();
        return;
      }
      busy = false;
      upGoing.textContent = '';
      if (api !== mine) return;
      data = next;
      boq.check = next;
      paint();
      say(t('ln_up_saved', { name: f.name }));
      watch();
    });
    function upsList() {
      if (!data.uploads || !data.uploads.length) return [];
      return [el('ul', { class: 'mk-items ln-up-list' }, data.uploads.map((u) => {
        const st = u.state === 'due' ? [t('ln_up_due')]
          : u.state === 'compared' ? [t('ln_up_compared', { n: num(u.n) })].concat(u.left ? [t('ln_up_left', { n: num(u.left) })] : [], u.gone ? [t('ln_up_lacks', { n: num(u.gone) })] : [])
            : u.state === 'failed' ? [t('ln_up_failed', { error: u.error || '-' })] : u.state === 'next' ? [t('ln_up_next')] : [t('ln_up_gone')];
        return el('li', null, el('span', null, el('bdi', { text: u.name }), ' ', el('span', { class: 'muted' }, ltr(shortName(u.by)), ', ', fmtTime(u.at), ': ', st.join('; '))));
      }))];
    }

    function logList() {
      if (!data.log || !data.log.length) return [];
      return [el('p', { class: 'ln-sub', text: t('mk_log_title') }), el('ul', { class: 'mk-items' }, data.log.slice().reverse().map((g) => el('li', null,
        el('span', { text: t('ln_log_line', { when: fmtTime(g.at) }) }),
        el('ul', { class: 'log-changes' }, (g.changes || []).map((c) => el('li', null, c.kind === 'missing'
          ? tn('ln_change_missing', { item: el('bdi', { text: c.item }), n: num(c.n), by: ltr(shortName(c.by)) })
          : tn('ln_change_qty', { item: el('bdi', { text: c.item }), was: num(c.was), n: num(c.n), by: ltr(shortName(c.by)) })))))))];
    }

    function paint(focusKey) {
      const all = lines();
      const right = all.filter((l) => { const e = markOf(l.key); return e && e.kind === 'right'; }).length;
      const pending = data.edits.filter(lineOpen).length;
      sum.textContent = t('ln_sum', { n: num(all.length), r: num(right), w: num(pending) });
      state.replaceChildren(...[
        !canEdit() ? el('p', { class: 'hint', text: t(data.closed === 'next' ? 'ln_closed_next' : data.closed === 'run' ? 'ln_closed_run' : data.closed === 'check' ? 'ln_closed_check' : 'ln_read_only') }) : null,
        data.held ? el('p', { class: 'mk-held', role: 'status', text: data.held.why === 'failed' ? t('ln_held_failed', { error: data.held.error || '-' }) : t('ln_held_norecipe') }) : null,
        !data.held && data.due ? el('p', { class: 'dp-due ln-due', role: 'status', text: pending ? t('ln_due', { n: num(pending) }) : t('ln_due_up') }) : null,
        !data.held && data.due ? pcOffLine('p', 'ln-pc-off warn-line', ['ln_pc_off', 'pc_off_ask']) : null].filter(Boolean));
      if (editing && !canEdit()) editing = '';
      drawTable(focusKey);
      missing.replaceChildren(...missingList());
      addForm.hidden = !canEdit();
      addForm.querySelectorAll('button, input').forEach((n) => { n.disabled = busy; });
      upRow.hidden = !canEdit();
      upInput.disabled = busy;
      ups.replaceChildren(...upsList());
      log.replaceChildren(...logList());
    }

    // While marks wait, the version is read again now and then; once the takeoff PC has sent it again with them,
    // the BOQ is shown afresh.
    function watch() {
      if (poll || !data || !data.due || data.held) return;
      const started = Date.now();
      const seen = (data.log || []).length;
      const tick = async () => {
        poll = 0;
        if (!box.isConnected || api !== mine || Date.now() - started > 30 * 60000) return;
        let d = null;
        try { d = await mine.viewVersion(where.id, where.v); } catch (e) { d = null; }
        if (!box.isConnected || api !== mine) return;
        const c = d && d.boq && d.boq.check;
        if (c && (c.log || []).length > seen) {
          say(t('ln_updated'));
          applied(d);
          if (box.isConnected) { data = boq.check || c; paint(); }
          return;
        }
        if (c) { data = c; boq.check = c; paint(); }
        if (c && (!c.due || c.held)) return;
        poll = setTimeout(tick, 20000);
      };
      poll = setTimeout(tick, 20000);
    }

    find.addEventListener('input', () => { editing = ''; drawTable(); });
    const box = el('details', { class: 'ln-block' },
      el('summary', null, el('span', { class: 'ln-h', text: t('ln_title') }), ' ', sum),
      el('div', { class: 'ln-in' },
        el('p', { class: 'hint', text: t('ln_hint') }), state, msg,
        el('div', { class: 'vw-filter ln-find' }, find), more, table,
        missing, addForm, upRow, ups, log));
    paint();
    watch();
    return box;
  }

  // What moved since the version before (plan row L25): the BOQ lines, and from the typed count blocks the systems,
  // the items and the sheets. It is read when it is opened.
  function changesBlock(where) {
    const from = where.v - 1;
    const body = el('div', { class: 'chg-in' });
    let loaded = false;
    const box = el('details', { class: 'chg-block' }, el('summary', null, el('span', { class: 'chg-h', text: t('chg_title', { v: from }) })), body);
    const head = (k) => el('th', { scope: 'col', class: 'n', text: t('vw_title', { n: k }) });
    const diffCell = (was, now) => el('td', { class: 'n' }, was == null ? t('chg_new') : now == null ? t('chg_gone') : ltr(signed(now - was)));
    const moveText = (was, now) => tn('chg_move', { was: num(was), now: num(now), diff: ltr(signed(now - was)) });
    function draw(d) {
      if (!d.has.lines && !d.has.counts) return [el('p', { class: 'hint', text: t('chg_none_data', { v: d.from }) })];
      const out = [];
      if (d.has.counts) {
        out.push(el('p', { class: 'ln-sub', text: t('chg_systems') }), el('div', { class: 'chg-wrap' }, el('table', { class: 'boq chg-table' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: t('chg_col_system') }), head(d.from), head(d.v), el('th', { scope: 'col', class: 'n', text: t('chg_col_diff') }))),
          el('tbody', null, d.systems.map((s) => el('tr', { class: s.was !== s.now ? 'chg-moved' : null },
            el('td', null, s.system ? el('bdi', { text: s.system }) : t('chg_no_system')), el('td', { class: 'n', text: num(s.was) }), el('td', { class: 'n', text: num(s.now) }),
            diffCell(s.was, s.now)))))));
      }
      if (d.has.lines) {
        // The count lines first; the solution and the other lines under their own heading. A backend from before
        // says nothing of either, and its lines are all shown as count lines.
        const lineTable = (list, cls) => el('div', { class: 'chg-wrap' }, el('table', { class: 'boq chg-table ' + cls },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: t('ln_col_line') }), head(d.from), head(d.v), el('th', { scope: 'col', class: 'n', text: t('chg_col_diff') }))),
          el('tbody', null, list.map((l) => el('tr', null,
            el('td', null, el('bdi', { class: 'ln-item', text: l.item }), l.section ? el('span', { class: 'ln-sec', dir: 'auto', text: l.section }) : null),
            el('td', { class: 'n', text: l.was == null ? '' : num(l.was) }), el('td', { class: 'n', text: l.now == null ? '' : num(l.now) }), diffCell(l.was, l.now))))));
        const counted = d.lines.filter((l) => l.count !== false);
        const other = d.lines.filter((l) => l.count === false);
        out.push(el('p', { class: 'ln-sub', text: t('chg_lines') }));
        out.push(counted.length ? lineTable(counted, 'chg-count') : el('p', { class: 'muted', text: t('chg_lines_same') }));
        if (other.length) out.push(el('p', { class: 'ln-sub', text: t('chg_lines_other') }), lineTable(other, 'chg-other'));
      }
      if (d.has.counts) {
        out.push(el('p', { class: 'ln-sub', text: t('chg_sheets') }));
        out.push(d.sheets.length ? el('ul', { class: 'mk-items chg-sheets' }, d.sheets.map((s) => el('li', null,
          el('span', null, el('strong', { dir: 'ltr', text: s.sheet }), ': ', ...moveText(s.was, s.now)),
          el('ul', { class: 'log-changes' }, s.codes.map((c) => el('li', null, el('bdi', { text: c.name && c.name !== c.code ? c.code + ' ' + c.name : c.code }), ': ', ...moveText(c.was, c.now)))))))
          : el('p', { class: 'muted', text: t('chg_sheets_same') }));
      }
      return out;
    }
    box.addEventListener('toggle', async () => {
      if (!box.open || loaded) return;
      loaded = true;
      body.replaceChildren(el('p', { class: 'muted', role: 'status', text: t('loading') }));
      let d;
      try {
        d = await api.getChanges(where.id, where.v);
      } catch (err) {
        loaded = false;
        body.replaceChildren(errorBox(err));
        return;
      }
      body.replaceChildren(...draw(d));
    });
    return box;
  }

  // The sheets of a version with the count on each from its typed count block (plan row N18), and a search by sheet
  // number; a sheet with a page opens it. Without a block the pages are listed by their labels.
  let sheetSeq = 0;
  const sheetKey = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, '');
  function sheetsTool(o, pages, goTo) {
    const seq = ++sheetSeq;
    let rows = pages.map((p, i) => ({ sheet: '', label: p.label || p.name, i, n: null, dup: 0, items: [] }));
    let counted = false;
    let total = 0;
    let at = 0;
    let loadText = '';
    const find = el('input', { type: 'search', id: 'sl-q-' + seq, class: 'sl-find', dir: 'auto', autocomplete: 'off', placeholder: t('sl_find'), 'aria-label': t('sl_find') });
    const sum = el('span', { class: 'sl-sum' });
    const msg = el('p', { class: 'muted sl-msg', role: 'status' });
    const list = el('ul', { class: 'sl-list' });
    const hits = () => {
      const q = sheetKey(find.value);
      return q ? rows.filter((r) => sheetKey(r.sheet).includes(q) || (!r.sheet && sheetKey(r.label).includes(q))) : rows;
    };
    function draw() {
      sum.textContent = counted ? t('sl_sum', { n: num(rows.filter((r) => r.sheet).length), total: num(total) }) : t('sl_sum_pages', { n: num(pages.length) });
      const shown = hits();
      msg.textContent = find.value.trim() && !shown.length ? t('sl_none', { q: find.value.trim() }) : loadText;
      msg.hidden = !msg.textContent;
      list.replaceChildren(...shown.map((r) => {
        const parts = [
          el('span', { class: 'sl-no', dir: 'ltr', text: r.sheet || t('vw_page', { i: r.i + 1, n: pages.length }) }),
          r.sheet && r.label && r.label !== r.sheet ? el('span', { class: 'sl-label', dir: 'auto', text: r.label }) : !r.sheet ? el('span', { class: 'sl-label', dir: 'auto', text: r.label }) : null,
          r.n == null ? null : el('span', { class: 'sl-n', text: t('sl_n', { n: num(r.n) }) })];
        const items = r.items.length ? el('span', { class: 'sl-items' }, el('bdi', { text: r.items.slice(0, 6).map((x) => x.code + ' ' + num(x.n)).join(', ') }),
          r.items.length > 6 ? ' ' + t('sl_more', { n: num(r.items.length - 6) }) : null) : null;
        const dup = r.dup ? el('span', { class: 'sl-items', text: t('sl_dup', { n: num(r.dup) }) }) : null;
        return el('li', { 'data-i': String(r.i), 'aria-current': r.i >= 0 && r.i === at ? 'true' : null },
          r.i >= 0 ? el('button', { type: 'button', class: 'sl-go', onclick: () => goTo(r.i) }, parts)
            : el('div', { class: 'sl-go sl-nopage' }, parts, el('span', { class: 'sl-items', text: t('sl_no_page') })),
          items, dup);
      }));
    }
    function apply(c) {
      const by = new Map();
      (c.rows || []).forEach((r) => {
        const s = by.get(r.sheet) || { sheet: r.sheet, n: 0, dup: 0, items: new Map() };
        s.n += r.count;
        s.dup += r.dup || 0;
        const it = s.items.get(r.code) || { code: r.code, n: 0 };
        it.n += r.count;
        s.items.set(r.code, it);
        by.set(r.sheet, s);
      });
      const pageOf = (sheet) => {
        const name = c.pages && c.pages[sheet];
        const i = name ? pages.findIndex((p) => p.name === name) : -1;
        return i >= 0 ? i : pages.findIndex((p) => sheetKey(String(p.label || '').split(/[\s,]+/)[0]) === sheetKey(sheet));
      };
      const used = new Set();
      const out = [...by.values()].map((s) => {
        const i = pageOf(s.sheet);
        if (i >= 0) used.add(i);
        return { sheet: s.sheet, label: i >= 0 ? pages[i].label || '' : '', i, n: s.n, dup: s.dup, items: [...s.items.values()].filter((x) => x.n).sort((a, b) => b.n - a.n || a.code.localeCompare(b.code)) };
      });
      pages.forEach((p, i) => { if (!used.has(i)) out.push({ sheet: '', label: p.label || p.name, i, n: 0, dup: 0, items: [] }); });
      out.sort((a, b) => (a.i < 0) - (b.i < 0) || a.i - b.i || a.sheet.localeCompare(b.sheet));
      rows = out;
      counted = true;
      total = out.reduce((s, r) => s + (r.n || 0), 0);
    }
    find.addEventListener('input', draw);
    find.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const r = hits().find((x) => x.i >= 0);
      if (r) goTo(r.i);
    });
    const node = el('details', { class: 'sl-block' }, el('summary', null, el('span', { class: 'sl-h', text: t('sl_title') }), ' ', sum),
      el('div', { class: 'sl-in' }, el('div', { class: 'vw-filter sl-search' }, find), msg, list));
    if (o.counts) {
      loadText = t('sl_loading');
      o.counts().then((c) => {
        apply(c);
        loadText = '';
        draw();
      }, (err) => {
        loadText = errText(err);
        draw();
      });
    }
    draw();
    return {
      node,
      // The sheet of the page shown is marked without drawing the list again, so a sheet chosen keeps the keyboard.
      pageChanged(i) {
        at = i;
        list.querySelectorAll('li').forEach((li) => {
          if (li.dataset.i === String(i)) li.setAttribute('aria-current', 'true');
          else li.removeAttribute('aria-current');
        });
      }
    };
  }

  const QTY_HEAD = /^(qty|qty\.|quantity|quantities|no\. of|nos?\.?|الكمية|العدد)$/i;
  const NUM_HEAD = /qty|quantit|rate|price|amount|total|cost|الكمية|العدد|السعر|المبلغ|الإجمالي|التكلفة/i;
  // The takeoff's own layout: a header row of Floors, Sheet and one column per symbol.
  const matrixHead = (r) => r.length > 2 && /^floors?$/i.test(String(r[0]).trim()) && /^sheets?$/i.test(String(r[1]).trim());
  const DP_MAX = 99;
  let dpSeq = 0;
  // where: { id, v } of the version shown, so a data points cell can be changed; null for a share.
  // The cells that say how many data points a symbol gives are highlighted: the Data points per symbol row, kept
  // under the symbol names in the table head, and labelled "Data points per ..." inputs. Anyone on the project
  // changes one on the latest version; the takeoff PC sets it in the workbook, recalculates every total and sends
  // the BOQ again, and the table follows by itself.
  function boqPanel(boq, where) {
    let at = 0;
    let editing = '';
    let poll = 0;
    const mine = api;
    const wrap = el('div', { class: 'boq-wrap', tabindex: '0', role: 'region', 'aria-label': t('vw_boq') });
    const filter = el('input', { type: 'search', id: 'boq-q', dir: 'auto', placeholder: t('vw_filter'), 'aria-label': t('vw_filter') });
    const count = el('span', { class: 'count', 'aria-live': 'polite' });
    const note = el('div', { class: 'dp-note' });
    const msg = el('div', { class: 'dp-msg' });
    const sheetBtns = boq.sheets.length > 1 ? el('div', { class: 'sheet-tabs', role: 'group', 'aria-label': t('vw_sheet') },
      boq.sheets.map((s, i) => el('button', { type: 'button', class: 'sheet-tab', 'aria-pressed': i === 0 ? 'true' : 'false', dir: 'auto', text: s.name || String(i + 1),
        onclick: (e) => { at = i; editing = ''; e.currentTarget.parentNode.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false')); draw(); } }))) : null;
    const pts = () => boq.points || null;
    const keyOf = (c) => c.sheet + '|' + c.row + '|' + c.col;
    // The value a cell shows: the change waiting for the takeoff PC, or else the value the table has.
    const valueOf = (c) => (c.n !== undefined && pts().due ? String(c.n) : String(c.value || ''));
    const canEdit = () => !!(where && pts() && pts().canEdit);

    function noteDraw() {
      const p = pts();
      if (!p) { note.replaceChildren(); return; }
      const state = p.due ? el('p', { class: 'dp-due', role: 'status', text: t('dp_due') })
        // A BOQ sent again only to list its cells changed nothing, so the line waits for a value the team set.
        : boq.updatedOn && p.cells.some((c) => c.n !== undefined) ? el('p', { class: 'muted', text: t('dp_done', { when: fmtTime(boq.updatedOn) }) }) : null;
      note.replaceChildren(...[el('p', { class: 'hint', text: t(canEdit() ? 'dp_hint_edit' : 'dp_hint') }), state,
        p.due ? pcOffLine('p', 'dp-pc-off warn-line', ['dp_pc_off', 'pc_off_ask']) : null].filter(Boolean));
    }

    function pointCell(c, tag, cls) {
      const shown = valueOf(c);
      const changed = c.n !== undefined;
      const title = changed && c.by ? t('dp_changed_title', { was: c.was || t('dp_none'), by: shortName(c.by) }) : null;
      const klass = ['dp-cell', cls, changed ? 'dp-changed' : '', changed && pts().due ? 'dp-wait' : ''].filter(Boolean).join(' ');
      if (editing === keyOf(c) && canEdit()) return el(tag, { class: klass + ' dp-editing', 'data-dp': keyOf(c) }, editForm(c));
      const body = canEdit()
        ? el('button', { type: 'button', class: 'dp-btn', title, 'aria-label': t('dp_change_of', { name: c.label, n: shown || t('dp_none') }),
          onclick: () => { editing = keyOf(c); msg.replaceChildren(); draw(keyOf(c)); } },
          el('span', { text: shown || t('dp_none') }), viewIcon('edit'))
        : el('span', { title, text: shown });
      return el(tag, { class: klass, 'data-dp': keyOf(c) }, body);
    }

    function editForm(c) {
      const fid = 'dp-in-' + (++dpSeq);
      const now = valueOf(c);
      const input = el('input', { id: fid, class: 'dp-input', type: 'number', min: '0', max: String(DP_MAX), step: '1', inputmode: 'numeric', value: now });
      const cancel = () => { editing = ''; msg.replaceChildren(); draw(keyOf(c)); };
      input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); cancel(); } });
      const save = el('button', { type: 'submit', class: 'btn btn-small', text: t('dp_save') });
      const form = el('form', { class: 'dp-form', novalidate: true, onsubmit: async (ev) => {
        ev.preventDefault();
        const raw = input.value.trim();
        if (!/^\d{1,2}$/.test(raw) || Number(raw) > DP_MAX) {
          const errs = errorBox(new Error(t('dp_bad')));
          msg.replaceChildren(errs);
          flagFields(form, [input], errs);
          return;
        }
        save.disabled = true;
        let next;
        try {
          next = await mine.setPoints(where.id, where.v, [{ sheet: c.sheet, row: c.row, col: c.col, n: Number(raw) }]);
        } catch (err) {
          if (api !== mine) return;
          save.disabled = false;
          msg.replaceChildren(errorBox(err));
          return;
        }
        if (api !== mine) return;
        const changed = String(Number(raw)) !== now;
        boq.points = next;
        editing = '';
        msg.replaceChildren();
        noteDraw();
        draw(keyOf(c));
        say(t(changed ? 'dp_saved' : 'dp_same'));
        watch();
      } },
        el('label', { for: fid, class: 'sr-only', text: t('dp_label', { name: c.label }) }),
        input, save,
        el('button', { type: 'button', class: 'link', text: t('dp_cancel'), onclick: cancel }));
      return form;
    }

    function draw(focusKey) {
      const rows = boq.sheets[at].rows || [];
      const name = boq.sheets[at].name;
      const cells = {};
      if (pts()) pts().cells.forEach((c) => { if (c.sheet === name) cells[c.row + '|' + c.col] = c; });
      let head = rows.findIndex((r, i) => i < 40 && r.some((c) => QTY_HEAD.test(String(c).trim())));
      const matrix = head < 0 ? rows.findIndex((r, i) => i < 10 && matrixHead(r)) : -1;
      if (matrix >= 0) head = matrix;
      // The Data points per symbol row stays under the symbol names, whatever the filter shows.
      const dpRow = head >= 0 && head + 1 < rows.length && rows[head + 1].some((x, c) => cells[(head + 1) + '|' + c]) ? head + 1 : -1;
      const words = filter.value.trim().toLowerCase();
      const body = rows.map((r, i) => ({ r, i })).slice((dpRow >= 0 ? dpRow : head) + 1).filter(({ r }) => r.some((c) => String(c).trim()));
      const shown = words ? body.filter(({ r }) => r.join(' ').toLowerCase().includes(words)) : body;
      const numeric = (c) => /^-?[\d,]+(\.\d+)?$/.test(String(c).trim());
      // Only quantity and money columns line up on the end, and every symbol column of the takeoff's own layout.
      // Item numbers such as 1.1 stay at the start.
      const endCols = matrix >= 0 ? rows[head].map((h, i) => i >= 2)
        : head >= 0 ? rows[head].map((h) => NUM_HEAD.test(String(h).trim()))
          : (rows[0] || []).map((c, i) => i > 0);
      // A labelled input above the header row, such as "Data points per WAP" on the Solution tab, gets a line of its
      // own above the table instead of joining the caption.
      const above = head > 0 ? Object.keys(cells).map((k) => cells[k]).filter((pc) => pc.row < head).sort((a, b) => a.row - b.row || a.col - b.col) : [];
      const aboveRows = new Set(above.map((pc) => pc.row));
      const cap = head > 0 ? rows.slice(0, head).filter((r, i) => !aboveRows.has(i)).map((r) => r.filter((c) => String(c).trim()).join(' ')).filter(Boolean).join(' / ') : '';
      const cols = Math.max(1, head >= 0 ? rows[head].filter((c) => String(c).trim()).length : body.reduce((m, x) => Math.max(m, x.r.length), 0));
      count.textContent = t('vw_rows', { n: shown.length });
      const cell = (i, c, v, tag) => {
        const pc = cells[i + '|' + c];
        if (pc) return pointCell(pc, tag, endCols[c] ? 'n' : '');
        return el(tag, { class: endCols[c] && numeric(v) ? 'n' : null, dir: 'auto', text: v });
      };
      const headRow = head >= 0 ? el('tr', null, rows[head].map((c, i) => el('th', { scope: 'col', class: endCols[i] ? 'n' : null, dir: 'auto', text: c }))) : null;
      const dpTr = dpRow >= 0 ? el('tr', { class: 'dp-row' }, rows[dpRow].map((v, c) => (c === 0
        ? el('th', { scope: 'row', dir: 'auto', text: v }) : cell(dpRow, c, v, 'td')))) : null;
      const aboveList = above.length ? el('dl', { class: 'dp-above' }, above.map((pc) => el('div', null,
        el('dt', { dir: 'auto', text: pc.label }), pointCell(pc, 'dd', '')))) : null;
      wrap.replaceChildren(...[aboveList, el('table', { class: 'boq' + (matrix >= 0 ? ' boq-mx' : '') },
        cap ? el('caption', { dir: 'auto', text: cap }) : null,
        headRow ? el('thead', null, headRow, dpTr) : null,
        el('tbody', null, shown.map(({ r, i }) => {
          const filled = r.filter((c) => String(c).trim()).length;
          // A section heading ("2 | Access control") leaves columns empty. On a sheet of two columns, such as
          // the calls made, a full row is an ordinary row.
          const sec = filled <= 2 && filled < cols && !r.some((c, k) => k > 0 && numeric(c)) && !r.some((c, k) => cells[i + '|' + k]);
          return el('tr', { class: sec ? 'sec' : null }, r.map((c, k) => cell(i, k, c, 'td')));
        })))].filter(Boolean));
      // The data points row sits under the header row, both held at the top as the table scrolls.
      if (dpTr) requestAnimationFrame(() => { const h = headRow.getBoundingClientRect().height; [...dpTr.children].forEach((n) => { n.style.top = h + 'px'; }); });
      if (focusKey) {
        const td = [...wrap.querySelectorAll('[data-dp]')].find((n) => n.dataset.dp === focusKey);
        if (td) land(td.querySelector('input') || td.querySelector('button') || td);
      }
    }

    // While a change waits for the takeoff PC, the table is read again every 20 seconds for half an hour, and takes
    // the new workbook's values once the PC has sent them.
    function watch() {
      if (poll || !where || !pts() || !pts().due) return;
      const started = Date.now();
      const tick = async () => {
        poll = 0;
        if (!wrap.isConnected || api !== mine || Date.now() - started > 30 * 60000) return;
        let d = null;
        try { d = await mine.viewVersion(where.id, where.v); } catch (e) { d = null; }
        if (!wrap.isConnected || api !== mine) return;
        if (d && d.boq && d.boq.points && !d.boq.points.due) {
          boq.sheets = d.boq.sheets;
          boq.points = d.boq.points;
          boq.updatedOn = d.boq.updatedOn;
          if (at >= boq.sheets.length) at = 0;
          noteDraw();
          if (!editing) draw();
          say(t('dp_updated'));
          return;
        }
        poll = setTimeout(tick, 20000);
      };
      poll = setTimeout(tick, 20000);
    }

    filter.addEventListener('input', () => { editing = ''; draw(); });
    noteDraw();
    draw();
    watch();
    // The version the takeoff PC sent again with the team's line marks, taken in place where the page is not opened
    // afresh.
    const refresh = (d) => {
      if (!d.boq) return;
      Object.assign(boq, { sheets: d.boq.sheets, points: d.boq.points, updatedOn: d.boq.updatedOn, lines: d.boq.lines, check: d.boq.check });
      if (at >= boq.sheets.length) at = 0;
      noteDraw();
      if (!editing) draw();
    };
    // A backend from before these says nothing of them, and they are left out.
    const changes = where && where.changes ? changesBlock(where) : null;
    const lineBox = where && boq.check && (boq.lines || []).length ? linesBlock(boq, where, where.applied || refresh) : null;
    return el('div', { class: 'boq-panel' },
      el('div', { class: 'vw-bar' }, sheetBtns, el('div', { class: 'vw-filter' }, filter), count),
      note, msg,
      changes || lineBox ? el('div', { class: 'boq-more' }, changes, lineBox) : null,
      wrap);
  }

  // The completed drawings, one page at a time. Zoom with the buttons, the wheel, a pinch, a double click or tap
  // and the keys; move the drawing by dragging it or with the arrow keys; fit the page or the width; turn the page
  // a quarter at a time; and show it all on the full screen. A fitted page stays fitted when the window or the
  // page changes. The view keeps left to right, as a drawing has no reading direction.
  const VIEW_ICONS = {
    fitPage: 'M4 4h16v16H4z M8 8h8v8H8z',
    fitWidth: 'M3 5v14 M21 5v14 M7 12h10 M10 9l-3 3 3 3 M14 9l3 3-3 3',
    turn: 'M20 12a8 8 0 1 1-2.34-5.66 M20 4v4.5h-4.5',
    full: 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
    fullOff: 'M9 4v5H4 M15 4v5h5 M20 15h-5v5 M4 15h5v5',
    legend: 'M4 5h5v5H4z M12 7.5h8 M4 14h5v5H4z M12 16.5h8',
    edit: 'M4 20h4L19 9l-4-4L4 16z M13 7l4 4',
    ask: 'M4 5h16v11h-9l-4.5 3.5V16H4z M10 8.8a2 2 0 1 1 2.9 1.8c-.6.3-.9.7-.9 1.3 M12 13.6v.1',
    side: 'M4 5h16v14H4z M14.5 5v14',
    pdf: 'M12 4v11 M7 10l5 5 5-5 M5 20h14',
    pin: 'M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21z M12 8.2v4.6 M9.7 10.5h4.6',
    mark: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z M8.5 12.2l2.4 2.4 4.6-4.8',
    left: 'M9 5a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M4 19h16 M15 9.5h5 M15 13h5 M3 3l18 18'
  };
  const viewIcon = (k) => svgEl('svg', { class: 'ic', viewBox: '0 0 24 24', width: 18, height: 18, 'aria-hidden': 'true', focusable: 'false' },
    svgEl('path', { d: VIEW_ICONS[k], fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  const ZOOM_STEP = 1.25;
  const VIEW_PAD = 12;
  function pagesPanel(o, pages, files) {
    let at = 0;
    let fit = 'page';
    let scale = 1;
    let turn = 0;
    const img = el('img', { class: 'pg-img', alt: '', draggable: 'false' });
    // The concern pins lie on a layer the size of the page as it lies. Each pin is placed by CSS variables from its
    // spot on the page, and the layer's class follows the turn, so a pin keeps its place through zoom, moving,
    // turning and the full screen.
    const pinLayer = el('div', { class: 'pg-pins' });
    const stage = el('div', { class: 'pg-stage' }, img, pinLayer);
    const status = el('p', { class: 'muted pg-status', role: 'status' });
    const view = el('div', { class: 'pg-view', tabindex: '0', role: 'region', dir: 'ltr', 'aria-label': t('vw_drawings') }, stage, status);
    // Pages ticked as checked (o.ticks, the check view's storage key), shown in the page list and counted.
    const ticked = new Set();
    if (o.ticks) { try { JSON.parse(localStorage.getItem(o.ticks) || '[]').forEach((n) => ticked.add(String(n))); } catch (e) { /* storage blocked or spoilt */ } }
    const optText = (p, i) => (i + 1) + '. ' + (p.label || p.name) + (ticked.has(p.name) ? ' ' + t('ck_ticked_mark') : '');
    const pick = el('select', { id: 'pg-pick' },
      pages.map((p, i) => el('option', { value: String(i), text: optText(p, i) })));
    const tickBox = o.ticks ? el('input', { type: 'checkbox', id: 'pg-tick' }) : null;
    const tickSum = o.ticks ? el('span', { class: 'pg-tick-sum muted' }) : null;
    const tickRow = o.ticks ? el('div', { class: 'pg-tick' }, el('label', { class: 'pg-tick-l', for: 'pg-tick' }, tickBox, el('span', { text: t('ck_tick') })), tickSum) : null;
    function paintTicks() {
      if (!o.ticks) return;
      tickBox.checked = ticked.has(pages[at].name);
      tickSum.textContent = t('ck_ticked', { k: pages.filter((p) => ticked.has(p.name)).length, n: pages.length });
      Array.from(pick.options).forEach((op, i) => { op.textContent = optText(pages[i], i); });
    }
    if (tickBox) tickBox.addEventListener('change', () => {
      if (tickBox.checked) ticked.add(pages[at].name); else ticked.delete(pages[at].name);
      try { localStorage.setItem(o.ticks, JSON.stringify(Array.from(ticked))); } catch (e) { /* storage blocked: kept for this visit */ }
      paintTicks();
      say(tickSum.textContent);
    });
    const label = el('span', { class: 'pg-count' });
    // On screen the page picker names the drawing; on paper, where the picker is left out, this does.
    const pgName = el('span', { class: 'pg-name', dir: 'auto' });
    const tool = (k, name, onclick) => el('button', { type: 'button', class: 'btn btn-quiet btn-small btn-ic', 'aria-label': name, title: name, onclick }, viewIcon(k));
    const prev = el('button', { type: 'button', class: 'btn btn-quiet btn-small', text: t('vw_prev'), onclick: () => go(at - 1) });
    const next = el('button', { type: 'button', class: 'btn btn-quiet btn-small', text: t('vw_next'), onclick: () => go(at + 1) });
    const zoomOut = el('button', { type: 'button', class: 'btn btn-quiet btn-small', 'aria-label': t('vw_zoom_out'), title: t('vw_zoom_out'), text: '−', onclick: () => zoomBy(1 / ZOOM_STEP) });
    const zoomIn = el('button', { type: 'button', class: 'btn btn-quiet btn-small', 'aria-label': t('vw_zoom_in'), title: t('vw_zoom_in'), text: '+', onclick: () => zoomBy(ZOOM_STEP) });
    const level = el('output', { class: 'pg-level', 'aria-live': 'off', title: t('vw_zoom_level') });
    const fitPage = tool('fitPage', t('vw_fit_page'), () => setFit('page'));
    const fitWidth = tool('fitWidth', t('vw_fit_width'), () => setFit('width'));
    const turnBtn = tool('turn', t('vw_turn'), () => turnPage());
    const fullBtn = tool('full', t('vw_full'), () => toggleFull());
    const pdfSlot = el('span', { class: 'pg-pdf' });
    const panel = el('div', { class: 'pg-panel' });
    const ctool = o.concerns ? concernTool(o.concerns, { where: () => ({ i: at, p: pages[at] }), redraw: () => drawPins() }) : null;
    // The marks of the version, to fix on the page: the screen size of the page as it lies tells how near a click is.
    const mtool = o.marks ? marksTool(o.marks, { where: () => ({ i: at, p: pages[at] }), redraw: () => drawPins(),
      spans: () => { const r = stage.getBoundingClientRect(); return turn % 2 ? { sx: r.height, sy: r.width } : { sx: r.width, sy: r.height }; } }) : null;
    // Hide counted: the page picture with every counted symbol faded and its circle and number taken off (leftover.js),
    // so a symbol the count missed stands out. Made in the browser from the version's mark places, a page at a time.
    let leftOn = false;
    let leftLoad = null;
    const leftInfo = new Map();
    const leftNote = el('div', { class: 'lv-note', hidden: true },
      el('p', { text: t('lv_note') }), el('p', { class: 'lv-state', role: 'status' }));
    const leftBtn = o.leftover ? el('button', { type: 'button', class: 'btn btn-quiet btn-small lv-btn', 'aria-pressed': 'false',
      onclick: () => setLeft(!leftOn) }, viewIcon('left'), el('span', { text: t('lv_button') })) : null;
    function setLeft(on) {
      leftOn = on;
      leftBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      leftNote.hidden = !on;
      leftNote.lastChild.textContent = '';
      go(at, true);
    }
    const leftKey = (i) => o.key + '|' + pages[i].name + '|' + (pages[i].at || '') + '|left';
    async function leftUrl(i) {
      const key = leftKey(i);
      if (pageUrls.has(key)) return pageUrls.get(key);
      if (!leftLoad) leftLoad = o.leftover().catch((err) => { leftLoad = null; throw err; });
      const data = await leftLoad;
      const src = await url(i);
      const dp = (data.pages || []).find((x) => x.page === pages[i].name);
      if (!dp || !dp.w || !(dp.marks || []).length) { leftInfo.set(key, { marks: 0 }); return src; }
      const pic = new Image();
      pic.src = src;
      await pic.decode();
      // A frame first, so the line saying the page is being made shows before the work holds the page.
      await new Promise((go2) => requestAnimationFrame(() => setTimeout(go2, 0)));
      const c = document.createElement('canvas');
      c.width = pic.naturalWidth;
      c.height = pic.naturalHeight;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(pic, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height);
      const st = window.TakeoffLeftover.hide(px.data, c.width, c.height, dp, data.codes || {});
      g.putImageData(px, 0, 0);
      const blob = await new Promise((done) => c.toBlob(done, 'image/jpeg', 0.9));
      if (!pageUrls.has(key)) pageUrls.set(key, URL.createObjectURL(blob));
      leftInfo.set(key, st);
      return pageUrls.get(key);
    }
    function leftSay(i) {
      const st = leftInfo.get(leftKey(i));
      if (!st) return;
      const lost = st.missed ? st.missed.length : 0;
      leftNote.lastChild.textContent = !st.marks ? t('lv_none') : lost ? t('lv_some', { n: st.marks, k: lost }) : t('lv_all', { n: st.marks });
    }
    // Opened from a concern sent: its page first, its pin marked, and a line saying what it was.
    const focus = o.focus || null;
    // The sheet list, on a version's drawings: with the counts of its typed count block, or else the page labels.
    const sheets = o.counts !== undefined && (o.counts || pages.length > 1) ? sheetsTool(o, pages, (i) => go(i)) : null;
    const focusAt = focus ? pages.findIndex((p) => (p.label || '') === (focus.c.label || '')) : -1;
    function drawPins() {
      const p = pages[at];
      if (!p) return;
      const list = (mtool ? mtool.pins(at, p) : []).concat(ctool ? ctool.pins(at, p) : []);
      if (focus) {
        focus.items.forEach(({ c, n }) => {
          if (c.x != null && (c.label || '') === (p.label || '')) list.push({ n, x: c.x, y: c.y, cls: 'sent' + (n === focus.n ? ' on' : ''), name: t('ct_on', { n, label: pageName(p) }) });
        });
      }
      pinLayer.replaceChildren(...list.map((x) => {
        const pin = x.mark
          ? el('span', { class: 'pg-mk ' + x.cls, role: 'img', 'aria-label': x.name }, el('span', { class: 'pg-mk-l', 'aria-hidden': 'true', text: x.label }))
          : el('span', { class: 'pg-pin' + (x.cls ? ' ' + x.cls : ''), role: 'img', 'aria-label': x.name }, el('span', { class: 'pg-pin-n', 'aria-hidden': 'true', text: String(x.n) }));
        pin.style.setProperty('--x', String(x.x));
        pin.style.setProperty('--y', String(x.y));
        if (x.colour) pin.style.setProperty('--mk', x.colour);
        return pin;
      }));
      view.classList.toggle('pinning', !!(ctool && ctool.pinning()) || !!(mtool && mtool.active()));
    }
    // A click or tap on the page as it lies, as a spot on the page itself before turning.
    function pointAt(e) {
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const u = (e.clientX - r.left) / r.width;
      const v = (e.clientY - r.top) / r.height;
      if (u < 0 || u > 1 || v < 0 || v > 1) return null;
      return turn === 1 ? { x: v, y: 1 - u } : turn === 2 ? { x: 1 - u, y: 1 - v } : turn === 3 ? { x: 1 - v, y: u } : { x: u, y: v };
    }

    // Sizes: the page image as it lies after turning, and the scales that fit it to the view.
    function dims() {
      const p = pages[at];
      const w = img.naturalWidth || p.w || 1600;
      const h = img.naturalHeight || p.h || 1100;
      return turn % 2 ? { rw: h, rh: w, w, h } : { rw: w, rh: h, w, h };
    }
    function fitScale(mode) {
      const { rw, rh } = dims();
      const cw = Math.max(50, view.clientWidth - 2 * VIEW_PAD);
      const ch = Math.max(50, view.clientHeight - 2 * VIEW_PAD);
      return mode === 'width' ? cw / rw : Math.min(cw / rw, ch / rh);
    }
    const minScale = () => fitScale('page') * 0.5;
    const maxScale = () => Math.max(3, fitScale('page') * 2);
    function layout() {
      if (fit) scale = fitScale(fit);
      const { rw, rh, w, h } = dims();
      stage.style.width = Math.round(rw * scale) + 'px';
      stage.style.height = Math.round(rh * scale) + 'px';
      img.style.width = (w * scale) + 'px';
      img.style.height = (h * scale) + 'px';
      img.style.left = ((rw - w) * scale / 2) + 'px';
      img.style.top = ((rh - h) * scale / 2) + 'px';
      img.style.transform = turn ? 'rotate(' + (turn * 90) + 'deg)' : '';
      pinLayer.className = 'pg-pins t' + turn;
      level.textContent = Math.round(scale / fitScale('page') * 100) + '%';
      const bigger = stage.offsetWidth > view.clientWidth || stage.offsetHeight > view.clientHeight;
      view.classList.toggle('zoomed', bigger);
      fitPage.setAttribute('aria-pressed', fit === 'page' ? 'true' : 'false');
      fitWidth.setAttribute('aria-pressed', fit === 'width' ? 'true' : 'false');
      // The button that becomes usable is enabled first, so the one being disabled can hand the keyboard to it.
      if (scale > minScale() * 1.001) zoomOut.disabled = false;
      if (scale < maxScale() * 0.999) zoomIn.disabled = false;
      handOff(zoomOut, zoomIn, scale <= minScale() * 1.001);
      handOff(zoomIn, zoomOut, scale >= maxScale() * 0.999);
    }
    // Zoom so the point under (x, y) in the view stays where it is; without a point, the middle of the view.
    function zoomTo(want, x, y) {
      const px = x == null ? view.clientWidth / 2 : x;
      const py = y == null ? view.clientHeight / 2 : y;
      const next = Math.max(minScale(), Math.min(maxScale(), want));
      const ix = (view.scrollLeft + px - stage.offsetLeft) / scale;
      const iy = (view.scrollTop + py - stage.offsetTop) / scale;
      fit = '';
      scale = next;
      layout();
      view.scrollLeft = ix * scale + stage.offsetLeft - px;
      view.scrollTop = iy * scale + stage.offsetTop - py;
    }
    const zoomBy = (f, x, y) => zoomTo(scale * f, x, y);
    function setFit(mode) {
      fit = mode;
      layout();
      view.scrollLeft = 0;
      view.scrollTop = 0;
    }
    function turnPage() {
      turn = (turn + 1) % 4;
      if (!fit) fit = 'page';
      layout();
    }
    const fullEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
    function toggleFull() {
      if (fullEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (panel.requestFullscreen) panel.requestFullscreen().catch(() => {});
      else if (panel.webkitRequestFullscreen) panel.webkitRequestFullscreen();
    }
    function fullChanged() {
      if (!panel.isConnected) { document.removeEventListener('fullscreenchange', fullChanged); return; }
      const on = fullEl() === panel;
      const name = t(on ? 'vw_full_off' : 'vw_full');
      fullBtn.replaceChildren(viewIcon(on ? 'fullOff' : 'full'));
      fullBtn.setAttribute('aria-label', name);
      fullBtn.title = name;
      requestAnimationFrame(layout);
    }
    document.addEventListener('fullscreenchange', fullChanged);
    // In the check view the whole window goes full screen, from its own bar; the drawing's button is left out.
    if (o.onFull || !(panel.requestFullscreen || panel.webkitRequestFullscreen)) fullBtn.hidden = true;
    new ResizeObserver(() => { if (fit) layout(); }).observe(view);

    // The wheel and a pinch on a touchpad zoom; dragging moves the drawing; two fingers pinch; two quick clicks or
    // taps zoom in there, or back to the whole page once zoomed all the way.
    view.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = view.getBoundingClientRect();
      const step = e.deltaMode === 1 ? 0.05 : e.deltaMode === 2 ? 1 : 0.0015;
      zoomBy(Math.exp(-e.deltaY * step), e.clientX - r.left - view.clientLeft, e.clientY - r.top - view.clientTop);
    }, { passive: false });
    const touches = new Map();
    let drag = null;
    let pinch = null;
    let lastTap = null;
    const spot = (e) => { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left - view.clientLeft, y: e.clientY - r.top - view.clientTop }; };
    view.addEventListener('pointerdown', (e) => {
      // A press on the box's own scroll bars is left to them.
      const at0 = spot(e);
      if (e.button > 1 || at0.x > view.clientWidth || at0.y > view.clientHeight) return;
      if (e.button === 1) e.preventDefault();
      view.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 1) drag = { x: e.clientX, y: e.clientY, l: view.scrollLeft, t: view.scrollTop, moved: false };
      if (touches.size === 2) {
        const [a, b] = [...touches.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: scale };
        drag = null;
      }
      view.classList.add('dragging');
    });
    view.addEventListener('pointermove', (e) => {
      if (!touches.has(e.pointerId)) return;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && touches.size === 2) {
        const [a, b] = [...touches.values()];
        const r = view.getBoundingClientRect();
        zoomTo(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      } else if (drag) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
        view.scrollLeft = drag.l - dx;
        view.scrollTop = drag.t - dy;
      }
    });
    function lift(e) {
      if (!touches.has(e.pointerId)) return;
      const tap = drag && !drag.moved && touches.size === 1 && e.type === 'pointerup';
      touches.delete(e.pointerId);
      if (touches.size < 2) pinch = null;
      if (touches.size === 1) { const [p] = [...touches.values()]; drag = { x: p.x, y: p.y, l: view.scrollLeft, t: view.scrollTop, moved: true }; }
      if (!touches.size) { drag = null; view.classList.remove('dragging'); }
      if (!tap) return;
      // While a concern is being written, a click or tap puts its pin there.
      if (ctool && ctool.pinning()) {
        const pt = pointAt(e);
        if (pt) ctool.place(pt);
        lastTap = null;
        return;
      }
      // While the marks are being fixed, a click or tap selects a mark, or places the item chosen.
      if (mtool && mtool.active()) {
        const pt = pointAt(e);
        if (pt) mtool.tap(pt);
        lastTap = null;
        return;
      }
      const now = Date.now();
      const p = spot(e);
      if (lastTap && now - lastTap.at < 350 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 24) {
        lastTap = null;
        if (scale >= maxScale() * 0.999) setFit('page'); else zoomBy(2, p.x, p.y);
      } else lastTap = { at: now, x: p.x, y: p.y };
    }
    view.addEventListener('pointerup', lift);
    view.addEventListener('pointercancel', lift);
    // The keys work wherever the keyboard is in the drawing panel, except in the page picker.
    panel.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('select, input, textarea, .ct-new')) return;
      const k = e.key;
      const fwd = L.lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
      const bwd = L.lang === 'ar' ? 'ArrowRight' : 'ArrowLeft';
      const zoomed = view.classList.contains('zoomed');
      let done = true;
      if (k === '+' || k === '=') zoomBy(ZOOM_STEP);
      else if (k === '-' || k === '_') zoomBy(1 / ZOOM_STEP);
      else if (k === '0') setFit('page');
      else if (k === 'w' || k === 'W') setFit('width');
      else if (k === 'r' || k === 'R') turnPage();
      else if (k === 'f' || k === 'F') { if (o.onFull) o.onFull(); else toggleFull(); }
      else if ((k === 'l' || k === 'L') && leftBtn) setLeft(!leftOn);
      else if (k === 'PageDown' || (k === fwd && !zoomed)) go(at + 1);
      else if (k === 'PageUp' || (k === bwd && !zoomed)) go(at - 1);
      else if (k === 'Home' && !zoomed) go(0);
      else if (k === 'End' && !zoomed) go(pages.length - 1);
      else done = false;
      if (done) e.preventDefault();
    });
    img.addEventListener('load', () => layout());
    pick.addEventListener('change', () => go(Number(pick.value)));

    // A button that is about to be disabled under the keyboard hands it to its partner first.
    const handOff = (from, to, off) => { if (off && document.activeElement === from) to.focus(); from.disabled = off; };
    async function url(i) {
      // A page sent again with fixes to its marks has a new time, so the new picture is read.
      const key = o.key + '|' + pages[i].name + '|' + (pages[i].at || '');
      if (!pageUrls.has(key)) pageUrls.set(key, URL.createObjectURL(await o.page(pages[i].name)));
      return pageUrls.get(key);
    }
    // The PDF a page came from, while it is still on the site: the page label starts with its name.
    function pdfOf(p) {
      const stem = String(p.label || '').replace(/, (page|الصفحة) \d+$/, '');
      return (files || []).find((f) => !f.gone && /\.pdf$/i.test(f.name) && f.name.slice(0, -4) === stem) || null;
    }
    async function go(i, quiet) {
      if (i < 0 || i >= pages.length) return;
      const same = i === at;
      at = i;
      pick.value = String(i);
      label.textContent = t('vw_page', { i: i + 1, n: pages.length });
      if (i > 0) prev.disabled = false;
      if (i < pages.length - 1) next.disabled = false;
      handOff(prev, next, i === 0);
      handOff(next, prev, i === pages.length - 1);
      img.alt = pages[i].label || pages[i].name;
      pgName.textContent = img.alt;
      view.setAttribute('aria-label', t('vw_drawings') + ', ' + label.textContent);
      const pdf = pdfOf(pages[i]);
      pdfSlot.replaceChildren(...(pdf ? [el('button', { type: 'button', class: 'btn btn-quiet btn-small btn-ic', 'aria-label': t('vw_pdf', { name: pdf.name }), title: t('vw_pdf', { name: pdf.name }),
        onclick: () => download(pdf.name, o.file('file', pdf.name)) }, viewIcon('pdf'))] : []));
      if (!quiet) say(label.textContent + ', ' + img.alt);
      if (!same) { view.scrollLeft = 0; view.scrollTop = 0; }
      if (ctool) ctool.pageChanged(i, pages[i]);
      if (mtool) mtool.pageChanged(i, pages[i]);
      if (sheets) sheets.pageChanged(i);
      paintTicks();
      drawPins();
      status.textContent = t(leftOn ? 'lv_making' : 'vw_loading_page');
      img.classList.add('loading');
      try {
        let u = null;
        if (leftOn) {
          try {
            u = await leftUrl(i);
          } catch (err) {
            if (at !== i) return;
            // A version sent before mark places were kept, or a page the hiding failed on: the page as drawn.
            leftNote.lastChild.textContent = err && err.key === 'e_not_found' ? t('lv_unavailable') : t('lv_failed');
          }
          if (at === i && u) leftSay(i);
        }
        if (!u) u = await url(i);
        if (at !== i) return;
        if (img.getAttribute('src') !== u) img.removeAttribute('src');
        layout();
        img.src = u;
        status.textContent = '';
        img.classList.remove('loading');
        // The next and the previous page load in the background so paging either way feels quick.
        if (i + 1 < pages.length) url(i + 1).catch(() => {});
        if (i > 0) url(i - 1).catch(() => {});
      } catch (err) {
        if (at === i) status.textContent = errText(err);
      }
    }
    const focusLine = focus ? el('div', { class: 'ct-focus', role: 'note' },
      el('p', null, el('strong', null, tn(focusAt >= 0 ? 'ct_on' : 'ct_not_here', { n: focus.n, label: focus.c.label || '', v: focus.v })), ' ', el('bdi', { class: 'pre', text: focus.c.text })),
      focus.back ? el('p', { class: 'hint', text: t('ct_was_back', { v: focus.v }) }) : null) : null;
    panel.append(...[
      el('div', { class: 'vw-bar pg-bar' },
        el('div', { class: 'pg-nav' }, prev, el('label', { class: 'sr-only', for: 'pg-pick', text: t('vw_drawings') }), pick, next),
        label, pgName,
        el('div', { class: 'pg-zoom', role: 'toolbar', 'aria-label': t('vw_tools') }, zoomOut, level, zoomIn, fitPage, fitWidth, turnBtn, fullBtn, pdfSlot),
        ctool || mtool || leftBtn ? el('div', { class: 'pg-ct' }, leftBtn, mtool ? mtool.button : null, ctool ? ctool.button : null) : null),
      tickRow,
      focusLine,
      sheets ? sheets.node : null,
      mtool ? mtool.strip : null,
      ctool ? ctool.strip : null,
      leftBtn ? leftNote : null,
      view,
      el('p', { class: 'hint pg-hint', text: t(ctool ? 'vw_hint_ct' : 'vw_hint') })].filter(Boolean));
    go(Math.max(0, focusAt), true);
    requestAnimationFrame(layout);
    return panel;
  }

  function filesPanel(o, d) {
    const left = d.files.filter((f) => !f.gone);
    return el('div', { class: 'files-panel' },
      notChecked(d) ? uncheckedLine(d, 'hint files-unchecked') : null,
      left.length > 1 ? el('p', { class: 'send-row' }, allButton(left, (f) => o.file('file', f.name), 'btn', zipNameOf(o.project, d))) : null,
      left.length > 1 ? el('p', { class: 'hint', text: t('v_all_hint') }) : null,
      d.files.length ? el('ul', { class: 'dl dl-big' }, d.files.map((f) => fileRow(f, o.file('file', f.name)))) : el('p', { class: 'empty', text: t('none') }),
      d.filesGoneOn ? el('p', { class: 'hint', text: t('v_files_gone', { date: fmtDate(d.filesGoneOn) }) }) : null);
  }

  // ---------- check view: the whole window for checking a version ----------

  // The drawings take most of the window, and a side panel beside them holds the BOQ, the legend list, the files
  // and, for a reviewer while the version waits for the manual check, the release and the note that sends it back.
  // The panel folds away and its width can be dragged or set with the arrow keys. The site's own bar is left out;
  // Leave goes back to the version, All projects to the list, and full screen hides the browser's bars too.
  let checkSide = '';
  let checkFold = false;
  let checkWidth = 0;
  try { checkWidth = Number(localStorage.getItem('cc-check-w')) || 0; } catch (e) { /* storage blocked */ }
  const CHECK_MIN = 280;
  const fullNow = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const canFull = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  function leaveFull() {
    try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* not in full screen */ }
  }
  function toggleCheckFull() {
    const docEl = document.documentElement;
    if (fullNow()) leaveFull();
    else if (docEl.requestFullscreen) docEl.requestFullscreen().catch(() => {});
    else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
  }

  async function renderCheckView(id, v) {
    setTitle(id + ' V' + v);
    const live = stillHere();
    const back = '#/job/' + id + '/v/' + v;
    mount(checkPage(el('div', { class: 'ck-wait' }, el('p', { class: 'muted', text: t('loading') }))));
    let job;
    let data;
    try {
      [job, data] = await Promise.all([api.getJob(id), api.viewVersion(id, v)]);
    } catch (err) {
      if (live()) mount(checkPage(el('div', { class: 'ck-wait' }, el('p', { class: 'back' }, el('a', { href: back, text: t('ck_leave') })), errorBox(err))));
      return;
    }
    if (!live()) return;
    setTitle(job.project + ' V' + v);
    mount(checkPage(checkView(job, data, () => { if (live()) renderCheckView(id, v); })));
  }

  function checkPage(...content) {
    return el('div', { class: 'page ck-page' },
      el('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); const m = document.getElementById('main'); if (m) m.focus(); }, text: t('skip') }),
      el('main', { id: 'main', class: 'ck', tabindex: '-1' }, content));
  }

  // again: opens the check view afresh, once the takeoff PC has sent the version again with the fixes to its marks.
  function checkView(j, d, again) {
    const id = j.id;
    const o = {
      key: id + '|' + d.v, project: j.project, id, data: d, onFull: toggleCheckFull,
      counts: d.counts ? () => api.getCounts(id, d.v) : null,
      page: (name) => api.readBlob({ id, v: d.v, part: 'page', name }),
      file: (part, name) => fetcher(id + '|' + d.v + '|' + part + '|' + name, (p, s) => api.readBlob({ id, v: d.v, part, name }, p, s)),
      leftover: d.fixes && d.fixes.has && window.TakeoffLeftover ? () => api.getMarks(id, d.v) : null,
      // The marks, to fix on the spot during the check (reviewers only; others see them without fixing).
      // A release that waited goes once its last fix is taken back; the project page then shows it released, as
      // after Release.
      marks: d.fixes && d.fixes.has ? { id, v: d.v, fixes: d.fixes, onApplied: () => { if (again) again(); }, onReleased: () => { location.hash = '#/job/' + id; } } : null
    };
    const hasBoq = !!(d.boq && d.boq.sheets && d.boq.sheets.length);
    const hasPages = !!(d.pages && d.pages.length);
    const reviewing = !!user.reviewer && j.status === 'checking' && d.v === j.versions.length;
    // The reviewer ticks the pages checked; kept in this browser for the reviewer, the project and the version.
    if (reviewing && hasPages) o.ticks = 'cc-ticks|' + (user.email || '') + '|' + id + '|' + d.v;
    // A concern started on the drawing shows the review panel, where the concerns are listed with the note.
    if (reviewing) o.concerns = { draft: concernDraft(id, 'back', d.v), onStart: () => { if (checkFold) fold(false); if (checkSide !== 'review') show('review'); } };
    const sides = [];
    if (hasBoq && hasPages) sides.push('boq');
    if (j.queries) sides.push('queries');
    if (j.symbols) sides.push('legend');
    sides.push('files');
    if (reviewing) sides.push('review');
    if (!sides.includes(checkSide)) checkSide = reviewing ? 'review' : sides[0];
    const names = { boq: 'vw_boq', queries: 'qc_tab', legend: 'lg_title', files: 'vw_files', review: 'ck_review' };

    // Each part is built once, so a BOQ filter, the legend list's place and a half-written note survive a switch.
    const built = {};
    const sidePanel = el('div', { class: 'ck-side-body', role: 'tabpanel', id: 'ck-panel', tabindex: '0' });
    const tabBtns = sides.map((k) => el('button', {
      type: 'button', role: 'tab', id: 'ck-tab-' + k, class: 'vw-tab', 'aria-controls': 'ck-panel',
      onclick: () => show(k),
      onkeydown: (e) => {
        const i = sides.indexOf(k);
        const step = L.lang === 'ar' ? -1 : 1;
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const n = (i + (e.key === 'ArrowRight' ? step : -step) + sides.length) % sides.length;
        show(sides[n]);
        tabBtns[n].focus();
      }
    }, t(names[k])));
    function build(k) {
      if (k === 'boq') return boqPanel(d.boq, { id, v: d.v, changes: !!d.changes });
      if (k === 'legend') return legendPanel(id, null);
      if (k === 'queries') return queriesPanel(id, null);
      if (k === 'files') return filesPanel(o, d);
      // Released or sent back, the version has left the check: the project page shows what happened. A release that
      // waits for the fixes to the marks, or one cancelled, keeps it here.
      return reviewerBlock(j, (next) => { if (next && next.status === 'checking' && next.versions.length === d.v && again) again(); else location.hash = '#/job/' + id; }, true);
    }
    function show(k) {
      checkSide = k;
      tabBtns.forEach((b, i) => {
        const on = sides[i] === k;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      sidePanel.setAttribute('aria-labelledby', 'ck-tab-' + k);
      if (!built[k]) built[k] = build(k);
      sidePanel.replaceChildren(built[k]);
      // A narrow panel scrolls its tabs sideways; the chosen one is kept in sight.
      const on = tabBtns[sides.indexOf(k)];
      const row = on.parentNode;
      if (row && row.scrollWidth > row.clientWidth) {
        const r = on.getBoundingClientRect();
        const box = row.getBoundingClientRect();
        if (r.left < box.left) row.scrollLeft -= box.left - r.left + 8;
        else if (r.right > box.right) row.scrollLeft += r.right - box.right + 8;
      }
    }

    const left = d.files.filter((f) => !f.gone);
    const tool = (icon, onclick, extra) => el('button', Object.assign({ type: 'button', class: 'btn btn-quiet btn-small btn-ic', onclick }, extra || {}), viewIcon(icon));
    const foldBtn = tool('side', () => fold(!checkFold), { 'aria-controls': 'ck-side' });
    const fullBtn = tool('full', toggleCheckFull);
    const legendBtn = j.symbols ? el('button', { type: 'button', class: 'btn btn-quiet btn-small ck-lg', onclick: () => {
      fold(false);
      show('legend');
      tabBtns[sides.indexOf('legend')].focus();
    } }, legendIcon(), el('span', { text: t('lg_title') })) : null;
    const zip = left.length > 1 ? allButton(left, (f) => o.file('file', f.name), 'btn btn-quiet btn-small', zipNameOf(j.project, d))
      : left.length === 1 ? dlButton(t('ck_download_one'), left[0].name, o.file('file', left[0].name), 'btn btn-quiet btn-small') : null;
    const bar = el('header', { class: 'ck-bar' },
      el('div', { class: 'ck-ways' },
        el('a', { class: 'btn btn-quiet btn-small ck-leave', href: '#/job/' + id + '/v/' + d.v, text: t('ck_leave') }),
        el('a', { class: 'btn btn-quiet btn-small ck-home', href: '#/', text: t('all_projects') })),
      el('div', { class: 'ck-name' },
        el('h1', { class: 'ck-title' }, el('bdi', { text: j.project }), ' ', revMark(d.v), d.draft ? ' ' : null, d.draft ? draftMark(j) : null,
          notChecked(d) ? ' ' : null, notChecked(d) ? uncheckedMark(d) : null),
        statusTag(j),
        isDemo() ? el('span', { class: 'brand-demo', text: t('demo_tag') }) : null),
      el('div', { class: 'ck-tools', role: 'toolbar', 'aria-label': t('ck_tools') }, legendBtn, zip, foldBtn, canFull() ? fullBtn : null));

    const mainArea = el('section', { class: 'ck-draw', 'aria-label': t(hasPages ? 'vw_drawings' : 'vw_boq') },
      hasPages ? pagesPanel(o, d.pages, d.files) : hasBoq ? boqPanel(d.boq, { id, v: d.v, changes: !!d.changes }) : el('p', { class: 'empty', text: t('vw_no_pages') }));
    const side = el('aside', { class: 'ck-side', id: 'ck-side', 'aria-label': t('ck_side') },
      el('div', { class: 'vw-tabs ck-tabs', role: 'tablist', 'aria-label': t('ck_side') }, tabBtns),
      sidePanel);
    const split = el('div', { class: 'ck-split', role: 'separator', tabindex: '0', 'aria-orientation': 'vertical', 'aria-controls': 'ck-side',
      'aria-label': t('ck_resize'), title: t('ck_resize'), 'aria-valuemin': String(CHECK_MIN) });
    const body = el('div', { class: 'ck-body' }, mainArea, split, side);

    function setWidth(w, keep) {
      const max = Math.max(CHECK_MIN + 40, Math.round(body.clientWidth * 0.7));
      checkWidth = Math.round(Math.max(CHECK_MIN, Math.min(max, w)));
      body.style.setProperty('--ck-side', checkWidth + 'px');
      split.setAttribute('aria-valuenow', String(checkWidth));
      split.setAttribute('aria-valuemax', String(max));
      if (keep) { try { localStorage.setItem('cc-check-w', String(checkWidth)); } catch (e) { /* storage blocked */ } }
    }
    // The panel sits at the end of the line, so in Arabic it is on the left and dragging right widens it.
    const rtl = () => getComputedStyle(body).direction === 'rtl';
    split.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      split.setPointerCapture(e.pointerId);
      split.classList.add('dragging');
      const r = body.getBoundingClientRect();
      const toLeft = rtl();
      const move = (ev) => setWidth(toLeft ? ev.clientX - r.left : r.right - ev.clientX);
      const up = () => {
        split.removeEventListener('pointermove', move);
        split.removeEventListener('pointerup', up);
        split.removeEventListener('pointercancel', up);
        split.classList.remove('dragging');
        setWidth(checkWidth, true);
      };
      split.addEventListener('pointermove', move);
      split.addEventListener('pointerup', up);
      split.addEventListener('pointercancel', up);
    });
    split.addEventListener('keydown', (e) => {
      const wider = rtl() ? 'ArrowRight' : 'ArrowLeft';
      const narrower = rtl() ? 'ArrowLeft' : 'ArrowRight';
      if (e.key === wider) setWidth(checkWidth + 40, true);
      else if (e.key === narrower) setWidth(checkWidth - 40, true);
      else if (e.key === 'Home') setWidth(CHECK_MIN, true);
      else if (e.key === 'End') setWidth(1e6, true);
      else return;
      e.preventDefault();
    });

    function fold(on) {
      checkFold = on;
      body.classList.toggle('folded', on);
      side.hidden = on;
      split.hidden = on;
      const name = t(on ? 'ck_panel_show' : 'ck_panel_hide');
      foldBtn.setAttribute('aria-expanded', on ? 'false' : 'true');
      foldBtn.setAttribute('aria-label', name);
      foldBtn.title = name;
    }
    function paintFull() {
      if (!fullBtn.isConnected && fullBtn.dataset.drawn) { document.removeEventListener('fullscreenchange', paintFull); return; }
      fullBtn.dataset.drawn = '1';
      const on = !!fullNow();
      const name = t(on ? 'vw_full_off' : 'vw_full');
      fullBtn.replaceChildren(viewIcon(on ? 'fullOff' : 'full'));
      fullBtn.setAttribute('aria-label', name);
      fullBtn.title = name;
    }
    document.addEventListener('fullscreenchange', paintFull);
    paintFull();
    fold(checkFold);
    show(checkSide);
    requestAnimationFrame(() => setWidth(checkWidth || 420));
    return el('div', { class: 'ck-frame' }, bar, body);
  }

  // ---------- people outside the company ----------

  // The demo's plain button on this page signs in as the example partner.
  async function startDemoGuest() {
    const s = await A.guestGoogle(null, keepChoice);
    startSession(Object.assign(s, { remember: keepChoice, demo: true }), true);
  }

  // The two steps of signing in with a code by email, on both sign-in pages: the address, then the code.
  // o.ids: ids of the two inputs. o.label: the address label. o.check(address): a reason to refuse it, if any.
  // o.sent(address): the lines shown above the code box.
  function codeFlow(box, o) {
    let email = '';
    let first = true;
    const msg = el('div');

    function askEmail() {
      const input = el('input', { id: o.ids[0], type: 'email', dir: 'ltr', autocomplete: 'email', required: true, value: email });
      const btn = el('button', { type: 'submit', class: 'btn', text: t('g_send_code') });
      box.replaceChildren(el('form', { class: 'guest-form', novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        msg.replaceChildren();
        const v = input.value.trim().toLowerCase();
        const bad = !A.isEmail(v) ? t('g_bad_email') : (o.check ? o.check(v) : '');
        if (bad) { const errs = errorBox(new Error(bad)); msg.replaceChildren(errs); flagFields(e.target, [input], errs); return; }
        flagFields(e.target, []);
        btn.disabled = true;
        try {
          await A.codeStart(v, L.lang, !!o.open);
          email = v;
          askCode();
        } catch (err) {
          msg.replaceChildren(errorBox(err));
          btn.disabled = false;
        }
      } }, field(o.ids[0], o.label, input), el('div', { class: 'send-row' }, btn), msg));
      // On arrival a sign-in button may come first, so the email box takes the focus only on the way back.
      if (!first) input.focus();
      first = false;
    }

    function askCode() {
      const input = el('input', { id: o.ids[1], inputmode: 'numeric', autocomplete: 'one-time-code', dir: 'ltr', maxlength: '6', pattern: '[0-9]{6}', class: 'code-input' });
      const btn = el('button', { type: 'submit', class: 'btn', text: t('g_verify') });
      box.replaceChildren(
        ...o.sent(email),
        el('form', { class: 'guest-form', novalidate: true, onsubmit: async (e) => {
          e.preventDefault();
          msg.replaceChildren();
          const code = westernDigits(input.value).replace(/\s/g, '');
          if (!/^\d{6}$/.test(code)) { const errs = errorBox(new Error(t('g_bad_code'))); msg.replaceChildren(errs); flagFields(e.target, [input], errs); return; }
          flagFields(e.target, []);
          btn.disabled = true;
          const form = e.target;
          try {
            const s = await A.codeVerify(email, code, keepChoice, !!o.open);
            startSession(Object.assign(s, { remember: keepChoice, demo: isDemo() || undefined }), true);
          } catch (err) {
            const errs = errorBox(err);
            msg.replaceChildren(errs);
            btn.disabled = false;
            flagFields(form, [input], errs);
          }
        } },
        field(o.ids[1], t('g_code'), input),
        el('div', { class: 'send-row' }, btn, el('button', { type: 'button', class: 'link', text: t('g_other_email'), onclick: askEmail })),
        msg));
      input.focus();
    }
    askEmail();
  }

  function renderGuestSignIn() {
    setTitle(t('g_title'));
    // A Google sign-in that came back refused shows above both ways in.
    const top = el('div');
    if (signInError) { top.append(errorBox(signInError)); signInError = null; }
    const box = el('div', { class: 'code-step' });
    // With Google sign-in set up (or the demo's button), the button comes first and the code is the other way in.
    const button = googleButton(startDemoGuest);
    const scene = signScene('guest-sign', 'g-h',
      el('h1', { id: 'g-h', text: t('g_title') }),
      el('p', { class: 'lede', text: t(guestGoogleOn() ? 'g_intro_google' : 'g_intro') }),
      el('div', { class: 'guest-box' },
        top,
        button ? [el('div', { class: 'guest-google' }, button), keepBox(cfg.guestRememberDays), el('p', { class: 'guest-or', text: t('g_or') }), box]
          : [box, keepBox(cfg.guestRememberDays)],
        isDemo() ? el('p', { class: 'fine', text: t('g_demo_hint') }) : null),
      el('p', { class: 'fine' }, t('g_staff'), ' ', el('a', { href: '#/signin', text: entryLabel() })));
    mount(shell('shared', scene.node));
    scene.play();
    codeFlow(box, {
      ids: ['g-email', 'g-code'],
      label: t('g_email'),
      sent: (email) => [el('p', { class: 'ok', role: 'status' }, tn('g_code_sent', { email: ltr(email) }))]
    });
  }

  async function renderGuestList() {
    setTitle(t('g_title'));
    const live = stillHere();
    const slot = el('div', null, el('p', { class: 'muted', text: t('loading') }));
    mount(shell('shared', el('section', { class: 'guest-page', 'aria-labelledby': 'g-h' },
      el('h1', { id: 'g-h', text: t('g_title') }), slot)));
    let list;
    try { list = await api.listShared(); } catch (err) { if (live()) slot.replaceChildren(errorBox(err)); return; }
    if (!live()) return;
    if (!list.length) { slot.replaceChildren(el('p', { class: 'empty', text: t('g_none') })); return; }
    slot.replaceChildren(caution('g_caution'), ...list.map((s) => {
      const head = [
        el('h2', null, el('bdi', { text: s.project })),
        el('p', { class: 'muted' }, tn('g_until', { by: ltr(s.by), date: fmtEnd(s.expires) })),
        s.note ? el('p', { class: 'g-note' }, el('span', { class: 'muted' }, tn('g_note', { by: ltr(shortName(s.by)) })), ' ', el('bdi', { text: s.note })) : null
      ];
      if (!s.accepted) return el('section', { class: 'guest-share', 'aria-label': s.project }, head, agreeBox(s, renderGuestList));
      return el('section', { class: 'guest-share', 'aria-label': s.project }, head[0], ...guestShareBody(s));
    }));
  }

  // What one share holds once it is agreed to: who shared it and until when, the original drawings, and the
  // released version's parts, or a line saying nothing is released yet.
  function guestShareBody(s) {
    const hasVersionParts = s.parts.boq || s.parts.drawings || s.parts.zip || s.parts.files.length;
    const left = s.files.filter((f) => !f.gone);
    const fetchFor = (f) => fetcher('share|' + s.shareId + '|file|' + f.name, (p, st) => api.readShared({ shareId: s.shareId, part: 'file', name: f.name }, p, st));
    return [
        el('p', { class: 'muted' }, tn('g_until', { by: ltr(s.by), date: fmtEnd(s.expires) })),
        s.note ? el('p', { class: 'g-note' }, el('span', { class: 'muted' }, tn('g_note', { by: ltr(shortName(s.by)) })), ' ', el('bdi', { text: s.note })) : null,
        s.input.length ? el('div', { class: 'g-part' },
          el('h3', { text: t('g_drawings_in') }),
          el('ul', { class: 'dl' }, s.input.map((f) => el('li', null,
            f.gone ? el('bdi', { text: f.name }) : dlButton(f.name, f.name, fetcher('share|' + s.shareId + '|input|' + f.name, (p, st) => api.readShared({ shareId: s.shareId, part: 'input', name: f.name }, p, st))),
            el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }),
            f.gone ? el('span', { class: 'muted', text: t('g_file_gone') }) : null)))) : null,
        hasVersionParts ? el('div', { class: 'g-part' },
          el('h3', null, s.v ? revMark(s.v) : null, ' ', s.follow ? t('g_follow') : ''),
          s.v ? el('div', { class: 'send-row' },
            s.boq || s.pageCount ? el('a', { class: 'btn', href: '#/shared/' + s.shareId, text: t('g_view') }) : null,
            left.length > 1 ? allButton(left, fetchFor, 'btn btn-quiet', s.project + ' V' + s.v) : null)
            : el('p', { class: 'empty' }, tn('g_waiting', { by: ltr(shortName(s.by)) })),
          s.v && s.files.length ? el('ul', { class: 'dl' }, s.files.map((f) => fileRow(f, fetchFor(f)))) : null) : null];
  }

  // Someone outside the company agrees to keep the files confidential before the first view or download.
  // The backend refuses every file of the share until they have.
  function agreeBox(s, after) {
    const live = stillHere();
    const msg = el('div');
    const box = el('input', { type: 'checkbox', id: 'agree-' + s.shareId });
    const btn = el('button', { type: 'submit', class: 'btn', text: t('g_agree_btn') });
    return el('form', { class: 'agree', novalidate: true, onsubmit: async (e) => {
      e.preventDefault();
      msg.replaceChildren();
      if (!box.checked) { const errs = errorBox(new Error(t('g_agree_tick'))); msg.replaceChildren(errs); flagFields(e.target, [box], errs); return; }
      flagFields(e.target, []);
      btn.disabled = true;
      try {
        await api.acceptShare(s.shareId);
        say(t('g_agreed'));
        if (live()) after();
      } catch (err) {
        btn.disabled = false;
        msg.replaceChildren(errorBox(err));
      }
    } },
    el('h3', { text: t('g_agree_h') }),
    // A share made by someone outside the company does not say the files are the company's.
    s.outside ? el('p', null, tn('g_agree_outside', { by: ltr(s.by) })) : el('p', { text: t('g_agree_text', { company: cfg.company }) }),
    el('label', { class: 'check', for: 'agree-' + s.shareId }, box, el('span', { text: t('g_agree_check') })),
    el('div', { class: 'send-row' }, btn),
    msg);
  }

  async function renderGuestView(shareId) {
    setTitle(t('g_title'));
    const live = stillHere();
    const back = () => el('p', { class: 'back' }, el('a', { href: '#/shared', text: t('g_title') }));
    mount(shell('shared', el('p', { class: 'muted', text: t('loading') })));
    let list;
    let data;
    try {
      list = await api.listShared();
      const first = list.find((x) => x.shareId === shareId);
      if (first && !first.accepted) {
        if (!live()) return;
        setTitle(first.project);
        mount(shell('shared', back(), el('section', { class: 'guest-share', 'aria-labelledby': 'gv-h' },
          el('h1', { id: 'gv-h' }, el('bdi', { text: first.project })), agreeBox(first, () => renderGuestView(shareId)))));
        return;
      }
      // Nothing released yet, or only files to download: the share is shown as on the list, not as an error.
      if (first && (!first.v || !(first.boq || first.pageCount))) {
        if (!live()) return;
        setTitle(first.project);
        mount(shell('shared', back(), el('section', { class: 'guest-share', 'aria-labelledby': 'gv-h' },
          el('h1', { id: 'gv-h' }, el('bdi', { text: first.project })), ...guestShareBody(first))));
        return;
      }
      data = await api.viewShared(shareId);
    } catch (err) {
      if (live()) mount(shell('shared', back(), el('h1', { text: t('g_title') }), errorBox(err)));
      return;
    }
    if (!live()) return;
    const s = list.find((x) => x.shareId === shareId) || { project: '' };
    setTitle(s.project + ' V' + data.v);
    mount(shell('shared', viewer({
      key: 'g|' + shareId + '|' + data.v,
      project: s.project,
      id: '',
      back: el('a', { href: '#/shared', text: t('g_title') }),
      data,
      page: (name) => api.readShared({ shareId, part: 'page', name }),
      file: (part, name) => fetcher('share|' + shareId + '|' + part + '|' + name, (p, s) => api.readShared({ shareId, part, name }, p, s))
    })));
  }

  // ---------- products ----------

  const PD_SHOW = 200;
  const COLS = {
    system: ['system', 'النظام'],
    category: ['category', 'الفئة'],
    maker: ['maker', 'manufacturer', 'brand', 'make', 'الصانع', 'الشركة المصنعة'],
    model: ['model', 'part number', 'part no', 'part no.', 'model number', 'model no', 'الطراز', 'رقم القطعة'],
    name: ['name', 'product name', 'description', 'الاسم', 'الوصف'],
    notes: ['notes', 'note', 'ملاحظات'],
    preferred: ['preferred', 'مفضل', 'مفضَّل']
  };

  async function renderProducts() {
    setTitle(t('pd_title'));
    const live = stillHere();
    const slot = el('div', null, el('p', { class: 'muted', text: t('loading') }));
    mount(shell('products', el('section', { class: 'products-page', 'aria-labelledby': 'pd-h' },
      el('h1', { id: 'pd-h', text: t('pd_title') }),
      el('p', { class: 'lede', text: t('pd_intro') }),
      slot)));
    // A list read before in this sign-in shows at once and is checked again in the background. A reviewer's batches
    // of unit costs are read again on each visit.
    const had = productCache;
    priceBatches = null;
    let data;
    try { data = await loadProducts(); } catch (err) { if (live()) slot.replaceChildren(errorBox(err)); return; }
    if (!live()) return;
    drawProducts(slot, data);
    if (had) freshen('listProducts', [], live, had, (fresh) => { productCache = fresh; drawProducts(slot, fresh); });
  }

  function drawProducts(slot, data) {
    const list = data.products;
    // The unit cost column shows once a product on the list has a cost the visitor may see.
    const priced = list.some((p) => p.price);
    const q = el('input', { type: 'search', id: 'pd-q', dir: 'auto', value: productState.q, placeholder: t('pd_search'), 'aria-label': t('pd_search') });
    const sys = el('select', { id: 'pd-sys' }, el('option', { value: '', text: t('pd_all') }), cfg.scopes.map((s) => el('option', { value: s, selected: s === productState.sys, text: L.scope(s) })));
    const count = el('p', { class: 'count', 'aria-live': 'polite' });
    const tableSlot = el('div');
    const formSlot = el('div');
    const msg = el('div');

    function refresh(products) {
      // A save or a delete answers with the list alone. Costs go by maker and model, as on the backend, so each
      // product keeps the cost it had.
      const costs = new Map(list.filter((p) => p.price).map((p) => [priceKeyOf(p), p.price]));
      productCache = Object.assign({}, data, { products: products.map((p) => (p.price || !costs.has(priceKeyOf(p)) ? p : Object.assign({}, p, { price: costs.get(priceKeyOf(p)) }))) });
      drawProducts(slot, productCache);
    }
    // After unit costs are sent, approved, rejected or undone: the list again, with its costs and batches.
    async function reload() {
      productCache = null;
      try {
        const fresh = await loadProducts();
        if (slot.isConnected) drawProducts(slot, fresh);
      } catch (err) { if (slot.isConnected) msg.replaceChildren(errorBox(err)); }
    }

    function draw() {
      productState.q = q.value;
      productState.sys = sys.value;
      const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const found = list.filter((p) => (!sys.value || p.system === sys.value)
        && words.every((w) => (p.maker + ' ' + p.model + ' ' + p.name + ' ' + p.category).toLowerCase().includes(w)))
        .sort((a, b) => (b.preferred - a.preferred) || a.system.localeCompare(b.system) || a.maker.localeCompare(b.maker) || a.model.localeCompare(b.model));
      count.textContent = t('pd_count', { n: found.length, total: list.length });
      const shown = found.slice(0, PD_SHOW);
      tableSlot.replaceChildren(found.length ? el('div', null,
        el('div', { class: 'table-scroll' }, el('table', { class: 'register pd-table' },
          el('thead', null, el('tr', null,
            ['pd_col_system', 'pd_col_category', 'pd_col_maker', 'pd_col_model', 'pd_col_name'].concat(priced ? ['uc_col'] : [], ['pd_col_pref']).map((h) => el('th', { scope: 'col', text: t(h) })),
            data.canEdit ? el('th', { scope: 'col' }, el('span', { class: 'sr-only', text: t('pd_edit') })) : null)),
          el('tbody', null, shown.map((p) => el('tr', { 'data-key': 'pd:' + p.id },
            el('td', { 'data-label': t('pd_col_system'), text: L.scope(p.system) }),
            // The value is isolated rather than the cell turned, so on phones the label stays on the page's side.
            el('td', { 'data-label': t('pd_col_category') }, el('bdi', { text: p.category })),
            el('td', { 'data-label': t('pd_col_maker') }, el('bdi', { text: p.maker })),
            el('td', { 'data-label': t('pd_col_model'), class: 'pd-model' }, ltr(p.model)),
            el('td', { 'data-label': t('pd_col_name') }, el('bdi', { text: p.name })),
            priced ? el('td', { 'data-label': t('uc_col'), class: 'uc-cost' }, p.price ? priceCell(p.price) : null) : null,
            el('td', { 'data-label': t('pd_col_pref') }, p.preferred ? el('span', { class: 'tag tag-done', text: t('pd_pref_yes') }) : ''),
            // The two actions stack when the table is short of width, so the column does not push Delete off the edge.
            data.canEdit ? el('td', { class: 'v-actions' }, el('span', { class: 'acts' },
              el('button', { type: 'button', class: 'link', text: t('pd_edit'), onclick: (ev) => editForm(p, ev.currentTarget) }),
              el('button', { type: 'button', class: 'link link-danger', text: t('pd_delete'), onclick: async () => {
                if (!confirm(t('pd_delete_q', { name: p.maker + ' ' + p.model }))) return;
                try { refresh(await api.deleteProducts([p.id])); say(t('pd_deleted')); } catch (err) { msg.replaceChildren(errorBox(err)); }
              } }))) : null))))),
        found.length > PD_SHOW ? el('p', { class: 'hint', text: t('pd_more', { n: PD_SHOW }) }) : null)
        : el('p', { class: 'empty', text: list.length ? t('no_match') : t('pd_none') }));
    }

    function editForm(p, opener) {
      const cur = p || { system: sys.value || cfg.scopes[0], category: '', maker: '', model: '', name: '', notes: '', preferred: false };
      const fSys = el('select', { id: 'pf-sys' }, cfg.scopes.map((s) => el('option', { value: s, selected: s === cur.system, text: L.scope(s) })));
      const inputs = {};
      for (const k of ['category', 'maker', 'model', 'name', 'notes']) inputs[k] = el('input', { id: 'pf-' + k, dir: k === 'model' ? 'ltr' : 'auto', value: cur[k] || '', maxlength: { category: 80, maker: 60, model: 120, name: 300, notes: 500 }[k] });
      const pref = el('input', { type: 'checkbox', id: 'pf-pref', checked: !!cur.preferred });
      const fmsg = el('div');
      const save = el('button', { type: 'submit', class: 'btn', text: t('pd_save') });
      formSlot.replaceChildren(el('form', { class: 'pd-form', novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        const product = { id: p ? p.id : '', system: fSys.value, preferred: pref.checked };
        for (const k of Object.keys(inputs)) product[k] = inputs[k].value.trim();
        const c = A.cleanProduct(product);
        if (c.error) {
          const errs = errorBox(new Error(t('e_product', { why: t(c.error) })));
          fmsg.replaceChildren(errs);
          flagFields(e.target, [{ p_system: fSys, p_maker: inputs.maker, p_model: inputs.model }[c.error]], errs);
          return;
        }
        flagFields(e.target, []);
        save.disabled = true;
        try {
          refresh(await api.saveProduct(product));
          say(t('pd_saved'));
          // The keyboard goes to the changed product's Change button, or to the add button that replaced the form.
          // Left to itself it would land on the search box at the top of the page, out of view.
          const row = p ? slot.querySelector('[data-key="pd:' + CSS.escape(p.id) + '"]') : null;
          const to = (row && row.querySelector('button')) || slot.querySelector('.pd-edit button');
          if (to) to.focus();
        } catch (err) { fmsg.replaceChildren(errorBox(err)); save.disabled = false; }
      } },
      el('h2', { text: p ? t('pd_edit_h') : t('pd_add_h') }),
      el('div', { class: 'pd-grid' },
        field('pf-sys', t('pd_col_system'), fSys),
        field('pf-category', t('pd_col_category'), inputs.category),
        field('pf-maker', t('pd_col_maker'), inputs.maker),
        field('pf-model', t('pd_col_model'), inputs.model),
        field('pf-name', t('pd_col_name'), inputs.name),
        field('pf-notes', t('pd_col_notes'), inputs.notes, t('optional'))),
      el('label', { class: 'check pd-pref' }, pref, el('span', { text: t('pd_pref_yes') })),
      el('div', { class: 'send-row' }, save, el('button', { type: 'button', class: 'link', text: t('pd_cancel'), onclick: () => {
        // The keyboard goes back to the Change that opened the form, or to the add button that replaces it.
        formSlot.replaceChildren(addButton());
        (opener && opener.isConnected ? opener : formSlot.querySelector('button')).focus();
      } })),
      fmsg));
      formSlot.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      inputs.maker.focus({ preventScroll: true });
    }
    const addButton = () => el('p', null, el('button', { type: 'button', class: 'btn btn-quiet', text: t('pd_add_h'), onclick: () => editForm(null) }));

    q.addEventListener('input', draw);
    sys.addEventListener('change', draw);
    // The reviewer's batches go above the list while one waits, and below it once all are decided. With none waiting
    // and no cost on the list, no batch can be undone, so they are not asked for.
    const waits = data.canDecidePrices && (data.pricesWaiting > 0 || priced) ? priceWaitBlock(data, reload) : null;
    const top = waits && data.pricesWaiting > 0;
    // replaceChildren would write a part left out as the word null, so those are dropped first.
    slot.replaceChildren(...[
      top ? waits : null,
      el('div', { class: 'filters' },
        el('div', { class: 'filter-q' }, q),
        el('div', { class: 'filter-f' }, el('label', { for: 'pd-sys', text: t('pd_system') }), sys),
        count),
      msg,
      tableSlot,
      data.canEdit ? el('div', { class: 'pd-edit' }, formSlot) : el('p', { class: 'hint pd-editors', text: t('pd_editors') }),
      waits && !top ? waits : null,
      data.canSendPrices ? addPricesBlock(data, reload) : null,
      data.canEdit ? importBlock(list, refresh) : null].filter(Boolean));
    if (data.canEdit) formSlot.replaceChildren(addButton());
    draw();
  }

  function importBlock(current, refresh) {
    // The browser's own file box says "Choose File" in the browser's language and cannot be styled, so it stays in
    // the page for the keyboard and screen readers but out of sight, and the site's button is its label.
    const file = el('input', { type: 'file', id: 'imp-file', accept: '.xlsx,.csv,.txt', class: 'sr-only' });
    const chosen = el('span', { class: 'file-chosen', text: t('file_none') });
    const paste = el('textarea', { id: 'imp-paste', rows: '5', dir: 'ltr', placeholder: 'System\tCategory\tMaker\tModel\tName\tNotes\tPreferred' });
    const preview = el('div');
    const msg = el('div');
    let ready = [];

    async function readFile() {
      msg.replaceChildren();
      preview.replaceChildren();
      const f = file.files[0];
      if (!f) return;
      try {
        const rows = /\.xlsx$/i.test(f.name) ? await readXlsx(f) : parseDelimited(await f.text());
        show(rows);
      } catch (err) {
        msg.replaceChildren(errorBox(new Error(t('pd_bad_file'))));
      }
    }
    file.addEventListener('change', () => {
      const f = file.files[0];
      chosen.textContent = f ? f.name : t('file_none');
      chosen.dir = f ? 'auto' : '';
      readFile();
    });

    function show(rows) {
      rows = rows.filter((r) => r.some((c) => String(c).trim()));
      if (rows.length < 2) { msg.replaceChildren(errorBox(new Error(t('pd_no_rows')))); return; }
      const head = rows[0].map((h) => String(h).trim().toLowerCase());
      const col = {};
      for (const [k, names] of Object.entries(COLS)) col[k] = head.findIndex((h) => names.includes(h));
      const missing = ['system', 'maker', 'model'].filter((k) => col[k] < 0);
      if (missing.length) { msg.replaceChildren(errorBox(new Error(t('pd_missing_cols', { list: listJoin(missing.map((k) => t('pd_col_' + k))) })))); return; }
      const problems = [];
      const odd = [];
      ready = [];
      const seen = new Set();
      rows.slice(1).forEach((r, i) => {
        const raw = { row: r.n || i + 2 };
        for (const k of Object.keys(COLS)) raw[k] = col[k] >= 0 ? String(r[col[k]] == null ? '' : r[col[k]]) : '';
        const c = A.cleanProduct(raw);
        if (c.error) { problems.push({ row: raw.row, why: c.error }); return; }
        const key = (c.product.maker + '|' + c.product.model).toLowerCase();
        if (seen.has(key)) { problems.push({ row: raw.row, why: 'p_twice' }); return; }
        seen.add(key);
        const same = A.repeatedWord(c.product);
        if (same) odd.push({ row: raw.row, text: same });
        ready.push(Object.assign({ row: raw.row }, c.product));
      });
      const mode = el('fieldset', { class: 'radios' }, el('legend', { text: t('pd_mode') }),
        el('label', { class: 'check' }, el('input', { type: 'radio', name: 'imp-mode', value: 'add', checked: true }), el('span', { text: t('pd_mode_add') })),
        el('label', { class: 'check' }, el('input', { type: 'radio', name: 'imp-mode', value: 'replace' }), el('span', { text: t('pd_mode_replace') })));
      const progress = progressBar();
      const go = el('button', { type: 'button', class: 'btn', text: t('pd_import_btn', { n: ready.length }), disabled: !ready.length });
      go.addEventListener('click', async () => {
        const m = mode.querySelector('input:checked').value;
        if (m === 'replace' && !confirm(t('pd_replace_q', { n: current.length, m: ready.length }))) return;
        go.disabled = true;
        try {
          const r = await api.importProducts(ready, m, (a, b) => progress.set(a, b, t('pd_importing', { a, b })));
          progress.done();
          const products = (await api.listProducts()).products;
          // The whole list shows after an import, so a search from before cannot hide the rows just imported.
          productState.q = '';
          productState.sys = '';
          refresh(products);
          const out = document.getElementById('imp-result');
          if (out) {
            // The keyboard goes to the result, which is read out when it gets there.
            const done = el('div', { class: 'ok', tabindex: '-1' },
              el('p', { text: t('pd_imported', { added: r.added, updated: r.updated, skipped: r.skippedCount }) }),
              r.skipped.length ? el('ul', null, r.skipped.slice(0, 20).map((s) => el('li', { text: t('pd_row', { row: s.row, why: t(s.why) }) }))) : null);
            out.replaceChildren(done);
            if (r.warnings && r.warnings.length) out.append(oddList(r.warnings, 'pd_odd_done'));
            done.focus({ preventScroll: true });
            done.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest' });
          }
        } catch (err) {
          progress.done();
          msg.replaceChildren(errorBox(err));
          go.disabled = false;
        }
      });
      preview.replaceChildren(el('div', { class: 'imp-preview' },
        el('p', { class: 'imp-sum', text: t('pd_preview', { n: rows.length - 1, ok: ready.length, bad: problems.length }) }),
        problems.length ? el('ul', { class: 'problems' },
          problems.slice(0, 10).map((p) => el('li', { text: t('pd_row', { row: p.row, why: t(p.why) }) })),
          problems.length > 10 ? el('li', { text: t('pd_more_problems', { n: problems.length - 10 }) }) : null) : null,
        odd.length ? oddList(odd, 'pd_odd') : null,
        ready.length ? el('div', { class: 'boq-wrap imp-table' }, el('table', { class: 'boq' },
          el('thead', null, el('tr', null, ['pd_col_system', 'pd_col_category', 'pd_col_maker', 'pd_col_model', 'pd_col_name', 'pd_col_pref'].map((h) => el('th', { scope: 'col', text: t(h) })))),
          el('tbody', null, ready.slice(0, 8).map((p) => el('tr', null,
            el('td', { text: L.scope(p.system) }), el('td', { dir: 'auto', text: p.category }), el('td', { dir: 'auto', text: p.maker }),
            el('td', { dir: 'ltr', text: p.model }), el('td', { dir: 'auto', text: p.name }), el('td', { text: p.preferred ? t('pd_pref_yes') : '' })))))) : null,
        mode,
        el('div', { class: 'send-row' }, go, progress.node)));
    }

    // Rows whose name is one word repeated, such as "WAP WAP WAP". They go in, but someone should fix them.
    function oddList(rows, key) {
      return el('div', { class: 'warn', role: 'status' },
        el('p', { text: t(key, { n: rows.length }) }),
        el('ul', null, rows.slice(0, 10).map((w) => el('li', null, tn('pd_row', { row: w.row, why: el('span', null, t('p_repeated'), ': ', ltr(w.text)) }))),
          rows.length > 10 ? el('li', { text: t('pd_more_problems', { n: rows.length - 10 }) }) : null));
    }

    function template() {
      const lines = [
        ['System', 'Category', 'Maker', 'Model', 'Name', 'Notes', 'Preferred'],
        ['CCTV', 'IP CAMERA', 'Example maker', 'EX-1234', 'Fixed dome camera, 4 MP', '', 'yes'],
        ['AV', 'Speaker', 'Example maker', 'EX-C6', 'Ceiling speaker, 6.5 inch', '', '']
      ];
      const csv = lines.map((r) => r.map((c) => (/[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(',')).join('\r\n');
      saveBlob(new Blob(['﻿' + csv], { type: 'text/csv' }), 'Product list template.csv');
    }

    return el('section', { class: 'block import', 'aria-labelledby': 'imp-h' },
      el('h2', { id: 'imp-h', text: t('pd_import_h') }),
      el('ol', { class: 'import-steps' }, L.get('pd_import_steps').map((s) => el('li', { text: s }))),
      el('p', { class: 'hint' }, t('pd_systems_are'), ' ', el('span', { dir: 'ltr', text: cfg.scopes.join(', ') })),
      el('p', null, el('button', { type: 'button', class: 'btn btn-quiet', text: t('pd_template'), onclick: template })),
      el('div', { class: 'imp-grid' },
        field('imp-file', t('pd_file'), el('div', { class: 'file-pick' },
          file, el('label', { class: 'btn btn-quiet file-btn', for: 'imp-file', text: t('file_choose') }), chosen)),
        el('div', { class: 'field' },
          el('label', { for: 'imp-paste', text: t('pd_paste') }), paste,
          el('p', null, el('button', { type: 'button', class: 'btn btn-quiet btn-small', text: t('pd_read'), onclick: () => { msg.replaceChildren(); show(parseDelimited(paste.value)); } })))),
      msg, preview,
      el('div', { id: 'imp-result' }));
  }

  // ---------- unit costs from recent BOQs ----------

  const PRICE_FILES = 20;
  const PRICE_FILE_BYTES = 10 * 1024 * 1024;
  const PRICE_LINES = 2000;
  const PRICE_CURRENCIES = ['SAR', 'USD', 'EUR', 'GBP', 'AED'];
  // A product's key for its unit cost, as the backend's productKey_ makes it.
  const priceKeyOf = (p) => (p.maker + '|' + p.model).toLowerCase().replace(/\s+/g, ' ');
  // A cost with its currency, in Western digits in both languages: SAR 1,061.42.
  const money = (cost, currency) => (currency ? currency + ' ' : '') + Number(cost).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  // The change from the current cost as a whole percentage. Only costs in the same currency are compared.
  const changeOf = (cost, now) => (now && now.cost > 0 ? Math.round((cost / now.cost - 1) * 100) : null);
  // How old a quote date is: days under a month, then whole months, then whole years.
  function ageOf(ymd) {
    const now = today();
    const days = Math.round((Date.parse(now + 'T12:00:00') - Date.parse(ymd + 'T12:00:00')) / DAY);
    if (!(days > 0)) return t('uc_age_new');
    const [y, m, d] = ymd.split('-').map(Number);
    const [ty, tm, td] = now.split('-').map(Number);
    const months = (ty - y) * 12 + (tm - m) - (td < d ? 1 : 0);
    if (months < 1) return L.count('ageDays', days);
    if (months < 12) return L.count('ageMonths', months);
    return L.count('ageYears', Math.floor(months / 12));
  }
  // A product's current unit cost on the list: SAR 530.71, 27 Sep 2026, 3 months old, and the quote it came from.
  const priceCell = (x) => [
    el('span', null, tn('uc_cell', { cost: ltr(money(x.cost, x.currency)), date: fmtDay(x.date), age: ageOf(x.date) })),
    x.ref ? el('span', { class: 'sub' }, tn('uc_ref', { ref: x.ref })) : null];
  // What a line is flagged for, in words: a change of more than 30%, the same product more than once in a batch, a
  // quote older than the current cost, a match that is not exact, a product no longer on the list, and a cost in one
  // of Excel's own currency formats, whose currency came from the header or the sender.
  function flagText(flags, pct) {
    const words = [];
    if (flags.includes('change')) words.push(t('uc_f_change', { pct: Math.abs(pct) }));
    if (flags.includes('twice')) words.push(t('uc_f_twice'));
    if (flags.includes('older')) words.push(t('uc_f_older'));
    if (flags.includes('partial')) words.push(t('uc_f_partial'));
    if (flags.includes('gone')) words.push(t('uc_f_gone'));
    if (flags.includes('header')) words.push(t('uc_f_header'));
    if (flags.includes('chosen')) words.push(t('uc_f_chosen'));
    return words.length ? el('span', { class: 'uc-flags', text: listJoin(words) }) : null;
  }
  const changeCell = (pct) => (pct == null ? null : ltr((pct > 0 ? '+' : '') + pct + '%'));
  // A message that outlasts the page being drawn again after a send or a decision: { add } or { wait }.
  let priceNote = null;
  function noteBox(text, cls) {
    const box = el('div', { class: cls, tabindex: '-1', role: cls === 'ok' ? 'status' : 'alert' }, el('p', { text }));
    setTimeout(() => {
      if (!box.isConnected) return;
      box.focus({ preventScroll: true });
      box.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest' });
    }, 0);
    return box;
  }
  const priceError = (why, more) => Object.assign(new Error('e_prices'), { key: 'e_prices', params: Object.assign({ why }, more) });
  // Where a line is in its file: the file, and its sheet and row when known.
  const whereIn = (file, sheet, row) => (sheet && row ? tn('uc_where', { file, sheet, row }) : [ltr(file)]);

  // "Add recent BOQs": the files are read in this browser, each priced line is matched to a product of the list, and
  // only the matched lines go to the backend, as a batch that waits for a reviewer.
  function addPricesBlock(data, reload) {
    const input = el('input', { type: 'file', id: 'uc-files', accept: '.xlsx', multiple: true, class: 'sr-only' });
    const chosen = el('span', { class: 'file-chosen', text: t('file_none') });
    const msg = el('div');
    const preview = el('div');
    const done = el('div');
    if (priceNote && priceNote.add) { done.append(noteBox(priceNote.add, 'ok')); priceNote = null; }
    let reading = 0;
    input.addEventListener('change', async () => {
      const files = [...input.files];
      chosen.textContent = files.length === 1 ? files[0].name : files.length ? t('uc_chosen', { n: files.length }) : t('file_none');
      chosen.dir = files.length === 1 ? 'auto' : '';
      msg.replaceChildren();
      preview.replaceChildren();
      done.replaceChildren();
      if (!files.length) return;
      if (files.length > PRICE_FILES) { msg.replaceChildren(errorBox(new Error(t('uc_too_many_files')))); return; }
      const mine = ++reading;
      const status = el('p', { class: 'muted', role: 'status' });
      preview.replaceChildren(status);
      const read = [];
      const unread = [];
      for (const f of files) {
        if (!/\.xlsx$/i.test(f.name)) { unread.push(tn('uc_not_xlsx', { file: f.name })); continue; }
        if (f.size > PRICE_FILE_BYTES) { unread.push(tn('uc_big_file', { file: f.name })); continue; }
        status.replaceChildren(...tn('uc_reading', { name: f.name }));
        try {
          const sheets = await readXlsxSheets(f, 0, true);
          read.push({ name: f.name, got: window.TakeoffPrices.readPriceSheets(sheets, f.name), hidden: sheets.hidden });
        } catch (err) { unread.push(tn('uc_bad_file', { file: f.name })); }
        if (mine !== reading) return;
      }
      if (mine === reading && input.isConnected) show(read, unread);
    });

    function show(read, unread) {
      const products = new Map(data.products.map((p) => [priceKeyOf(p), p]));
      const all = [];
      read.forEach((r, fi) => r.got.lines.forEach((l) => all.push(Object.assign({}, l, { fi }))));
      const lines = window.TakeoffPrices.matchLines(all, data.products);
      const one = lines.filter((l) => l.match === 'one');
      const many = lines.filter((l) => l.match === 'many');
      const none = lines.filter((l) => l.match === 'none');
      const label = (key) => { const p = products.get(key); return p ? p.maker + ' ' + p.model : key; };
      // Each file whose lines may go and that gave no currency or no date asks for it here.
      const curOf = [];
      const dateOf = [];
      const asks = [];
      read.forEach((r, fi) => {
        const mine = lines.filter((l) => l.fi === fi && l.match !== 'none');
        if (!mine.length) return;
        // The file names no currency for these lines, so the sender picks one: none is picked for them.
        if (mine.some((l) => !l.currency)) {
          curOf[fi] = el('select', { id: 'uc-cur-' + fi, class: 'uc-cur' }, el('option', { value: '', text: t('uc_cur_pick') }), PRICE_CURRENCIES.map((c) => el('option', { value: c, text: c })));
          curOf[fi].addEventListener('change', drawLines);
          asks.push(el('div', { class: 'field' }, el('label', { for: 'uc-cur-' + fi }, tn('uc_cur', { file: r.name })), curOf[fi]));
        }
        if (!r.got.date) {
          dateOf[fi] = el('input', { type: 'date', id: 'uc-date-' + fi, class: 'uc-date', min: '2000-01-01', max: addDays(today(), 1) });
          dateOf[fi].addEventListener('change', drawLines);
          asks.push(el('div', { class: 'field' }, el('label', { for: 'uc-date-' + fi }, tn('uc_date', { file: r.name })), dateOf[fi],
            r.got.dateFormula ? el('p', { class: 'hint' }, tn('uc_date_formula', { file: r.name })) : null));
        }
      });
      const currency = (l) => l.currency || (curOf[l.fi] ? curOf[l.fi].value : '');
      const dateFor = (l) => read[l.fi].got.date || (dateOf[l.fi] ? dateOf[l.fi].value : '');
      const picks = many.map((l, i) => el('select', { id: 'uc-pick-' + i, class: 'uc-pick' },
        el('option', { value: '', text: t('uc_leave_out') }), l.candidates.map((k) => el('option', { value: k, text: label(k) }))));
      picks.forEach((x) => x.addEventListener('change', drawLines));
      // The lines that go: every matched one, and each line with more than one product once one is picked.
      const going = () => one.map((l) => Object.assign({}, l, { pick: l.key }))
        .concat(many.map((l, i) => Object.assign({}, l, { pick: picks[i].value })).filter((l) => l.pick));

      const refOf = (r) => (r.got.ref || r.name.replace(/\.xlsx$/i, '')).slice(0, 80);
      const table = el('tbody');
      const send = el('button', { type: 'button', class: 'btn' });
      function drawLines() {
        const out = going();
        const times = {};
        out.forEach((l) => { times[l.pick] = (times[l.pick] || 0) + 1; });
        table.replaceChildren(...one.map((l) => {
          const now = (products.get(l.key) || {}).price || null;
          const cur = currency(l);
          const day = dateFor(l);
          const pct = now && now.currency === cur ? changeOf(l.cost, now) : null;
          const flags = [];
          if (pct != null && Math.abs(l.cost / now.cost - 1) > 0.3) flags.push('change');
          if (times[l.key] > 1) flags.push('twice');
          if (now && day && day < now.date) flags.push('older');
          if (!l.exact) flags.push('partial');
          if (l.curFrom === 'header') flags.push('header');
          if (l.curFrom === 'sender') flags.push('chosen');
          return el('tr', null,
            el('td', { 'data-label': t('uc_col_part'), class: 'uc-part' }, ltr(l.part)),
            el('td', { 'data-label': t('uc_col_product') }, el('bdi', { text: label(l.key) })),
            el('td', { 'data-label': t('uc_col_now'), class: 'num' }, now ? ltr(money(now.cost, now.currency)) : t('uc_no_price')),
            el('td', { 'data-label': t('uc_col_new'), class: 'num' }, ltr(money(l.cost, cur))),
            el('td', { 'data-label': t('uc_col_change'), class: 'num' }, changeCell(pct)),
            el('td', { 'data-label': t('uc_col_date') }, day ? fmtDay(day) : null),
            el('td', { 'data-label': t('uc_col_ref') }, el('bdi', { text: refOf(read[l.fi]) })),
            el('td', { 'data-label': t('uc_col_flags') }, flagText(flags, pct)));
        }));
        send.textContent = out.length === 1 ? t('uc_send_one') : t('uc_send', { n: out.length });
        send.disabled = !out.length;
      }

      const sendMsg = el('div');
      send.addEventListener('click', async () => {
        flagFields(preview, []);
        sendMsg.replaceChildren();
        const out = going();
        if (out.length > PRICE_LINES) { sendMsg.replaceChildren(errorBox(new Error(t('uc_too_many_lines')))); return; }
        // Send waits for the currency and the quote date of each file whose lines go, when the file gives none.
        for (const fi of [...new Set(out.map((l) => l.fi))]) {
          if (curOf[fi] && !curOf[fi].value && out.some((l) => l.fi === fi && !l.currency)) {
            const box = errorBox(new Error(t('uc_cur_need', { file: read[fi].name })));
            sendMsg.replaceChildren(box);
            flagFields(preview, [curOf[fi]], box);
            return;
          }
          if (read[fi].got.date) continue;
          const v = dateOf[fi].value;
          const bad = !v ? 'uc_date_need' : !(/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '2000-01-01' && v <= addDays(today(), 1)) ? 'uc_date_bad' : '';
          if (bad) {
            const box = errorBox(new Error(t(bad, { file: read[fi].name })));
            sendMsg.replaceChildren(box);
            flagFields(preview, [dateOf[fi]], box);
            return;
          }
        }
        const sent = out.map((l) => ({ key: l.pick, cost: l.cost, currency: currency(l), date: dateFor(l), ref: refOf(read[l.fi]), file: read[l.fi].name, text: l.text,
          part: l.part, sheet: l.sheet, row: l.row, curFrom: l.curFrom || '' }));
        const files = [...new Set(out.map((l) => read[l.fi].name))];
        send.disabled = true;
        try {
          const r = await api.sendPrices(files, sent);
          priceNote = { add: r.lines === 1 ? t('uc_sent_one') : t('uc_sent', { n: r.lines }) };
          priceBatches = null;
          await reload();
        } catch (err) {
          send.disabled = false;
          const at = err && err.key === 'e_prices' && err.params && typeof err.params.line === 'number' ? out[err.params.line] : null;
          sendMsg.replaceChildren(el('div', { class: 'error', role: 'alert' }, el('p', { text: errText(err) }),
            at ? el('p', null, tn('uc_line_at', { file: read[at.fi].name, sheet: at.sheet, row: at.row })) : null));
        }
      });

      const noCost = [];
      read.forEach((r) => {
        if (r.got.problem === 'no_cost_column') noCost.push(el('li', null, ltr(r.name)));
        else r.got.noCost.forEach((sh) => noCost.push(el('li', null, tn('uc_sheet_in', { sheet: sh, file: r.name }))));
      });
      const where = (l) => tn('uc_where', { file: read[l.fi].name, sheet: l.sheet, row: l.row });
      // Lines whose cost names another currency than its column, and hidden sheets, none of them read.
      const refused = [];
      read.forEach((r) => (r.got.refused || []).forEach((x) => refused.push(el('li', null, tn('uc_where', { file: r.name, sheet: x.sheet, row: x.row })))));
      const hidden = read.filter((r) => r.hidden && r.hidden.length).map((r) => el('li', null, tn('uc_hidden', { file: r.name, n: r.hidden.length, names: el('span', null, listNodes(r.hidden)) })));
      drawLines();
      preview.replaceChildren(el('div', { class: 'uc-preview' },
        el('p', { class: 'imp-sum', text: t('uc_sum', { lines: all.length, one: one.length, many: many.length, none: none.length }) }),
        unread.length ? el('div', { class: 'warn', role: 'status' }, el('ul', null, unread.map((x) => el('li', null, x)))) : null,
        hidden.length ? el('div', { class: 'uc-hidden' }, el('ul', null, hidden)) : null,
        refused.length ? el('div', { class: 'warn uc-refused', role: 'status' }, el('p', { text: t('uc_refused_h', { n: refused.length }) }),
          el('ul', null, refused.slice(0, 50), refused.length > 50 ? el('li', { text: t('pd_more_problems', { n: refused.length - 50 }) }) : null)) : null,
        one.length ? el('div', null,
          el('h3', { text: t('uc_matched_h') }),
          el('div', { class: 'table-scroll' }, el('table', { class: 'register uc-lines' },
            el('thead', null, el('tr', null, ['uc_col_part', 'uc_col_product', 'uc_col_now', 'uc_col_new', 'uc_col_change', 'uc_col_date', 'uc_col_ref', 'uc_col_flags'].map((h) => el('th', { scope: 'col', text: t(h) })))),
            table))) : null,
        many.length ? el('div', { class: 'uc-many' },
          el('h3', { text: t('uc_many_h') }),
          el('p', { class: 'hint', text: t('uc_many_hint') }),
          el('ul', { class: 'uc-picks' }, many.map((l, i) => el('li', null,
            el('div', { class: 'field' }, el('label', { for: 'uc-pick-' + i }, tn('uc_pick_for', { part: ltr(l.part) })), picks[i],
              el('p', { class: 'hint' }, ltr(money(l.cost, currency(l))), L.lang === 'ar' ? '، ' : ', ', where(l), l.exact ? null : [L.lang === 'ar' ? '، ' : ', ', t('uc_f_partial')])))))) : null,
        asks.length ? el('div', { class: 'uc-asks' }, asks) : null,
        none.length ? el('details', { class: 'uc-none' },
          el('summary', { text: t('uc_none_h', { n: none.length }) }),
          el('p', { class: 'hint', text: t('uc_none_hint') }),
          el('ul', null, none.slice(0, 50).map((l) => el('li', null, ltr(l.part), el('span', { class: 'sub' }, where(l)))),
            none.length > 50 ? el('li', { text: t('pd_more_problems', { n: none.length - 50 }) }) : null)) : null,
        noCost.length ? el('div', { class: 'uc-nocost' }, el('p', { text: t('uc_nocost_h') }), el('ul', null, noCost)) : null,
        one.length || many.length ? el('div', { class: 'send-row' }, send) : el('p', { class: 'empty', text: t('uc_nothing') }),
        sendMsg));
    }

    return el('section', { class: 'block uc-add', 'aria-labelledby': 'uc-h' },
      el('h2', { id: 'uc-h', text: t('uc_add_h') }),
      el('p', { class: 'lede', text: t('uc_add_intro') }),
      field('uc-files', t('uc_file'), el('div', { class: 'file-pick' },
        input, el('label', { class: 'btn btn-quiet file-btn', for: 'uc-files', text: t('uc_choose') }), chosen)),
      done, msg, preview);
  }

  // A reviewer's batches of unit costs: each that waits, with its lines ticked to keep, Approve and Reject; then the
  // last ones decided, an approved one with Undo. Each button asks once more before it changes anything.
  function priceWaitBlock(data, reload) {
    const head = el('h2', { id: 'uc-wait-h', tabindex: '-1', text: data.pricesWaiting ? t('uc_wait_h', { n: data.pricesWaiting }) : t('uc_updates_h') });
    const body = el('div', null, el('p', { class: 'muted', text: t('uc_loading') }));
    const box = el('section', { class: 'block uc-wait', 'aria-labelledby': 'uc-wait-h', hidden: !data.pricesWaiting }, head, body);
    const note = priceNote && priceNote.wait ? priceNote.wait : null;
    if (note) priceNote = null;
    const got = priceBatches ? Promise.resolve(priceBatches) : api.listPriceBatches().then((r) => { priceBatches = r.batches; return r.batches; });
    got.then((batches) => {
      if (!batches.length) { box.remove(); return; }
      box.hidden = false;
      body.replaceChildren(...[note ? noteBox(note.text, note.cls) : null].concat(batches.map(batchNode)).filter(Boolean));
    }, (err) => { box.hidden = false; body.replaceChildren(errorBox(err)); });

    const who = (email) => ltr(email);
    // A decision or an undo refused because the batch changed meanwhile: the batches are read again, and say so.
    // said gives the message from the reply.
    async function act(run, said) {
      try {
        const r = await run();
        priceNote = { wait: { text: said(r || {}), cls: 'ok' } };
      } catch (err) {
        if (err && (err.key === 'e_state' || err.key === 'e_not_found')) priceNote = { wait: { text: t('uc_state'), cls: 'warn' } };
        else return err;
      }
      priceBatches = null;
      await reload();
      return null;
    }

    const heads = (pending) => (pending ? ['uc_col_keep'] : []).concat(['uc_col_file', 'uc_col_product', 'uc_col_now', 'uc_col_new', 'uc_col_change', 'uc_col_date', 'uc_col_ref', 'uc_col_flags']);
    // One line of a batch: beside the product it was matched to, the part or text as the file has it, with the file,
    // sheet and row, so a wrong match shows.
    function lineRow(b, l, tick) {
      const pending = b.status === 'pending';
      const pct = l.current && l.current.currency === l.currency ? changeOf(l.cost, l.current) : null;
      const left = !pending && b.status !== 'rejected' && !l.kept;
      return el('tr', { class: left ? 'uc-left' : null },
        pending ? el('td', { 'data-label': t('uc_col_keep'), class: 'uc-tick' }, tick) : null,
        el('td', { 'data-label': t('uc_col_file'), class: 'uc-part' }, ltr(l.part || l.text), el('span', { class: 'sub' }, whereIn(l.file, l.sheet, l.row))),
        el('td', { 'data-label': t('uc_col_product') }, el('span', { class: 'pd-model' }, ltr(l.model)), el('span', { class: 'sub' }, el('bdi', { text: l.maker }))),
        el('td', { 'data-label': t('uc_col_now'), class: 'num' }, l.current ? [ltr(money(l.current.cost, l.current.currency)), el('span', { class: 'sub', text: fmtDay(l.current.date) })] : t('uc_no_price')),
        el('td', { 'data-label': t('uc_col_new'), class: 'num' }, ltr(money(l.cost, l.currency))),
        el('td', { 'data-label': t('uc_col_change'), class: 'num' }, changeCell(pct)),
        el('td', { 'data-label': t('uc_col_date') }, fmtDay(l.date)),
        el('td', { 'data-label': t('uc_col_ref') }, el('bdi', { text: l.ref })),
        el('td', { 'data-label': t('uc_col_flags') }, left ? el('span', { class: 'muted', text: t('uc_left_out') }) : pending ? flagText(l.flags, pct) : null));
    }
    const tableOf = (b, rows) => el('div', { class: 'table-scroll' }, el('table', { class: 'register uc-review' },
      el('thead', null, el('tr', null, heads(b.status === 'pending').map((h) => el('th', { scope: 'col', text: t(h) })))),
      el('tbody', null, rows)));

    function batchNode(b) {
      const pending = b.status === 'pending';
      const bmsg = el('div');
      const sent = el('p', { class: 'uc-by' }, tn('uc_batch_by', { who: who(b.sentBy), when: fmtDate(b.sentOn) }),
        b.files && b.files.length ? el('span', { class: 'sub' }, tn('uc_batch_files', { files: el('span', null, listNodes(b.files)) })) : null);
      if (pending) {
        // The backend ticks one line of each product to start with, never a near match or a product gone from the
        // list, so the lines ticked to start with are never refused.
        const keep = new Map();
        const rows = b.lines.map((l) => {
          const tick = el('input', { type: 'checkbox', class: 'uc-keep', checked: !!l.tick, 'aria-label': t('uc_keep_line', { n: l.n }) });
          keep.set(l.n, { box: tick, key: l.key, gone: l.flags.includes('gone') });
          return lineRow(b, l, tick);
        });
        const buttons = [];
        const decide = async (decision) => {
          bmsg.replaceChildren();
          const ticked = [...keep].filter(([, x]) => x.box.checked);
          if (decision === 'approve') {
            const byKey = new Map();
            ticked.forEach(([n, x]) => byKey.set(x.key, (byKey.get(x.key) || []).concat(n)));
            const twice = [...byKey.values()].filter((ns) => ns.length > 1).flat().sort((a, c) => a - c);
            const err = !ticked.length ? priceError('p_none') : twice.length ? priceError('p_twice', { lines: twice })
              : ticked.every(([, x]) => x.gone) ? priceError('p_gone', { lines: ticked.map(([n]) => n) }) : null;
            if (err) { bmsg.replaceChildren(errorBox(err)); return; }
            if (!confirm(t('uc_approve_q', { n: ticked.length }))) return;
          } else if (!confirm(t('uc_reject_q'))) return;
          buttons.forEach((x) => { x.disabled = true; });
          const err = await act(() => api.decidePrices(b.id, decision, decision === 'approve' ? ticked.map(([n]) => n) : []),
            (r) => (decision !== 'approve' ? t('uc_rejected_say') : r.gone ? t('uc_approved_gone', { n: r.gone }) : t('uc_approved_say')));
          if (err) { buttons.forEach((x) => { x.disabled = false; }); bmsg.replaceChildren(errorBox(err)); }
        };
        buttons.push(el('button', { type: 'button', class: 'btn', text: t('uc_approve'), onclick: () => decide('approve') }),
          el('button', { type: 'button', class: 'btn btn-quiet', text: t('uc_reject'), onclick: () => decide('reject') }));
        return el('div', { class: 'uc-batch', 'data-batch': b.id }, sent, el('p', { class: 'hint', text: t('uc_keep_hint') }), tableOf(b, rows),
          el('div', { class: 'send-row' }, buttons), bmsg);
      }
      const state = tn('uc_st_' + b.status, { who: who(b.decidedBy), when: fmtDate(b.decidedOn) });
      const undo = b.status === 'approved' ? el('button', { type: 'button', class: 'btn btn-quiet btn-small', text: t('uc_undo'), onclick: async (e) => {
        bmsg.replaceChildren();
        if (!confirm(t('uc_undo_q'))) return;
        e.currentTarget.disabled = true;
        const btn = e.currentTarget;
        const err = await act(() => api.undoPrices(b.id), () => t('uc_undone_say'));
        if (err) { btn.disabled = false; bmsg.replaceChildren(errorBox(err)); }
      } }) : null;
      // A decided batch's lines are read when its list is opened; a rejected batch's are removed after 30 days.
      const lines = el('div', null, el('p', { class: 'muted', text: t(b.removed ? 'uc_lines_removed' : 'uc_loading') }));
      const details = el('details', null, el('summary', { text: t('uc_lines_h', { n: b.count }) }), lines);
      let asked = false;
      details.addEventListener('toggle', () => {
        if (!details.open || asked || b.removed) return;
        asked = true;
        api.getPriceBatch(b.id).then((one) => lines.replaceChildren(tableOf(one, one.lines.map((l) => lineRow(one, l, null)))),
          (err) => { asked = false; lines.replaceChildren(errorBox(err)); });
      });
      return el('div', { class: 'uc-batch uc-decided', 'data-batch': b.id },
        el('p', { class: 'uc-state' }, state, b.status !== 'rejected' ? [' ', el('span', { class: 'muted', text: '(' + t('uc_kept', { n: b.kept, m: b.count }) + ')' })] : null),
        sent, details,
        undo ? el('div', { class: 'send-row' }, undo) : null, bmsg);
    }
    return box;
  }

  // Rows from CSV, or from cells copied out of Excel (tab separated).
  function parseDelimited(text) {
    text = String(text || '').replace(/^﻿/, '');
    const firstLine = text.split(/\r?\n/)[0] || '';
    const counts = { '\t': (firstLine.match(/\t/g) || []).length, ',': (firstLine.match(/,/g) || []).length, ';': (firstLine.match(/;/g) || []).length };
    const sep = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"' && cell === '') quoted = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); row.n = rows.length + 1; rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); row.n = rows.length + 1; rows.push(row); }
    return rows;
  }

  // Reads the first sheet of an .xlsx file in the browser, for the product import.
  async function readXlsx(file) {
    const sheets = await readXlsxSheets(file, 1);
    if (!sheets.length) throw new Error('no sheet');
    return sheets[0].rows;
  }

  // Reads the sheets of an .xlsx file in the browser, in the workbook's order, as [{ name, rows }]: every sheet, or
  // the first few (most). With skipHidden, hidden and very hidden sheets are left out and named in the list's
  // hidden. Each row also carries the number formats of its formatted cells (fmt) and the cells that hold a formula
  // (f), by column. Nothing is uploaded to read it.
  async function readXlsxSheets(file, most, skipHidden) {
    if (typeof DecompressionStream === 'undefined') throw new Error('no zip reader');
    const buf = new Uint8Array(await file.arrayBuffer());
    const view = new DataView(buf.buffer);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('not a zip');
    const entries = {};
    let p = view.getUint32(eocd + 16, true);
    const n = view.getUint16(eocd + 10, true);
    const dec = new TextDecoder();
    for (let k = 0; k < n; k++) {
      if (view.getUint32(p, true) !== 0x02014b50) break;
      const method = view.getUint16(p + 10, true);
      const csize = view.getUint32(p + 20, true);
      const nameLen = view.getUint16(p + 28, true);
      const extraLen = view.getUint16(p + 30, true);
      const commentLen = view.getUint16(p + 32, true);
      const local = view.getUint32(p + 42, true);
      const name = dec.decode(buf.subarray(p + 46, p + 46 + nameLen));
      entries[name] = { method, csize, local };
      p += 46 + nameLen + extraLen + commentLen;
    }
    async function text(name) {
      const e = entries[name];
      if (!e) return null;
      const start = e.local + 30 + view.getUint16(e.local + 26, true) + view.getUint16(e.local + 28, true);
      const data = buf.subarray(start, start + e.csize);
      if (e.method === 0) return dec.decode(data);
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(stream).text();
    }
    const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
    const wb = xml(await text('xl/workbook.xml'));
    const targets = {};
    const rels = await text('xl/_rels/workbook.xml.rels');
    if (rels) for (const r of xml(rels).getElementsByTagName('Relationship')) targets[r.getAttribute('Id')] = r.getAttribute('Target');
    // Each cell style's number format, by the style's place in cellXfs: { code } or { local }. Excel's own currency
    // formats, 5 to 8, 42 and 44, show the currency of the computer that opens the file, whatever text the file
    // keeps for them, so they are only marked local.
    const formats = [];
    const st = await text('xl/styles.xml');
    if (st) {
      const doc = xml(st);
      const codes = {};
      for (const f of doc.getElementsByTagName('numFmt')) codes[f.getAttribute('numFmtId')] = f.getAttribute('formatCode') || '';
      const xfs = doc.getElementsByTagName('cellXfs')[0];
      if (xfs) {
        for (const x of xfs.getElementsByTagName('xf')) {
          const id = x.getAttribute('numFmtId') || '0';
          formats.push(LOCAL_CURRENCY_FORMATS.includes(Number(id)) ? { local: true } : { code: codes[id] || '' });
        }
      }
    }
    const shared = [];
    const ss = await text('xl/sharedStrings.xml');
    if (ss) for (const si of xml(ss).getElementsByTagName('si')) shared.push([...si.getElementsByTagName('t')].map((x) => x.textContent).join(''));
    const colIndex = (ref) => {
      const letters = ref.replace(/\d+/g, '');
      let c = 0;
      for (const ch of letters) c = c * 26 + (ch.charCodeAt(0) - 64);
      return c - 1;
    };
    const out = [];
    out.hidden = [];
    const all = [...wb.getElementsByTagName('sheet')];
    const list = [];
    all.forEach((sh, i) => {
      if (skipHidden && /^(hidden|veryHidden)$/.test(sh.getAttribute('state') || '')) out.hidden.push(sh.getAttribute('name') || '');
      else list.push({ sh, i });
    });
    for (const { sh, i } of list.slice(0, most || undefined)) {
      const rid = sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const target = targets[rid] || 'worksheets/sheet' + (i + 1) + '.xml';
      const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
      out.push({ name: sh.getAttribute('name') || '', rows: rowsOf(xml(await text(path)), shared, colIndex, formats) });
    }
    return out;
  }
  // Excel's own currency formats, by number format id. 41 and 43 (Comma Style) are accounting formats with no
  // currency sign, so they are read as plain numbers.
  const LOCAL_CURRENCY_FORMATS = [5, 6, 7, 8, 42, 44];
  // The rows of one sheet: every cell as text, and each row with its own number in the sheet as n, the number
  // formats of its formatted cells as fmt, its cells in one of Excel's own currency formats as localCur and its
  // formula cells as f, each by column.
  function rowsOf(sheet, shared, colIndex, formats) {
    const rows = [];
    for (const r of sheet.getElementsByTagName('row')) {
      const out = [];
      let fmt = null;
      let localCur = null;
      let f = null;
      for (const c of r.getElementsByTagName('c')) {
        const type = c.getAttribute('t');
        const v = c.getElementsByTagName('v')[0];
        let value = '';
        if (type === 's') value = shared[Number(v && v.textContent)] || '';
        else if (type === 'inlineStr') value = [...c.getElementsByTagName('t')].map((x) => x.textContent).join('');
        else value = v ? v.textContent : '';
        const col = colIndex(c.getAttribute('r') || '');
        out[col] = value;
        const form = formats && formats[Number(c.getAttribute('s') || 0)];
        if (form && form.local) (localCur || (localCur = {}))[col] = true;
        else if (form && form.code && form.code !== 'General') (fmt || (fmt = {}))[col] = form.code;
        if (c.getElementsByTagName('f').length) (f || (f = {}))[col] = true;
      }
      const row = Array.from(out, (x) => (x == null ? '' : x));
      if (fmt) row.fmt = fmt;
      if (localCur) row.localCur = localCur;
      if (f) row.f = f;
      // The sheet's own row number, so problems name the row staff see in Excel even after skipped rows.
      row.n = Number(r.getAttribute('r')) || rows.length + 1;
      rows.push(row);
    }
    return rows;
  }

  // ---------- reviewer queue ----------

  async function renderCheck() {
    if (!user.reviewer) { location.replace('#/'); return; }
    setTitle(t('check_title'));
    const live = stillHere();
    const slot = el('div', null, el('p', { class: 'muted', text: t('loading') }));
    mount(shell('check', el('section', { class: 'block', 'aria-labelledby': 'c-h' },
      el('h1', { id: 'c-h', text: t('check_title') }),
      el('p', { class: 'hint lede-hint', text: t('check_hint') }), slot)));
    const show = (all) => {
      noteOwn(all);
      const jobs = all.filter((j) => j.status === 'checking');
      slot.replaceChildren(jobs.length ? jobTable(jobs) : el('p', { class: 'empty', text: t('check_none') }));
    };
    try {
      const all = await keptRead('listJobs', [], live, show);
      if (live()) show(all);
    } catch (err) { if (live()) slot.replaceChildren(errorBox(err)); }
  }

  // ---------- records ----------

  // ---------- people (approvers only) ----------

  const PP_TONE = { pending: 'ask', approved: 'done', admin: 'done', none: 'wait', blocked: 'closed', outside: 'wait' };

  async function renderPeople() {
    setTitle(t('pp_title'));
    const live = stillHere();
    const slot = el('div', null, el('p', { class: 'muted', text: t('loading') }));
    const f = el('select', { id: 'pp-f' }, ['pending', 'all'].map((k) => el('option', { value: k, selected: peopleState.f === k, text: t('pp_f_' + k) })));
    const count = el('p', { class: 'count', 'aria-live': 'polite' });
    const msg = el('div');
    mount(shell('people',
      el('section', { 'aria-labelledby': 'pp-h' },
        el('h1', { id: 'pp-h', text: t('pp_title') }),
        el('p', { class: 'lede', text: t(user.level >= 5 ? 'pp_intro_top' : 'pp_intro') }),
        el('div', { class: 'filters' }, el('div', { class: 'filter-f' }, el('label', { for: 'pp-f', text: t('pp_show') }), f), count),
        msg, slot)));
    let rows;
    try { rows = await api.listPeople(); } catch (err) { if (live()) slot.replaceChildren(errorBox(err)); return; }
    if (!live()) return;

    function draw() {
      peopleState.f = f.value;
      const list = f.value === 'all' ? rows : rows.filter((r) => r.pending && !r.blocked);
      count.textContent = t('pp_count', { n: list.length, total: rows.length });
      if (!list.length) { slot.replaceChildren(el('p', { class: 'empty', text: f.value === 'all' ? t('pp_none') : t('pp_none_waiting') })); return; }
      const head = ['pp_col_person', 'pp_col_dept', 'pp_col_asked', 'pp_col_approved', 'pp_col_status', 'pp_col_seen'];
      slot.replaceChildren(el('table', { class: 'register people' },
        el('thead', null, el('tr', null, head.map((h) => el('th', { scope: 'col', text: t(h) })), el('th', { scope: 'col' }, el('span', { class: 'sr-only', text: t('pp_col_do') })))),
        el('tbody', null, list.map(personRow))));
    }

    function update(r) {
      rows = rows.map((x) => (x.email === r.email ? r : x));
      draw();
    }

    async function act(fn, sayKey, r) {
      msg.replaceChildren();
      try {
        update(await fn());
        say(t(sayKey, { name: r.name || r.email }));
      } catch (err) {
        msg.replaceChildren(errorBox(err));
      }
    }

    // An approver decides for people at their own level or below, as the backend checks.
    const posLevel = (id) => (cfg.positions.find((x) => x.id === id) || { level: 1 }).level;
    const mine = user.level || 1;

    function personRow(r) {
      const self = r.email === user.email;
      const reach = mine >= (r.level || 1);
      const decide = reach && mine >= posLevel(r.position);
      // Closing the form hands the keyboard back to the button that opened it.
      const closeForm = (opener) => { form.replaceChildren(); if (opener.isConnected) opener.focus(); };
      const actions = el('div', { class: 'pp-actions' });
      const form = el('div', { class: 'pp-form' });
      // The request as this row shows it. The backend refuses a decision if the person changed it since.
      const seen = { position: r.position, dept: r.dept };
      if (self) actions.append(el('span', { class: 'muted', text: t(mine >= 5 ? 'pp_self_top' : 'pp_self') }));
      else {
        if (!decide) actions.append(el('span', { class: 'muted', text: t('pp_above') }));
        if (decide && r.pending && !r.blocked) actions.append(el('button', { type: 'button', class: 'btn btn-small', text: t('pp_approve'), onclick: () => act(() => api.approvePosition(r.email, '', seen), 'pp_approved_say', r) }));
        // An account outside the company gets no position; it can only be blocked or unblocked.
        if (decide && !r.outside) actions.append(el('button', { type: 'button', class: 'link', text: t('pp_set'), onclick: (ev) => {
          const opener = ev.currentTarget;
          const pick = el('select', { id: 'pp-pos-' + r.email, 'aria-label': t('pp_set') },
            el('option', { value: '', text: t('pf_position_pick') }),
            [1, 2, 3, 4].filter((level) => level <= mine).map((level) => el('optgroup', { label: t('pf_level', { n: level }) },
              cfg.positions.filter((x) => x.level === level).map((x) => el('option', { value: x.id, selected: (r.position || r.approved) === x.id, text: posName(x.id) })))));
          form.replaceChildren(el('p', { class: 'hint', text: t('pp_set_hint', { dept: L.dept(r.dept) }) }), el('div', { class: 'add-row' }, pick,
            el('button', { type: 'button', class: 'btn btn-small', text: t('pp_set_btn'), onclick: () => { if (pick.value) act(() => api.approvePosition(r.email, pick.value, seen), 'pp_approved_say', r); } }),
            el('button', { type: 'button', class: 'link', text: t('pd_cancel'), onclick: () => closeForm(opener) })));
          pick.focus();
        } }));
        if (decide && r.pending && !r.blocked) actions.append(el('button', { type: 'button', class: 'link', text: t('pp_reject'), onclick: (ev) => {
          const opener = ev.currentTarget;
          const why = el('input', { id: 'pp-why-' + r.email, dir: 'auto', maxlength: '200' });
          form.replaceChildren(el('label', { class: 'hint', for: why.id, text: t('pp_reason') }), el('div', { class: 'add-row' }, why,
            el('button', { type: 'button', class: 'btn btn-small btn-quiet', text: t('pp_reject_btn'), onclick: () => {
              if (!why.value.trim()) { const errs = errorBox(new Error(t('pp_reason_need'))); msg.replaceChildren(errs); flagFields(form, [why], errs); return; }
              act(() => api.rejectPosition(r.email, why.value.trim(), seen), 'pp_rejected_say', r);
            } }),
            el('button', { type: 'button', class: 'link', text: t('pd_cancel'), onclick: () => closeForm(opener) })));
          why.focus();
        } }));
        if (reach) actions.append(el('button', { type: 'button', class: 'link', text: r.blocked ? t('pp_unblock') : t('pp_block'), onclick: () => {
          if (!confirm(t(r.blocked ? 'pp_unblock_q' : 'pp_block_q', { name: r.name || r.email }))) return;
          act(() => api.blockPerson(r.email, !r.blocked), r.blocked ? 'pp_unblocked_say' : 'pp_blocked_say', r);
        } }));
      }
      return el('tr', { class: r.blocked ? 'row-off' : r.pending ? 'row-ask' : null, 'data-key': 'pp:' + r.email },
        el('td', { class: 'proj', 'data-label': t('pp_col_person') },
          r.name ? el('bdi', { class: 'pp-name', text: r.name }) : null,
          // Through ltr(), so a long address breaks after the @ before anywhere else.
          Object.assign(ltr(r.email), { className: 'sub' }),
          r.title ? el('span', { class: 'sub', dir: 'auto', text: t('pp_old_title', { title: r.title }) }) : null),
        el('td', { 'data-label': t('pp_col_dept') }, L.dept(r.dept),
          r.approvedDept && r.approvedDept !== r.dept ? el('span', { class: 'sub', text: t('pp_was_dept', { dept: L.dept(r.approvedDept) }) }) : null),
        el('td', { 'data-label': t('pp_col_asked') }, r.pending ? posName(r.position) : el('span', { class: 'muted', text: t('none') }),
          r.note ? el('span', { class: 'sub', dir: 'auto', text: t('pp_last_no', { why: r.note }) }) : null),
        el('td', { 'data-label': t('pp_col_approved') }, r.approved ? posName(r.approved) : el('span', { class: 'muted', text: t('none') }),
          r.approved ? el('span', { class: 'sub' }, tn('pp_by', { by: ltr(shortName(r.approvedBy)), date: fmtShort(r.approvedOn) })) : null),
        el('td', { 'data-label': t('pp_col_status') }, el('span', { class: 'tag tag-' + PP_TONE[r.status] }, t('pp_st_' + r.status))),
        el('td', { class: 'pp-seen', 'data-label': t('pp_col_seen'), text: r.lastSignIn ? fmtTime(r.lastSignIn) : t('pp_never') }),
        el('td', { class: 'pp-do' }, actions, form));
    }

    f.addEventListener('change', draw);
    draw();
  }

  async function renderRecords() {
    setTitle(t('rec_title'));
    const live = stillHere();
    const slot = el('div', null, el('p', { class: 'muted', text: t('loading') }));
    const accSlot = el('div', { class: 'holder' });
    mount(shell('records',
      el('section', { class: 'block', 'aria-labelledby': 'rec-h' },
        el('h1', { id: 'rec-h', text: t('rec_title') }),
        el('p', { class: 'hint lede-hint', text: t('rec_hint') }), slot),
      accSlot));
    try {
      let recs = await keptRead('listRecords', [], live, (fresh) => { recs = fresh; show(); });
      if (!live()) return;
      // Records only grow, so they can be searched by number, name, sender or anything in the summary.
      const q = el('input', { type: 'search', id: 'rec-q', dir: 'auto', value: recState.q, placeholder: t('rec_search'), 'aria-label': t('rec_search') });
      const count = el('p', { class: 'count', 'aria-live': 'polite' });
      const tableSlot = el('div');
      const filters = el('div', { class: 'filters' }, el('div', { class: 'filter-q' }, q), count);
      const draw = () => {
        recState.q = q.value;
        const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const found = recs.filter((r) => {
          const hay = [r.id, r.project, r.sentBy, r.summary].join(' ').toLowerCase();
          return words.every((w) => hay.includes(w));
        });
        count.textContent = t('pj_count', { n: found.length, total: recs.length });
        tableSlot.replaceChildren(found.length ? recTable(found) : el('p', { class: 'empty', text: t('no_match') }));
      };
      q.addEventListener('input', draw);
      const show = () => {
        if (!recs.length) { slot.replaceChildren(el('p', { class: 'empty', text: t('rec_none') })); return; }
        if (filters.parentNode !== slot) slot.replaceChildren(filters, tableSlot);
        draw();
      };
      show();
    } catch (err) { if (live()) slot.replaceChildren(errorBox(err)); }
    if (!live() || !user) return;
    function recTable(recs) {
      const head = ['col_project_no', 'col_project', 'col_sent_by', 'col_date', 'col_confirmed', 'col_deleted', 'col_summary'];
      return el('table', { class: 'register' },
        el('thead', null, el('tr', null, head.map((h) => el('th', { scope: 'col', text: t(h) })))),
        el('tbody', null, recs.map((r) => el('tr', null,
          el('td', { class: 'num', 'data-label': t('col_project_no') }, ltr(r.id)),
          el('td', { class: 'proj', 'data-label': t('col_project') }, el('bdi', { text: r.project })),
          el('td', { 'data-label': t('col_sent_by') }, ltr(shortName(r.sentBy))),
          el('td', { 'data-label': t('col_date'), text: fmtShort(r.sentOn) }),
          el('td', { 'data-label': t('col_confirmed'), text: r.confirmedOn ? fmtShort(r.confirmedOn) : t(r.reason === 'closed' ? 'rec_closed' : 'rec_unconfirmed') }),
          el('td', { 'data-label': t('col_deleted'), text: fmtShort(r.deletedOn) }),
          el('td', { 'data-label': t('col_summary') }, el('details', { class: 'summary' }, el('summary', { text: t('rec_read') }), el('pre', { dir: 'auto', text: r.summary })))))));
    }
    if (!user.reviewer) return;
    try {
      const acc = await keptRead('accuracy', [], live, (fresh) => showAcc(fresh));
      if (!live()) return;
      showAcc(acc);
    } catch (err) { if (live()) accSlot.replaceChildren(errorBox(err)); }
    function showAcc(acc) {
      const rowFor = (label, x) => el('tr', null,
        el('th', { scope: 'row', 'data-label': t('acc_system'), text: label }),
        el('td', { class: 'n', 'data-label': t('acc_projects'), text: String(x.projects) }),
        el('td', { class: 'n', 'data-label': t('acc_lines'), text: String(x.lines) }),
        el('td', { class: 'n', 'data-label': t('acc_changed'), text: String(x.changed) }),
        el('td', { class: 'n', 'data-label': t('acc_kept'), text: x.lines ? Math.round(((x.lines - x.changed) / x.lines) * 100) + '%' : '' }));
      accSlot.replaceChildren(el('section', { class: 'block', 'aria-labelledby': 'acc-h' },
        el('h2', { id: 'acc-h', text: t('acc_h') }),
        el('p', { class: 'hint lede-hint', text: t('acc_intro') }),
        acc.all.projects ? el('table', { class: 'register acc' },
          el('thead', null, el('tr', null, ['acc_system', 'acc_projects', 'acc_lines', 'acc_changed', 'acc_kept'].map((h) => el('th', { scope: 'col', text: t(h) })))),
          el('tbody', null, acc.bySystem.map((x) => rowFor(L.scope(x.system), x)), rowFor(t('acc_all'), acc.all))) : el('p', { class: 'empty', text: t('acc_none') }),
        el('p', { class: 'fine', text: t('acc_note') })));
    }
  }

  // ---------- routing ----------

  function render() {
    seq++;
    const h = route();
    // A sign-in on the same address has already asked for this (startSession), so it is kept, not overwritten.
    moved = moved || (shownRoute !== null && shownRoute !== h);
    shownRoute = h;
    concernDrafts.forEach((d) => { settleOpen(d); d.subs.clear(); });
    if (!h.startsWith('/job/') || !(h.includes('/v/') || h.endsWith('/draft'))) {
      if (!h.startsWith('/shared/')) forgetPages();
    }
    // Full screen belongs to the check view: leaving it leaves full screen too.
    if (!/\/check$/.test(h) && fullNow() === document.documentElement) leaveFull();
    if (!user) {
      if (h.startsWith('/shared/') || /^\/(job\/|new$|check$|records$|products$|people$|profile$)/.test(h)) wanted = h;
      else if (h === '/') wanted = null;
      if (h === '/terms') renderTerms();
      else if (h === '/guide') renderGuide();
      else if (h === '/shared' || h.startsWith('/shared/')) renderGuestSignIn();
      // Until real sign-in is set up, Sign in opens the demo account without stopping at the sign-in page.
      // An error from a sign-in still shows on that page.
      else if (h === '/signin') { if (isDemo() && !signInError) startDemo(); else renderSignIn(); }
      // A staff page asked for while signed out, as from a link in an email, opens the sign-in page under its own
      // address, and the page itself once signed in. The demo has no sign-in page, so there the home page shows.
      else if (h === wanted && !isDemo()) renderSignIn();
      // The home page, under its own address or under a staff page's address kept for after sign-in. Any other
      // address is corrected to the home page's.
      else if (h === '/' || h === '/about' || h === wanted) renderHome();
      else location.replace('#/');
    } else if (user.guest) {
      const m = h.match(/^\/shared\/([A-Za-z0-9]+)$/);
      if (h === '/terms') renderTerms();
      else if (m) renderGuestView(m[1]);
      else if (h !== '/shared') location.replace('#/shared');
      else renderGuestList();
    } else if (h === '/signin') location.replace('#' + (takeWanted(false) || '/'));
    else if (h === '/shared' || h.startsWith('/shared/')) location.replace('#/');
    else if (h === '/terms') renderTerms();
    else if (h === '/guide') renderGuide();
    else if (h === '/about') renderHome();
    else if (needsDetails()) renderDetails();
    else {
      let m;
      if ((m = h.match(/^\/job\/([A-Za-z0-9-]+)\/v\/(\d+)\/check$/))) renderCheckView(m[1], Number(m[2]));
      else if ((m = h.match(/^\/job\/([A-Za-z0-9-]+)\/v\/(\d+)(?:\/c\/([A-Za-z0-9-]+)\/(\d+))?$/))) renderViewer(m[1], Number(m[2]), m[3] ? { ref: m[3], n: Number(m[4]) } : null);
      else if ((m = h.match(/^\/job\/([A-Za-z0-9-]+)\/draft$/))) renderDraft(m[1]);
      else if ((m = h.match(/^\/job\/([A-Za-z0-9-]+)$/))) renderJob(m[1]);
      else if (h === '/new') renderNew();
      else if (h === '/check') renderCheck();
      else if (h === '/records') renderRecords();
      else if (h === '/products') renderProducts();
      else if (h === '/people') renderPeople();
      else if (h === '/profile') renderDetails();
      else if (h === '/') renderProjects();
      else location.replace('#/');
    }
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event('takeoff:rendered'));
    if (pendingJump) { const id = pendingJump; pendingJump = null; requestAnimationFrame(() => jumpTo(id)); }
  }

  window.addEventListener('hashchange', render);
  window.addEventListener('resize', () => requestAnimationFrame(fitNav));
  // The Arabic font arrives after the first paint and its words are wider, so measure again once it is in.
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => requestAnimationFrame(fitNav));
  window.addEventListener('takeoff:signedout', () => {
    const wasGuest = user && user.guest;
    clearSession();
    if (user) showSignInError(new Error(t('e_signed_out')), wasGuest);
  });
  // Signing out in another tab signs this tab out too, when the sign-in was kept on this device.
  window.addEventListener('storage', (e) => {
    if (e.key === SESSION_KEY && !e.newValue && user && user.remember) { endSession(); render(); }
  });

  // ---------- errors in the browser ----------

  // Errors from this site's own scripts go to the backend's Errors tab so they can be fixed. Only the kind,
  // the page pattern and a short message go, with anything that looks like an address or a token taken
  // out. At most ten a page load, each message once, and none before sign-in.
  const reported = new Set();
  function scrubText(v) {
    return String(v == null ? '' : v)
      .replace(/[\u0000-\u001f\u007f]+/g, ' ')
      .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]')
      .replace(/[A-Za-z0-9_+/=-]{40,}/g, '[removed]')
      .replace(/(?=[A-Za-z_+/=-]*\d)[A-Za-z0-9_+/=-]{20,}(\.[A-Za-z0-9_+/=-]+)*/g, '[removed]')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function reportError(kind, message) {
    if (!api || !api.reportError || reported.size >= 10) return;
    const text = scrubText(message).slice(0, 300);
    if (!text || reported.has(text)) return;
    reported.add(text);
    const page = route().replace(/^\/job\/[^/]+/, '/job/:id').replace(/\/v\/\d+(\/check|\/c\/[^/]+\/\d+)?$/, (x, tail) => '/v/:n' + (tail ? (tail === '/check' ? tail : '/c/:ref/:n') : '')).replace(/^\/shared\/.+$/, '/shared/:id');
    api.reportError({ kind, page, message: text });
  }
  const ownScript = (file) => !!file && file.indexOf(location.origin + '/') === 0;
  window.addEventListener('error', (e) => {
    if (!(e instanceof ErrorEvent) || !ownScript(e.filename)) return;
    const where = e.filename.slice(location.origin.length + 1).split(/[?#]/)[0] + ':' + e.lineno;
    reportError('error', where + ' ' + (e.message || ''));
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    if (r && r.key === 'e_signed_out') return;
    reportError('rejection', r && r.message ? r.message : String(r));
  });

  // Back from Microsoft's sign-in page, the address carries a code or an error. Otherwise the page opens as usual.
  const back = isDemo() ? null : A.microsoftReturn();
  if (back) finishMicrosoft(back);
  else {
    const saved = loadSession();
    if (saved) startSession(saved, false);
    // With no sign-in kept here, a tab already signed in may hand over its own. A page that needs a sign-in, as a link
    // in an email, waits a moment for it before showing; the public pages show at once and take a sign-in handed over
    // a little later.
    else if (/^\/(job\/|new$|check$|records$|products$|people$|profile$|shared\/)/.test(route())) tabs.ask((u) => { if (u) startSession(u, false); else render(); }, 300);
    else { render(); tabs.ask((u) => { if (u) startSession(u, false); }, 0); }
  }
})();
