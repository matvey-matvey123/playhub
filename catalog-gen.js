/* PlayHub — генератор большого каталога + процедурные обложки.
   ВАЖНО: 1 000 000 «игр» — это НЕ миллион уникальных игр от разных авторов.
   Это каталог из 10 реальных игр (games.js) + 999 990 сгенерированных мини-игр,
   которые запускаются в общем движке play.html (несколько режимов + разная сложность/сид).
   Обложки для сгенерированных игр рисуются как SVG на лету (уникальные для каждой).

   Каталог НЕ хранится в памяти массивом: миллион объектов уронил бы браузер.
   Вместо этого каждая игра вычисляется по индексу (ленивая генерация). */
(function () {
  "use strict";

  var GEN_COUNT = 999990; // + 10 реальных из games.js = 1 000 000 записей

  // 100 × 100 × 100 = 1 000 000 уникальных комбинаций названий
  var PREFIX = [
    "Astro","Neon","Cyber","Pixel","Turbo","Mega","Hyper","Retro","Shadow","Crystal",
    "Frost","Ember","Storm","Lunar","Solar","Quantum","Iron","Wild","Mystic","Nitro",
    "Galactic","Atomic","Cosmic","Digital","Electric","Golden","Silver","Crimson","Azure","Emerald",
    "Violet","Scarlet","Phantom","Rogue","Vivid","Radiant","Frozen","Blazing","Thunder","Silent",
    "Rapid","Fierce","Lucky","Royal","Ancient","Future","Primal","Virtual","Sonic","Stealth",
    "Titan","Nova","Vega","Orion","Pulsar","Comet","Meteor","Nebula","Quasar","Orbit",
    "Gravity","Magnetic","Plasma","Photon","Neutron","Proton","Laser","Ion","Fusion","Fission",
    "Reactor","Circuit","Vector","Matrix","Binary","Data","Logic","Cipher","Code","Nano",
    "Micro","Giga","Tera","Pico","Ultra","Super","Alpha","Omega","Delta","Sigma",
    "Zeta","Kappa","Theta","Prime","Zero","Echo","Flux","Volt","Glow","Blaze"
  ];

  var MIDDLE = [
    "Turbo","Mini","Mega","Ultra","Hyper","Micro","Super","Retro","Prime","Neo",
    "Max","Zero","Nitro","Pixel","Echo","Alpha","Omega","Delta","Nova","Flux",
    "Volt","Glow","Frost","Ember","Blaze","Rapid","Swift","Quick","Speed","Flash",
    "Dash","Rush","Bolt","Spark","Charge","Surge","Pulse","Wave","Beam","Ray",
    "Star","Moon","Sun","Sky","Cloud","Rain","Snow","Ice","Fire","Flame",
    "Ash","Rock","Stone","Steel","Titan","Giant","Tiny","Mighty","Brave","Bold",
    "Calm","Wild","Free","Pure","True","Real","Deep","High","Low","Wide",
    "Long","Short","Dark","Light","Bright","Clear","Sharp","Soft","Hard","Cold",
    "Warm","Hot","Cool","Epic","Grand","Royal","Noble","Ancient","Modern","Future",
    "Past","Lost","Found","Hidden","Open","Secret","Golden","Silver","Bronze","Chrome"
  ];

  var NOUN = [
    "Racer","Blaster","Runner","Quest","Puzzle","Legends","Arena","Dash","Storm","Warriors",
    "Kingdom","Jump","Blocks","Galaxy","Empire","Saga","Clash","Patrol","Odyssey","Tactics",
    "Adventure","Journey","Battle","Wars","Fight","Strike","Attack","Defense","Siege","Raid",
    "Hunt","Chase","Race","Rally","Sprint","Rush","Flight","Pilot","Driver","Rider",
    "Knight","Hero","Warrior","Mage","Wizard","Dragon","Beast","Monster","Ghost","Spirit",
    "Demon","Angel","Titan","Golem","Robot","Cyborg","Alien","Ranger","Sniper","Trooper",
    "Commando","Agent","Spy","Thief","Ninja","Samurai","Pirate","Viking","Gladiator","Champion",
    "Legend","Myth","Tale","Story","World","Realm","Land","Island","City","Tower",
    "Castle","Fortress","Dungeon","Cave","Forest","Desert","Mountain","Ocean","River","Valley",
    "Plains","Sky","Space","Planet","Star","Comet","Meteor","Nebula","Orbit","Cosmos"
  ];

  var CATEGORIES = ["Аркады","Головоломки","Экшен","Стратегии","Гонки","Спорт","Приключения","Стрелялки","Казуальные","Логика"];

  var MODES = ["tap","quiz","memory","reaction","sequence"];

  var EMOJIS = ["🎮","🕹️","🚀","👾","🎯","⚡","🔥","💎","🌟","🎲","🧩","🏆","🛸","🦊","🐉",
                "🐙","🦄","🤖","👽","🎰","🎪","🎨","🧠","⚔️","🛡️","🏎️","🛰️","🌌","💠","🔮"];

  var TAGPOOL = ["аркада","логика","скорость","память","реакция","казуальная","челлендж","на время",
                 "для телефона","одиночная","ретро","неон","космос","головоломка","весёлая"];

  var DESC = [
    "Динамичная мини-игра: проверь {skill} и набери максимум очков.",
    "Короткая сессия на {skill}. Идеально, чтобы убить пару минут.",
    "Простой геймплей и понятная цель — тренируй {skill}.",
    "Быстрый раунд: {genre}. Играй в браузере без установки.",
    "Мини-игра категории «{cat}» на {skill}. Начни и посмотри результат."
  ];
  var SKILLS = ["скорость","внимание","память","логику","реакцию","точность","смекалку"];
  var GENRE = ["нажми все цели","ответь на вопросы","найди пары","поймай момент","повтори последовательность"];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

  // seed, из которого строится конкретная игра по индексу
  function seedFor(i) { return (i * 2654435761 + 1013904223) | 0; }

  // ---- название по индексу (без PRNG — дёшево для поиска по миллиону) ----
  function titleAt(i) {
    var a = i % 100;
    var b = Math.floor(i / 100) % 100;
    var c = Math.floor(i / 10000) % 100;
    return PREFIX[a] + " " + MIDDLE[b] + " " + NOUN[c];
  }

  // ---- категория (первый вызов PRNG — совпадает с buildOne) ----
  function firstRandom(i) {
    var a = (seedFor(i) + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function categoryAt(i) {
    return CATEGORIES[(firstRandom(i) * CATEGORIES.length) | 0];
  }

  // Полная запись игры. Вызывать только для видимых карточек / открытой игры,
  // а не для всего миллиона.
  function buildOne(i) {
    var title = titleAt(i);

    var rng = mulberry32(seedFor(i));
    var category = pick(rng, CATEGORIES);
    var mode = pick(rng, MODES);
    var emoji = pick(rng, EMOJIS);
    var difficulty = 1 + Math.floor(rng() * 3);

    var tags = [];
    var t1 = pick(rng, TAGPOOL), t2 = pick(rng, TAGPOOL);
    tags.push(t1);
    if (t2 !== t1) tags.push(t2);

    var template = pick(rng, DESC);
    var desc = template
      .replace("{skill}", pick(rng, SKILLS))
      .replace("{genre}", pick(rng, GENRE))
      .replace("{cat}", category);

    return {
      id: "gen-" + i,
      title: title,
      description: desc,
      category: category,
      tags: tags,
      thumb: emoji,
      type: "generated",
      generated: true,
      mode: mode,
      difficulty: difficulty,
      seed: i,
      url: "play.html?g=gen-" + i,
      source: "Сгенерированная мини-игра PlayHub (движок + уникальная обложка)"
    };
  }

  function getById(id) {
    if (!id || String(id).indexOf("gen-") !== 0) return null;
    var idx = parseInt(String(id).slice(4), 10);
    if (isNaN(idx) || idx < 0 || idx >= GEN_COUNT) return null;
    return buildOne(idx);
  }

  // ---- подсчёт игр по категориям (один проход по миллиону, ~десятки мс) ----
  var _catCounts = null;
  function getCategoryCounts() {
    if (_catCounts) return _catCounts;
    var counts = {};
    var len = CATEGORIES.length;
    var numeric = new Array(len);
    for (var k = 0; k < len; k++) numeric[k] = 0;

    var s, a, t;
    for (var i = 0; i < GEN_COUNT; i++) {
      s = seedFor(i);
      a = (s + 0x6D2B79F5) | 0;
      t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      numeric[(((t ^ (t >>> 14)) >>> 0) / 4294967296 * len) | 0]++;
    }
    for (var j = 0; j < len; j++) counts[CATEGORIES[j]] = numeric[j];
    _catCounts = counts;
    return counts;
  }

  /* Процедурная SVG-обложка: уникальная для каждого seed */
  function coverSvg(game) {
    var seed = (game && typeof game.seed === "number") ? game.seed : 0;
    var hue = Math.round((seed * 137.508) % 360);
    var hue2 = Math.round((hue + 50 + (seed % 40)) % 360);
    var emoji = (game && game.thumb) || "🎮";
    var kind = seed % 4;
    var shapes = "";
    if (kind === 0) {
      shapes = '<circle cx="88" cy="84" r="62" fill="rgba(255,255,255,0.10)"/>' +
               '<circle cx="322" cy="252" r="92" fill="rgba(0,0,0,0.18)"/>';
    } else if (kind === 1) {
      shapes = '<polygon points="0,330 165,118 330,330" fill="rgba(255,255,255,0.08)"/>' +
               '<polygon points="120,330 262,168 400,330" fill="rgba(0,0,0,0.15)"/>';
    } else if (kind === 2) {
      shapes = '<rect x="206" y="-46" width="150" height="440" transform="rotate(24 281 170)" fill="rgba(255,255,255,0.07)"/>' +
               '<rect x="34" y="186" width="380" height="72" fill="rgba(0,0,0,0.12)"/>';
    } else {
      shapes = '<circle cx="332" cy="66" r="112" fill="rgba(255,255,255,0.07)"/>' +
               '<circle cx="66" cy="272" r="82" fill="rgba(0,0,0,0.16)"/>';
    }
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 330" preserveAspectRatio="xMidYMid slice">' +
        '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="hsl(' + hue + ',74%,48%)"/>' +
          '<stop offset="1" stop-color="hsl(' + hue2 + ',68%,24%)"/>' +
        '</linearGradient></defs>' +
        '<rect width="400" height="330" fill="url(#bg)"/>' +
        shapes +
        '<rect width="400" height="330" fill="rgba(8,10,20,0.12)"/>' +
        '<text x="200" y="172" font-size="118" text-anchor="middle" dominant-baseline="middle">' + emoji + '</text>' +
      '</svg>';
    return "data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, "%27");
  }

  window.PlayHubCatalog = {
    GEN_COUNT: GEN_COUNT,
    categories: CATEGORIES.slice(),
    titleAt: titleAt,
    categoryAt: categoryAt,
    buildOne: buildOne,
    getById: getById,
    getCategoryCounts: getCategoryCounts,
    coverSvg: coverSvg,
    modes: MODES.slice()
  };
})();
