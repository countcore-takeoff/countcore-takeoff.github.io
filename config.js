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

  // Address of the Workspace backend that keeps the jobs and files. Empty means demo mode.
  backendUrl: '',

  // Days between "Received, all good" and permanent deletion of a job's files.
  deleteAfterDays: 7,

  // Days after the latest version is released before a job nobody confirmed is deleted anyway.
  // Reporting an issue stops this clock until the next version is released.
  unconfirmedDeleteDays: 30,

  // Date of the current terms and rules. Change it whenever the terms change, and everyone
  // is asked to read and accept them again at their next sign-in.
  termsVersion: '2026-12-01',

  // Choices for "Department" on the details form shown after first sign-in.
  departments: ['Sales', 'Presales', 'Projects', 'Engineering', 'Operations', 'Management', 'Other'],

  // Company defaults shown under "Client specs". A value typed on a job replaces the default for that job only.
  specDefaults: [
    { key: 'cableRun', label: 'Average cable run', unit: 'm', value: 70 },
    { key: 'cableBox', label: 'Cable box length', unit: 'm', value: 305 },
    { key: 'panelPorts', label: 'Patch panel size', unit: 'ports', value: 24 },
    { key: 'recordDays', label: 'Camera recording', unit: 'days', value: '' },
    { key: 'recordHours', label: 'Recording per day', unit: 'hours', value: '' },
    { key: 'sparePorts', label: 'Spare switch ports', unit: '%', value: '' }
  ],

  scopes: [
    'Data and voice', 'Wi-Fi', 'CCTV', 'Access control', 'Intercom',
    'Public address', 'Nurse call', 'AV', 'Fire alarm', 'Parking guidance'
  ],

  acceptedFiles: '.zip,.pdf,.dwg,.dxf,.xls,.xlsx'
};
