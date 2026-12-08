/* PlayHub — каталог (главная + страница игры) */
(function () {
  "use strict";

  var STORAGE_KEY = "playhub_games_v1";

  function loadGames() {
    var raw;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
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

  function safeUrl(url) {
    url = String(url || "").trim();
    if (!url) return "";
    if (/^https?:\/\//i.test(url)) return url;
    if (/^data:text\/html/i.test(url)) return url;
    if (url.indexOf("//") === 0) return "";
    if (/^[a-z0-9_\-\.\/]+\.html?(\?[^<>"']*)?$/i.test(url)) return url;
    return "";
  }

  function getGameById(id) {
    var games = loadGames();
    for (var i = 0; i < games.length; i++) {
      if (String(games[i].id) === String(id)) return games[i];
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
    // allow local relative paths (games/..., ./...) and http(s) and data:
    if (/^(https?:|data:|blob:)/i.test(url)) return url;
    if (/^[a-zA-Z0-9_\-\/\.]+\.html?(\?.*)?$/i.test(url)) return url;
    if (/^games\//i.test(url)) return url;
    // if user typed domain without protocol
    if (/^[a-z0-9][a-z0-9\-\.]+\.[a-z]{2,}(\/.*)?$/i.test(url)) return "https://" + url;
    return url;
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

  function gameHref(game) {
    return "game.html?id=" + encodeURIComponent(game.id);
  }

  function thumbHtml(game, extraClass) {
    var cls = extraClass || "game-thumb";
    var style = ' style="background:' + esc(gradientFor(game.category || game.title)) + '"';
    if (game.thumbUrl) {
      return '<div class="' + cls + '"' + style + '><img class="game-thumb-img" src="' + esc(game.thumbUrl) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"><span aria-hidden="true">' + esc(game.thumb || "🎮") + '</span></div>';
    }
    return '<div class="' + cls + '"' + style + '><span aria-hidden="true">' + esc(game.thumb || "🎮") + '</span></div>';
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

    var games = loadGames();
    var activeCategory = "all";
    var query = "";

    function uniqueCategories() {
      var seen = {};
      var cats = [];
      for (var i = 0; i < games.length; i++) {
        var c = String(games[i].category || "Другое").trim();
        if (!seen[c]) { seen[c] = true; cats.push(c); }
      }
      return cats;
    }

    function renderStats() {
      if (statGames) statGames.textContent = String(games.length);
      if (statCats) statCats.textContent = String(uniqueCategories().length);
    }

    function renderFeatured() {
      if (!heroFeatured) return;
      var pool = games.filter(function (g) { return g.featured; });
      var pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : games[0];
      if (!pick) {
        heroFeatured.innerHTML = '<div class="feature-card"><div class="feature-art"><span>🎮</span></div><div class="feature-body"><div class="feature-title">Пока нет игр</div><p class="feature-desc">Добавьте первую игру через админ-панель.</p></div></div>';
        return;
      }
      var artStyle = ' style="background:' + esc(gradientFor(pick.category || pick.title)) + '"';
      var artInner = pick.thumbUrl
        ? '<img class="game-thumb-img" src="' + esc(pick.thumbUrl) + '" alt="" onerror="this.style.display=\'none\'"><span aria-hidden="true">' + esc(pick.thumb || "🎮") + '</span>'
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
      var cats = uniqueCategories();
      var html = '<button class="cat-pill active" data-cat="all" type="button">Все <span class="cat-count">' + games.length + '</span></button>';
      for (var i = 0; i < cats.length; i++) {
        var c = cats[i];
        var count = 0;
        for (var j = 0; j < games.length; j++) if (String(games[j].category || "Другое").trim() === c) count++;
        html += '<button class="cat-pill" data-cat="' + esc(c) + '" type="button">' + esc(c) + ' <span class="cat-count">' + count + '</span></button>';
      }
      categoryBar.innerHTML = html;
    }

    function matches(game) {
      var q = query.toLowerCase().trim();
      var catOk = activeCategory === "all" || String(game.category || "Другое").trim() === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      var hay = (game.title + " " + (game.description || "") + " " + (game.category || "") + " " + (game.tags || []).join(" ")).toLowerCase();
      return hay.indexOf(q) !== -1;
    }

    function renderGames() {
      var list = [];
      for (var i = 0; i < games.length; i++) if (matches(games[i])) list.push(games[i]);

      if (catalogTitle) {
        if (query.trim()) catalogTitle.textContent = "Результаты поиска";
        else if (activeCategory === "all") catalogTitle.textContent = "Все игры";
        else catalogTitle.textContent = activeCategory;
      }
      if (resultCount) resultCount.textContent = list.length + " " + pluralGames(list.length);

      if (!list.length) {
        grid.innerHTML = "";
        if (emptyState) emptyState.hidden = false;
        return;
      }
      if (emptyState) emptyState.hidden = true;

      var html = "";
      for (var k = 0; k < list.length; k++) {
        var g = list[k];
        var badge = g.featured ? '<span class="game-badge">Хит</span>' : (g.type === "internal" ? '<span class="game-badge badge-new">Встроенная</span>' : '');
        var artStyle = ' style="background:' + esc(gradientFor(g.category || g.title)) + '"';
        var thumbInner = g.thumbUrl
          ? '<img class="game-thumb-img" src="' + esc(g.thumbUrl) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"><span aria-hidden="true">' + esc(g.thumb || "🎮") + '</span>'
          : '<span aria-hidden="true">' + esc(g.thumb || "🎮") + '</span>';
        html +=
          '<a class="game-card" href="' + esc(gameHref(g)) + '" data-id="' + esc(g.id) + '">' +
            '<div class="game-thumb"' + artStyle + '>' +
              badge +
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
      grid.innerHTML = html;
    }

    function pluralGames(n) {
      var abs = Math.abs(n) % 100;
      var last = abs % 10;
      if (abs > 10 && abs < 20) return "игр";
      if (last > 1 && last < 5) return "игры";
      if (last === 1) return "игра";
      return "игр";
    }

    function setActiveCategory(cat) {
      activeCategory = cat;
      var pills = categoryBar ? categoryBar.querySelectorAll(".cat-pill") : [];
      for (var i = 0; i < pills.length; i++) {
        pills[i].classList.toggle("active", pills[i].getAttribute("data-cat") === cat);
      }
      renderGames();
    }

    if (categoryBar) {
      categoryBar.addEventListener("click", function (e) {
        var btn = e.target.closest(".cat-pill");
        if (!btn) return;
        setActiveCategory(btn.getAttribute("data-cat") || "all");
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        query = searchInput.value || "";
        renderGames();
      });
      // allow Enter to jump to catalog
      searchInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          var catalog = document.getElementById("catalog");
          if (catalog) catalog.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    renderStats();
    renderFeatured();
    renderCategories();
    renderGames();
  }

  /* ---------------- Game page ---------------- */
  function initGamePage() {
    var frame = document.getElementById("gameFrame");
    if (!frame) return; // not on game page

    var params = new URLSearchParams(window.location.search);
    var id = params.get("id");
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
      if (descEl) descEl.textContent = "Такой игры нет в каталоге. Возможно, она была удалена из локального каталога этого браузера.";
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
      if (emptyEl) emptyStateShow(emptyEl);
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

  function emptyStateShow(el) { el.style.display = "flex"; }

  /* ---------------- Shared expose (for admin) ---------------- */
  window.PlayHub = {
    STORAGE_KEY: STORAGE_KEY,
    loadGames: loadGames,
    saveGames: saveGames,
    getGameById: getGameById,
    esc: esc,
    uid: uid,
    normalizeUrl: normalizeUrl,
    safeUrl: safeUrl,
    gradientFor: gradientFor
  };

  document.addEventListener("DOMContentLoaded", function () {
    initCatalog();
    initGamePage();
  });
})();
