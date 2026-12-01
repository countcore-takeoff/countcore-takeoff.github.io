// Data layer. Demo mode keeps example jobs in this browser only.
// Remote mode talks to the Workspace backend set in config.js.
(function () {
  const cfg = window.APP_CONFIG;
  const DAY = 86400000;
  const KEY = 'countcore-takeoff-demo-3';

  const clone = (v) => JSON.parse(JSON.stringify(v));
  // Errors carry a text key so the page can show them in the visitor's language.
  function fail(key, params) {
    const e = new Error(key);
    e.key = key;
    e.params = params || {};
    return e;
  }
  const wait = (v, ms) => new Promise((r) => setTimeout(() => r(clone(v)), ms || 150));
  const iso = (t) => new Date(t).toISOString();

  function seed() {
    const now = Date.now();
    const me = 'demo.user@datacore.com.sa';
    const file = (name, size) => ({ name, size });
    return {
      seq: 143,
      profiles: {},
      jobs: [
        {
          id: 'DC-0142', project: 'Riverside clinic', client: 'Example consultant',
          sentBy: me, team: ['sara.example@datacore.com.sa'], sentOn: iso(now - 1 * DAY), due: iso(now + 6 * DAY),
          scope: ['Data and voice', 'Wi-Fi', 'Nurse call'], specs: { cableRun: 90, panelPorts: 48 },
          notes: 'Ground and first floor only. The client wants one Wi-Fi outlet per room.',
          status: 'questions', files: [file('Riverside clinic drawings.zip', 182400000)],
          versions: [],
          questions: [
            { id: 'q1', text: 'Sheets E-201 and E-201A show the same floor. Count only E-201A, the later revision?', answer: '' },
            { id: 'q2', text: 'The legend has no symbol for the triangle at the nurse stations. Is it a nurse call master station?', answer: '' }
          ],
          issues: [],
          activity: [
            { at: iso(now - 1 * DAY), kind: 'sent', by: me },
            { at: iso(now - 0.9 * DAY), kind: 'counting' },
            { at: iso(now - 0.5 * DAY), kind: 'questions', n: 2 }
          ]
        },
        {
          id: 'DC-0141', project: 'North depot warehouse', client: '',
          sentBy: 'omar.example@datacore.com.sa', team: [me], sentOn: iso(now - 27 * DAY), due: iso(now - 24 * DAY),
          scope: ['CCTV', 'Access control'], specs: { recordDays: 30 },
          notes: '',
          status: 'ready', releasedOn: iso(now - 25 * DAY), files: [file('Depot CCTV layouts.pdf', 24800000), file('Depot ACS layouts.pdf', 19100000)],
          versions: [
            {
              v: 1, issuedOn: iso(now - 25 * DAY), note: 'First issue. 3 calls made, listed in the takeoff notes.',
              files: [file('North depot BOQ v1.xlsx', 86000), file('North depot completed drawings v1.zip', 41200000), file('North depot takeoff notes v1.pdf', 210000)]
            }
          ],
          questions: [],
          issues: [],
          activity: [
            { at: iso(now - 27 * DAY), kind: 'sent', by: 'omar.example@datacore.com.sa' },
            { at: iso(now - 26.5 * DAY), kind: 'counting' },
            { at: iso(now - 25.2 * DAY), kind: 'ready', v: 1 },
            { at: iso(now - 25 * DAY), kind: 'released', v: 1 }
          ]
        },
        {
          id: 'DC-0140', project: 'Palm court offices', client: 'Example developer',
          sentBy: me, team: [], sentOn: iso(now - 2 * DAY), due: iso(now + 5 * DAY),
          scope: ['Data and voice', 'CCTV', 'AV'], specs: {},
          notes: 'Use the client BOQ format if possible.',
          status: 'checking', files: [file('Palm court IFC set.zip', 349000000), file('Client BOQ.xlsx', 120000)],
          versions: [
            {
              v: 1, issuedOn: iso(now - 0.2 * DAY), note: 'Waiting for a check before release.',
              files: [file('Palm court BOQ v1.xlsx', 94000), file('Palm court completed drawings v1.zip', 96000000), file('Palm court takeoff notes v1.pdf', 180000)]
            }
          ],
          questions: [], issues: [],
          activity: [
            { at: iso(now - 2 * DAY), kind: 'sent', by: me },
            { at: iso(now - 1.8 * DAY), kind: 'counting' },
            { at: iso(now - 0.2 * DAY), kind: 'ready', v: 1 }
          ]
        },
        {
          id: 'DC-0139', project: 'Harbour view tower', client: '',
          sentBy: me, team: [], sentOn: iso(now - 9 * DAY), due: iso(now - 4 * DAY),
          scope: ['Data and voice', 'Wi-Fi', 'CCTV', 'Access control'], specs: {},
          notes: '',
          status: 'confirmed', confirmedOn: iso(now - 2 * DAY), deleteOn: iso(now + (cfg.deleteAfterDays - 2) * DAY),
          files: [file('Harbour view drawings.zip', 507000000)],
          versions: [
            { v: 1, issuedOn: iso(now - 6 * DAY), note: 'First issue.', files: [file('Harbour view BOQ v1.xlsx', 150000), file('Harbour view completed drawings v1.zip', 212000000), file('Harbour view takeoff notes v1.pdf', 260000)] },
            { v: 2, issuedOn: iso(now - 3 * DAY), note: 'Riser counts corrected after the issue raised on level 4.', files: [file('Harbour view BOQ v2.xlsx', 152000), file('Harbour view completed drawings v2.zip', 213000000), file('Harbour view takeoff notes v2.pdf', 270000)] }
          ],
          questions: [],
          issues: [{ at: iso(now - 5 * DAY), by: me, text: 'Level 4 riser shows 2 racks on the drawing but the BOQ has 1.', files: [] }],
          activity: [
            { at: iso(now - 9 * DAY), kind: 'sent', by: me },
            { at: iso(now - 6 * DAY), kind: 'released', v: 1 },
            { at: iso(now - 5 * DAY), kind: 'issue', by: me },
            { at: iso(now - 3 * DAY), kind: 'released', v: 2 },
            { at: iso(now - 2 * DAY), kind: 'confirmed', by: me }
          ]
        }
      ],
      records: [
        {
          id: 'DC-0131', project: 'Garden school extension', sentBy: me, sentOn: iso(now - 30 * DAY),
          confirmedOn: iso(now - 20 * DAY), deletedOn: iso(now - 13 * DAY), lastVersion: 1, reason: 'confirmed',
          summary: 'Garden school extension, job DC-0131.\nScope: data and voice, CCTV.\nV1 issued with 214 data points and 38 cameras.\nTwo calls made: dual outlets counted as 2 points; the external poles counted from the site plan only.\nDrawings and files deleted 7 days after confirmation.'
        }
      ]
    };
  }

  function loadDb() {
    try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { /* storage blocked */ }
    return seed();
  }
  function saveDb(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage blocked */ }
  }

  function demoApi(user) {
    let db = loadDb();
    const commit = () => saveDb(db);
    const now = () => new Date().toISOString();
    const canSee = (j) => user.reviewer || j.sentBy === user.email || j.team.includes(user.email);
    const find = (id) => {
      const j = db.jobs.find((x) => x.id === id);
      if (!j || !canSee(j)) throw fail('e_not_found');
      return j;
    };
    const log = (j, entry) => j.activity.push(Object.assign({ at: now() }, entry));

    function purge() {
      const t = Date.now();
      const due = (j) => (j.status === 'confirmed' && new Date(j.deleteOn).getTime() <= t)
        || (j.status === 'ready' && j.releasedOn && new Date(j.releasedOn).getTime() + cfg.unconfirmedDeleteDays * DAY <= t);
      const gone = db.jobs.filter(due);
      for (const j of gone) {
        const confirmed = j.status === 'confirmed';
        db.records.unshift({
          id: j.id, project: j.project, sentBy: j.sentBy, sentOn: j.sentOn, confirmedOn: confirmed ? j.confirmedOn : '',
          deletedOn: now(), lastVersion: j.versions.length, reason: confirmed ? 'confirmed' : 'unconfirmed',
          summary: j.project + ', job ' + j.id + '.\nScope: ' + j.scope.join(', ') + '.\nLast version V' + j.versions.length + '.'
            + (confirmed ? '' : '\nNobody confirmed receipt, so the files were deleted ' + cfg.unconfirmedDeleteDays + ' days after the release.')
        });
      }
      if (gone.length) { db.jobs = db.jobs.filter((j) => !gone.includes(j)); commit(); }
    }

    return {
      mode: 'demo',
      async me() { return wait(Object.assign({}, user, { profile: (db.profiles || {})[user.email] || null })); },
      async saveProfile(profile) {
        db.profiles = db.profiles || {};
        db.profiles[user.email] = Object.assign({}, profile, { savedOn: now() });
        commit();
        return wait(db.profiles[user.email]);
      },
      async listJobs() { purge(); return wait(db.jobs.filter(canSee)); },
      async getJob(id) { purge(); return wait(find(id)); },
      async listRecords() { purge(); return wait(db.records); },

      async createJob(meta, files, onProgress) {
        const id = 'DC-' + String(db.seq++).padStart(4, '0');
        const total = files.reduce((s, f) => s + f.size, 0) || 1;
        // Demo only: pretend to upload so the progress bar can be seen. No file leaves the browser.
        for (let sent = 0, step = 0; step <= 10; step++) {
          sent = Math.round((total * step) / 10);
          if (onProgress) onProgress(sent, total);
          await new Promise((r) => setTimeout(r, 90));
        }
        const job = {
          id, project: meta.project, client: meta.client, sentBy: user.email, team: meta.team,
          sentOn: now(), due: meta.due ? new Date(meta.due).toISOString() : '', scope: meta.scope, specs: meta.specs,
          notes: meta.notes, status: 'received', files: files.map((f) => ({ name: f.name, size: f.size })),
          versions: [], questions: [], issues: [], keepForTesting: false,
          activity: [{ at: now(), kind: 'sent', by: user.email }]
        };
        db.jobs.unshift(job);
        commit();
        return wait(job);
      },

      async answerQuestions(id, answers) {
        const j = find(id);
        for (const q of j.questions) if (answers[q.id] != null && answers[q.id].trim()) q.answer = answers[q.id].trim();
        log(j, { kind: 'answers', by: user.email });
        if (j.questions.every((q) => q.answer)) j.status = 'counting';
        commit();
        return wait(j);
      },

      async reportIssue(id, text, files) {
        const j = find(id);
        j.issues.push({ at: now(), by: user.email, text, files: files.map((f) => ({ name: f.name, size: f.size })) });
        log(j, { kind: 'issue', by: user.email });
        j.status = 'counting';
        commit();
        return wait(j);
      },

      async confirmReceipt(id) {
        const j = find(id);
        j.status = 'confirmed';
        j.confirmedOn = now();
        j.deleteOn = new Date(Date.now() + cfg.deleteAfterDays * DAY).toISOString();
        log(j, { kind: 'confirmed', by: user.email });
        commit();
        return wait(j);
      },

      async releaseVersion(id) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        j.status = 'ready';
        j.releasedOn = now();
        const v = j.versions[j.versions.length - 1];
        if (v) v.note = v.note === 'Waiting for a check before release.' ? 'First issue.' : v.note;
        log(j, { kind: 'released', v: j.versions.length });
        commit();
        return wait(j);
      },

      async sendBack(id, note) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        j.status = 'counting';
        log(j, { kind: 'sentback', note });
        commit();
        return wait(j);
      },

      async setKeepForTesting(id, keep) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        j.keepForTesting = !!keep;
        log(j, { kind: keep ? 'keep' : 'unkeep' });
        commit();
        return wait(j);
      },

      async download(jobId, v, fileName) {
        const text = 'Demo file for ' + fileName + '.\nReal files arrive once the site is connected to the company Google account.\n';
        return new Blob([text], { type: 'text/plain' });
      },

      // Resets the example jobs. The details you entered stay.
      reset() { const profiles = db.profiles; db = seed(); db.profiles = profiles || {}; commit(); }
    };
  }

  // Remote mode. Each call posts {action, token, ...} to the backend, which checks the
  // Google sign-in token and the company domain before it does anything.
  function remoteApi(user) {
    // A Google sign-in lasts an hour. Once it runs out the page asks the person to sign in again.
    function signedOut() {
      window.dispatchEvent(new Event('takeoff:signedout'));
      return fail('e_signed_out');
    }
    async function call(action, body) {
      if (user.exp && user.exp * 1000 < Date.now() + 30000) throw signedOut();
      const res = await fetch(cfg.backendUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action, token: user.idToken }, body || {}))
      });
      if (!res.ok) throw fail('e_server', { s: res.status });
      const out = await res.json();
      if (!out.ok) {
        if (out.key === 'e_signed_out') throw signedOut();
        if (out.key) throw fail(out.key, out.params);
        throw fail('e_refused');
      }
      return out.data;
    }

    // Large files go straight to storage in 8 MB pieces through a resumable upload link from the backend.
    async function putFile(uploadUrl, file, onChunk) {
      const CHUNK = 8 * 1024 * 1024;
      if (file.size === 0) {
        await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Range': 'bytes */0' } });
        return;
      }
      let start = 0;
      while (start < file.size) {
        const end = Math.min(start + CHUNK, file.size);
        const res = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Range': 'bytes ' + start + '-' + (end - 1) + '/' + file.size },
          body: file.slice(start, end)
        });
        if (!(res.ok || res.status === 308)) throw fail('e_upload', { name: file.name, s: res.status });
        start = end;
        onChunk(end);
      }
    }

    return {
      mode: 'remote',
      me: () => call('me'),
      saveProfile: (profile) => call('saveProfile', { profile }),
      listJobs: () => call('listJobs'),
      getJob: (id) => call('getJob', { id }),
      listRecords: () => call('listRecords'),
      async createJob(meta, files, onProgress) {
        const total = files.reduce((s, f) => s + f.size, 0) || 1;
        const job = await call('createJob', { meta, files: files.map((f) => ({ name: f.name, size: f.size, type: f.type })) });
        let done = 0;
        for (const f of files) {
          const { uploadUrl } = await call('startUpload', { id: job.id, name: f.name, size: f.size, type: f.type });
          const base = done;
          await putFile(uploadUrl, f, (n) => onProgress && onProgress(base + n, total));
          done += f.size;
        }
        return call('submitJob', { id: job.id });
      },
      answerQuestions: (id, answers) => call('answerQuestions', { id, answers }),
      async reportIssue(id, text, files) {
        const issue = await call('reportIssue', { id, text, files: files.map((f) => ({ name: f.name, size: f.size, type: f.type })) });
        for (const f of files) {
          const { uploadUrl } = await call('startUpload', { id, issue: issue.issueId, name: f.name, size: f.size, type: f.type });
          await putFile(uploadUrl, f, () => {});
        }
        // The issue reaches the takeoff only once its attachments are all stored.
        return call('submitIssue', { id, issueId: issue.issueId });
      },
      confirmReceipt: (id) => call('confirmReceipt', { id }),
      releaseVersion: (id) => call('releaseVersion', { id }),
      sendBack: (id, note) => call('sendBack', { id, note }),
      setKeepForTesting: (id, keep) => call('setKeepForTesting', { id, keep }),
      // Output files open from the company Drive, so large zips never pass through the backend.
      download: (jobId, v, fileName) => call('downloadLink', { id: jobId, v, name: fileName }),
      reset() {}
    };
  }

  window.TakeoffApi = {
    create(user) { return this.isDemo() ? demoApi(user) : remoteApi(user); },
    isDemo() { return !cfg.backendUrl || !cfg.googleClientId; }
  };
})();
