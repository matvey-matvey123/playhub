/* PlayHub — начальный каталог игр.
   Встроенные игры лежат в /games (локальные файлы). Внешние — открытые веб-игры по ссылке.
   Это НЕ каталог Яндекс Игр и НЕ копия чужих игр: только свои демо + ссылки на открытые игры. */
window.PLAYHUB_SEED_GAMES = [
  {
    id: "snake",
    title: "Змейка",
    description: "Классическая змейка. Ешь яблоки, расти и не врежься в себя.",
    category: "Аркады",
    tags: ["классика", "аркада"],
    thumb: "🐍",
    url: "games/snake.html",
    type: "internal",
    featured: true,
    source: "Встроенная игра PlayHub"
  },
  {
    id: "tictactoe",
    title: "Крестики-нолики",
    description: "Сыграй против друга на одном устройстве. Быстрая классика.",
    category: "Головоломки",
    tags: ["2 игрока", "логика"],
    thumb: "❌",
    url: "games/tictactoe.html",
    type: "internal",
    featured: true,
    source: "Встроенная игра PlayHub"
  },
  {
    id: "memory",
    title: "Найди пару",
    description: "Переворачивай карточки и находи одинаковые пары. Тренировка памяти.",
    category: "Головоломки",
    tags: ["память", "карточки"],
    thumb: "🧠",
    url: "games/memory.html",
    type: "internal",
    featured: false,
    source: "Встроенная игра PlayHub"
  },
  {
    id: "reaction",
    title: "Реакция",
    description: "Жми, когда экран станет зелёным. Проверь свою скорость реакции.",
    category: "Аркады",
    tags: ["реакция", "скорость"],
    thumb: "⚡",
    url: "games/reaction.html",
    type: "internal",
    featured: false,
    source: "Встроенная игра PlayHub"
  },
  {
    id: "2048",
    title: "2048",
    description: "Соединяй плитки с одинаковыми числами и получи 2048. Открытая игра.",
    category: "Головоломки",
    tags: ["числа", "логика", "открытая"],
    thumb: "🔢",
    url: "https://gabrielecirulli.github.io/2048/",
    type: "external",
    featured: true,
    source: "Открытая игра (Gabriele Cirulli, MIT) — внешняя ссылка"
  },
  {
    id: "hextris",
    title: "Hextris",
    description: "Тетрис-подобная аркада на шестиугольнике. Быстро и затягивает.",
    category: "Аркады",
    tags: ["тетрис", "аркада", "открытая"],
    thumb: "⬡",
    url: "https://hextris.io/",
    type: "external",
    featured: true,
    source: "Открытая игра (Hextris) — внешняя ссылка"
  },
  {
    id: "adarkroom",
    title: "A Dark Room",
    description: "Текстовая приключенческая игра с постепенным развитием. Открытая игра.",
    category: "Приключения",
    tags: ["текстовая", "квест", "открытая"],
    thumb: "🔥",
    url: "https://adarkroom.doublespeakgames.com/",
    type: "external",
    featured: false,
    source: "Открытая игра (Doublespeak Games) — внешняя ссылка"
  },
  {
    id: "clumsybird",
    title: "Clumsy Bird",
    description: "Аркада в стиле Flappy Bird. Лети и избегай труб.",
    category: "Аркады",
    tags: ["аркада", "открытая"],
    thumb: "🐦",
    url: "https://ellisonleao.github.io/clumsy-bird/",
    type: "external",
    featured: false,
    source: "Открытая игра (ellisonleao, MIT) — внешняя ссылка"
  },
  {
    id: "pacman",
    title: "Pacman",
    description: "Классический Pacman в браузере. Собирай точки и убегай от призраков.",
    category: "Аркады",
    tags: ["классика", "аркада", "открытая"],
    thumb: "👾",
    url: "https://masonicgit.github.io/pacman/",
    type: "external",
    featured: false,
    source: "Открытая веб-версия — внешняя ссылка"
  },
  {
    id: "minesweeper",
    title: "Сапёр",
    description: "Классический сапёр. Открывай клетки и не подорвись на минах.",
    category: "Головоломки",
    tags: ["классика", "логика"],
    thumb: "💣",
    url: "games/minesweeper.html",
    type: "internal",
    featured: false,
    source: "Встроенная игра PlayHub"
  }
];
