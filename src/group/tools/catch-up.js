/* ---------- "Odrabianie": the same class in another group of the year ---------- */
/* "Gdzie odrobić?" for one class: the same subject, type and meeting number in the other groups */
function openMeeting(ev) {
  if (isReservation(ev) || ev.extra || !hasCatchUp(ev.type_full)) return;
  var o = state.ord && state.ord[PI.lessonKey(ev)];
  var types = {};
  PI.lessons(state.official).forEach(function (l) { if (l.subject_full === ev.subject_full && PI.canCatchUp(l.type_full)) types[l.type_full] = 1; });
  openCatchUp(ev.subject_full, Object.keys(types), o ? { type: ev.type_full || '', n: o.n, of: o.of, date: ev.date } : null);
}

/* the subject's catch-up-able types, for a deep link that carries no list of its own */
function catchUpTypes(subject) {
  var seen = {}, out = [];
  PI.lessons(state.official).forEach(function (l) {
    if (l.subject_full === subject && PI.canCatchUp(l.type_full) && !seen[l.type_full]) { seen[l.type_full] = 1; out.push(l.type_full); }
  });
  return out;
}
function openCatchUpFromHash(hash) {
  var p = hash.params || {}, subject = p.subject;
  if (!subject || planFile !== 'plan.ics') return;
  var types = catchUpTypes(subject), meeting = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(p.date || '') && /^\d+$/.test(p.n || '') && /^\d+$/.test(p.of || '')) {
    meeting = { type: p.type || '', n: Number(p.n), of: Number(p.of), date: p.date };
  }
  var wantType = meeting ? meeting.type : (types.indexOf(p.type || '') >= 0 ? p.type : '');
  openCatchUp(subject, types, meeting, { type: wantType, free: p.free !== '0' });
}

function openCatchUp(subject, types, meeting, initial) {
  var me = groupCode(), year = PI.yearOf(me);
  var opts = { type: meeting ? meeting.type : '', free: true, limit: 40 };
  if (initial) {
    if (!meeting && (initial.type === '' || (types || []).indexOf(initial.type) >= 0)) opts.type = initial.type;
    if (initial.free === false) opts.free = false;
  }
  function catchUpParams() {
    var out = { subject: subject };
    if (meeting) {
      if (meeting.type) out.type = meeting.type;
      out.n = String(meeting.n);
      out.of = String(meeting.of);
      out.date = meeting.date;
    } else if (opts.type) {
      out.type = opts.type;
    }
    if (!opts.free) out.free = '0';
    return out;
  }
  var draw = function (data) {
    replaceToolHash('odrab', catchUpParams());
    openTool('Gdzie odrobić: ' + subject, function (body) {
      if (meeting) {
        para(body, 'Spotkanie: ' + (meeting.type || 'zajęcia') + ' nr ' + meeting.n + ' z ' + meeting.of + ' (' + shortDate(meeting.date) + '). ' +
          'Poniżej to samo spotkanie, o tym samym numerze, w innych grupach Twojego kierunku i rocznika, od dziś do końca semestru. Udział w zajęciach innej grupy uzgodnij z prowadzącym.');
        var all = body.appendChild(el('button', 'link tint'));
        all.type = 'button';
        all.append(icon('search'), 'Pokaż wszystkie terminy przedmiotu');
        all.id = 'cuAll';
        all.addEventListener('click', function () { meeting = null; opts.type = ''; opts.limit = 40; draw(data); $('cuType').querySelector('[aria-pressed="true"]').focus(); });
        var mine = meetingLesson(meeting, subject);
        if (mine && roomOf(mine)) {
          var plan = body.appendChild(el('button', 'link tint'));
          plan.type = 'button';
          plan.id = 'cuRoom';
          plan.append(icon('door'), 'Plan sali ' + mine.room);
          plan.addEventListener('click', function () { openRoom(mine.room, mine.date); });
        }
        if (mine && hasStarted(mine)) {
          var gone = body.appendChild(el('label', 'check'));
          var goneCb = gone.appendChild(el('input'));
          goneCb.type = 'checkbox';
          goneCb.id = 'cuAbsent';
          goneCb.checked = isAbsent(mine);
          gone.append('Nie było mnie na tych zajęciach');
          goneCb.addEventListener('change', function () { setAbsent(mine, goneCb.checked); });
        }
      } else {
        para(body, 'Te same zajęcia, o tym samym numerze w semestrze, w innych grupach Twojego kierunku i rocznika, od dziś do końca semestru. Numer (nr) musi się zgadzać: drugie ćwiczenia odrabiasz na drugich ćwiczeniach. Udział w zajęciach innej grupy uzgodnij z prowadzącym.');
        var kinds = [['', 'Wszystkie']].concat(types.filter(function (t) { return t !== 'Inne'; }).map(function (t) { return [t, t]; }));
        body.appendChild(choices('Rodzaj zajęć', 'cuType', kinds, opts.type, function (v) {
          opts.type = v; opts.limit = 40; draw(data);
          $('cuType').querySelector('[aria-pressed="true"]').focus();
        }));
      }
      var chk = el('label', 'check');
      var cb = el('input');
      cb.type = 'checkbox';
      cb.id = 'cuFree';
      cb.checked = opts.free;
      chk.appendChild(cb);
      chk.appendChild(document.createTextNode('Tylko gdy nie mam wtedy zajęć'));
      body.appendChild(chk);
      cb.addEventListener('change', function () { opts.free = cb.checked; opts.limit = 40; draw(data); $('cuFree').focus(); });
      if (!data) { skeleton(body, 'rows', 'Wczytywanie planów rocznika…'); return; }
      if (data.error) { para(body, 'Nie udało się wczytać planów rocznika. Spróbuj ponownie później.', 'muted'); return; }
      var today = todayIso(), mins = nowMinutes();
      var found = PI.catchUp(data, me, withoutCatchups(state.byDate), subject, opts.type, today).filter(function (f) {
        if (meeting && (f.n !== meeting.n || PI.norm(f.type) !== PI.norm(meeting.type))) return false;
        return !(f.date === today && f.end <= mins) && (!opts.free || !f.clash);
      });
      var count = body.appendChild(el('p', 'muted', found.length ? 'Znaleziono ' + found.length + ' ' + PI.plural(found.length, 'termin', 'terminy', 'terminów') + '.' :
        meeting ? 'Brak tego spotkania w innych grupach kierunku od dziś do końca semestru.' :
        'Brak takich zajęć w innych grupach kierunku do końca semestru.'));
      count.setAttribute('role', 'status');
      if (!found.length) return;
      var ul = body.appendChild(el('ul', 'rows cu-rows'));
      ul.id = 'cuList';
      found.slice(0, opts.limit).forEach(function (f, i) {
        var start = PI.hhmm(f.start), end = PI.hhmm(f.end);
        var li = el('li');
        /* the class itself opens that group's plan at it; the button beside it adds it to mine */
        var a = li.appendChild(el('a', 'cu-open'));
        a.href = classUrl(f.group, f.date, start);
        a.setAttribute('aria-label', 'Otwórz w planie grupy ' + f.group + ': ' + shortDate(f.date) + ', ' + start);
        a.appendChild(el('span', 't', shortDate(f.date)));
        a.appendChild(el('span', 'm', start + '–' + end + (f.type ? ' · ' + f.type : '') + ' · nr ' + f.n + ' z ' + f.of +
          (f.room && f.room !== '-' ? ' · ' + f.room.replace(/ /g, '\u00a0') : '')));
        a.appendChild(el('span', 'x', f.group));
        var foot = li.appendChild(el('span', 'wide cu-foot'));
        foot.appendChild(el('span', f.clash ? 'tag warn' : 'tag', f.clash ? 'Masz wtedy zajęcia' : 'Możesz dołączyć'));
        /* another study mode spreads the subject over more or fewer classes: number 5 of 10 is not number 5 of 30 */
        if (f.of !== f.mine) foot.appendChild(el('span', 'tag warn', 'U Ciebie jest ich ' + f.mine));
        var added = addedCatchup(f.group, f.date, start);
        var btn = foot.appendChild(el('button', 'link tint cu-add'));
        btn.appendChild(icon(added ? 'x' : 'calendar-plus'));
        btn.appendChild(document.createTextNode(added ? 'Usuń z planu' : 'Dodaj do planu'));
        btn.type = 'button';
        btn.id = 'cuAdd' + i;
        btn.setAttribute('aria-pressed', String(!!added));
        btn.setAttribute('aria-label', (added ? 'Usuń z planu: ' : 'Dodaj do planu: ') + f.group + ', ' + shortDate(f.date) + ', ' + start);
        btn.addEventListener('click', function () {
          var had = addedCatchup(f.group, f.date, start);
          if (had) removeExtra(had.id, 'Usunięto z planu');
          else if (!addCatchup(subject, f, start, end)) return;
          draw(data);
          var again = $('cuAdd' + i);
          if (again) again.focus({ preventScroll: true });
        });
        ul.appendChild(li);
      });
      if (found.length > opts.limit) {
        var more = body.appendChild(el('button', 'link', 'Pokaż więcej'));
        more.type = 'button';
        more.addEventListener('click', function () { opts.limit += 40; draw(data); });
      }
    });
  };
  draw(null);
  var late = function (d) { if (toolShows('Gdzie odrobić: ' + subject)) draw(d); };
  getJSON('data/year/' + encodeURIComponent(year) + '.json').then(late, function () { late({ error: true }); });
}

/* ---------- make-up classes added to my plan (extra items with a catchup field) ---------- */
function addedCatchup(group, date, start) {
  return state.extraItems.filter(function (x) { return x.catchup && x.catchup.group === group && x.date === date && x.start === start; })[0] || null;
}
/* my plan as "Gdzie odrobić?" compares it: without the make-up classes I added, so a class I took stays listed */
function withoutCatchups(byDate) {
  var out = {};
  Object.keys(byDate).forEach(function (d) { out[d] = byDate[d].filter(function (l) { return !l.catchup; }); });
  return out;
}
function addCatchup(subject, f, start, end) {
  state.extraItems = loadExtras();
  if (state.extraItems.length >= EXTRA_LIMIT) { toast('Możesz dodać do ' + EXTRA_LIMIT + ' zajęć'); return false; }
  var c = validCatchup({ group: f.group, type: f.type, n: f.n });
  if (!c) return false;
  state.extraItems.push({
    id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    title: subject, room: f.room && f.room !== '-' ? f.room : '', start: start, end: end,
    weekly: false, dow: null, date: f.date, from: todayIso(), catchup: c
  });
  store.set(extrasKey(), state.extraItems);
  applyExtras();
  toast('Dodano do planu');
  return true;
}
function removeExtra(id, msg) {
  state.extraItems = loadExtras().filter(function (x) { return x.id !== id; });
  store.set(extrasKey(), state.extraItems);
  applyExtras();
  toast(msg);
}
/* tapping an added make-up class in my plan */
function openAdded(id) {
  var item = state.extraItems.filter(function (x) { return x.id === id; })[0];
  if (!item || !item.catchup) return;
  openTool('Odrabianie: ' + item.title, function (body) {
    para(body, catchupLine(item.catchup) + '. ' + shortDate(item.date) + ', ' +
      item.start + '–' + item.end + (item.room ? ' · ' + item.room : '') + '.');
    para(body, 'Dodane z „Gdzie odrobić?”. Widzisz je tylko Ty w tej przeglądarce. Udział w zajęciach innej grupy uzgodnij z prowadzącym.', 'muted');
    var actions = body.appendChild(el('div', 'session-actions'));
    var open = actions.appendChild(el('a', 'dl primary', 'Otwórz w planie grupy ' + item.catchup.group));
    open.href = classUrl(item.catchup.group, item.date, item.start);
    open.id = 'addedOpen';
    var del = actions.appendChild(el('button', 'dl', 'Usuń z planu'));
    del.type = 'button';
    del.id = 'addedRemove';
    del.addEventListener('click', function () {
      sheetOut(tool);
      removeExtra(item.id, 'Usunięto z planu');
    });
  });
}
function hashValue(value) {
  return encodeURIComponent(String(value)).replace(/%3A/gi, ':').replace(/%2C/gi, ',');
}
function toolHash(tool, params) {
  var parts = [];
  Object.keys(params).forEach(function (key) {
    var value = params[key];
    if (value === undefined || value === null || value === '') return;
    parts.push(key + '=' + hashValue(value));
  });
  return '#' + tool + '=' + parts.join('&');
}
function replaceToolHash(tool, params) {
  var hash = toolHash(tool, params);
  if (location.hash === hash) return;
  history.replaceState(null, '', location.pathname + location.search + hash);
}
