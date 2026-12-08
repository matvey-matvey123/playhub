/* PlayHub — каталог (главная + страница игры)

   Каталог = 10 реальных игр (games.js) + ~999 990 сгенерированных.
   Сгенерированные игры НЕ лежат массивом в памяти: они вычисляются по индексу.
   Поэтому даже миллион записей не съедает память. */
(function () {
  "use strict";

  var STORAGE_KEY = "playhub_games_v1";
  var PAGE_SIZE = 60;

  /* -------- базовые (реальные) игры: localStorage или seed -------- */
  function loadGames() {
    var raw;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { /* ignore */ }
    }
    return (window.PLAYHUB_SEED_GAMES || []).slice();
  }

  function saveGames(games) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* -------- количество записей в каталоге -------- */
  function getCatalogCount() {
    var base = loadGames();
    var gen = (window.PlayHubCatalog && window.PlayHubCatalog.GEN_COUNT) || 0;
    return base.length + gen;
  }

  // Возвращает только «реальные» (редактируемые) игры. Сгенерированные
  // не материализуются: их отдаёт PlayHubCatalog.buildOne(index).
  function getCatalog() { return loadGames(); }

  function invalidateCatalog() { /* кэша больше нет — оставлено для совместимости */ }

  function getGameById(id) {
    var sid = String(id);
    if (sid.indexOf("gen-") === 0 && window.PlayHubCatalog && window.PlayHubCatalog.getById) {
      var g = window.PlayHubCatalog.getById(sid);
      if (g) return g;
    }
    var games = loadGames();
    for (var i = 0; i < games.length; i++) {
      if (String(games[i].id) === sid) return games[i];
    }
    return null;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function uid() {
    return "g_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function normalizeUrl(url) {
    url = String(url || "").trim();
    if (!url) return "";
    if (/^(https?:|data:|blob:)/i.test(url)) return url;
    if (/^[a-zA-Z0-9_\-\/\.]+\.html?(\?.*)?$/i.test(url)) return url;
    if (/^games\//i.test(url)) return url;
    if (/^[a-z0-9][a-z0-9\-\.]+\.[a-z]{2,}(\/.*)?$/i.test(url)) return "https://" + url;
    return url;
  }

  function safeUrl(url) {
    url = String(url || "").trim();
    if (!url) return "";
    if (/^https?:\/\//i.test(url)) return url;
    if (/^data:text\/html/i.test(url)) return url;
    if (url.indexOf("//") === 0) return "";
    if (/^[a-z0-9_\-\.\/]+\.html?(\?[^<>"']*)?$/i.test(url)) return url;
    return "";
  }

  function categoryGradients() {
    return [
      "linear-gradient(135deg, #3a2a7a 0%, #1a3d5c 100%)",
      "linear-gradient(135deg, #1f5a45 0%, #163a5a 100%)",
      "linear-gradient(135deg, #6a3a2a 0%, #4a2a5a 100%)",
      "linear-gradient(135deg, #2a4a6a 0%, #1a2a4a 100%)",
      "linear-gradient(135deg, #5a3a6a 0%, #2a3a6a 100%)",
      "linear-gradient(135deg, #2a5a4a 0%, #1a3a3a 100%)"
    ];
  }

  function gradientFor(str) {
    var grads = categoryGradients();
    var n = 0;
    str = String(str || "");
    for (var i = 0; i < str.length; i++) n += str.charCodeAt(i);
    return grads[n % grads.length];
  }

  /* картинка/обложка для игры */
  function coverFor(game) {
    if (!game) return "";
    if (game.generated && window.PlayHubCatalog && window.PlayHubCatalog.coverSvg) {
      return window.PlayHubCatalog.coverSvg(game);
    }
    return game.thumbUrl || "";
  }

  function gameHref(game) {
    if (game && game.generated) return "play.html?g=" + encodeURIComponent(game.id);
    return "game.html?id=" + encodeURIComponent(game.id);
  }

  function badgeFor(g) {
    if (g.generated) return '<span class="game-badge badge-gen">Мини-игра</span>';
    if (g.featured) return '<span class="game-badge">Хит</span>';
    if (g.type === "internal") return '<span class="game-badge badge-new">Встроенная</span>';
    return "";
  }

  function formatNum(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }

  function pluralGames(n) {
    var abs = Math.abs(n) % 100;
    var last = abs % 10;
    if (abs > 10 && abs < 20) return "игр";
    if (last > 1 && last < 5) return "игры";
    if (last === 1) return "игра";
    return "игр";
  }

  /* ---------------- Catalog page ---------------- */
  function initCatalog() {
    var grid = document.getElementById("gamesGrid");
    if (!grid) return;

    var searchInput = document.getElementById("searchInput");
    var categoryBar = document.getElementById("categoryBar");
    var resultCount = document.getElementById("resultCount");
    var emptyState = document.getElementById("emptyState");
    var catalogTitle = document.getElementById("catalogTitle");
    var statGames = document.getElementById("statGames");
    var statCats = document.getElementById("statCats");
    var heroFeatured = document.getElementById("heroFeatured");
    var loadMoreBtn = document.getElementById("loadMoreBtn");
    var paginationInfo = document.getElementById("paginationInfo");

    var CAT = window.PlayHubCatalog || null;
    var GEN_COUNT = CAT ? CAT.GEN_COUNT : 0;

    var base = loadGames(); // реальные игры

    /* --- категории и их счётчики --- */
    var catCounts = {};
    var catOrder = [];
    var seenCat = {};

    function addCat(c) {
      c = String(c || "Другое").trim() || "Другое";
      if (!seenCat[c]) { seenCat[c] = 1; catOrder.push(c); }
      return c;
    }

    var genCats = (CAT && CAT.getCategoryCounts) ? CAT.getCategoryCounts() : {};
    var genCatOrder = (CAT && CAT.categories) ? CAT.categories : [];
    for (var gi = 0; gi < genCatOrder.length; gi++) {
      var gc = addCat(genCatOrder[gi]);
      catCounts[gc] = genCats[genCatOrder[gi]] || 0;
    }
    for (var bi = 0; bi < base.length; bi++) {
      var rc = addCat(base[bi].category || "Другое");
      catCounts[rc] = (catCounts[rc] || 0) + 1;
    }

    var totalCount = base.length + GEN_COUNT;

    /* --- состояние списка --- */
    var activeCategory = "all";
    var query = "";
    var shown = 0;
    var totalMatches = 0;
    var currentReal = [];                                  // реальные игры, прошедшие фильтр
    var genList = { full: true, count: GEN_COUNT, indices: null }; // сгенерированные (индексы)

    function renderStats() {
      if (statGames) statGames.textContent = formatNum(totalCount);
      if (statCats) statCats.textContent = String(catOrder.length);
    }

    function renderFeatured() {
      if (!heroFeatured) return;
      var pool = base.filter(function (g) { return g.featured; });
      if (!pool.length) pool = base.slice();
      var pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
      if (!pick) {
        heroFeatured.innerHTML = '<div class="feature-card"><div class="feature-art"><span>🎮</span></div><div class="feature-body"><div class="feature-title">Пока нет игр</div><p class="feature-desc">Добавьте первую игру через админ-панель.</p></div></div>';
        return;
      }
      var artStyle = ' style="background:' + esc(gradientFor(pick.category || pick.title)) + '"';
      var cover = coverFor(pick);
      var artInner = cover
        ? '<img class="game-thumb-img" src="' + esc(cover) + '" alt="" onerror="this.style.display=\'none\'"><span aria-hidden="true">' + esc(pick.thumb || "🎮") + '</span>'
        : '<span aria-hidden="true">' + esc(pick.thumb || "🎮") + '</span>';
      heroFeatured.innerHTML =
        '<a class="feature-card" href="' + esc(gameHref(pick)) + '">' +
          '<div class="feature-art"' + artStyle + '>' +
            '<span class="feature-badge">Рекомендуем</span>' +
            artInner +
          '</div>' +
          '<div class="feature-body">' +
            '<div class="feature-cat">' + esc(pick.category || "Игра") + '</div>' +
            '<div class="feature-title">' + esc(pick.title) + '</div>' +
            '<p class="feature-desc">' + esc(pick.description || "") + '</p>' +
            '<div class="feature-play"><span class="play-dot">▶</span><span>Играть</span></div>' +
          '</div>' +
        '</a>';
    }

    function renderCategories() {
      if (!categoryBar) return;
      var html = '<button class="cat-pill active" data-cat="all" type="button">Все <span class="cat-count">' + formatNum(totalCount) + '</span></button>';
      for (var i = 0; i < catOrder.length; i++) {
        var c = catOrder[i];
        html += '<button class="cat-pill" data-cat="' + esc(c) + '" type="button">' + esc(c) + ' <span class="cat-count">' + formatNum(catCounts[c] || 0) + '</span></button>';
      }
      categoryBar.innerHTML = html;
    }

    function matchReal(g) {
      var catOk = activeCategory === "all" || String(g.category || "Другое").trim() === activeCategory;
      if (!catOk) return false;
      if (!query) return true;
      var hay = (g.title + " " + (g.description || "") + " " + (g.category || "") + " " + (g.tags || []).join(" ")).toLowerCase();
      return hay.indexOf(query) !== -1;
    }

    // Проход по сгенерированным индексам. Возвращает «виртуальный список»:
    // всю последовательность (full) или массив совпавших индексов.
    function computeGenList() {
      if (!CAT) return { full: false, count: 0, indices: [] };
      if (!query && activeCategory === "all") {
        return { full: true, count: GEN_COUNT, indices: null };
      }
      var arr = [];
      for (var i = 0; i < GEN_COUNT; i++) {
        var cat = CAT.categoryAt(i);
        if (activeCategory !== "all" && cat !== activeCategory) continue;
        if (query) {
          var t = CAT.titleAt(i).toLowerCase();
          if (t.indexOf(query) === -1 && cat.toLowerCase().indexOf(query) === -1) continue;
        }
        arr.push(i);
      }
      return { full: false, count: arr.length, indices: arr };
    }

    // игра по позиции в текущем списке (0..totalMatches-1)
    function gameAt(pos) {
      if (pos < currentReal.length) return currentReal[pos];
      var k = pos - currentReal.length;
      var idx = genList.full ? k : genList.indices[k];
      return CAT.buildOne(idx);
    }

    function cardHtml(g) {
      var artStyle = ' style="background:' + esc(gradientFor(g.category || g.title)) + '"';
      var cover = coverFor(g);
      var thumbInner = cover
        ? '<img class="game-thumb-img" src="' + esc(cover) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"><span aria-hidden="true">' + esc(g.thumb || "🎮") + '</span>'
        : '<span aria-hidden="true">' + esc(g.thumb || "🎮") + '</span>';
      return '<a class="game-card" href="' + esc(gameHref(g)) + '" data-id="' + esc(g.id) + '">' +
          '<div class="game-thumb"' + artStyle + '>' +
            badgeFor(g) +
            thumbInner +
            '<div class="game-play-overlay"><span class="play-btn">▶</span></div>' +
          '</div>' +
          '<div class="game-body">' +
            '<div class="game-cat">' + esc(g.category || "Игра") + '</div>' +
            '<div class="game-title">' + esc(g.title) + '</div>' +
            '<div class="game-desc">' + esc(g.description || "") + '</div>' +
          '</div>' +
        '</a>';
    }

    function updatePager() {
      if (paginationInfo) {
        paginationInfo.textContent = "Показано " + formatNum(shown) + " из " + formatNum(totalMatches);
      }
      if (loadMoreBtn) {
        loadMoreBtn.style.display = (shown < totalMatches) ? "" : "none";
      }
    }

    function appendNext() {
      var end = Math.min(shown + PAGE_SIZE, totalMatches);
      var html = "";
      for (var p = shown; p < end; p++) html += cardHtml(gameAt(p));
      shown = end;
      if (html) grid.insertAdjacentHTML("beforeend", html);
      updatePager();
    }

    function renderInitial() {
      grid.innerHTML = "";
      shown = 0;
      if (!totalMatches) {
        if (emptyState) emptyState.hidden = false;
        if (loadMoreBtn) loadMoreBtn.style.display = "none";
        if (paginationInfo) paginationInfo.textContent = "";
        return;
      }
      if (emptyState) emptyState.hidden = true;
      appendNext();
    }

    function computeAndRender() {
      currentReal = [];
      for (var i = 0; i < base.length; i++) {
        if (matchReal(base[i])) currentReal.push(base[i]);
      }
      genList = computeGenList();
      totalMatches = currentReal.length + genList.count;

      if (catalogTitle) {
        if (query) catalogTitle.textContent = "Результаты поиска";
        else if (activeCategory === "all") catalogTitle.textContent = "Все игры";
        else catalogTitle.textContent = activeCategory;
      }
      if (resultCount) resultCount.textContent = formatNum(totalMatches) + " " + pluralGames(totalMatches);

      renderInitial();
    }

    function setActiveCategory(cat) {
      activeCategory = cat;
      var pills = categoryBar ? categoryBar.querySelectorAll(".cat-pill") : [];
      for (var i = 0; i < pills.length; i++) {
        pills[i].classList.toggle("active", pills[i].getAttribute("data-cat") === cat);
      }
      computeAndRender();
    }

    if (categoryBar) {
      categoryBar.addEventListener("click", function (e) {
        var btn = e.target.closest(".cat-pill");
        if (!btn) return;
        setActiveCategory(btn.getAttribute("data-cat") || "all");
      });
    }

    var searchTimer = null;
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        var q = (searchInput.value || "").toLowerCase().trim();
        if (searchTimer) clearTimeout(searchTimer);
        // подсказка, что идёт проход по миллиону
        if (resultCount) resultCount.textContent = "Ищу…";
        searchTimer = setTimeout(function () {
          query = q;
          computeAndRender();
        }, 300);
      });
      searchInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          var catalog = document.getElementById("catalog");
          if (catalog) catalog.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", appendNext);
    }

    renderStats();
    renderFeatured();
    renderCategories();
    computeAndRender();
  }

  /* ---------------- Game page (реальные игры) ---------------- */
  function initGamePage() {
    var frame = document.getElementById("gameFrame");
    if (!frame) return;

    var params = new URLSearchParams(window.location.search);
    var id = params.get("id");

    // сгенерированную игру сразу отправляем в её движок
    if (id && String(id).indexOf("gen-") === 0) {
      window.location.replace("play.html?g=" + encodeURIComponent(id));
      return;
    }

    var game = id ? getGameById(id) : null;

    var titleEl = document.getElementById("gameTitle");
    var descEl = document.getElementById("gameDesc");
    var catEl = document.getElementById("gameCat");
    var iconEl = document.getElementById("gameIcon");
    var crumbsEl = document.getElementById("gameCrumbsTitle");
    var sourceEl = document.getElementById("gameSource");
    var tagsEl = document.getElementById("gameTags");
    var openNewEl = document.getElementById("openNewTab");
    var fsBtn = document.getElementById("fullscreenBtn");
    var emptyEl = document.getElementById("playerEmpty");
    var frameWrap = document.getElementById("playerFrameWrap");
    var aboutName = document.getElementById("aboutName");

    if (!game) {
      if (titleEl) titleEl.textContent = "Игра не найдена";
      if (crumbsEl) crumbsEl.textContent = "Не найдено";
      if (descEl) descEl.textContent = "Такой игры нет в каталоге.";
      if (emptyEl) emptyEl.style.display = "flex";
      if (frame) frame.style.display = "none";
      if (openNewEl) openNewEl.style.display = "none";
      if (fsBtn) fsBtn.style.display = "none";
      document.title = "Игра не найдена — PlayHub";
      return;
    }

    document.title = game.title + " — играть на PlayHub";
    if (titleEl) titleEl.textContent = game.title;
    if (crumbsEl) crumbsEl.textContent = game.title;
    if (descEl) descEl.textContent = game.description || "Описание отсутствует.";
    if (catEl) catEl.textContent = game.category || "Игра";
    if (iconEl) iconEl.textContent = game.thumb || "🎮";
    if (aboutName) aboutName.textContent = game.title;
    if (sourceEl) sourceEl.textContent = game.source || (game.type === "internal" ? "Встроенная игра PlayHub." : "Внешняя игра по ссылке.");

    if (tagsEl) {
      var tags = (game.tags && game.tags.length ? game.tags : [game.category || "игра"]);
      tagsEl.innerHTML = tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join("");
    }

    var url = safeUrl(normalizeUrl(game.url));
    if (url) {
      frame.src = url;
      frame.title = game.title;
      if (openNewEl) { openNewEl.href = url; openNewEl.style.display = ""; }
      if (emptyEl) emptyEl.style.display = "none";
    } else {
      if (emptyEl) emptyEl.style.display = "flex";
      frame.style.display = "none";
      if (openNewEl) openNewEl.style.display = "none";
    }

    if (fsBtn && frameWrap) {
      fsBtn.addEventListener("click", function () {
        var el = frameWrap;
        if (!document.fullscreenElement) {
          if (el.requestFullscreen) el.requestFullscreen();
        } else {
          if (document.exitFullscreen) document.exitFullscreen();
        }
      });
    }
  }

  /* ---------------- Shared expose ---------------- */
  window.PlayHub = {
    STORAGE_KEY: STORAGE_KEY,
    loadGames: loadGames,
    saveGames: saveGames,
    getCatalog: getCatalog,
    getCatalogCount: getCatalogCount,
    invalidateCatalog: invalidateCatalog,
    getGameById: getGameById,
    esc: esc,
    uid: uid,
    normalizeUrl: normalizeUrl,
    safeUrl: safeUrl,
    gradientFor: gradientFor,
    coverFor: coverFor,
    gameHref: gameHref
  };

  document.addEventListener("DOMContentLoaded", function () {
    initCatalog();
    initGamePage();
  });
})();
