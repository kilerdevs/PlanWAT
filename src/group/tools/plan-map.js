/* ---------- plan map ---------- */
var COEF_NAME = 'Współczynnik przejebania™';  /* what the load score is called on the page */
function openProfile(link) {
  if (!link || link.kind !== 'tool' || link.tool !== 'mapa') link = null;
  var code = groupCode();
  var p = (link && link.params) || {};
  var data = null, me = null, view = null, picked = null, ix = {};
  var mode = ['near', 'lighter', 'gaps', 'short', 'late'].indexOf(p.mode) >= 0 ? p.mode : 'near';
  var focusArch = /^\d+$/.test(p.arch || '') ? Number(p.arch) : -1;
  var activeTab = ['you', 'map', 'like', 'how'].indexOf(p.tab) >= 0 ? p.tab : 'you';
  var wantGroup = /^[A-Za-z0-9][A-Za-z0-9._-]{1,19}$/.test(p.group || '') ? p.group : '';
  var canvas = null, cardBox = null, listBox = null, panels = {}, legendBox = null, modeRow = null, showTab = null;
  var VIEW_ALL = { x: 500, y: 500, r: 560 };
  function mapParams() {
    var out = { tab: activeTab, mode: mode };
    if (focusArch >= 0) out.arch = String(focusArch);
    if (picked) out.group = picked[0];
    return out;
  }
  function syncMapHash() { if (data) replaceToolHash('mapa', mapParams()); }
  function hue(pct) {  /* light (blue) through grey to heavy (red) */
    var a = [10, 132, 255], m = [142, 142, 147], b = [255, 69, 58];
    var t = Math.max(0, Math.min(100, pct)) / 100, from = t < 0.5 ? a : m, to = t < 0.5 ? m : b, k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(from[i] + (to[i] - from[i]) * k); }).join(',') + ')';
  }
  function scaleOf(w, h) { return Math.min(w, h) / (2 * view.r); }
  function val(row, key) { return PI.featureValue(data, row, ix[key]); }
  /* a line breaks between the numbers, never inside "5 h 49 min" */
  function whole(s) { return s.replace(/ /g, '\u00a0'); }
  function show(f, v) { return whole(PI.fmtFeature(f, v)); }
  function typical(t) { return PI.fmtTypical(t).split(' · ').map(whole).join('\u00a0· '); }
  function typicalOf(row) { return typical([val(row, 'hours'), val(row, 'days'), val(row, 'gaps'), val(row, 'span')]); }
  function badge(n, cls) { return el('span', 'pm-badge' + (cls ? ' ' + cls : ''), String(n)); }

  function draw() {
    if (!canvas || !data || !view || canvas.offsetParent === null) return;
    var box = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    var w = Math.max(200, Math.round(box.width)), h = Math.max(200, Math.round(box.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    var g = canvas.getContext('2d'), s = scaleOf(w, h);
    var css = getComputedStyle(document.documentElement);
    var ink = css.getPropertyValue('--t1').trim() || '#fff', soft = css.getPropertyValue('--t2').trim() || '#aaa';
    var back = css.getPropertyValue('--s1').trim() || '#111', mine = css.getPropertyValue('--free').trim() || '#32d74b';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    var px = function (x) { return w / 2 + (x - view.x) * s; }, py = function (y) { return h / 2 + (y - view.y) * s; };
    var dot = Math.max(2.2, Math.min(5.5, s * 9));
    data.groups.forEach(function (r) {
      g.beginPath();
      g.arc(px(r[2]), py(r[3]), dot, 0, 6.2832);
      g.fillStyle = hue(r[4]);
      g.globalAlpha = focusArch >= 0 ? (r[5] === focusArch ? 0.95 : 0.14) : (me && r[5] === me[5] ? 0.95 : 0.55);
      g.fill();
    });
    g.globalAlpha = 1;
    g.font = '600 11px ' + (css.getPropertyValue('--font').trim() || 'sans-serif');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    data.archetypes.forEach(function (a, i) {  /* a numbered badge at the middle of each archetype */
      var xs = 0, ys = 0, n = 0;
      data.groups.forEach(function (r) { if (r[5] === i) { xs += r[2]; ys += r[3]; n++; } });
      if (!n) return;
      var x = px(xs / n), y = py(ys / n), strong = i === focusArch || (focusArch < 0 && me && me[5] === i);
      g.beginPath();
      g.arc(x, y, 10, 0, 6.2832);
      g.fillStyle = back;
      g.globalAlpha = focusArch >= 0 && !strong ? 0.4 : 0.9;
      g.fill();
      g.lineWidth = strong ? 2 : 1;
      g.strokeStyle = strong ? ink : soft;
      g.stroke();
      g.globalAlpha = focusArch >= 0 && !strong ? 0.5 : 1;
      g.fillStyle = ink;
      g.fillText(String(i + 1), x, y + 0.5);
      g.globalAlpha = 1;
    });
    [me, picked].forEach(function (r, i) {
      if (!r) return;
      g.beginPath();
      g.arc(px(r[2]), py(r[3]), dot + 4, 0, 6.2832);
      g.lineWidth = 2;
      g.strokeStyle = i === 0 ? mine : ink;
      g.stroke();
    });
    if (me) {
      g.textAlign = 'left';
      g.fillStyle = mine;
      g.strokeStyle = back;
      g.lineWidth = 4;
      g.lineJoin = 'round';
      ['strokeText', 'fillText'].forEach(function (f) { g[f]('Twój plan', px(me[2]) + dot + 8, py(me[3]) - dot - 6); });
    }
  }
  function drawLater() { window.requestAnimationFrame(draw); }
  function setView(v) { view = { x: v.x, y: v.y, r: v.r }; drawLater(); }

  function showCard() {
    cardBox.replaceChildren();
    var r = picked || me;
    if (!r) return;
    var head = cardBox.appendChild(el('div', 'pm-cardhead'));
    head.appendChild(el('strong', null, r[0] + (r === me ? ' (Twój plan)' : '')));
    head.appendChild(el('span', 'pm-coef', 'współczynnik ' + r[4]));
    var line = cardBox.appendChild(el('p', 'pm-cardmeta'));
    line.appendChild(badge(r[5] + 1, 'sm'));
    line.appendChild(document.createTextNode(' ' + r[1] + ' · ' + data.archetypes[r[5]].name));
    cardBox.appendChild(el('p', 'pm-cardmeta', typicalOf(r)));
    if (r !== me) {
      var open = cardBox.appendChild(el('a', 'dl pm-open', 'Otwórz plan ' + r[0]));
      open.href = '../' + encodeURIComponent(r[0]) + '/';
    }
  }

  function renderYou() {
    var p = panels.you;
    p.replaceChildren();
    var faculties = {};
    data.groups.forEach(function (r) { faculties[r[1]] = true; });
    var nf = Object.keys(faculties).length;
    var hero = p.appendChild(el('div', 'pm-hero'));
    var big = hero.appendChild(el('div', 'pm-big'));
    big.appendChild(el('b', null, String(me[4])));
    big.style.setProperty('--c', hue(me[4]));
    var txt = hero.appendChild(el('div', 'pm-herotext'));
    txt.appendChild(el('strong', null, COEF_NAME));
    txt.appendChild(el('p', null, me[4] + '% porównanych planów jest lżejszych niż ' + code));
    var gauge = hero.appendChild(el('div', 'pm-gauge'));
    gauge.setAttribute('role', 'img');
    gauge.setAttribute('aria-label', 'Współczynnik ' + me[4] + ' na 100');
    gauge.style.setProperty('--p', String(me[4]));
    gauge.appendChild(el('i', 'pm-mark'));
    var ends = hero.appendChild(el('div', 'pm-gaugeends'));
    ends.appendChild(el('span', null, '0 · najlżejszy'));
    ends.appendChild(el('span', null, 'najcięższy · 100'));
    p.appendChild(el('p', 'muted pm-src', data.groups.length + ' ' + PI.plural(data.groups.length, 'plan', 'plany', 'planów') + ' z ' + nf + ' ' +
      PI.plural(nf, 'wydziału', 'wydziałów', 'wydziałów') + (data.asof ? ' · dane z ' + fmtFullDate(data.asof) : '')));
    var what = p.appendChild(el('details', 'pm-what'));
    what.appendChild(el('summary', null, 'Co znaczy ten współczynnik?'));
    var weighed = data.features.filter(function (f) { return f.w > 0; }).map(function (f) { return f.name.toLowerCase(); });
    what.appendChild(el('p', null, 'To liczba od 0 do 100: jaka część porównanych planów jest lżejsza od Twojego, więc 0 to najlżejszy plan, a 100 najcięższy. ' +
      'Waży ją ' + weighed.length + ' cech tygodnia: ' + weighed.join(', ') + ' (wagi i definicje w zakładce „Metoda”). ' +
      'To porównanie planów między sobą, a nie miara trudności studiów.'));

    var arch = p.appendChild(el('div', 'pm-arch mine'));
    var ah = arch.appendChild(el('div', 'pm-archhead'));
    ah.appendChild(badge(me[5] + 1));
    var at = ah.appendChild(el('div'));
    at.appendChild(el('span', 'pm-kind', 'Archetyp planu'));
    at.appendChild(el('strong', null, data.archetypes[me[5]].name));
    arch.appendChild(el('p', 'pm-archrow', 'Twój tydzień: ' + typicalOf(me)));
    arch.appendChild(el('p', 'pm-archrow muted', 'Typowy w tym archetypie (' + data.archetypes[me[5]].n + ' ' +
      PI.plural(data.archetypes[me[5]].n, 'grupa', 'grupy', 'grup') + '): ' + typical(data.archetypes[me[5]].typical)));
    var seeMap = arch.appendChild(el('button', 'choice pm-seemap', 'Pokaż na mapie'));
    seeMap.type = 'button';
    seeMap.addEventListener('click', function () { focusArch = me[5]; showTab('map'); renderLegend(); setView(VIEW_ALL); });

    p.appendChild(el('h3', null, 'Co wyróżnia ten plan'));
    var traits = PI.traits(data, me, 5);
    if (!traits.length) p.appendChild(el('p', 'muted', 'Ten plan niczym się nie wyróżnia: jest bliski przeciętnemu.'));
    var list = p.appendChild(el('ul', 'pm-traits'));
    traits.forEach(function (t) {
      var i = ix[t.key], f = data.features[i];
      var li = list.appendChild(el('li', 'pm-trait ' + t.tone));
      var top = li.appendChild(el('div', 'pm-trow'));
      top.appendChild(el('strong', null, f.name));
      top.appendChild(el('span', 'pm-ts', t.strength));
      var bar = li.appendChild(el('span', 'pm-tb'));
      bar.appendChild(el('i')).style.setProperty('--w', String(Math.round(Math.min(3, Math.abs(t.z)) / 3 * 100)));
      li.appendChild(el('p', 'pm-tvals', (t.label === f.name.toLowerCase() ? '' : whole(t.label) + '\u00a0· ') + 'Ty:\u00a0' + show(f, val(me, t.key)) + '\u00a0· średnia:\u00a0' + show(f, f.mean)));
    });
  }

  function renderLegend() {
    legendBox.replaceChildren();
    data.archetypes.forEach(function (a, i) {
      var li = legendBox.appendChild(el('li'));
      var b = li.appendChild(el('button', 'pm-legrow' + (me && me[5] === i ? ' mine' : '')));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(focusArch === i));
      b.appendChild(badge(i + 1));
      var t = b.appendChild(el('span', 'pm-legtext'));
      t.appendChild(el('strong', null, a.name + (me && me[5] === i ? ' · Twój' : '')));
      t.appendChild(el('span', null, a.n + ' ' + PI.plural(a.n, 'grupa', 'grupy', 'grup') + ' · ' + typical(a.typical)));
      b.addEventListener('click', function () {
        focusArch = focusArch === i ? -1 : i;
        syncMapHash();
        renderLegend();
        drawLater();
      });
    });
  }

  function renderList() {
    listBox.replaceChildren();
    var found = PI.similarPlans(data, me, mode, 6);
    if (!found.length) { listBox.appendChild(el('p', 'muted', 'Żaden plan nie pasuje do tego kryterium.')); return; }
    var ul = listBox.appendChild(el('ul', 'pm-sim'));
    found.forEach(function (f) {
      var other = PI.profileRow(data, f.code);
      var li = ul.appendChild(el('li'));
      var head = li.appendChild(el('div', 'pm-simhead'));
      var a = head.appendChild(el('a', null, f.code));
      a.href = '../' + encodeURIComponent(f.code) + '/';
      head.appendChild(el('span', 'pm-coef', 'współczynnik ' + f.pct));
      li.appendChild(el('p', 'pm-simmeta', f.faculty + ' · ' + PI.likeness(f.dist) + ' · archetyp ' + (f.arch + 1)));
      var diff = PI.differences(data, me, other, 3);
      li.appendChild(el('p', 'pm-simdiff', diff.length ? 'W porównaniu z Twoim: ' + diff.join(', ') : 'Prawie taki sam rozkład tygodnia'));
    });
  }

  function renderHow() {
    var p = panels.how;
    p.replaceChildren();
    p.appendChild(el('p', null, 'Każdy plan to trzynaście liczb opisujących typowy tydzień z zajęciami: godziny, okienka, długość dnia, początki i końce zajęć, weekendy, zmiany budynków i sale. ' +
      'Współczynnik to ważona suma tych liczb w porównaniu z innymi planami, więc im wyżej, tym więcej planów jest lżejszych.'));
    p.appendChild(el('h3', null, 'Cechy planu'));
    var dl = p.appendChild(el('ul', 'pm-feats'));
    data.features.forEach(function (f, i) {
      var li = dl.appendChild(el('li'));
      var top = li.appendChild(el('div', 'pm-trow'));
      top.appendChild(el('strong', null, f.name));
      var w = top.appendChild(el('span', 'pm-weight'));
      var dots = f.w > 0 ? Math.max(1, Math.round(f.w * 5)) : 0;
      w.setAttribute('role', 'img');
      w.setAttribute('aria-label', f.w > 0 ? 'Waga we współczynniku: ' + dots + ' z 5' : 'Nie waży we współczynniku');
      if (!dots) w.appendChild(el('em', null, 'tylko opis'));
      for (var k = 0; k < dots; k++) w.appendChild(el('i'));
      li.appendChild(el('p', 'pm-def', f.def));
      li.appendChild(el('p', 'pm-tvals', 'Ty: ' + show(f, val(me, f.key)) + '\u00a0· średnia:\u00a0' + show(f, f.mean)));
    });
    p.appendChild(el('h3', null, 'Archetypy'));
    p.appendChild(el('p', null, 'Plany o podobnym tygodniu grupujemy w ' + data.archetypes.length + ' archetypów (metoda k-średnich). Nazwa archetypu to dwie cechy, którymi jego środek najbardziej odbiega od przeciętnej. Numery na mapie to numery z tej tabeli, od najlżejszego do najcięższego.'));
    var total = data.groups.length;
    var t = p.appendChild(el('table', 'pm-tab'));
    var head = t.appendChild(el('thead')).appendChild(el('tr'));
    ['Nr', 'Archetyp', 'Grup', 'Udział'].forEach(function (h) { head.appendChild(el('th', null, h)).scope = 'col'; });
    var body = t.appendChild(el('tbody'));
    data.archetypes.forEach(function (a, i) {
      var tr = body.appendChild(el('tr', me && me[5] === i ? 'mine' : null));
      tr.appendChild(el('td', null, String(i + 1)));
      var name = tr.appendChild(el('td'));
      name.appendChild(el('strong', null, a.name));
      name.appendChild(el('span', 'pm-typ', typical(a.typical)));
      tr.appendChild(el('td', 'n', String(a.n)));
      tr.appendChild(el('td', 'n', Math.round(a.n / total * 100) + '%'));
    });
    p.appendChild(el('h3', null, 'Mapa'));
    p.appendChild(el('p', null, 'Mapa to rzut główny (PCA) tych samych trzynastu liczb na dwa wymiary: grupy o podobnym tygodniu leżą blisko siebie, a lekkie plany po lewej, ciężkie po prawej. ' +
      data.explained * 100 + '% zróżnicowania planów mieści się w tych dwóch wymiarach, więc odległości na mapie są przybliżone.'));
    p.appendChild(el('p', 'muted', 'Wszystko liczy się przy każdej budowie strony z planów opublikowanych przez wydziały. Nic nie jest trenowane na zewnętrznych danych. To żart oparty na danych, nie ocena grupy ani uczelni.'));
  }

  function attachMap() {
    var drag = null;
    canvas.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: 0 };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var box = canvas.getBoundingClientRect(), s = scaleOf(box.width, box.height);
      drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y));
      if (drag.moved > 6) { view.x = drag.vx - (e.clientX - drag.x) / s; view.y = drag.vy - (e.clientY - drag.y) / s; drawLater(); }
    });
    canvas.addEventListener('pointerup', function (e) {
      var d = drag;
      drag = null;
      if (!d || d.moved > 6) return;
      var box = canvas.getBoundingClientRect(), s = scaleOf(box.width, box.height);
      var x = view.x + (e.clientX - box.left - box.width / 2) / s, y = view.y + (e.clientY - box.top - box.height / 2) / s;
      picked = PI.hitDot(data, x, y, 16 / s);
      showCard();
      syncMapHash();
      drawLater();
    });
  }

  function buildMapPanel(p) {
    p.appendChild(el('p', 'muted', 'Każda kropka to grupa, a bliskie siebie leżą grupy o podobnym tygodniu. Kolor to współczynnik, numery to archetypy z listy pod mapą.'));
    canvas = p.appendChild(el('canvas', 'pm-map'));
    canvas.id = 'pmMap';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Mapa planów: każda kropka to grupa, bliskie kropki to podobne plany');
    var ctl = p.appendChild(el('div', 'pm-ctl'));
    [['Moja okolica', function () { setView({ x: me[2], y: me[3], r: PI.neighbourhood(data, me, 40).r * 1.25 }); }],
     ['Wszystkie', function () { setView(VIEW_ALL); }],
     ['+', function () { setView({ x: view.x, y: view.y, r: Math.max(25, view.r / 1.5) }); }],
     ['−', function () { setView({ x: view.x, y: view.y, r: Math.min(900, view.r * 1.5) }); }]].forEach(function (b, i) {
      var btn = ctl.appendChild(el('button', 'choice', b[0]));
      btn.type = 'button';
      if (i > 1) btn.setAttribute('aria-label', i === 2 ? 'Przybliż mapę' : 'Oddal mapę');
      btn.addEventListener('click', function () { if (data && me) b[1](); });
    });
    var scale = p.appendChild(el('div', 'pm-scale'));
    scale.appendChild(el('span', null, 'lżejszy'));
    scale.appendChild(el('i'));
    scale.appendChild(el('span', null, 'cięższy'));
    cardBox = p.appendChild(el('div', 'pm-card'));
    p.appendChild(el('h3', null, 'Archetypy na mapie'));
    p.appendChild(el('p', 'muted', 'Dotknij archetypu, żeby zostawić na mapie tylko jego plany.'));
    legendBox = p.appendChild(el('ul', 'pm-legend'));
  }

  openTool('Mapa planów', function (body) {
    var wrap = body.appendChild(el('div', 'pm-tabwrap'));
    var bar = wrap.appendChild(el('div', 'tabs pm-tabs'));
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', 'Sekcje mapy planów');
    [['you', 'Twój plan'], ['map', 'Mapa'], ['like', 'Podobne'], ['how', 'Metoda']].forEach(function (t, i) {
      var b = bar.appendChild(el('button', null, t[1]));
      b.type = 'button';
      b.id = 'pmt-' + t[0];
      b.setAttribute('role', 'tab');
      b.setAttribute('data-tab', t[0]);
      b.setAttribute('aria-controls', 'pmp-' + t[0]);
      b.setAttribute('aria-selected', String(i === 0));
      b.tabIndex = i === 0 ? 0 : -1;
      var p = body.appendChild(el('div', 'pm-panel'));
      p.id = 'pmp-' + t[0];
      p.setAttribute('role', 'tabpanel');
      p.setAttribute('aria-labelledby', b.id);
      p.hidden = i !== 0;
      panels[t[0]] = p;
    });
    showTab = wireTabs(bar, function (key) {
      activeTab = key;
      syncMapHash();
      $('toolBody').scrollTop = 0;
      if (key === 'map') drawLater();
    });
    skeleton(panels.you, 'hero', 'Wczytywanie planów…');
    buildMapPanel(panels.map);
    showTab(activeTab);
    modeRow = choices('Szukam planu', 'pmMode', [['near', 'Podobnego'], ['lighter', 'Lżejszego'], ['gaps', 'Z mniejszą liczbą okienek'],
      ['short', 'Z krótszymi dniami'], ['late', 'Z późniejszymi startami']], mode, function (v) {
        mode = v;
        syncMapHash();
        Array.prototype.forEach.call(modeRow.querySelectorAll('.choice'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === v)); });
        if (data && me) renderList();
      });
    panels.like.appendChild(modeRow);
    listBox = panels.like.appendChild(el('div', 'pm-list'));
    panels.like.appendChild(el('p', 'muted', 'To porównanie rozkładu zajęć, a nie zgodności programu studiów. Zmianę grupy trzeba uzgodnić na uczelni.'));
  });
  window.addEventListener('resize', drawLater);

  getJSON('data/profiles.json').then(function (d) {
    if (!listBox.isConnected || !tool.open) return;
    data = d;
    d.features.forEach(function (f, i) { ix[f.key] = i; });
    me = PI.profileRow(d, code);
    if (!me) {
      panels.you.replaceChildren(el('p', 'muted', 'Za mało zajęć w planie ' + code + ', żeby go porównać z innymi.'));
      return;
    }
    if (focusArch >= 0 && focusArch >= data.archetypes.length) focusArch = -1;
    if (wantGroup) { var want = PI.profileRow(d, wantGroup); if (want) picked = want; }
    attachMap();
    renderYou();
    renderLegend();
    renderList();
    renderHow();
    showCard();
    syncMapHash();
    setView(VIEW_ALL);
  }, function () {
    panels.you.replaceChildren(el('p', 'muted', 'Nie udało się wczytać planów do porównania. Spróbuj ponownie później.'));
  });
}
