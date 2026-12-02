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
