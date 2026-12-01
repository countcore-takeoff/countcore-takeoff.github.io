// Site settings, kept in one place.
window.APP_CONFIG = {
  // The application's own brand. It stays the same for every company that uses the site.
  appName: 'CountCore TakeOff',
  appMark: 'brand/app-mark.svg',
  appMarkOnDark: 'brand/app-mark-on-dark.svg',

  // The company using this copy of the site. Another company swaps these four lines and its logo files.
  company: 'Datacore',
  companyLogo: 'brand/datacore-logo.svg',
  companyLogoOnDark: 'brand/datacore-logo-light.svg',
  allowedDomain: 'datacore.com.sa',

  // Google sign-in client ID. While it is empty the site runs in demo mode.
  googleClientId: '',

  // Address of the Workspace backend that keeps the projects and files. Empty means demo mode.
  backendUrl: '',

  // Keep these in step with SETTINGS in the backend.
  deleteAfterDays: 7,
  unconfirmedDeleteDays: 30,
  rememberDays: 30,
  guestRememberDays: 7,
  shareMaxDays: 90,
  shareDefaultDays: 30,
  // Used by demo mode only. In live mode the backend sends its own values.
  workerStaleHours: 2,
  queueDaysPerProject: 2,

  // Date of the current terms and rules. Change it whenever the terms change, and everyone
  // is asked to read and accept them again at their next sign-in.
  termsVersion: '2026-12-01',

  // Choices for "Department" on the details form shown after first sign-in.
  departments: ['Sales', 'Presales', 'Projects', 'Engineering', 'Operations', 'Management', 'Other'],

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
  documentFiles: '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.pptx'
};
