/* PlayHub — админ-панель (локальная демо, без сервера) */
(function () {
  "use strict";

  var AUTH_KEY = "playhub_admin_auth_v1";
  var ADMIN_USER = "admin";
  var ADMIN_PASS = "playhub123"; // демо-пароль, локальная проверка, НЕ настоящая безопасность

  var pendingFileDataUrl = null;
  var pendingFileName = "";

  function $(id) { return document.getElementById(id); }
  function esc(s) { return window.PlayHub ? window.PlayHub.esc(s) : String(s || ""); }

  function isAuthed() {
    try { return localStorage.getItem(AUTH_KEY) === "1"; } catch (e) { return false; }
  }
  function setAuthed(v) {
    try {
      if (v) localStorage.setItem(AUTH_KEY, "1");
      else localStorage.removeItem(AUTH_KEY);
    } catch (e) {}
  }

  function showMsg(el, text, ok) {
    if (!el) return;
    el.textContent = text;
    el.className = "form-msg " + (ok ? "ok" : "err");
  }
  function clearMsg(el) {
    if (!el) return;
    el.textContent = "";
    el.className = "form-msg";
  }

  function renderAuth() {
    var authed = isAuthed();
    $("loginView").style.display = authed ? "none" : "";
    $("adminApp").style.display = authed ? "" : "none";
    $("logoutBtn").style.display = authed ? "" : "none";
    $("adminUserBadge").style.display = authed ? "" : "none";
    if (authed) {
      $("adminUserBadge").textContent = "admin";
      renderGamesList();
    }
  }

  function loadGames() { return window.PlayHub.loadGames(); }
  function saveGames(games) { return window.PlayHub.saveGames(games); }

  function renderGamesList() {
    var list = $("adminGamesList");
    var games = loadGames();
    if (!games.length) {
      list.innerHTML = '<div class="admin-empty">Каталог пуст. Добавьте первую игру.</div>';
      return;
    }
    var html = "";
    for (var i = 0; i < games.length; i++) {
      var g = games[i];
      var meta = (g.category || "Без категории") + " · " + (g.type === "internal" ? "встроенная" : "внешняя ссылка");
      html +=
        '<div class="admin-item">' +
          '<div class="admin-item-icon">' + esc(g.thumb || "🎮") + '</div>' +
          '<div class="admin-item-body">' +
            '<div class="admin-item-title">' + esc(g.title) + '</div>' +
            '<div class="admin-item-meta">' + esc(meta) + '</div>' +
          '</div>' +
          '<div class="admin-item-actions">' +
            '<button class="icon-btn" type="button" data-action="edit" data-id="' + esc(g.id) + '" title="Редактировать">✎</button>' +
            '<button class="icon-btn danger" type="button" data-action="delete" data-id="' + esc(g.id) + '" title="Удалить">✕</button>' +
          '</div>' +
        '</div>';
    }
    list.innerHTML = html;
  }

  function resetForm() {
    $("gameForm").reset();
    $("gameId").value = "";
    $("formTitle").textContent = "Добавить игру";
    $("saveGameBtn").textContent = "Сохранить игру";
    pendingFileDataUrl = null;
    pendingFileName = "";
    clearMsg($("formMsg"));
  }

  function fillForm(game) {
    $("gameId").value = game.id;
    $("gameTitleInput").value = game.title || "";
    $("gameCategory").value = game.category || "";
    $("gameThumb").value = game.thumb || "";
    $("gameDesc").value = game.description || "";
    $("gameUrl").value = (game.url && String(game.url).indexOf("data:") === 0) ? "" : (game.url || "");
    $("gameTags").value = (game.tags || []).join(", ");
    $("gameThumbUrl").value = game.thumbUrl || "";
    $("gameFeatured").checked = !!game.featured;
    $("formTitle").textContent = "Редактировать игру";
    $("saveGameBtn").textContent = "Обновить игру";
    pendingFileDataUrl = (game.url && String(game.url).indexOf("data:") === 0) ? game.url : null;
    pendingFileName = pendingFileDataUrl ? "(файл уже загружен)" : "";
    if (pendingFileDataUrl) {
      showMsg($("formMsg"), "У этой игры загружен HTML-файл (data URL). Можно оставить как есть или выбрать новый файл/ссылку.", true);
    } else {
      clearMsg($("formMsg"));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(new Error("Не удалось прочитать файл.")); };
      reader.readAsDataURL(file);
    });
  }

  function getFormGame(existing) {
    var title = $("gameTitleInput").value.trim();
    var category = $("gameCategory").value.trim();
    var thumb = $("gameThumb").value.trim() || "🎮";
    var description = $("gameDesc").value.trim();
    var urlInput = $("gameUrl").value.trim();
    var tagsRaw = $("gameTags").value.trim();
    var thumbUrl = $("gameThumbUrl").value.trim();
    var featured = $("gameFeatured").checked;

    if (!title) return { error: "Введите название игры." };
    if (!category) return { error: "Введите категорию." };

    var url = "";
    var type = "external";
    if (pendingFileDataUrl) {
      url = pendingFileDataUrl;
      type = "internal";
    } else if (urlInput) {
      url = window.PlayHub.normalizeUrl(urlInput);
      type = /^https?:/i.test(url) ? "external" : "internal";
    } else if (existing && existing.url) {
      url = existing.url;
      type = existing.type || (/^https?:/i.test(url) ? "external" : "internal");
    } else {
      return { error: "Укажите ссылку на игру или загрузите HTML-файл." };
    }

    var tags = [];
    if (tagsRaw) {
      tagsRaw.split(",").forEach(function (t) {
        t = t.trim();
        if (t) tags.push(t);
      });
    }

    return {
      game: {
        id: (existing && existing.id) || window.PlayHub.uid(),
        title: title,
        description: description,
        category: category,
        tags: tags,
        thumb: thumb,
        thumbUrl: thumbUrl,
        url: url,
        type: type,
        featured: featured,
        source: (existing && existing.source) || (type === "internal" ? "Добавлено через админ-панель (локально)" : "Внешняя ссылка (добавлено через админ-панель)")
      }
    };
  }

  function onSave(e) {
    e.preventDefault();
    clearMsg($("formMsg"));

    var id = $("gameId").value.trim();
    var games = loadGames();
    var existing = null;
    if (id) {
      for (var i = 0; i < games.length; i++) if (String(games[i].id) === id) { existing = games[i]; break; }
    }

    var result = getFormGame(existing);
    if (result.error) { showMsg($("formMsg"), result.error, false); return; }

    var game = result.game;
    // preserve data-url type/source sanity
    if (String(game.url).indexOf("data:") === 0) {
      game.type = "internal";
      if (!existing) game.source = "Загруженный HTML-файл (локально в браузере)";
    }

    if (existing) {
      for (var j = 0; j < games.length; j++) {
        if (String(games[j].id) === id) { games[j] = game; break; }
      }
      if (!saveGames(games)) {
        showMsg($("formMsg"), "Не удалось сохранить: в localStorage не хватает места. Удалите крупные загруженные файлы или используйте ссылку.", false);
        return;
      }
      showMsg($("formMsg"), "Игра обновлена.", true);
    } else {
      games.unshift(game);
      if (!saveGames(games)) {
        showMsg($("formMsg"), "Не удалось сохранить: в localStorage не хватает места. Удалите крупные загруженные файлы или используйте ссылку.", false);
        return;
      }
      showMsg($("formMsg"), "Игра добавлена в каталог.", true);
    }

    renderGamesList();
    var keepId = game.id;
    resetForm();
    // show success after reset
    showMsg($("formMsg"), "Сохранено. Откройте каталог, чтобы увидеть игру.", true);
  }

  function onListClick(e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    var id = btn.getAttribute("data-id");
    var games = loadGames();
    var game = null;
    for (var i = 0; i < games.length; i++) if (String(games[i].id) === String(id)) { game = games[i]; break; }
    if (!game) return;

    if (action === "edit") {
      fillForm(game);
      return;
    }
    if (action === "delete") {
      if (!confirm("Удалить игру \"" + game.title + "\" из каталога этого браузера?")) return;
      var next = games.filter(function (g) { return String(g.id) !== String(id); });
      saveGames(next);
      if ($("gameId").value === String(id)) resetForm();
      renderGamesList();
      showMsg($("ioMsg"), "Игра удалена.", true);
    }
  }

  function exportCatalog() {
    var games = loadGames();
    var blob = new Blob([JSON.stringify(games, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "playhub-catalog.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    showMsg($("ioMsg"), "Каталог экспортирован в JSON.", true);
  }

  function importCatalog(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""));
        if (!Array.isArray(parsed)) throw new Error("Ожидался JSON-массив игр.");
        // basic sanitize
        var clean = parsed.filter(function (g) { return g && typeof g === "object" && g.title && g.url; }).map(function (g) {
          var url = window.PlayHub.safeUrl(String(g.url));
          return {
            id: String(g.id || window.PlayHub.uid()),
            title: String(g.title).slice(0, 120),
            description: String(g.description || "").slice(0, 500),
            category: String(g.category || "Другое").slice(0, 40),
            tags: Array.isArray(g.tags) ? g.tags.map(function (t) { return String(t).slice(0, 30); }).slice(0, 12) : [],
            thumb: String(g.thumb || "🎮").slice(0, 8),
            thumbUrl: String(g.thumbUrl || ""),
            url: url,
            type: /^https?:/i.test(url) ? "external" : "internal",
            featured: !!g.featured,
            source: String(g.source || "Импортировано из JSON")
          };
        }).filter(function (g) { return !!g.url; });
        if (!clean.length) throw new Error("В файле не найдено подходящих игр.");
        if (!saveGames(clean)) throw new Error("Не хватает места в localStorage для импорта.");
        renderGamesList();
        showMsg($("ioMsg"), "Импортировано игр: " + clean.length + ".", true);
      } catch (err) {
        showMsg($("ioMsg"), "Ошибка импорта: " + (err && err.message ? err.message : "неверный файл"), false);
      }
    };
    reader.readAsText(file);
  }

  function resetCatalog() {
    if (!confirm("Сбросить каталог к начальному набору игр? Добавленные вами игры в этом браузере будут заменены.")) return;
    try { localStorage.removeItem(window.PlayHub.STORAGE_KEY); } catch (e) {}
    renderGamesList();
    resetForm();
    showMsg($("ioMsg"), "Каталог сброшен к начальному набору.", true);
  }

  function bind() {
    $("loginForm").addEventListener("submit", function (e) {
      e.preventDefault();
      clearMsg($("loginMsg"));
      var name = $("loginName").value.trim();
      var pass = $("loginPass").value;
      if (name === ADMIN_USER && pass === ADMIN_PASS) {
        setAuthed(true);
        $("loginForm").reset();
        renderAuth();
      } else {
        showMsg($("loginMsg"), "Неверный логин или пароль.", false);
      }
    });

    $("logoutBtn").addEventListener("click", function () {
      setAuthed(false);
      renderAuth();
    });

    $("gameForm").addEventListener("submit", onSave);
    $("resetFormBtn").addEventListener("click", resetForm);
    $("adminGamesList").addEventListener("click", onListClick);

    $("gameFile").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      clearMsg($("formMsg"));
      if (!file) { pendingFileDataUrl = null; pendingFileName = ""; return; }
      if (file.size > 2.5 * 1024 * 1024) {
        showMsg($("formMsg"), "Файл слишком большой для сохранения в localStorage (лимит около 2.5 МБ). Залейте файл в папку games/ и укажите ссылку.", false);
        $("gameFile").value = "";
        return;
      }
      readFileAsDataUrl(file).then(function (dataUrl) {
        pendingFileDataUrl = dataUrl;
        pendingFileName = file.name;
        showMsg($("formMsg"), "Файл загружен: " + file.name + ". Нажмите «Сохранить игру».", true);
      }).catch(function (err) {
        showMsg($("formMsg"), err.message || "Ошибка чтения файла.", false);
      });
    });

    // if user types URL, clear pending file data (explicit choice)
    $("gameUrl").addEventListener("input", function () {
      if ($("gameUrl").value.trim()) {
        pendingFileDataUrl = null;
        $("gameFile").value = "";
      }
    });

    $("exportBtn").addEventListener("click", exportCatalog);
    $("importFile").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      importCatalog(f);
      e.target.value = "";
    });
    $("resetCatalogBtn").addEventListener("click", resetCatalog);
  }

  document.addEventListener("DOMContentLoaded", function () {
    bind();
    renderAuth();
  });
})();
