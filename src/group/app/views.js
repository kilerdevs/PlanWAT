/* ---------- views: week, list, month ---------- */
/* the hint line under the plan names the keys (or the gesture) of the view on screen */
var HINT_KEYS = {
  week: [[['\u2190', '\u2192'], 'zmieniają tydzień'], [['T'], 'bieżący tydzień'], [['Esc'], 'czyści wyróżnienie']],
  month: [[['\u2190', '\u2192'], 'zmieniają miesiąc'], [['T'], 'bieżący miesiąc'], [['Esc'], 'czyści wyróżnienie']],
  list: [[['T'], 'bieżące zajęcia'], [['Esc'], 'czyści wyróżnienie']]
};
var HINT_TOUCH = { week: 'Przesuń palcem w bok, aby zmienić tydzień', month: 'Dotknij dnia, aby zobaczyć jego tydzień', list: '' };
function updateHint() {
  var hint = $('pageHint');
  var kb = hint.querySelector('.kb');
  kb.replaceChildren();
  HINT_KEYS[state.view].forEach(function (h, i) {
    if (i) kb.appendChild(document.createTextNode(' \u00b7 '));
    h[0].forEach(function (k, j) {
      if (j) kb.appendChild(document.createTextNode(' '));
      kb.appendChild(el('kbd', null, k));
    });
    kb.appendChild(document.createTextNode(' ' + h[1]));
  });
  var touch = hint.querySelector('.touch');
  touch.textContent = HINT_TOUCH[state.view];
  touch.hidden = !HINT_TOUCH[state.view];
}
function setView(v, keepScroll) {
  if (['week', 'list', 'month'].indexOf(v) < 0) v = 'week';
  var changed = state.booted && state.view !== v;
  state.view = v;
  document.body.setAttribute('data-view', v);
  var btns = $('viewSeg').querySelectorAll('button');
  for (var i = 0; i < btns.length; i++) {
    btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-view') === v));
    if (btns[i].getAttribute('data-view') === v) setPill($('viewSeg'), btns[i]);
  }
  $('listView').hidden = v !== 'list';
  $('monthView').hidden = v !== 'month';
  if (v === 'list') renderList(); else $('listView').replaceChildren();
  if (v === 'month') renderMonth();
  /* the view that comes in settles in softly; the first one at load is part of the page entrance */
  if (changed) settleIn($(v === 'week' ? 'weekBody' : v + 'View'));
  store.set('view', v);
  updateHint();
  applyFocus();
  updateLive(true);
  if (!keepScroll && window.scrollY > $('hero').offsetHeight) window.scrollTo({ top: $('hero').offsetHeight, behavior: 'auto' });
}

function dayBlock(iso, lessons, label, rel) {
  var today = todayIso();
  var raw = lessons;
  lessons = raw.filter(isShownLesson);
  var marks = raw.filter(function (l) { return isBreakLesson(l) || isSessionLesson(l); });
  var dayDiv = el('div', 'day');
  if (iso === today) dayDiv.classList.add('is-today');
  else if (iso < today) dayDiv.classList.add('is-past');
  var head = el('div', 'dayhead');
  head.appendChild(el('h2', 'dow')).append(rel ? el('span', 'rel', rel + ' · ') : '', label);
  var sub = el('span', 'dsub');
  sub.appendChild(el('span', 'date', fmtDayDate(isoToLocalDate(iso))));
  sub.appendChild(el('span', 'count', blocks(lessons.length)));
  if (marks.length) sub.appendChild(el('span', 'day-note', marks.some(isBreakLesson) ? 'Przerwa' : 'Sesja'));
  appendDayMap(sub, iso, lessons);
  head.appendChild(sub);
  dayDiv.appendChild(head);
  var group = el('div', 'group');
  var dayGaps = PI.gaps(lessons, GAP_MIN);
  lessons.forEach(function (ev, li) {
    group.appendChild(lessonRow(ev, iso));
    appendGap(group, dayGaps, lessons, li);
  });
  dayDiv.appendChild(group);
  return dayDiv;
}

function renderList() {
  var box = $('listView');
  box.replaceChildren();
  var today = todayIso(), tomorrow = isoOf(addDays(isoToLocalDate(today), 1));
  var dates = Object.keys(state.byDate).filter(function (d) {
    return (state.byDate[d] || []).some(isShownLesson);
  }).sort();
  var past = dates.filter(function (d) { return d < today; });
  if (past.length) {
    var t = el('button', 'link past-toggle', state.showPast ? 'Ukryj odbyte' : 'Pokaż odbyte (' + past.length + ' ' + PI.plural(past.length, 'dzień', 'dni', 'dni') + ')');
    t.type = 'button';
    t.setAttribute('aria-expanded', String(!!state.showPast));
    t.addEventListener('click', function () {
      state.showPast = !state.showPast;
      renderList();
      applyFocus();
      box.querySelector('.past-toggle').focus({ preventScroll: true });
    });
    box.appendChild(t);
  }
  var shown = state.showPast ? dates : dates.filter(function (d) { return d >= today; });
  if (!shown.length) {
    var b = el('div', 'session-banner');
    b.appendChild(icon('calendar-x'));
    b.appendChild(el('span', null, 'Brak nadchodzących zajęć w tym semestrze. Terminy dodatkowe sprawdzisz w e-dziekanacie.'));
    box.appendChild(b);
    return;
  }
  shown.forEach(function (iso) {
    box.appendChild(dayBlock(iso, state.byDate[iso], DOW_PL[DAY_ORDER[dowIndex(iso)]], iso === today ? 'Dziś' : iso === tomorrow ? 'Jutro' : ''));
  });
  updateLive(true);
}

function monthBounds() {
  var weeks = state.data.weeks;
  var first = isoToLocalDate(weeks[0].monday), last = addDays(isoToLocalDate(weeks[weeks.length - 1].monday), 6);
  return { first: first.getFullYear() * 12 + first.getMonth(), last: last.getFullYear() * 12 + last.getMonth() };
}
/* months slide the way weeks do: towards the side of the arrow that was pressed */
function showMonth(target) {
  var b = monthBounds();
  target = Math.max(b.first, Math.min(b.last, target));
  if (target === state.month) return;
  var dir = target > state.month ? 1 : -1;
  state.month = target;
  renderMonth();
  $('monthView').setAttribute('data-dir', dir > 0 ? 'next' : 'prev');
  restartAnim($('monthGrid'), 'is-entering');
  restartAnim($('monthTitle'), 'is-entering');
}
function thisMonth() { var t = window.PlanICS.now(); return t.getFullYear() * 12 + t.getMonth(); }
function renderMonth() {
  var bounds = monthBounds();
  if (state.month == null) state.month = Math.max(bounds.first, Math.min(bounds.last, thisMonth()));
  var y = Math.floor(state.month / 12), m = state.month % 12;
  $('monthTitle').textContent = MONTHS_PL[m] + ' ' + y;
  $('monthPrev').disabled = state.month <= bounds.first;
  $('monthNext').disabled = state.month >= bounds.last;
  var grid = $('monthGrid');
  grid.replaceChildren();
  DOW_MONTH.forEach(function (d) { grid.appendChild(el('span', 'mh', d)); });
  var today = todayIso();
  PI.monthGrid(y, m).forEach(function (week) {
    week.forEach(function (iso) {
      var cell = el('button', 'mday');
      cell.type = 'button';
      if (!iso) { cell.disabled = true; cell.setAttribute('aria-hidden', 'true'); cell.tabIndex = -1; grid.appendChild(cell); return; }
      var d = isoToLocalDate(iso);
      var list = (state.byDate[iso] || []).filter(isShownLesson);
      cell.appendChild(el('span', 'mnum', String(d.getDate())));
      /* The cell is named by its own text (visible day and count, hidden month, weekday and "dziś") rather than an
         aria-label, so its name always contains what it shows and voice control finds it (WCAG 2.5.3). */
      cell.appendChild(el('span', 'vh', ' ' + MONTHS_PL_SHORT[d.getMonth()] + ', ' + DOW_PL[DAY_ORDER[dowIndex(iso)]] +
        (list.length ? ': ' : ': brak zajęć')));
      if (iso === today) cell.classList.add('is-today');
      else if (iso < today) cell.classList.add('is-past');
      var wi = weekIndexOf(iso);
      if (wi < 0) cell.disabled = true;
      if (state.focus && !list.some(function (l) { return l.subject_full === state.focus; })) cell.classList.add('is-dim');
      if (list.length) {
        var dots = el('span', 'mdots');
        var seen = {};
        list.forEach(function (l) {
          if (seen[l.subject_full] || Object.keys(seen).length >= 6) return;
          seen[l.subject_full] = 1;
          var dot = el('span');
          dot.style.setProperty('--c', safeColor(state.data.subjectColors[l.subject_full]));
          dots.appendChild(dot);
        });
        cell.appendChild(dots);
        var mc = el('span', 'mcount', String(list.length));
        mc.appendChild(el('span', 'mword', ' ' + blocks(list.length).replace(/^\d+ /, '')));
        cell.appendChild(mc);
      }
      if (iso === today) cell.appendChild(el('span', 'vh', ', dziś'));
      cell.addEventListener('click', function () {
        setView('week', true);
        setWeek(wi, null, function () {
          var day = $('weekBody').querySelectorAll('.day')[state.days.indexOf(DAY_ORDER[dowIndex(iso)])];
          var target = isGrid() || !day ? $('nav') : day;
          target.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
        });
      });
      grid.appendChild(cell);
    });
  });
}
