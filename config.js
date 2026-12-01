// Site settings, kept in one place.
window.APP_CONFIG = {
  appName: 'Takeoff Desk',
  company: 'Datacore',
  allowedDomain: 'datacore.com.sa',

  // Google sign-in client ID. While it is empty the site runs in demo mode.
  googleClientId: '',

  // Address of the Workspace backend that keeps the jobs and files. Empty means demo mode.
  backendUrl: '',

  // Days between "Received, all good" and permanent deletion of a job's files.
  deleteAfterDays: 7,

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
