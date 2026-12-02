// Data layer. Demo mode keeps example projects in this browser only.
// Live mode talks to the backend set in config.js.
(function () {
  const cfg = window.APP_CONFIG;
  const DAY = 86400000;
  const KEY = 'countcore-takeoff-demo-6';
  const IMPORT_BATCH = 1000;

  const clone = (v) => JSON.parse(JSON.stringify(v));
  // Errors carry a text key so the page can show them in the visitor's language.
  function fail(key, params) {
    const e = new Error(key);
    e.key = key;
    e.params = params || {};
    return e;
  }
  const wait = (v, ms) => new Promise((r) => setTimeout(() => r(v === undefined ? v : clone(v)), ms || 120));
  const iso = (t) => new Date(t).toISOString();
  const endOfDay = (ymd) => new Date(ymd + 'T23:59:59').toISOString();
  const todayIso = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const dayIso = (t) => {
    const d = new Date(t);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  // Counts n working days on from a date, Sunday to Thursday. Same rule as the backend.
  function addWorkDays(ymd, n) {
    let t = Date.parse(ymd + 'T00:00:00Z');
    for (let added = 0; added < n;) {
      t += DAY;
      if (new Date(t).getUTCDay() <= 4) added++;
    }
    return new Date(t).toISOString().slice(0, 10);
  }
  const WAITING = ['received', 'counting', 'questions', 'checking'];

  // Positions, as the backend reads them.
  const positionOf = (id) => cfg.positions.find((x) => x.id === id) || null;
  const levelOf = (p) => {
    const pos = p && p.approved ? positionOf(p.approved) : null;
    return pos ? pos.level : 1;
  };
  const pendingOf = (p) => !!(p && p.position && (p.position !== p.approved || p.dept !== p.approvedDept));

  function bytesOf(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  // Same rule as the backend.
  const isEmail = (s) => String(s || '').length <= 254 && /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(s || ''));
  const companyEmail = (s) => String(s || '').toLowerCase().endsWith('@' + cfg.allowedDomain);

  // ---------------------------------------------------------------------------------------------
  // Demo data. Every name, product and number here is an example.

  function seed() {
    const now = Date.now();
    const me = 'demo.user@' + cfg.allowedDomain;
    const omar = 'omar.example@' + cfg.allowedDomain;
    const sara = 'sara.example@' + cfg.allowedDomain;
    const f = (name, size, kind) => ({ name, size, kind: kind || 'drawing' });
    const out = (name, size) => ({ name, size });
    const P = (system, category, maker, model, name, preferred) => ({ system, category, maker, model, name, notes: '', preferred: !!preferred });

    const depotBoq = {
      sheets: [
        { name: 'BOQ', rows: [
          ['North depot warehouse', '', '', ''],
          ['Item', 'Description', 'Unit', 'Qty'],
          ['1', 'CCTV', '', ''],
          ['1.1', 'Fixed dome camera, indoor', 'No.', '38'],
          ['1.2', 'Bullet camera, outdoor', 'No.', '22'],
          ['1.3', 'PTZ camera', 'No.', '2'],
          ['1.4', 'Network video recorder, 64 channel', 'No.', '1'],
          ['2', 'Access control', '', ''],
          ['2.1', 'Card reader', 'No.', '14'],
          ['2.2', 'Door controller, 2 door', 'No.', '7'],
          ['2.3', 'Magnetic lock', 'No.', '14'],
          ['2.4', 'Exit button', 'No.', '14']
        ] },
        { name: 'Calls made', rows: [
          ['No.', 'Call'],
          ['1', 'Cameras on the yard poles counted from the site plan only.'],
          ['2', 'Doors marked ACS on the ground floor plan but missing from the door schedule are counted.'],
          ['3', 'The PTZ symbol is not in the legend and is read as a PTZ camera.']
        ] }
      ],
      lines: 8
    };
    const palmBoq = {
      sheets: [{ name: 'BOQ', rows: [
        ['Palm court offices', '', '', ''],
        ['Item', 'Description', 'Unit', 'Qty'],
        ['1', 'Data and voice', '', ''],
        ['1.1', 'Data outlet, single', 'No.', '186'],
        ['1.2', 'Data outlet, double', 'No.', '44'],
        ['1.3', 'Wireless access point outlet', 'No.', '31'],
        ['2', 'CCTV', '', ''],
        ['2.1', 'Fixed dome camera', 'No.', '26'],
        ['3', 'AV, meeting rooms', '', ''],
        ['3.1', 'Display, 75 inch', 'No.', '6'],
        ['3.2', 'Display, 86 inch', 'No.', '2'],
        ['3.3', 'Ceiling speaker', 'No.', '24'],
        ['3.4', 'Ceiling microphone', 'No.', '8'],
        ['3.5', 'Touch panel', 'No.', '8'],
        ['3.6', 'Table box', 'No.', '8'],
        ['3.7', 'Room booking panel', 'No.', '8']
      ] }],
      lines: 12
    };
    const harbourBoq = {
      sheets: [{ name: 'BOQ', rows: [
        ['Harbour view tower', '', '', ''],
        ['Item', 'Description', 'Unit', 'Qty'],
        ['1.1', 'Data outlet', 'No.', '412'],
        ['1.2', 'Rack, 42U', 'No.', '9'],
        ['2.1', 'Wireless access point', 'No.', '64'],
        ['3.1', 'Fixed dome camera', 'No.', '58'],
        ['4.1', 'Card reader', 'No.', '36']
      ] }],
      lines: 5
    };

    // Example people at the company, each with a position at a different stage.
    const S = (name, dept, position, approved, more) => Object.assign({
      name, title: '', dept, position, approved, approvedDept: approved ? dept : '', approvedBy: approved ? 'faisal.example@' + cfg.allowedDomain : '',
      approvedOn: approved ? iso(now - 30 * DAY) : '', positionNote: '', lastSignIn: iso(now - 2 * DAY), access: ''
    }, more || {});
    const staff = {};
    staff[omar] = S('Omar Example', 'Projects', 'project-engineer', 'project-engineer', { lastSignIn: iso(now - 0.3 * DAY) });
    staff[sara] = S('Sara Example', 'Presales', 'senior-presales-engineer', 'presales-engineer', { lastSignIn: iso(now - 0.1 * DAY) });
    staff['khalid.example@' + cfg.allowedDomain] = S('Khalid Example', 'Presales', 'team-lead', 'team-lead');
    staff['faisal.example@' + cfg.allowedDomain] = S('Faisal Example', 'Management', 'general-manager', 'general-manager', { approvedBy: me });
    staff['layla.example@' + cfg.allowedDomain] = S('Layla Example', 'Projects', 'project-manager', '', { lastSignIn: iso(now - 0.8 * DAY) });
    staff['nora.example@' + cfg.allowedDomain] = S('Nora Example', 'Sales', '', '', { title: 'Estimator', lastSignIn: iso(now - 12 * DAY) });
    staff['majed.example@' + cfg.allowedDomain] = S('Majed Example', 'Engineering', 'site-engineer', 'site-engineer', { access: 'blocked', lastSignIn: iso(now - 40 * DAY) });

    return {
      seq: 144,
      profiles: {},
      staff,
      peopleLog: [],
      log: [
        { at: iso(now - 24 * DAY), email: me, action: 'download', job: 'DC-0141', detail: 'zip North depot V1 all files.zip' },
        { at: iso(now - 9 * DAY), email: 'partner@example.com', action: 'guest download', job: 'DC-0141', detail: 'file North depot BOQ v1.xlsx' },
        { at: iso(now - 9.1 * DAY), email: 'partner@example.com', action: 'confidentiality accepted', job: 'DC-0141', detail: 'sdemo0001' },
        { at: iso(now - 10 * DAY), email: omar, action: 'shared', job: 'DC-0141', detail: 'partner@example.com' }
      ],
      shares: [
        {
          id: 'sdemo0001', job: 'DC-0141', email: 'partner@example.com', v: -1,
          parts: { input: [], files: [], boq: true, drawings: true, zip: false },
          expires: endOfDay(dayIso(now + 20 * DAY)), by: omar, on: iso(now - 10 * DAY), revoked: '', note: 'For the cable schedule.',
          accepted: iso(now - 9.1 * DAY)
        }
      ],
      products: [
        P('Data and voice', 'UTP CABLE', 'Example Cabling', 'EXC-6A-305', 'Cat 6A U/FTP cable, 305 m box', true),
        P('Data and voice', 'UTP CABLE', 'Sample Wire', 'SW-C6-305', 'Cat 6 U/UTP cable, 305 m box'),
        P('Data and voice', 'RJ45 MODULE (JACK)', 'Example Cabling', 'EXC-J6A', 'Cat 6A RJ45 jack', true),
        P('Data and voice', 'Faceplate', 'Example Cabling', 'EXC-FP2', 'Faceplate, 2 port', true),
        P('Data and voice', 'UTP PATCHPANEL', 'Example Cabling', 'EXC-PP24', 'Patch panel, 24 port, Cat 6A', true),
        P('Data and voice', 'UTP PATCHPANEL', 'Example Cabling', 'EXC-PP48', 'Patch panel, 48 port, Cat 6A'),
        P('Data and voice', 'NETWORK CABINET', 'Sample Racks', 'SR-42U-800', 'Floor cabinet, 42U, 800 x 1000'),
        P('Data and voice', 'Network Switch', 'Example Networks', 'EN-48P', 'Access switch, 48 port PoE+', true),
        P('Data and voice', 'Network Switch', 'Example Networks', 'EN-24P', 'Access switch, 24 port PoE+', true),
        P('Data and voice', 'MULTI MODE FIBER OPTIC CABLE', 'Example Cabling', 'EXC-OM4-12', 'Fibre cable, 12 core OM4'),
        P('Wi-Fi', 'ACCESS POINT', 'Example Networks', 'EN-AP7', 'Indoor access point, Wi-Fi 7', true),
        P('Wi-Fi', 'ACCESS POINT', 'Example Networks', 'EN-AP6E-O', 'Outdoor access point, Wi-Fi 6E'),
        P('Wi-Fi', 'WAP Controller', 'Example Networks', 'EN-WLC', 'Wireless controller, 512 access points'),
        P('CCTV', 'IP CAMERA', 'Example Vision', 'EV-D4', 'Fixed dome camera, 4 MP', true),
        P('CCTV', 'IP CAMERA', 'Example Vision', 'EV-B8', 'Bullet camera, 8 MP'),
        P('CCTV', 'IP CAMERA', 'Example Vision', 'EV-PTZ25', 'PTZ camera, 25x zoom'),
        P('CCTV', 'Network Video Recorder (NVR)', 'Example Vision', 'EV-NVR64', 'Network video recorder, 64 channel', true),
        P('CCTV', 'HARD DISK', 'Sample Storage', 'SS-12T', 'Surveillance disk, 12 TB'),
        P('CCTV', 'Video Management System (VMS)', 'Example Vision', 'EV-VMS', 'Video management licence, per camera'),
        P('Access control', 'ACS CONTROLLER', 'Example Access', 'EA-C2', 'Door controller, 2 door', true),
        P('Access control', 'CARD READER', 'Example Access', 'EA-R10', 'Card and mobile reader', true),
        P('Access control', 'Magnetic Lock', 'Example Access', 'EA-ML600', 'Magnetic lock, 600 lb'),
        P('AV', 'Displays', 'Example Display', 'ED-75', 'Display, 75 inch, 4K', true),
        P('AV', 'Displays', 'Example Display', 'ED-86', 'Display, 86 inch, 4K'),
        P('AV', 'Projector', 'Example Display', 'ED-PJ7', 'Laser projector, 7000 lumen'),
        P('AV', 'Presentation System', 'Example AV', 'EAV-PS4', 'Presentation switcher, 4 input', true),
        P('AV', 'Extenders', 'Example AV', 'EAV-TX100', 'HDBaseT transmitter'),
        P('AV', 'Control Processor', 'Example AV', 'EAV-CP4', 'Control processor', true),
        P('AV', 'Touch Panel Controllers', 'Example AV', 'EAV-TP10', 'Touch panel, 10 inch', true),
        P('AV', 'DSP', 'Example Audio', 'EAU-DSP12', 'Audio DSP, 12 in, 8 out', true),
        P('AV', 'Amplifier', 'Example Audio', 'EAU-A4', 'Amplifier, 4 channel'),
        P('AV', 'Speaker', 'Example Audio', 'EAU-C6', 'Ceiling speaker, 6.5 inch', true),
        P('AV', 'Mic', 'Example Audio', 'EAU-CM1', 'Ceiling array microphone'),
        P('AV', 'Video Conferencing System', 'Example AV', 'EAV-VC1', 'Meeting room video bar'),
        P('AV', 'AV Camera', 'Example AV', 'EAV-CAM12', 'Conference camera, 12x PTZ'),
        P('AV', 'Wireless content sharing', 'Example AV', 'EAV-WS1', 'Wireless presentation gateway'),
        P('AV', 'Cable Cubby', 'Example AV', 'EAV-TB3', 'Table box, 3 module'),
        P('AV', 'Room Booking/Scheduling', 'Example AV', 'EAV-RB10', 'Room booking panel, 10 inch'),
        P('Intercom', 'Intercom', 'Example Access', 'EA-IC1', 'IP door station'),
        P('Public address', 'Speaker', 'Example Audio', 'EAU-PA6', 'PA ceiling speaker, 6 W'),
        P('Nurse call', 'Nurse call', 'Sample Care', 'SC-NC1', 'Bedside call unit'),
        P('Fire alarm', 'Detector', 'Sample Safety', 'SF-D1', 'Addressable smoke detector'),
        P('Parking guidance', 'Sensor', 'Sample Parking', 'SP-U1', 'Ultrasonic bay sensor')
      ].map((p, i) => Object.assign({ id: 'pd' + String(i + 1).padStart(4, '0'), by: me, on: iso(now - 40 * DAY) }, p)),
      jobs: [
        {
          id: 'DC-0143', project: 'Bayside conference centre', client: 'Example consultant', dateGiven: dayIso(now - 1 * DAY),
          sentBy: me, team: [sara], sentOn: iso(now - 0.6 * DAY), due: iso(now + 9 * DAY),
          scope: ['AV', 'Data and voice'], specs: { displaySize: 86, speakerSpacing: 3 },
          products: { 'av-control': { maker: 'Example AV', model: '' }, 'av-dsp': { maker: 'Example Audio', model: 'EAU-DSP12' } },
          notes: 'AV rooms: ballroom, 2 boardrooms and 9 meeting rooms. The room data sheets list the equipment per room.',
          legend: 'yes', rfp: 'yes', status: 'counting',
          files: [f('Bayside IFC drawings.zip', 268000000), f('Room data sheets.pdf', 3400000, 'document'), f('AV specification.pdf', 1900000, 'document')],
          versions: [], questions: [], issues: [], keepForTesting: false,
          activity: [
            { at: iso(now - 0.6 * DAY), kind: 'sent', by: me, date: dayIso(now - 1 * DAY) },
            { at: iso(now - 0.4 * DAY), kind: 'counting' }
          ]
        },
        {
          id: 'DC-0142', project: 'Riverside clinic', client: 'Example consultant', dateGiven: dayIso(now - 1 * DAY),
          sentBy: me, team: [sara], sentOn: iso(now - 1 * DAY), due: iso(now + 6 * DAY),
          scope: ['Data and voice', 'Wi-Fi', 'Nurse call'], specs: { cableRun: 90, panelPorts: 48 }, products: {},
          notes: 'Ground and first floor only. The client wants one Wi-Fi outlet per room.',
          legend: 'unsure', rfp: 'yes', status: 'questions', files: [f('Riverside clinic drawings.zip', 182400000), f('Riverside RFP.pdf', 2600000, 'document')],
          versions: [],
          questions: [
            { id: 'q1', text: 'Sheets E-201 and E-201A show the same floor. Count only E-201A, the later revision?', answer: '', answerDate: '' },
            { id: 'q2', text: 'The legend has no symbol for the triangle at the nurse stations. Is it a nurse call master station?', answer: '', answerDate: '' }
          ],
          issues: [], keepForTesting: false,
          activity: [
            { at: iso(now - 1 * DAY), kind: 'sent', by: me, date: dayIso(now - 1 * DAY) },
            { at: iso(now - 0.9 * DAY), kind: 'counting' },
            { at: iso(now - 0.5 * DAY), kind: 'questions', n: 2 }
          ]
        },
        {
          id: 'DC-0141', project: 'North depot warehouse', client: '', dateGiven: dayIso(now - 27 * DAY),
          sentBy: omar, team: [me], sentOn: iso(now - 27 * DAY), due: iso(now - 24 * DAY),
          scope: ['CCTV', 'Access control'], specs: { recordDays: 30 },
          products: { ipcam: { maker: 'Example Vision', model: 'EV-D4' } }, notes: '',
          status: 'ready', releasedOn: iso(now - 25 * DAY),
          files: [f('Depot CCTV layouts.pdf', 24800000), f('Depot ACS layouts.pdf', 19100000)],
          versions: [
            {
              v: 1, issuedOn: iso(now - 25 * DAY), note: 'First issue. 3 calls made, listed in the takeoff notes.',
              files: [out('North depot BOQ v1.xlsx', 86000), out('North depot completed drawings v1.pdf', 41200000), out('North depot takeoff notes v1.pdf', 210000)],
              zip: out('North depot V1 all files.zip', 40100000), pageCount: 3, lines: 8,
              boq: true, preview: depotBoq,
              pages: [
                { name: 'page-001.jpg', label: 'CCTV-101 Ground floor', w: 1600, h: 1131 },
                { name: 'page-002.jpg', label: 'CCTV-102 Yard', w: 1600, h: 1131 },
                { name: 'page-003.jpg', label: 'ACS-101 Ground floor', w: 1600, h: 1131 }
              ]
            }
          ],
          questions: [], issues: [], keepForTesting: false,
          activity: [
            { at: iso(now - 27 * DAY), kind: 'sent', by: omar, date: dayIso(now - 27 * DAY) },
            { at: iso(now - 26.5 * DAY), kind: 'counting' },
            { at: iso(now - 25.2 * DAY), kind: 'ready', v: 1 },
            { at: iso(now - 25 * DAY), kind: 'released', v: 1 },
            { at: iso(now - 10 * DAY), kind: 'shared', by: omar, to: 'partner@example.com', v: -1 }
          ]
        },
        {
          id: 'DC-0140', project: 'Palm court offices', client: 'Example developer', dateGiven: dayIso(now - 2 * DAY),
          sentBy: me, team: [], sentOn: iso(now - 2 * DAY), due: iso(now + 5 * DAY),
          scope: ['Data and voice', 'CCTV', 'AV'], specs: {}, products: {},
          notes: 'Use the client BOQ format if possible.',
          legend: 'no', rfp: 'no', status: 'checking', files: [f('Palm court IFC set.zip', 349000000), f('Client BOQ.xlsx', 120000, 'document')],
          versions: [
            {
              v: 1, issuedOn: iso(now - 0.2 * DAY), note: 'Waiting for a check before release.',
              files: [out('Palm court BOQ v1.xlsx', 94000), out('Palm court completed drawings v1.pdf', 96000000), out('Palm court takeoff notes v1.pdf', 180000)],
              zip: out('Palm court V1 all files.zip', 93000000), pageCount: 2, lines: 12,
              boq: true, preview: palmBoq,
              pages: [
                { name: 'page-001.jpg', label: 'E-101 Level 1 data', w: 1600, h: 1131 },
                { name: 'page-002.jpg', label: 'AV-201 Meeting rooms', w: 1600, h: 1131 }
              ]
            }
          ],
          questions: [], issues: [], keepForTesting: false,
          activity: [
            { at: iso(now - 2 * DAY), kind: 'sent', by: me, date: dayIso(now - 2 * DAY) },
            { at: iso(now - 1.8 * DAY), kind: 'counting' },
            { at: iso(now - 0.2 * DAY), kind: 'ready', v: 1 }
          ]
        },
        {
          id: 'DC-0139', project: 'Harbour view tower', client: '', dateGiven: dayIso(now - 10 * DAY),
          sentBy: me, team: [], sentOn: iso(now - 9 * DAY), due: iso(now - 4 * DAY),
          scope: ['Data and voice', 'Wi-Fi', 'CCTV', 'Access control'], specs: {}, products: {},
          notes: '',
          status: 'confirmed', confirmedOn: iso(now - 2 * DAY), confirmDate: dayIso(now - 2 * DAY), confirmedBy: me,
          deleteOn: iso(now + (cfg.deleteAfterDays - 2) * DAY),
          files: [f('Harbour view drawings.zip', 507000000)],
          versions: [
            { v: 1, issuedOn: iso(now - 6 * DAY), note: 'First issue.', files: [out('Harbour view BOQ v1.xlsx', 150000), out('Harbour view completed drawings v1.pdf', 212000000), out('Harbour view takeoff notes v1.pdf', 260000)], zip: out('Harbour view V1 all files.zip', 209000000), pageCount: 1, lines: 5, boq: true, preview: harbourBoq, pages: [{ name: 'page-001.jpg', label: 'T-104 Level 4', w: 1600, h: 1131 }] },
            { v: 2, issuedOn: iso(now - 3 * DAY), note: 'Riser counts corrected after the issue raised on level 4.', files: [out('Harbour view BOQ v2.xlsx', 152000), out('Harbour view completed drawings v2.pdf', 213000000), out('Harbour view takeoff notes v2.pdf', 270000)], zip: out('Harbour view V2 all files.zip', 210000000), pageCount: 1, lines: 5, boq: true, preview: harbourBoq, pages: [{ name: 'page-001.jpg', label: 'T-104 Level 4', w: 1600, h: 1131 }] }
          ],
          questions: [],
          issues: [{ id: 'i1', at: iso(now - 5 * DAY), date: dayIso(now - 5 * DAY), by: me, text: 'Level 4 riser shows 2 racks on the drawing but the BOQ has 1.', files: [] }],
          keepForTesting: false,
          activity: [
            { at: iso(now - 9 * DAY), kind: 'sent', by: me, date: dayIso(now - 10 * DAY) },
            { at: iso(now - 6 * DAY), kind: 'released', v: 1 },
            { at: iso(now - 5 * DAY), kind: 'issue', by: me, date: dayIso(now - 5 * DAY) },
            { at: iso(now - 3 * DAY), kind: 'released', v: 2 },
            { at: iso(now - 2 * DAY), kind: 'confirmed', by: me, date: dayIso(now - 2 * DAY) }
          ],
          _acc: { v1: 5, changed: 1 }
        }
      ],
      records: [
        {
          id: 'DC-0131', project: 'Garden school extension', sentBy: me, team: [], sentOn: iso(now - 30 * DAY),
          confirmedOn: iso(now - 20 * DAY), deletedOn: iso(now - 13 * DAY), lastVersion: 1, reason: 'confirmed',
          scope: ['Data and voice', 'CCTV'], v1Lines: 6, changed: 0,
          summary: 'Garden school extension, project DC-0131.\nScope: data and voice, CCTV.\nV1 issued with 214 data points and 38 cameras.\nTwo calls made: dual outlets counted as 2 points; the external poles counted from the site plan only.\nDrawings and files deleted 7 days after confirmation.'
        }
      ]
    };
  }

  function loadDb() {
    try {
      localStorage.removeItem('countcore-takeoff-demo-3');
      localStorage.removeItem('countcore-takeoff-demo-4');
      localStorage.removeItem('countcore-takeoff-demo-5');
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* storage blocked */ }
    return seed();
  }
  function saveDb(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage blocked */ }
  }

  // A drawing page for the demo viewer: a plan with each device circled and numbered in red.
  function demoPage(label, seedText) {
    let h = 0;
    for (const c of seedText + label) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) / 16777216; };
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
    const n = 9 + Math.floor(rnd() * 8);
    for (let i = 0; i < n; i++) {
      const x = 130 + Math.round(rnd() * 970);
      const y = 130 + Math.round(rnd() * 820);
      parts.push('<path d="M' + (x - 14) + ' ' + (y - 10) + 'H' + (x + 14) + 'L' + x + ' ' + (y + 12) + 'Z" fill="#1a1b1f"/>');
      parts.push('<circle cx="' + x + '" cy="' + y + '" r="30" fill="none" stroke="#c92f26" stroke-width="4"/>');
      parts.push('<rect x="' + (x + 24) + '" y="' + (y - 52) + '" width="34" height="26" fill="#c92f26"/>');
      parts.push('<text x="' + (x + 41) + '" y="' + (y - 32) + '" font-family="Arial" font-size="19" font-weight="bold" fill="#fff" text-anchor="middle">' + (i + 1) + '</text>');
    }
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
    const commit = () => saveDb(db);
    const now = () => new Date().toISOString();
    const canSee = (j) => user.reviewer || j.sentBy === user.email || j.team.includes(user.email);
    const find = (id) => {
      const j = db.jobs.find((x) => x.id === id);
      if (!j || !canSee(j)) throw fail('e_not_found');
      return j;
    };
    const act = (j, entry) => j.activity.push(Object.assign({ at: now() }, entry));
    const logIt = (action, job, detail) => db.log.push({ at: now(), email: user.email, action, job, detail });
    const pub = (j) => {
      const o = clone(j);
      delete o._acc;
      for (const v of o.versions) { delete v.preview; delete v.pages; }
      if (o.status === 'checking' && !user.reviewer) o.versions = o.versions.slice(0, -1);
      return o;
    };
    const shareV = (s, j) => (s.v !== -1 ? s.v : j.status === 'checking' ? j.versions.length - 1 : j.versions.length);
    // The demo user's own details, and everyone else at the example company.
    const mine = () => (db.profiles || {})[user.email] || null;
    const withState = (p) => Object.assign({}, p, { level: levelOf(p), pending: pendingOf(p) });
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
      status: x.access === 'blocked' ? 'blocked' : pendingOf(x) ? 'pending' : x.approved ? 'approved' : 'none'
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
    const measure = (j) => {
      const first = j.versions[0];
      if (!first || !first.lines) return null;
      const last = j.versions[j.versions.length - 1];
      return { v1: first.lines, changed: Math.max(0, Math.abs((last.lines || 0) - first.lines)) };
    };

    function purge() {
      const t = Date.now();
      const due = (j) => (j.status === 'confirmed' && new Date(j.deleteOn).getTime() <= t && !j.keepForTesting)
        || (j.status === 'ready' && j.releasedOn && new Date(j.releasedOn).getTime() + cfg.unconfirmedDeleteDays * DAY <= t);
      const gone = db.jobs.filter(due);
      for (const j of gone) {
        const confirmed = j.status === 'confirmed';
        db.records.unshift({
          id: j.id, project: j.project, sentBy: j.sentBy, team: j.team, sentOn: j.sentOn, confirmedOn: confirmed ? j.confirmedOn : '',
          deletedOn: now(), lastVersion: j.versions.length, reason: confirmed ? 'confirmed' : 'unconfirmed',
          scope: j.scope, v1Lines: j._acc ? j._acc.v1 : 0, changed: j._acc ? j._acc.changed : 0,
          summary: j.project + ', project ' + j.id + '.\nScope: ' + j.scope.join(', ') + '.\nLast version V' + j.versions.length + '.'
            + (confirmed ? '' : '\nNobody confirmed receipt, so the files were deleted ' + cfg.unconfirmedDeleteDays + ' days after the release.')
        });
        db.shares = db.shares.filter((s) => s.job !== j.id);
        db.log.push({ at: now(), email: '', action: 'files deleted', job: j.id, detail: confirmed ? 'confirmed' : 'not confirmed' });
      }
      if (gone.length) { db.jobs = db.jobs.filter((j) => !gone.includes(j)); commit(); }
    }

    // Place in the takeoff queue and an expected date, as the backend works them out.
    function queueFor(j) {
      if (!WAITING.includes(j.status)) return null;
      const list = db.jobs.filter((x) => WAITING.includes(x.status))
        .sort((a, b) => (a.sentOn < b.sentOn ? -1 : a.sentOn > b.sentOn ? 1 : a.id < b.id ? -1 : 1));
      const place = list.indexOf(j) + 1;
      const days = cfg.queueDaysPerProject;
      return { place, of: list.length, days, expected: addWorkDays(todayIso(), Math.ceil(place * days)) };
    }

    function version(j, v) {
      const ver = j.versions.find((x) => x.v === v);
      if (!ver) throw fail('e_not_found');
      if (j.status === 'checking' && v === j.versions.length && !user.reviewer) throw fail('e_not_found');
      return ver;
    }

    async function pretendRead(size, onProgress) {
      const total = Math.max(size, 1);
      for (let step = 1; step <= 6; step++) {
        if (onProgress) onProgress(Math.round((total * step) / 6), total);
        await new Promise((r) => setTimeout(r, 60));
      }
    }

    return {
      mode: 'demo',
      async me() {
        const p = mine();
        return wait(Object.assign({}, user, { approver: true, level: levelOf(p), profile: p ? withState(p) : null }));
      },
      async saveProfile(profile) {
        if (!positionOf(profile.position)) throw fail('e_bad_request');
        db.profiles = db.profiles || {};
        const old = db.profiles[user.email] || {};
        const p = Object.assign({}, profile, {
          savedOn: now(), title: old.title || '',
          approved: old.approved || '', approvedDept: old.approvedDept || '', approvedBy: old.approvedBy || '', approvedOn: old.approvedOn || '',
          positionNote: pendingOf(Object.assign({}, old, profile)) && (profile.position !== old.position || profile.dept !== old.dept) ? '' : old.positionNote || ''
        });
        delete p.lastSignIn;
        if (pendingOf(p) && !pendingOf(old)) db.peopleLog.push({ at: now(), by: user.email, person: user.email, action: old.approved ? 'change requested' : 'position requested' });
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
        db.peopleLog.push({ at: now(), by: user.email, person: email, action: blocked ? 'blocked' : 'unblocked' });
        commit();
        return wait(row(Object.assign({ email }, p)));
      },
      async signOutAll() { return wait({ ok: true }); },
      async listJobs() { purge(); return wait(db.jobs.filter(canSee).map(pub)); },
      async getJob(id) {
        purge();
        const j = find(id);
        return wait(Object.assign(pub(j), { shares: db.shares.filter((s) => s.job === id).map(pubShare), queue: queueFor(j), people: peopleOn(j), access: 'own' }));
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
          .concat(db.jobs.filter((j) => j.status === 'confirmed' && j._acc).map((j) => ({ scope: j.scope, lines: j._acc.v1, changed: j._acc.changed })));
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

      async listProducts() { return wait({ products: db.products, canEdit: !!user.reviewer }); },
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
        const job = {
          id, project: meta.project, client: meta.client, dateGiven: given, sentBy: user.email, team: meta.team,
          sentOn: now(), due: meta.due ? new Date(meta.due + 'T00:00:00').toISOString() : '', scope: meta.scope, specs: meta.specs,
          products: meta.products || {}, notes: meta.notes, legend: meta.legend || '', rfp: meta.rfp || '', status: 'received',
          files: files.map((x) => ({ name: x.file.name, size: x.file.size, kind: x.kind })),
          versions: [], questions: [], issues: [], keepForTesting: false,
          activity: [{ at: now(), kind: 'sent', by: user.email, date: given }]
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

      async answerQuestions(id, answers, date) {
        const j = find(id);
        if (j.status !== 'questions') throw fail('e_state');
        const d = dateGiven(date);
        for (const q of j.questions) {
          if (!q.answer && answers[q.id] != null && answers[q.id].trim()) { q.answer = answers[q.id].trim(); q.answerDate = d; }
        }
        act(j, { kind: 'answers', by: user.email, date: d });
        if (j.questions.every((q) => q.answer)) j.status = 'counting';
        commit();
        return this.getJob(id);
      },

      async reportIssue(id, text, files, date) {
        const j = find(id);
        const d = dateGiven(date);
        j.issues.push({ id: 'i' + (j.issues.length + 1), at: now(), date: d, by: user.email, text, files: files.map((x) => ({ name: x.name, size: x.size })) });
        act(j, { kind: 'issue', by: user.email, date: d });
        if (j.status === 'ready') j.status = 'counting';
        commit();
        return this.getJob(id);
      },

      async confirmReceipt(id, date) {
        const j = find(id);
        if (j.status !== 'ready') throw fail('e_state');
        j.status = 'confirmed';
        j.confirmedOn = now();
        j.confirmDate = dateGiven(date);
        j.confirmedBy = user.email;
        j.deleteOn = new Date(Date.now() + cfg.deleteAfterDays * DAY).toISOString();
        act(j, { kind: 'confirmed', by: user.email, date: j.confirmDate });
        commit();
        return this.getJob(id);
      },

      async releaseVersion(id) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        if (j.status !== 'checking') throw fail('e_state');
        j.status = 'ready';
        j.releasedOn = now();
        const v = j.versions[j.versions.length - 1];
        if (v && v.note === 'Waiting for a check before release.') v.note = 'First issue.';
        j._acc = measure(j);
        act(j, { kind: 'released', v: j.versions.length, by: user.email });
        commit();
        return this.getJob(id);
      },

      async sendBack(id, note) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        if (j.status !== 'checking') throw fail('e_state');
        j.versions.pop();
        j.status = 'counting';
        act(j, { kind: 'sentback', note, by: user.email });
        commit();
        return this.getJob(id);
      },

      async setKeepForTesting(id, keep) {
        if (!user.reviewer) throw fail('e_reviewer');
        const j = find(id);
        j.keepForTesting = !!keep;
        act(j, { kind: keep ? 'keep' : 'unkeep', by: user.email });
        commit();
        return this.getJob(id);
      },

      async createShare(body) {
        const j = find(body.id);
        const email = String(body.email || '').trim().toLowerCase();
        if (!isEmail(email)) throw fail('e_bad_request');
        if (companyEmail(email)) throw fail('e_use_team');
        const p = body.parts || {};
        const input = (p.input || []).filter((n) => j.files.some((x) => x.name === n));
        let v = Number(body.v) || 0;
        let files = [];
        if (body.follow) v = -1;
        else if (v) files = (p.files || []).slice();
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
        s.revoked = now();
        act(j, { kind: 'unshared', by: user.email, to: s.email });
        logIt('share ended', j.id, s.email);
        commit();
        return wait(db.shares.filter((x) => x.job === j.id).map(pubShare));
      },

      async viewVersion(id, v) {
        const j = find(id);
        const ver = version(j, v);
        // Like the backend, the access log gets one row for each person's view of a version.
        if (!db.log.some((x) => x.email === user.email && x.action === 'view' && x.job === j.id && x.detail === 'V' + ver.v)) {
          logIt('view', j.id, 'V' + ver.v);
          commit();
        }
        return wait({
          v: ver.v, issuedOn: ver.issuedOn, note: ver.note,
          boq: ver.preview ? { sheets: ver.preview.sheets } : null,
          pages: (ver.pages || []).map((p) => Object.assign({ size: 0 }, p)),
          files: ver.files, zip: ver.zip || null
        });
      },

      async readBlob(where, onProgress) {
        const j = find(where.id);
        let size = 0;
        let name = where.name;
        if (where.part === 'input') {
          const x = j.files.find((y) => y.name === where.name);
          if (!x) throw fail('e_not_found');
          size = x.size;
        } else {
          const ver = version(j, where.v);
          if (where.part === 'page') {
            const p = (ver.pages || []).find((y) => y.name === where.name);
            if (!p) throw fail('e_not_found');
            return demoPage(p.label, j.id + p.name);
          }
          const x = where.part === 'zip' ? ver.zip : ver.files.find((y) => y.name === where.name);
          if (!x) throw fail('e_not_found');
          size = x.size;
          name = x.name;
        }
        logIt('download', j.id, where.part + ' ' + name);
        commit();
        await pretendRead(size, onProgress);
        return demoFile(name);
      },

      // Resets the example projects. The details you entered stay.
      reset() { const profiles = db.profiles; db = seed(); db.profiles = profiles || {}; commit(); }
    };
  }

  // Demo mode: someone outside the company signed in with a code.
  function demoGuestApi(user) {
    const db = loadDb();
    const commit = () => saveDb(db);
    const active = () => db.shares.filter((s) => s.email === user.email && !s.revoked && Date.parse(s.expires) > Date.now());
    const shareV = (s, j) => (s.v !== -1 ? s.v : j.status === 'checking' ? j.versions.length - 1 : j.versions.length);
    function pick(shareId, any) {
      const s = active().find((x) => x.id === shareId);
      const j = s && db.jobs.find((x) => x.id === s.job);
      if (!s || !j) throw fail('e_not_found');
      // Nothing opens until the person has agreed to keep the files confidential.
      if (!any && !s.accepted) throw fail('e_accept_first');
      return { s, j };
    }
    return {
      mode: 'demo',
      async me() { return wait(Object.assign({}, user, { profile: null })); },
      async signOutAll() { return wait({ ok: true }); },
      async listShared() {
        return wait(active().map((s) => {
          const j = db.jobs.find((x) => x.id === s.job);
          if (!j) return null;
          const v = shareV(s, j);
          const ver = v ? j.versions.find((x) => x.v === v) : null;
          return {
            shareId: s.id, project: j.project, jobId: j.id, v, follow: s.v === -1, expires: s.expires, by: s.by, note: s.note, parts: s.parts,
            accepted: s.accepted || '',
            input: j.files.filter((x) => s.parts.input.includes(x.name)),
            files: ver ? ver.files.filter((x) => s.parts.files.includes(x.name)) : [],
            zip: ver && s.parts.zip ? ver.zip : null,
            boq: !!(ver && s.parts.boq),
            pageCount: ver && s.parts.drawings ? ver.pageCount : 0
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
          pages: s.parts.drawings ? (ver.pages || []).map((p) => Object.assign({ size: 0 }, p)) : [],
          files: ver.files.filter((x) => s.parts.files.includes(x.name)),
          zip: s.parts.zip ? ver.zip : null
        });
      },
      async readShared(where, onProgress) {
        const { s, j } = pick(where.shareId);
        if (where.part === 'page') {
          if (!s.parts.drawings) throw fail('e_not_found');
          const ver = j.versions.find((x) => x.v === shareV(s, j));
          const p = ver && (ver.pages || []).find((y) => y.name === where.name);
          if (!p) throw fail('e_not_found');
          return demoPage(p.label, j.id + p.name);
        }
        if (where.part === 'input' && !s.parts.input.includes(where.name)) throw fail('e_not_found');
        if (where.part === 'zip' && !s.parts.zip) throw fail('e_not_found');
        if (where.part === 'file' && !s.parts.files.includes(where.name)) throw fail('e_not_found');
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

  async function post(body) {
    let res;
    try {
      res = await fetch(cfg.backendUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body),
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer'
      });
    } catch (e) {
      throw fail('e_server', { s: 'offline' });
    }
    if (!res.ok) throw fail('e_server', { s: res.status });
    let out;
    try { out = await res.json(); } catch (e) { throw fail('e_server', { s: 'reply' }); }
    if (!out.ok) throw fail(out.key || 'e_refused', out.params);
    return out.data;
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
    return async function call(action, body) {
      if (!user.session || (user.exp && user.exp * 1000 < Date.now() + 30000)) throw signedOut();
      try {
        return await post(Object.assign({ action, session: user.session }, body || {}));
      } catch (err) {
        if (err.key === 'e_signed_out') throw signedOut();
        throw err;
      }
    };
  }

  // Reads a whole file in 8 MB pieces. The backend checks who is asking on every piece.
  async function readWhole(call, body, onProgress, type) {
    const parts = [];
    let start = 0;
    let size = 0;
    do {
      const r = await call('readFile', Object.assign({}, body, { start }));
      parts.push(bytesOf(r.data));
      size = r.size;
      start = r.end;
      if (onProgress) onProgress(start, size);
    } while (start < size);
    return new Blob(parts, { type: type || 'application/octet-stream' });
  }

  // Uploads go straight to Drive in 8 MB pieces through a resumable upload link from the backend.
  async function putFile(uploadUrl, file, onChunk) {
    const CHUNK = 8 * 1024 * 1024;
    if (file.size === 0) {
      await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Range': 'bytes */0' }, credentials: 'omit' });
      return;
    }
    let start = 0;
    while (start < file.size) {
      const end = Math.min(start + CHUNK, file.size);
      let res;
      try {
        res = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Range': 'bytes ' + start + '-' + (end - 1) + '/' + file.size },
          body: file.slice(start, end),
          credentials: 'omit'
        });
      } catch (e) {
        throw fail('e_upload', { name: file.name, s: 'offline' });
      }
      if (!(res.ok || res.status === 308)) throw fail('e_upload', { name: file.name, s: res.status });
      start = end;
      onChunk(end);
    }
  }

  function remoteApi(user) {
    const call = caller(user);
    return {
      mode: 'remote',
      me: () => call('me'),
      saveProfile: (profile) => call('saveProfile', { profile }),
      signOutAll: () => call('signOutAll'),
      listJobs: () => call('listJobs'),
      getJob: (id) => call('getJob', { id }),
      listRecords: () => call('listRecords'),
      accuracy: () => call('accuracy'),
      jobAccess: (id) => call('jobAccess', { id }),
      listProducts: () => call('listProducts'),
      saveProduct: (product) => call('saveProduct', { product }),
      deleteProducts: (ids) => call('deleteProducts', { ids }),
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
      async createJob(meta, files, onProgress) {
        const total = files.reduce((s, x) => s + x.file.size, 0) || 1;
        const job = await call('createJob', { meta, files: files.map((x) => ({ name: x.file.name, size: x.file.size, type: x.file.type, kind: x.kind })) });
        let done = 0;
        for (let i = 0; i < files.length; i++) {
          const f = files[i].file;
          // The backend may tidy a file name, so the upload uses the name it kept.
          const name = job.files[i].name;
          const { uploadUrl } = await call('startUpload', { id: job.id, name, size: f.size, type: f.type });
          const base = done;
          await putFile(uploadUrl, f, (n) => onProgress && onProgress(base + n, total));
          done += f.size;
        }
        return call('submitJob', { id: job.id });
      },
      setTeam: (id, team) => call('setTeam', { id, team }),
      answerQuestions: (id, answers, dateGiven) => call('answerQuestions', { id, answers, dateGiven }),
      async reportIssue(id, text, files, dateGiven) {
        const issue = await call('reportIssue', { id, text, dateGiven, files: files.map((f) => ({ name: f.name, size: f.size, type: f.type })) });
        for (const f of files) {
          const { uploadUrl } = await call('startUpload', { id, issue: issue.issueId, name: f.name, size: f.size, type: f.type });
          await putFile(uploadUrl, f, () => {});
        }
        // The issue reaches the takeoff only once its attachments are all stored.
        return call('submitIssue', { id, issueId: issue.issueId });
      },
      confirmReceipt: (id, dateGiven) => call('confirmReceipt', { id, dateGiven }),
      releaseVersion: (id) => call('releaseVersion', { id }),
      sendBack: (id, note) => call('sendBack', { id, note }),
      setKeepForTesting: (id, keep) => call('setKeepForTesting', { id, keep }),
      createShare: (body) => call('createShare', body),
      revokeShare: (id, shareId) => call('revokeShare', { id, shareId }),
      viewVersion: (id, v) => call('viewVersion', { id, v }),
      readBlob: (where, onProgress) => readWhole(call, where, onProgress, where.part === 'page' ? 'image/jpeg' : ''),
      serviceStatus: () => call('serviceStatus'),
      staffDirectory: () => call('staffDirectory'),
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
      listShared: () => call('listShared'),
      acceptShare: (shareId) => call('acceptShare', { shareId }),
      viewShared: (shareId) => call('viewVersion', { shareId }),
      readShared: (where, onProgress) => readWhole(call, where, onProgress, where.part === 'page' ? 'image/jpeg' : ''),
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

  window.TakeoffApi = {
    // Demo mode until the site has a backend and a Microsoft client ID.
    isDemo() { return !cfg.backendUrl || !cfg.microsoftClientId; },
    create(user) {
      if (this.isDemo()) return user.guest ? demoGuestApi(user) : demoApi(user);
      return user.guest ? remoteGuestApi(user) : remoteApi(user);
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
    // People outside the company: a 6-digit code by email.
    async codeStart(email, lang) {
      if (this.isDemo()) {
        if (companyEmail(email)) throw fail('e_use_microsoft');
        return wait({ sent: true }, 400);
      }
      return post({ action: 'codeStart', email, lang });
    },
    async codeVerify(email, code, remember) {
      if (this.isDemo()) {
        if (code !== '123456') throw fail('e_code_wrong');
        return wait({ session: 'demo', exp: Math.floor(Date.now() / 1000) + 12 * 3600, email: email.toLowerCase(), name: '', reviewer: false, guest: true, profile: null, demo: true }, 300);
      }
      return post({ action: 'codeVerify', email, code, remember: !!remember });
    },
    todayIso,
    isEmail,
    companyEmail,
    cleanProduct,
    repeatedWord
  };
})();
