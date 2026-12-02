/* Planetary Hours - version and changelog.
   VERSION (file) is the single source of truth; keep APP.version, the first CHANGELOG entry,
   the version button in index.html and sw.js in step with:  node scripts/version.mjs bump x.y.z
   then add the new entry at the top of CHANGELOG, run  node scripts/version.mjs changelog  and  check. */
var APP = { name: 'Planetary Hours', version: '1.0.0', brand: 'DarkwizLab.com', brandUrl: 'https://darkwizlab.com' };
var CHANGELOG = [
  { v:'1.0.0', date:'2 Dec 2026', items:[
    'First release: planetary hours for your location, one planet on screen at a time.',
    'Each hour fades in when it starts and fades out as it closes; the next planet then fades up.',
    'Hours are measured from your own sunrise and sunset (12 day hours and 12 night hours), so they change with place and season.',
    'Times are shown in 12-hour format (AM / PM).',
    'Pick a city or type your coordinates and time zone; the choice is saved on the device.',
    'Installable on Windows (taskbar), Mac, Android and iPhone; works offline.',
    'Optional keep-screen-awake setting for use as a desk display. Powered by DarkwizLab.com.'
  ]}
];
