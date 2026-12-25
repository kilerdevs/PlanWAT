/* ---------- compare groups ---------- */
var cmp = null;
function loadPlan(code) {
  return fetch(new URL('plan.ics', siteUrl(encodeURIComponent(code) + '/')), { credentials: 'same-origin' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
    .then(function (buf) { return PI.byDate(window.PlanICS.toPlan(window.PlanICS.parse(window.PlanICS.decode(buf)))); });
}
function openCompare(link) {
  if (!link || link.kind !== 'tool' || link.tool !== 'porownaj') link = null;
  var me = groupCode();
  var p = (link && link.params) || {};
  if (!cmp) {
    cmp = { groups: store.get('compare:' + me, []).slice(0, MAX_COMPARE), plans: {}, week: state.weekIndex, all: null };
  }
  cmp.plans[me] = state.officialByDate;
  if (link) {
    var seen = {}, want = [];
    String(p.groups || '').split(',').forEach(function (g) {
      g = g.trim().toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9._-]{1,19}$/.test(g) || g === me || seen[g] || want.length >= MAX_COMPARE) return;
      seen[g] = 1;
      want.push(g);
    });
    cmp.groups = want;
    var week = state.weekIndex, monday = String(p.week || '');
    for (var i = 0; i < state.data.weeks.length; i++) {
      if (state.data.weeks[i].monday === monday) { week = i; break; }
    }
    cmp.week = week;
  } else {
    cmp.week = state.weekIndex;
  }
  replaceToolHash('porownaj', compareParams());
  var render = function () { openTool('Porównaj grupy', drawCompare); };
  openTool('Porównaj grupy', function (body) { skeleton(body, 'rows', 'Wczytywanie planów…'); });
  getJSON('data/groups.json').then(function (list) {
    cmp.all = list.map(function (g) { return g[0]; });
    if (link) cmp.groups = cmp.groups.filter(function (g) { return cmp.all.indexOf(g) >= 0; });
    replaceToolHash('porownaj', compareParams());
  }, noop).then(function () {
    return Promise.all(cmp.groups.map(function (g) {
      return cmp.plans[g] ? null : loadPlan(g).then(function (p) { cmp.plans[g] = p; }, function () { cmp.plans[g] = {}; });
    }));
  }).then(render);
}
function compareParams() {
  return { groups: cmp.groups.join(','), week: state.data.weeks[cmp.week].monday };
}
function drawCompare(body) {
  var me = groupCode();
  replaceToolHash('porownaj', compareParams());
  para(body, 'Kiedy wszystkie grupy są wolne (8:00–20:00, od 30 minut) i jakie mają zajęcia.');
  var add = body.appendChild(el('div', 'row-add'));
  var input = el('input');
  input.id = 'cmpInput';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = 'np. WCY26KY1S1';
  if (cmp.all) {
    var dlist = el('datalist');
    dlist.id = 'cmpGroups';
    cmp.all.forEach(function (g) { if (g !== me) dlist.appendChild(option(g)); });
    body.appendChild(dlist);
    input.setAttribute('list', 'cmpGroups');
  }
  add.appendChild(field('Dodaj grupę', input));
  var addBtn = el('button', 'link', 'Dodaj');
  addBtn.type = 'button';
  addBtn.id = 'cmpAdd';
  add.appendChild(addBtn);
  var submit = function () {
    var want = input.value.trim().toUpperCase();
    if (!want) return;
    var code = (cmp.all || []).filter(function (g) { return g.toUpperCase() === want; })[0] || (cmp.all ? null : input.value.trim());
    if (!code) { toast('Nie ma grupy ' + input.value.trim()); return; }
    if (code === me || cmp.groups.indexOf(code) >= 0) { toast('Ta grupa jest już w porównaniu'); return; }
    if (cmp.groups.length >= MAX_COMPARE) { toast('Możesz porównać do ' + (MAX_COMPARE + 1) + ' grup naraz'); return; }
    loadPlan(code).then(function (p) {
      cmp.plans[code] = p;
      cmp.groups.push(code);
      store.set('compare:' + me, cmp.groups);
      openTool('Porównaj grupy', drawCompare);
      var again = $('cmpInput');
      if (again) again.focus();
    }, function () { toast('Nie udało się wczytać planu ' + code); });
  };
  addBtn.addEventListener('click', submit);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });

  var chips = body.appendChild(el('div', 'gchips'));
  [me].concat(cmp.groups).forEach(function (g) {
    var c = el('span', 'chip');
    c.appendChild(el('span', null, g === me ? g + ' (ta grupa)' : g));
    if (g !== me) {
      var x = el('button');
      x.type = 'button';
      x.setAttribute('aria-label', 'Usuń ' + g + ' z porównania');
      x.appendChild(icon('x'));
      x.addEventListener('click', function () {
        cmp.groups.splice(cmp.groups.indexOf(g), 1);
        store.set('compare:' + me, cmp.groups);
        openTool('Porównaj grupy', drawCompare);
        $('cmpInput').focus();
      });
      c.appendChild(x);
    }
    chips.appendChild(c);
  });

  var weeks = state.data.weeks;
  var nav = body.appendChild(el('div', 'cmp-nav'));
  var prev = el('button', 'round round-sm');
  prev.type = 'button';
  prev.setAttribute('aria-label', 'Poprzedni tydzień');
  prev.appendChild(icon('chevron-left'));
  prev.disabled = cmp.week === 0;
  var next = el('button', 'round round-sm');
  next.type = 'button';
  next.setAttribute('aria-label', 'Następny tydzień');
  next.appendChild(icon('chevron-right'));
  next.disabled = cmp.week === weeks.length - 1;
  nav.appendChild(prev);
  var label = el('span', null, weeks[cmp.week].label);
  label.id = 'cmpWeek';
  label.setAttribute('aria-live', 'polite');
  nav.appendChild(label);
  nav.appendChild(next);
  prev.addEventListener('click', function () { cmp.week--; openTool('Porównaj grupy', drawCompare); $('toolBody').querySelector('.cmp-nav .round').focus(); });
  next.addEventListener('click', function () { cmp.week++; openTool('Porównaj grupy', drawCompare); $('toolBody').querySelectorAll('.cmp-nav .round')[1].focus(); });

  var groups = [me].concat(cmp.groups);
  var monday = isoToLocalDate(weeks[cmp.week].monday);
  for (var k = 0; k < 7; k++) {
    var iso = isoOf(addDays(monday, k));
    var perGroup = groups.map(function (g) { return (cmp.plans[g] && cmp.plans[g][iso]) || []; });
    var anyone = perGroup.some(function (l) { return l.length; });
    if (k >= 5 && !anyone) continue;
    var day = body.appendChild(el('div', 'cmp-day'));
    day.appendChild(el('h4', null, DOW_PL[DAY_ORDER[k]] + ' ' + fmtDayDate(isoToLocalDate(iso))));
    if (!anyone) { day.appendChild(el('p', 'muted', 'Żadna z grup nie ma zajęć.')); continue; }
    var free = PI.freeWindows(perGroup.map(PI.intervals), 8 * 60, 20 * 60, 30);
    var fp = day.appendChild(el('p', 'cmp-free'));
    fp.appendChild(document.createTextNode(groups.length > 1 ? 'Wszyscy wolni: ' : 'Wolne: '));
    if (!free.length) fp.appendChild(document.createTextNode('brak wspólnych okien'));
    free.forEach(function (w, i) {
      if (i) fp.appendChild(document.createTextNode(', '));
      fp.appendChild(el('b', null, PI.hhmm(w.from) + '–' + PI.hhmm(w.to)));
    });
    var all = [], at = {};  /* one row per class; groups that have it together share the row */
    perGroup.forEach(function (list, gi) {
      list.forEach(function (l) {
        var key = [l.start, l.end, l.subject_full, l.type_full, l.room].join('|');
        if (!at[key]) all.push(at[key] = { l: l, g: [] });
        if (at[key].g.indexOf(groups[gi]) < 0) at[key].g.push(groups[gi]);
      });
    });
    all.sort(function (a, b) { return a.l.start < b.l.start ? -1 : a.l.start > b.l.start ? 1 : groups.indexOf(a.g[0]) - groups.indexOf(b.g[0]); });
    var ul = day.appendChild(el('ul', 'mylist'));
    all.forEach(function (x) {
      var l = x.l, type = isReservation(l) ? '' : typeName(l.type_full);
      var li = ul.appendChild(rowTile(myRow('li', 'cmp-row', l.subject_full, [type, roomOf(l)], subjectLabel(l)), l.start, l.end));
      if (groups.length > 1) li.querySelector('.my-main').appendChild(el('span', 'cmp-who', x.g.length === groups.length ? 'Wszystkie grupy' : x.g.join(', ')));
    });
  }
}
