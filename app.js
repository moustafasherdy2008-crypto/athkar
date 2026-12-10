/*
  © 2026 مصطفي هاني شردي (Mustafa Hany Sherdy) — كل الحقوق محفوظة.
  هذا الملف مِلك صاحبه، ومحمي بملف LICENSE في جذر المستودع.
*/
(function () {
  'use strict';

  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(value) {
    return String(value).replace(/[0-9]/g, function (digit) { return AR_DIGITS[Number(digit)]; });
  }
  function todayKey() {
    var now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  }
  function esc(value) {
    return String(value).replace(/[&<>"]/g, function (ch) {
      return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : '&quot;';
    });
  }

  var memory = {};
  var nativeStore = window.AthkarStore || null;

  function readRaw(key) {
    var raw = null;
    if (nativeStore && typeof nativeStore.get === 'function') {
      try { raw = nativeStore.get(key); } catch (error) { raw = null; }
    }
    if (raw === null || raw === undefined) {
      try { raw = window.localStorage.getItem(key); } catch (error) { raw = null; }
    }
    return raw;
  }

  function load(key, fallback) {
    var raw = readRaw(key);
    if (!raw) return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
    try {
      var value = JSON.parse(raw);
      return value === null || value === undefined ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function save(key, value) {
    memory[key] = value;
    var raw = JSON.stringify(value);
    if (nativeStore && typeof nativeStore.set === 'function') {
      try { nativeStore.set(key, raw); } catch (error) { /* مش متاح */ }
    }
    try { window.localStorage.setItem(key, raw); } catch (error) { /* الذاكرة كافية */ }
  }

  var DATA = window.ADHKAR || {};

  var TASBIH = [
    { id: 'subhan', label: 'سبحان الله', target: 33 },
    { id: 'hamd', label: 'الحمد لله', target: 33 },
    { id: 'akbar', label: 'الله أكبر', target: 34 },
    { id: 'tahlil', label: 'لا إله إلا الله', target: 100 },
    { id: 'istighfar', label: 'أستغفر الله', target: 100 },
    { id: 'hawqala', label: 'لا حول ولا قوة إلا بالله', target: 100 },
    { id: 'salawat', label: 'اللهم صل على محمد', target: 100 },
    { id: 'subhanbi', label: 'سبحان الله وبحمده', target: 100 }
  ];

  var TABS = [
    { id: 'tasbih', label: 'المسبحة' },
    { id: 'morning', label: 'أذكار الصباح' },
    { id: 'evening', label: 'أذكار المساء' },
    { id: 'after', label: 'بعد الصلاة' },
    { id: 'sleep', label: 'أذكار النوم' }
  ];

  var LISTS = {
    morning: { label: 'أذكار الصباح', items: DATA.morningAdhkar || [], key: 'athkar-morning.v1' },
    evening: { label: 'أذكار المساء', items: DATA.eveningAdhkar || [], key: 'athkar-evening.v1' },
    after: { label: 'أذكار بعد الصلاة', items: DATA.afterPrayerAdhkar || [], key: 'athkar-after.v1' },
    sleep: { label: 'أذكار النوم', items: DATA.sleepAdhkar || [], key: 'athkar-sleep.v1' }
  };

  var viewEl = document.getElementById('view');
  var tabsEl = document.getElementById('tabs');
  var tab = 'tasbih';
  var tasbihState = load('tasbih.v1', { dhikr: 'subhan', counts: {}, rounds: {} });
  if (!tasbihState || typeof tasbihState !== 'object') tasbihState = { dhikr: 'subhan', counts: {}, rounds: {} };
  if (!tasbihState.counts) tasbihState.counts = {};
  if (!tasbihState.rounds) tasbihState.rounds = {};

  function currentTasbih() {
    for (var i = 0; i < TASBIH.length; i++) {
      if (TASBIH[i].id === tasbihState.dhikr) return TASBIH[i];
    }
    return TASBIH[0];
  }

  function renderTabs() {
    var html = '';
    for (var i = 0; i < TABS.length; i++) {
      var item = TABS[i];
      html += '<button type="button" role="tab" class="pill' + (item.id === tab ? ' is-on' : '') +
        '" data-tab="' + item.id + '" aria-selected="' + (item.id === tab ? 'true' : 'false') + '">' + item.label + '</button>';
    }
    tabsEl.innerHTML = html;
  }

  function renderTasbih() {
    var current = currentTasbih();
    var count = tasbihState.counts[current.id] || 0;
    var rounds = tasbihState.rounds[current.id] || 0;
    var done = count >= current.target;
    var progress = Math.min(100, Math.round((count / current.target) * 100));
    var picker = '';
    for (var i = 0; i < TASBIH.length; i++) {
      var entry = TASBIH[i];
      picker += '<button type="button" class="pill' + (entry.id === current.id ? ' is-on' : '') +
        '" data-dhikr="' + entry.id + '" aria-pressed="' + (entry.id === current.id ? 'true' : 'false') + '">' + entry.label + '</button>';
    }

    viewEl.innerHTML =
      '<div class="picker">' + picker + '</div>' +
      '<p class="dhikr-name">' + current.label + '</p>' +
      '<button type="button" class="tap" id="tap" style="--p:' + progress + '" aria-label="عدّ ' + current.label + ': ' + ar(count) + ' من ' + ar(current.target) + '">' +
        '<span class="tap-inner">' +
          '<span class="tap-count">' + ar(count) + '</span>' +
          '<span class="tap-of">من ' + ar(current.target) + '</span>' +
          '<span class="tap-hint">' + (done ? 'دوس لدورة جديدة' : 'دوس هنا كل ما تقولها') + '</span>' +
        '</span>' +
      '</button>' +
      '<div class="row">' +
        '<button type="button" class="ghost" id="reset">تصفير العدّ</button>' +
        '<span class="meta">' + (rounds > 0 ? 'خلصت ' + ar(rounds) + ' ' + (rounds === 1 ? 'دورة' : 'دورات') + ' النهارده' : 'لسه ما خلصتش دورة النهارده') + '</span>' +
      '</div>';
  }

  function listState(tabId) {
    var state = load(LISTS[tabId].key, { date: '', done: {} });
    var today = todayKey();
    if (!state || typeof state !== 'object' || state.date !== today || !state.done) {
      state = { date: today, done: {} };
    }
    return state;
  }

  function finishedCount(tabId, state) {
    var items = LISTS[tabId].items;
    var finished = 0;
    for (var i = 0; i < items.length; i++) {
      if ((state.done[String(items[i].id)] || 0) >= items[i].count) finished++;
    }
    return finished;
  }

  function renderList(tabId) {
    var conf = LISTS[tabId];
    var state = listState(tabId);
    var items = conf.items;
    var finished = finishedCount(tabId, state);
    var percent = items.length ? Math.round((finished / items.length) * 100) : 0;
    var html = '';

    html += '<div class="progress">' +
      '<div class="progress-line">' +
        '<span id="progress-text">' + (finished === items.length ? 'خلصت كل الأذكار النهارده' : 'خلصت ' + ar(finished) + ' من ' + ar(items.length)) + '</span>' +
        '<button type="button" class="ghost" id="restart">ابدأ من الأول</button>' +
      '</div>' +
      '<div class="bar"><span id="progress-bar" style="width:' + percent + '%"></span></div>' +
    '</div>';

    html += '<div class="list">';
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var current = state.done[String(item.id)] || 0;
      var done = current >= item.count;
      html += '<article class="item' + (done ? ' is-done' : '') + '" data-item="' + item.id + '">' +
        '<p class="text">' + esc(item.text) + '</p>' +
        '<div class="item-foot">' +
          '<span class="badge">' + esc(item.countLabel) + '</span>' +
          '<button type="button" class="counter' + (done ? ' is-on' : '') + '" data-bump="' + item.id + '" aria-pressed="' + (done ? 'true' : 'false') + '">' +
            (done ? 'تم ✓' : ar(current) + ' من ' + ar(item.count)) +
          '</button>' +
        '</div>' +
        '<details class="source"><summary>المصدر</summary><p>' + esc(item.source) + '</p></details>' +
      '</article>';
    }
    html += '</div>';
    viewEl.innerHTML = html;
  }

  function paintTasbih() {
    var current = currentTasbih();
    var count = tasbihState.counts[current.id] || 0;
    var rounds = tasbihState.rounds[current.id] || 0;
    var done = count >= current.target;
    var progress = Math.min(100, Math.round((count / current.target) * 100));
    var tap = document.getElementById('tap');
    if (!tap) return;
    tap.style.setProperty('--p', String(progress));
    tap.querySelector('.tap-count').textContent = ar(count);
    tap.querySelector('.tap-hint').textContent = done ? 'دوس لدورة جديدة' : 'دوس هنا كل ما تقولها';
    tap.setAttribute('aria-label', 'عدّ ' + current.label + ': ' + ar(count) + ' من ' + ar(current.target));
    var meta = viewEl.querySelector('.meta');
    if (meta) {
      meta.textContent = rounds > 0
        ? 'خلصت ' + ar(rounds) + ' ' + (rounds === 1 ? 'دورة' : 'دورات') + ' النهارده'
        : 'لسه ما خلصتش دورة النهارده';
    }
  }

  function tapCounter() {
    var current = currentTasbih();
    var count = tasbihState.counts[current.id] || 0;
    if (typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(12); } catch (error) { /* مفيش اهتزاز */ }
    }
    if (count >= current.target) {
      tasbihState.counts[current.id] = 1;
      tasbihState.rounds[current.id] = (tasbihState.rounds[current.id] || 0) + 1;
    } else {
      tasbihState.counts[current.id] = count + 1;
    }
    save('tasbih.v1', tasbihState);
    paintTasbih();
  }

  function bumpItem(itemId) {
    if (!LISTS[tab]) return;
    var items = LISTS[tab].items;
    var item = null;
    for (var i = 0; i < items.length; i++) {
      if (String(items[i].id) === String(itemId)) { item = items[i]; break; }
    }
    if (!item) return;
    var state = listState(tab);
    var current = state.done[String(item.id)] || 0;
    if (current >= item.count) return;
    state.done[String(item.id)] = current + 1;
    save(LISTS[tab].key, state);

    var article = viewEl.querySelector('[data-item="' + item.id + '"]');
    var button = article ? article.querySelector('[data-bump]') : null;
    var next = state.done[String(item.id)];
    var done = next >= item.count;
    if (button) {
      button.textContent = done ? 'تم ✓' : ar(next) + ' من ' + ar(item.count);
      button.setAttribute('aria-pressed', done ? 'true' : 'false');
      if (done) button.classList.add('is-on');
      else button.classList.remove('is-on');
    }
    if (article) {
      if (done) article.classList.add('is-done');
      else article.classList.remove('is-done');
    }
    var finished = finishedCount(tab, state);
    var total = items.length;
    var line = document.getElementById('progress-text');
    var bar = document.getElementById('progress-bar');
    if (line) line.textContent = finished === total ? 'خلصت كل الأذكار النهارده' : 'خلصت ' + ar(finished) + ' من ' + ar(total);
    if (bar) bar.style.width = (total ? Math.round((finished / total) * 100) : 0) + '%';
  }

  function render() {
    renderTabs();
    if (tab === 'tasbih') renderTasbih();
    else renderList(tab);
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var tabButton = target.closest('[data-tab]');
    if (tabButton) {
      tab = tabButton.getAttribute('data-tab');
      render();
      window.scrollTo(0, 0);
      return;
    }

    var dhikrButton = target.closest('[data-dhikr]');
    if (dhikrButton) {
      tasbihState.dhikr = dhikrButton.getAttribute('data-dhikr');
      save('tasbih.v1', tasbihState);
      render();
      return;
    }

    if (target.closest('#tap')) { tapCounter(); return; }

    if (target.closest('#reset')) {
      tasbihState.counts[currentTasbih().id] = 0;
      save('tasbih.v1', tasbihState);
      paintTasbih();
      return;
    }

    var bumpButton = target.closest('[data-bump]');
    if (bumpButton) { bumpItem(bumpButton.getAttribute('data-bump')); return; }

    if (target.closest('#restart')) {
      save(LISTS[tab].key, { date: todayKey(), done: {} });
      renderList(tab);
      return;
    }
  });

  var splash = document.getElementById('splash');
  if (splash) {
    splash.addEventListener('click', function () { splash.style.display = 'none'; });
    window.setTimeout(function () {
      if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
    }, 2900);
  }

  var installButton = document.getElementById('install');
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    if (installButton) installButton.hidden = false;
  });
  if (installButton) {
    installButton.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        installButton.hidden = true;
      });
    });
  }

  if ('serviceWorker' in navigator && window.location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  render();
})();
