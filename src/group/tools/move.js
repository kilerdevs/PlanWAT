/* ---------- settings on another device: a link (or its QR code) made and read in the browser (transfer.js) ---------- */
function savedByKey(prefix) {
  var out = {};
  try {
    for (var i = 0; i < window.localStorage.length; i++) {
      var k = window.localStorage.key(i);
      if (k.indexOf('planwat:' + prefix) === 0) out[k.slice(('planwat:' + prefix).length)] = store.get(k.slice('planwat:'.length), []);
    }
  } catch (e) { /* no storage: nothing to carry */ }
  Object.keys(out).forEach(function (k) { if (!Array.isArray(out[k])) delete out[k]; });
  return out;
}
function moveData() {
  var extras = savedByKey('extras:');
  Object.keys(extras).forEach(function (k) { extras[k] = extras[k].filter(validExtra); });
  return { favs: store.get('favs', []), hide: savedByKey('hide:'), extras: extras, absent: savedByKey('absent:'), limit: savedByKey('limit:') };
}
/* what a set of settings holds, one line per kind */
function listSettings(body, data) {
  var ul = el('ul', 'rows stack'), count = function (o) { return Object.keys(o).filter(function (k) { return o[k].length; }); };
  var add = function (name, text) { if (text) ul.appendChild(rowItem(name, text)); };
  /* "WCY26KY3S1: Angielski, SKS i jeszcze 2": by name, so a link from someone else can be judged before it is saved */
  var per = function (o, name) {
    return count(o).map(function (k) {
      var more = o[k].length - 3;
      return k.replace(/:.*/, '') + ': ' + o[k].slice(0, 3).map(name).join(', ') + (more > 0 ? ' i jeszcze ' + more : '');
    }).join('; ');
  };
  add('Ulubione grupy', data.favs.join(', '));
  add('Ukryte przedmioty', per(data.hide, function (h) { return typeof h === 'string' ? h : h[0] + ' (' + typeLabel(h[1]) + ')'; }));
  add('Własne zajęcia', per(data.extras, function (x) { return x.title; }));
  add('Nieobecności', per(data.absent, function (id) { return shortDate(id.slice(0, 10)) + ' ' + id.split('|')[2]; }));
  add('Limity nieobecności', per(data.limit, function (x) { return x[0] + ' (' + typeLabel(x[1]) + '): ' + x[2]; }));
  if (ul.childNodes.length) body.appendChild(ul);
  return ul.childNodes.length;
}
function openMove() {
  openTool('Przenieś ustawienia', function (body) {
    h3(body, 'Na inne urządzenie');
    para(body, 'Zeskanuj kod drugim telefonem albo wyślij sobie link. Nie potrzebujesz konta, a ustawienia nie trafiają na serwer PlanWAT.');
    var data = moveData();
    if (listSettings(body, data)) {
      var url = location.origin + location.pathname + toolHash('przenies', { dane: window.PlanTransfer.encode(data) });
      var grid = window.PlanQR.matrix(url);
      if (grid) {
        var card = body.appendChild(el('figure', 'qr-card')), side = grid.length + 8;
        var svg = card.appendChild(document.createElementNS(SVGNS, 'svg'));
        svg.setAttribute('viewBox', '0 0 ' + side + ' ' + side);
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Kod QR z Twoimi ustawieniami');
        svg.setAttribute('shape-rendering', 'crispEdges');
        svg.setAttribute('id', 'moveCode');
        svg.appendChild(document.createElementNS(SVGNS, 'path')).setAttribute('d', window.PlanQR.path(grid, 4));
        card.appendChild(el('b', null, 'Moje ustawienia'));
      } else para(body, 'Tych ustawień jest za dużo na kod QR. Wyślij sobie link.', 'muted');
      action(body.appendChild(el('div', 'actions')), 'moveCopy', 'copy', 'Kopiuj link', 'Kto ma ten link, zobaczy Twoje ustawienia', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () { toast('Skopiowano link z ustawieniami'); }, function () { toast('Nie udało się skopiować linku'); });
        } else toast('Nie udało się skopiować linku');
      });
    } else para(body, 'Nie masz tu jeszcze nic do przeniesienia: ulubionych grup, ukrytych przedmiotów, własnych zajęć ani nieobecności.');

    h3(body, 'Z innego urządzenia');
    para(body, 'Otwórz link w tej przeglądarce albo wklej go tutaj. W aplikacji zainstalowanej na iPhonie zawsze go wklej, bo linki otwierają się w Safari.');
    var row = body.appendChild(el('div', 'row-add'));
    var input = el('input');
    input.type = 'text';
    input.id = 'movePaste';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.placeholder = 'Wklej link';
    row.appendChild(field('Link z ustawieniami', input));
    var open = row.appendChild(el('button', 'link', 'Sprawdź'));
    open.type = 'button';
    open.id = 'moveOpen';
    var check = function () {
      var link = parseHash(input.value.trim().replace(/^[^#]*/, ''));
      if (!link || link.tool !== 'przenies') { toast('To nie jest link z ustawieniami PlanWAT'); input.focus(); return; }
      openReceived(link.params.dane);
    };
    open.addEventListener('click', check);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } });
  });
}
/* settings from a link are shown first and saved only on a tap: a link can come from anyone */
function openReceived(text) {
  var data = window.PlanTransfer.decode(text);
  openTool('Ustawienia z linku', function (body) {
    if (!data) { para(body, 'Ten link jest uszkodzony albo niepełny. Skopiuj go jeszcze raz na urządzeniu, z którego przenosisz ustawienia.'); return; }
    para(body, 'Zapisać te ustawienia w tej przeglądarce?');
    listSettings(body, data);
    para(body, 'Ulubione, własne zajęcia i nieobecności dopiszemy do tych, które już tu masz. Ukryte przedmioty i limity z linku zastąpią Twoje w tych samych grupach.', 'muted');
    var actions = body.appendChild(el('div', 'session-actions'));
    var save = actions.appendChild(el('button', 'dl primary', 'Zapisz tutaj'));
    save.type = 'button';
    save.id = 'moveSave';
    save.addEventListener('click', function () {
      var favs = store.get('favs', []);
      store.set('favs', favs.concat(data.favs.filter(function (g) { return favs.indexOf(g) < 0; })));
      Object.keys(data.hide).forEach(function (k) { store.set('hide:' + k, data.hide[k]); });
      Object.keys(data.extras).forEach(function (k) {
        var mine = store.get('extras:' + k, []);
        store.set('extras:' + k, window.PlanTransfer.mergeExtras(Array.isArray(mine) ? mine : [], data.extras[k], EXTRA_LIMIT));
      });
      Object.keys(data.absent).forEach(function (k) {
        var mine = store.get('absent:' + k, []);
        store.set('absent:' + k, mine.concat(data.absent[k].filter(function (id) { return mine.indexOf(id) < 0; })));
      });
      Object.keys(data.limit).forEach(function (k) { store.set('limit:' + k, window.PlanTransfer.mergeLimits(store.get('limit:' + k, []), data.limit[k])); });
      location.reload();
    });
    var no = actions.appendChild(el('button', 'link', 'Nie zapisuj'));
    no.type = 'button';
    no.addEventListener('click', function () { $('toolClose').click(); });
  });
}
