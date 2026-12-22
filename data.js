/* Planetary Hours - static data (planets, symbols, preset cities). No code here. */
window.PH_DATA = {
  /* Chaldean order = slowest to fastest planet; each hour moves one step along it. */
  chaldean: ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'],
  /* Ruler of the first hour of each weekday, Sunday = 0. */
  dayRuler: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
  planets: {
    Sun:     { color: '#ffb627', trait: 'Vitality · Success · Authority' },
    Moon:    { color: '#cfd9ff', trait: 'Intuition · Home · Emotion' },
    Mars:    { color: '#ff5a3c', trait: 'Courage · Action · Drive' },
    Mercury: { color: '#5fd6c4', trait: 'Communication · Study · Trade' },
    Jupiter: { color: '#6f8bff', trait: 'Growth · Wisdom · Abundance' },
    Venus:   { color: '#ff8fc0', trait: 'Love · Harmony · Beauty' },
    Saturn:  { color: '#b9a27a', trait: 'Discipline · Structure · Endurance' }
  },
  /* SVG path data inside a 100 x 100 box. */
  glyphs: {
    Sun:     '<circle cx="50" cy="50" r="34"/><circle class="fill" cx="50" cy="50" r="4.5"/>',
    Moon:    '<path d="M64 12A40 40 0 1 0 64 88A31 31 0 1 1 64 12Z"/>',
    Mars:    '<circle cx="42" cy="58" r="22"/><path d="M58 42L84 16M62 16H84V38"/>',
    Mercury: '<circle cx="50" cy="52" r="17"/><path d="M33 18A17 17 0 0 0 67 18M50 69V92M38 81H62"/>',
    Jupiter: '<path d="M22 20C46 12 56 40 20 64H82M68 30V90"/>',
    Venus:   '<circle cx="50" cy="36" r="20"/><path d="M50 56V92M35 74H65"/>',
    Saturn:  '<path d="M32 10V54M19 24H45M32 40C48 28 68 36 64 56C61 70 46 72 46 82C46 91 57 93 64 86"/>'
  },
  /* Traditional guidance per planet and per planetary day, used by the Foresee planner. */
  guide: {
    Sun:     { doText: 'Lead, present to decision-makers, start important work', avoid: 'Ego clashes, overcommitting' },
    Moon:    { doText: 'Routine tasks, follow-ups, rest, family', avoid: 'Final decisions when tired, big commitments' },
    Mars:    { doText: 'Hard physical or site work, urgent pushes, training', avoid: 'Arguments, rash signing' },
    Mercury: { doText: 'Documents, tenders, emails, calls, study, trade', avoid: 'Skipping the checking, small errors slip in' },
    Jupiter: { doText: 'Approvals, funding, legal matters, partnerships, learning', avoid: 'Overpromising, overspending' },
    Venus:   { doText: 'Negotiate, build relationships, creative and finishing work', avoid: 'Conflict, heavy confrontation' },
    Saturn:  { doText: 'Planning, audits, discipline, long-term structure', avoid: 'Rushing new ventures, shortcuts' }
  },
  dayTheme: {
    Sun:     'Day of authority and visibility: lead, present, decide.',
    Moon:    'Day of rhythm and people: routines, follow-ups, home and care.',
    Mars:    'Day of action: push the hard tasks and site work, keep tempers cool.',
    Mercury: 'Day of information: documents, tenders, contracts, calls and study.',
    Jupiter: 'Day of growth: approvals, funding, partnerships and bigger decisions.',
    Venus:   'Day of harmony: negotiate, build relationships, finish with polish.',
    Saturn:  'Day of structure: plan, audit and finish long jobs; avoid rushing new ventures.'
  },
  /* What you want to do, and how well each planet's hour suits it (0 low .. 4 strong).
     An hour of the same planet as the day's ruler gets +1 (up to 5, "Peak"). anytime: not held to working hours. */
  intents: {
    work:      { label: 'Leadership and decisions', short: 'Leadership',      scores: { Sun: 4, Jupiter: 3, Saturn: 2, Mercury: 2, Venus: 1, Mars: 1, Moon: 0 } },
    docs:      { label: 'Tenders, documents and calls', short: 'Documents & calls',  scores: { Mercury: 4, Jupiter: 2, Sun: 2, Saturn: 2, Venus: 1, Moon: 1, Mars: 0 } },
    money:     { label: 'Money and growth', short: 'Money',              scores: { Jupiter: 4, Sun: 3, Venus: 2, Mercury: 2, Saturn: 1, Moon: 1, Mars: 0 } },
    negotiate: { label: 'Negotiation and relationships', short: 'Negotiation', scores: { Venus: 4, Jupiter: 3, Mercury: 2, Sun: 2, Moon: 1, Saturn: 0, Mars: 0 } },
    hard:      { label: 'Hard work and site action', short: 'Hard work',     scores: { Mars: 4, Saturn: 3, Sun: 2, Mercury: 1, Jupiter: 1, Venus: 0, Moon: 0 } },
    study:     { label: 'Study and long-term planning', short: 'Study & planning',  scores: { Mercury: 4, Saturn: 3, Jupiter: 2, Moon: 1, Sun: 1, Venus: 1, Mars: 0 } },
    rest:      { label: 'Rest and home', short: 'Rest & home', anytime: true,  scores: { Moon: 4, Venus: 3, Jupiter: 1, Sun: 1, Saturn: 0, Mercury: 0, Mars: 0 } }
  },
  /* name, latitude, longitude (east +), IANA time zone */
  cities: [
    ['Iligan City, PH', 8.2280, 124.2452, 'Asia/Manila'],
    ['Cagayan de Oro, PH', 8.4542, 124.6319, 'Asia/Manila'],
    ['Manila, PH', 14.5995, 120.9842, 'Asia/Manila'],
    ['Cebu City, PH', 10.3157, 123.8854, 'Asia/Manila'],
    ['Davao City, PH', 7.0731, 125.6128, 'Asia/Manila'],
    ['Bandar Seri Begawan, BN', 4.9031, 114.9398, 'Asia/Brunei'],
    ['Singapore', 1.3521, 103.8198, 'Asia/Singapore'],
    ['Dubai, AE', 25.2048, 55.2708, 'Asia/Dubai'],
    ['Riyadh, SA', 24.7136, 46.6753, 'Asia/Riyadh'],
    ['Doha, QA', 25.2854, 51.5310, 'Asia/Qatar'],
    ['London, UK', 51.5072, -0.1276, 'Europe/London'],
    ['New York, US', 40.7128, -74.0060, 'America/New_York'],
    ['Los Angeles, US', 34.0522, -118.2437, 'America/Los_Angeles'],
    ['Sydney, AU', -33.8688, 151.2093, 'Australia/Sydney'],
    ['Tokyo, JP', 35.6762, 139.6503, 'Asia/Tokyo']
  ]
};
