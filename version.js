/* Planetary Hours - version and changelog.
   VERSION (file) is the single source of truth; keep APP.version, the first CHANGELOG entry,
   the version button in index.html and sw.js in step with:  node scripts/version.mjs bump x.y.z
   then add the new entry at the top of CHANGELOG, run  node scripts/version.mjs changelog  and  check. */
var APP = { name: 'Planetary Hours', version: '1.7.1', brand: 'DarkwizLab.com', brandUrl: 'https://darkwizlab.com',
  home: 'https://hours.darkwizlab.com/' }; /* the app's own address; also in the connect-src of index.html */
var CHANGELOG = [
  { v:'1.7.1', date:'24 Dec 2026', items:[
    'The ring now runs on into the next day. After the last hour of the night comes the first hour of the new day, not the one from the morning before.'
  ]},
  { v:'1.7.0', date:'22 Dec 2026', items:[
    'My seals: keep the seals you use every day in one place. The Now screen shows one each day in turn, and a talisman on the day of its planet.',
    'Talisman of Jupiter, the pentacle of Thursday, added to the Jupiter seals.',
    'All seven Jupiter seals have new, sharper drawings.',
    'Backups now include your daily seals.'
  ]},
  { v:'1.6.0', date:'22 Dec 2026', items:[
    'New Seals tab. It opens on the planet of the current hour, and shows the traditional day and hour for each seal, with Add to calendar.',
    'Planet seals and number squares for all seven planets, after Agrippa (1533). Trace the planet\'s Intelligence or Spirit on its square, or type your own word to make a sigil.',
    'Solomonic seals: the 44 pentacles of the Key of Solomon by planet, with their traditional use, the verse around them and what they show. The 5th seal of the Sun has text only for now.',
    'Kabbalah: a Tree of Life to tap through, and the 72 Names with the name of these days.',
    'Save a seal or square as a picture, in colour or in black for printing. The seals also work offline once they have loaded.',
    'Seal of this hour on the Now screen.'
  ]},
  { v:'1.5.0', date:'22 Dec 2026', items:[
    'Backup: save your tasks and settings to a file, and restore them on this or another device (Settings, Backup). The app asks before it replaces anything.',
    'Whole plan to calendar: Add all to calendar in Plan saves every best hour in one calendar file, or only the best hour of each day.',
    'City search: type the name of a town to set your location, no coordinates needed. It needs the internet; everything else still works offline.',
    'Ready for the app\'s own web address: when it changes, the old address offers to take your tasks and settings across.'
  ]},
  { v:'1.4.0', date:'22 Dec 2026', items:[
    'New Now screen: all 24 hours of the day as a colour ring around the current planet, with the time left, what the hour is good for, what comes next and your next task. Gold dots mark Peak hours. Tap the ring to look ahead.',
    'New tab bar at the bottom, within thumb reach: Now, Today, Plan and Settings. The phone\'s Back button returns to Now.',
    'Working hours: tasks and best hours stay inside your working day (7:00 AM to 5:00 PM, change it in Settings). Choose All 24 hours in Today or Plan to see the rest.',
    'Add to calendar: puts a task or a best hour in Google Calendar, or in a calendar file for Apple and Outlook, so your phone can remind you even when the app is closed.',
    'My focus areas: add your own kinds of work, such as Site inspection, with the planets that suit them. They appear in Today, Plan and alerts.',
    'Clearer text, and it stays readable through the whole hour. The fade and its preview are gone.'
  ]},
  { v:'1.3.3', date:'22 Dec 2026', items:[
    'Fixed: Preview the fade could move today\'s tasks to tomorrow, or clear finished ones. Any task it hid comes back by itself.',
    'Fixed: Day Guide opened halfway down the list. It now opens at the Now card.',
    'Fixed: Plan ahead kept the old date for Tomorrow when the app stayed open overnight.',
    'Fixed: a coordinate typed with a comma (4,9031) was saved as 4. Commas now work, and anything unreadable is refused.',
    'Fixed: tapping a phone or computer alert did nothing. It now brings the app to the front.',
    'Fixed: the now line crossed out the text of the current hour. It is now a soft fill behind the text.',
    'Fixed: wrong day ruler in Samoa, Tonga and Kiribati, and a wrong hour just after midnight in the far north in summer.',
    'Safer offline copy: a server error page can no longer replace the saved app, and refresh always asks for the newest page.',
    'Tidier on small phones: the line under the planet name no longer runs into the side planets, and nothing overlaps in landscape.',
    'A clear message where the screen cannot be kept awake, and quieter screen reader announcements.'
  ]},
  { v:'1.3.2', date:'9 Dec 2026', items:[
    'Fixed: the Back to the planet button did nothing on the first open after an update, because the phone kept the old script. Scripts now carry the version, so an update always loads them fresh.',
    'Redesigned the way back: a small glowing Planet view pill with the current planet, over a soft fade at the bottom of the guide.'
  ]},
  { v:'1.3.1', date:'9 Dec 2026', items:[
    'Easier way back from the Day Guide: a Back to the planet button at the bottom of the screen, within thumb reach.',
    'The phone\'s Back button (and swipe down from the top of the guide) also returns to the planet.'
  ]},
  { v:'1.3.0', date:'9 Dec 2026', items:[
    'Foresee grows into the Day Guide, a guide through the whole day. Open it from the Guide bar at the bottom of the screen, or swipe up.',
    'Today tab: the Now card (current planet, time left, what the hour is good for, Do and Go easy), Next up with a countdown, and a timeline of all 24 hours from sunrise with sunrise and sunset marked, a moving now line and Peak hours starred.',
    'Every hour lists what it is good for (for example Documents & calls, Study), or filter the timeline by one focus to see its rating.',
    'My tasks: add the day\'s jobs with their kind, and the guide finds the best hour for each, pins it on the timeline and says when now is a good time. Unfinished tasks carry over to the next day. Saved on this device only.',
    'Plan ahead tab: the Foresee planner for tomorrow, the next 3 or 7 days, or any date range up to 14 days.',
    'Settings tab (gear button): choose the start screen (the planet or the Day Guide), alerts, location, keep awake and install.',
    'Alerts: an on-screen alert and soft chime when a Peak hour or a task\'s best hour starts, and a system notification when the app is in the background. They work while the app is open.'
  ]},
  { v:'1.2.0', date:'4 Dec 2026', items:[
    'The sides now show all the other six planets ahead: the next three on the left and the three after them on the right, each with its start time.',
    'New Foresee planner (calendar button, top right): a strategic plan for tomorrow, today, the next 3 or 7 days, or any date range up to 14 days.',
    'Choose what you want to do (leadership, tenders and documents, money, negotiation, hard work, study, rest) and Foresee lists the best windows of each day, with a 24-hour strip, a Do / Go easy hint for every hour and a day theme.',
    'Hours that match the planet of the day score highest (Peak). Copy this plan puts the whole plan on the clipboard for a message or note.'
  ]},
  { v:'1.1.0', date:'2 Dec 2026', items:[
    'Refresh button (top right, next to the location button): fetches the newest version of the app, then reloads.',
    'Upcoming hours on the sides, kept quiet: the next planet on the left and the two after it on the right, each with its start time. The next one glows a little brighter as the current hour closes.'
  ]},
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
