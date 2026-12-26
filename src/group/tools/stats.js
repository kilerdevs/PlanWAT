/* only classes: reservations, breaks and session blocks are periods, not teaching */
function teachingPlan(plan) {
  var weeks = plan.weeks.map(function (w) {
    var days = {};
    DAY_ORDER.forEach(function (k) {
      days[k] = ((w.days && w.days[k]) || []).filter(isTeaching);
    });
    return { monday: w.monday, label: w.label, days: days };
  });
  return { meta: plan.meta, subjectColors: plan.subjectColors, weeks: weeks };
}
function openStats() {
  var st = PI.stats(teachingPlan(state.official));
  var all = PI.stats(state.official);
  var weeks = PI.weekStats(state.official);
  var hours = function (min) { return PI.fmtDuration(min); };
  openTool('Statystyki planu', function (body) {
    para(body, 'Tylko zajęcia dydaktyczne, bez rezerwacji sal, przerw i bloków sesji.', 'muted');
    var tiles = body.appendChild(el('div', 'tiles'));
    [[String(st.lessons), PI.plural(st.lessons, 'zajęcia', 'zajęcia', 'zajęć') + ' w semestrze'],
     [String(Math.round(st.minutes / 60)), PI.plural(Math.round(st.minutes / 60), 'godzina', 'godziny', 'godzin') + ' zajęć'],
     [String(Math.round(st.avgWeekMinutes / 6) / 10).replace('.', ',') + ' h', 'średnio na tydzień'],
     [String(st.subjects), PI.plural(st.subjects, 'przedmiot', 'przedmioty', 'przedmiotów')]].forEach(function (t) {
      var d = el('div', 'tile');
      d.appendChild(el('b', null, t[0]));
      d.appendChild(el('span', null, t[1]));
      tiles.appendChild(d);
    });

    var bars = function (title, rows) {
      h3(body, title);
      var max = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
      var ul = body.appendChild(el('ul', 'bars'));
      rows.forEach(function (r) {
        var li = el('li');
        li.appendChild(el('span', 'lbl', r.label));
        var tr = el('span', 'bar-track');
        tr.setAttribute('aria-hidden', 'true');
        var f = el('span', 'bar-fill');
        f.style.setProperty('--w', String(Math.round(r.value / max * 100)));
        tr.appendChild(f);
        li.appendChild(tr);
        li.appendChild(el('span', 'val', r.text));
        ul.appendChild(li);
      });
    };
    bars('Rodzaje zajęć', st.byType.map(function (t) {
      return { label: typeName(t.type), value: t.minutes, text: t.count + ' × · ' + hours(t.minutes) };
    }));
    bars('Godziny według dnia tygodnia', st.byDow.map(function (m, i) {
      return { label: DOW_PL[DAY_ORDER[i]], value: m, text: m ? hours(m) : '—' };
    }).filter(function (r, i) { return i < 5 || r.value; }));

    h3(body, 'Godziny w kolejnych tygodniach');
    if (!weeks.length) {
      para(body, 'Ten plan nie ma tygodni do pokazania.', 'muted');
    } else {
      var max = Math.max.apply(null, weeks.map(function (w) { return w.teachingMinutes; }).concat([1]));
      var cols = body.appendChild(el('div', 'cols'));
      cols.setAttribute('role', 'group');
      cols.setAttribute('aria-label', 'Godziny zajęć w ' + weeks.length + ' tygodniach; słupek otwiera ten tydzień planu, dane liczbowe w tabeli poniżej.');
      weeks.forEach(function (w, i) {
        var current = i === state.currentIndex - state.data.before;
        var label = 'Tydzień ' + (i + 1) + ' (' + w.label + '): ' + (w.teachingMinutes ? hours(w.teachingMinutes) : 'brak zajęć') +
          (current ? ', bieżący tydzień' : '') + '. Otwórz tydzień.';
        var c = cols.appendChild(el('button', current ? 'is-cur' : null));
        c.type = 'button';
        c.title = label;
        c.setAttribute('aria-label', label);
        if (current) c.setAttribute('aria-current', 'date');
        c.appendChild(el('span')).style.setProperty('--h', String(Math.round(w.teachingMinutes / max * 100)));
        c.addEventListener('click', function () { sheetOut(tool); setWeek(i + state.data.before); });
      });
      var axis = body.appendChild(el('div', 'cols-axis'));
      axis.appendChild(el('span', null, weeks[0].label.split('–')[0]));
      axis.appendChild(el('span', null, 'niebieski: bieżący tydzień'));
      axis.appendChild(el('span', null, weeks[weeks.length - 1].label.split('–')[0]));
    }
    var tgl = body.appendChild(el('button', 'link', 'Pokaż dane liczbowe'));
    tgl.type = 'button';
    tgl.setAttribute('aria-expanded', 'false');
    var table = el('table', 'data');
    table.hidden = true;
    var thead = table.appendChild(el('thead')).appendChild(el('tr'));
    ['Nr', 'Daty', 'Godziny', 'Egz.', 'Zal.'].forEach(function (t) { thead.appendChild(el('th', null, t)); });
    var tb = table.appendChild(el('tbody'));
    weeks.forEach(function (w, i) {
      var tr = tb.appendChild(el('tr'));
      tr.appendChild(el('td', null, String(i + 1)));
      tr.appendChild(el('td', null, w.label));
      tr.appendChild(el('td', null, w.teachingMinutes ? hours(w.teachingMinutes) : '—'));
      tr.appendChild(el('td', null, w.exams ? String(w.exams) : '—'));
      tr.appendChild(el('td', null, w.credits ? String(w.credits) : '—'));
    });
    body.appendChild(table);
    tgl.addEventListener('click', function () {
      table.hidden = !table.hidden;
      tgl.textContent = table.hidden ? 'Pokaż dane liczbowe' : 'Ukryj dane liczbowe';
      tgl.setAttribute('aria-expanded', String(!table.hidden));
    });

    var facts = function (title, rows) {
      h3(body, title);
      var dl = body.appendChild(el('dl', 'facts-list'));
      rows.forEach(function (r) {
        if (!r) return;
        var d = dl.appendChild(el('div'));
        d.append(el('dt', null, r[0]), el('dd', null, r[1].replace(/\((\S+) /, '($1\u00a0')));  /* "(pt 02.10)" stays in one piece */
      });
    };
    facts('W skrócie', [
      st.earliest && ['Najwcześniejszy początek', PI.hhmm(st.earliest.min) + ' (' + shortDate(st.earliest.date) + ')'],
      st.latest && ['Najpóźniejszy koniec', PI.hhmm(st.latest.min) + ' (' + shortDate(st.latest.date) + ')'],
      st.longest && ['Najdłuższy dzień', shortDate(st.longest.date) + ', ' + PI.hhmm(st.longest.start) + '–' + PI.hhmm(st.longest.end)],
      ['Dni na uczelni', String(st.days)],
      ['Tygodnie z zajęciami', st.activeWeeks + ' z ' + st.weekly.length],
      ['Okienka (od 30 min)', st.gapCount ? st.gapCount + ', łącznie ' + hours(st.gapMinutes) : 'brak'],
      st.topRoom && ['Najczęstsza sala', st.topRoom.room + ' (' + st.topRoom.count + ' ×)']
    ]);
    var other = all.minutes - st.minutes;
    if (other > 0) {
      facts('Poza zajęciami', [
        all.reservationMinutes && ['Rezerwacje sal', hours(all.reservationMinutes)],
        all.breakMinutes && ['Przerwy i święta', hours(all.breakMinutes)],
        all.sessionMinutes && ['Bloki sesji', hours(all.sessionMinutes)],
        ['Razem poza zajęciami', hours(other)]
      ]);
      para(body, 'Są w planie i w kalendarzu, ale nie liczą się do godzin ani do średniej.', 'muted');
    }
  });
}
