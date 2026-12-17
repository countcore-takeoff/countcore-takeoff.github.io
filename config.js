// Site settings, kept in one place.
window.APP_CONFIG = {
  // The application's own brand and the company that runs it, CountCore. They stay the same for every client.
  appName: 'CountCore TakeOff',
  provider: 'CountCore',
  appMark: 'brand/app-mark.svg',
  appMarkOnDark: 'brand/app-mark-on-dark.svg',

  // The client company using this copy of the site. Another client swaps these four lines and its logo files.
  company: 'Datacore',
  companyLogo: 'brand/datacore-logo.svg',
  companyLogoOnDark: 'brand/datacore-logo-light.svg',
  allowedDomain: 'datacore.com.sa',

  // Staff sign in with Microsoft. The Application (client) ID and the Directory (tenant) ID of the app
  // registration in Microsoft Entra, the same values as msClientId and msTenantId in the backend.
  // While backendUrl is empty the site runs in demo mode.
  microsoftClientId: '',
  microsoftTenantId: '',
  // Microsoft's sign-in address. Leave it as it is; the local test server points it at its stand-in.
  microsoftLoginBase: 'https://login.microsoftonline.com',
  // Staff listed on the Invited tab of the data sheet can also sign in with a 6-digit code sent to their
  // work email. Keep it the same as SETTINGS.staffCodeSignIn in the backend. The demo ignores it.
  staffCodeSignIn: true,
  // Open sign-in: the code form on the sign-in page takes any email address, and the backend makes an account for
  // anyone who signs in with the code. Keep it the same as SETTINGS.openSignIn in the backend. The demo ignores it.
  openSignIn: true,

  // Optional: Google sign-in for people outside the company, on Files shared with you. It needs its own
  // Google OAuth client. While it is empty they sign in with a code sent to their email.
  googleClientId: '',

  // Address of the backend that keeps the projects and files. Empty means demo mode.
  backendUrl: 'https://script.google.com/macros/s/AKfycbxKkPDzM8cqe6KEGjfrZbcfSdZVDtstVootyQDGzDQJ48r9FW_o7O2SU9OWi5E45_DJ1w/exec',

  // Keep these in step with SETTINGS in the backend.
  deleteAfterDays: 7,
  unconfirmedDeleteDays: 30,
  rememberDays: 30,
  guestRememberDays: 7,
  // A share lasts 14 days unless the person making it picks another date, and 30 days at most.
  shareMaxDays: 30,
  shareDefaultDays: 14,
  // The company's time zone. A share ends at the end of its last day here, and that day is printed in this
  // zone so everyone reads the day that was picked.
  timeZone: 'Asia/Riyadh',
  // Used by demo mode only. In live mode the backend sends its own values.
  workerStaleHours: 2,

  // Date of the current terms and rules. Change it whenever the terms change, and everyone
  // is asked to read and accept them again at their next sign-in.
  termsVersion: '2026-12-14',

  // Choices for "Department" on the details form shown after first sign-in.
  departments: ['Sales', 'Presales', 'Projects', 'Engineering', 'Operations', 'Management', 'Other'],

  // Positions people choose on the details form, each with its level. Management edits this list, and it
  // must stay the same as SETTINGS.positions in the backend. A new position gets a new id; an old id is
  // never reused for something else. An approver confirms each person's position before it counts.
  //   Level 1: their own projects and the ones they are added to.
  //   Level 2: also every project started by someone at level 1 in their approved department. Someone with no
  //            approved position counts as level 1.
  //   Level 3: also every project started by anyone in their approved department.
  //   Level 4: every project in every department.
  positions: [
    { id: 'sales-executive', en: 'Sales executive', ar: 'مسؤول مبيعات', level: 1 },
    { id: 'account-manager', en: 'Account manager', ar: 'مدير حسابات', level: 1 },
    { id: 'presales-engineer', en: 'Presales engineer', ar: 'مهندس ما قبل البيع', level: 1 },
    { id: 'project-engineer', en: 'Project engineer', ar: 'مهندس مشاريع', level: 1 },
    { id: 'site-engineer', en: 'Site engineer', ar: 'مهندس موقع', level: 1 },
    { id: 'coordinator', en: 'Coordinator', ar: 'منسق', level: 1 },
    { id: 'other-staff', en: 'Other staff', ar: 'موظف آخر', level: 1 },
    { id: 'senior-presales-engineer', en: 'Senior presales engineer', ar: 'مهندس ما قبل البيع أول', level: 2 },
    { id: 'senior-project-engineer', en: 'Senior project engineer', ar: 'مهندس مشاريع أول', level: 2 },
    { id: 'team-lead', en: 'Team lead', ar: 'قائد فريق', level: 2 },
    { id: 'sales-manager', en: 'Sales manager', ar: 'مدير المبيعات', level: 3 },
    { id: 'presales-manager', en: 'Presales manager', ar: 'مدير ما قبل البيع', level: 3 },
    { id: 'project-manager', en: 'Project manager', ar: 'مدير مشروع', level: 3 },
    { id: 'department-manager', en: 'Department manager', ar: 'مدير إدارة', level: 3 },
    { id: 'director', en: 'Director', ar: 'مدير تنفيذي', level: 4 },
    { id: 'general-manager', en: 'General manager', ar: 'المدير العام', level: 4 }
  ],

  // Company defaults shown under "Client specs". A value typed on a project replaces the default for that project only.
  specDefaults: [
    { key: 'cableRun', unit: 'm', value: 70 },
    { key: 'cableBox', unit: 'm', value: 305 },
    { key: 'panelPorts', unit: 'ports', value: 24 },
    { key: 'sparePorts', unit: '%', value: '' },
    { key: 'recordDays', unit: 'days', value: '' },
    { key: 'recordHours', unit: 'hours', value: '' },
    { key: 'displaySize', unit: 'in', value: '' },
    { key: 'speakerSpacing', unit: 'm', value: '' }
  ],

  scopes: [
    'Data and voice', 'Wi-Fi', 'CCTV', 'Access control', 'Intercom',
    'Public address', 'Nurse call', 'AV', 'Fire alarm', 'Parking guidance'
  ],

  // The teams staff belong to, the same as SETTINGS.units in the backend. Each person picks theirs on Your details,
  // and a new project starts with the team's name and systems already filled in; the sender can still change them.
  // Adding a team is a new line here and in the backend.
  units: [
    { id: 'av', en: 'AV', ar: 'الصوتيات والمرئيات', scope: ['AV', 'Public address', 'Fire alarm'] },
    { id: 'networking', en: 'Networking', ar: 'الشبكات', scope: ['Data and voice', 'Wi-Fi', 'CCTV', 'Access control'] }
  ],

  // What a person can state a preference for, per system. Each slot lists the product list categories
  // it draws on (matched without regard to case). An empty list means every product of that system.
  productSlots: {
    'Data and voice': [
      { key: 'utp', categories: ['UTP CABLE'] },
      { key: 'fibre', categories: ['MULTI MODE FIBER OPTIC CABLE', 'SINGLE MODE FIBER OPTIC CABLE'] },
      { key: 'outlet', categories: ['Faceplate', 'RJ45 MODULE (JACK)'] },
      { key: 'panel', categories: ['UTP PATCHPANEL', 'Fiber Optic Patch panel'] },
      { key: 'cabinet', categories: ['NETWORK CABINET'] },
      { key: 'switch', categories: ['Network Switch', 'Fiber Switch'] }
    ],
    'Wi-Fi': [
      { key: 'ap', categories: ['ACCESS POINT'] },
      { key: 'wlc', categories: ['WAP Controller'] }
    ],
    'CCTV': [
      { key: 'ipcam', categories: ['IP CAMERA'] },
      { key: 'nvr', categories: ['Network Video Recorder (NVR)'] },
      { key: 'vms', categories: ['Video Management System (VMS)'] },
      { key: 'disk', categories: ['HARD DISK'] }
    ],
    'Access control': [
      { key: 'acs', categories: ['ACS CONTROLLER'] },
      { key: 'reader', categories: ['CARD READER'] },
      { key: 'lock', categories: ['Magnetic Lock', 'Electric Strike', 'Mortise Lock'] }
    ],
    'Intercom': [{ key: 'intercom', categories: [] }],
    'Public address': [{ key: 'pa', categories: [] }],
    'Nurse call': [{ key: 'nursecall', categories: [] }],
    'AV': [
      { key: 'av-display', categories: ['Displays', 'Video Wall', 'Monitor'] },
      { key: 'av-projector', categories: ['Projector'] },
      { key: 'av-switch', categories: ['AV Switcher', 'Scalers', 'Presentation System'] },
      { key: 'av-extend', categories: ['Extenders', 'Wall Plate / Extenders'] },
      { key: 'av-control', categories: ['Control Processor', 'Touch Panel Controllers', 'Control Keypad/Remote Panel'] },
      { key: 'av-dsp', categories: ['DSP', 'Audio Processor'] },
      { key: 'av-amp', categories: ['Amplifier', 'Mixer Amplifier'] },
      { key: 'av-speaker', categories: ['Speaker', 'Subwoofer'] },
      { key: 'av-mic', categories: ['Mic'] },
      { key: 'av-vc', categories: ['Video Conferencing System', 'AV Camera'] },
      { key: 'av-share', categories: ['Wireless content sharing'] },
      { key: 'av-cubby', categories: ['Cable Cubby'] },
      { key: 'av-booking', categories: ['Room Booking/Scheduling'] },
      { key: 'av-signage', categories: ['Media Player', 'Digital signage'] }
    ],
    'Fire alarm': [{ key: 'fire', categories: [] }],
    'Parking guidance': [{ key: 'parking', categories: [] }]
  },

  drawingFiles: '.zip,.pdf,.dwg,.dxf,.xls,.xlsx',
  documentFiles: '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.pptx',
  // Files that can go with a reported issue (SETTINGS.issueTypes in the backend).
  issueFiles: '.zip,.pdf,.dwg,.dxf,.xls,.xlsx,.png,.jpg,.jpeg,.docx,.txt,.csv'
};
