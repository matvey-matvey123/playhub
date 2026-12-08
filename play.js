/* PlayHub — движок сгенерированных мини-игр (play.html)
   Режимы: tap, quiz, memory, reaction, sequence.
   Параметры берутся из game.seed / game.difficulty / game.mode. */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function setText(id, t) { var e = $(id); if (e) e.textContent = t || ""; }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rand(rng, min, max) { return min + Math.floor(rng() * (max - min + 1)); }
  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor((rng ? rng() : Math.random()) * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function makeCtx(stage, statusEl, statsEl) {
    var timers = [];
    function setStatus(t) { if (statusEl) statusEl.textContent = t; }
    function setStat(t) { if (statsEl) statsEl.textContent = t; }
    function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
    function every(fn, ms) { var t = setInterval(fn, ms); timers.push(t); return t; }
    function clearAll() {
      for (var i = 0; i < timers.length; i++) { clearTimeout(timers[i]); clearInterval(timers[i]); }
      timers.length = 0;
    }
    stage._cleanup = clearAll;
    return { stage: stage, setStatus: setStatus, setStat: setStat, later: later, every: every, clearAll: clearAll };
  }

  /* ---------------- modes ---------------- */

  var MODES = {};

  MODES.tap = function (ctx, game) {
    var rng = mulberry32((game.seed || 0) + 7);
    var diff = game.difficulty || rand(rng, 1, 3);
    var total = 10 + diff * 5;
    var done = 0, startT = 0, started = false;

    var area = el("div", "tap-area");
    var tg = el("button", "tap-target", "🎯");
    tg.type = "button";
    tg.setAttribute("aria-label", "Мишень");
    area.appendChild(tg);
    ctx.stage.appendChild(area);

    function place() {
      var w = area.clientWidth || 360, h = area.clientHeight || 360, size = 56;
      tg.style.left = Math.round(Math.random() * Math.max(0, w - size)) + "px";
      tg.style.top = Math.round(Math.random() * Math.max(0, h - size)) + "px";
    }

    tg.addEventListener("click", function () {
      if (!started) { started = true; startT = performance.now(); }
      done++;
      if (done >= total) {
        var ms = Math.round(performance.now() - startT);
        tg.style.display = "none";
        ctx.setStatus("Готово! " + total + " попаданий за " + (ms / 1000).toFixed(2) + " с.");
        ctx.setStat((ms / 1000).toFixed(2) + " с");
      } else {
        ctx.setStat(done + " / " + total);
        place();
      }
    });

    ctx.setStatus("Нажимай по мишени как можно быстрее");
    ctx.setStat("0 / " + total);
    requestAnimationFrame(place);
  };

  MODES.quiz = function (ctx, game) {
    var rng = mulberry32((game.seed || 0) + 13);
    var diff = game.difficulty || rand(rng, 1, 3);
    var total = 6 + diff * 2;
    var idx = 0, correct = 0, ans = 0;

    var box = el("div", "quiz-box");
    var q = el("div", "quiz-q", "");
    var inp = el("input", "quiz-input");
    inp.type = "number"; inp.inputMode = "numeric"; inp.placeholder = "Ответ";
    var btn = el("button", "btn btn-primary", "Ответить"); btn.type = "button";
    var row = el("div", "quiz-row");
    row.appendChild(inp); row.appendChild(btn);
    box.appendChild(q); box.appendChild(row);
    ctx.stage.appendChild(box);

    function nextQ() {
      if (idx >= total) { end(); return; }
      var a = rand(rng, 2, 9 * diff + 5);
      var b = rand(rng, 2, 9 * diff + 5);
      var ops = ["+", "-", "×"];
      var op = ops[Math.floor(rng() * ops.length)];
      if (op === "-" && b > a) { var t = a; a = b; b = t; }
      if (op === "×") { a = rand(rng, 2, 4 * diff + 3); b = rand(rng, 2, 4 * diff + 3); }
      ans = op === "+" ? a + b : op === "-" ? a - b : a * b;
      q.textContent = a + " " + op + " " + b + " = ?";
      ctx.setStat("Вопрос " + (idx + 1) + " / " + total + " · верно " + correct);
      inp.value = "";
      try { inp.focus(); } catch (e) {}
    }

    function submit() {
      var v = parseFloat(inp.value);
      if (isNaN(v)) { inp.focus(); return; }
      idx++;
      if (v === ans) correct++;
      nextQ();
    }

    function end() {
      q.textContent = "Результат: " + correct + " из " + total;
      row.style.display = "none";
      ctx.setStatus(correct === total ? "Идеально! Все верно." : (correct >= total * 0.6 ? "Хороший результат!" : "Попробуй ещё раз."));
      ctx.setStat(correct + " / " + total);
    }

    btn.addEventListener("click", submit);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submit(); } });

    ctx.setStatus("Реши примеры и нажимай «Ответить»");
    nextQ();
  };

  MODES.memory = function (ctx, game) {
    var rng = mulberry32((game.seed || 0) + 21);
    var pairs = 5 + Math.floor(rng() * 3); // 5..7
    var icons = ["🍎", "🚀", "⚽", "🎧", "🐱", "🌟", "🎲", "🎈", "🔮", "🦄", "🍕", "🎸", "🐙", "🔥", "💎"];
    var chosen = shuffle(icons.slice(), rng).slice(0, pairs);
    var state = shuffle(chosen.concat(chosen), rng).map(function (icon) { return { icon: icon, matched: false }; });
    var open = [], matched = 0, moves = 0, lock = false;

    var grid = el("div", "mem-grid");
    ctx.stage.appendChild(grid);

    function render() {
      grid.innerHTML = "";
      state.forEach(function (s, idx) {
        var c = el("button", "mem-card");
        c.type = "button";
        var shown = s.matched || open.indexOf(idx) !== -1;
        if (s.matched) c.classList.add("matched");
        if (shown) c.classList.add("flipped");
        c.innerHTML = shown ? '<span class="mem-face">' + s.icon + "</span>" : '<span class="mem-face mem-back">?</span>';
        c.addEventListener("click", function () { flip(idx); });
        grid.appendChild(c);
      });
    }

    function flip(idx) {
      if (lock) return;
      var s = state[idx];
      if (s.matched || open.indexOf(idx) !== -1) return;
      open.push(idx);
      if (open.length === 2) {
        moves++;
        var a = open[0], b = open[1];
        render();
        if (state[a].icon === state[b].icon) {
          state[a].matched = true; state[b].matched = true; matched++; open = []; render();
          ctx.setStat("Пары: " + matched + " / " + pairs + " · ходы " + moves);
          if (matched === pairs) ctx.setStatus("Готово! Все пары найдены за " + moves + " ходов.");
        } else {
          lock = true;
          ctx.later(function () { open = []; lock = false; render(); }, 650);
        }
      } else {
        render();
        ctx.setStat("Пары: " + matched + " / " + pairs + " · ходы " + moves);
      }
    }

    ctx.setStatus("Найди все пары");
    ctx.setStat("Пары: 0 / " + pairs + " · ходы 0");
    render();
  };

  MODES.reaction = function (ctx, game) {
    var rng = mulberry32((game.seed || 0) + 33);
    var rounds = 3, i = 0, times = [];
    var phase = "idle", startT = 0;

    var pad = el("button", "react-pad idle", '<span class="react-big">Нажми, чтобы начать</span>');
    pad.type = "button";
    ctx.stage.appendChild(pad);

    function schedule() {
      phase = "wait";
      pad.className = "react-pad wait";
      pad.innerHTML = '<span class="react-big">Жди зелёный…</span>';
      ctx.later(function () {
        phase = "go"; startT = performance.now();
        pad.className = "react-pad go";
        pad.innerHTML = '<span class="react-big">ЖМИ!</span>';
      }, 900 + Math.floor(rng() * 1800));
    }

    pad.addEventListener("click", function () {
      if (phase === "idle" || phase === "done") {
        if (phase === "done") { i = 0; times = []; }
        schedule();
        return;
      }
      if (phase === "wait") {
        phase = "idle";
        pad.className = "react-pad too";
        pad.innerHTML = '<span class="react-big">Рано! Нажми ещё</span>';
        return;
      }
      if (phase === "go") {
        var ms = Math.round(performance.now() - startT);
        times.push(ms); i++;
        ctx.setStat("Попытка " + i + " / " + rounds + " · " + ms + " мс");
        if (i >= rounds) {
          phase = "done";
          var best = Math.min.apply(null, times);
          var avg = Math.round(times.reduce(function (s, x) { return s + x; }, 0) / times.length);
          pad.className = "react-pad done";
          pad.innerHTML = '<span class="react-big">' + best + ' мс</span><span class="react-sub">лучший · среднее ' + avg + ' мс · нажми ещё</span>';
          ctx.setStatus("Готово! Нажми, чтобы сыграть ещё раз.");
        } else {
          phase = "idle";
          pad.className = "react-pad idle";
          pad.innerHTML = '<span class="react-big">' + ms + ' мс</span><span class="react-sub">нажми для след. попытки</span>';
        }
      }
    });

    ctx.setStatus("Нажми, когда экран станет зелёным");
    ctx.setStat("Попытка 0 / " + rounds);
  };

  MODES.sequence = function (ctx, game) {
    var rng = mulberry32((game.seed || 0) + 41);
    var colors = ["🔴", "🟢", "🔵", "🟡"];
    var seq = [], level = 0, userIdx = 0, playing = false;

    var grid = el("div", "seq-grid");
    var btns = [];
    colors.forEach(function (col, idx) {
      var b = el("button", "seq-btn seq-" + idx, col);
      b.type = "button";
      b.setAttribute("aria-label", "Кнопка " + (idx + 1));
      b.addEventListener("click", function () { onPress(idx); });
      grid.appendChild(b); btns.push(b);
    });
    ctx.stage.appendChild(grid);

    function flash(idx) {
      var b = btns[idx];
      b.classList.add("lit");
      ctx.later(function () { b.classList.remove("lit"); }, 350);
    }

    function playSeq() {
      playing = true;
      ctx.setStatus("Смотри последовательность…");
      var k = 0;
      var iv = ctx.every(function () {
        if (k >= seq.length) {
          clearInterval(iv);
          playing = false;
          ctx.setStatus("Теперь повтори!");
          return;
        }
        flash(seq[k]); k++;
      }, 650);
    }

    function nextRound() {
      level++; userIdx = 0; seq.push(Math.floor(rng() * 4));
      ctx.setStat("Уровень: " + level);
      playSeq();
    }

    function onPress(idx) {
      if (playing) return;
      if (seq[userIdx] === idx) {
        userIdx++;
        if (userIdx >= seq.length) {
          ctx.setStatus("Верно! Следующий уровень…");
          playing = true;
          ctx.later(function () { playing = false; nextRound(); }, 600);
        }
      } else {
        playing = true;
        ctx.setStatus("Ошибка! Ты дошёл до уровня " + level + ". Нажми «Заново».");
        ctx.setStat("Достигнут уровень: " + level);
      }
    }

    ctx.setStatus("Смотри и повторяй последовательность");
    ctx.setStat("Уровень: 0");
    ctx.later(function () { nextRound(); }, 500);
  };

  /* ---------------- boot ---------------- */

  function startGame(game) {
    var stage = $("playStage");
    var status = $("playStatus");
    var stats = $("playStats");
    if (stage && stage._cleanup) { try { stage._cleanup(); } catch (e) {} stage._cleanup = null; }
    if (stage) stage.innerHTML = "";
    if (stats) stats.textContent = "—";
    var ctx = makeCtx(stage, status, stats);
    var impl = MODES[game.mode] || MODES.tap;
    impl(ctx, game);
  }

  function notFound() {
    var stage = $("playStage");
    setText("playTitle", "Игра не найдена");
    setText("playCat", "Ошибка");
    setText("playDesc", "Такой мини-игры нет в каталоге. Вернись в каталог и выбери другую.");
    setText("playStatus", "");
    if (stage) stage.innerHTML = '<div class="play-notfound"><p>Игра не найдена.</p><a class="btn btn-primary" href="index.html#catalog">В каталог</a></div>';
    var r = $("playRestart"); if (r) r.style.display = "none";
    var c = $("playCover"); if (c) c.style.display = "none";
  }

  function init() {
    var stage = $("playStage");
    if (!stage) return;
    var params = new URLSearchParams(window.location.search);
    var id = params.get("g");
    var game = (window.PlayHub && window.PlayHub.getGameById) ? window.PlayHub.getGameById(id) : null;
    if (!game || !game.generated) { notFound(); return; }

    document.title = game.title + " — играть на PlayHub";
    setText("playTitle", game.title);
    setText("playCrumbs", game.title);
    setText("playCat", game.category || "Мини-игра");
    setText("playDesc", game.description || "");

    var cover = $("playCover");
    if (cover && window.PlayHub.coverFor) { cover.src = window.PlayHub.coverFor(game); cover.alt = game.title; }

    var restart = $("playRestart");
    if (restart) restart.addEventListener("click", function () { startGame(game); });

    startGame(game);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
