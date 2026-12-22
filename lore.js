/* Planetary Hours - seals and Kabbalah: static data.
   Sources (see README): Agrippa, De occulta philosophia II.22 (1533): squares, names and seals of the planets.
   S. L. MacGregor Mathers, The Key of Solomon the King (1889): the 44 pentacles, their uses and verses (in our own short words).
   Exodus 14:19-21: the 72 Names. Angel names, meanings and psalms after Lenain (1823), from magick-data by Gadi Cohen, CC BY 4.0.
   The planet seals follow the measurements of the 1533 woodcuts in magick-components, (c) 2020-2026 Gadi Cohen, MIT licence (seals/LICENSE-magick-components.txt). */
window.PH_LORE = {
  /* Intelligence and spirit of each planet: [name, Hebrew]. */
  names: {
    Saturn:  { good: ['Agiel', 'אגיאל'], spirit: ['Zazel', 'זאזל'] },
    Jupiter: { good: ['Iophiel', 'יהפיאל'], spirit: ['Hismael', 'הסמאל'] },
    Mars:    { good: ['Graphiel', 'גראפיאל'], spirit: ['Bartzabel', 'ברצאבאל'] },
    Sun:     { good: ['Nakhiel', 'נכיאל'], spirit: ['Sorath', 'סורת'] },
    Venus:   { good: ['Hagiel', 'הגיאל'], spirit: ['Kedemel', 'קדמאל'] },
    Mercury: { good: ['Tiriel', 'טיריאל'], spirit: ['Taphthartharath', 'תפתרתרת'] },
    Moon:    { good: ['Malcha betharsisim hed beruah schehakim', 'מלכא בתרשיתים עד ברוח שחקים'], spirit: ['Chasmodai', 'חשמודאי'] }
  },
  metals: { Saturn: 'Lead', Jupiter: 'Tin', Mars: 'Iron', Sun: 'Gold', Venus: 'Copper', Mercury: 'Quicksilver', Moon: 'Silver' },
  /* The seal of each planet in a -45 -45 90 90 box. .ring circles are open rings that cover the line ends. */
  seals: {
    Saturn: '<path d="M-38 .8L21.1-17.1L-3.5 31.3M38-.8L-21.1 17.1L3.5-31.3M-28.7-28.4L28.7 28.4"/>' +
      '<g class="ring"><circle cx="-38" cy=".8" r="3"/><circle cx="-3.5" cy="31.3" r="3"/><circle cx="38" cy="-.8" r="3"/><circle cx="3.5" cy="-31.3" r="3"/><circle cx="28.7" cy="28.4" r="3"/><circle cx="-28.7" cy="-28.4" r="3"/></g>',
    Jupiter: '<path d="M-38-38L38 38M38-38L-38 38"/><circle r="35.2"/>' +
      '<g class="ring"><circle cx="-38" cy="-38" r="3"/><circle cx="38" cy="-38" r="3"/><circle cx="-38" cy="38" r="3"/><circle cx="38" cy="38" r="3"/></g>',
    Mars: '<path d="M-38-31L33.78 27.56M38-31L-38 31M28.7-16.1A38.7 38.7 0 0 1 33.78 27.56M27.1-15.3L30.3-16.9M-13.7-33.4A13.7 16.5 0 0 0 13.7-33.4M-15.4-33.4H-12M12-33.4H15.4M-17.05-13.91A14.05 14.05 0 0 0-17.05 13.91A17.16 17.16 0 0 0 17.05 13.91"/>' +
      '<g class="ring"><circle r="3"/><circle cx="-38" cy="-31" r="3"/><circle cx="38" cy="-31" r="3"/><circle cx="-38" cy="31" r="3"/></g>',
    Sun: '<g class="thin"><path d="M-38-38L38 38M38-38L-38 38"/>' + [0, 90, 180, 270].map(function (a) {
        return '<path transform="rotate(' + a + ')" d="M-22.48-39.07A22.8 22.8 0 0 0 22.48-39.07M-22.48-39.07L-33.45-2.68M-39.07-22.48L-2.68-33.45"/>'; }).join('') +
      '</g><g class="ring"><circle cx="-38" cy="-38" r="3"/><circle cx="38" cy="-38" r="3"/><circle cx="-38" cy="38" r="3"/><circle cx="38" cy="38" r="3"/></g>',
    Venus: '<path d="M-36-35L35 33M36-35L-36 35M30-21Q47.5 6 35 33M-38-16Q-15.75-3.5-38.5 9M0-38V-10.5M-13.5-27H13.5M0-27L-11.5-37.5M0-27L11.5-37.5M-2-38H2M-14-37.5H-9.5M9.5-37.5H14"/><circle cy="25" r="12.5"/>' +
      '<g class="ring"><circle r="3"/><circle cx="-36" cy="-35" r="3"/><circle cx="36" cy="-35" r="3"/><circle cx="-36" cy="35" r="3"/></g>',
    Mercury: '<path d="M-38.1-38.1L38.1 38.1M38.1-38.1L-38.1 38.1"/>' + [0, 90, 180, 270].map(function (a) {
        return '<g transform="rotate(' + a + ')"><path d="M-30.3-39.9H-12M12-39.9H30.3M-3.9-39.9L-39.9-3.9"/><circle cy="-21.9" r="8.4"/></g>'; }).join('') +
      '<g class="ring"><circle cx="-38.1" cy="-38.1" r="3"/><circle cx="38.1" cy="-38.1" r="3"/><circle cx="-38.1" cy="38.1" r="3"/><circle cx="38.1" cy="38.1" r="3"/></g>',
    Moon: '<path d="M-38-38L38 38M38-38L-38 38"/>' + [0, 90, 180, 270].map(function (a) {
        return '<path class="thin" transform="rotate(' + a + ')" d="M-23-38A23.42 23.42 0 0 0 23-38M-23-38A25.49 25.49 0 0 0 23-38M-23-38A31.45 31.45 0 0 0 23-38"/>'; }).join('') +
      '<g class="ring"><circle r="3"/>' + [0, 90, 180, 270].map(function (a) {
        return '<g transform="rotate(' + a + ')"><circle cx="38" cy="38" r="3"/><circle cx="-23" cy="-38" r="3"/><circle cx="23" cy="-38" r="3"/></g>'; }).join('') + '</g>'
  },
  /* The pentacles of Solomon: [traditional use, verse around it, what is drawn]. File: seals/<planet>-<n>.webp */
  pentacles: {
    Saturn: [
      ['To command respect from spirits, who submit when they see it.', 'Psalm 72:9', 'A square of four names of God, four letters each.'],
      ['Against adversaries, and to humble the proud.', 'Psalm 72:8', 'The SATOR AREPO TENET OPERA ROTAS square in Hebrew letters.'],
      ['For night work with the spirits of Saturn.', '', 'Mystic wheel with the angels Omeliel, Anachiel, Arauchiah and Anazachia.'],
      ['Historic text: for works of ruin, and for spirits that bring news.', 'Psalm 109:18', 'A triangle with “Hear, O Israel” (Deuteronomy 6:4) and the letter Yod.'],
      ['Protects those who call the spirits of Saturn at night, and drives off guardians of treasure.', 'Deuteronomy 10:17', 'A cross with the letters of the Name inside a square.'],
      ['Historic text: a curse set against an enemy.', 'Psalm 109:6', 'Mystic wheel with the characters of Saturn.'],
      ['Said to be strong enough to shake the earth.', 'Psalm 18:7', 'The names of the nine orders of angels around a triangle.']
    ],
    Jupiter: [
      ['To call the spirits of Jupiter, above all Parasiel, master of treasures.', '', 'Mystic wheel with the angels Netoniel, Devachiah, Tzedeqiah and Parasiel.'],
      ['For honour, dignity, riches and peace of mind.', 'Psalm 112:3', 'A hexagram with the names Eheieh, Ab and the Tetragrammaton.'],
      ['Protects those who call spirits.', 'Psalm 125:1', 'The seals of Jupiter and its Intelligence, with two names of God.'],
      ['For riches, honour and lasting wealth. Its angel is Bariel.', 'Psalm 112:3', 'The name Iah above a sigil, with the angels Adoniel and Bariel.'],
      ['For true visions; linked with Jacob’s ladder.', 'Ezekiel 1:1', 'A hexagram built from the letters of the verse.'],
      ['Protects from all earthly dangers when looked at each day with devotion.', 'Psalm 22:16-17', 'A cross with Seraph, Kerub, Ariel and Tharsis, rulers of the elements.'],
      ['Against poverty, repeating the verse with devotion.', 'Psalm 113:7', 'Mystic wheel with the characters of Jupiter.']
    ],
    Mars: [
      ['To call the spirits of Mars.', '', 'Mystic wheel with the angels Madimiel, Bartzachiah, Eschiel and Ithuriel.'],
      ['Traditionally laid on the body against illness. It does not replace medical care.', 'John 1:4', 'A hexagram with the letter He and three names of God.'],
      ['Historic text: for war and discord, and to resist enemies.', 'Psalm 77:13', 'A divided triangle with the names Eloah and Shaddai around the letter Vau.'],
      ['For victory in conflict.', 'Psalm 110:5', 'A cross with the names Agla, El and the Tetragrammaton.'],
      ['Feared by demons, who obey at the sight of it.', 'Psalm 91:13', 'A scorpion with the word HVL four times.'],
      ['Protects from injury when attacked, and turns weapons back.', 'Psalm 37:15', 'Eight rays with “Elohim has protected” in the angels’ alphabet.'],
      ['To raise hail and storm.', 'Psalm 105:32-33', 'An eight-pointed star around the names El and Yiai.']
    ],
    Sun: [
      ['The face of the Almighty, before whom all creatures kneel.', 'Latin: “Behold his face and form, by whom all things were made”', 'The head of the angel Metatron with the name El Shaddai.'],
      ['To humble the proud spirits of the Sun.', '', 'Mystic wheel with the angels Shemeshiel, Paimoniah, Rekhodiah and Malkhiel.'],
      ['For authority, renown and glory.', 'Compare Daniel 4:34', 'The Tetragrammaton, twelve times.'],
      ['To see what is hidden: unseen spirits become visible.', 'Psalm 13:3-4', 'Eight rays with the names of God at the centre.'],
      ['For travel over a long distance in a short time.', 'Psalm 91:11-12', 'Names of spirits in the “Passing of the River” alphabet.'],
      ['For invisibility.', 'Psalms 69:23 and 135:16', 'A triangle with the name Shaddai around the letter Yod.'],
      ['For release from prison and bonds.', 'Psalm 116:16-17', 'A cross with the angels of the four elements.']
    ],
    Venus: [
      ['To call the spirits of Venus.', '', 'Mystic wheel with the angels Nogahiel, Acheliah, Socodiah and Nangariel.'],
      ['For grace, honour and everything that belongs to Venus.', 'Song of Songs 8:6', 'A pentagram with names of the spirits of Venus.'],
      ['To attract love. Its angel is Monachiel.', 'Genesis 1:28', 'Two triangles with names of God and angels.'],
      ['Historic text: to make a chosen person come at once.', 'Genesis 2:23-24', 'The letters of the Tetragrammaton at four corners.'],
      ['To awaken love in whoever sees it.', 'Psalm 22:14', 'A square of names in the “Passing of the River” alphabet.']
    ],
    Mercury: [
      ['To call the spirits under the firmament.', '', 'A pentagram with the letters of Yekahel and Agiel.'],
      ['To obtain things against the usual order of nature.', '', 'Letters of Boel and other spirits.'],
      ['To call the spirits of Mercury.', '', 'Mystic wheel with the angels Kokaviel, Ghedoriah, Savaniah and Chokmahiel.'],
      ['For knowledge and understanding of all things, and to find what is hidden.', '“Wisdom and virtue are in his house, and the knowledge of all things”', 'A twelve-pointed star around the name El.'],
      ['To open doors, however they are closed.', 'Psalm 24:7', 'The names El Ab and the Tetragrammaton.']
    ],
    Moon: [
      ['To call the spirits of the Moon, and to open doors.', 'Psalm 107:16', 'A gate with names of God and the angels Schioel, Vaol, Yashiel and Vehiel.'],
      ['Against dangers by water, and to calm storms.', 'Psalm 56:11', 'A hand pointing to the name El and the angel Abariel.'],
      ['Protects travellers by night and on water.', 'Psalm 40:13', 'A hand pointing to the names Aub and Vevaphel.'],
      ['Protects body and soul. Its angel Sophiel teaches the virtues of herbs and stones.', 'Compare Jeremiah 17:18', 'A hand pointing to “I am that I am”, Yahel and Sophiel.'],
      ['For answers in sleep, and against fears of the night.', 'Psalm 68:1', 'A hand pointing to names of God, Iachadiel and Azarel.'],
      ['To bring rain.', 'Genesis 7:11-12', 'Mystic wheel with the characters of the Moon.']
    ]
  },
  /* Other talismans by planet: [picture id, title, use, what is drawn]. */
  talismans: {
    Jupiter: [['jupiter-talisman', 'Talisman of Jupiter', 'The pentacle of Thursday, the day of Jupiter.', 'Names of God (Adonai, Eloym, Agla, Tetragrammaton) around “Alpha and Omega”, with Sachiel, Castiel and Asasiel, the angels of Thursday, and the heaven Zebul. The spirits of the air are King Suth with Maguth and Gutrix. The names follow the Heptameron.']]
  },
  noPicture: { 'Sun-5': 'No picture yet: the scan used here repeats the fourth seal in this place, so it was left out rather than shown wrongly.' },
  /* Tree of Life: [name, meaning, Hebrew, sphere, planet or '', name of God, its Hebrew, archangel, order of angels, x, y] in a 300 x 500 box. */
  tree: [
    ['Keter', 'Crown', 'כתר', 'The first motion', '', 'Ehyeh', 'אהיה', 'Metatron', 'Chayot ha-Kodesh, holy living creatures', 150, 40],
    ['Chokmah', 'Wisdom', 'חכמה', 'The zodiac', '', 'Yah', 'יה', 'Raziel', 'Ophanim, wheels', 250, 95],
    ['Binah', 'Understanding', 'בינה', 'Saturn', 'Saturn', 'YHVH Elohim', 'יהוה אלהים', 'Tzaphkiel', 'Aralim, thrones', 50, 95],
    ['Chesed', 'Mercy', 'חסד', 'Jupiter', 'Jupiter', 'El', 'אל', 'Tzadkiel', 'Chashmalim, shining ones', 250, 200],
    ['Gevurah', 'Strength', 'גבורה', 'Mars', 'Mars', 'Elohim Gibor', 'אלהים גבור', 'Kamael', 'Seraphim, burning ones', 50, 200],
    ['Tiferet', 'Beauty', 'תפארת', 'The Sun', 'Sun', 'YHVH Eloah va-Daat', 'יהוה אלוה ודעת', 'Raphael', 'Malachim, messengers', 150, 255],
    ['Netzach', 'Victory', 'נצח', 'Venus', 'Venus', 'YHVH Tzabaoth', 'יהוה צבאות', 'Haniel', 'Elohim, gods', 250, 310],
    ['Hod', 'Splendour', 'הוד', 'Mercury', 'Mercury', 'Elohim Tzabaoth', 'אלהים צבאות', 'Michael', 'Bene Elohim, sons of God', 50, 310],
    ['Yesod', 'Foundation', 'יסוד', 'The Moon', 'Moon', 'Shaddai El Chai', 'שדי אל חי', 'Gabriel', 'Kerubim, strong ones', 150, 365],
    ['Malkuth', 'Kingdom', 'מלכות', 'The elements, Earth', '', 'Adonai ha-Aretz', 'אדני הארץ', 'Sandalphon', 'Ishim, souls of fire', 150, 455]
  ],
  /* The 22 paths of the Tree (Golden Dawn arrangement), as pairs of sephirot. */
  paths: [[1, 2], [1, 3], [1, 6], [2, 3], [2, 4], [2, 6], [3, 5], [3, 6], [4, 5], [4, 6], [4, 7], [5, 6], [5, 8], [6, 7], [6, 8], [6, 9], [7, 8], [7, 9], [7, 10], [8, 9], [8, 10], [9, 10]],
  /* The 72 Names: [three letters, angel, meaning, psalm, verse (Lenain, Latin numbering)]. Psalm 0 = Genesis 1:1. */
  names72: [
    ["והו", "Vehuiah", "God elevated and exalted above all things", 3, 3],
    ["ילי", "Jeliel", "God who is helpful", 21, 20],
    ["סיט", "Sitaël", "God, the hope of all creatures", 90, 2],
    ["עלמ", "Elemiah", "Hidden God", 6, 4],
    ["מהש", "Mahasiah", "God the savior", 33, 4],
    ["ללה", "Lelahel", "God praiseworthy", 9, 11],
    ["אכא", "Achaiah", "Good and patient God", 102, 8],
    ["כהת", "Cahethel", "God adorable", 94, 6],
    ["הזי", "Haziel", "God of mercy", 24, 6],
    ["אלד", "Aladiah", "God propitious", 32, 22],
    ["לאו", "Lauviah", "God praised and exalted", 17, 50],
    ["ההע", "Hahaiah", "God, refuge", 9, 22],
    ["יזל", "Iezalel", "God glorified above all things", 97, 6],
    ["מבה", "Mebahel", "God the preserver", 9, 9],
    ["הרי", "Hariel", "God creator", 93, 22],
    ["הקמ", "Hakamiah", "God who erects the universe", 87, 1],
    ["לאו", "Lauviah", "God admirable", 8, 1],
    ["כלי", "Caliel", "God prompt to hear", 7, 9],
    ["לוו", "Leuviah", "God who hears sinners", 39, 1],
    ["פהל", "Pahaliah", "God the redeemer", 119, 2],
    ["נלכ", "Nelchael", "God alone and unique", 30, 18],
    ["ייי", "Ieiaiel", "the right hand of God", 120, 3],
    ["מלה", "Melahel", "God who delivers from evils", 120, 8],
    ["חהו", "Hahiuiah", "God good by Himself", 32, 18],
    ["נתה", "Nith-Haiah", "God who gives wisdom", 9, 1],
    ["האא", "Haaiah", "Hidden God", 118, 145],
    ["ירת", "Ierathel", "God who punishes the wicked", 139, 1],
    ["שאה", "Séheiah", "God who heals the sick", 70, 13],
    ["ריי", "Reiiel", "God prompt to help", 53, 4],
    ["אומ", "Omael", "God who is patient", 70, 6],
    ["לכב", "Lecabel", "God who inspires", 70, 16],
    ["ושר", "Vasariah", "God just", 32, 4],
    ["יחו", "Iehuiah", "God who knows all things", 33, 11],
    ["להח", "Lehahiah", "Merciful God", 130, 5],
    ["כוק", "Chavakiah", "God who gives joy", 114, 1],
    ["מנד", "Menadel", "God adorable", 25, 8],
    ["אני", "Aniel", "God of virtues", 79, 8],
    ["חעמ", "Haamiah", "God, the hope of all the children of the earth", 90, 9],
    ["רהע", "Rehael", "God who receives sinners", 29, 13],
    ["ייז", "Ieiazel", "God who gives joy", 87, 15],
    ["ההה", "Hahahel", "God in three persons", 119, 2],
    ["מיכ", "Mikael", "virtue of God, house of God, similar to God", 120, 7],
    ["וול", "Veualiah", "Ruling King", 87, 14],
    ["ילה", "Ielahiah", "Eternal God", 118, 108],
    ["סאל", "Sealiah", "Mover of all things", 93, 18],
    ["ערי", "Ariel", "God who reveals", 144, 9],
    ["עשל", "Asaliah", "God just, who reveals the truth", 103, 25],
    ["מיה", "Mihael", "God, helpful father", 97, 3],
    ["והו", "Vehuel", "God great and exalted", 144, 3],
    ["דני", "Daniel", "The Sign of mercies, and according to others, the Angel of confessions", 102, 8],
    ["החש", "Hahasiah", "Hidden God", 103, 32],
    ["עממ", "Imamiah", "God elevated above all things", 7, 18],
    ["ננא", "Nanael", "God who abases the proud", 118, 75],
    ["נית", "Nithael", "King of the Heavens", 102, 19],
    ["מבה", "Mebahiah", "Eternal God", 101, 13],
    ["פוי", "Poiel", "God who sustains the universe", 144, 15],
    ["נממ", "Nemamiah", "God praiseworthy", 113, 19],
    ["ייל", "Ieialel", "God who grants the prayers of the generations", 6, 3],
    ["הרח", "Harahel", "God who knows all things", 112, 3],
    ["מצר", "Mitzrael", "God who relieves the oppressed", 144, 18],
    ["ומב", "Umabel", "God above all things", 112, 2],
    ["יהה", "Iah-hel", "Supreme Being", 118, 159],
    ["ענו", "Anauel", "God infinitely good", 2, 11],
    ["מחי", "Mehiel", "God who gives life to all things", 32, 18],
    ["דמב", "Damabiah", "God, fountain of wisdom", 89, 15],
    ["מנק", "Manakel", "God who seconds and sustains all things", 37, 22],
    ["איע", "Eïael", "God, delight of the children of men", 36, 4],
    ["חבו", "Habuhiah", "God who gives with liberality", 105, 1],
    ["ראה", "Rochel", "God who sees all", 15, 5],
    ["יבמ", "Jabamiah", "Word which produces all things", 0, 1],
    ["היי", "Haiaiel", "God master of the universe", 108, 29],
    ["מומ", "Mumiah", "His attribute is figured by the omega, which denotes the end of all things", 114, 7]
  ]
};
