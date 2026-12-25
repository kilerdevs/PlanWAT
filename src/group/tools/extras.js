/* ---------- my own extra classes ---------- */
/* the list of own classes; with `first` its form opens on that entry, and `back` says where to go when it is done */
function openExtras(first, back) {
  var editing = first ? JSON.parse(JSON.stringify(first)) : null;
  function defaultTimes() {
    var d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    var s = Math.ceil((m + 10) / 15) * 15;
    if (s < 8 * 60 || s > 19 * 60) s = 16 * 60;
    return { start: PI.hhmm(s), end: PI.hhmm(Math.min(23 * 60, s + 90)) };
  }
  function schedule(item) {
    return item.weekly
      ? DOW_PL[DAY_ORDER[item.dow]] + ', ' + item.start + '–' + item.end + ' · co tydzień'
      : shortDate(item.date) + ', ' + item.start + '–' + item.end;
  }
  function conflictsOf(item) {
    var out = [], dates = extraDates(item), seen = {};
    dates.forEach(function (iso) {
      (state.byDate[iso] || []).forEach(function (l) {
        if (l.extra === item.id || isReservation(l) || !isShownLesson(l)) return;
        if (toMin(l.start) < toMin(item.end) && toMin(l.end) > toMin(item.start) && !seen[l.date + l.start + l.subject_full]) {
          seen[l.date + l.start + l.subject_full] = 1;
          out.push({ date: iso, lesson: l });
        }
      });
    });
    return out;
  }
  function drawForm(body, draft) {
    var weekly = !!draft.weekly, kind = EXTRA_KINDS[draft.kind] ? draft.kind : '';
    var form = body.appendChild(el('div', 'extra-form'));
    form.appendChild(evenChoices(choices('Rodzaj', 'extraKind', [['', 'Zajęcia'], ['exam', 'Egzamin'], ['credit', 'Zaliczenie']], kind,
      function (v) { kind = v; refresh(); })));
    var title = el('input');
    title.type = 'text';
    title.id = 'extraTitle';
    title.maxLength = 80;
    title.value = draft.title || '';
    title.autocomplete = 'off';
    form.appendChild(field('Nazwa', title));
    var room = el('input');
    room.type = 'text';
    room.id = 'extraRoom';
    room.maxLength = 40;
    room.value = draft.room || '';
    room.placeholder = 'np. 314 S';
    room.autocomplete = 'off';

    var weeklyLabel = form.appendChild(el('label', 'check'));
    var weeklyCb = weeklyLabel.appendChild(el('input'));
    weeklyCb.type = 'checkbox';
    weeklyCb.id = 'extraWeekly';
    weeklyCb.checked = weekly;
    weeklyLabel.appendChild(document.createTextNode('Co tydzień, do końca semestru'));

    var dateIn = el('input');
    dateIn.type = 'date';
    dateIn.id = 'extraDate';
    /* exams outlast the semester, and between two of them the next one is already on show: 12 weeks each way (stretch) */
    var term = termDates(), early = isoOf(addDays(isoToLocalDate(term[0]), -84)), now = todayIso();
    dateIn.min = now > term[0] ? term[0] : now > early ? now : early;
    dateIn.max = isoOf(addDays(isoToLocalDate(term[1]), 84));
    var badDay = 'Wybierz dzień od ' + fmtFullDate(dateIn.min) + ' do ' + fmtFullDate(dateIn.max) + '.';
    dateIn.value = draft.date || todayIso();
    var dateField = field('Dzień', dateIn);
    form.appendChild(dateField);
    var dowWrap = choices('Dzień tygodnia', 'extraDow',
      DAY_ORDER.map(function (k, i) { return [i, DOW_PL[k]]; }), draft.dow == null ? dowIndex(todayIso()) : draft.dow,
      function (v) {
        draft.dow = Number(v);
        refresh();
        var row = $('extraDow');
        var on = row && row.querySelector('[aria-pressed="true"]');
        if (on) on.focus({ preventScroll: true });
      });
    form.appendChild(dowWrap);
    // seven short days on one even row (full names wrapped onto two uneven lines); the full name stays the label
    evenChoices(dowWrap, DOW_SHORT.map(function (d) { return d[0].toUpperCase() + d.slice(1); }));
    var times = form.appendChild(el('div', 'fields'));
    var start = el('input');
    start.type = 'time';
    start.id = 'extraStart';
    start.step = 300;
    start.value = draft.start;
    var end = el('input');
    end.type = 'time';
    end.id = 'extraEnd';
    end.step = 300;
    end.value = draft.end;
    times.appendChild(field('Od', start));
    times.appendChild(field('Do', end));
    form.appendChild(field('Sala (opcjonalnie)', room));
    var warn = form.appendChild(el('p', 'form-warn'));
    warn.id = 'extraWarn';
    warn.setAttribute('role', 'status');

    function current() {
      return {
        id: draft.id,
        title: title.value.replace(/\s+/g, ' ').trim(),
        room: room.value.replace(/\s+/g, ' ').trim(),
        start: start.value,
        end: end.value,
        weekly: !kind && weeklyCb.checked,
        kind: kind || null,
        dow: draft.dow == null ? dowIndex(todayIso()) : Number(draft.dow),
        date: dateIn.value,
        from: draft.from || todayIso()
      };
    }
    function refresh() {
      weekly = !kind && weeklyCb.checked;  /* an exam has a date, never a weekday */
      weeklyLabel.hidden = !!kind;
      $('toolTitle').textContent = (changing ? 'Edytuj ' : kind ? 'Nowy ' : 'Nowe ') + (kind ? 'termin' : 'zajęcia');
      save.textContent = changing ? 'Zapisz zmiany' : kind ? 'Dodaj termin' : 'Dodaj zajęcia';
      title.placeholder = kind ? 'np. Matematyka II' : 'np. SKS, konsultacje, projekt';
      dateField.hidden = weekly;
      dowWrap.hidden = !weekly;
      var item = current();
      // one thing at a time, in plain words: what is still missing, or why the hours do not work
      if (!validClock(item.start) || !validClock(item.end)) {
        warn.className = 'form-warn';
        warn.textContent = 'Podaj godzinę początku i końca.';
        return;
      }
      if (item.start >= item.end) {
        warn.className = 'form-warn clash';
        warn.textContent = 'Koniec musi być później niż początek.';
        return;
      }
      if (!item.weekly && (!item.date || item.date < dateIn.min || item.date > dateIn.max)) {
        warn.className = 'form-warn clash';
        warn.textContent = badDay;
        return;
      }
      var list = conflictsOf(item);
      if (!list.length) {
        warn.className = 'form-warn';
        warn.textContent = item.weekly ? 'Brak kolizji z Twoimi zajęciami w tym semestrze.' : 'Brak kolizji z Twoimi zajęciami tego dnia.';
      } else {
        warn.className = 'form-warn clash';
        var first = list[0];
        warn.textContent = 'Koliduje z ' + list.length + ' ' + PI.plural(list.length, 'zajęciem', 'zajęciami', 'zajęciami') +
          ': ' + subjectLabel(first.lesson) + ' (' + shortDate(first.date) + ', ' + first.lesson.start + '–' + first.lesson.end + ')' +
          (list.length > 1 ? ' i innymi.' : '.');
      }
    }
    weeklyCb.addEventListener('change', refresh);
    [title, room, dateIn, start, end].forEach(function (inp) { inp.addEventListener('input', refresh); });
    var actions = form.appendChild(el('div', 'session-actions'));
    // "Add" opens the form with a blank draft (no id): only a saved entry is being changed
    var changing = !!(editing && editing.id);
    var save = actions.appendChild(el('button', 'dl primary'));
    save.type = 'button';
    save.id = 'extraSave';
    save.addEventListener('click', function () {
      var item = current();
      if (!item.title) { toast('Podaj nazwę zajęć'); title.focus(); return; }
      if (!validClock(item.start) || !validClock(item.end) || item.start >= item.end) { toast('Godzina końca musi być późniejsza'); start.focus(); return; }
      if (!item.weekly && (!item.date || item.date < dateIn.min || item.date > dateIn.max)) { toast(badDay); dateIn.focus(); return; }
      if (!changing && state.extraItems.length >= EXTRA_LIMIT) { toast('Możesz dodać do ' + EXTRA_LIMIT + ' zajęć'); return; }
      if (!item.id) item.id = 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      if (editing) {
        var at = state.extraItems.map(function (x) { return x.id; }).indexOf(editing.id);
        if (at >= 0) state.extraItems[at] = item; else state.extraItems.push(item);
      } else state.extraItems.push(item);
      store.set(extrasKey(), state.extraItems);
      applyExtras();
      toast(changing ? 'Zapisano zmiany' : item.kind ? 'Dodano termin' : 'Dodano zajęcia');
      editing = null;
      if (back) { back(); return; }
      draw();
      var next = $('extraList') ? $('extraList').querySelector('.link') : $('extraAdd');
      if (next) next.focus({ preventScroll: true });
    });
    var cancel = actions.appendChild(el('button', 'link', 'Anuluj'));
    cancel.type = 'button';
    cancel.id = 'extraCancel';
    cancel.addEventListener('click', function () {
      editing = null;
      if (back) { back(); return; }
      draw();
      var add = $('extraAdd');
      if (add) add.focus({ preventScroll: true });
    });
    refresh();
  }
  function draw() {
    openTool('Moje dodatkowe zajęcia', function (body) {
      if (editing) {
        var draft = JSON.parse(JSON.stringify(editing));
        drawForm(body, draft);
        return;
      }
      para(body, 'SKS, konsultacje, projekt, własny egzamin albo odrabianie z „Gdzie odrobić?”. Widzisz je tylko Ty, w tej przeglądarce. Nie liczą się do statystyk ani porównań.');
      if (!state.extraItems.length) {
        para(body, 'Nie masz jeszcze dodatkowych zajęć.');
      } else {
        var ul = body.appendChild(el('ul', 'mylist'));
        ul.id = 'extraList';
        var today = todayIso();
        var isPast = function (x) { return !x.weekly && x.date < today; };
        /* weekly ones by weekday, then dates to come, then past ones */
        var order = function (x) { return (x.weekly ? '0' + x.dow : (isPast(x) ? '2' : '1') + x.date) + x.start; };
        state.extraItems.slice().sort(function (a, b) { return order(a) < order(b) ? -1 : 1; }).forEach(function (item) {
          var li = myRow('li', 'extra-item' + (isPast(item) ? ' is-past' : ''), item.title, [schedule(item), item.room]);
          var info = li.querySelector('.my-main');
          if (item.catchup) info.appendChild(el('span', null, 'Odrabianie · ' + catchupLine(item.catchup)));
          if (item.kind) li.appendChild(el('span', 'my-side')).appendChild(el('span', 'tag', EXTRA_KINDS[item.kind]));
          var actions = info.appendChild(el('span', 'my-acts'));
          if (item.catchup) {
            /* no Edytuj: a make-up class is another group's real class, its time is not mine to change */
            var go = actions.appendChild(el('a', 'link', 'Otwórz'));
            go.href = classUrl(item.catchup.group, item.date, item.start);
            go.setAttribute('aria-label', 'Otwórz w planie grupy ' + item.catchup.group + ': ' + item.title);
          }
          var edit = actions.appendChild(el('button', 'link', 'Edytuj'));
          edit.hidden = !!item.catchup;
          edit.type = 'button';
          edit.setAttribute('aria-label', 'Edytuj ' + item.title);
          edit.addEventListener('click', function () {
            editing = JSON.parse(JSON.stringify(item));
            draw();
            var title = $('extraTitle');
            if (title) title.focus({ preventScroll: true });
          });
          var del = actions.appendChild(el('button', 'link', 'Usuń'));
          del.type = 'button';
          del.setAttribute('aria-label', 'Usuń ' + item.title);
          del.addEventListener('click', function () {
            if (!window.confirm('Usunąć „' + item.title + '”?')) return;
            state.extraItems = state.extraItems.filter(function (x) { return x.id !== item.id; });
            store.set(extrasKey(), state.extraItems);
            applyExtras();
            toast('Usunięto zajęcia');
            draw();
            var next = $('extraList') ? $('extraList').querySelector('.link') : $('extraAdd');
            if (next) next.focus({ preventScroll: true });
          });
          ul.appendChild(li);
        });
      }
      var add = body.appendChild(el('button', 'dl', 'Dodaj zajęcia'));
      add.type = 'button';
      add.id = 'extraAdd';
      add.addEventListener('click', function () {
        var t = defaultTimes();
        editing = { id: null, title: '', room: '', start: t.start, end: t.end, weekly: true, dow: dowIndex(todayIso()), date: todayIso(), from: todayIso() };
        draw();
        var title = $('extraTitle');
        if (title) title.focus({ preventScroll: true });
      });
    });
  }
  draw();
}
