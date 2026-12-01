(function () {
  const cfg = window.APP_CONFIG;
  const L = window.I18N;
  const t = L.t;
  const root = document.getElementById('app');
  const announcer = document.getElementById('announce');
  const SESSION_KEY = 'countcore-takeoff-session';
  const DOMAIN = '@' + cfg.allowedDomain;
  let user = null;
  let api = null;
  let signInError = null;
  let homePlayed = false;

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

  // Latin runs (emails, job numbers, file names) keep their own direction inside Arabic text.
  const ltr = (text) => el('span', { dir: 'ltr', text });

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
  const fmtTime = (s) => new Date(s).toLocaleString(L.locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function fmtSize(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(1) + ' GB';
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e8 ? 0 : 1) + ' MB';
    if (n >= 1e3) return Math.round(n / 1e3) + ' KB';
    return n + ' B';
  }
  const daysUntil = (s) => Math.max(0, Math.ceil((new Date(s).getTime() - Date.now()) / 86400000));
  const shortName = (email) => email.split('@')[0];
  const listJoin = (arr) => arr.join(L.lang === 'ar' ? '، ' : ', ');
  const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isDemo = () => window.TakeoffApi.isDemo();
  const route = () => location.hash.replace(/^#/, '') || '/';
  const needsDetails = () => !!user && (!user.profile || user.profile.termsVersion !== cfg.termsVersion);
  const displayName = () => (user.profile && user.profile.name) || user.name || shortName(user.email);
  // A released version nobody confirms is deleted this long after its release.
  function unconfirmedDeleteOn(j) {
    if (j.status !== 'ready' || !j.releasedOn) return null;
    return new Date(new Date(j.releasedOn).getTime() + cfg.unconfirmedDeleteDays * 86400000).toISOString();
  }

  function say(text) {
    announcer.textContent = '';
    setTimeout(() => { announcer.textContent = text; }, 30);
  }
  function errText(err) {
    if (err && err.key && L.has(err.key)) return t(err.key, err.params);
    return err && err.message ? err.message : String(err);
  }
  function errorBox(err) {
    return el('p', { class: 'error', role: 'alert', text: errText(err) });
  }
  const revMark = (n) => el('span', { class: 'rev', dir: 'ltr', text: 'V' + n });

  const STATUS_TONE = { received: 'wait', counting: 'work', questions: 'ask', checking: 'work', ready: 'done', confirmed: 'closed' };
  function statusText(j) {
    if (j.status === 'ready') {
      const by = unconfirmedDeleteOn(j);
      return by ? t('st_ready_by', { n: j.versions.length, date: fmtShort(by) }) : t('st_ready', { n: j.versions.length });
    }
    if (j.status === 'confirmed') return t('st_confirmed', { date: fmtShort(j.deleteOn) });
    return t('st_' + j.status);
  }
  const statusTag = (j) => el('span', { class: 'tag tag-' + (STATUS_TONE[j.status] || 'wait') }, statusText(j));

  function setTitle(page) {
    document.title = page ? page + ' | ' + cfg.appName : cfg.appName;
  }

  // ---------- theme and language ----------

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function setTheme(theme, remember) {
    document.documentElement.setAttribute('data-theme', theme);
    if (remember) { try { localStorage.setItem('cc-theme', theme); } catch (e) { /* storage blocked */ } }
    document.querySelectorAll('.theme-btn').forEach(paintThemeButton);
  }
  function paintThemeButton(b) {
    const dark = currentTheme() === 'dark';
    b.textContent = dark ? t('theme_light') : t('theme_dark');
    b.setAttribute('aria-label', dark ? t('theme_to_light') : t('theme_to_dark'));
  }
  // Follow the system setting until the person picks a theme themselves.
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      let chosen = null;
      try { chosen = localStorage.getItem('cc-theme'); } catch (err) { /* storage blocked */ }
      if (!chosen) setTheme(e.matches ? 'dark' : 'light', false);
    });
  }

  function toggles() {
    const themeBtn = el('button', { type: 'button', class: 'toggle theme-btn', onclick: () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true) });
    paintThemeButton(themeBtn);
    const other = L.lang === 'ar' ? 'en' : 'ar';
    const langBtn = el('button', {
      type: 'button', class: 'toggle', lang: other, 'aria-label': t('lang_switch_label'), text: t('lang_switch'),
      onclick: () => { L.set(other); render(); }
    });
    return el('div', { class: 'toggles' }, langBtn, themeBtn);
  }

  // ---------- brand ----------

  function wordmark() {
    const [first, ...rest] = cfg.appName.split(' ');
    return el('span', { class: 'wordmark', dir: 'ltr' }, el('b', { text: first }), rest.length ? ' ' + rest.join(' ') : null);
  }
  function companyLogo(cls, onDarkOnly) {
    if (onDarkOnly) return el('img', { class: cls, src: cfg.companyLogoOnDark, alt: cfg.company });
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
  function saveSession(u) {
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(u)); } catch (e) { /* storage blocked */ }
  }
  function loadSession() {
    try {
      const u = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      if (u && (u.demo || (u.exp && u.exp * 1000 > Date.now()))) return u;
    } catch (e) { /* storage blocked */ }
    return null;
  }
  function signOut() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* storage blocked */ }
    if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
    user = null;
    api = null;
    if (route() !== '/') location.hash = '#/';
    else render();
  }
  function showSignInError(err) {
    user = null;
    api = null;
    signInError = err;
    if (route() !== '/') location.hash = '#/';
    else render();
  }
  async function startSession(u, fresh) {
    const a = window.TakeoffApi.create(u);
    try {
      const me = await a.me();
      u.reviewer = !!me.reviewer;
      u.name = me.name || u.name;
      u.profile = me.profile || null;
    } catch (err) {
      showSignInError(err);
      return;
    }
    user = u;
    api = a;
    saveSession(user);
    // Signing in from the public pages goes straight to the work page.
    if (fresh && (route() === '/terms' || route() === '/about')) history.replaceState(null, '', '#/');
    render();
  }
  function startDemo() {
    startSession({ email: 'demo.user' + DOMAIN, name: 'Demo user', reviewer: true, demo: true }, true);
  }

  // ---------- Google sign-in ----------

  let gsiPromise = null;
  let gsiReady = false;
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
  function mountGsi(slot, msg) {
    loadGsi().then(() => {
      if (!gsiReady) {
        google.accounts.id.initialize({
          client_id: cfg.googleClientId,
          hd: cfg.allowedDomain,
          auto_select: true,
          callback: (resp) => {
            let claims;
            try { claims = decodeJwt(resp.credential); } catch (e) { showSignInError(new Error(t('gsi_unreadable'))); return; }
            if (claims.hd !== cfg.allowedDomain) {
              showSignInError(new Error(t('not_company', { email: claims.email, d: DOMAIN })));
              return;
            }
            startSession({ email: claims.email, name: claims.name, exp: claims.exp, idToken: resp.credential, reviewer: false }, true);
          }
        });
        gsiReady = true;
      }
      google.accounts.id.renderButton(slot, { theme: currentTheme() === 'dark' ? 'filled_black' : 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: 280, locale: L.lang });
      // Someone already signed in to Google with a company account gets back in with one tap.
      google.accounts.id.prompt();
    }).catch(() => msg.append(errorBox(new Error(t('gsi_failed')))));
  }

  function signInButton() {
    return el('button', { type: 'button', class: 'btn btn-top', text: t('sign_in'), onclick: () => {
      if (isDemo()) { startDemo(); return; }
      if (route() !== '/') { location.hash = '#/'; return; }
      const box = document.getElementById('signin');
      if (box) box.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' });
      if (window.google && google.accounts && google.accounts.id) google.accounts.id.prompt();
    } });
  }

  function signInBlock() {
    const box = el('div', { class: 'signin', id: 'signin' });
    if (signInError) { box.append(errorBox(signInError)); signInError = null; }
    if (isDemo()) {
      box.append(
        el('button', { class: 'btn btn-big', type: 'button', text: t('open_demo'), onclick: startDemo }),
        el('p', { class: 'fine', text: t('demo_note') }));
    } else {
      const slot = el('div', { class: 'gsi' });
      const msg = el('div');
      box.append(slot, msg);
      mountGsi(slot, msg);
    }
    box.append(el('p', { class: 'fine' }, tn('only_domain', { d: DOMAIN })));
    return box;
  }

  // ---------- layout ----------

  function shell(active, ...content) {
    const signedIn = !!user;
    const bare = needsDetails();
    let links;
    if (!signedIn) links = [['#/', t('nav_about'), 'about'], ['#/terms', t('nav_terms'), 'terms']];
    else if (bare) links = [];
    else {
      links = [
        ['#/', t('nav_jobs'), 'jobs'],
        user.reviewer ? ['#/check', t('nav_check'), 'check'] : null,
        ['#/records', t('nav_records'), 'records']
      ].filter(Boolean);
    }
    const right = signedIn
      ? [toggles(),
          bare ? null : el('a', { class: 'who-name', href: '#/profile', dir: 'auto', 'aria-current': active === 'profile' ? 'page' : null, title: user.email, text: displayName() }),
          el('button', { class: 'link', type: 'button', onclick: signOut, text: t('sign_out') })]
      : [toggles(), signInButton()];

    return el('div', { class: 'page' },
      el('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); const m = document.getElementById('main'); if (m) m.focus(); }, text: t('skip') }),
      el('header', { class: 'top' },
        el('div', { class: 'top-in' },
          el('div', { class: 'brand' },
            el('a', { class: 'brand-app', href: '#/' }, el('span', { class: 'mark' }, el('img', { src: cfg.appMarkOnDark, alt: '' })), wordmark())),
          links.length ? el('nav', { class: 'nav', 'aria-label': t('nav_main') },
            links.map(([href, label, key]) => el('a', { href, class: key === active ? 'on' : null, 'aria-current': key === active ? 'page' : null, text: label }))) : null,
          el('div', { class: 'who' }, right),
          // The company logo sits at the far end of the bar, apart from the application name.
          companyLogo('brand-co', true))),
      signedIn && isDemo() ? el('div', { class: 'demo' }, el('div', { class: 'demo-in' },
        el('p', { text: t('demo_banner') }),
        bare ? null : el('button', { class: 'link', type: 'button', text: t('demo_reset'), onclick: () => { api.reset(); render(); say(t('demo_was_reset')); } }))) : null,
      el('main', { id: 'main', class: 'main', tabindex: '-1' }, content),
      footer(bare));
  }

  function footer(bare) {
    return el('footer', { class: 'foot' }, el('div', { class: 'foot-in' },
      companyLogo('foot-logo'),
      el('p', { class: 'foot-for' }, tn('foot_for', { company: cfg.company })),
      el('p', { class: 'foot-links' },
        el('a', { href: user ? '#/about' : '#/', text: t('nav_about') }),
        el('a', { href: '#/terms', text: t('nav_terms') }),
        user && !bare ? el('a', { href: '#/profile', text: t('nav_profile') }) : null)));
  }

  // ---------- home page ----------

  // A small floor plan with each device circled and numbered, the way the completed drawings come back.
  function planSheet() {
    const syms = [
      ['data', 30, 110], ['data', 150, 30], ['data', 320, 30], ['data', 400, 150], ['data', 570, 110], ['data', 160, 350], ['data', 450, 350],
      ['ap', 115, 115], ['ap', 505, 115], ['ap', 300, 290],
      ['cam', 38, 236], ['cam', 562, 236, true], ['cam', 300, 352]
    ];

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
      const tx = x > 540 ? x - 33 : x + 15;
      const ty = y - 25;
      const g = svgEl('g', { class: 'p-mark' },
        svgEl('circle', { class: 'p-ring', cx: x, cy: y, r: 17 }),
        svgEl('rect', { class: 'p-tag', x: tx, y: ty, width: 18, height: 14 }),
        svgEl('text', { class: 'p-num', x: tx + 9, y: ty + 10.5, 'text-anchor': 'middle' }, String(n)));
      return { kind, g };
    });

    const svg = svgEl('svg', { class: 'plan', viewBox: '0 0 600 380', role: 'img', 'aria-label': t('h_plan_label') },
      svgEl('g', { class: 'p-wall' },
        svgEl('rect', { x: 10, y: 10, width: 580, height: 360 }),
        svgEl('path', { d: 'M220 10V210M420 10V210M10 210H90M130 210H290M330 210H480M520 210H590' })),
      svgEl('path', { class: 'p-door', d: 'M90 210V170A40 40 0 0 1 130 210M290 210V170A40 40 0 0 1 330 210M480 210V170A40 40 0 0 1 520 210' }),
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

    const node = el('figure', { class: 'sheet' },
      el('div', { class: 'sheet-draw', dir: 'ltr' }, svg),
      el('div', { class: 'sheet-strip' }, el('span', { text: t('h_sheet') }), total),
      el('table', { class: 'sched' },
        el('caption', { text: t('h_sched') }),
        el('thead', null, el('tr', null, el('td'), el('th', { scope: 'col', text: t('h_item') }), el('th', { scope: 'col', class: 'qty', text: t('h_qty') }))),
        el('tbody', null, rows)),
      el('figcaption', { text: t('h_plan_note') }));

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
      if (!animate || reduceMotion()) { while (shown < marks.length) step(); return; }
      marks.forEach((m, i) => setTimeout(() => { if (node.isConnected && shown < marks.length) step(); }, 450 + i * 140));
    }
    return { node, play };
  }

  function renderHome() {
    setTitle(user ? t('nav_about') : '');
    const days = L.days(cfg.deleteAfterDays);
    const days30 = L.days(cfg.unconfirmedDeleteDays);
    const sheet = planSheet();
    root.replaceChildren(shell('about',
      el('section', { class: 'hero', 'aria-labelledby': 'h-title' },
        el('div', { class: 'hero-copy' },
          el('h1', { id: 'h-title', class: 'hero-title', text: t('h_title') }),
          el('p', { class: 'hero-lede', text: t('h_lede') }),
          user ? el('p', { class: 'hero-go' }, el('a', { class: 'btn btn-big', href: '#/', text: t('h_go_jobs') })) : signInBlock()),
        sheet.node),

      el('section', { class: 'home-block', 'aria-labelledby': 'out-h' },
        el('h2', { id: 'out-h', text: t('h_out_title') }),
        el('table', { class: 'register outs' },
          el('thead', null, el('tr', null, ['h_out_file', 'h_out_format', 'h_out_what'].map((h) => el('th', { scope: 'col', text: t(h) })))),
          el('tbody', null, L.get('h_outs').map(([name, format, what]) => el('tr', null,
            el('th', { scope: 'row', 'data-label': t('h_out_file'), text: name }),
            el('td', { 'data-label': t('h_out_format') }, el('span', { class: 'fmt', dir: 'ltr', text: format })),
            el('td', { 'data-label': t('h_out_what'), text: what }))))),
        el('p', { class: 'after', text: t('h_out_after') })),

      el('section', { class: 'home-block how', 'aria-labelledby': 'how-h' },
        el('h2', { id: 'how-h', text: t('h_how_title') }),
        el('ol', { class: 'steps' }, L.get('h_steps').map(([title, text], i) => el('li', null,
          el('span', { class: 'step-no', 'aria-hidden': 'true', text: String(i + 1) }),
          el('h3', { text: title }),
          el('p', { text: L.fill(text, { days, days30 }) }))))),

      el('section', { class: 'home-block', 'aria-labelledby': 'sys-h' },
        el('h2', { id: 'sys-h', text: t('h_sys_title') }),
        el('ul', { class: 'systems' }, cfg.scopes.map((s) => el('li', { text: L.scope(s) }))),
        el('p', { class: 'after', text: t('h_sys_note') })),

      el('section', { class: 'home-block next', 'aria-labelledby': 'next-h' },
        el('h2', { id: 'next-h' }, el('span', { text: t('h_next_title') }), el('span', { class: 'tag tag-wait', text: t('h_next_tag') })),
        el('p', { text: t('h_next_body') }),
        el('p', { text: t('h_next_body2') })),

      el('section', { class: 'home-block home-files', 'aria-labelledby': 'files-h' },
        el('h2', { id: 'files-h', text: t('h_files_title') }),
        el('p', { text: t('h_files_body', { days, days30 }) }),
        el('p', null, el('a', { href: '#/terms', text: t('h_terms_link') })))));
    sheet.play(!homePlayed);
    homePlayed = true;
  }

  // ---------- terms and rules ----------

  function renderTerms() {
    setTitle(t('terms_title'));
    const params = { app: cfg.appName, company: cfg.company, d: DOMAIN, days: L.days(cfg.deleteAfterDays), days30: L.days(cfg.unconfirmedDeleteDays) };
    root.replaceChildren(shell('terms', el('article', { class: 'terms', 'aria-labelledby': 'terms-h' },
      el('h1', { id: 'terms-h', text: t('terms_title') }),
      el('p', { class: 'terms-date', text: t('terms_updated', { date: fmtDate(cfg.termsVersion) }) }),
      el('p', { class: 'terms-intro' }, tn('terms_intro', params)),
      el('ol', { class: 'clauses' }, L.get('terms').map((sec) => el('li', null,
        el('h2', { text: sec.h }),
        el('ol', { class: 'subclauses' }, sec.items.map((item) => el('li', null, el('span', null, tpl(item, params)))))))))));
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
    const title = el('input', { id: 'pf-title', autocomplete: 'organization-title', dir: 'auto', required: true, value: p.title || '' });
    const dept = el('select', { id: 'pf-dept', required: true },
      el('option', { value: '', text: t('pf_dept_pick') }),
      cfg.departments.map((d) => el('option', { value: d, selected: p.dept === d, text: L.dept(d) })));
    const mobile = el('input', { id: 'pf-mobile', type: 'tel', autocomplete: 'tel', inputmode: 'tel', dir: 'ltr', value: p.mobile || '' });
    const office = el('input', { id: 'pf-office', autocomplete: 'off', dir: 'auto', value: p.office || '' });
    const accept = el('input', { type: 'checkbox', id: 'pf-accept', 'aria-label': t('pf_accept', { terms: t('pf_terms_link') }) });
    const msg = el('div');
    const saveBtn = el('button', { class: 'btn', type: 'submit', text: first ? t('pf_save_first') : t('pf_save') });

    const field = (id, label, control, hint) => el('div', { class: 'field' },
      el('label', { for: id, text: label }), control, hint ? el('p', { class: 'hint', text: hint }) : null);

    async function submit(e) {
      e.preventDefault();
      msg.replaceChildren();
      const phone = westernDigits(mobile.value).trim();
      const missing = [];
      if (!name.value.trim()) missing.push(t('pf_name'));
      if (!title.value.trim()) missing.push(t('pf_title'));
      if (!dept.value) missing.push(t('pf_dept'));
      const problems = [];
      if (missing.length) problems.push(t('pf_missing', { list: listJoin(missing) }));
      if (phone && !/^\+?[0-9 ]{7,20}$/.test(phone)) problems.push(t('pf_mobile_bad'));
      if (mustAccept && !accept.checked) problems.push(t('pf_must_accept'));
      if (problems.length) {
        msg.replaceChildren(el('div', { class: 'error', role: 'alert' }, problems.map((x) => el('p', { text: x }))));
        return;
      }
      const profile = {
        name: name.value.trim(), title: title.value.trim(), dept: dept.value, mobile: phone, office: office.value.trim(),
        termsVersion: mustAccept ? cfg.termsVersion : p.termsVersion,
        acceptedOn: mustAccept ? new Date().toISOString() : p.acceptedOn,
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
          el('p', { class: 'hint', text: t('pf_from_google') })),
        field('pf-title', t('pf_title'), title),
        field('pf-dept', t('pf_dept'), dept),
        field('pf-mobile', t('pf_mobile'), mobile, t('pf_mobile_hint')),
        field('pf-office', t('pf_office'), office, t('pf_office_hint'))),
      el('section', { class: 'rules', 'aria-labelledby': 'rules-h' },
        el('h2', { id: 'rules-h', text: t('pf_rules_title') }),
        el('ol', null, L.get('rules').map((r) => el('li', { text: L.fill(r, { days: L.days(cfg.deleteAfterDays), days30: L.days(cfg.unconfirmedDeleteDays) }) }))),
        mustAccept
          ? el('div', { class: 'accept' }, accept,
              el('label', { for: 'pf-accept' }, tn('pf_accept', { terms: el('a', { href: '#/terms', target: '_blank', rel: 'noopener', text: t('pf_terms_link') }) })))
          : el('p', { class: 'hint', text: t('pf_accepted_on', { date: fmtDate(p.acceptedOn) }) })),
      el('div', { class: 'send-row' }, saveBtn),
      msg);

    root.replaceChildren(shell('profile', el('section', { class: 'details-page', 'aria-labelledby': 'w-h' },
      el('h1', { id: 'w-h', text: t('w_title') }),
      el('p', { class: 'lede', text: first ? t('w_intro') : again ? t('w_intro_again') : t('w_edit_intro') }),
      form)));
  }

  // ---------- jobs page ----------

  async function renderJobs() {
    setTitle(t('nav_jobs'));
    const listSlot = el('div', null, el('p', { class: 'muted', text: t('loading_jobs') }));
    root.replaceChildren(shell('jobs', sendPanel(() => loadList()), el('section', { class: 'block', 'aria-labelledby': 'jobs-h' },
      el('h2', { id: 'jobs-h', text: t('your_jobs') }), listSlot)));

    async function loadList() {
      try {
        const jobs = await api.listJobs();
        listSlot.replaceChildren(jobs.length ? jobTable(jobs) : el('p', { class: 'empty', text: t('no_jobs') }));
      } catch (err) {
        listSlot.replaceChildren(errorBox(err));
      }
    }
    loadList();
  }

  function jobTable(jobs) {
    const order = { questions: 0, ready: 1, checking: 2, counting: 3, received: 4, confirmed: 5 };
    jobs.sort((a, b) => (order[a.status] - order[b.status]) || (b.sentOn > a.sentOn ? 1 : -1));
    const head = ['col_job', 'col_project', 'col_sent_by', 'col_sent', 'col_due', 'col_status'];
    return el('table', { class: 'register' },
      el('thead', null, el('tr', null, head.map((h) => el('th', { scope: 'col', text: t(h) })))),
      el('tbody', null, jobs.map((j) => el('tr', { class: j.status === 'questions' ? 'row-ask' : null },
        el('td', { class: 'num', 'data-label': t('col_job') }, el('a', { href: '#/job/' + j.id, dir: 'ltr', text: j.id })),
        el('td', { class: 'proj', 'data-label': t('col_project') }, el('a', { href: '#/job/' + j.id, dir: 'auto', text: j.project })),
        el('td', { 'data-label': t('col_sent_by') }, j.sentBy === user.email ? t('you') : ltr(shortName(j.sentBy))),
        el('td', { 'data-label': t('col_sent'), text: fmtShort(j.sentOn) }),
        el('td', { 'data-label': t('col_due'), text: fmtShort(j.due) }),
        el('td', { 'data-label': t('col_status') }, statusTag(j))))));
  }

  function sendPanel(onSent) {
    const files = [];
    const input = el('input', { type: 'file', id: 'files', multiple: true, accept: cfg.acceptedFiles, class: 'sr-only' });
    const fileList = el('ul', { class: 'files' });
    const details = el('div', { class: 'details', hidden: true });
    const result = el('div');

    const drop = el('label', { class: 'drop', for: 'files' },
      el('span', { class: 'drop-main', text: t('drop_main') }),
      el('span', { class: 'drop-sub' }, tn('drop_sub', { pick: el('span', { class: 'drop-pick', text: t('drop_pick') }) })));

    function addFiles(list) {
      for (const f of list) if (!files.some((x) => x.name === f.name && x.size === f.size)) files.push(f);
      drawFiles();
    }
    function drawFiles() {
      fileList.replaceChildren(...files.map((f, i) => el('li', null,
        el('span', { class: 'f-name', dir: 'auto', text: f.name }),
        el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }),
        el('button', { type: 'button', class: 'link', 'aria-label': t('remove_file', { name: f.name }), text: t('remove'), onclick: () => { files.splice(i, 1); drawFiles(); } }))));
      const had = !details.hidden;
      details.hidden = files.length === 0;
      drop.classList.toggle('drop-has', files.length > 0);
      if (!had && files.length) { const first = details.querySelector('input'); if (first) first.focus(); }
    }

    input.addEventListener('change', () => { addFiles(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drop-over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('drop-over'); }));
    drop.addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); });

    const project = el('input', { id: 'f-project', name: 'project', required: true, autocomplete: 'off', dir: 'auto' });
    const client = el('input', { id: 'f-client', name: 'client', autocomplete: 'off', dir: 'auto' });
    const due = el('input', { id: 'f-due', name: 'due', type: 'date' });
    const team = el('input', { id: 'f-team', name: 'team', autocomplete: 'off', dir: 'ltr', placeholder: 'name' + DOMAIN + ', name' + DOMAIN });
    const notes = el('textarea', { id: 'f-notes', name: 'notes', rows: '3', dir: 'auto' });
    const scopeBoxes = cfg.scopes.map((s) => el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'scope', value: s }), el('span', { text: L.scope(s) })));
    const specInputs = cfg.specDefaults.map((d) => {
      const inp = el('input', { id: 'spec-' + d.key, type: 'number', min: '0', step: 'any', inputmode: 'decimal', dir: 'ltr', placeholder: d.value === '' ? t('as_drawn') : String(d.value) });
      return { d, inp };
    });
    const progress = el('div', { class: 'progress', hidden: true }, el('div', { class: 'progress-bar' }), el('span', { class: 'progress-text' }));
    const sendBtn = el('button', { class: 'btn', type: 'submit', text: t('send_btn') });

    const field = (id, label, control, hint) => el('div', { class: 'field' },
      el('label', { for: id, text: label }), control, hint ? el('p', { class: 'hint', text: hint }) : null);

    details.append(
      el('div', { class: 'grid3' },
        field('f-project', t('f_project'), project),
        field('f-client', t('f_client'), client, t('optional')),
        field('f-due', t('f_due'), due, t('optional'))),
      el('fieldset', { class: 'scope' }, el('legend', { text: t('f_scope') }), el('div', { class: 'checks' }, scopeBoxes)),
      field('f-team', t('f_team'), team, t('f_team_hint')),
      el('details', { class: 'specs' },
        el('summary', { text: t('specs_summary') }),
        el('p', { class: 'hint', text: t('specs_hint') }),
        el('div', { class: 'spec-grid' }, specInputs.map(({ d, inp }) => el('div', { class: 'spec' },
          el('label', { for: inp.id, text: L.spec(d.key) }), el('div', { class: 'unit' }, inp, el('span', { text: L.unit(d.unit) })))))),
      field('f-notes', t('f_notes'), notes, t('f_notes_hint')),
      el('div', { class: 'send-row' }, sendBtn, progress));

    const form = el('form', { class: 'send', novalidate: true, onsubmit: submit }, input, drop, fileList, details, result);

    async function submit(e) {
      e.preventDefault();
      result.replaceChildren();
      const scope = scopeBoxes.map((l) => l.querySelector('input')).filter((c) => c.checked).map((c) => c.value);
      const teamList = team.value.split(/[,;\s،]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
      const badMail = teamList.filter((m) => !m.endsWith(DOMAIN));
      const problems = [];
      if (!files.length) problems.push(tn('p_files'));
      if (!project.value.trim()) problems.push(tn('p_project'));
      if (!scope.length) problems.push(tn('p_scope'));
      if (badMail.length) problems.push(tn('p_team', { d: DOMAIN, list: badMail.join(', ') }));
      if (problems.length) {
        result.append(el('div', { class: 'error', role: 'alert' }, el('p', { text: t('before_sending') }), el('ul', null, problems.map((p) => el('li', null, p)))));
        return;
      }
      const specs = {};
      for (const { d, inp } of specInputs) if (inp.value !== '') specs[d.key] = Number(inp.value);

      sendBtn.disabled = true;
      progress.hidden = false;
      const bar = progress.querySelector('.progress-bar');
      const txt = progress.querySelector('.progress-text');
      try {
        const job = await api.createJob(
          { project: project.value.trim(), client: client.value.trim(), due: due.value, scope, team: teamList, specs, notes: notes.value.trim() },
          files.slice(),
          (sent, total) => {
            bar.style.width = Math.round((sent / total) * 100) + '%';
            txt.replaceChildren(...tn('uploading', { a: fmtSize(sent), b: fmtSize(total) }));
          });
        files.length = 0;
        form.reset();
        drawFiles();
        const link = el('a', { href: '#/job/' + job.id }, ltr(job.id), ' ', el('bdi', { text: job.project }));
        result.append(el('p', { class: 'ok', role: 'status' }, tn('sent_ok', { link })));
        say(t('sent_say'));
        onSent();
      } catch (err) {
        result.append(errorBox(err));
      } finally {
        sendBtn.disabled = false;
        progress.hidden = true;
        bar.style.width = '0';
      }
    }

    return el('section', { class: 'block block-send', 'aria-labelledby': 'send-h' },
      el('h1', { id: 'send-h', text: t('send_title') }), form);
  }

  // ---------- job page ----------

  async function renderJob(id) {
    setTitle(id);
    root.replaceChildren(shell('jobs', el('p', { class: 'muted', text: t('loading_job') })));
    let job;
    try {
      job = await api.getJob(id);
    } catch (err) {
      root.replaceChildren(shell('jobs', backLink(), errorBox(err)));
      return;
    }
    drawJob(job);

    function drawJob(j) {
      setTitle(j.id + ' ' + j.project);
      const open = j.versions.length && j.status !== 'confirmed' && j.status !== 'checking';
      root.replaceChildren(shell('jobs',
        backLink(),
        titleBlock(j),
        track(j),
        questionsBlock(j, drawJob),
        versionsBlock(j),
        reviewerBlock(j, drawJob),
        open ? receiptBlock(j, drawJob) : null,
        j.status === 'confirmed' ? deletionNote(j) : null,
        open ? issueBlock(j, drawJob) : null,
        j.issues.length ? issuesList(j) : null,
        activityBlock(j)));
      const main = document.getElementById('main');
      if (main) main.focus({ preventScroll: true });
    }
  }

  function backLink() {
    return el('p', { class: 'back' }, el('a', { href: '#/', text: t('all_jobs') }));
  }

  function titleBlock(j) {
    const cell = (label, value, cls) => el('div', { class: 'tb-cell ' + (cls || '') },
      el('span', { class: 'tb-label', text: label }),
      el('span', { class: 'tb-value' }, value || el('span', { class: 'muted', text: t('none') })));
    const list = (arr) => (arr.length ? arr.map((x, i) => [i ? ', ' : '', ltr(x)]) : null);
    return el('section', { class: 'titleblock', 'aria-label': t('tb_label') },
      el('div', { class: 'tb-head' },
        el('h1', { class: 'tb-project', dir: 'auto', text: j.project }),
        el('div', { class: 'tb-no' }, el('span', { class: 'tb-label', text: t('tb_no') }), el('span', { class: 'tb-id', dir: 'ltr', text: j.id }))),
      el('div', { class: 'tb-grid' },
        cell(t('tb_client'), j.client ? el('bdi', { text: j.client }) : null),
        cell(t('tb_sent_by'), ltr(j.sentBy)),
        cell(t('tb_sent'), fmtDate(j.sentOn)),
        cell(t('tb_due'), fmtDate(j.due)),
        cell(t('tb_scope'), listJoin(j.scope.map(L.scope)), 'tb-wide'),
        cell(t('tb_team'), list(j.team), 'tb-wide'),
        cell(t('tb_specs'), specsText(j.specs), 'tb-wide'),
        cell(t('tb_notes'), j.notes ? el('bdi', { text: j.notes }) : null, 'tb-wide'),
        cell(t('tb_files'), j.files.map((f, i) => [i ? ', ' : '', ltr(f.name + ' (' + fmtSize(f.size) + ')')]), 'tb-full'),
        cell(t('tb_status'), statusTag(j), 'tb-status')));
  }

  function specsText(specs) {
    const parts = cfg.specDefaults.filter((d) => specs && specs[d.key] != null)
      .map((d) => L.spec(d.key) + ' ' + specs[d.key] + ' ' + L.unit(d.unit));
    return parts.length ? listJoin(parts) : t('company_defaults');
  }

  function track(j) {
    const steps = ['tr_received', 'tr_counting', 'tr_checking', 'tr_ready', 'tr_confirmed', 'tr_deleted'];
    const at = { received: 0, counting: 1, questions: 1, checking: 2, ready: 3, confirmed: 4 }[j.status] || 0;
    return el('ol', { class: 'track', 'aria-label': t('tr_label') }, steps.map((s, i) => el('li', {
      class: i < at ? 'past' : i === at ? 'now' : null, 'aria-current': i === at ? 'step' : null
    }, el('span', { text: t(s) }), i === 1 && j.status === 'questions' ? el('span', { class: 'track-flag', text: t('tr_flag') }) : null)));
  }

  function versionsBlock(j) {
    const visible = j.status === 'checking' && !user.reviewer ? j.versions.slice(0, -1) : j.versions;
    const body = visible.length
      ? el('table', { class: 'revs' },
          el('thead', null, el('tr', null, ['v_col', 'v_issued', 'v_files', 'v_note'].map((h) => el('th', { scope: 'col', text: t(h) })))),
          el('tbody', null, visible.slice().reverse().map((v) => el('tr', null,
            el('td', { class: 'rev-cell', 'data-label': t('v_col') }, revMark(v.v)),
            el('td', { 'data-label': t('v_issued'), text: fmtDate(v.issuedOn) }),
            el('td', { 'data-label': t('v_files') }, el('ul', { class: 'dl' }, v.files.map((f) => el('li', null,
              el('button', { type: 'button', class: 'link', dir: 'ltr', text: f.name, onclick: () => download(j.id, v.v, f.name) }),
              el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }))))),
            el('td', { 'data-label': t('v_note') }, v.note ? el('bdi', { text: v.note }) : '')))))
      : el('p', { class: 'empty', text: j.status === 'checking' ? t('v_checking') : t('v_none') });
    return el('section', { class: 'block', 'aria-labelledby': 'v-h' }, el('h2', { id: 'v-h', text: t('versions') }), body);
  }

  async function download(jobId, v, name) {
    try {
      const res = await api.download(jobId, v, name);
      // Live mode returns a Drive link; demo mode returns a small text file.
      if (res && res.url) {
        const link = el('a', { href: res.url, target: '_blank', rel: 'noopener' });
        document.body.append(link);
        link.click();
        link.remove();
        return;
      }
      const url = URL.createObjectURL(res);
      const a = el('a', { href: url, download: isDemo() ? name + ' (demo).txt' : name });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      alert(errText(err));
    }
  }

  function questionsBlock(j, redraw) {
    if (!j.questions.length) return null;
    const open = j.questions.filter((q) => !q.answer);
    const boxes = {};
    const msg = el('div');
    const form = el('form', { class: 'qs', onsubmit: async (e) => {
      e.preventDefault();
      const answers = {};
      for (const [id, box] of Object.entries(boxes)) answers[id] = box.value;
      if (!Object.values(answers).some((a) => a.trim())) { msg.replaceChildren(errorBox(new Error(t('q_empty')))); return; }
      try { redraw(await api.answerQuestions(j.id, answers)); say(t('q_say')); } catch (err) { msg.replaceChildren(errorBox(err)); }
    } },
    el('ol', { class: 'q-list' }, j.questions.map((q) => {
      const box = el('textarea', { id: 'a-' + q.id, rows: '2', dir: 'auto' });
      if (!q.answer) boxes[q.id] = box;
      return el('li', null,
        el('p', { class: 'q-text', dir: 'auto', text: q.text }),
        q.answer
          ? el('p', { class: 'q-answer' }, el('span', { class: 'muted', text: t('q_answered') + ' ' }), el('bdi', { text: q.answer }))
          : el('div', null, el('label', { class: 'sr-only', for: 'a-' + q.id, text: t('q_answer') }), box));
    })),
    open.length ? el('button', { class: 'btn', type: 'submit', text: t('q_send') }) : null,
    msg);
    return el('section', { class: 'block block-ask', 'aria-labelledby': 'q-h' },
      el('h2', { id: 'q-h', text: open.length ? t('q_title') : t('q_done') }),
      open.length ? el('p', { class: 'hint', text: t('q_hint') }) : null,
      form);
  }

  function receiptBlock(j, redraw) {
    const msg = el('div');
    const n = j.versions.length;
    const days = L.days(cfg.deleteAfterDays);
    const btn = el('button', { class: 'btn', type: 'button', text: t('r_btn'), onclick: async () => {
      if (!confirm(t('r_confirm', { n, days }))) return;
      btn.disabled = true;
      try { redraw(await api.confirmReceipt(j.id)); say(t('r_say')); } catch (err) { msg.replaceChildren(errorBox(err)); btn.disabled = false; }
    } });
    const by = unconfirmedDeleteOn(j);
    const left = by ? Math.max(1, daysUntil(by)) : 0;
    return el('section', { class: 'block block-receipt', 'aria-labelledby': 'r-h' },
      el('h2', { id: 'r-h', text: t('r_title') }),
      el('p', null, tn('r_body', { n, days })),
      by ? el('p', { class: left <= 7 ? 'clock clock-near' : 'clock' },
        tn('r_clock', { date: fmtDate(by), days: L.days(cfg.unconfirmedDeleteDays), n, left: L.days(left) })) : null,
      btn, msg);
  }

  function deletionNote(j) {
    const left = daysUntil(j.deleteOn);
    const when = left <= 1 ? t('d_tomorrow') : t('d_in', { days: L.days(left) });
    return el('section', { class: 'block block-receipt', 'aria-labelledby': 'd-h' },
      el('h2', { id: 'd-h', text: t('d_title') }),
      el('p', null, tn('d_body', { a: fmtDate(j.confirmedOn), b: fmtDate(j.deleteOn), when })),
      j.keepForTesting ? el('p', { class: 'hint', text: t('d_keep') }) : null);
  }

  function issueBlock(j, redraw) {
    const files = [];
    const text = el('textarea', { id: 'issue-text', rows: '4', required: true, dir: 'auto' });
    const fileInput = el('input', { type: 'file', id: 'issue-files', multiple: true });
    const list = el('ul', { class: 'files' });
    const msg = el('div');
    fileInput.addEventListener('change', () => {
      for (const f of fileInput.files) files.push(f);
      fileInput.value = '';
      list.replaceChildren(...files.map((f) => el('li', null, el('span', { class: 'f-name', dir: 'auto', text: f.name }), el('span', { class: 'f-size', dir: 'ltr', text: fmtSize(f.size) }))));
    });
    const form = el('form', { class: 'issue', onsubmit: async (e) => {
      e.preventDefault();
      if (!text.value.trim()) { msg.replaceChildren(errorBox(new Error(t('i_empty')))); return; }
      try { redraw(await api.reportIssue(j.id, text.value.trim(), files)); say(t('i_say')); } catch (err) { msg.replaceChildren(errorBox(err)); }
    } },
    el('div', { class: 'field' }, el('label', { for: 'issue-text', text: t('i_what') }), text, el('p', { class: 'hint', text: t('i_hint') })),
    el('div', { class: 'field' }, el('label', { for: 'issue-files', text: t('i_attach') }), fileInput, list),
    el('button', { class: 'btn btn-quiet', type: 'submit', text: t('i_send') }), msg);
    return el('section', { class: 'block', 'aria-labelledby': 'i-h' }, el('h2', { id: 'i-h', text: t('i_title') }), form);
  }

  function issuesList(j) {
    return el('section', { class: 'block', 'aria-labelledby': 'il-h' },
      el('h2', { id: 'il-h', text: t('i_list') }),
      el('ul', { class: 'log' }, j.issues.map((i) => el('li', null,
        el('span', { class: 'log-at', text: fmtTime(i.at) }),
        el('span', null, el('bdi', { text: i.text }), ' ', el('span', { class: 'muted', dir: 'ltr', text: shortName(i.by) }),
          i.files.length ? el('span', { class: 'muted' }, ' (', ltr(i.files.map((f) => f.name).join(', ')), ')') : null)))));
  }

  function reviewerBlock(j, redraw) {
    if (!user.reviewer) return null;
    const msg = el('div');
    const keep = el('input', { type: 'checkbox', id: 'keep', onchange: async () => {
      try { redraw(await api.setKeepForTesting(j.id, keep.checked)); } catch (err) { msg.replaceChildren(errorBox(err)); }
    } });
    keep.checked = !!j.keepForTesting;
    const n = j.versions.length;
    const parts = [];
    if (j.status === 'checking') {
      const note = el('input', { id: 'sendback-note', dir: 'auto', placeholder: t('rv_change') });
      parts.push(el('p', null, tn('rv_wait', { n })),
        el('div', { class: 'send-row' },
          el('button', { class: 'btn', type: 'button', text: t('rv_release', { n }), onclick: async () => {
            try { redraw(await api.releaseVersion(j.id)); say(t('rv_released')); } catch (err) { msg.replaceChildren(errorBox(err)); }
          } }),
          el('label', { class: 'sr-only', for: 'sendback-note', text: t('rv_change') }), note,
          el('button', { class: 'btn btn-quiet', type: 'button', text: t('rv_back'), onclick: async () => {
            if (!note.value.trim()) { msg.replaceChildren(errorBox(new Error(t('rv_back_empty')))); return; }
            try { redraw(await api.sendBack(j.id, note.value.trim())); say(t('rv_sent_back')); } catch (err) { msg.replaceChildren(errorBox(err)); }
          } })));
    }
    parts.push(el('label', { class: 'check' }, keep, el('span', { text: t('rv_keep') })));
    return el('section', { class: 'block block-review', 'aria-labelledby': 'rv-h' }, el('h2', { id: 'rv-h', text: t('rv_title') }), parts, msg);
  }

  function activityText(a) {
    if (!a.kind) return [el('bdi', { text: a.text || '' })];
    return tn('a_' + a.kind, { by: a.by ? ltr(a.by) : '', v: a.v, n: a.n, note: a.note });
  }

  function activityBlock(j) {
    return el('section', { class: 'block', 'aria-labelledby': 'a-h' },
      el('h2', { id: 'a-h', text: t('activity') }),
      el('ul', { class: 'log' }, j.activity.slice().reverse().map((a) => el('li', null,
        el('span', { class: 'log-at', text: fmtTime(a.at) }), el('span', null, activityText(a))))));
  }

  // ---------- reviewer queue ----------

  async function renderCheck() {
    if (!user.reviewer) { location.hash = '#/'; return; }
    setTitle(t('check_title'));
    const slot = el('div', null, el('p', { class: 'muted', text: t('loading') }));
    root.replaceChildren(shell('check', el('section', { class: 'block', 'aria-labelledby': 'c-h' },
      el('h1', { id: 'c-h', text: t('check_title') }),
      el('p', { class: 'hint', text: t('check_hint') }), slot)));
    try {
      const jobs = (await api.listJobs()).filter((j) => j.status === 'checking');
      slot.replaceChildren(jobs.length ? jobTable(jobs) : el('p', { class: 'empty', text: t('check_none') }));
    } catch (err) { slot.replaceChildren(errorBox(err)); }
  }

  // ---------- records ----------

  async function renderRecords() {
    setTitle(t('rec_title'));
    const slot = el('div', null, el('p', { class: 'muted', text: t('loading') }));
    root.replaceChildren(shell('records', el('section', { class: 'block', 'aria-labelledby': 'rec-h' },
      el('h1', { id: 'rec-h', text: t('rec_title') }),
      el('p', { class: 'hint', text: t('rec_hint') }), slot)));
    try {
      const recs = await api.listRecords();
      const head = ['col_job', 'col_project', 'col_sent_by', 'col_sent', 'col_confirmed', 'col_deleted', 'col_summary'];
      slot.replaceChildren(recs.length ? el('table', { class: 'register' },
        el('thead', null, el('tr', null, head.map((h) => el('th', { scope: 'col', text: t(h) })))),
        el('tbody', null, recs.map((r) => el('tr', null,
          el('td', { class: 'num', 'data-label': t('col_job') }, ltr(r.id)),
          el('td', { class: 'proj', 'data-label': t('col_project') }, el('bdi', { text: r.project })),
          el('td', { 'data-label': t('col_sent_by') }, ltr(shortName(r.sentBy))),
          el('td', { 'data-label': t('col_sent'), text: fmtShort(r.sentOn) }),
          el('td', { 'data-label': t('col_confirmed'), text: r.confirmedOn ? fmtShort(r.confirmedOn) : t('rec_unconfirmed') }),
          el('td', { 'data-label': t('col_deleted'), text: fmtShort(r.deletedOn) }),
          el('td', { 'data-label': t('col_summary') }, el('details', { class: 'summary' }, el('summary', { text: t('rec_read') }), el('pre', { dir: 'auto', text: r.summary }))))))) : el('p', { class: 'empty', text: t('rec_none') }));
    } catch (err) { slot.replaceChildren(errorBox(err)); }
  }

  // ---------- routing ----------

  function render() {
    const h = route();
    if (!user) {
      if (h === '/terms') renderTerms(); else renderHome();
    } else if (h === '/terms') renderTerms();
    else if (needsDetails()) renderDetails();
    else {
      const m = h.match(/^\/job\/([A-Za-z0-9-]+)$/);
      if (m) renderJob(m[1]);
      else if (h === '/check') renderCheck();
      else if (h === '/records') renderRecords();
      else if (h === '/about') renderHome();
      else if (h === '/profile') renderDetails();
      else renderJobs();
    }
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', render);
  window.addEventListener('takeoff:signedout', () => {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* storage blocked */ }
    if (user) showSignInError(new Error(t('e_signed_out')));
  });

  const saved = loadSession();
  if (saved) startSession(saved, false); else render();
})();
