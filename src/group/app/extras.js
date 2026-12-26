/* ---------- personal extra classes (stored only in this browser, per group and term) ---------- */
var EXTRA_LIMIT = 30;
var EXTRA_COLORS = ['#bf5af2', '#ff9f0a', '#30d158', '#64d2ff', '#ff375f', '#5e5ce6'];
var EXTRA_KINDS = { exam: 'Egzamin', credit: 'Zaliczenie' };  /* an own class may be a date for the session sheet */
function extrasKey() { return 'extras:' + hideKey(); }
function validClock(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || '')); }
function validExtra(x) {
  if (!x || typeof x !== 'object') return false;
  var title = String(x.title || '').replace(/\s+/g, ' ').trim();
  if (!title || title.length > 80) return false;
  if (!validClock(x.start) || !validClock(x.end) || x.start >= x.end) return false;
  if (x.weekly) return Number(x.dow) >= 0 && Number(x.dow) <= 6 && Math.floor(Number(x.dow)) === Number(x.dow);
  return /^\d{4}-\d{2}-\d{2}$/.test(String(x.date || ''));
}
/* a make-up class added from "Gdzie odrobić?": which group holds it, and its type and meeting number */
function validCatchup(c) {
  if (!c || typeof c !== 'object' || !/^[\w.-]{1,40}$/.test(String(c.group || ''))) return null;
  var n = Number(c.n);
  if (!(n >= 1) || Math.floor(n) !== n) return null;
  return { group: String(c.group), type: String(c.type || '').slice(0, 40), n: n };
}
function loadExtras() {
  var list = store.get(extrasKey(), state.extraItems);  /* read again before each change: another tab may have saved */
  if (!Array.isArray(list)) return [];
  return list.filter(validExtra).slice(0, EXTRA_LIMIT).map(function (x) {
    return {
      id: String(x.id || ('x' + Math.random().toString(36).slice(2, 9))),
      title: String(x.title).replace(/\s+/g, ' ').trim(),
      room: String(x.room || '').trim(),
      start: x.start,
      end: x.end,
      weekly: !!x.weekly,
      dow: x.weekly ? Number(x.dow) : null,
      date: x.weekly ? null : x.date,
      from: x.from || todayIso(),
      kind: !x.weekly && EXTRA_KINDS[x.kind] ? x.kind : null,
      catchup: x.weekly ? null : validCatchup(x.catchup)
    };
  });
}
function extraColor(title) {
  var h = 0;
  for (var i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) | 0;
  return EXTRA_COLORS[Math.abs(h) % EXTRA_COLORS.length];
}
function extraDates(item) {
  if (!item.weekly) return [item.date];
  var out = [], from = item.from || todayIso();
  (state.official ? state.official.weeks : []).forEach(function (w) {
    var iso = isoOf(addDays(isoToLocalDate(w.monday), item.dow));
    if (iso >= from) out.push(iso);
  });
  return out;
}
function extraLesson(item, iso) {
  return {
    date: iso,
    start: item.start,
    end: item.end,
    subject_full: item.title,
    type_full: EXTRA_KINDS[item.kind] || 'Moje zajęcia',
    room: item.room || '-',
    extra: item.id,
    catchup: item.catchup || null
  };
}
/* the official plan plus the student's own classes, as a new plan object (the official one is never changed) */
function withExtras(base, items) {
  var colors = {}, extraTitles = [], officialNames = base.subjectColors || {};
  Object.keys(officialNames).forEach(function (k) { colors[k] = officialNames[k]; });
  items.forEach(function (it) {
    if (!colors[it.title]) colors[it.title] = extraColor(it.title);
    if (!Object.prototype.hasOwnProperty.call(officialNames, it.title) && extraTitles.indexOf(it.title) < 0) extraTitles.push(it.title);
  });
  /* keep the shape of the official plan: an empty week must stay empty for the "not published" check,
     and a day key is created only when the student actually adds something to that day */
  var all = PI.stretch(base.weeks, items.map(function (it) { return it.date || base.weeks[0].monday; }));
  var weeks = all.weeks.map(function (w) {
    var days = {};
    Object.keys(w.days || {}).forEach(function (k) { days[k] = w.days[k].slice(); });
    return { monday: w.monday, label: w.label, days: days };
  });
  var byDate = {}, slots = {};
  weeks.forEach(function (w) {
    var mon = isoToLocalDate(w.monday);
    DAY_ORDER.forEach(function (k, i) {
      var iso = isoOf(addDays(mon, i));
      slots[iso] = { week: w, key: k };
      if (w.days[k]) byDate[iso] = w.days[k];
    });
  });
  items.forEach(function (it) {
    extraDates(it).forEach(function (iso) {
      var slot = slots[iso];
      if (!slot) return;
      if (!byDate[iso]) {
        slot.week.days[slot.key] = [];
        byDate[iso] = slot.week.days[slot.key];
      }
      byDate[iso].push(extraLesson(it, iso));
    });
  });
  weeks.forEach(function (w, wi) {
    DAY_ORDER.forEach(function (k) {
      var list = w.days[k];
      if (!list) return;
      list.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
      /* a day key created only for an extra disappears again when that extra is deleted */
      if (!list.length && !Object.prototype.hasOwnProperty.call((all.weeks[wi].days || {}), k)) delete w.days[k];
    });
  });
  return { meta: base.meta, subjectColors: colors, weeks: weeks, before: all.before, extraTitles: extraTitles };
}
function applyExtras() {
  var monday = state.data.weeks[state.weekIndex].monday;
  state.data = withExtras(state.official, state.extraItems);
  state.extraTitles = state.data.extraTitles || [];
  state.byDate = PI.byDate(state.data);
  state.days = DAY_ORDER.filter(function (k) {
    return WEEKEND.indexOf(k) < 0 || state.data.weeks.some(function (w) { return ((w.days && w.days[k]) || []).length > 0; });
  });
  state.currentIndex = findCurrentWeekIndex(state.data);
  state.weekIndex = weekIndexOf(monday);
  if (state.weekIndex < 0) state.weekIndex = state.currentIndex;  /* the week was there only for a date now gone */
  buildWeekList();
  renderLegend();
  render();
  if (state.view === 'list') { renderList(); applyFocus(); }
  if (state.view === 'month') renderMonth();
  if ($('progress').open) renderProgress();
}

/* other pages of this site, relative to this group page (works at the root and under /dev/) */
function siteUrl(rel) { return new URL('../' + rel, location.href); }

var toastTimer = 0;
function toast(msg) {
  var t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
}
function copyText(text, done) {
  var ok = function () { toast(done); };
  var fail = function () { toast('Nie udało się skopiować: ' + text); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fail);
  else fail();
}
