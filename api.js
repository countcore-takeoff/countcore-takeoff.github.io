// Data layer. Demo mode keeps example projects in this browser only.
// Live mode talks to the backend set in config.js.
(function () {
  const cfg = window.APP_CONFIG;
  const DAY = 86400000;
  const KEY = 'countcore-takeoff-demo-7';
  const IMPORT_BATCH = 1000;

  const clone = (v) => JSON.parse(JSON.stringify(v));
  // Errors carry a text key so the page can show them in the visitor's language.
  function fail(key, params) {
    const e = new Error(key);
    e.key = key;
    e.params = params || {};
    return e;
  }
  // The test runs can set window.__ccDemoWait to make the demo answer as slowly as the backend.
  const wait = (v, ms) => new Promise((r) => setTimeout(() => r(v === undefined ? v : clone(v)), ms || window.__ccDemoWait || 120));
  const iso = (t) => new Date(t).toISOString();
  // The last second of a day in the company's time zone, as the backend stores a share's end.
  function endOfDay(ymd) {
    const guess = Date.parse(ymd + 'T23:59:59Z');
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: cfg.timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date(guess));
    const get = (k) => parts.find((p) => p.type === k).value;
    const wall = Date.parse(get('year') + '-' + get('month') + '-' + get('day') + 'T' + get('hour') + ':' + get('minute') + ':' + get('second') + 'Z');
    return new Date(guess - (wall - guess)).toISOString();
  }
  const todayIso = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const dayIso = (t) => {
    const d = new Date(t);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  const WAITING = ['received', 'counting', 'questions', 'checking'];
  // As on the backend: the states in which the first version is still with the takeoff PC, and the default figures of
  // its time estimate (SETTINGS.estimate). The demo has no PC to read the drawings, so its estimates are never refined.
  const AT_PC = ['received', 'counting', 'questions'];
  // As the backend's sharesPerPersonPerDay: the shares one person may make in a day.
  const SHARES_PER_DAY = 10;
  const ESTIMATE = { baseHours: 0.78, sheetHours: 0.0057, pdfSheets: 2.65, zipMbPerSheet: 1.02, dwgSheets: 5, countShare: 0.46, sendLow: 0.47,
    sendHigh: 2.76, collectHours: 0.25, readHoursPerSheet: 0.005, startWaitHours: 0.25 };

  // Positions, as the backend reads them.
  const positionOf = (id) => cfg.positions.find((x) => x.id === id) || null;
  const levelOf = (p) => {
    const pos = p && p.approved ? positionOf(p.approved) : null;
    return pos ? pos.level : 1;
  };
  const pendingOf = (p) => !!(p && p.position && (p.position !== p.approved || p.dept !== p.approvedDept));
  // The demo user is the demo's one approver. Level 4 lets it decide every demo request while it can still ask
  // for a position of its own, so the demo shows staff how a request works. The top clearance, level 5, holds none.
  const DEMO_LEVEL = 4;
  // As the backend's settings for prices from recent BOQs: lines and files in a batch, batches waiting from one
  // person and in all, the change that is flagged, the length a line's own text is cut to, and the currencies taken.
  const PRICES = { lines: 2000, files: 20, waitOwn: 5, waitAll: 50, flag: 0.3, text: 200, currencies: ['SAR', 'USD', 'EUR', 'GBP', 'AED'] };
  // A product's key for its prices, as productKey_ makes it, so a product imported again keeps its cost.
  const priceKey = (p) => (p.maker + '|' + p.model).toLowerCase().replace(/\s+/g, ' ');
  // Text from a BOQ: control characters become spaces.
  const priceText = (v) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  const realDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && isFinite(Date.parse(s + 'T00:00:00Z')) && new Date(Date.parse(s + 'T00:00:00Z')).toISOString().slice(0, 10) === s;
  const linesText = (n) => n + (n === 1 ? ' line' : ' lines');
  // A part number or model to compare, as normPart_ gives it.
  const normPart = (v) => String(v == null ? '' : v).toLowerCase().replace(/[\s\-\u2010-\u2015\u2212._/]/g, '');

  function bytesOf(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  // Same rule as the backend.
  const isEmail = (s) => String(s || '').length <= 254 && /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(s || ''));
  const companyEmail = (s) => String(s || '').toLowerCase().endsWith('@' + cfg.allowedDomain);
  // A personal email address, as the backend's webmail_ decides (plan row N8): only a reviewer shares with one, after
  // confirming it. Keep both lists the same as webmailDomains and webmailNames in the backend's settings.
  const WEBMAIL_DOMAINS = ['gmail.com', 'googlemail.com', 'ymail.com', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'proton.me', 'protonmail.com',
    'protonmail.ch', 'pm.me', 'mail.com', 'zoho.com', 'zohomail.com', 'tutanota.com', 'tuta.io', 'fastmail.com', 'rocketmail.com', 'mail.ru', 'web.de',
    'qq.com', '163.com', '126.com'];
  const WEBMAIL_NAMES = ['yahoo', 'hotmail', 'outlook', 'live', 'aol', 'gmx', 'yandex'];
  function webmail(email) {
    const domain = String(email || '').split('@').pop().toLowerCase();
    if (WEBMAIL_DOMAINS.includes(domain)) return true;
    const m = /^([a-z0-9-]+)\.[a-z]{2,3}(\.[a-z]{2})?$/.exec(domain);
    return !!m && WEBMAIL_NAMES.includes(m[1]);
  }

  // ---------------------------------------------------------------------------------------------
  // Demo data. The demo starts empty: no made-up projects, people or products. What someone adds stays in their
  // own browser. The test runs load example data from outside the site through window.__ccDemoExamples.

  function seed() {
    if (typeof window.__ccDemoExamples === 'function') return window.__ccDemoExamples({ cfg, iso, dayIso, endOfDay, DAY });
    return { seq: 1, profiles: {}, staff: {}, peopleLog: [], log: [], shares: [], products: [], jobs: [], records: [] };
  }

  function loadDb() {
    try {
      localStorage.removeItem('countcore-takeoff-demo-3');
      localStorage.removeItem('countcore-takeoff-demo-4');
      localStorage.removeItem('countcore-takeoff-demo-5');
      localStorage.removeItem('countcore-takeoff-demo-6');
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* storage blocked */ }
    return seed();
  }
  function saveDb(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage blocked */ }
  }

  // Where the demo page's devices are, in the page's own units (1600 by 1131): the same for the same page each time,
  // so the demo's marks lie on the devices drawn.
  function demoSpots(label, seedText) {
    let h = 0;
    for (const c of seedText + label) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) / 16777216; };
    const n = 9 + Math.floor(rnd() * 8);
    const out = [];
    for (let i = 0; i < n; i++) {
      const x = 130 + Math.round(rnd() * 970);
      const y = 130 + Math.round(rnd() * 820);
      out.push({ x, y });
    }
    return out;
  }

  // The place of the demo page's one device left without a circle: away from every counted one.
  function demoMiss(spots) {
    const free = [[1000, 860], [250, 860], [1000, 250], [600, 560], [250, 250], [600, 860]];
    const at = free.find(([x, y]) => spots.every((p) => Math.hypot(p.x - x, p.y - y) > 110));
    return at ? { x: at[0], y: at[1] } : null;
  }

  // A drawing page for the demo viewer: a plan with each device circled and numbered in red.
  function demoPage(label, seedText) {
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const parts = [];
    parts.push('<rect x="20" y="20" width="1560" height="1091" fill="#fff" stroke="#1a1b1f" stroke-width="4"/>');
    parts.push('<rect x="1180" y="951" width="400" height="160" fill="#fff" stroke="#1a1b1f" stroke-width="3"/>');
    parts.push('<text x="1200" y="1000" font-family="Arial" font-size="22" fill="#66727a">DEMO DRAWING</text>');
    parts.push('<text x="1200" y="1050" font-family="Arial" font-size="30" font-weight="bold" fill="#1a1b1f">' + esc(label) + '</text>');
    parts.push('<text x="1200" y="1088" font-family="Arial" font-size="20" fill="#66727a">Counted symbols circled in red</text>');
    // Rooms on a grid
    parts.push('<g fill="none" stroke="#1a1b1f" stroke-width="6">');
    parts.push('<rect x="90" y="90" width="1050" height="900"/>');
    parts.push('<path d="M90 420H1140M90 700H1140M440 90V420M790 90V420M440 700V990M790 700V990"/>');
    parts.push('</g>');
    // Each device circled and numbered as the takeoff PC marks it (W-1 to the right of its circle), and one left without
    // a circle, as a device the count missed, for Hide counted to show.
    const symbol = (x, y) => '<path d="M' + (x - 14) + ' ' + (y - 10) + 'H' + (x + 14) + 'L' + x + ' ' + (y + 12) + 'Z" fill="#1a1b1f"/>';
    const spots = demoSpots(label, seedText);
    spots.forEach(({ x, y }, i) => {
      parts.push(symbol(x, y));
      parts.push('<circle cx="' + x + '" cy="' + y + '" r="30" fill="none" stroke="#c92f26" stroke-width="4"/>');
      parts.push('<text x="' + (x + 31.5) + '" y="' + (y + 7.4) + '" font-family="Arial" font-size="18" font-weight="bold" fill="#c92f26">W-' + (i + 1) + '</text>');
    });
    const miss = demoMiss(spots);
    if (miss) parts.push(symbol(miss.x, miss.y));
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1131" width="1600" height="1131"><rect width="1600" height="1131" fill="#f4f6f6"/>' + parts.join('') + '</svg>';
    return new Blob([svg], { type: 'image/svg+xml' });
  }

  function demoFile(name) {
    const text = 'Demo file for ' + name + '.\nReal files arrive once the site is connected to the company Google account.\n';
    return new Blob([text], { type: 'text/plain' });
  }

  // ---------------------------------------------------------------------------------------------
  // Demo mode: staff

  function demoApi(user) {
    let db = loadDb();
    // After sign-out this copy of the store is out of date: anything still finishing does not write it back over
    // what the next session has done.
    let retired = false;
    const commit = () => { if (!retired) saveDb(db); };
    const now = () => new Date().toISOString();
    const canSee = (j) => user.reviewer || j.sentBy === user.email || j.team.includes(user.email);
    const find = (id) => {
      const j = db.jobs.find((x) => x.id === id);
      if (!j || !canSee(j)) throw fail('e_not_found');
      return j;
    };
    const act = (j, entry) => j.activity.push(Object.assign({ at: now() }, entry));
    const logIt = (action, job, detail) => db.log.push({ at: now(), email: user.email, action, job, detail });
    // Confirmed and closed projects are finished, as on the backend: no more questions, marks or issues.
    const finished = (j) => j.status === 'confirmed' || j.status === 'closed';
    // Who may skip the manual check, turn it on or off and close the project. The demo has no position access.
    const mayDecide = (j) => j.sentBy === user.email || !!user.reviewer;
    // Gives the latest version to the team: released by a reviewer, or by nobody when it went out as the takeoff PC
    // sent it with the check skipped.
    function release(j, by) {
      j.status = 'ready';
      j.releasedOn = now();
      const v = j.versions[j.versions.length - 1];
      if (v && v.note === 'Waiting for a check before release.') v.note = 'First issue.';
      j._acc = measure(j);
      act(j, by ? { kind: 'released', v: j.versions.length, by } : { kind: 'released', v: j.versions.length, auto: true, skipped: true });
    }
    function skipOf(j) {
      const v = j.versions.length;
      delete j.releaseWait;
      j.versions[v - 1].checkSkipped = true;
      act(j, { kind: 'checkskipped', v, by: user.email });
      release(j, '');
      return v;
    }
    // As the backend's text_ and concerns_: a concern is on a page of version v, or on none, with an optional spot
    // on the page; at most 50, each up to 2000 characters, and all of them with the general text within 10000.
    const cleanText = (v, max, required) => {
      const s = (v == null ? '' : String(v)).replace(/[ --]/g, '').trim();
      if ((required && !s) || s.length > max) throw fail('e_bad_request');
      return s;
    };
    function concernsOf(j, v, raw, general) {
      if (raw == null) return [];
      if (!Array.isArray(raw) || raw.length > 50) throw fail('e_bad_request');
      const ver = j.versions.find((x) => x.v === v);
      const pages = ver && !ver.filesGoneOn ? ver.pages || [] : [];
      const isNum = (n) => typeof n === 'number' && isFinite(n);
      let total = String(general || '').length;
      const list = raw.map((c) => {
        if (!c || typeof c !== 'object' || Array.isArray(c)) throw fail('e_bad_request');
        if (c.v !== v) throw fail(isNum(c.v) ? 'e_state' : 'e_bad_request');
        const text = cleanText(c.text, 2000, true);
        total += text.length;
        const out = { v };
        if (c.page != null) {
          if (!Number.isInteger(c.page) || c.page < 1) throw fail('e_bad_request');
          if (c.page > pages.length) throw fail(pages.length ? 'e_bad_request' : 'e_state');
          const label = String(pages[c.page - 1].label || '');
          if (c.label != null && String(c.label) !== label) throw fail('e_state');
          out.page = c.page;
          out.label = label;
        }
        if (c.x != null || c.y != null) {
          if (!out.page || !isNum(c.x) || !isNum(c.y) || c.x < 0 || c.x > 1 || c.y < 0 || c.y > 1) throw fail('e_bad_request');
          out.x = Math.round(c.x * 10000) / 10000;
          out.y = Math.round(c.y * 10000) / 10000;
        }
        out.text = text;
        return out;
      });
      if (total > 10000) throw fail('e_bad_request');
      return list;
    }
    const pub = (j) => {
      const o = clone(j);
      delete o._acc;
      // As the backend's releaseWaitView_: a reviewer sees the release that waits for the fixes to the marks.
      delete o.releaseWait;
      const w = waitOf(j);
      if (w && user.reviewer) {
        const ver = j.versions[j.versions.length - 1];
        o.releaseWait = { v: w.v, by: w.by, at: w.at, n: openFixes(ver), held: ver.markHeld || null, skipped: ver.fixSkips || 0 };
      }
      for (const v of o.versions) {
        delete v.preview; delete v.pages; delete v.markEdits; delete v.markHeld;
        delete v.lineEdits; delete v.lineUploads; delete v.lineLog; delete v.linesHeld;
        // A version keeps the summary of its typed count block, as the backend's version.counts.
        if (v.counts) {
          const rows = v.counts.rows || [];
          const by = {};
          rows.forEach((r) => { const s = by[r.system || ''] || (by[r.system || ''] = { system: r.system || '', n: 0, dup: 0 }); s.n += r.count; s.dup += r.dup || 0; });
          v.counts = { n: rows.reduce((t, r) => t + r.count, 0), dup: rows.reduce((t, r) => t + (r.dup || 0), 0),
            sheets: new Set(rows.map((r) => r.sheet)).size, systems: Object.keys(by).sort().map((k) => by[k]) };
        }
      }
      // As in the backend: staff who can see the project have the version waiting for the manual check, marked as
      // not checked yet; shares outside the company reach it once it is released.
      if (o.status === 'checking' && !user.reviewer && o.versions.length) o.versions[o.versions.length - 1].unchecked = true;
      // A project waiting for its drawings has no clock running yet.
      o.timing = j.status === 'awaiting' ? { took: 0, stage: '', since: '', wait: 0, count: 0, appcheck: 0, ask: 0 } : timing(j);
      // Projects from before the choice were always checked.
      o.reviewCheck = j.reviewCheck !== false;
      o.symbols = symbolsSummary(j);
      delete o.symbolList;
      delete o.symbolMarks;
      o.queries = queriesSummary(j);
      o.answersDue = answersDue(j);
      o.eta = eta(j);
      delete o.queryList;
      delete o.queryAnswers;
      // The draft count's preview is read on its own page; the project carries its summary only.
      delete o.draftData;
      return o;
    };
    // The legend list as the backend keeps it: the entries the PC sent, and the team's marks by key.
    function symbolsSummary(j) {
      if (!j.symbolList) return null;
      const marks = Object.values(j.symbolMarks || {});
      return { sentOn: j.symbolList.sentOn, updatedOn: j.symbolList.updatedOn, n: j.symbolList.entries.length, ok: marks.filter((m) => m.ok).length, fixed: marks.filter((m) => !m.ok).length };
    }
    function symbolsOf(j) {
      const marks = j.symbolMarks || {};
      const list = j.symbolList || { sentOn: '', updatedOn: '', entries: [] };
      return {
        sentOn: list.sentOn, updatedOn: list.updatedOn, canMark: !finished(j),
        entries: list.entries.map((e) => Object.assign(clone(e), { mark: marks[e.key] ? { ok: !!marks[e.key].ok, fix: marks[e.key].fix || '', by: marks[e.key].by, at: marks[e.key].at } : null }))
      };
    }
    // The questions on the count as the backend keeps them: the entries the PC sent, and the answers by key.
    function queriesSummary(j) {
      if (!j.queryList) return null;
      const answers = j.queryAnswers || {};
      const n = j.queryList.entries.length;
      const answered = j.queryList.entries.filter((e) => answers[e.key]).length;
      return { sentOn: j.queryList.sentOn, updatedOn: j.queryList.updatedOn, n, answered, open: n - answered };
    }
    // The open questions and since when they have waited, for the projects list: the questions that hold the takeoff
    // and the questions on the count. Each demo project had its questions in one post, so the wait runs from it.
    function answersDue(j) {
      if (j.status === 'uploading') return null;
      // The PC's questions on a ready project are open too, though they hold nothing.
      const ask = ['questions', 'ready'].includes(j.status) ? j.questions.filter((q) => !q.answer).length : 0;
      const s = finished(j) ? null : queriesSummary(j);
      const n = ask + (s ? s.open : 0);
      if (!n) return null;
      let since = '';
      for (const a of j.activity) if ((a.kind === 'questions' || a.kind === 'queries' || (a.kind === 'queriesnew' && a.m)) && a.at > since) since = a.at;
      return { n, since: since || (j.queryList && j.queryList.updatedOn) || j.sentOn };
    }
    // As the backend's dropHeld_: a finished version the PC kept for the team's answers no longer waits.
    function dropHeld(j) {
      if (!j.held) return;
      act(j, { kind: 'heldclear', v: j.held.v });
      delete j.held;
    }
    // As the backend's settleDraft_: once no question is open, the draft mark goes from every version and nothing
    // else changes. A closed project keeps it.
    function settleDraft(j) {
      if (finished(j) || answersDue(j)) return;
      if (!(j.later || []).some((w) => w === 'drawings' || w === 'documents')) dropHeld(j);
      const drafts = j.versions.filter((x) => x.draft);
      if (!drafts.length) return;
      for (const x of drafts) delete x.draft;
      act(j, { kind: 'draftclear', v: drafts[drafts.length - 1].v });
    }
    function queriesOf(j) {
      const answers = j.queryAnswers || {};
      const list = j.queryList || { sentOn: '', updatedOn: '', entries: [] };
      const pub1 = (a) => ({ ok: !!a.ok, choice: a.choice >= 0 ? a.choice : -1, text: a.text || '', by: a.by, at: a.at });
      return {
        sentOn: list.sentOn, updatedOn: list.updatedOn, canAnswer: !finished(j),
        entries: list.entries.map((e) => Object.assign({ call: '', choices: [], sheet: '', pic: '' }, clone(e), { answer: answers[e.key] ? pub1(answers[e.key]) : null }))
      };
    }
    const shareV = (s, j) => latestShared(s, j);
    // The demo user's own details, and everyone else at the example company.
    const mine = () => (db.profiles || {})[user.email] || null;
    const withState = (p) => Object.assign({}, p, { level: levelOf(p), pending: pendingOf(p) });
    // Unit costs from recent BOQs, kept as the backend keeps them in its tabs: batches, and their lines with the
    // product's maker and model as the key. The backend also keeps each product's current cost on a tab of its own;
    // the demo works it out from the lines each time, which gives the same costs. Reviewers, the administrator and
    // staff with an approved position see and send them; the demo user holds level 4, so only a reviewer's rights or
    // an approved position count here.
    const seesPrices = () => !!user.reviewer || !!(mine() && mine().approved) || DEMO_LEVEL >= 5;
    function priceStore() {
      db.priceBatches = db.priceBatches || [];
      db.priceLines = db.priceLines || [];
      return { batches: db.priceBatches, lines: db.priceLines };
    }
    // Each product's current cost, from the kept lines of approved batches: a newer quote date wins, and on the
    // same date the later approval.
    function currentPrices() {
      const st = priceStore();
      const approved = {};
      st.batches.forEach((b) => { if (b.status === 'approved') approved[b.id] = b; });
      const out = {};
      st.lines.forEach((l) => {
        const b = approved[l.batch];
        if (!b || !l.kept || !(l.cost > 0)) return;
        const was = out[l.key];
        if (was && (l.date < was.date || (l.date === was.date && b.decidedOn < was.approvedOn))) return;
        out[l.key] = { cost: l.cost, currency: l.currency, date: l.date, ref: l.ref, batch: b.id, sentBy: b.sentBy, approvedBy: b.decidedBy, approvedOn: b.decidedOn };
      });
      return out;
    }
    function priceBatch(id) {
      const st = priceStore();
      const batch = id ? st.batches.find((b) => b.id === id) : null;
      if (!batch) throw fail('e_not_found');
      return { batch, lines: st.lines.filter((l) => l.batch === batch.id).sort((x, y) => x.n - y.n) };
    }
    const productKeys = () => new Set(db.products.map(priceKey));
    // A batch as one line of the reviewer's list, as batchSummary_ gives it.
    function batchSummary(b) {
      const lines = priceStore().lines.filter((l) => l.batch === b.id);
      return { id: b.id, status: b.status, sentBy: b.sentBy, sentOn: b.sentOn, files: b.files, count: lines.length, kept: b.status === 'pending' ? 0 : lines.filter((l) => l.kept).length,
        decidedBy: b.decidedBy, decidedOn: b.decidedOn };
    }
    // A batch's lines with their current cost, flags and, while it waits, the line ticked to start with for each
    // product, as reviewLines_ gives them.
    function reviewLines(lines, pending) {
      const prices = currentPrices();
      const keys = productKeys();
      const count = {};
      lines.forEach((l) => { count[l.key] = (count[l.key] || 0) + 1; });
      const out = lines.map((l) => {
        const current = Object.prototype.hasOwnProperty.call(prices, l.key) ? prices[l.key] : null;
        const flags = [];
        if (current && current.currency === l.currency && Math.abs(l.cost / current.cost - 1) > PRICES.flag) flags.push('change');
        if (count[l.key] > 1) flags.push('twice');
        if (current && l.date < current.date) flags.push('older');
        if (normPart(l.part) !== normPart(l.model)) flags.push('partial');
        if (!keys.has(l.key)) flags.push('gone');
        if (l.curFrom === 'header') flags.push('header');
        if (l.curFrom === 'sender') flags.push('chosen');
        return { n: l.n, key: l.key, maker: l.maker, model: l.model, cost: l.cost, currency: l.currency, date: l.date, ref: l.ref, file: l.file, text: l.text,
          part: l.part || '', sheet: l.sheet || '', row: l.row || 0, curFrom: l.curFrom || '', kept: !!l.kept, current, flags };
      });
      if (pending) {
        const best = {};
        out.forEach((l) => {
          if (l.flags.includes('partial') || l.flags.includes('gone')) return;
          if (!best[l.key] || l.date >= best[l.key].date) best[l.key] = l;
        });
        out.forEach((l) => { l.tick = best[l.key] === l; });
      }
      return out;
    }
    function everyone() {
      db.staff = db.staff || {};
      const list = Object.keys(db.staff).map((email) => Object.assign({ email }, db.staff[email]));
      const p = mine();
      if (p) list.push(Object.assign({ email: user.email, lastSignIn: now() }, p));
      return list;
    }
    const row = (x) => ({
      email: x.email, name: x.name || '', title: x.title || '', dept: x.dept, position: x.position || '', approved: x.approved || '',
      approvedDept: x.approvedDept || '', approvedBy: x.approvedBy || '', approvedOn: x.approvedOn || '', note: x.positionNote || '',
      lastSignIn: x.lastSignIn || '', pending: pendingOf(x), blocked: x.access === 'blocked',
      // The demo user is the demo's one approver, so its one administrator.
      admin: x.email === user.email, level: x.email === user.email ? DEMO_LEVEL : levelOf(x),
      status: x.access === 'blocked' ? 'blocked' : pendingOf(x) ? 'pending' : x.approved ? 'approved' : x.email === user.email ? 'admin' : 'none'
    });
    // An approver never decides their own position or access.
    function other(email) {
      if (email === user.email) throw fail('e_own_position');
      const p = (db.staff || {})[email];
      if (!p) throw fail('e_no_person');
      return p;
    }
    // As in the backend: a decision is refused when the request changed after the page showed it.
    function asSeen(p, seen) {
      if (!seen || String(seen.position || '') !== String(p.position || '') || String(seen.dept || '') !== String(p.dept || '')) throw fail('e_person_moved');
    }
    const peopleOn = (j) => {
      const all = {};
      for (const x of everyone()) all[x.email] = { email: x.email, name: x.name || '', position: x.approved || '' };
      return [j.sentBy].concat(j.team).map((email) => all[email] || { email, name: '', position: '' });
    };
    const pubShare = (s) => Object.assign(clone(s), { follow: s.v === -1, active: !s.revoked && Date.parse(s.expires) > Date.now() });
    const dateGiven = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) ? d : todayIso());
    // As the backend's timing_: the time a project has been with the takeoff team, in seconds, in all and by
    // stage, with the clock stopped while a released version is with the team. The manual check is not timed.
    function timing(j) {
      const ms = { wait: 0, count: 0, appcheck: 0, ask: 0 };
      let stage = 'wait';
      let from = Date.parse(j.sentOn);
      if (isNaN(from)) return { took: 0, stage: '', since: '', wait: 0, count: 0, appcheck: 0, ask: 0 };
      for (const a of j.activity || []) {
        let to = stage;
        if (a.kind === 'counting' || a.kind === 'sentback') to = 'count';
        else if (a.kind === 'appcheck') to = 'appcheck';
        else if (a.kind === 'answers') to = stage === 'ask' && !a.left ? 'count' : stage;
        else if (a.kind === 'issue') to = stage || 'count';
        else if (a.kind === 'questions') to = stage === '' ? '' : 'ask';
        else if (a.kind === 'draft' || a.kind === 'held') to = 'ask';
        else if (a.kind === 'draftclear' || a.kind === 'heldclear') to = stage === 'ask' ? 'count' : stage;
        else if (a.kind === 'ready') to = 'check';
        else if (a.kind === 'released' || a.kind === 'closed') to = '';
        if (to === stage) continue;
        const at = Math.max(from, Date.parse(a.at) || from);
        if (stage && stage !== 'check') ms[stage] += at - from;
        stage = to;
        from = at;
      }
      const out = { took: 0, stage, since: stage && stage !== 'check' ? iso(from) : '' };
      // The total is the app's own time, its check included; waiting for answers is left out and the manual check
      // is not measured, as on the backend.
      for (const k of Object.keys(ms)) out[k] = Math.round(ms[k] / 1000);
      out.took = out.wait + out.count + out.appcheck;
      return out;
    }
    const measure = (j) => {
      const first = j.versions[0];
      if (!first || !first.lines) return null;
      const last = j.versions[j.versions.length - 1];
      return { v1: first.lines, changed: Math.max(0, Math.abs((last.lines || 0) - first.lines)) };
    };

    // As the backend's hourly and daily jobs: a version's files go once its 24 or 72 hours from its first opening
    // are up, the BOQ workbook staying, and a released project nobody confirms goes 30 days after its latest
    // version was first opened.
    const keptHours = (x) => (x && x.keepHours === 72 ? 72 : 24);
    function purge() {
      const t = Date.now();
      let changed = false;
      for (const j of db.jobs) {
        for (const v of j.versions) {
          // The latest version of a closed project stays until the project is deleted.
          if (j.status === 'closed' && v === j.versions[j.versions.length - 1]) continue;
          if (!v.receivedOn || v.filesGoneOn || Date.parse(v.receivedOn) + keptHours(v) * 3600000 > t) continue;
          const at = now();
          for (const f of v.files) if (!f.keep) f.gone = at;
          v.filesGoneOn = at;
          act(j, { kind: 'filesgone', v: v.v });
          db.log.push({ at, email: '', action: 'version files deleted', job: j.id, detail: 'V' + v.v });
          changed = true;
        }
      }
      const latest = (j) => j.versions[j.versions.length - 1];
      // A project confirmed since files go at confirmation stays listed without files.
      const due = (j) => (finished(j) && !j.filesDeletedOn && new Date(j.deleteOn).getTime() <= t && !j.keepForTesting)
        || (j.status === 'ready' && j.releasedOn && latest(j) && latest(j).receivedOn
          && Date.parse(latest(j).receivedOn) + cfg.unconfirmedDeleteDays * DAY <= t);
      const gone = db.jobs.filter(due);
      for (const j of gone) {
        const confirmed = j.status === 'confirmed';
        const closed = j.status === 'closed';
        db.records.unshift(recordOf(j, now()));
        db.shares = db.shares.filter((s) => s.job !== j.id);
        db.log.push({ at: now(), email: '', action: 'files deleted', job: j.id, detail: confirmed ? 'confirmed' : closed ? 'closed' : 'not confirmed' });
      }
      if (gone.length) db.jobs = db.jobs.filter((j) => !gone.includes(j));
      if (gone.length || changed) commit();
    }

    // The line Records keeps for a project whose files are deleted.
    function recordOf(j, at) {
      const confirmed = j.status === 'confirmed';
      const closed = j.status === 'closed';
      const skipped = j.versions.filter((v) => v.checkSkipped).map((v) => 'V' + v.v);
      return {
        id: j.id, project: j.project, sentBy: j.sentBy, team: j.team, sentOn: j.sentOn, confirmedOn: confirmed ? j.confirmedOn : '',
        deletedOn: at, lastVersion: j.versions.length, reason: confirmed ? 'confirmed' : closed ? 'closed' : 'unconfirmed',
        scope: j.scope, v1Lines: j._acc ? j._acc.v1 : 0, changed: j._acc ? j._acc.changed : 0,
        summary: j.project + ', project ' + j.id + '.\nScope: ' + j.scope.join(', ') + '.\nLast version V' + j.versions.length + '.'
          + (skipped.length ? '\nThe manual check was skipped for ' + skipped.join(', ') + '.' : '')
          + (confirmed ? (j.filesDeletedOn ? '\nFiles deleted when receipt was confirmed.' + (j.keepForTesting ? ' Drawings kept for testing.' : '') : '')
            : closed ? '\nClosed by ' + (j.closedBy || 'the team') + ' on ' + j.closedOn + ', without a confirmed count.' + (j.closeNote ? ' Note: ' + j.closeNote : '')
            : '\nNobody confirmed receipt, so the project was deleted ' + cfg.unconfirmedDeleteDays + ' days after the latest version was first opened.')
      };
    }
    // As the backend at confirmation: every file of the project goes at once, the BOQ and the two lists too, and
    // the record is written. The project stays listed without files, and its shares open nothing.
    function deleteNow(j) {
      const at = now();
      j.filesDeletedOn = at;
      j.deleteOn = '';
      for (const f of j.files) if (!f.gone) f.gone = at;
      if (!j.inputGone) j.inputGone = at;
      for (const v of j.versions) {
        for (const f of v.files) if (!f.gone) f.gone = at;
        if (!v.filesGoneOn) v.filesGoneOn = at;
      }
      for (const q of j.questions) if (q.files) q.files = [];
      delete j.symbolList; delete j.symbolMarks; delete j.queryList; delete j.queryAnswers;
      db.records.unshift(recordOf(j, at));
      db.log.push({ at, email: '', action: 'files deleted', job: j.id, detail: 'at confirmation' + (j.keepForTesting ? ', drawings kept for testing' : '') });
    }

    // As the backend's eta_: when the first version should be ready, from the files sent, while the project is with
    // the takeoff PC or its first version waits for the manual check. Every project is counted as soon as it is
    // collected, so each estimate stands on its own. A demo project in counting is taken as started when collected.
    function eta(j) {
      const M = ESTIMATE;
      const checking = j.status === 'checking' && j.versions.length === 1;
      if (!(j.versions.length === 0 && AT_PC.includes(j.status)) && !checking) return null;
      const ext = (f) => (f.name.split('.').pop() || '').toLowerCase();
      const d = j.files.filter((f) => f.kind !== 'document');
      const size = (arr) => arr.reduce((a, f) => a + (f.size || 0), 0);
      const pdf = d.filter((f) => ext(f) === 'pdf').length;
      const dwg = d.filter((f) => ext(f) === 'dwg' || ext(f) === 'dxf').length;
      const zips = d.filter((f) => ext(f) === 'zip');
      const sheets = Math.max(1, Math.round(pdf * M.pdfSheets + size(zips) / (M.zipMbPerSheet * 1048576) + dwg * M.dwgSheets));
      const toCount = Math.max(1, Math.round(sheets * M.countShare));
      const h = M.baseHours + M.sheetHours * toCount;
      const collected = j.activity.find((a) => a.kind === 'counting');
      const started = collected && j.status !== 'received' ? collected.at : '';
      const out = {
        read: false, readOn: '', hours: [h * M.sendLow, h * M.sendHigh], sheets, toCount,
        basis: { files: d.length, bytes: size(d), pdf, zip: zips.length, dwg, zipBytes: size(zips) },
        scope: j.scopeFind === 'all' ? 'all' : j.scope, check: j.reviewCheck === true ? 'out' : 'none', checkHours: null,
        started, startWait: M.startWaitHours
      };
      if (checking) return Object.assign(out, { state: 'check' });
      const HOUR = 3600000;
      const sent = Date.parse(j.sentOn) || Date.now();
      const start = started ? Date.parse(started)
        : Math.max(Date.now(), sent + (M.collectHours + sheets * M.readHoursPerSheet + M.startWaitHours) * HOUR);
      const lo = start + out.hours[0] * HOUR;
      const hi = start + out.hours[1] * HOUR;
      out.state = !started ? 'collect' : j.status === 'questions' ? 'asking' : Date.now() > hi ? 'late' : 'counting';
      if (out.state === 'late') return out;
      return Object.assign(out, { from: new Date(lo).toISOString(), by: new Date(hi).toISOString(), total: [(lo - sent) / HOUR, (hi - sent) / HOUR] });
    }

    // Fixes to the marks can be made on the latest version of an open project while its drawings are on the site.
    // While it waits for the manual check only a reviewer fixes it, as on the backend: canEdit stays false then, for a
    // site from before, and canEditCheck is the reviewer's.
    function fixesOf(j, ver) {
      const pages = !ver.filesGoneOn && (ver.pages || []).length > 0;
      const open = (ver.markEdits || []).filter((e) => !e.done && !e.failed && !e.undone);
      const latest = ver.v === j.versions.length;
      // While the next version is being made the fixes close, as the backend does.
      const next = latest && ['received', 'counting', 'questions'].includes(j.status);
      const check = latest && j.status === 'checking';
      const closed = next ? 'next' : check && !user.reviewer ? 'check' : '';
      const can = pages && latest && !finished(j) && !closed;
      return { has: pages, canEdit: can && !check, canEditCheck: can && check,
        due: open.length > 0, held: ver.markHeld || null, pending: open.length, log: ver.fixes || [], closed: latest && !finished(j) ? closed : '', check };
    }
    // The fixes still waiting on a version, a change of type counted once.
    function openFixes(ver) {
      const open = (ver.markEdits || []).filter((e) => !e.done && !e.failed && !e.undone);
      const ids = new Set(open.map((e) => e.id));
      return open.filter((e) => !(e.kind === 'add' && e.pair && ids.has(e.pair))).length;
    }
    // The release that waits for the fixes of the version in the manual check, or null.
    const waitOf = (j) => (j.releaseWait && j.status === 'checking' && j.releaseWait.v === j.versions.length ? j.releaseWait : null);
    function marksOf(j, ver) {
      const s = fixesOf(j, ver);
      return {
        v: ver.v,
        codes: { W01: { label: 'W', colour: '#c92f26' }, AP01: { label: 'AP', colour: '#00808c' } },
        // A mark the demo store names in markCopies ("page|label") is a copy of a symbol counted on another sheet.
        pages: (ver.pages || []).map((p) => ({ page: p.name, label: p.label, sheet: String(p.label).split(' ')[0], w: p.w || 1600, h: p.h || 1131,
          marks: demoSpots(p.label, j.id + p.name).map((x, i) => Object.assign({ label: 'W-' + (i + 1), code: 'W01', n: i + 1, x: x.x, y: x.y },
            (ver.markCopies || []).includes(p.name + '|W-' + (i + 1)) ? { dup: true } : {})) })),
        edits: clone(ver.markEdits || []), due: s.due, held: s.held, canEdit: s.canEdit, canEditCheck: s.canEditCheck, log: s.log, closed: s.closed, check: s.check
      };
    }

    // The count lines of a demo BOQ table, read as the takeoff PC reads them (plan row M18): the takeoff's own layout
    // gives a line per device column from its TOTAL row, and a tab with a quantity column a line per row with a number,
    // under the section above it. Lines on a solution, rack, price, summary or calls tab are not counts, and a key two
    // lines share is left out, as on the backend.
    const lineKey = (section, item) => (String(section || '') + '|' + String(item || '')).toLowerCase().replace(/\s+/g, ' ').trim();
    const QTY_COL = /^(qty|qty\.|quantity|quantities|total qty|الكمية)$/i;
    function demoLines(preview, all) {
      const out = [];
      ((preview && preview.sheets) || []).forEach((s) => {
        const rows = s.rows || [];
        const cell = (r, c) => String((r || [])[c] == null ? '' : r[c]).trim();
        const head = rows.findIndex((r, i) => i < 10 && r.length > 2 && /^floors?$/i.test(cell(r, 0)) && /^sheets?$/i.test(cell(r, 1)));
        if (head >= 0) {
          // The total row says TOTAL in the first column or Grand total in the second, as after ALL in the first.
          const total = rows.findIndex((r, i) => i > head && (/^total/i.test(cell(r, 0)) || /^grand total$/i.test(cell(r, 1))));
          if (total < 0) return;
          rows[head].forEach((h, c) => {
            const q = Number(cell(rows[total], c).replace(/,/g, ''));
            if (c >= 2 && cell(rows[head], c) && !/^total/i.test(cell(rows[head], c)) && q) out.push({ section: s.name, item: cell(rows[head], c), unit: '', qty: q, count: true });
          });
          return;
        }
        // all: the lines of the other tabs too, marked as no count, for the changes from the version before.
        const counts = !/solution|rack|price|cost|summary|calls/i.test(s.name || '');
        if (!counts && !all) return;
        const qh = rows.findIndex((r, i) => i < 40 && r.some((c) => QTY_COL.test(String(c).trim())));
        if (qh < 0) return;
        const qc = rows[qh].findIndex((c) => QTY_COL.test(String(c).trim()));
        let dc = rows[qh].findIndex((c) => /description|البند|الوصف/i.test(String(c)));
        if (dc < 0) dc = rows[qh].findIndex((c) => /item/i.test(String(c)));
        if (dc < 0) dc = Math.max(0, qc - 2);
        const uc = rows[qh].findIndex((c) => /^(unit|uom|الوحدة)$/i.test(String(c).trim()));
        let section = s.name;
        rows.slice(qh + 1).forEach((r) => {
          const desc = cell(r, dc);
          const raw = cell(r, qc).replace(/,/g, '');
          const q = raw === '' ? NaN : Number(raw);
          if (desc && Number.isNaN(q)) section = (s.name + ' / ' + desc).slice(0, 200);
          else if (desc && q) out.push({ section, item: desc, unit: uc >= 0 ? cell(r, uc) : '', qty: q, count: counts });
        });
      });
      return out;
    }
    function linesOf(ver) {
      const lines = demoLines(ver.preview);
      const seen = {};
      lines.forEach((l) => { const k = lineKey(l.section, l.item); seen[k] = (seen[k] || 0) + 1; });
      return lines.filter((l) => seen[lineKey(l.section, l.item)] === 1).map((l) => Object.assign({ key: lineKey(l.section, l.item) }, l));
    }
    const lineOpen = (e) => e.kind !== 'right' && !e.done && !e.failed && !e.undone;
    // The marks on a version's count lines, as the backend's linesSummary_ gives them. The demo has no takeoff PC, so
    // the marks and the corrected BOQs wait.
    function checkOf(j, ver) {
      const edits = ver.lineEdits || [];
      const ups = ver.lineUploads || [];
      const next = ver.v === j.versions.length && ['received', 'counting', 'questions'].includes(j.status);
      return {
        canEdit: !!ver.preview && linesOf(ver).length > 0 && ver.v === j.versions.length && !finished(j) && j.status !== 'checking' && !next,
        due: edits.some(lineOpen) || ups.some((u) => u.state === 'due'), held: ver.linesHeld || null, pending: edits.filter(lineOpen).length,
        edits: clone(edits), uploads: clone(ups), log: clone(ver.lineLog || []),
        closed: ver.v !== j.versions.length || finished(j) ? '' : j.status === 'checking' ? 'check' : next ? 'next' : ''
      };
    }
    function mustMarkLines(j, ver) {
      const c = checkOf(j, ver);
      if (!c.canEdit) throw fail(c.closed === 'next' ? 'e_fix_next' : 'e_state');
    }
    // A version's typed count block: in the demo, rows an example gives its version (ver.counts).
    const countRows = (ver) => (ver.counts && Array.isArray(ver.counts.rows) ? ver.counts.rows : null);

    function version(j, v) {
      const ver = j.versions.find((x) => x.v === v);
      if (!ver) throw fail('e_not_found');
      return ver;
    }

    // As in the backend: a released version is received the first time its sender or a collaborator opens it or
    // downloads one of its files. Its files' 24 or 72 hours start then.
    function noteReceipt(j, ver) {
      if (ver.receivedOn || (j.sentBy !== user.email && !j.team.includes(user.email))) return;
      if (ver.replaced || (j.status === 'checking' && ver.v === j.versions.length)) return;
      ver.receivedOn = now();
      act(j, { kind: 'received', v: ver.v, by: user.email });
    }

    async function pretendRead(size, onProgress) {
      const total = Math.max(size, 1);
      for (let step = 1; step <= 6; step++) {
        if (onProgress) onProgress(Math.round((total * step) / 6), total);
        await new Promise((r) => setTimeout(r, 60));
      }
    }
    // The project as its page shows it, as the backend's getJob gives it.
    const jobPage = (j) => Object.assign(pub(j), { shares: db.shares.filter((s) => s.job === j.id).map(pubShare), people: peopleOn(j), access: 'own' });

    return {
      mode: 'demo',
      async me() {
        // Sign in opens the demo straight into the example projects, so the demo user starts with their details
        // filled in and the current rules accepted. Their position request waits, as it would after the form.
        if (!user.guest) {
          db.profiles = db.profiles || {};
          const had = db.profiles[user.email];
          if (!had) {
            db.profiles[user.email] = {
              name: user.name || 'Demo user', position: 'presales-engineer', dept: 'Presales', mobile: '', office: '',
              emailUpdates: 'all', termsVersion: cfg.termsVersion, acceptedOn: now(), savedOn: now(), title: '',
              approved: '', approvedDept: '', approvedBy: '', approvedOn: '', positionNote: ''
            };
            db.peopleLog.push({ at: now(), by: user.email, person: user.email, action: 'position requested' });
            commit();
          } else if (had.termsVersion !== cfg.termsVersion || !had.acceptedOn) {
            had.termsVersion = cfg.termsVersion;
            had.acceptedOn = had.acceptedOn || now();
            commit();
          }
        }
        const p = mine();
        return wait(Object.assign({}, user, { approver: true, level: DEMO_LEVEL, profile: p ? withState(p) : null }));
      },
      async saveProfile(profile) {
        // The demo user is an approver, so an administrator, and may hold no position.
        if (!positionOf(profile.position) && profile.position !== '') throw fail('e_bad_request');
        db.profiles = db.profiles || {};
        const old = db.profiles[user.email] || {};
        // The team: a details form from before teams leaves it as it was.
        const unit = profile.unit === undefined ? old.unit || '' : String(profile.unit || '');
        if (unit && !(cfg.units || []).some((u) => u.id === unit)) throw fail('e_bad_request');
        const p = Object.assign({}, profile, {
          savedOn: now(), title: old.title || '', unit,
          approved: old.approved || '', approvedDept: old.approvedDept || '', approvedBy: old.approvedBy || '', approvedOn: old.approvedOn || '',
          positionNote: pendingOf(Object.assign({}, old, profile)) && (profile.position !== old.position || profile.dept !== old.dept) ? '' : old.positionNote || ''
        });
        delete p.lastSignIn;
        if (pendingOf(p) && !pendingOf(old)) db.peopleLog.push({ at: now(), by: user.email, person: user.email, action: old.approved ? 'change requested' : 'position requested' });
        db.profiles[user.email] = p;
        commit();
        return wait(withState(p));
      },
      // The team on its own, as the one-time question on the send form sets it.
      async setUnit(unit) {
        const u = String(unit || '');
        if (u && !(cfg.units || []).some((x) => x.id === u)) throw fail('e_bad_request');
        db.profiles = db.profiles || {};
        const p = Object.assign({}, db.profiles[user.email] || {}, { unit: u });
        db.profiles[user.email] = p;
        commit();
        return wait(withState(p));
      },
      async staffDirectory() {
        return wait(everyone().filter((x) => x.access !== 'blocked').map((x) => ({ email: x.email, name: x.name, position: x.approved })));
      },
      async listPeople() {
        return wait(everyone().map(row).sort((a, b) => (a.pending === b.pending ? a.name.localeCompare(b.name) : a.pending ? -1 : 1)));
      },
      async approvePosition(email, position, seen) {
        const p = other(email);
        asSeen(p, seen);
        const want = position || p.position;
        if (!positionOf(want)) throw fail('e_bad_request');
        const different = !!position && position !== p.position;
        Object.assign(p, { position: want, approved: want, approvedDept: p.dept, approvedBy: user.email, approvedOn: now(), positionNote: '' });
        db.peopleLog.push({ at: now(), by: user.email, person: email, action: different ? 'set a different position' : 'approved' });
        commit();
        return wait(row(Object.assign({ email }, p)));
      },
      async rejectPosition(email, reason, seen) {
        const p = other(email);
        const why = String(reason || '').trim();
        if (!why || why.length > 200) throw fail('e_bad_request');
        asSeen(p, seen);
        if (!pendingOf(p)) throw fail('e_person_moved');
        if (p.approved) { p.position = p.approved; p.dept = p.approvedDept || p.dept; } else p.position = '';
        p.positionNote = why;
        db.peopleLog.push({ at: now(), by: user.email, person: email, action: 'rejected', detail: why });
        commit();
        return wait(row(Object.assign({ email }, p)));
      },
      async blockPerson(email, blocked) {
        const p = other(email);
        p.access = blocked ? 'blocked' : '';
        // Block ends the shares the person made that are still running, as on the backend (plan row N7).
        const ending = blocked ? db.shares.filter((s) => s.by === email && !s.revoked && Date.parse(s.expires) > Date.now()) : [];
        for (const s of ending) {
          s.revoked = now();
          const j = db.jobs.find((x) => x.id === s.job);
          if (j) act(j, { kind: 'unshared', by: user.email, to: s.email });
        }
        db.peopleLog.push(Object.assign({ at: now(), by: user.email, person: email, action: blocked ? 'blocked' : 'unblocked' },
          ending.length ? { detail: ending.length === 1 ? '1 share ended' : ending.length + ' shares ended' } : {}));
        commit();
        return wait(row(Object.assign({ email }, p)));
      },
      async signOutAll() { return wait({ ok: true }); },
      async endSession() { return wait({ ok: true }); },
      // Each project as the backend lists it, with how the person reaches it: in the demo always as their own.
      async listJobs() { purge(); return wait(db.jobs.filter(canSee).map((j) => Object.assign(pub(j), { access: 'own' }))); },
      async getJob(id) {
        purge();
        return wait(jobPage(find(id)));
      },
      // The project page in one answer: what getJob, getQueries and getSymbols give.
      async getJobPage(id) {
        purge();
        const j = find(id);
        return wait({ job: jobPage(j), queries: queriesOf(j), symbols: symbolsOf(j) });
      },
      // The demo's takeoff PC is always in touch.
      async serviceStatus() {
        return wait({ worker: { seenOn: iso(Date.now() - 20 * 60000), stale: false, hours: cfg.workerStaleHours } });
      },
      reportError() { return Promise.resolve({ kept: false }); },
      async listRecords() {
        purge();
        return wait(db.records.filter((r) => user.reviewer || r.sentBy === user.email || (r.team || []).includes(user.email))
          .map((r) => ({ id: r.id, project: r.project, sentBy: r.sentBy, sentOn: r.sentOn, confirmedOn: r.confirmedOn, deletedOn: r.deletedOn, lastVersion: r.lastVersion, reason: r.reason, summary: r.summary })));
      },
      async accuracy() {
        if (!user.reviewer) throw fail('e_reviewer');
        const items = db.records.filter((r) => r.reason === 'confirmed' && r.v1Lines > 0).map((r) => ({ scope: r.scope, lines: r.v1Lines, changed: r.changed }))
          .concat(db.jobs.filter((j) => j.status === 'confirmed' && j._acc && !j.filesDeletedOn).map((j) => ({ scope: j.scope, lines: j._acc.v1, changed: j._acc.changed })));
        const by = {};
        const all = { projects: 0, lines: 0, changed: 0 };
        for (const it of items) {
          all.projects++; all.lines += it.lines; all.changed += Math.min(it.changed, it.lines);
          for (const s of it.scope) {
            by[s] = by[s] || { projects: 0, lines: 0, changed: 0 };
            by[s].projects++; by[s].lines += it.lines; by[s].changed += Math.min(it.changed, it.lines);
          }
        }
        return wait({ all, bySystem: cfg.scopes.filter((s) => by[s]).map((s) => Object.assign({ system: s }, by[s])) });
      },
      async jobAccess(id) {
        find(id);
        return wait(db.log.filter((r) => r.job === id).slice().sort((a, b) => (a.at < b.at ? 1 : -1)));
      },

      // Each product carries its current unit cost only for those who may see prices, as on the backend.
      async listProducts() {
        const see = seesPrices();
        const prices = see ? currentPrices() : {};
        const products = db.products.map((p) => {
          const x = prices[priceKey(p)];
          return x ? Object.assign({}, p, { price: { cost: x.cost, currency: x.currency, date: x.date, ref: x.ref, sentBy: x.sentBy, approvedBy: x.approvedBy } }) : p;
        });
        const waiting = user.reviewer ? priceStore().batches.filter((b) => b.status === 'pending').length : 0;
        return wait({ products, canEdit: !!user.reviewer, canSendPrices: see, canDecidePrices: !!user.reviewer, pricesWaiting: waiting });
      },
      // A batch of unit costs for a reviewer's approval, refused whole at its first bad line, as sendPrices_ does.
      async sendPrices(files, lines) {
        if (!seesPrices()) throw fail('e_refused');
        const bad = (why, line) => fail('e_prices', line == null ? { why } : { why, line });
        const list = Array.isArray(lines) ? lines : [];
        // Each text is cut to its limit, so a length never refuses a batch.
        const names = (Array.isArray(files) ? files : []).map((x) => priceText(x).slice(0, 200));
        if (!list.length || list.length > PRICES.lines) throw bad('p_lines');
        if (names.length > PRICES.files) throw bad('p_files');
        const waiting = priceStore().batches.filter((b) => b.status === 'pending');
        if (waiting.filter((b) => b.sentBy === user.email).length >= PRICES.waitOwn) throw fail('e_prices', { why: 'p_wait_own', n: PRICES.waitOwn });
        if (waiting.length >= PRICES.waitAll) throw fail('e_prices', { why: 'p_wait_all', n: PRICES.waitAll });
        const byKey = {};
        db.products.forEach((p) => { byKey[priceKey(p)] = p; });
        const latest = dayIso(Date.now() + DAY);
        const id = 'pb' + Array.from({ length: 10 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
        const rows = list.map((raw, i) => {
          const l = raw && typeof raw === 'object' ? raw : {};
          const p = Object.prototype.hasOwnProperty.call(byKey, String(l.key)) ? byKey[String(l.key)] : null;
          if (!p) throw bad('p_product', i);
          if (typeof l.cost !== 'number' || !isFinite(l.cost) || l.cost <= 0 || l.cost >= 10000000) throw bad('p_cost', i);
          const currency = String(l.currency == null ? '' : l.currency);
          if (!PRICES.currencies.includes(currency)) throw bad('p_currency', i);
          const date = String(l.date == null ? '' : l.date);
          if (!realDay(date) || date < '2000-01-01' || date > latest) throw bad('p_date', i);
          const row = Number(l.row);
          return { batch: id, n: i + 1, key: priceKey(p), maker: p.maker, model: p.model, cost: l.cost, currency, date, ref: priceText(l.ref).slice(0, 80), file: priceText(l.file).slice(0, 200),
            text: priceText(l.text).slice(0, PRICES.text), kept: false, part: priceText(l.part).slice(0, 200), sheet: priceText(l.sheet).slice(0, 200),
            row: Number.isInteger(row) && row >= 1 && row <= 1048576 ? row : 0, curFrom: l.curFrom === 'header' || l.curFrom === 'sender' ? l.curFrom : '' };
        });
        const named = names.length ? names : [...new Set(rows.map((r) => r.file).filter(Boolean))];
        const st = priceStore();
        st.lines.push(...rows);
        st.batches.push({ id, status: 'pending', sentBy: user.email, sentOn: now(), files: named, decidedBy: '', decidedOn: '' });
        logIt('prices sent', '', linesText(rows.length) + ' sent');
        commit();
        return wait({ batch: id, lines: rows.length });
      },
      // Every batch that waits, newest first, with its lines, then the last 20 decided as one line each, as
      // listPriceBatches_ gives them.
      async listPriceBatches() {
        if (!user.reviewer) throw fail('e_reviewer');
        const st = priceStore();
        const newest = (field) => (a, b) => (a[field] < b[field] ? 1 : a[field] > b[field] ? -1 : 0);
        const pending = st.batches.filter((b) => b.status === 'pending').sort(newest('sentOn'));
        const decided = st.batches.filter((b) => b.status !== 'pending').sort(newest('decidedOn')).slice(0, 20);
        return wait({
          batches: pending.map((b) => Object.assign(batchSummary(b), { lines: reviewLines(priceBatch(b.id).lines, true) })).concat(decided.map(batchSummary))
        });
      },
      // One batch with its lines, as getPriceBatch_ gives it.
      async getPriceBatch(id) {
        if (!user.reviewer) throw fail('e_reviewer');
        const { batch, lines } = priceBatch(id);
        return wait(Object.assign(batchSummary(batch), { lines: reviewLines(lines, batch.status === 'pending') }));
      },
      // As decidePrices_: two lines for one product are refused, naming them; a line whose product is gone is not
      // applied, and with none left the approval is refused.
      async decidePrices(id, decision, keep) {
        if (!user.reviewer) throw fail('e_reviewer');
        if (decision !== 'approve' && decision !== 'reject') throw fail('e_bad_request');
        const { batch, lines } = priceBatch(id);
        if (batch.status !== 'pending') throw fail('e_state');
        let applied = [];
        let gone = 0;
        if (decision === 'approve') {
          const want = {};
          (Array.isArray(keep) ? keep : []).forEach((n) => { want[Number(n)] = true; });
          const ticked = lines.filter((l) => want[l.n]);
          if (!ticked.length) throw fail('e_prices', { why: 'p_none' });
          const byKey = {};
          ticked.forEach((l) => { (byKey[l.key] = byKey[l.key] || []).push(l.n); });
          const twice = Object.keys(byKey).filter((k) => byKey[k].length > 1).flatMap((k) => byKey[k]).sort((a, b) => a - b);
          if (twice.length) throw fail('e_prices', { why: 'p_twice', lines: twice });
          const keys = productKeys();
          applied = ticked.filter((l) => keys.has(l.key));
          gone = ticked.length - applied.length;
          if (!applied.length) throw fail('e_prices', { why: 'p_gone', lines: ticked.map((l) => l.n) });
          const apply = new Set(applied.map((l) => l.n));
          lines.forEach((l) => { l.kept = apply.has(l.n); });
        }
        Object.assign(batch, { status: decision === 'approve' ? 'approved' : 'rejected', decidedBy: user.email, decidedOn: now() });
        if (decision === 'approve') logIt('prices approved', '', linesText(applied.length) + ' kept' + (gone ? ', ' + gone + ' no longer on the list' : ''));
        else logIt('prices rejected', '', linesText(lines.length));
        commit();
        return wait({ id, status: batch.status, kept: applied.length, gone });
      },
      // Each product of the batch goes back to the cost it had before, unless a later batch changed it since.
      async undoPrices(id) {
        if (!user.reviewer) throw fail('e_reviewer');
        const { batch, lines } = priceBatch(id);
        if (batch.status !== 'approved') throw fail('e_state');
        Object.assign(batch, { status: 'undone', decidedBy: user.email, decidedOn: now() });
        logIt('prices undone', '', linesText(lines.filter((l) => l.kept).length));
        commit();
        return wait({ id, status: 'undone' });
      },
      async saveProduct(p) {
        if (!user.reviewer) throw fail('e_reviewer');
        const c = cleanProduct(p);
        if (c.error) throw fail('e_product', { why: c.error });
        const key = (x) => (x.maker + '|' + x.model).toLowerCase();
        if (db.products.some((x) => key(x) === key(c.product) && x.id !== p.id)) throw fail('e_product', { why: 'p_duplicate' });
        if (p.id) {
          const at = db.products.findIndex((x) => x.id === p.id);
          if (at < 0) throw fail('e_not_found');
          db.products[at] = Object.assign({ id: p.id, by: user.email, on: now() }, c.product);
        } else {
          db.products.push(Object.assign({ id: 'pd' + Date.now().toString(36), by: user.email, on: now() }, c.product));
        }
        commit();
        return wait(db.products);
      },
      async deleteProducts(ids) {
        if (!user.reviewer) throw fail('e_reviewer');
        db.products = db.products.filter((p) => !ids.includes(p.id));
        commit();
        return wait(db.products);
      },
      async importProducts(rows, mode, onProgress) {
        if (!user.reviewer) throw fail('e_reviewer');
        if (mode === 'replace') db.products = [];
        const key = (x) => (x.maker + '|' + x.model).toLowerCase().replace(/\s+/g, ' ');
        const at = {};
        db.products.forEach((p, i) => { at[key(p)] = i; });
        const seen = {};
        const skipped = [];
        const warnings = [];
        let added = 0;
        let updated = 0;
        rows.forEach((raw, i) => {
          const row = raw.row || i + 1;
          const c = cleanProduct(raw);
          if (c.error) { skipped.push({ row, why: c.error }); return; }
          const k = key(c.product);
          if (seen[k]) { skipped.push({ row, why: 'p_twice' }); return; }
          seen[k] = true;
          const odd = repeatedWord(c.product);
          if (odd && warnings.length < 200) warnings.push({ row, why: 'p_repeated', text: odd });
          if (at[k] != null) {
            db.products[at[k]] = Object.assign({}, db.products[at[k]], c.product, { by: user.email, on: now() });
            updated++;
          } else {
            db.products.push(Object.assign({ id: 'pd' + Date.now().toString(36) + i, by: user.email, on: now() }, c.product));
            added++;
          }
        });
        if (onProgress) onProgress(rows.length, rows.length);
        commit();
        return wait({ added, updated, skipped: skipped.slice(0, 200), skippedCount: skipped.length, warnings, total: db.products.length }, 300);
      },

      async createJob(meta, files, onProgress) {
        const id = 'DC-' + String(db.seq++).padStart(4, '0');
        const total = files.reduce((s, x) => s + x.file.size, 0) || 1;
        // Demo only: pretend to upload so the progress bar can be seen. No file leaves the browser.
        for (let step = 0; step <= 10; step++) {
          if (onProgress) onProgress(Math.round((total * step) / 10), total);
          await new Promise((r) => setTimeout(r, 80));
        }
        const given = dateGiven(meta.dateGiven);
        if (meta.legend && !['yes', 'no', 'unsure'].includes(meta.legend)) throw fail('e_bad_request');
        if (meta.rfp && !['yes', 'no'].includes(meta.rfp)) throw fail('e_bad_request');
        const keepHours = meta.keepHours == null || meta.keepHours === '' ? 24 : Number(meta.keepHours);
        if (![24, 72].includes(keepHours)) throw fail('e_bad_request');
        const scopeFind = meta.scopeFind === 'all' ? 'all' : '';
        const specsFrom = meta.specsFrom === 'documents' ? 'documents' : '';
        if (specsFrom && meta.rfp !== 'yes' && !files.some((x) => x.kind === 'document') && !meta.docsLater) throw fail('e_bad_request');
        const unit = meta.unit == null ? '' : String(meta.unit);
        if (unit && !(cfg.units || []).some((u) => u.id === unit)) throw fail('e_bad_request');
        // As the backend: the drawings come now or later, never both and never neither. A project with its drawings to
        // follow waits for them, away from the takeoff PC, until they are added.
        if (files.some((x) => x.kind === 'drawing') === !!meta.drawingsLater) throw fail('e_bad_request');
        const later = [meta.drawingsLater ? 'drawings' : '', meta.docsLater ? 'documents' : ''].filter(Boolean);
        const job = {
          id, project: meta.project, client: meta.client, dateGiven: given, sentBy: user.email, team: meta.team,
          sentOn: now(), due: meta.due ? new Date(meta.due + 'T00:00:00Z').toISOString() : '', scope: meta.scope, scopeFind,
          specs: specsFrom ? {} : meta.specs, specsFrom, products: meta.products || {}, notes: meta.notes, legend: meta.legend || '', rfp: meta.rfp || '', keepHours,
          reviewCheck: meta.reviewCheck === true, status: later.includes('drawings') ? 'awaiting' : 'received', unit, later,
          files: files.map((x) => ({ name: x.file.name, size: x.file.size, kind: x.kind })),
          versions: [], questions: [], issues: [], keepForTesting: false,
          activity: [Object.assign({ at: now(), kind: 'sent', by: user.email, date: given }, later.length ? { later } : {})]
        };
        db.jobs.unshift(job);
        logIt('project sent', id, files.length + ' files');
        commit();
        return wait(pub(job));
      },

      async setTeam(id, team) {
        const j = find(id);
        if (j.sentBy !== user.email && !user.reviewer) throw fail('e_refused');
        if (team.some((m) => !companyEmail(m))) throw fail('e_bad_request');
        j.team = team.filter((m) => m !== j.sentBy);
        act(j, { kind: 'team', by: user.email });
        logIt('collaborators changed', id, j.team.join(', '));
        commit();
        return this.getJob(id);
      },

      // As the backend's editDetails_: the sender or a reviewer changes what was sent with the project, with the send
      // form's checks. Each change goes in the activity with the old and new value. A change to what is counted waits
      // while a version is with the manual check, and once a version is out it asks for the next.
      async editDetails(id, meta) {
        const j = find(id);
        if (!mayDecide(j)) throw fail('e_refused');
        if (finished(j)) throw fail('e_state');
        const m = meta && typeof meta === 'object' ? meta : {};
        const has = (k) => Object.prototype.hasOwnProperty.call(m, k);
        const shown = (x) => {
          const notes = String(x.notes || '');
          return {
            project: x.project, client: x.client || '', unit: x.unit || '', dateGiven: x.dateGiven || '', due: String(x.due || '').slice(0, 10),
            scope: x.scopeFind === 'all' ? 'all' : x.scope.slice(), legend: x.legend || '', rfp: x.rfp || '',
            specs: x.specsFrom === 'documents' ? 'documents' : clone(x.specs || {}), products: clone(x.products || {}),
            notes: notes.length > 300 ? notes.slice(0, 300) + ' ...' : notes
          };
        };
        const key = (v) => (v == null ? '' : Array.isArray(v) ? JSON.stringify(v.map(String).sort())
          : typeof v === 'object' ? JSON.stringify(Object.keys(v).sort().map((k) => [k, key(v[k])])) : String(v));
        const n = clone(j);
        if (has('project')) n.project = cleanText(m.project, 120, true);
        if (has('client')) n.client = cleanText(m.client, 120);
        if (has('notes')) n.notes = cleanText(m.notes, 4000);
        if (has('legend')) { if (!['yes', 'no', 'unsure'].includes(m.legend)) throw fail('e_bad_request'); n.legend = m.legend; }
        if (has('rfp')) { if (!['yes', 'no'].includes(m.rfp)) throw fail('e_bad_request'); n.rfp = m.rfp; }
        if (has('unit')) {
          n.unit = String(m.unit || '');
          if (n.unit && !(cfg.units || []).some((u) => u.id === n.unit)) throw fail('e_bad_request');
        }
        const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Date.parse(v));
        // A date chosen long ago stays as it was: only a new one is checked.
        if (has('dateGiven') && m.dateGiven !== j.dateGiven) {
          if (!isDay(m.dateGiven) || Math.abs(Date.parse(m.dateGiven) - Date.now()) > 366 * DAY) throw fail('e_bad_request');
          n.dateGiven = m.dateGiven;
        }
        if (has('due') && String(m.due || '') !== String(j.due || '').slice(0, 10)) {
          if (m.due && (!isDay(m.due) || m.due < todayIso() || Date.parse(m.due) > Date.now() + 366 * DAY)) throw fail('e_bad_request');
          n.due = m.due ? new Date(m.due + 'T00:00:00Z').toISOString() : '';
        }
        if (has('scopeFind')) n.scopeFind = m.scopeFind === 'all' ? 'all' : '';
        if (has('scope')) {
          if (!Array.isArray(m.scope) || m.scope.some((x) => !cfg.scopes.includes(x))) throw fail('e_bad_request');
          n.scope = cfg.scopes.filter((x) => m.scope.includes(x));
        }
        if (n.scopeFind === 'all') n.scope = cfg.scopes.slice();
        if (!n.scope.length) throw fail('e_bad_request');
        if (has('specsFrom')) n.specsFrom = m.specsFrom === 'documents' ? 'documents' : '';
        if (has('specs')) {
          const s = m.specs;
          if (!s || typeof s !== 'object' || Array.isArray(s)) throw fail('e_bad_request');
          n.specs = {};
          for (const [k, v] of Object.entries(s)) {
            if (!cfg.specDefaults.some((d) => d.key === k) || typeof v !== 'number' || !isFinite(v) || v < 0) throw fail('e_bad_request');
            n.specs[k] = v;
          }
        }
        if (n.specsFrom === 'documents') n.specs = {};
        if (has('products')) {
          const pr = m.products;
          if (!pr || typeof pr !== 'object' || Array.isArray(pr) || Object.keys(pr).some((k) => !/^[a-z0-9-]{1,40}$/.test(k))) throw fail('e_bad_request');
          n.products = clone(pr);
        }
        if ((has('specsFrom') || has('rfp')) && n.specsFrom && n.rfp !== 'yes' && !j.files.some((f) => f.kind === 'document') && !(j.later || []).includes('documents')) throw fail('e_bad_request');
        const was = shown(j);
        const now1 = shown(n);
        const changes = Object.keys(was).filter((f) => key(was[f]) !== key(now1[f])).map((f) => ({ f, from: was[f], to: now1[f] }));
        if (!changes.length) return this.getJob(id);
        const counted = changes.some((c) => ['scope', 'specs', 'products', 'legend'].includes(c.f));
        if (counted && j.status === 'checking') throw fail('e_check_first');
        for (const k of ['project', 'client', 'notes', 'legend', 'rfp', 'unit', 'dateGiven', 'due', 'scope', 'scopeFind', 'specs', 'specsFrom', 'products']) j[k] = n[k];
        const entry = { kind: 'edited', by: user.email, changes };
        if (j.status === 'ready' && counted) { j.status = 'received'; entry.redo = true; }
        act(j, entry);
        logIt('details changed', id, changes.map((c) => c.f).join(', '));
        commit();
        return this.getJob(id);
      },

      // As the backend's addFiles_ and addFilesDone_: anyone on the project adds drawings or documents, with a short
      // note. A file already on the project is not added again. The first drawings of a project sent without them
      // send it to the takeoff PC; files added once a version is out ask for the next.
      async addFiles(id, files, note, onProgress, kind) {
        const j = find(id);
        if (finished(j)) throw fail('e_state');
        if (j.status === 'checking') throw fail('e_check_first');
        const text = cleanText(note, 1000);
        if (!files.length) throw fail('e_bad_request');
        const ext = (name) => (String(name).match(/\.[^.]+$/) || [''])[0].toLowerCase();
        const drawTypes = cfg.drawingFiles.split(',');
        const docTypes = cfg.documentFiles.split(',');
        const kindOf = (f) => (kind === 'document' || (kind !== 'drawing' && docTypes.includes(ext(f.name)) && !drawTypes.includes(ext(f.name))) ? 'document' : 'drawing');
        if (files.some((f) => !(kindOf(f) === 'document' ? docTypes : drawTypes).includes(ext(f.name)))) throw fail('e_bad_request');
        const have = j.files.map((f) => f.name.toLowerCase());
        const clash = files.filter((f) => have.includes(f.name.toLowerCase())).map((f) => f.name);
        if (clash.length) throw fail('e_file_there', { names: clash.slice(0, 5).join(', ') });
        const total = files.reduce((s, f) => s + f.size, 0) || 1;
        // Demo only: pretend to upload so the progress bar can be seen. No file leaves the browser.
        for (let step = 0; step <= 10; step++) {
          if (onProgress) onProgress(Math.round((total * step) / 10), total);
          await new Promise((r) => setTimeout(r, 40));
        }
        const at = now();
        const added = files.map((f) => ({ name: f.name, size: f.size, kind: kindOf(f), added: at, by: user.email }));
        // As the backend: the files the takeoff PC already has stay marked one by one, and the new ones are on the
        // site until it collects them too.
        if (j.inputGone) {
          j.files.forEach((f) => { f.gone = true; });
          j.inputGone = '';
        }
        j.files.push(...added);
        const nDraw = added.filter((f) => f.kind === 'drawing').length;
        const nDoc = added.length - nDraw;
        j.later = (j.later || []).filter((x) => !(x === 'drawings' && nDraw) && !(x === 'documents' && nDoc));
        const entry = { kind: 'filesadded', by: user.email, n: nDraw, m: nDoc, names: added.slice(0, 20).map((f) => f.name) };
        if (text) entry.note = text;
        if (j.status === 'awaiting') {
          if (nDraw) { j.status = 'received'; j.sentOn = at; }
        } else if (j.status === 'ready') {
          j.status = 'received';
          entry.redo = true;
        }
        act(j, entry);
        logIt('files added', id, entry.names.join(', '));
        commit();
        return this.getJob(id);
      },

      async answerQuestions(id, answers, date) {
        const j = find(id);
        // A ready project takes answers while the PC's questions on it are open, and stays ready.
        if (!(j.status === 'questions' || (j.status === 'ready' && j.questions.some((q) => !q.answer)))) throw fail('e_state');
        const d = dateGiven(date);
        for (const q of j.questions) {
          if (!q.answer && answers[q.id] != null && answers[q.id].trim()) { q.answer = answers[q.id].trim(); q.answerDate = d; }
        }
        act(j, { kind: 'answers', by: user.email, date: d, left: j.questions.filter((q) => !q.answer).length || undefined });
        if (j.questions.every((q) => q.answer) && j.status === 'questions') j.status = 'counting';
        settleDraft(j);
        commit();
        return this.getJob(id);
      },

      async reportIssue(id, text, files, date, concerns) {
        const j = find(id);
        if (finished(j) || j.status === 'checking' || !j.versions.length) throw fail('e_state');
        const body = cleanText(text, 4000);
        const list = concernsOf(j, j.versions.length, concerns, body);
        if (!body && !list.length) throw fail('e_bad_request');
        const d = dateGiven(date);
        const issue = { id: 'i' + (j.issues.length + 1), at: now(), date: d, by: user.email, text: body, files: files.map((x) => ({ name: x.name, size: x.size })) };
        if (list.length) issue.concerns = list;
        j.issues.push(issue);
        act(j, { kind: 'issue', by: user.email, date: d });
        if (j.status === 'ready') j.status = 'counting';
        commit();
        return this.getJob(id);
      },

      async confirmReceipt(id, date) {
        const j = find(id);
        // Only the sender and the collaborators confirm, as on the backend (plan row F10).
        if (j.sentBy !== user.email && !j.team.includes(user.email)) throw fail('e_not_team');
        if (j.status !== 'ready' || (j.versions[j.versions.length - 1] || {}).draft) throw fail('e_state');
        j.status = 'confirmed';
        j.confirmedOn = now();
        j.confirmDate = dateGiven(date);
        j.confirmedBy = user.email;
        act(j, { kind: 'confirmed', by: user.email, date: j.confirmDate });
        deleteNow(j);
        commit();
        return this.getJob(id);
      },

      // As the backend: while fixes to the marks wait, or fixes the takeoff PC skipped (fixSkips) are not let go, the
      // release waits; the demo has no PC to apply them. acceptSkips lets go of the skipped ones; dropFixes takes back
      // the ones still waiting too and releases at once.
      async releaseVersion(id, seen, dropFixes, acceptSkips, skips) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        if (j.status !== 'checking') throw fail('e_state');
        if (seen != null && seen !== j.versions.length) throw fail('e_newer_version');
        const ver = j.versions[j.versions.length - 1];
        // The skipped fixes the page showed: more skipped since are not let go unseen.
        if ((dropFixes === true || acceptSkips === true) && Number.isInteger(skips) && skips !== (ver.fixSkips || 0)) throw fail('e_skips_changed');
        let open = (ver.markEdits || []).filter((e) => !e.done && !e.failed && !e.undone);
        if (open.length && dropFixes === true) {
          if (open.some((e) => e.taken)) throw fail('e_fix_taken');
          const n = openFixes(ver);
          ver.markEdits = ver.markEdits.map((e) => (open.includes(e) ? Object.assign({}, e, { undone: now(), undoneBy: user.email }) : e));
          // With no fix waiting the hold is over, as the backend shows it only while fixes are due.
          delete ver.markHeld;
          act(j, { kind: 'fixesdropped', v: ver.v, by: user.email, n });
          open = [];
        }
        if ((dropFixes === true || acceptSkips === true) && ver.fixSkips) {
          const n = ver.fixSkips;
          ver.markEdits = (ver.markEdits || []).map((e) => (e.failed && !e.undone && !e.accepted ? Object.assign({}, e, { accepted: now(), acceptedBy: user.email }) : e));
          ver.fixSkips = 0;
          act(j, { kind: 'skipsaccepted', v: ver.v, by: user.email, n });
        }
        if (open.length || ver.fixSkips) {
          j.releaseWait = { v: ver.v, by: user.email, at: now() };
          act(j, { kind: 'releasewait', v: ver.v, by: user.email, n: openFixes(ver), s: ver.fixSkips || undefined });
          logIt('release waits for fixes', j.id, 'V' + ver.v);
          commit();
          return this.getJob(id);
        }
        delete j.releaseWait;
        release(j, user.email);
        commit();
        return this.getJob(id);
      },

      async cancelRelease(id, seen) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        if (seen != null && seen !== j.versions.length) throw fail('e_newer_version');
        const w = waitOf(j);
        if (!w) throw fail('e_state');
        delete j.releaseWait;
        act(j, { kind: 'releasecancel', v: w.v, by: user.email });
        logIt('waiting release cancelled', j.id, 'V' + w.v);
        commit();
        return this.getJob(id);
      },

      // As the backend: the sender or a reviewer lets the version waiting for the manual check go to the team as the
      // takeoff PC sent it. The version keeps checkSkipped, and the check stays asked for the versions to come.
      async skipCheck(id, seen) {
        const j = find(id);
        if (!mayDecide(j)) throw fail('e_refused');
        if (j.status !== 'checking') throw fail('e_state');
        if (seen != null && seen !== j.versions.length) throw fail('e_newer_version');
        const v = skipOf(j);
        logIt('manual check skipped', j.id, 'V' + v);
        commit();
        return this.getJob(id);
      },

      // As the backend: the same people close a project from received to ready. A version waiting for the check goes
      // to the team first. The files go deleteAfterDays later, and the project cannot be reopened.
      async closeProject(id, note) {
        const j = find(id);
        if (!mayDecide(j)) throw fail('e_refused');
        if (!['awaiting', 'received', 'counting', 'questions', 'checking', 'ready'].includes(j.status)) throw fail('e_state');
        const text = String(note == null ? '' : note).trim();
        if (text.length > 1000) throw fail('e_bad_request');
        const skipped = j.status === 'checking' ? skipOf(j) : 0;
        j.status = 'closed';
        j.closedOn = now();
        j.closedBy = user.email;
        j.closeNote = text;
        j.deleteOn = new Date(Date.now() + cfg.deleteAfterDays * DAY).toISOString();
        act(j, { kind: 'closed', by: user.email, note: text || undefined });
        if (skipped) logIt('manual check skipped', j.id, 'V' + skipped);
        logIt('project closed', j.id, text);
        commit();
        return this.getJob(id);
      },

      async sendBack(id, note, concerns, seen) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        if (j.status !== 'checking') throw fail('e_state');
        if (seen != null && seen !== j.versions.length) throw fail('e_newer_version');
        const text = cleanText(note, 10000);
        const v = j.versions.length;
        const list = concernsOf(j, v, concerns, text);
        if (!text && !list.length) throw fail('e_bad_request');
        const backId = 'b' + (j.activity.filter((a) => a.kind === 'sentback').length + 1) + '-' + Math.random().toString(16).slice(2, 8);
        // The fixes to its marks and a release that waited for them go with the version.
        delete j.releaseWait;
        j.versions.pop();
        j.status = 'counting';
        const entry = { kind: 'sentback', id: backId, v, note: text, by: user.email };
        if (list.length) entry.concerns = list;
        act(j, entry);
        commit();
        return this.getJob(id);
      },

      // The person who started the project chooses 24 or 72 hours for a version whose files are still there. The
      // choice also goes to the versions that follow.
      async setKeepHours(id, v, hours) {
        const j = find(id);
        if (j.sentBy !== user.email) throw fail('e_not_sender');
        const h = Number(hours);
        if (![24, 72].includes(h)) throw fail('e_bad_request');
        const n = Number(v) || 0;
        if (n) {
          const ver = j.versions.find((x) => x.v === n);
          if (!ver) throw fail('e_not_found');
          if (ver.filesGoneOn) throw fail('e_state');
          ver.keepHours = h;
        }
        j.keepHours = h;
        act(j, { kind: 'keephours', v: n || undefined, hours: h, by: user.email });
        logIt('files kept ' + h + ' hours', j.id, n ? 'V' + n : '');
        commit();
        return this.getJob(id);
      },

      // The sender or a reviewer turns the manual check on or off, except while a version waits for it.
      async setReviewCheck(id, on) {
        const j = find(id);
        if (!mayDecide(j)) throw fail('e_refused');
        if (j.status === 'checking' || finished(j)) throw fail('e_state');
        j.reviewCheck = on === true;
        act(j, { kind: j.reviewCheck ? 'checkon' : 'checkoff', by: user.email });
        logIt('reviewer check ' + (j.reviewCheck ? 'on' : 'off'), j.id, '');
        commit();
        return this.getJob(id);
      },

      // The demo's versions carry no BOQ table, so no data points cell to change.
      async setPoints() {
        throw fail('e_state');
      },

      // The marks of a version's pages, as the takeoff PC sends them: in the demo, the devices drawn on each page.
      // Fixes wait, as there is no takeoff PC to apply them.
      async getMarks(id, v) {
        const j = find(id);
        if (j.filesDeletedOn) throw fail('e_gone');
        const ver = version(j, Number(v));
        if (!fixesOf(j, ver).has) throw fail('e_not_found');
        return wait(marksOf(j, ver));
      },

      async fixMarks(id, v, edits) {
        const j = find(id);
        const ver = version(j, Number(v));
        const s0 = fixesOf(j, ver);
        if (!s0.canEdit && !s0.canEditCheck) throw fail(s0.closed === 'next' ? 'e_fix_next' : s0.closed === 'check' ? 'e_fix_check' : 'e_state');
        const list = Array.isArray(edits) ? edits : [];
        if (!list.length || list.length > 50) throw fail('e_bad_request');
        const data = marksOf(j, ver);
        const backNow = new Set();
        const store = (ver.markEdits || []).slice();
        const open = (e) => !e.done && !e.failed && !e.undone;
        const made = [];
        let undone = 0;
        for (const g of list) {
          if (!g || typeof g !== 'object') throw fail('e_bad_request');
          if (g.kind === 'undo') {
            // A fix taken back stays as a record, as on the backend; so does the other half of a change of type.
            // Both halves named in one call are taken back once, as on the backend.
            if (backNow.has(g.edit)) continue;
            const k = store.findIndex((e) => e.id === g.edit && open(e));
            if (k < 0) throw fail('e_bad_request');
            const pk = store[k].pair ? store.findIndex((e) => e.id === store[k].pair && open(e)) : -1;
            if (store[k].taken || (pk >= 0 && store[pk].taken)) throw fail('e_fix_taken');
            [k].concat(pk >= 0 ? [pk] : []).forEach((i) => { backNow.add(store[i].id); store[i] = Object.assign({}, store[i], { undone: now(), undoneBy: user.email }); });
            undone++;
            continue;
          }
          const p = data.pages.find((x) => x.page === g.page);
          if (!p) throw fail('e_bad_request');
          const base = () => ({ id: 'f' + Math.random().toString(36).slice(2, 12), v: ver.v, page: p.page, label: p.label, file: p.label, sheet: p.sheet, by: user.email, at: now() });
          if (g.kind === 'reject' || g.kind === 'type') {
            const m = p.marks.find((x) => x.label === g.mark && (!Number.isInteger(g.n) || (x.n === g.n && x.code === g.code)));
            const same = (e) => (Number.isInteger(e.n) && Number.isInteger(m.n) ? e.n === m.n : e.mark === m.label) && e.code === m.code;
            if (!m || store.concat(made).some((e) => e.kind === 'reject' && e.page === p.page && same(e) && !e.failed && !e.undone)) throw fail('e_bad_request');
            // A copy of a symbol counted on another sheet is fixed on the sheet that counts it.
            if (m.dup) throw fail('e_fix_copy');
            // A change of type is made only during the manual check.
            if (g.kind === 'type' && !s0.check) throw fail('e_fix_type_check');
            const rej = Object.assign(base(), { kind: 'reject', mark: m.label, code: m.code, n: m.n, x: m.x, y: m.y });
            if (g.kind === 'type') {
              // A change of type: a reject of the mark and an add of the new type at its spot, kept together.
              if (!g.to || g.to === m.code || !Object.prototype.hasOwnProperty.call(data.codes, g.to)) throw fail('e_bad_request');
              const add = Object.assign(base(), { kind: 'add', code: g.to, x: m.x, y: m.y, from: m.code, mark: m.label, pair: rej.id });
              Object.assign(rej, { to: g.to, pair: add.id });
              made.push(rej, add);
            } else made.push(rej);
          } else if (g.kind === 'add') {
            if (!Object.prototype.hasOwnProperty.call(data.codes, g.code) || typeof g.x !== 'number' || typeof g.y !== 'number'
              || !(g.x >= 0 && g.x <= p.w && g.y >= 0 && g.y <= p.h)) throw fail('e_bad_request');
            made.push(Object.assign(base(), { kind: 'add', code: g.code, x: Math.round(g.x * 100) / 100, y: Math.round(g.y * 100) / 100 }));
          } else throw fail('e_bad_request');
        }
        ver.markEdits = store.concat(made);
        const types = made.filter((e) => e.kind === 'reject' && e.pair).length;
        act(j, { kind: 'fixes', v: ver.v, by: user.email, n: made.filter((e) => e.kind === 'add' && !e.pair).length, m: made.filter((e) => e.kind === 'reject' && !e.pair).length,
          t: types || undefined, c: undone || undefined });
        logIt('mark fixes', j.id, 'V' + ver.v + ': ' + made.length + ' fixes');
        // A release that waited, with nothing left to wait for once these are taken back, goes at once.
        const w = waitOf(j);
        const releasedNow = !!(w && w.v === ver.v && undone && !openFixes(ver) && !ver.fixSkips);
        if (releasedNow) {
          delete j.releaseWait;
          release(j, w.by);
        }
        commit();
        return wait(Object.assign(marksOf(j, ver), releasedNow ? { released: true } : {}));
      },

      // The BOQ lines the team marks (plan row M18): right, the number it should be, or a missing line, as the
      // backend's markLines_ takes them. The demo has no takeoff PC, so they wait.
      async markLines(id, v, edits) {
        const j = find(id);
        const ver = version(j, Number(v));
        mustMarkLines(j, ver);
        const list = Array.isArray(edits) ? edits : [];
        if (!list.length || list.length > 50) throw fail('e_bad_request');
        const byKey = {};
        linesOf(ver).forEach((l) => { byKey[l.key] = l; });
        const store = (ver.lineEdits || []).slice();
        const made = [];
        const keys = {};
        let undone = 0;
        const whole = (n, lo) => Number.isInteger(n) && n >= lo && n <= 1000000;
        for (const g of list) {
          if (!g || typeof g !== 'object') throw fail('e_bad_request');
          if (g.kind === 'undo') {
            const k = store.findIndex((e) => e.id === g.edit && !e.undone && !e.done && !e.failed);
            if (k < 0) throw fail('e_bad_request');
            if (store[k].taken) throw fail('e_fix_taken');
            store[k] = Object.assign({}, store[k], { undone: now(), undoneBy: user.email });
            undone++;
            continue;
          }
          const base = { id: 'l' + Math.random().toString(36).slice(2, 12), v: ver.v, by: user.email, at: now() };
          if (g.kind === 'right' || g.kind === 'qty') {
            const l = Object.prototype.hasOwnProperty.call(byKey, String(g.line)) ? byKey[String(g.line)] : null;
            if (!l || keys[l.key] || (g.kind === 'qty' && (!whole(g.n, 0) || g.n === l.qty))) throw fail('e_bad_request');
            keys[l.key] = true;
            store.forEach((e, k) => {
              if (e.kind === 'missing' || e.key !== l.key || e.undone || e.done || e.failed) return;
              if (e.taken) throw fail('e_fix_taken');
              store[k] = Object.assign({}, e, { undone: now(), undoneBy: user.email });
            });
            made.push(Object.assign(base, { kind: g.kind, key: l.key, section: l.section, item: l.item, unit: l.unit, was: l.qty }, g.kind === 'qty' ? { n: g.n } : {}));
          } else if (g.kind === 'missing') {
            const item = String(g.item || '').trim().slice(0, 200);
            const section = String(g.section || '').trim().slice(0, 120);
            if (!item || !whole(g.n, 1)) throw fail('e_bad_request');
            made.push(Object.assign(base, { kind: 'missing', key: lineKey(section, item), section, item, n: g.n }));
          } else throw fail('e_bad_request');
        }
        ver.lineEdits = store.concat(made);
        const count = (k) => made.filter((e) => e.kind === k).length;
        act(j, { kind: 'lines', v: ver.v, by: user.email, r: count('right'), n: count('qty'), m: count('missing'), c: undone || undefined });
        logIt('boq lines', j.id, 'V' + ver.v + ': ' + made.length + ' marks');
        commit();
        return wait(checkOf(j, ver));
      },

      // A corrected BOQ for the takeoff PC to compare with the version. The demo keeps its name only.
      async checkBoq(id, v, file, onProgress) {
        const j = find(id);
        const ver = version(j, Number(v));
        mustMarkLines(j, ver);
        if (!file || !/\.(xlsx|xlsm)$/i.test(file.name || '') || !(file.size > 0) || file.size > 25 * 1024 * 1024) throw fail('e_bad_request');
        await pretendRead(file.size, onProgress);
        ver.lineUploads = (ver.lineUploads || []).concat([{ id: 'u' + Math.random().toString(36).slice(2, 12), name: file.name, size: file.size,
          by: user.email, at: now(), state: 'due', n: 0, left: 0, gone: 0, error: '' }]);
        act(j, { kind: 'boqcheck', v: ver.v, by: user.email });
        logIt('corrected boq', j.id, 'V' + ver.v + ': ' + file.name);
        commit();
        return wait(checkOf(j, ver));
      },

      // A version's typed count block, for the sheet list of the drawings tab (plan row N18).
      async getCounts(id, v) {
        const j = find(id);
        if (j.filesDeletedOn) throw fail('e_gone');
        const ver = version(j, Number(v));
        const rows = countRows(ver);
        if (!rows) throw fail('e_not_found');
        return wait({ v: ver.v, rows, pages: ver.counts.pages || {}, summary: null });
      },

      // What moved since the version before (plan row L25), as the backend's getChanges_ works it out.
      async getChanges(id, v) {
        const j = find(id);
        if (j.filesDeletedOn) throw fail('e_gone');
        const ver = version(j, Number(v));
        if (ver.v < 2) throw fail('e_not_found');
        const before = version(j, ver.v - 1);
        const out = { v: ver.v, from: ver.v - 1, has: { lines: false, counts: false }, lines: [], codes: [], sheets: [], systems: [] };
        const moved = (a, b) => [...new Set(Object.keys(a).concat(Object.keys(b)))].filter((k) => (a[k] || 0) !== (b[k] || 0)).sort();
        if (before.preview && ver.preview) {
          out.has.lines = true;
          const names = {};
          const sum = (list) => {
            const o = {};
            list.forEach((l) => { const k = lineKey(l.section, l.item); o[k] = (o[k] || 0) + l.qty; if (!names[k]) names[k] = { section: l.section, item: l.item }; });
            return o;
          };
          const all0 = demoLines(before.preview, true);
          const all1 = demoLines(ver.preview, true);
          const counted = {};
          all0.concat(all1).forEach((l) => { if (l.count) counted[lineKey(l.section, l.item)] = true; });
          const a = sum(all0);
          const b = sum(all1);
          out.lines = moved(a, b).map((k) => Object.assign({ was: k in a ? a[k] : null, now: k in b ? b[k] : null, count: !!counted[k] }, names[k]));
        }
        const r0 = countRows(before);
        const r1 = countRows(ver);
        if (r0 && r1) {
          out.has.counts = true;
          const info = {};
          const total = (rows, key) => {
            const o = {};
            rows.forEach((r) => { const k = key(r); o[k] = (o[k] || 0) + r.count; if (!info[r.code]) info[r.code] = { name: r.name || '', system: r.system || '' }; });
            return o;
          };
          const c0 = total(r0, (r) => r.code);
          const c1 = total(r1, (r) => r.code);
          out.codes = moved(c0, c1).map((k) => ({ code: k, name: info[k].name, system: info[k].system, was: c0[k] || 0, now: c1[k] || 0 }));
          const s0 = total(r0, (r) => r.sheet);
          const s1 = total(r1, (r) => r.sheet);
          const x0 = total(r0, (r) => r.sheet + '\u0000' + r.code);
          const x1 = total(r1, (r) => r.sheet + '\u0000' + r.code);
          const per = {};
          moved(x0, x1).forEach((k) => {
            const [sheet, code] = k.split('\u0000');
            (per[sheet] = per[sheet] || []).push({ code, name: info[code].name, was: x0[k] || 0, now: x1[k] || 0 });
          });
          out.sheets = Object.keys(per).sort().map((s) => ({ sheet: s, was: s0[s] || 0, now: s1[s] || 0, codes: per[s] }));
          const y0 = total(r0, (r) => r.system || '');
          const y1 = total(r1, (r) => r.system || '');
          out.systems = [...new Set(Object.keys(y0).concat(Object.keys(y1)))].sort().map((k) => ({ system: k, was: y0[k] || 0, now: y1[k] || 0 }));
        }
        return wait(out);
      },

      // The draft count the takeoff PC sent before V1, as the backend gives it.
      async getDraft(id) {
        const j = find(id);
        if (j.filesDeletedOn) throw fail('e_gone');
        if (!j.draftData || !j.machineDraft) throw fail('e_not_found');
        if (!db.log.some((x) => x.email === user.email && x.action === 'view' && x.job === j.id && x.detail === 'draft count')) {
          logIt('view', j.id, 'draft count');
          commit();
        }
        return wait(Object.assign(clone(j.draftData), { sentOn: j.machineDraft.sentOn }));
      },

      async getSymbols(id) {
        return wait(symbolsOf(find(id)));
      },

      // Confirm a reading ({ ok: true }), give the right one ({ ok: false, fix }) or take a mark back (null).
      async markSymbols(id, marks) {
        const j = find(id);
        if (finished(j)) throw fail('e_state');
        const byKey = {};
        for (const e of (j.symbolList || { entries: [] }).entries) byKey[e.key] = e;
        const keys = Object.keys(marks || {});
        if (!keys.length) throw fail('e_bad_request');
        const store = j.symbolMarks || {};
        let ok = 0;
        let fixed = 0;
        let cleared = 0;
        for (const k of keys) {
          const e = Object.prototype.hasOwnProperty.call(byKey, k) ? byKey[k] : null;
          const g = marks[k];
          if (!e) throw fail('e_bad_request');
          if (g === null) { if (store[k]) { delete store[k]; cleared++; } continue; }
          if (g.ok === true) { store[k] = { ok: true, fix: '', by: user.email, at: now(), label: e.label }; ok++; continue; }
          const fix = String(g.fix || '').trim();
          if (!fix || fix.length > 300) throw fail('e_bad_request');
          store[k] = { ok: false, fix, by: user.email, at: now(), label: e.label };
          fixed++;
        }
        j.symbolMarks = store;
        act(j, { kind: 'symbolmarks', n: ok, m: fixed, c: cleared || undefined, by: user.email });
        logIt('legend marked', j.id, ok + ' right, ' + fixed + ' corrected');
        commit();
        return wait(symbolsOf(j));
      },

      async getQueries(id) {
        return wait(queriesOf(find(id)));
      },

      // Say the call is right ({ ok: true }), pick a choice with an optional note ({ choice, text }), write the
      // answer ({ text }) or take an answer back (null).
      async answerQueries(id, given) {
        const j = find(id);
        if (finished(j)) throw fail('e_state');
        const byKey = {};
        for (const e of (j.queryList || { entries: [] }).entries) byKey[e.key] = e;
        const keys = Object.keys(given || {});
        if (!keys.length) throw fail('e_bad_request');
        const store = j.queryAnswers || {};
        let n = 0;
        let cleared = 0;
        for (const k of keys) {
          const e = Object.prototype.hasOwnProperty.call(byKey, k) ? byKey[k] : null;
          const g = given[k];
          if (!e) throw fail('e_bad_request');
          if (g === null) { if (store[k]) { delete store[k]; cleared++; } continue; }
          const text = String(g.text || '').trim();
          if (text.length > 2000) throw fail('e_bad_request');
          const a = { ok: false, choice: -1, text: '', by: user.email, at: now() };
          if (g.ok === true) {
            if (!e.call) throw fail('e_bad_request');
            a.ok = true;
          } else if (g.choice != null && g.choice !== -1) {
            if (!Number.isInteger(g.choice) || g.choice < 0 || g.choice >= (e.choices || []).length) throw fail('e_bad_request');
            a.choice = g.choice;
            a.text = text;
          } else {
            if (!text) throw fail('e_bad_request');
            a.text = text;
          }
          store[k] = a;
          n++;
        }
        j.queryAnswers = store;
        const left = j.queryList.entries.filter((e) => !store[e.key]).length;
        act(j, { kind: 'replies', n, c: cleared || undefined, left: left || undefined, by: user.email });
        settleDraft(j);
        logIt('questions answered', j.id, n + ' answered, ' + left + ' open');
        commit();
        return wait(queriesOf(j));
      },

      async setKeepForTesting(id, keep) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        if (j.filesDeletedOn) throw fail('e_state');
        j.keepForTesting = !!keep;
        act(j, { kind: keep ? 'keep' : 'unkeep', by: user.email });
        commit();
        return this.getJob(id);
      },

      async createShare(body) {
        const j = find(body.id);
        if (j.filesDeletedOn) throw fail('e_state');
        const email = String(body.email || '').trim().toLowerCase();
        if (!isEmail(email)) throw fail('e_bad_request');
        if (companyEmail(email)) throw fail('e_use_team');
        // As the backend: a share lasts cfg.shareMaxDays at most, and a personal address needs a reviewer who confirms it.
        const until = String(body.expires || '');
        if (!(until > todayIso() && until <= dayIso(Date.now() + cfg.shareMaxDays * 86400000))) throw fail('e_bad_request');
        if (webmail(email) && !user.reviewer) throw fail('e_webmail');
        if (webmail(email) && body.webmail !== true) throw fail('e_webmail_confirm');
        if (db.shares.filter((x) => x.by === user.email && dayIso(Date.parse(x.on)) === todayIso()).length >= SHARES_PER_DAY) {
          throw fail('e_too_many', { what: 'shares', n: SHARES_PER_DAY });
        }
        const p = body.parts || {};
        const input = j.inputGone ? [] : (p.input || []).filter((n) => j.files.some((x) => x.name === n));
        let v = Number(body.v) || 0;
        let files = [];
        if (body.follow) v = -1;
        else if (v) files = (p.files || []).slice();
        if (v > 0 && ((x) => !x || x.draft || x.replaced)(j.versions.find((x) => x.v === v))) throw fail('e_state');
        if (!input.length && !files.length && !p.boq && !p.drawings && !p.zip) throw fail('e_bad_request');
        const share = {
          id: 's' + Date.now().toString(36), job: j.id, email, v,
          parts: { input, files, boq: !!p.boq, drawings: !!p.drawings, zip: !!p.zip },
          expires: endOfDay(body.expires), by: user.email, on: now(), revoked: '', note: String(body.note || '').slice(0, 500), accepted: ''
        };
        db.shares.push(share);
        act(j, { kind: 'shared', by: user.email, to: email, v });
        logIt('shared', j.id, email);
        commit();
        return wait(pubShare(share));
      },

      async revokeShare(id, shareId) {
        const j = find(id);
        const s = db.shares.find((x) => x.id === shareId && x.job === j.id);
        if (!s) throw fail('e_not_found');
        // The sender, the person who made the share and the reviewers end it, as on the backend (plan row N8).
        if (j.sentBy !== user.email && s.by !== user.email && !user.reviewer) throw fail('e_share_end');
        s.revoked = now();
        act(j, { kind: 'unshared', by: user.email, to: s.email });
        logIt('share ended', j.id, s.email);
        commit();
        return wait(db.shares.filter((x) => x.job === j.id).map(pubShare));
      },

      async viewVersion(id, v) {
        const j = find(id);
        if (j.filesDeletedOn) throw fail('e_gone');
        const ver = version(j, v);
        // Like the backend, the access log gets one row for each person's view of a version.
        if (!db.log.some((x) => x.email === user.email && x.action === 'view' && x.job === j.id && x.detail === 'V' + ver.v)) logIt('view', j.id, 'V' + ver.v);
        noteReceipt(j, ver);
        commit();
        return wait({
          v: ver.v, issuedOn: ver.issuedOn, note: ver.note,
          // The count lines the team may mark, and the marks on them, come with the table as on the backend.
          boq: ver.preview ? { sheets: ver.preview.sheets, lines: linesOf(ver).map((l) => ({ key: l.key, section: l.section, item: l.item, unit: l.unit, qty: l.qty })),
            check: checkOf(j, ver) } : null,
          pages: ver.filesGoneOn ? [] : (ver.pages || []).map((p) => Object.assign({ size: 0 }, p)),
          files: ver.files, receivedOn: ver.receivedOn || '', keepHours: keptHours(ver), filesGoneOn: ver.filesGoneOn || '',
          draft: ver.draft ? true : undefined, replaced: ver.replaced ? true : undefined, fixes: fixesOf(j, ver), counts: !!countRows(ver) && !ver.filesGoneOn, changes: ver.v > 1,
          unchecked: j.status === 'checking' && ver.v === j.versions.length && !user.reviewer ? true : undefined
        });
      },

      async readBlob(where, onProgress) {
        const j = find(where.id);
        if (j.filesDeletedOn) throw fail('e_gone');
        let size = 0;
        let name = where.name;
        if (where.part === 'ask') {
          // A file the takeoff PC sent with a question.
          const q = j.questions.find((y) => y.id === where.q);
          const x = q && (q.files || []).find((y) => y.name === where.name);
          if (!x) throw fail('e_not_found');
          size = x.size;
        } else if (where.part === 'input') {
          const x = j.files.find((y) => y.name === where.name);
          if (!x) throw fail('e_not_found');
          if (j.inputGone) throw fail('e_gone');
          size = x.size;
        } else if (where.part === 'draft') {
          // A page image of the draft count.
          const p = ((j.draftData || {}).pages || []).find((y) => y.name === where.name);
          if (!p) throw fail('e_not_found');
          return demoPage(p.label, j.id + 'draft' + p.name);
        } else {
          const ver = version(j, where.v);
          if (where.part === 'page') {
            const p = (ver.pages || []).find((y) => y.name === where.name);
            if (!p) throw fail('e_not_found');
            if (ver.filesGoneOn) throw fail('e_gone');
            noteReceipt(j, ver);
            commit();
            return demoPage(p.label, j.id + p.name);
          }
          const x = where.part === 'file' ? ver.files.find((y) => y.name === where.name) : null;
          if (!x) throw fail('e_not_found');
          if (x.gone) throw fail('e_gone');
          noteReceipt(j, ver);
          size = x.size;
          name = x.name;
        }
        logIt('download', j.id, where.part + ' ' + name);
        commit();
        await pretendRead(size, onProgress);
        return demoFile(name);
      },

      // Resets the example projects. The details you entered stay.
      reset() { const profiles = db.profiles; db = seed(); db.profiles = profiles || {}; commit(); },
      retire() { retired = true; }
    };
  }

  // As the backend's shareV_: a share that follows the latest version points at the latest one the team has,
  // leaving out a version waiting for its check and drafts waiting on answers.
  function latestShared(s, j) {
    if (s.v !== -1) return s.v;
    let n = j.versions.length - (j.status === 'checking' ? 1 : 0);
    while (n > 0 && (j.versions[n - 1].draft || j.versions[n - 1].replaced)) n--;
    return n;
  }

  // Demo mode: someone outside the company signed in with a code.
  function demoGuestApi(user) {
    const db = loadDb();
    let retired = false;
    const commit = () => { if (!retired) saveDb(db); };
    const active = () => db.shares.filter((s) => s.email === user.email && !s.revoked && Date.parse(s.expires) > Date.now());
    const shareV = (s, j) => latestShared(s, j);
    function pick(shareId, any) {
      const s = active().find((x) => x.id === shareId);
      const j = s && db.jobs.find((x) => x.id === s.job);
      if (!s || !j || j.filesDeletedOn) throw fail('e_not_found');
      // Nothing opens until the person has agreed to keep the files confidential.
      if (!any && !s.accepted) throw fail('e_accept_first');
      return { s, j };
    }
    return {
      mode: 'demo',
      retire() { retired = true; },
      async me() { return wait(Object.assign({}, user, { profile: null })); },
      async signOutAll() { return wait({ ok: true }); },
      async endSession() { return wait({ ok: true }); },
      async listShared() {
        return wait(active().map((s) => {
          const j = db.jobs.find((x) => x.id === s.job);
          if (!j || j.filesDeletedOn) return null;
          const v = shareV(s, j);
          const ver = v ? j.versions.find((x) => x.v === v) : null;
          return {
            shareId: s.id, project: j.project, jobId: j.id, v, follow: s.v === -1, expires: s.expires, by: s.by, note: s.note, parts: s.parts,
            outside: !companyEmail(s.by),
            accepted: s.accepted || '',
            input: j.files.filter((x) => s.parts.input.includes(x.name)).map((x) => Object.assign({}, x, { gone: !!j.inputGone })),
            files: ver ? ver.files.filter((x) => s.parts.zip || s.parts.files.includes(x.name)) : [],
            boq: !!(ver && s.parts.boq),
            pageCount: ver && s.parts.drawings && !ver.filesGoneOn ? ver.pageCount : 0
          };
        }).filter(Boolean));
      },
      async acceptShare(shareId) {
        const { s, j } = pick(shareId, true);
        if (!s.accepted) {
          s.accepted = new Date().toISOString();
          db.log.push({ at: s.accepted, email: user.email, action: 'confidentiality accepted', job: j.id, detail: s.id });
          commit();
        }
        return wait({ accepted: s.accepted });
      },
      async viewShared(shareId) {
        const { s, j } = pick(shareId);
        const ver = j.versions.find((x) => x.v === shareV(s, j));
        if (!ver) throw fail('e_not_found');
        if (!db.log.some((x) => x.email === user.email && x.action === 'guest view' && x.job === j.id && x.detail === 'V' + ver.v)) {
          db.log.push({ at: new Date().toISOString(), email: user.email, action: 'guest view', job: j.id, detail: 'V' + ver.v });
          commit();
        }
        return wait({
          v: ver.v, issuedOn: ver.issuedOn, note: ver.note,
          boq: s.parts.boq && ver.preview ? { sheets: ver.preview.sheets } : null,
          pages: s.parts.drawings && !ver.filesGoneOn ? (ver.pages || []).map((p) => Object.assign({ size: 0 }, p)) : [],
          files: ver.files.filter((x) => s.parts.zip || s.parts.files.includes(x.name)),
          receivedOn: ver.receivedOn || '', keepHours: ver.keepHours === 72 ? 72 : 24, filesGoneOn: ver.filesGoneOn || ''
        });
      },
      async readShared(where, onProgress) {
        const { s, j } = pick(where.shareId);
        if (where.part === 'page') {
          if (!s.parts.drawings) throw fail('e_not_found');
          const ver = j.versions.find((x) => x.v === shareV(s, j));
          const p = ver && (ver.pages || []).find((y) => y.name === where.name);
          if (!p) throw fail('e_not_found');
          if (ver.filesGoneOn) throw fail('e_gone');
          return demoPage(p.label, j.id + p.name);
        }
        if (where.part !== 'input' && where.part !== 'file') throw fail('e_not_found');
        if (where.part === 'input' && !s.parts.input.includes(where.name)) throw fail('e_not_found');
        if (where.part === 'input' && j.inputGone) throw fail('e_gone');
        if (where.part === 'file') {
          // The every-file part covers each file of the version; otherwise only the files named in the share.
          const ver = j.versions.find((x) => x.v === shareV(s, j));
          const x = ver && ver.files.find((y) => y.name === where.name);
          if (!x || (!s.parts.zip && !s.parts.files.includes(where.name))) throw fail('e_not_found');
          if (x.gone) throw fail('e_gone');
        }
        db.log.push({ at: new Date().toISOString(), email: user.email, action: 'guest download', job: j.id, detail: where.part + ' ' + (where.name || '') });
        commit();
        if (onProgress) onProgress(1, 1);
        return demoFile(where.name || 'all files');
      },
      reportError() { return Promise.resolve({ kept: false }); },
      reset() {}
    };
  }

  // Same checks as the backend, so the demo refuses the same rows.
  function cleanProduct(p) {
    if (!p || typeof p !== 'object') return { error: 'p_bad' };
    const sys = cfg.scopes.find((s) => s.toLowerCase() === String(p.system == null ? '' : p.system).trim().toLowerCase());
    if (!sys) return { error: 'p_system' };
    const maker = String(p.maker == null ? '' : p.maker).trim();
    const model = String(p.model == null ? '' : p.model).trim();
    if (!maker) return { error: 'p_maker' };
    if (!model) return { error: 'p_model' };
    const lim = { category: 80, maker: 60, model: 120, name: 300, notes: 500 };
    const out = { system: sys };
    for (const k of Object.keys(lim)) {
      const v = String(p[k] == null ? '' : p[k]).replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
      if (v.length > lim[k]) return { error: 'p_long' };
      out[k] = v;
    }
    out.preferred = p.preferred === true || /^(yes|y|true|1|preferred|نعم)$/i.test(String(p.preferred == null ? '' : p.preferred).trim());
    return { product: out };
  }

  // A name that is one word over and over, such as "WAP WAP WAP", or the same for maker, model and
  // name read together. Such rows are imported but flagged. Same rule as the backend.
  function repeatedWord(p) {
    const same = (text) => {
      const words = String(text || '').toLowerCase().split(/\s+/).filter(Boolean);
      return words.length > 1 && words.every((w) => w === words[0]);
    };
    const name = String(p.name || '').replace(/\s+/g, ' ').trim();
    if (same(name)) return name;
    const all = [p.maker, p.model, p.name].map((x) => String(x || '').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ');
    return same(all) ? all : '';
  }

  // ---------------------------------------------------------------------------------------------
  // Live mode. Each call posts {action, session, ...}; the backend checks the session on every call.

  // Now and then the backend's host holds a request for two minutes and then answers with an error page, while
  // a request sent a little later answers in seconds. So a read with no answer after 30 seconds is sent once
  // more. Anything that sends or changes something is sent once only.
  const READS = ['me', 'listJobs', 'getJob', 'staffDirectory', 'listPeople', 'serviceStatus', 'listRecords',
    'jobAccess', 'listProducts', 'accuracy', 'viewVersion', 'listShared', 'getSymbols', 'getQueries', 'getJobPage', 'getDraft', 'getMarks',
    'getCounts', 'getChanges', 'listPriceBatches', 'getPriceBatch'];
  // Calls made in the background, which the person is not waiting on.
  const UNSEEN = ['serviceStatus', 'clientError'];
  const FIRST_WAIT_MS = 30000;
  const SLOW_MS = 8000;
  let slowCalls = 0;

  function repeatable(body) {
    // The first piece of a file goes in the access log, so only later pieces and page images are sent again.
    if (body.action === 'readFile') return body.start > 0 || body.part === 'page' || body.part === 'draft';
    return READS.indexOf(body.action) >= 0;
  }

  // The page shows one line while any call the person is waiting on has gone a few seconds without an answer.
  function slowBy(n) {
    slowCalls += n;
    window.dispatchEvent(new CustomEvent('takeoff:slow', { detail: { calls: slowCalls } }));
  }

  // quiet: a read made in the background while the page shows what it had, so it never shows the slow line.
  // keep: the request goes on when the tab closes (keepalive), as Sign out does.
  async function post(body, quiet, keep) {
    let slow = false;
    const timer = !quiet && UNSEEN.indexOf(body.action) < 0 ? setTimeout(() => { slow = true; slowBy(1); }, SLOW_MS) : 0;
    try {
      if (!repeatable(body)) return await send(body, 0, keep);
      try {
        return await send(body, FIRST_WAIT_MS);
      } catch (err) {
        if (!err.noAnswer) throw err;
        return await send(body, 0);
      }
    } finally {
      clearTimeout(timer);
      if (slow) slowBy(-1);
    }
  }

  // One request. limit, when set, is how many milliseconds to wait for the whole answer.
  async function send(body, limit, keep) {
    const ctl = limit ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), limit) : 0;
    // No answer from the backend's own code: no connection, an error page from the host, or no answer in time.
    const noAnswer = (s) => Object.assign(fail('e_server', { s: ctl && ctl.signal.aborted ? 'time' : s }), { noAnswer: true });
    try {
      let res;
      try {
        res = await fetch(cfg.backendUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(body),
          credentials: 'omit',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          keepalive: !!keep,
          signal: ctl ? ctl.signal : undefined
        });
      } catch (e) {
        throw noAnswer('offline');
      }
      if (!res.ok) throw noAnswer(res.status);
      let out;
      try { out = await res.json(); } catch (e) { throw noAnswer('reply'); }
      if (!out.ok) throw fail(out.key || 'e_refused', out.params);
      return out.data;
    } finally {
      clearTimeout(timer);
    }
  }

  // Sends an error seen in the browser. It never signs anyone out and never throws.
  function quietReport(user, body) {
    if (!user.session || (user.exp && user.exp * 1000 < Date.now())) return Promise.resolve({ kept: false });
    return post(Object.assign({ action: 'clientError', session: user.session }, body)).catch(() => ({ kept: false }));
  }

  function signedOut() {
    window.dispatchEvent(new Event('takeoff:signedout'));
    return fail('e_signed_out');
  }

  function caller(user) {
    // o: { quiet } for a read in the background; { ahead } for a read made before any page asks for it, which leaves
    // a sign-out or the details form to the page's own read and so changes nothing on the page; { keep } for a request
    // that must go on if the tab closes.
    return async function call(action, body, o) {
      const ahead = !!(o && o.ahead);
      if (!user.session || (user.exp && user.exp * 1000 < Date.now() + 30000)) throw ahead ? fail('e_signed_out') : signedOut();
      try {
        return await post(Object.assign({ action, session: user.session }, body || {}), !!(o && o.quiet), !!(o && o.keep));
      } catch (err) {
        if (ahead) throw err;
        if (err.key === 'e_signed_out') throw signedOut();
        // The backend wants the details form and the current terms first. The page decides what to do.
        if (err.key === 'e_details') window.dispatchEvent(new Event('takeoff:details'));
        throw err;
      }
    };
  }

  // Reads a whole file in the backend's pieces (8 MB). The first piece comes alone: it is the one the backend logs
  // as the download, and it shows the piece size. The rest are asked READ_AT_ONCE at a time, since each answer takes
  // the backend some seconds to make, and are put back in order. The backend checks who is asking on every piece.
  const READ_AT_ONCE = 4;
  // stop, when given, is { stopped }: once set, no more pieces are asked and the read ends with e_stopped.
  async function readWhole(call, body, onProgress, type, stop) {
    const halted = () => !!(stop && stop.stopped);
    const ask = (start) => {
      if (halted()) return Promise.reject(fail('e_stopped'));
      return call('readFile', Object.assign({}, body, { start }));
    };
    const first = await ask(0);
    const size = first.size;
    const step = first.end;
    const parts = [bytesOf(first.data)];
    let got = first.end;
    if (onProgress) onProgress(got, size);
    if (got < size) {
      if (!(step > 0)) throw fail('e_failed');
      const starts = [];
      for (let at = step; at < size; at += step) starts.push(at);
      let next = 0;
      let failed = false;
      const reader = async () => {
        while (!failed && !halted() && next < starts.length) {
          const i = next++;
          const at = starts[i];
          let r;
          try {
            r = await ask(at);
          } catch (err) {
            failed = true;
            throw err;
          }
          const piece = bytesOf(r.data);
          // A piece that does not start where it was asked, or holds the wrong number of bytes, spoils the file.
          if (r.start !== at || r.end !== Math.min(at + step, size) || piece.length !== r.end - r.start) {
            failed = true;
            throw fail('e_failed');
          }
          parts[i + 1] = piece;
          got += piece.length;
          if (onProgress && !failed) onProgress(got, size);
        }
      };
      await Promise.all(Array.from({ length: Math.min(READ_AT_ONCE, starts.length) }, reader));
      if (halted()) throw fail('e_stopped');
    }
    return new Blob(parts, { type: type || 'application/octet-stream' });
  }

  // Uploads go straight to Drive in 8 MB pieces through a resumable upload link from the backend. A piece lost to a
  // broken line, a server error or a busy answer (5xx, 408, 429) is tried again up to three times, after about 1, 2
  // and 4 seconds. Before each new try the link is asked what it holds (an empty PUT with Content-Range bytes */size),
  // as Google's own browser upload sample does, and the file carries on from there, so one dropped piece no longer
  // fails a whole send. ask is set for a link an earlier try used: it is asked first. onChunk gets the bytes Drive
  // holds, which go back when it kept less of a piece than was sent, so the bar shows what is really stored.
  const UPLOAD_CHUNK = 8 * 1024 * 1024;
  const UPLOAD_WAITS = [1000, 2000, 4000];
  async function putFile(uploadUrl, file, onChunk, ask, known) {
    const size = file.size;
    const name = file.name;
    let start = 0;
    // What Drive has said it holds on this link: from an earlier try (known), then from each answer.
    let kept = known || 0;
    let tries = 0;
    let asking = !!ask;
    for (;;) {
      // An empty file has no piece to send: asking is how it is finished.
      if (size === 0) asking = true;
      const end = asking ? start : Math.min(start + UPLOAD_CHUNK, size);
      let res = null;
      try {
        res = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Range': asking ? 'bytes */' + size : 'bytes ' + start + '-' + (end - 1) + '/' + size },
          body: asking ? undefined : file.slice(start, end),
          credentials: 'omit'
        });
      } catch (e) {
        res = null;
      }
      const status = res ? res.status : 0;
      if (status === 200 || status === 201) {
        onChunk(size);
        return;
      }
      if (status === 404 || status === 410) throw fail('e_upload_gone', { name });
      if (status === 308) {
        const range = /^bytes=0-(\d+)$/.exec(String(res.headers.get('Range') || '').trim());
        // Drive leaves the range out only while it holds nothing, and never forgets what it has said it holds. Whether
        // it lets the browser read the range is not yet tried on the live service, so an answer to the question with
        // no range is taken as what Drive last said it held (0 when it has said nothing), never as less. After a
        // piece, a range the browser cannot read is taken as the whole piece kept, as the site always did.
        const held = range ? Number(range[1]) + 1 : asking ? kept : end;
        if (held > size) throw fail('e_upload_server', { name });
        const gained = held > start;
        if (asking || gained) {
          start = held;
          kept = held;
          onChunk(held);
        }
        // The next piece goes from there. A piece that gained nothing counts as lost, so a link that keeps none of
        // what it is sent cannot go round for ever; so does a file held whole but not yet finished, which is asked
        // about again.
        if (held < size && (asking || gained)) {
          if (!asking) tries = 0;
          asking = false;
          continue;
        }
      } else if (status !== 0 && status !== 408 && status !== 429 && status < 500) {
        throw fail('e_upload_server', { name });
      }
      if (tries >= UPLOAD_WAITS.length) throw fail(status === 0 ? 'e_upload_offline' : 'e_upload_tries', { name });
      await new Promise((r) => setTimeout(r, UPLOAD_WAITS[tries]));
      tries++;
      asking = true;
    }
  }

  // One file of a send or an add, with what is known of it from an earlier try kept in again.up by file: the link it
  // went up by and whether Drive has all of it. A file stored by an earlier try is not sent again, and one cut off
  // part way carries on by the same link from what Drive holds. to names the project or the add the link belongs to,
  // so a link is never used for another one. open asks the backend for a new link.
  async function upOne(again, to, file, name, open, onChunk) {
    const was = again ? again.up.get(file) : null;
    if (was && was.to === to && was.name === name) {
      if (was.done) {
        onChunk(file.size);
        return;
      }
      try {
        await putFile(was.url, file, (n) => { was.held = n; onChunk(n); }, true, was.held);
        was.done = true;
        return;
      } catch (err) {
        if (err.key !== 'e_upload_gone') throw err;
        // The link ran out: the file starts again on a new one. Drive drops what the old link held.
        onChunk(0);
      }
    }
    const { uploadUrl } = await open();
    const entry = { to, name, url: uploadUrl, done: false, held: 0 };
    if (again) again.up.set(file, entry);
    await putFile(uploadUrl, file, (n) => { entry.held = n; onChunk(n); });
    entry.done = true;
  }

  function remoteApi(user) {
    const call = caller(user);
    // A backend from before the page call answers it with e_bad_request. The three reads it stands for then go
    // together, and the page call is not tried again in this session.
    let pageCall = true;
    // The reads the site keeps take o: { quiet: true } for a read in the background, with ahead for one made early.
    const q = (o) => o || null;
    return {
      mode: 'remote',
      me: () => call('me'),
      saveProfile: (profile) => call('saveProfile', { profile }),
      setUnit: (unit) => call('setUnit', { unit }),
      signOutAll: () => call('signOutAll'),
      endSession: () => call('endSession', null, { quiet: true, ahead: true, keep: true }),
      listJobs: (o) => call('listJobs', null, q(o)),
      getJob: (id, o) => call('getJob', { id }, q(o)),
      async getJobPage(id, o) {
        if (pageCall) {
          try {
            return await call('getJobPage', { id }, q(o));
          } catch (err) {
            if (err.key !== 'e_bad_request') throw err;
            pageCall = false;
          }
        }
        const [job, queries, symbols] = await Promise.all([call('getJob', { id }, q(o)), call('getQueries', { id }, q(o)), call('getSymbols', { id }, q(o))]);
        return { job, queries, symbols };
      },
      listRecords: (o) => call('listRecords', null, q(o)),
      accuracy: (o) => call('accuracy', null, q(o)),
      jobAccess: (id) => call('jobAccess', { id }),
      listProducts: (o) => call('listProducts', null, q(o)),
      saveProduct: (product) => call('saveProduct', { product }),
      deleteProducts: (ids) => call('deleteProducts', { ids }),
      // Unit costs from recent BOQs: the files' names and the matched lines go, never the files themselves.
      sendPrices: (files, lines) => call('sendPrices', { files, lines }),
      listPriceBatches: (o) => call('listPriceBatches', null, q(o)),
      getPriceBatch: (id, o) => call('getPriceBatch', { id }, q(o)),
      decidePrices: (id, decision, keep) => call('decidePrices', { id, decision, keep }),
      undoPrices: (id) => call('undoPrices', { id }),
      // Large lists go in batches. Only the first batch clears the list when replacing it.
      async importProducts(rows, mode, onProgress) {
        const total = { added: 0, updated: 0, skipped: [], skippedCount: 0, warnings: [], total: 0 };
        for (let i = 0; i < rows.length; i += IMPORT_BATCH) {
          const r = await call('importProducts', { rows: rows.slice(i, i + IMPORT_BATCH), mode: i === 0 ? mode : 'add' });
          total.added += r.added;
          total.updated += r.updated;
          total.skippedCount += r.skippedCount;
          total.skipped = total.skipped.concat(r.skipped).slice(0, 200);
          total.warnings = total.warnings.concat(r.warnings || []).slice(0, 200);
          total.total = r.total;
          if (onProgress) onProgress(Math.min(i + IMPORT_BATCH, rows.length), rows.length);
        }
        return total;
      },
      // again is the send form's memory of earlier tries: { requestId, id, up }. The backend answers the same request
      // id with the project the first try made, so Send pressed again after a lost reply makes no second project.
      async createJob(meta, files, onProgress, again) {
        const total = files.reduce((s, x) => s + x.file.size, 0) || 1;
        const body = { meta, files: files.map((x) => ({ name: x.file.name, size: x.file.size, type: x.file.type, kind: x.kind })) };
        if (again) body.requestId = again.requestId;
        const job = await call('createJob', body);
        if (again) again.id = job.id;
        // Sent already: an earlier try got this far and only its answer was lost.
        if (job.status !== 'uploading') return job;
        let done = 0;
        for (let i = 0; i < files.length; i++) {
          const f = files[i].file;
          // The backend may tidy a file name, so the upload uses the name it kept.
          const name = job.files[i].name;
          const base = done;
          await upOne(again, job.id, f, name, () => call('startUpload', { id: job.id, name, size: f.size, type: f.type }),
            (n) => onProgress && onProgress(base + n, total));
          done += f.size;
        }
        return call('submitJob', { id: job.id });
      },
      setTeam: (id, team) => call('setTeam', { id, team }),
      editDetails: (id, meta) => call('editDetails', { id, meta }),
      // Files added after sending go up as the send form's do, and reach the project only once all are stored.
      // again, when given, is the add form's memory of an earlier try of the same files: { addId, kept, up }, kept
      // being the file list the backend answered. A try after a failure carries on in the add the first one opened,
      // so no file goes up twice.
      async addFiles(id, files, note, onProgress, kind, again) {
        const total = files.reduce((s, f) => s + f.size, 0) || 1;
        let add = again && again.addId ? { addId: again.addId, files: again.kept } : null;
        if (!add) {
          add = await call('addFiles', { id, note: note || '', files: files.map((f) => ({ name: f.name, size: f.size, type: f.type, kind: kind || undefined })) });
          if (again) Object.assign(again, { addId: add.addId, kept: add.files });
        }
        let done = 0;
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          // The backend may tidy a file name, so the upload uses the name it kept.
          const name = add.files ? add.files[i].name : f.name;
          const base = done;
          await upOne(again, 'add ' + add.addId, f, name, () => call('startUpload', { id, add: add.addId, name, size: f.size, type: f.type }),
            (n) => onProgress && onProgress(base + n, total));
          done += f.size;
        }
        return call('addFilesDone', { id, addId: add.addId });
      },
      answerQuestions: (id, answers, dateGiven) => call('answerQuestions', { id, answers, dateGiven }),
      async reportIssue(id, text, files, dateGiven, concerns) {
        const issue = await call('reportIssue', { id, text, dateGiven, concerns: concerns || [], files: files.map((f) => ({ name: f.name, size: f.size, type: f.type })) });
        for (const f of files) {
          const { uploadUrl } = await call('startUpload', { id, issue: issue.issueId, name: f.name, size: f.size, type: f.type });
          await putFile(uploadUrl, f, () => {});
        }
        // The issue reaches the takeoff only once its attachments are all stored.
        return call('submitIssue', { id, issueId: issue.issueId });
      },
      confirmReceipt: (id, dateGiven) => call('confirmReceipt', { id, dateGiven }),
      releaseVersion: (id, v, dropFixes, acceptSkips, skips) => call('releaseVersion', Object.assign({ id, v }, dropFixes ? { dropFixes: true } : {},
        acceptSkips ? { acceptSkips: true } : {}, Number.isInteger(skips) ? { skips } : {})),
      cancelRelease: (id, v) => call('cancelRelease', { id, v }),
      sendBack: (id, note, concerns, v) => call('sendBack', { id, note, concerns: concerns || [], v }),
      setKeepForTesting: (id, keep) => call('setKeepForTesting', { id, keep }),
      setReviewCheck: (id, on) => call('setReviewCheck', { id, on: !!on }),
      skipCheck: (id, v) => call('skipCheck', { id, v }),
      closeProject: (id, note) => call('closeProject', { id, note: note || '' }),
      getSymbols: (id, o) => call('getSymbols', { id }, q(o)),
      markSymbols: (id, marks) => call('markSymbols', { id, marks }),
      setPoints: (id, v, cells) => call('setPoints', { id, v, cells }),
      getMarks: (id, v) => call('getMarks', { id, v }),
      // rid names the call, so one sent again after a lost answer makes its fixes once.
      fixMarks: (id, v, edits, rid) => call('fixMarks', rid ? { id, v, edits, rid } : { id, v, edits }),
      markLines: (id, v, edits, rid) => call('markLines', rid ? { id, v, edits, rid } : { id, v, edits }),
      // A corrected BOQ goes straight to Drive by its own link; the finish tells the backend it is all there.
      async checkBoq(id, v, file, onProgress) {
        const start = await call('startBoqCheck', { id, v, name: file.name, size: file.size, type: file.type });
        await putFile(start.uploadUrl, file, (n) => onProgress && onProgress(n, file.size));
        return call('finishBoqCheck', { id, v, upload: start.upload });
      },
      getCounts: (id, v) => call('getCounts', { id, v }),
      getChanges: (id, v) => call('getChanges', { id, v }),
      getQueries: (id, o) => call('getQueries', { id }, q(o)),
      answerQueries: (id, answers) => call('answerQueries', { id, answers }),
      setKeepHours: (id, v, hours) => call('setKeepHours', { id, v, hours }),
      createShare: (body) => call('createShare', body),
      revokeShare: (id, shareId) => call('revokeShare', { id, shareId }),
      viewVersion: (id, v) => call('viewVersion', { id, v }),
      getDraft: (id) => call('getDraft', { id }),
      readBlob: (where, onProgress, stop) => readWhole(call, where, onProgress, where.part === 'page' || where.part === 'draft' ? 'image/jpeg' : '', stop),
      serviceStatus: (o) => call('serviceStatus', null, q(o)),
      staffDirectory: (o) => call('staffDirectory', null, q(o)),
      listPeople: () => call('listPeople', { filter: 'all' }),
      approvePosition: (email, position, seen) => call('approvePosition', { email, position: position || '', seen }),
      rejectPosition: (email, reason, seen) => call('rejectPosition', { email, reason, seen }),
      blockPerson: (email, blocked) => call('blockPerson', { email, blocked: !!blocked }),
      reportError: (body) => quietReport(user, body),
      reset() {}
    };
  }

  function remoteGuestApi(user) {
    const call = caller(user);
    return {
      mode: 'remote',
      me: () => call('me'),
      signOutAll: () => call('signOutAll'),
      endSession: () => call('endSession', null, { quiet: true, ahead: true, keep: true }),
      listShared: () => call('listShared'),
      acceptShare: (shareId) => call('acceptShare', { shareId }),
      viewShared: (shareId) => call('viewVersion', { shareId }),
      readShared: (where, onProgress, stop) => readWhole(call, where, onProgress, where.part === 'page' ? 'image/jpeg' : '', stop),
      reportError: (body) => quietReport(user, body),
      reset() {}
    };
  }

  // ---------------------------------------------------------------------------------------------
  // Staff sign-in with Microsoft: the authorization code flow with PKCE, by a full-page redirect. The verifier,
  // state and nonce stay in this tab's sessionStorage; the backend redeems the code with the app's secret.

  const MS_KEY = 'countcore-takeoff-ms';
  const msBase = () => String(cfg.microsoftLoginBase || 'https://login.microsoftonline.com').replace(/\/+$/, '');

  function base64url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function randomText(n) {
    const a = new Uint8Array(n);
    crypto.getRandomValues(a);
    return base64url(a);
  }
  // The site's own address, which is the redirect URI registered for the app. A page opened as index.html
  // still sends the folder address, so it matches the registration.
  const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '');

  // Makes the verifier, state and nonce, keeps them for this tab, and gives the address of Microsoft's
  // sign-in page. opts.remember is the "keep me signed in" choice; opts.route is the page to return to.
  async function microsoftStart(opts) {
    if (!cfg.microsoftTenantId) throw fail('ms_not_set');
    if (!window.crypto || !crypto.subtle || !crypto.getRandomValues || !window.TextEncoder) throw fail('ms_no_crypto');
    const verifier = randomText(32);
    const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
    const pending = {
      state: randomText(16), nonce: randomText(16), verifier, redirectUri: redirectUri(),
      remember: !!(opts && opts.remember), route: String((opts && opts.route) || '/')
    };
    try {
      sessionStorage.setItem(MS_KEY, JSON.stringify(pending));
    } catch (e) {
      throw fail('ms_no_storage');
    }
    const q = new URLSearchParams({
      client_id: cfg.microsoftClientId, response_type: 'code', response_mode: 'query', redirect_uri: pending.redirectUri,
      scope: 'openid profile email', state: pending.state, nonce: pending.nonce,
      code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account'
    });
    return msBase() + '/' + encodeURIComponent(cfg.microsoftTenantId) + '/oauth2/v2.0/authorize?' + q.toString();
  }

  // Microsoft's error codes in a form the page can show. Only the error name and the AADSTS number are kept.
  function microsoftError(error, description) {
    const name = String(error || '').replace(/[^a-z_]/gi, '').slice(0, 40) || 'error';
    const aadsts = (String(description || '').match(/AADSTS\d{4,6}/) || [''])[0];
    // Kept left to right inside Arabic sentences.
    const code = '⁦' + (aadsts ? name + ', ' + aadsts : name) + '⁩';
    // 65001: nobody has consented; 90094, 90095 and 90008: only an admin can approve the app.
    if (name === 'consent_required' || /^AADSTS(65001|90094|90095|90008)$/.test(aadsts)) return fail('ms_e_consent', { code });
    if (aadsts === 'AADSTS65004') return fail('ms_e_declined', { code });
    if (name === 'access_denied') return fail('ms_e_denied', { code });
    if (name === 'temporarily_unavailable' || name === 'server_error') return fail('ms_e_busy', { code });
    return fail('ms_e_other', { code });
  }

  // Reads Microsoft's answer from the address on the way back. Null when the address carries none. The
  // query comes off the address at once, so the code never stays in the history, and the address returns to
  // the page the sign-in started from. The result holds error, or signIn() to send the code to the backend.
  function microsoftReturn() {
    const q = new URLSearchParams(location.search);
    if (!q.has('code') && !q.has('error')) return null;
    let pending = null;
    try {
      pending = JSON.parse(sessionStorage.getItem(MS_KEY) || 'null');
      sessionStorage.removeItem(MS_KEY);
    } catch (e) {
      pending = null;
    }
    const route = pending && /^\/[A-Za-z0-9/_-]*$/.test(pending.route) ? pending.route : '/';
    history.replaceState(null, '', location.pathname + '#' + route);
    const out = { route, remember: !!(pending && pending.remember) };
    if (q.has('error')) {
      out.error = microsoftError(q.get('error'), q.get('error_description'));
      return out;
    }
    if (!pending || !pending.state || q.get('state') !== pending.state) {
      out.error = fail('ms_e_state');
      return out;
    }
    const body = { action: 'signInMicrosoft', code: q.get('code'), codeVerifier: pending.verifier, redirectUri: pending.redirectUri, nonce: pending.nonce, remember: out.remember };
    out.signIn = () => post(body);
    return out;
  }

  // ---------------------------------------------------------------------------------------------
  // The last answer of each read below, kept in this tab's memory for as long as the sign-in lasts, so a page
  // seen before can be drawn at once while the backend is asked again. Nothing goes into the browser's storage,
  // and each sign-in starts with nothing kept. A write drops what it may have changed, and an answer that was on
  // its way while something was written is not kept.

  const KEEP = ['listJobs', 'getJob', 'getJobPage', 'getQueries', 'getSymbols', 'staffDirectory', 'listRecords', 'accuracy', 'listProducts'];
  // What the project page reads of one project.
  const OF_PROJECT = ['getJob', 'getJobPage', 'getQueries', 'getSymbols'];
  // Writes to one project, named by their first argument. They drop what was kept of that project and the lists
  // that show it.
  const PROJECT_WRITES = ['setTeam', 'editDetails', 'addFiles', 'answerQuestions', 'reportIssue', 'confirmReceipt', 'releaseVersion', 'cancelRelease', 'sendBack', 'setKeepForTesting',
    'setReviewCheck', 'skipCheck', 'closeProject', 'markSymbols', 'answerQueries', 'setKeepHours', 'revokeShare', 'fixMarks', 'markLines', 'checkBoq'];
  // Prices sent, decided or undone change the product list's costs and its count of batches waiting.
  const PRODUCT_WRITES = ['saveProduct', 'deleteProducts', 'importProducts', 'sendPrices', 'decidePrices', 'undoPrices'];
  // Calls that change nothing kept here. A version opened for the first time is marked received on the project:
  // the project page then shows what it kept and corrects it when the new answer comes.
  const LEAVE = ['me', 'serviceStatus', 'listPeople', 'jobAccess', 'viewVersion', 'getDraft', 'getMarks', 'getCounts', 'getChanges', 'readBlob', 'reportError',
    'listPriceBatches', 'getPriceBatch'];

  // An answer loaded ahead (out.ahead) is shown as it is, without asking again, when its page opens this soon after.
  const AHEAD_FRESH_MS = 10000;

  // A page waiting on a read that was already on its way in the background gets the slow line as if it had asked.
  function watchSlow(p) {
    let slow = false;
    const timer = setTimeout(() => { slow = true; slowBy(1); }, SLOW_MS);
    const end = () => { clearTimeout(timer); if (slow) slowBy(-1); };
    p.then(end, end);
    return p;
  }

  function withMemory(base) {
    // By read: { data, at, ahead }. at is when the answer came; ahead marks an answer loaded before any page asked.
    const kept = new Map();
    // Reads on their way, by read. The same read asked again meanwhile waits for that answer instead of asking twice.
    const going = new Map();
    // Goes up with each write, at its start and at its end.
    let gen = 0;
    const keyOf = (name, args) => name + ' ' + JSON.stringify(args);
    const drop = (test) => { for (const k of [...kept.keys()]) if (test(k)) kept.delete(k); };
    const out = {
      // The answer kept for this read, or undefined.
      kept(name, ...args) {
        const k = keyOf(name, args);
        return kept.has(k) ? clone(kept.get(k).data) : undefined;
      },
      // How many milliseconds ago the kept answer came, or -1 when none is kept.
      age(name, ...args) {
        const e = kept.get(keyOf(name, args));
        return e ? Date.now() - e.at : -1;
      },
      // Whether the read is on its way now.
      going(name, ...args) {
        const g = going.get(keyOf(name, args));
        return !!g && g.gen === gen;
      },
      // True once for an answer loaded ahead in the last few seconds, which its page then shows without asking again.
      fresh(name, ...args) {
        const e = kept.get(keyOf(name, args));
        if (!e || !e.ahead || Date.now() - e.at >= AHEAD_FRESH_MS) return false;
        e.ahead = false;
        return true;
      },
      gen: () => gen,
      // The same read in the background: no slow line while it waits.
      quietly(name, ...args) { return out[name](...args, { quiet: true }); },
      // A read made before any page asks for it. It is quiet, and a sign-out or the details form it runs into is left
      // to the page's own read, so it changes nothing on the page.
      ahead(name, ...args) { return out[name](...args, { quiet: true, ahead: true }); },
      // Drops everything kept, and keeps nothing from reads on their way, while the sign-in goes on.
      forget() { kept.clear(); gen++; }
    };
    for (const name of Object.keys(base)) {
      // The demo's writes answer with this.getJob, so each call keeps the api below as this.
      const fn = typeof base[name] === 'function' ? base[name].bind(base) : base[name];
      if (typeof fn !== 'function' || LEAVE.includes(name)) out[name] = fn;
      else if (KEEP.includes(name)) {
        out[name] = (...args) => {
          const opts = args.length && args[args.length - 1] && typeof args[args.length - 1] === 'object' && 'quiet' in args[args.length - 1] ? args.pop() : null;
          const k = keyOf(name, args);
          const ahead = !!(opts && opts.ahead);
          const was = going.get(k);
          if (was && was.gen === gen) {
            if (!ahead) was.seen = true;
            // A read made ahead that fails is made again for a page waiting on it, so the page meets the error as
            // its own read would.
            const p = was.p.then(() => clone(was.copy), (err) => {
              if (!was.ahead || ahead) throw err;
              return opts ? out[name](...args, opts) : out[name](...args);
            });
            return opts || !was.quiet ? p : watchSlow(p);
          }
          const at = gen;
          // seen: a page asked for this answer, so it is not one loaded ahead.
          const entry = { gen: at, quiet: !!opts, ahead, seen: !ahead, copy: null };
          let p;
          try { p = Promise.resolve(opts ? fn(...args, opts) : fn(...args)); } catch (err) { p = Promise.reject(err); }
          entry.p = p.then((data) => {
            entry.copy = clone(data);
            if (at === gen) kept.set(k, { data: entry.copy, at: Date.now(), ahead: !entry.seen });
            return data;
          });
          going.set(k, entry);
          const done = () => { if (going.get(k) === entry) going.delete(k); };
          entry.p.then(done, done);
          return entry.p;
        };
      } else if (name === 'retire') {
        out[name] = (...args) => { kept.clear(); gen++; return fn(...args); };
      } else {
        const what = (args) => {
          if (PROJECT_WRITES.includes(name) && typeof args[0] === 'string') {
            const id = JSON.stringify([args[0]]);
            return (k) => k.startsWith('listJobs ') || k.startsWith('listRecords ') || k.startsWith('accuracy ') || OF_PROJECT.some((n) => k === n + ' ' + id);
          }
          if (PRODUCT_WRITES.includes(name)) return (k) => k.startsWith('listProducts ');
          return () => true;
        };
        out[name] = (...args) => {
          const test = what(args);
          gen++;
          drop(test);
          const done = () => { gen++; drop(test); };
          let p;
          try { p = fn(...args); } catch (err) { done(); throw err; }
          if (p && typeof p.then === 'function') return p.then((v) => { done(); return v; }, (err) => { done(); throw err; });
          done();
          return p;
        };
      }
    }
    // Sign-out drops everything kept, whether or not the api below has anything of its own to stop.
    if (!out.retire) out.retire = () => { kept.clear(); gen++; };
    return out;
  }

  // ---------------------------------------------------------------------------------------------

  window.TakeoffApi = {
    // Demo mode until the site has a backend and a Microsoft client ID.
    isDemo() { return !cfg.backendUrl; },
    create(user) {
      if (user.guest) return this.isDemo() ? demoGuestApi(user) : remoteGuestApi(user);
      return withMemory(this.isDemo() ? demoApi(user) : remoteApi(user));
    },
    // Staff: Microsoft sign-in. microsoftStart gives the address of Microsoft's page; microsoftReturn reads the answer.
    microsoftStart,
    microsoftReturn,
    // A company Google account, signed in on the page for people outside the company: swaps the Google
    // sign-in for a staff session signed by the backend.
    signIn(googleToken, remember) { return post({ action: 'signIn', googleToken, remember: !!remember }); },
    // People outside the company whose address is a Google account, when Google sign-in is set up. The
    // backend gives a guest session only when something is shared with that address. The demo signs in as
    // its example partner.
    async guestGoogle(googleToken, remember) {
      if (this.isDemo()) {
        return wait({ session: 'demo', exp: Math.floor(Date.now() / 1000) + 12 * 3600, email: 'partner@example.com', name: '', reviewer: false, guest: true, profile: null, demo: true }, 300);
      }
      return post({ action: 'guestGoogle', googleToken, remember: !!remember });
    },
    // People outside the company: a 6-digit code by email. The staff sign-in page sets open while open sign-in
    // is on, and the backend then sends the code to any address and makes an account with it.
    async codeStart(email, lang, open) {
      if (this.isDemo()) {
        if (companyEmail(email)) throw fail('e_use_microsoft');
        return wait({ sent: true }, 400);
      }
      return post(Object.assign({ action: 'codeStart', email, lang }, open ? { open: true } : {}));
    },
    async codeVerify(email, code, remember, open) {
      if (this.isDemo()) {
        if (code !== '123456') throw fail('e_code_wrong');
        return wait({ session: 'demo', exp: Math.floor(Date.now() / 1000) + 12 * 3600, email: email.toLowerCase(), name: '', reviewer: false, guest: true, profile: null, demo: true }, 300);
      }
      return post(Object.assign({ action: 'codeVerify', email, code, remember: !!remember }, open ? { open: true } : {}));
    },
    todayIso,
    isEmail,
    companyEmail,
    webmail,
    cleanProduct,
    repeatedWord
  };
})();
