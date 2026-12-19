(function () {
  "use strict";
  var API = "https://umida-kurs-bot.vercel.app/api/lessons"; // сервер: umida_site/kurs-bot
  var BOT = "https://t.me/umidakursAI_bot?startapp", HELP = "https://t.me/umidaaiart";
  var K, L, ready, app = document.getElementById("app");
  var tg = window.Telegram && window.Telegram.WebApp;
  if (tg && (!tg.platform || tg.platform === "unknown")) tg = null; // открыто в обычном браузере
  var cloud = tg && tg.isVersionAtLeast("6.9") ? tg.CloudStorage : null;
  var KEY = "progress";

  /* Прогресс: opened - открытые материалы, done - пройденные уроки, t - время последней правки */
  var state = { opened: [], done: [], t: 0 }, touched = false, view = 0, listScroll = 0;

  function parse(raw) {
    try {
      var s = JSON.parse(raw);
      if (s && Array.isArray(s.opened) && Array.isArray(s.done)) return { opened: s.opened, done: s.done, t: +s.t || 0 };
    } catch (e) {}
    return null;
  }
  function union(a, b) { return a.concat(b.filter(function (x) { return a.indexOf(x) < 0; })); }
  function save() {
    var raw = JSON.stringify(state);
    try { localStorage.setItem(KEY, raw); } catch (e) {}
    if (cloud) cloud.setItem(KEY, raw, function () {});
  }
  function change(fn) { fn(); touched = true; state.t = Date.now(); save(); render(); }
  function load() {
    try { state = parse(localStorage.getItem(KEY)) || state; } catch (e) {}
    if (!cloud) return;
    cloud.getItem(KEY, function (err, raw) {
      var c = !err && parse(raw);
      if (!c) return;
      if (touched) { // ученик успел нажать раньше ответа облака: складываем, ничего не теряя
        state = { opened: union(state.opened, c.opened), done: union(state.done, c.done), t: Date.now() };
        save();
      } else if (c.t > state.t) state = c;
      render();
    });
  }

  var has = function (a, x) { return a.indexOf(x) >= 0; };
  var nextLesson = function () { return ready.filter(function (l) { return !has(state.done, l.n); })[0]; };
  var ic = {
    go: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16L17 7M9 7h8v8"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
  };
  function plural(n, a, b, c) {
    var d = n % 10, h = n % 100;
    return n + " " + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c);
  }

  function home() {
    var next = nextLesson(), done = ready.filter(function (l) { return has(state.done, l.n); }).length;
    var started = state.opened.length || state.done.length;
    return '<header class="hero"><img src="img/emir.webp" alt="" width="600" height="800"><div><h1>ИИ-сериалы</h1><p>Курс Умиды Нишановой: от идеи до смонтированной серии</p></div></header>' +
      '<section class="prog"><p><span>Пройдено уроков</span><span>' + done + " из " + ready.length + '</span></p><div class="bar"><i style="width:' + (done / ready.length * 100) + '%"></i></div>' +
      (next ? '<button class="btn" data-go="' + next.n + '">' + (started ? "Продолжить: урок " + next.n : "Начать с первого урока") + "</button>"
            : "<p>Все открытые уроки пройдены</p>") + "</section>" +
      '<ol class="list">' + L.map(function (l) {
        var d = has(state.done, l.n), soon = !l.items.length;
        var seen = l.items.filter(function (i) { return has(state.opened, i.id); }).length;
        var sub = soon ? "Скоро" : d ? "Пройден" : seen ? "Открыто " + seen + " из " + l.items.length : plural(l.items.length, "материал", "материала", "материалов");
        return '<li><button class="row' + (d ? " seen" : "") + (next === l ? " next" : "") + '" data-go="' + l.n + '"><span class="num">' + l.n + "</span><span><b>" + l.title + "</b><small>" + sub + "</small></span>" + (d ? ic.ok : ic.go) + "</button></li>";
      }).join("") + "</ol>";
  }

  function items(list) {
    return '<ol class="list">' + list.map(function (i) {
      var s = has(state.opened, i.id), sub = [i.kind, s && "открыто"].filter(Boolean).join(", ");
      return '<li><a class="row' + (s ? " seen" : "") + '" href="' + K.base + i.id + '" target="_blank" rel="noopener" data-item="' + i.id + '"><span><b>' + i.title + "</b>" + (sub ? "<small>" + sub.charAt(0).toUpperCase() + sub.slice(1) + "</small>" : "") + "</span>" + (s ? ic.ok : ic.out) + "</a></li>";
    }).join("") + "</ol>";
  }

  function lesson(l) {
    var main = l.items.filter(function (i) { return !i.extra; }), extra = l.items.filter(function (i) { return i.extra; });
    var d = has(state.done, l.n), after = L[L.indexOf(l) + 1];
    return '<header class="head">' + (tg ? "" : '<button class="back" data-go="0">' + ic.back + "Все уроки</button>") +
      '<p class="of">Урок ' + l.n + " из " + L.length + "</p><h1>" + l.title + "</h1><p>" + l.text + "</p></header>" +
      (main.length ? items(main) : "") + (extra.length ? "<h2>Дополнительно</h2>" + items(extra) : "") +
      '<div class="foot">' +
      (l.items.length ? '<button class="btn' + (d ? " ghost" : "") + '" data-done="' + l.n + '" aria-pressed="' + d + '">' + (d ? ic.ok + "Урок пройден" : "Отметить урок пройденным") + "</button>" : "") +
      (after ? '<button class="btn' + (d ? "" : " ghost") + '" data-go="' + after.n + '">Следующий урок</button>' : '<button class="btn ghost" data-go="0">Все уроки</button>') + "</div>" +
      (l.items.length ? '<p class="help">Материалы открываются в закрытой группе курса. Если Telegram пишет, что доступа нет, вы ещё не в группе. <a href="' + K.help + '" target="_blank" rel="noopener" data-tg>Написать Умиде</a></p>' : "");
  }

  function render() {
    var l = L.filter(function (x) { return x.n === view; })[0];
    app.innerHTML = l ? lesson(l) : home();
    if (tg && tg.isVersionAtLeast("6.1")) tg.BackButton[l ? "show" : "hide"]();
  }
  function go(n) {
    if (!view) listScroll = window.scrollY;
    view = n;
    render();
    window.scrollTo(0, n ? 0 : listScroll);
    app.focus({ preventScroll: true });
  }

  /* Доступ: уроки приходят с сервера только участнику закрытой группы.
     Копия последнего ответа нужна на случай, когда сервер недоступен */
  var CACHE = "kurs";
  function note(title, text, btn) {
    app.innerHTML = '<section class="note"><h1>' + title + "</h1><p>" + text + "</p>" + (btn || "") + "</section>";
  }
  function open(data) {
    K = data; L = K.lessons;
    ready = L.filter(function (l) { return l.items.length; });
    load();
    render();
  }
  function cached() { try { return JSON.parse(localStorage.getItem(CACHE)); } catch (e) { return null; } }
  function enter() {
    if (!tg || !tg.initData) return note("Уроки открываются в Telegram", "Зайдите через бота курса с аккаунта, которому выдан доступ в закрытую группу",
      '<a class="btn" href="' + BOT + '">Открыть в Telegram</a>');
    note("ИИ-сериалы", "Проверяем доступ…");
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 15000);
    // строка без своих заголовков, чтобы браузер не делал лишний предварительный запрос
    fetch(API, { method: "POST", body: tg.initData, signal: stop.signal }).then(function (r) {
      if (r.status === 403) {
        try { localStorage.removeItem(CACHE); } catch (e) {}
        return note("Уроки открыты ученикам курса", "Этого аккаунта нет в закрытой группе. Если вы оплатили курс, вступите в группу по ссылке, которую вам прислали, и проверьте ещё раз",
          '<button class="btn" data-retry>Проверить ещё раз</button><a class="btn ghost" href="' + HELP + '" target="_blank" rel="noopener" data-tg>Написать Умиде</a>');
      }
      if (r.status === 401) return note("Откройте уроки заново", "Закройте это окно и снова откройте уроки через бота");
      if (!r.ok) throw new Error(r.status);
      return r.json().then(function (data) {
        try { localStorage.setItem(CACHE, JSON.stringify(data)); } catch (e) {}
        open(data);
      });
    }).catch(function () {
      var c = cached();
      if (c && c.lessons) return open(c);
      note("Нет связи с курсом", "Проверьте интернет и попробуйте ещё раз. Прогресс сохранён", '<button class="btn" data-retry>Попробовать ещё раз</button>');
    }).then(function () { clearTimeout(timer); });
  }

  app.addEventListener("click", function (e) {
    var el = e.target.closest("[data-go],[data-done],[data-item],[data-tg],[data-retry]");
    if (!el) return;
    var ds = el.dataset;
    if ("retry" in ds) return enter();
    if (ds.go) return go(+ds.go);
    if (ds.done) {
      var n = +ds.done;
      if (tg && tg.isVersionAtLeast("6.1")) tg.HapticFeedback.impactOccurred("light");
      return change(function () { state.done = has(state.done, n) ? state.done.filter(function (x) { return x !== n; }) : state.done.concat(n); });
    }
    if (tg) { e.preventDefault(); tg.openTelegramLink(el.href); }
    if (ds.item && !has(state.opened, +ds.item)) {
      // перерисовка после перехода, чтобы браузер успел открыть ссылку
      setTimeout(function () { change(function () { state.opened = union(state.opened, [+ds.item]); }); }, 0);
    }
  });

  if (tg) {
    tg.ready();
    tg.expand();
    if (tg.isVersionAtLeast("6.1")) {
      tg.setHeaderColor(tg.isVersionAtLeast("6.9") ? "#12080a" : "bg_color");
      tg.setBackgroundColor("#12080a");
      tg.BackButton.onClick(function () { go(0); });
    }
  }
  enter();
})();
