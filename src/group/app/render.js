/* ---------- rendering ---------- */
function render() {
  var d = state.data;
  var week = d.weeks[state.weekIndex];
  var monday = isoToLocalDate(week.monday);
  var today = todayIso();
  var first = !state.booted;

  $('weekLabel').textContent = week.label;
  markSemWeek();

  var meta = $('weekMeta');
  meta.replaceChildren();
  var total = weekLessonCount(week);
  meta.appendChild(document.createTextNode(weekName(state.weekIndex)));
  if (total) meta.appendChild(document.createTextNode(' · ' + blocks(total)));

  $('prevBtn').disabled = state.weekIndex === 0;
  $('nextBtn').disabled = state.weekIndex === d.weeks.length - 1;
  $('todayBtn').classList.toggle('show', state.weekIndex !== state.currentIndex);

  var body = $('weekBody');
  body.replaceChildren();
  body.classList.remove('is-entering');
  body.setAttribute('data-dir', state.dir > 0 ? 'next' : state.dir < 0 ? 'prev' : 'none');

  var off = 0;
  if (!total) {
    /* an unpublished plan is already said by #staleNotice in the stack: the week only shows that it is empty */
    var banner = el('div', 'session-banner');
    banner.appendChild(icon('calendar-x'));
    var txt = el('span');
    txt.appendChild(document.createTextNode('Brak zajęć w tym tygodniu. '));
    txt.appendChild(el('b', null, 'Sprawdź e-dziekanat'));
    txt.appendChild(document.createTextNode(' na terminy dodatkowe i zmiany.'));
    banner.appendChild(txt);
    body.appendChild(banner);
    off = 1;
  }

  /* grid rows: one per distinct start time in this week, so blocks line up across days */
  var starts = [];
  state.days.forEach(function (k) {
    ((week.days && week.days[k]) || []).forEach(function (ev) {
      if (starts.indexOf(ev.start) < 0) starts.push(ev.start);
    });
  });
  starts.sort();

  var col = 0;
  state.days.forEach(function (dayKey) {
    // a week without a single class says so once, in the banner above: a row of day names each reading
    // "Brak zajęć" under it only repeats that (the columns still count, so the grid keeps its shape)
    if (!total) { col++; return; }
    var dt = addDays(monday, DAY_ORDER.indexOf(dayKey));
    var dtIso = isoOf(dt);
    var raw = (week.days && week.days[dayKey]) || [];
    var lessons = raw.filter(isShownLesson);
    var marks = raw.filter(function (l) { return isBreakLesson(l) || isSessionLesson(l); });
    var dayDiv = el('div', 'day');
    col++;
    dayDiv.style.setProperty('--col', String(col));
    if (dtIso === today) dayDiv.classList.add('is-today');
    else if (dtIso < today) dayDiv.classList.add('is-past');
    dayDiv.appendChild(el('div', 'colbg'));

    var head = el('div', 'dayhead');
    head.appendChild(el('h2', 'dow', DOW_PL[dayKey]));
    var sub = el('span', 'dsub');
    sub.appendChild(el('span', 'date', fmtDayDate(dt)));
    if (lessons.length) sub.appendChild(el('span', 'count', blocks(lessons.length)));
    else if (!marks.length) sub.appendChild(el('span', 'empty-day', 'Brak zajęć'));  /* a break says it already */
    if (marks.length) sub.appendChild(el('span', 'day-note', marks.some(isBreakLesson) ? 'Przerwa' : 'Sesja'));
    appendDayMap(sub, dtIso, lessons);
    head.appendChild(sub);
    if (dtIso === today) {
      var pill = el('span', 'today-pill');
      pill.appendChild(el('span', 'dot'));
      pill.appendChild(document.createTextNode('Dziś'));
      head.appendChild(pill);
    }
    dayDiv.appendChild(head);

    if (!lessons.length) {
      dayDiv.classList.add('is-empty');
    } else {
      var group = el('div', 'group');
      var dayGaps = window.PlanInsights.gaps(lessons, GAP_MIN);
      lessons.forEach(function (ev, li) {
        var row = lessonRow(ev, dtIso);
        var rowIdx = starts.indexOf(ev.start);
        group.appendChild(row);
        appendGap(group, dayGaps, lessons, li);
        /* desktop: a row for the classes of one hour, then one for the breaks after them */
        [row, row.nextElementSibling].filter(Boolean).forEach(function (x, k) {
          x.style.setProperty('--row', String(2 * rowIdx + 1 + k));
          if (!first || !isGrid()) return;
          x.classList.add('enter');
          x.style.setProperty('--d', String(6 + (col - 1) + rowIdx * 0.5));
        });
      });
      dayDiv.appendChild(group);
    }
    if (first && isGrid()) {
      head.classList.add('enter');
      head.style.setProperty('--d', String(6 + (col - 1)));
    }
    body.appendChild(dayDiv);
  });

  body.style.setProperty('--cols', String(col));
  body.style.setProperty('--off', String(off));
  body.style.setProperty('--trows', String(1 + off + Math.max(2 * starts.length, 1)));

  applyFocus();
  updateLive(true);
  prepareReveal(first);
  watchPings();
}

/* looping pings rest while their element is off-screen */
var pingIO = null;
function watchPings() {
  if (!('IntersectionObserver' in window)) return;
  if (!pingIO) {
    pingIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('calm', !en.isIntersecting); });
    });
  }
  pingIO.disconnect();
  pingIO.observe($('live'));
  var nowRow = $('weekBody').querySelector('.lesson.is-now');
  if (nowRow) pingIO.observe(nowRow);
}
