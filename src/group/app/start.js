/* ---------- tabs ---------- */
/* Wires a tab bar that already exists: each [role=tab] names its panel in aria-controls and its key in data-tab.
   Click, arrows, Home and End move between tabs. Returns show(key). */
function wireTabs(list, onShow) {
  var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
  function show(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    setPill(list, tab);
    if (focus) tab.focus();
    if (onShow) onShow(tab.getAttribute('data-tab'));
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(t); });
    t.addEventListener('keydown', function (e) {
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      show(tabs[(j + tabs.length) % tabs.length], true);
    });
  });
  setPill(list, tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0]);
  return function (key) {
    var hit = tabs.filter(function (t) { return t.getAttribute('data-tab') === key; })[0];
    if (hit) show(hit);
  };
}

/* the tools row: three tabs, the last one used is remembered on this device */
(function () {
  var KEY = 'planwat.toolTab', list = $('toolTabs');
  var showTool = wireTabs(list, function (key) { try { localStorage.setItem(KEY, key); } catch (e) { /* private mode */ } });
  try { var saved = localStorage.getItem(KEY); if (saved && saved !== 'plan') showTool(saved); } catch (e) { /* private mode */ }
})();
/* the tools open from the view bar: from the side on tablets and desktops, from the bottom on phones.
   Esc, the scrim, the close button or moving focus elsewhere put them away; a sheet opened from them stays on top. */
(function () {
  var panel = $('tools'), btn = $('toolsBtn'), scrim = $('toolsScrim');
  function set(open, refocus) {
    if (open === panel.classList.contains('open')) return;
    panel.classList.add('toggled');  /* from now on it slides (see .tools.toggled) */
    panel.classList.toggle('open', open);
    scrim.classList.toggle('open', open);
    $('hero').classList.toggle('tools-open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open) panel.querySelector('[role="tab"][aria-selected="true"]').focus({ preventScroll: true });
    else if (refocus) btn.focus({ preventScroll: true });
  }
  btn.addEventListener('click', function () { set(!panel.classList.contains('open')); });
  $('toolsClose').addEventListener('click', function () { set(false, true); });
  scrim.addEventListener('click', function () { set(false, true); });
  panel.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !panel.classList.contains('open')) return;
    e.stopPropagation();
    set(false, true);
  });
  panel.addEventListener('focusout', function (e) {
    var to = e.relatedTarget;
    if (to && to !== btn && !panel.contains(to) && !to.closest('dialog')) set(false);
  });
  if (window.matchMedia) {
    var wide = window.matchMedia('(min-width: 768px)');
    if (wide.addEventListener) wide.addEventListener('change', function () { set(false); });
  }
})();
/* offline: the service worker keeps the last copy of this page and its plan; say that it is a saved copy.
   Once the worker is registered, the Plan tab offers to save the plan on the device right away. */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../' })
  .then(saveOffline, function () {});
/* installing the site as an app: Chrome/Edge/Android offer a prompt we can trigger; iOS Safari has only the share menu */
(function () {
  var btn = document.getElementById('installBtn');
  if (!btn) return;
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var offer = null;
  if (standalone) return;
  if (ios) {
    /* iOS has no install prompt to trigger: the button opens the three taps that do it from the share menu */
    var safari = !/crios|fxios|edgios|opios|duckduckgo|gsa\//i.test(navigator.userAgent);
    btn.hidden = false;
    btn.addEventListener('click', function () {
      openTool('Zainstaluj aplikację', function (body) {
        para(body, 'PlanWAT działa wtedy jak aplikacja: ikona na ekranie początkowym, pełny ekran i plan także bez internetu.');
        var steps = el('ol', 'install-steps');
        ['Dotknij przycisku Udostępnij (kwadrat ze strzałką w górę) na pasku przeglądarki. Jeśli go nie widać, jest w menu z trzema kropkami.',
         'Przewiń listę i wybierz „Do ekranu początkowego”.',
         'Dotknij „Dodaj”. Ikona PlanWAT pojawi się na ekranie początkowym.'].forEach(function (t) { steps.appendChild(el('li', null, t)); });
        body.appendChild(steps);
        if (!safari) para(body, 'Nie widzisz „Do ekranu początkowego”? Otwórz tę stronę w Safari i powtórz kroki.', 'muted');
      });
    });
    return;
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); offer = e; btn.hidden = false; });
  window.addEventListener('appinstalled', function () { offer = null; btn.hidden = true; });
  btn.addEventListener('click', function () {
    if (!offer) return;
    var p = offer;
    offer = null;
    btn.hidden = true;
    p.prompt();
  });
})();
/* another term of this group: ?t=<term> opens plan-<term>.ics, but only for a term the page itself links to */
var planFile = (function () {
  var t = new URLSearchParams(location.search).get('t');
  /* the file name is built from the validated query value, never from page text */
  if (!t || !/^[\w-]{1,40}$/.test(t)) return 'plan.ics';
  var link = Array.prototype.filter.call(document.querySelectorAll('#termSwitch a[data-term]'), function (a) { return a.getAttribute('data-term') === t; })[0];
  return link && !link.hasAttribute('aria-current') ? 'plan-' + t + '.ics' : 'plan.ics';
})();
if (planFile !== 'plan.ics') {
  $('icsLink').setAttribute('href', planFile);
  ['factUpdated', 'factChecked'].forEach(function (id) { $(id).hidden = true; });
}
function showOffline() { $('offlineNotice').hidden = navigator.onLine !== false; }
window.addEventListener('online', showOffline);
window.addEventListener('offline', showOffline);
showOffline();

/* "Zapisz na urządzeniu": ask the worker to save this page, the plan and the manifest now, so the plan
   opens without internet even on a first offline visit. The worker answers over a MessageChannel port;
   a hung worker must not leave the button spinning, so the whole round trip has a deadline. */
function saveOffline() {
  var btn = $('saveBtn'), text = $('saveBtnText');
  if (!btn) return;
  btn.hidden = false;
  function fail() {
    btn.disabled = false;
    text.textContent = 'Zapisz na urządzeniu';
    toast('Nie udało się zapisać planu na urządzeniu');
  }
  btn.addEventListener('click', function () {
    if (btn.disabled) return;
    btn.disabled = true;
    text.textContent = 'Zapisywanie…';
    var settled = false;  /* the deadline and a late answer must not both report */
    function once(fn) { return function () { if (settled) return; settled = true; clearTimeout(timer); fn(); }; }
    var timer = setTimeout(once(fail), 20000);
    navigator.serviceWorker.ready.then(function (reg) {
      if (!reg.active) throw new Error('worker not active');
      return new Promise(function (resolve, reject) {
        var channel = new MessageChannel();
        channel.port1.onmessage = function (e) {
          var d = e.data || {};
          if (d.type === 'saved') resolve(d);
          else reject(new Error(d.error || 'save-failed'));
        };
        var base = location.href.split(/[?#]/)[0];  /* one entry whatever the query, as the worker saves a visit */
        reg.active.postMessage({
          type: 'save-offline',
          urls: [base, new URL(planFile, base).href, new URL('manifest.webmanifest', base).href]
        }, [channel.port2]);
      });
    }).then(once(function () {
      btn.disabled = false;
      text.textContent = 'Zapisano na urządzeniu';
      toast('Plan zapisany na urządzeniu. Otworzysz go też bez internetu');
    }), once(fail));
  });
}

try {
  fetch(planFile, { credentials: 'same-origin' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.arrayBuffer();
    })
    .then(function (buf) {
      state.rawText = window.PlanICS.decode(buf);
      var parsed = window.PlanICS.parse(state.rawText);
      state.subjects = window.PlanICS.subjectsOf(parsed);
      var full = window.PlanICS.toPlan(parsed);
      state.fingerprint = window.PlanICS.fingerprint(full);  /* hidden subjects too */
      /* before anything saved is read: a new semester starts with settings of its own */
      var turned = window.PlanTransfer.turnTerm(store, hideKey().split(':')[0], $('termLine').getAttribute('data-term'),
        planFile === 'plan.ics' && full.weeks.length ? { start: full.meta.semesterStart || full.weeks[0].monday, seen: state.fingerprint } : null,
        todayIso(), EXTRA_LIMIT);
      state.hidden = hiddenFor(store.get('hide:' + hideKey(), []), state.subjects);
      var data = window.PlanICS.toPlan(window.PlanICS.withoutSubjects(parsed, state.hidden));
      if (!data.weeks.length) throw new Error('plik planu nie zawiera zajęć');
      boot(data);
      if (turned) toast('Nowy semestr. Ukryte przedmioty, własne zajęcia i nieobecności z poprzedniego zostały w tamtym planie');
    })
    .catch(fail);
} catch (err) {
  fail(err);
}
