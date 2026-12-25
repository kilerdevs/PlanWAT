/* ---------- exam session: individual exams and credits, not the whole "Sesja ..." blocks ---------- */
function openSession(link) {
  if (!link || link.kind !== 'tool' || link.tool !== 'sesja') link = null;
  var p = (link && link.params) || {};
  var kind = ['all', 'exam', 'credit'].indexOf(p.kind) >= 0 ? p.kind : 'all';
  var past = p.past === '1';
  var remind = [0, 15, 30, 60, 1440].indexOf(Number(p.remind)) >= 0 ? Number(p.remind) : 15;
  var today = todayIso();
  var all = PI.session(state.data, today, { from: termDates()[0] });  /* the plan's dates and the student's own */
  function sessionParams() {
    var out = { kind: kind };
    if (past) out.past = '1';
    out.remind = String(remind);
    return out;
  }
  function daysAway(date) {
    var n = PI.dayNumber(date) - PI.dayNumber(today), days = Math.abs(n) + ' ' + PI.plural(Math.abs(n), 'dzień', 'dni', 'dni');
    return n === 0 ? 'dziś' : n === 1 ? 'jutro' : n > 1 ? 'za ' + days : days + ' temu';
  }
  /* back from the form: the sheet as it was, with the new date in it */
  function reopen() {
    openSession({ kind: 'tool', tool: 'sesja', params: sessionParams() });
    $('sessionAdd').focus({ preventScroll: true });
  }
  function refocus(id) {
    var row = $(id);
    var on = row && row.querySelector('[aria-pressed="true"]');
    if (on) on.focus({ preventScroll: true });
  }
  function draw() {
    replaceToolHash('sesja', sessionParams());
    openTool('Sesja egzaminacyjna', function (body) {
      if (state.sessionRanges.length) {
        var ranges = state.sessionRanges.map(function (r) {
          return r.label + ': ' + shortDate(r.from) + (r.from === r.to ? '' : ' – ' + shortDate(r.to));
        });
        para(body, 'Sesja w planie: ' + ranges.join(' · ') + '.', 'muted');
      }
      var soon = all.filter(function (x) { return x.date > today || (x.date === today && toMin(x.end) > nowMinutes()); })[0];
      if (soon) {
        var lead = body.appendChild(myRow('div', 'session-next', soon.subject,
          [shortDate(soon.date), soon.start + '–' + soon.end, roomOf(soon), EXTRA_KINDS[soon.kind]]));
        lead.querySelector('.my-main').prepend(el('span', null, 'Najbliższy termin ' + daysAway(soon.date)));
      }
      body.appendChild(evenChoices(choices('Rodzaj', 'sessionKind',
        [['all', 'Wszystkie'], ['exam', 'Egzaminy'], ['credit', 'Zaliczenia']], kind,
        function (v) { kind = v; draw(); refocus('sessionKind'); })));

      var pastLabel = body.appendChild(el('label', 'check'));
      var pastCb = pastLabel.appendChild(el('input'));
      pastCb.type = 'checkbox';
      pastCb.id = 'sessionPast';
      pastCb.checked = past;
      pastLabel.appendChild(document.createTextNode('Pokaż minione terminy'));
      pastCb.addEventListener('change', function () { past = pastCb.checked; draw(); var again = $('sessionPast'); if (again) again.focus(); });

      var items = all.filter(function (x) {
        if (!past && x.date < today) return false;
        return kind === 'all' || x.kind === kind;
      });

      if (!items.length) {
        var empty = para(body, past ? 'Brak terminów tego rodzaju w planie.' : 'Brak nadchodzących terminów tego rodzaju w planie.', 'muted');
        empty.setAttribute('role', 'status');
      } else {
        var ul = body.appendChild(el('ul', 'mylist'));
        items.forEach(function (x) {
          var typeText = typeName(x.type), kindLabel = EXTRA_KINDS[x.kind];
          // the tag already names the kind: the type is repeated only when it says something else
          var li = ul.appendChild(dateRow(x.date < today ? ' is-past' : '', x.date, x.subject,
            [x.start + '–' + x.end, typeText !== kindLabel && typeText, roomOf(x)]));
          var side = li.appendChild(el('span', 'my-side'));
          side.append(el('span', 'tag', kindLabel), el('span', null, daysAway(x.date)));
          var own = x.extra && state.extraItems.filter(function (it) { return it.id === x.extra; })[0];
          if (own) {
            var edit = li.querySelector('.my-main').appendChild(el('span', 'my-acts')).appendChild(el('button', 'link', 'Edytuj'));
            edit.type = 'button';
            edit.setAttribute('aria-label', 'Edytuj mój termin: ' + x.subject);
            edit.addEventListener('click', function () { openExtras(own, reopen); });
          }
        });
      }
      var add = body.appendChild(el('button', 'dl', 'Dodaj egzamin lub zaliczenie'));
      add.type = 'button';
      add.id = 'sessionAdd';
      add.addEventListener('click', function () {
        openExtras({ id: null, title: '', room: '', start: '10:00', end: '12:00', weekly: false, kind: kind === 'credit' ? 'credit' : 'exam', date: today, from: today }, reopen);
      });
      para(body, 'W planie może brakować terminów poprawkowych i ustnych. Sprawdź je w e‑dziekanacie i dopisz tutaj.');

      h3(body, 'Kalendarz');
      para(body, 'Same egzaminy i zaliczenia, bez zwykłych zajęć. Plik nie aktualizuje się sam.', 'muted');
      body.appendChild(evenChoices(choices('Przypomnienie', 'sessionRemind',
        [[0, 'Brak przypomnienia'], [15, '15 min'], [30, '30 min'], [60, '1 h'], [1440, '1 dzień']], remind,
        function (v) {
          remind = Number(v);
          replaceToolHash('sesja', sessionParams());
        }), ['Brak', '15 min', '30 min', '1 h', '1 dzień']));
      var future = all.filter(function (x) {
        return x.date >= today && (kind === 'all' || x.kind === kind);
      });
      var dl = body.appendChild(el('button', 'dl primary'));
      dl.type = 'button';
      dl.append(icon('download'), 'Pobierz terminy (.ics)');
      dl.id = 'sessionDownload';
      dl.disabled = !future.length;
      dl.addEventListener('click', function () {
        var lessons = future.map(function (x) {
          return { date: x.date, start: x.start, end: x.end, subject_full: x.subject, type_full: typeName(x.type), room: x.room };
        });
        var suffix = kind === 'exam' ? 'egzaminy' : kind === 'credit' ? 'zaliczenia' : 'egzaminy-i-zaliczenia';
        downloadIcs(lessons, suffix + '-' + groupCode().replace(/[^\w.-]+/g, '-') + '.ics', remind ? [remind] : []);
      });
    });
  }
  draw();
}
