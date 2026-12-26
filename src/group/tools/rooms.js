/* ---------- one room's day ---------- */
function openRoomLink(link) {
  var p = link.params, iso = /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : todayIso();
  openRoom(String(p.room || '').slice(0, 60), iso);
}
/* `text`: a room as a class names it, perhaps several at once */
function openRoom(text, iso, back) {
  var data = null, what = null, room = '';
  var move = function (n, id) {
    iso = isoOf(addDays(isoToLocalDate(iso), n));
    draw();
    if (!$(id).disabled) $(id).focus();
  };
  var arrow = function (nav, id, label, name, n) {
    var b = nav.appendChild(el('button', 'round round-sm'));
    b.type = 'button';
    b.id = id;
    b.setAttribute('aria-label', label);
    b.appendChild(icon(name));
    b.addEventListener('click', function () { move(n, id); });
    return b;
  };
  function draw() {
    replaceToolHash('sala', { room: room || text, date: iso });
    openTool('Sala ' + (room || text), function (body) {
      if (back) {
        var b = body.appendChild(el('button', 'link tint'));
        b.type = 'button';
        b.id = 'roomBack';
        b.append(icon('chevron-left'), 'Wolne sale');
        b.addEventListener('click', back);
      }
      if (!data) { skeleton(body, 'rows', 'Wczytywanie planu sali…'); return; }
      if (data.error) { para(body, 'Nie udało się wczytać danych o salach. Spróbuj ponownie później.', 'muted'); return; }
      var names = PI.roomsIn(data, text), range = PI.dataRange(data);
      if (!names.length || !range) { para(body, 'Nie ma tej sali w opublikowanych planach.', 'muted'); return; }
      room = room || names[0];
      $('toolTitle').textContent = 'Sala ' + room;
      if (names.length > 1) {
        body.appendChild(choices('Sala', 'roomPick', names.map(function (n) { return [n, n]; }), room, function (v) {
          room = v;
          draw();
          $('roomPick').querySelector('[aria-pressed="true"]').focus();
        }));
      }
      var nav = body.appendChild(el('div', 'cmp-nav'));
      arrow(nav, 'roomPrev', 'Poprzedni dzień', 'chevron-left', -1).disabled = iso <= range.from;
      var day = nav.appendChild(el('span', null, DOW_PL[DAY_ORDER[dowIndex(iso)]] + ', ' + fmtDayDate(isoToLocalDate(iso))));
      day.id = 'roomDay';
      day.setAttribute('aria-live', 'polite');
      arrow(nav, 'roomNext', 'Następny dzień', 'chevron-right', 1).disabled = iso >= range.to;
      var plan = PI.roomDay(data, what, room, iso);
      var free = para(body, plan.free.length ? 'Wolna: ' : 'Zajęta cały dzień.', 'cmp-free');
      free.id = 'roomFree';
      plan.free.forEach(function (w, i) { free.append(i ? ', ' : '', el('b', null, PI.hhmm(w.from) + '–' + PI.hhmm(w.to))); });
      if (plan.list.length) {
        var ul = body.appendChild(el('ul', 'mylist'));
        ul.id = 'roomList';
        plan.list.forEach(function (l) {
          ul.appendChild(rowTile(myRow('li', 'cmp-row', l.subject_full, [isReservation(l) ? '' : typeName(l.type_full)],
            l.subject_full ? subjectLabel(l) : 'Zajęcia'), l.start, l.end));
        });
      } else para(body, 'Brak zajęć tego dnia.');
      para(body, 'Według opublikowanych planów' + (data.asof ? ' z ' + fmtFullDate(data.asof) : '') + '. Innych rezerwacji i wydarzeń tu nie widać.', 'muted');
    });
  }
  draw();
  var late = function () { if (toolShows('Sala ' + text)) draw(); };
  Promise.all([getJSON('data/rooms.json'), getJSON('data/rooms-subjects.json').catch(noop)]).then(function (d) {
    data = d[0];
    what = d[1] || null;
    late();
  }, function () { data = { error: true }; late(); });
}

/* ---------- free rooms ---------- */
function openRooms(link) {
  if (!link || link.kind !== 'tool' || link.tool !== 'wolne') link = null;
  var DURS = [[30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1,5 h'], [120, '2 h'], [180, '3 h']];
  var p = (link && link.params) || {};
  var nowTime = function () { var m = nowMinutes(); return PI.hhmm(m - m % 5); };
  var opts = { date: todayIso(), time: nowTime(), dur: 60, bld: '', q: '', later: false, shown: 36 };
  if (link) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(p.date || '')) opts.date = p.date;
    if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(p.time || '')) opts.time = p.time;
    var wantDur = Number(p.dur);
    for (var i = 0; i < DURS.length; i++) if (DURS[i][0] === wantDur) { opts.dur = wantDur; break; }
    if (/^[A-Za-z0-9?_-]{1,10}$/.test(p.bld || '')) opts.bld = p.bld;
    opts.q = String(p.q || '').slice(0, 60);
    if (p.later === '1') opts.later = true;
  }
  function roomParams() {
    var out = { date: opts.date, time: opts.time, dur: String(opts.dur) };
    if (opts.bld) out.bld = opts.bld;
    if (opts.q) out.q = opts.q;
    if (opts.later) out.later = '1';
    return out;
  }
  function syncRoomsHash() { replaceToolHash('wolne', roomParams()); }
  var STEP = 36, TL_FROM = 7 * 60, TL_TO = 21 * 60;
  var data = null, out = null, dateIn = null, timeIn = null, bldRow = null, durRow = null;
  var span = TL_TO - TL_FROM;
  function pct(min) { return Math.max(0, Math.min(100, (min - TL_FROM) / span * 100)); }
  function seg(bar, cls, s, e) {
    var from = pct(s), to = pct(e);
    if (to - from < 0.4) return;
    var d = bar.appendChild(el('span', 'fr-seg ' + cls));
    d.style.setProperty('--l', from.toFixed(2));
    d.style.setProperty('--w', (to - from).toFixed(2));
  }
  function buildingLabel(code, fallback) {
    var b = code && window.Campus ? Campus.findBuilding(code) : null;
    return b ? b.name : (fallback ? 'Budynek ' + fallback : '');
  }
  function card(r, from) {
    var li = el('li', 'fr-card' + (r.free ? '' : ' later'));
    var head = li.appendChild(el('div', 'fr-head'));
    var name = head.appendChild(el('button', 'fr-room', r.room));
    name.type = 'button';
    name.setAttribute('aria-label', 'Plan sali ' + r.room);
    name.addEventListener('click', function () { openRoom(r.room, opts.date, function () { openRooms({ kind: 'tool', tool: 'wolne', params: roomParams() }); }); });
    var code = window.Campus ? Campus.roomBuilding(r.room) : null;
    var label = buildingLabel(code, r.building);
    if (label && code) {
      var a = head.appendChild(el('a', 'fr-bld', label));
      a.href = '../mapa/?b=' + encodeURIComponent(code);
    } else if (label) head.appendChild(el('span', 'fr-bld', label));
    var len = r.until == null ? '' : PI.fmtDuration(r.until - r.start);
    li.appendChild(el('p', 'fr-when', (r.free ? 'wolna do ' : 'dopiero od ' + PI.hhmm(r.start) + ' do ') +
      (len ? PI.hhmm(r.until) + ' · ' + len : 'końca dnia')));
    var bar = li.appendChild(el('div', 'fr-bar'));
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', r.busy.length
      ? 'Zajęcia: ' + r.busy.map(function (b) { return PI.hhmm(b[0]) + '–' + PI.hhmm(b[1]); }).join(', ')
      : 'Bez zajęć tego dnia');
    seg(bar, 'free', r.start, r.until == null ? TL_TO : r.until);
    r.busy.forEach(function (b) { seg(bar, 'busy', b[0], b[1]); });
    seg(bar, 'want', r.start, Math.min(TL_TO, r.start + opts.dur));
    return li;
  }
  /* buildings as chips, not a <select>: a native menu draws with inline styles, which the page's CSP forbids */
  function fillBuildings(counts) {
    if (opts.bld && !counts[opts.bld]) { opts.bld = ''; syncRoomsHash(); }
    var refocus = bldRow.contains(document.activeElement);
    var total = 0;
    Object.keys(counts).forEach(function (k) { total += counts[k]; });
    bldRow.replaceChildren();
    var add = function (value, label) {
      var b = el('button', 'choice', label);
      b.type = 'button';
      b.setAttribute('data-value', value);
      b.setAttribute('aria-pressed', String(opts.bld === value));
      b.addEventListener('click', function () {
        opts.bld = value;
        update();
        var on = bldRow.querySelector('[aria-pressed="true"]');
        if (on) on.focus();
      });
      bldRow.appendChild(b);
    };
    add('', 'Wszystkie (' + total + ')');
    Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a] || a.localeCompare(b, 'pl', { numeric: true });
    }).forEach(function (k) { add(k, (k === '?' ? 'Inne' : 'Budynek ' + k) + ' (' + counts[k] + ')'); });
    if (refocus) { var on = bldRow.querySelector('[aria-pressed="true"]'); if (on) on.focus(); }
    refreshEdge(bldRow);
  }
  function render() {
    syncRoomsHash();
    out.replaceChildren();
    if (!data) { skeleton(out, 'cards', 'Wczytywanie rezerwacji sal…'); return; }
    if (data.error) { para(out, 'Nie udało się wczytać danych o salach. Spróbuj ponownie później.', 'muted'); return; }
    var from = toMin(opts.time), range = PI.dataRange(data);
    var res = PI.freeRooms(data, opts.date, from, opts.dur, opts.later);
    if (!res) {
      para(out, range ? 'Brak danych dla tego dnia. Dane obejmują ' + fmtFullDate(range.from) + ' – ' + fmtFullDate(range.to) + '.' : 'Brak danych o salach.', 'muted');
      return;
    }
    var counts = {};
    res.list.forEach(function (r) { var k = r.building || '?'; counts[k] = (counts[k] || 0) + 1; });
    fillBuildings(counts);
    var needle = PI.norm(opts.q);
    var list = res.list.filter(function (r) {
      if (opts.bld && (r.building || '?') !== opts.bld) return false;
      return !needle || PI.norm(r.room).indexOf(needle) >= 0;
    });
    var now = list.filter(function (r) { return r.free; }).length;
    var sum = out.appendChild(el('p', 'fr-sum'));
    sum.setAttribute('role', 'status');
    sum.appendChild(el('strong', null, String(list.length)));
    sum.appendChild(document.createTextNode(' ' + PI.plural(list.length, 'wolna sala', 'wolne sale', 'wolnych sal') + ' na ' + PI.fmtDuration(opts.dur) +
      ', ' + shortDate(opts.date) + ' od ' + PI.hhmm(from) + (opts.later && now !== list.length ? ' (od razu: ' + now + ')' : '')));
    var note = function () {
      if (res.skipped) para(out, 'Pominięto ' + res.skipped + ' ' + PI.plural(res.skipped, 'salę', 'sale', 'sal') + ' bez żadnych zajęć w ciągu dwóch tygodni od tego dnia: nie wiadomo, czy są w użyciu.', 'muted fr-note');
    };
    if (!list.length) {
      if (!opts.later) para(out, 'Nic nie jest wolne od razu. Zaznacz „Pokaż też sale wolne później”, żeby zobaczyć, co zwolni się w ciągu dnia.', 'muted');
      note();
      return;
    }
    var ul = out.appendChild(el('ul', 'fr-list'));
    list.slice(0, opts.shown).forEach(function (r) { ul.appendChild(card(r, from)); });
    if (list.length > opts.shown) {
      var more = out.appendChild(el('button', 'dl fr-more', 'Pokaż więcej (' + (list.length - opts.shown) + ')'));
      more.type = 'button';
      more.addEventListener('click', function () { opts.shown += STEP; render(); });
    }
    note();
  }
  var update = function () { opts.shown = STEP; render(); };
  openTool('Wolne sale', function (body) {
    para(body, 'Sale bez zajęć w wybranym czasie. To nie rezerwacja: salę ustal z prowadzącym lub dziekanatem.', 'muted');
    var fields = body.appendChild(el('div', 'fields'));
    dateIn = el('input');
    dateIn.type = 'date';
    dateIn.id = 'frDate';
    dateIn.value = opts.date;
    timeIn = el('input');
    timeIn.type = 'time';
    timeIn.id = 'frTime';
    timeIn.step = 300;
    timeIn.value = opts.time;
    var q = el('input');
    q.type = 'search';
    q.id = 'frQuery';
    q.placeholder = 'np. 308';
    q.autocomplete = 'off';
    q.value = opts.q;
    fields.appendChild(field('Dzień', dateIn));
    fields.appendChild(field('Od godziny', timeIn));
    var presets = body.appendChild(el('div', 'choices even'));
    presets.id = 'frPresets';
    presets.setAttribute('role', 'group');
    presets.setAttribute('aria-label', 'Szybki wybór terminu');
    [
      ['Teraz', 'frPresetNow', function () {
        setWhen(todayIso(), nowTime(), 60);
      }],
      ['Po zajęciach', 'frPresetAfter', function () {
        var end = 0;
        (state.byDate[todayIso()] || []).forEach(function (l) {
          if (isShownLesson(l) && !isReservation(l)) end = Math.max(end, toMin(l.end));
        });
        setWhen(todayIso(), end ? PI.hhmm(Math.min(20 * 60, end + 10)) : nowTime(), 60);
      }],
      ['Jutro rano', 'frPresetTomorrow', function () {
        var tomorrow = isoOf(addDays(isoToLocalDate(todayIso()), 1));
        if (dateIn.max && tomorrow > dateIn.max) tomorrow = todayIso();
        setWhen(tomorrow, '08:00', 60);
      }]
    ].forEach(function (p) {
      var b = el('button', 'choice', p[0]);
      b.type = 'button';
      b.id = p[1];
      b.addEventListener('click', function () { p[2](); syncDur(); });
      presets.appendChild(b);
    });
    durRow = choices('Potrzebuję', 'frDur', DURS, opts.dur, function (v) {
      opts.dur = v;
      Array.prototype.forEach.call(durRow.querySelectorAll('.choice'), function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === String(v)));
      });
      update();
    });
    body.appendChild(evenChoices(durRow));
    function syncDur() {
      Array.prototype.forEach.call(durRow.querySelectorAll('.choice'), function (b) {
        b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-value')) === Number(opts.dur)));
      });
    }
    function setWhen(date, time, dur) {
      opts.date = date;
      opts.time = time;
      opts.dur = dur;
      dateIn.value = date;
      timeIn.value = time;
      syncDur();
      update();
    }
    bldRow = el('div', 'choices fr-blds');
    bldRow.id = 'frBuilding';
    bldRow.setAttribute('role', 'group');
    bldRow.setAttribute('aria-label', 'Budynek');
    edgeFade(bldRow);
    var bf = body.appendChild(el('div', 'field fr-bf'));
    bf.appendChild(el('span', null, 'Budynek'));
    bf.appendChild(bldRow);
    body.appendChild(field('Sala', q));
    var laterLabel = body.appendChild(el('label', 'check'));
    var later = el('input');
    later.type = 'checkbox';
    later.id = 'frLater';
    later.checked = opts.later;
    laterLabel.appendChild(later);
    laterLabel.append('Pokaż też sale wolne później tego dnia');
    later.addEventListener('change', function () { opts.later = later.checked; update(); });
    dateIn.addEventListener('change', function () { opts.date = dateIn.value || opts.date; update(); });
    timeIn.addEventListener('change', function () { opts.time = timeIn.value || opts.time; update(); });
    q.addEventListener('input', function () { opts.q = q.value; update(); });
    var asof = el('p', 'muted');
    asof.id = 'frAsof';
    body.appendChild(asof);
    out = body.appendChild(el('div'));
    out.id = 'frResult';
    render();
  });
  getJSON('data/rooms.json').then(function (d) {
    if (!out.isConnected || !tool.open) return;
    data = d;
    var range = PI.dataRange(d);
    if (range && dateIn) { dateIn.min = range.from; dateIn.max = range.to; }
    var asof = $('frAsof');
    if (asof) asof.textContent = 'Według opublikowanych planów' + (d.asof ? ' z ' + fmtFullDate(d.asof) : '') + '. Innych rezerwacji, wydarzeń i godzin otwarcia sal tu nie widać.';
    if (out) render();
  }, function () { data = { error: true }; if (out.isConnected && tool.open) render(); });
}
