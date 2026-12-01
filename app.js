(function () {
  const cfg = window.APP_CONFIG;
  const root = document.getElementById('app');
  const announcer = document.getElementById('announce');
  const SESSION_KEY = 'takeoff-desk-session';
  let user = null;
  let api = null;

  document.title = cfg.appName;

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

  const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const fmtShort = (s) => (s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');
  const fmtTime = (s) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function fmtSize(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(1) + ' GB';
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e8 ? 0 : 1) + ' MB';
    if (n >= 1e3) return Math.round(n / 1e3) + ' KB';
    return n + ' bytes';
  }
  function daysUntil(s) {
    return Math.max(0, Math.ceil((new Date(s).getTime() - Date.now()) / 86400000));
  }
  function say(text) {
    announcer.textContent = '';
    setTimeout(() => { announcer.textContent = text; }, 30);
  }
  function errorBox(err) {
    return el('p', { class: 'error', role: 'alert', text: err && err.message ? err.message : String(err) });
  }
  function revMark(n) {
    return el('span', { class: 'rev', text: 'V' + n });
  }

  const STATUS = {
    received: { label: 'Received', tone: 'wait' },
    counting: { label: 'Counting', tone: 'work' },
    questions: { label: 'Questions for you', tone: 'ask' },
    checking: { label: 'Being checked', tone: 'work' },
    ready: { label: 'Ready', tone: 'done' },
    confirmed: { label: 'Confirmed', tone: 'closed' }
  };
  function statusText(j) {
    if (j.status === 'ready') return 'V' + j.versions.length + ' ready';
    if (j.status === 'confirmed') return 'Confirmed, files go ' + fmtShort(j.deleteOn);
    return STATUS[j.status] ? STATUS[j.status].label : j.status;
  }
  function statusTag(j) {
    const tone = STATUS[j.status] ? STATUS[j.status].tone : 'wait';
    return el('span', { class: 'tag tag-' + tone }, statusText(j));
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
    location.hash = '';
    render();
  }
  async function startSession(u) {
    user = u;
    api = window.TakeoffApi.create(u);
    if (!u.demo) {
      try {
        const me = await api.me();
        user.reviewer = !!me.reviewer;
        user.name = me.name || user.name;
      } catch (err) {
        user = null;
        api = null;
        renderSignIn(err);
        return;
      }
    }
    saveSession(user);
    render();
  }

  // ---------- layout ----------

  function mark(onDark) {
    return el('img', { class: 'mark', src: onDark ? cfg.appMarkOnDark : cfg.appMark, alt: '' });
  }
  function companyLogo(onDark, cls) {
    return el('img', { class: cls, src: onDark ? cfg.companyLogoOnDark : cfg.companyLogo, alt: cfg.company });
  }

  function shell(active, ...content) {
    const demo = window.TakeoffApi.isDemo();
    const links = [
      ['#/', 'Jobs', 'jobs'],
      user.reviewer ? ['#/check', 'To check', 'check'] : null,
      ['#/records', 'Records', 'records']
    ].filter(Boolean);
    return el('div', { class: 'page' },
      el('header', { class: 'top' },
        el('div', { class: 'top-in' },
          el('div', { class: 'brand' },
            el('a', { class: 'brand-app', href: '#/' }, mark(true), el('span', { text: cfg.appName })),
            companyLogo(true, 'brand-co')),
          el('nav', { class: 'nav', 'aria-label': 'Main' },
            links.map(([href, label, key]) => el('a', { href, class: key === active ? 'on' : null, 'aria-current': key === active ? 'page' : null, text: label }))),
          el('div', { class: 'who' },
            el('span', { class: 'who-mail', text: user.email }),
            el('button', { class: 'link', type: 'button', onclick: signOut, text: 'Sign out' })))),
      demo ? el('div', { class: 'demo' }, el('div', { class: 'demo-in' },
        el('p', null, 'Demo mode. Nothing you send here is uploaded, and the jobs shown are examples.'),
        el('button', { class: 'link', type: 'button', text: 'Reset the demo', onclick: () => { api.reset(); render(); say('Demo reset'); } }))) : null,
      el('main', { id: 'main', class: 'main', tabindex: '-1' }, content));
  }

  // ---------- sign in ----------

  function renderSignIn(err) {
    const demo = window.TakeoffApi.isDemo();
    const btnSlot = el('div', { class: 'gsi' });
    const msg = el('div');
    if (err) msg.append(errorBox(err));

    const box = el('div', { class: 'signin' },
      el('h1', { class: 'signin-app' }, mark(false), el('span', { text: cfg.appName })),
      el('p', { class: 'lede', text: 'Send drawings for takeoff and get the BOQ and completed drawings back.' }),
      msg,
      demo
        ? el('div', { class: 'signin-demo' },
            el('button', { class: 'btn', type: 'button', text: 'Open the demo', onclick: () => startSession({ email: 'demo.user@datacore.com.sa', name: 'Demo user', reviewer: true, demo: true }) }),
            el('p', { class: 'fine', text: 'Google sign-in is not connected yet, so the site runs as a demo. Nothing is uploaded.' }))
        : btnSlot,
      el('p', { class: 'fine', text: 'Only @' + cfg.allowedDomain + ' accounts can sign in.' }),
      el('div', { class: 'signin-co' }, el('span', { text: 'for' }), companyLogo(false, 'signin-co-logo')));
    root.replaceChildren(el('main', { id: 'main', class: 'signin-page' }, box));

    if (!demo) {
      loadGsi().then(() => {
        google.accounts.id.initialize({
          client_id: cfg.googleClientId,
          hd: cfg.allowedDomain,
          auto_select: true,
          callback: (resp) => {
            let claims;
            try { claims = decodeJwt(resp.credential); } catch (e) { return renderSignIn(new Error('Google sign-in returned something unreadable. Try again.')); }
            if (claims.hd !== cfg.allowedDomain) {
              return renderSignIn(new Error(claims.email + ' is not a company account. Sign in with your @' + cfg.allowedDomain + ' account.'));
            }
            startSession({ email: claims.email, name: claims.name, exp: claims.exp, idToken: resp.credential, reviewer: false });
          }
        });
        google.accounts.id.renderButton(btnSlot, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: 280 });
      }).catch(() => msg.append(errorBox(new Error('Google sign-in could not load. Check the connection and reload the page.'))));
    }
  }

  let gsiPromise = null;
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

  // ---------- jobs page ----------

  async function renderJobs() {
    const listSlot = el('div', null, el('p', { class: 'muted', text: 'Loading your jobs' }));
    root.replaceChildren(shell('jobs', sendPanel(() => loadList()), el('section', { class: 'block', 'aria-labelledby': 'jobs-h' },
      el('h2', { id: 'jobs-h', text: 'Your jobs' }), listSlot)));

    async function loadList() {
      try {
        const jobs = await api.listJobs();
        listSlot.replaceChildren(jobs.length ? jobTable(jobs) : el('p', { class: 'empty', text: 'No jobs yet. Drop drawings above to send your first one.' }));
      } catch (err) {
        listSlot.replaceChildren(errorBox(err));
      }
    }
    loadList();
  }

  function jobTable(jobs) {
    const order = { questions: 0, ready: 1, checking: 2, counting: 3, received: 4, confirmed: 5 };
    jobs.sort((a, b) => (order[a.status] - order[b.status]) || (b.sentOn > a.sentOn ? 1 : -1));
    return el('table', { class: 'register' },
      el('thead', null, el('tr', null,
        el('th', { scope: 'col', text: 'Job' }), el('th', { scope: 'col', text: 'Project' }), el('th', { scope: 'col', text: 'Sent by' }),
        el('th', { scope: 'col', text: 'Sent' }), el('th', { scope: 'col', text: 'Due' }), el('th', { scope: 'col', text: 'Status' }))),
      el('tbody', null, jobs.map((j) => el('tr', { class: j.status === 'questions' ? 'row-ask' : null },
        el('td', { class: 'num', 'data-label': 'Job' }, el('a', { href: '#/job/' + j.id, text: j.id })),
        el('td', { class: 'proj', 'data-label': 'Project' }, el('a', { href: '#/job/' + j.id, text: j.project })),
        el('td', { 'data-label': 'Sent by', text: j.sentBy === user.email ? 'You' : j.sentBy.split('@')[0] }),
        el('td', { 'data-label': 'Sent', text: fmtShort(j.sentOn) }),
        el('td', { 'data-label': 'Due', text: fmtShort(j.due) }),
        el('td', { 'data-label': 'Status' }, statusTag(j))))));
  }

  function sendPanel(onSent) {
    const files = [];
    const input = el('input', { type: 'file', id: 'files', multiple: true, accept: cfg.acceptedFiles, class: 'sr-only' });
    const fileList = el('ul', { class: 'files' });
    const details = el('div', { class: 'details', hidden: true });
    const result = el('div');

    const drop = el('label', { class: 'drop', for: 'files' },
      el('span', { class: 'drop-main', text: 'Drop the zip, PDFs or DWGs here' }),
      el('span', { class: 'drop-sub' }, 'or ', el('span', { class: 'drop-pick', text: 'choose files' }), '. A client BOQ in Excel can go in too.'));

    function addFiles(list) {
      for (const f of list) if (!files.some((x) => x.name === f.name && x.size === f.size)) files.push(f);
      drawFiles();
    }
    function drawFiles() {
      fileList.replaceChildren(...files.map((f, i) => el('li', null,
        el('span', { class: 'f-name', text: f.name }),
        el('span', { class: 'f-size', text: fmtSize(f.size) }),
        el('button', { type: 'button', class: 'link', 'aria-label': 'Remove ' + f.name, text: 'Remove', onclick: () => { files.splice(i, 1); drawFiles(); } }))));
      const had = !details.hidden;
      details.hidden = files.length === 0;
      drop.classList.toggle('drop-has', files.length > 0);
      if (!had && files.length) { const first = details.querySelector('input'); if (first) first.focus(); }
    }

    input.addEventListener('change', () => { addFiles(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drop-over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('drop-over'); }));
    drop.addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); });

    const project = el('input', { id: 'f-project', name: 'project', required: true, autocomplete: 'off' });
    const client = el('input', { id: 'f-client', name: 'client', autocomplete: 'off' });
    const due = el('input', { id: 'f-due', name: 'due', type: 'date' });
    const team = el('input', { id: 'f-team', name: 'team', autocomplete: 'off', placeholder: 'name@' + cfg.allowedDomain + ', name@' + cfg.allowedDomain });
    const notes = el('textarea', { id: 'f-notes', name: 'notes', rows: '3' });
    const scopeBoxes = cfg.scopes.map((s) => el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'scope', value: s }), el('span', { text: s })));
    const specInputs = cfg.specDefaults.map((d) => {
      const inp = el('input', { id: 'spec-' + d.key, type: 'number', min: '0', step: 'any', inputmode: 'decimal', placeholder: d.value === '' ? 'as drawn' : String(d.value) });
      return { d, inp };
    });
    const progress = el('div', { class: 'progress', hidden: true }, el('div', { class: 'progress-bar' }), el('span', { class: 'progress-text' }));
    const sendBtn = el('button', { class: 'btn', type: 'submit', text: 'Send for takeoff' });

    const field = (id, label, control, hint) => el('div', { class: 'field' },
      el('label', { for: id, text: label }), control, hint ? el('p', { class: 'hint', text: hint }) : null);

    details.append(
      el('div', { class: 'grid3' },
        field('f-project', 'Project name', project),
        field('f-client', 'Client or consultant', client, 'Optional'),
        field('f-due', 'Needed by', due, 'Optional')),
      el('fieldset', { class: 'scope' }, el('legend', { text: 'Scope' }), el('div', { class: 'checks' }, scopeBoxes)),
      field('f-team', 'Team on this job', team, 'They can see the job, answer questions and confirm it. Separate addresses with commas.'),
      el('details', { class: 'specs' },
        el('summary', { text: 'Client specs, if the client gave any' }),
        el('p', { class: 'hint', text: 'Leave a box empty to use the company default shown in grey.' }),
        el('div', { class: 'spec-grid' }, specInputs.map(({ d, inp }) => el('div', { class: 'spec' },
          el('label', { for: inp.id, text: d.label }), el('div', { class: 'unit' }, inp, el('span', { text: d.unit })))))),
      field('f-notes', 'Notes for the takeoff', notes, 'For example: ground and first floor only, or use the client BOQ format.'),
      el('div', { class: 'send-row' }, sendBtn, progress));

    const form = el('form', { class: 'send', novalidate: true, onsubmit: submit }, input, drop, fileList, details, result);

    async function submit(e) {
      e.preventDefault();
      result.replaceChildren();
      const scope = scopeBoxes.map((l) => l.querySelector('input')).filter((c) => c.checked).map((c) => c.value);
      const teamList = team.value.split(/[,;\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
      const badMail = teamList.filter((m) => !m.endsWith('@' + cfg.allowedDomain));
      const problems = [];
      if (!files.length) problems.push('Add the drawings first.');
      if (!project.value.trim()) problems.push('Give the project a name.');
      if (!scope.length) problems.push('Tick at least one item under Scope.');
      if (badMail.length) problems.push('Team members need @' + cfg.allowedDomain + ' addresses: ' + badMail.join(', ') + '.');
      if (problems.length) {
        result.append(el('div', { class: 'error', role: 'alert' }, el('p', { text: 'Before sending:' }), el('ul', null, problems.map((p) => el('li', { text: p })))));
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
          (sent, total) => { bar.style.width = Math.round((sent / total) * 100) + '%'; txt.textContent = 'Uploading ' + fmtSize(sent) + ' of ' + fmtSize(total); });
        files.length = 0;
        form.reset();
        drawFiles();
        result.append(el('p', { class: 'ok', role: 'status' }, 'Sent. ', el('a', { href: '#/job/' + job.id, text: job.id + ' ' + job.project }), ' is in the queue. You will get an email when V1 is ready.'));
        say('Sent for takeoff');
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
      el('h1', { id: 'send-h', text: 'Send drawings for takeoff' }), form);
  }

  // ---------- job page ----------

  async function renderJob(id) {
    root.replaceChildren(shell('jobs', el('p', { class: 'muted', text: 'Loading the job' })));
    let job;
    try {
      job = await api.getJob(id);
    } catch (err) {
      root.replaceChildren(shell('jobs', backLink(), errorBox(err)));
      return;
    }
    const refresh = (j) => { drawJob(j); };
    drawJob(job);

    function drawJob(j) {
      root.replaceChildren(shell('jobs',
        backLink(),
        titleBlock(j),
        track(j),
        questionsBlock(j, refresh),
        versionsBlock(j),
        reviewerBlock(j, refresh),
        j.versions.length && j.status !== 'confirmed' && j.status !== 'checking' ? receiptBlock(j, refresh) : null,
        j.status === 'confirmed' ? deletionNote(j) : null,
        j.versions.length && j.status !== 'confirmed' && j.status !== 'checking' ? issueBlock(j, refresh) : null,
        j.issues.length ? issuesList(j) : null,
        activityBlock(j)));
      const main = document.getElementById('main');
      if (main) main.focus({ preventScroll: true });
    }
  }

  function backLink() {
    return el('p', { class: 'back' }, el('a', { href: '#/', text: 'All jobs' }));
  }

  function titleBlock(j) {
    const cell = (label, value, cls) => el('div', { class: 'tb-cell ' + (cls || '') }, el('span', { class: 'tb-label', text: label }), el('span', { class: 'tb-value' }, value || el('span', { class: 'muted', text: 'None' })));
    return el('section', { class: 'titleblock', 'aria-label': 'Job details' },
      el('div', { class: 'tb-head' },
        el('h1', { class: 'tb-project', text: j.project }),
        el('div', { class: 'tb-no' }, el('span', { class: 'tb-label', text: 'Job no.' }), el('span', { class: 'tb-id', text: j.id }))),
      el('div', { class: 'tb-grid' },
        cell('Client or consultant', j.client),
        cell('Sent by', j.sentBy),
        cell('Sent', fmtDate(j.sentOn)),
        cell('Needed by', fmtDate(j.due)),
        cell('Scope', j.scope.join(', '), 'tb-wide'),
        cell('Team', j.team.length ? j.team.join(', ') : '', 'tb-wide'),
        cell('Client specs', specsText(j.specs), 'tb-wide'),
        cell('Notes', j.notes, 'tb-wide'),
        cell('Drawings received', j.files.map((f) => f.name + ' (' + fmtSize(f.size) + ')').join(', '), 'tb-full'),
        cell('Status', statusTag(j), 'tb-status')));
  }

  function specsText(specs) {
    const parts = cfg.specDefaults.filter((d) => specs && specs[d.key] != null).map((d) => d.label + ' ' + specs[d.key] + ' ' + d.unit);
    return parts.length ? parts.join(', ') : 'Company defaults';
  }

  function track(j) {
    const steps = ['Received', 'Counting', 'Checking', 'Ready', 'Confirmed', 'Files deleted'];
    const at = { received: 0, counting: 1, questions: 1, checking: 2, ready: 3, confirmed: 4 }[j.status] || 0;
    return el('ol', { class: 'track', 'aria-label': 'Progress' }, steps.map((s, i) => el('li', {
      class: i < at ? 'past' : i === at ? 'now' : null, 'aria-current': i === at ? 'step' : null
    }, el('span', { text: s }), i === 1 && j.status === 'questions' ? el('span', { class: 'track-flag', text: 'waiting on your answers' }) : null)));
  }

  function versionsBlock(j) {
    const visible = j.status === 'checking' && !user.reviewer ? j.versions.slice(0, -1) : j.versions;
    const body = visible.length
      ? el('table', { class: 'revs' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Version' }), el('th', { scope: 'col', text: 'Issued' }), el('th', { scope: 'col', text: 'Files' }), el('th', { scope: 'col', text: 'Note' }))),
          el('tbody', null, visible.slice().reverse().map((v) => el('tr', null,
            el('td', { class: 'rev-cell', 'data-label': 'Version' }, revMark(v.v)),
            el('td', { 'data-label': 'Issued', text: fmtDate(v.issuedOn) }),
            el('td', { 'data-label': 'Files' }, el('ul', { class: 'dl' }, v.files.map((f) => el('li', null,
              el('button', { type: 'button', class: 'link', text: f.name, onclick: () => download(j.id, f.name) }),
              el('span', { class: 'f-size', text: fmtSize(f.size) }))))),
            el('td', { 'data-label': 'Note', text: v.note || '' })))))
      : el('p', { class: 'empty', text: j.status === 'checking' ? 'V1 is being checked. You will get an email when it is released.' : 'Nothing issued yet. V1 appears here with the BOQ, the completed drawings and the takeoff notes.' });
    return el('section', { class: 'block', 'aria-labelledby': 'v-h' }, el('h2', { id: 'v-h', text: 'Versions' }), body);
  }

  async function download(jobId, name) {
    try {
      const blob = await api.download(jobId, name);
      const url = URL.createObjectURL(blob);
      const a = el('a', { href: url, download: window.TakeoffApi.isDemo() ? name + ' (demo).txt' : name });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      alert(err.message);
    }
  }

  function questionsBlock(j, refresh) {
    const open = j.questions.filter((q) => !q.answer);
    if (!j.questions.length) return null;
    const boxes = {};
    const msg = el('div');
    const form = el('form', { class: 'qs', onsubmit: async (e) => {
      e.preventDefault();
      const answers = {};
      for (const [id, t] of Object.entries(boxes)) answers[id] = t.value;
      if (!Object.values(answers).some((a) => a.trim())) { msg.replaceChildren(errorBox(new Error('Write at least one answer before sending.'))); return; }
      try { refresh(await api.answerQuestions(j.id, answers)); say('Answers sent'); } catch (err) { msg.replaceChildren(errorBox(err)); }
    } },
    el('ol', { class: 'q-list' }, j.questions.map((q) => {
      const t = el('textarea', { id: 'a-' + q.id, rows: '2' });
      if (!q.answer) boxes[q.id] = t;
      return el('li', null,
        el('p', { class: 'q-text', text: q.text }),
        q.answer ? el('p', { class: 'q-answer' }, el('span', { class: 'muted', text: 'Answered: ' }), q.answer) : el('div', null, el('label', { class: 'sr-only', for: 'a-' + q.id, text: 'Answer' }), t));
    })),
    open.length ? el('button', { class: 'btn', type: 'submit', text: 'Send answers' }) : null,
    msg);
    return el('section', { class: 'block block-ask', 'aria-labelledby': 'q-h' },
      el('h2', { id: 'q-h', text: open.length ? 'Questions from the takeoff' : 'Questions answered' }),
      open.length ? el('p', { class: 'hint', text: 'The count carries on once these are answered. Anyone on the team can answer.' }) : null,
      form);
  }

  function receiptBlock(j, refresh) {
    const msg = el('div');
    const btn = el('button', { class: 'btn', type: 'button', text: 'Received, all good', onclick: async () => {
      if (!confirm('Confirm that V' + j.versions.length + ' is received and correct?\n\nAll files for this job, drawings included, will be deleted for good in ' + cfg.deleteAfterDays + ' days. Download what you need first.')) return;
      btn.disabled = true;
      try { refresh(await api.confirmReceipt(j.id)); say('Confirmed'); } catch (err) { msg.replaceChildren(errorBox(err)); btn.disabled = false; }
    } });
    return el('section', { class: 'block block-receipt', 'aria-labelledby': 'r-h' },
      el('h2', { id: 'r-h', text: 'Confirm receipt' }),
      el('p', null, 'When you have downloaded V' + j.versions.length + ' and it looks right, confirm it here. ' +
        cfg.deleteAfterDays + ' days later the drawings and every file for this job are deleted for good. Only the project name and the takeoff summary are kept.'),
      btn, msg);
  }

  function deletionNote(j) {
    const days = daysUntil(j.deleteOn);
    return el('section', { class: 'block block-receipt', 'aria-labelledby': 'd-h' },
      el('h2', { id: 'd-h', text: 'Confirmed' }),
      el('p', null, 'Confirmed on ' + fmtDate(j.confirmedOn) + '. The files are deleted on ' + fmtDate(j.deleteOn) +
        (days === 1 ? ', tomorrow.' : ', in ' + days + ' days.') + ' Download anything you still need before then.'),
      j.keepForTesting ? el('p', { class: 'hint', text: 'A reviewer marked this job to keep for testing, so its drawings stay after that date.' }) : null);
  }

  function issueBlock(j, refresh) {
    const files = [];
    const text = el('textarea', { id: 'issue-text', rows: '4', required: true });
    const fileInput = el('input', { type: 'file', id: 'issue-files', multiple: true });
    const list = el('ul', { class: 'files' });
    const msg = el('div');
    fileInput.addEventListener('change', () => {
      for (const f of fileInput.files) files.push(f);
      fileInput.value = '';
      list.replaceChildren(...files.map((f) => el('li', null, el('span', { class: 'f-name', text: f.name }), el('span', { class: 'f-size', text: fmtSize(f.size) }))));
    });
    const form = el('form', { class: 'issue', onsubmit: async (e) => {
      e.preventDefault();
      if (!text.value.trim()) { msg.replaceChildren(errorBox(new Error('Describe the issue before sending.'))); return; }
      try { refresh(await api.reportIssue(j.id, text.value.trim(), files)); say('Issue sent'); } catch (err) { msg.replaceChildren(errorBox(err)); }
    } },
    el('div', { class: 'field' }, el('label', { for: 'issue-text', text: 'What is wrong or missing?' }), text,
      el('p', { class: 'hint', text: 'Name the sheet and the item where you can. The fix comes back as the next version.' })),
    el('div', { class: 'field' }, el('label', { for: 'issue-files', text: 'Attach a marked-up drawing or the client comments' }), fileInput, list),
    el('button', { class: 'btn btn-quiet', type: 'submit', text: 'Send issue' }), msg);
    return el('section', { class: 'block', 'aria-labelledby': 'i-h' }, el('h2', { id: 'i-h', text: 'Report an issue' }), form);
  }

  function issuesList(j) {
    return el('section', { class: 'block', 'aria-labelledby': 'il-h' },
      el('h2', { id: 'il-h', text: 'Issues raised' }),
      el('ul', { class: 'log' }, j.issues.map((i) => el('li', null,
        el('span', { class: 'log-at', text: fmtTime(i.at) }),
        el('span', null, i.text, el('span', { class: 'muted', text: ' ' + i.by.split('@')[0] }),
          i.files.length ? el('span', { class: 'muted', text: ' (' + i.files.map((f) => f.name).join(', ') + ')' }) : null)))));
  }

  function reviewerBlock(j, refresh) {
    if (!user.reviewer) return null;
    const msg = el('div');
    const keep = el('input', { type: 'checkbox', id: 'keep', onchange: async () => {
      try { refresh(await api.setKeepForTesting(j.id, keep.checked)); } catch (err) { msg.replaceChildren(errorBox(err)); }
    } });
    keep.checked = !!j.keepForTesting;
    const parts = [];
    if (j.status === 'checking') {
      const note = el('input', { id: 'sendback-note', placeholder: 'What needs changing' });
      parts.push(el('p', null, 'V' + j.versions.length + ' is waiting for your check. The team sees it once you release it.'),
        el('div', { class: 'send-row' },
          el('button', { class: 'btn', type: 'button', text: 'Release V' + j.versions.length + ' to the team', onclick: async () => {
            try { refresh(await api.releaseVersion(j.id)); say('Released'); } catch (err) { msg.replaceChildren(errorBox(err)); }
          } }),
          el('label', { class: 'sr-only', for: 'sendback-note', text: 'What needs changing' }), note,
          el('button', { class: 'btn btn-quiet', type: 'button', text: 'Send back', onclick: async () => {
            if (!note.value.trim()) { msg.replaceChildren(errorBox(new Error('Say what needs changing before sending it back.'))); return; }
            try { refresh(await api.sendBack(j.id, note.value.trim())); say('Sent back'); } catch (err) { msg.replaceChildren(errorBox(err)); }
          } })));
    }
    parts.push(el('label', { class: 'check' }, keep, el('span', { text: 'Keep the drawings for testing the counter after the job is deleted' })));
    return el('section', { class: 'block block-review', 'aria-labelledby': 'rv-h' }, el('h2', { id: 'rv-h', text: 'Reviewer' }), parts, msg);
  }

  function activityBlock(j) {
    return el('section', { class: 'block', 'aria-labelledby': 'a-h' },
      el('h2', { id: 'a-h', text: 'Activity' }),
      el('ul', { class: 'log' }, j.activity.slice().reverse().map((a) => el('li', null, el('span', { class: 'log-at', text: fmtTime(a.at) }), el('span', { text: a.text })))));
  }

  // ---------- reviewer queue ----------

  async function renderCheck() {
    if (!user.reviewer) { location.hash = '#/'; return; }
    const slot = el('div', null, el('p', { class: 'muted', text: 'Loading' }));
    root.replaceChildren(shell('check', el('section', { class: 'block', 'aria-labelledby': 'c-h' },
      el('h1', { id: 'c-h', text: 'To check' }),
      el('p', { class: 'hint', text: 'Versions wait here until a reviewer releases them to the team.' }), slot)));
    try {
      const jobs = (await api.listJobs()).filter((j) => j.status === 'checking');
      slot.replaceChildren(jobs.length ? jobTable(jobs) : el('p', { class: 'empty', text: 'Nothing waiting for a check.' }));
    } catch (err) { slot.replaceChildren(errorBox(err)); }
  }

  // ---------- records ----------

  async function renderRecords() {
    const slot = el('div', null, el('p', { class: 'muted', text: 'Loading' }));
    root.replaceChildren(shell('records', el('section', { class: 'block', 'aria-labelledby': 'rec-h' },
      el('h1', { id: 'rec-h', text: 'Records' }),
      el('p', { class: 'hint', text: 'Jobs whose files have been deleted. Only the project name, the dates and the takeoff summary are kept.' }), slot)));
    try {
      const recs = await api.listRecords();
      slot.replaceChildren(recs.length ? el('table', { class: 'register' },
        el('thead', null, el('tr', null, ['Job', 'Project', 'Sent by', 'Sent', 'Confirmed', 'Files deleted', 'Summary'].map((h) => el('th', { scope: 'col', text: h })))),
        el('tbody', null, recs.map((r) => {
          const sum = el('details', { class: 'summary' }, el('summary', { text: 'Read' }), el('pre', { text: r.summary }));
          return el('tr', null,
            el('td', { class: 'num', 'data-label': 'Job', text: r.id }),
            el('td', { class: 'proj', 'data-label': 'Project', text: r.project }),
            el('td', { 'data-label': 'Sent by', text: r.sentBy.split('@')[0] }),
            el('td', { 'data-label': 'Sent', text: fmtShort(r.sentOn) }),
            el('td', { 'data-label': 'Confirmed', text: fmtShort(r.confirmedOn) }),
            el('td', { 'data-label': 'Files deleted', text: fmtShort(r.deletedOn) }),
            el('td', { 'data-label': 'Summary' }, sum));
        }))) : el('p', { class: 'empty', text: 'No records yet.' }));
    } catch (err) { slot.replaceChildren(errorBox(err)); }
  }

  // ---------- routing ----------

  function render() {
    if (!user) { renderSignIn(); return; }
    const h = location.hash.replace(/^#/, '') || '/';
    const m = h.match(/^\/job\/([A-Za-z0-9-]+)$/);
    if (m) renderJob(m[1]);
    else if (h === '/check') renderCheck();
    else if (h === '/records') renderRecords();
    else renderJobs();
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', render);

  const saved = loadSession();
  if (saved) startSession(saved); else render();
})();
