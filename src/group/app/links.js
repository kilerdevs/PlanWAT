/* ---------- links in the address bar ----------
   One small grammar, parsed here and nowhere else:
     #d=<monday>                   a week, kept so the link can be copied or reloaded
     #d=<date>&s=<hh:mm>           one class in another group: its week, the class flashed, then spent
     #nastepne                     the home-screen shortcut: the next class, then a clean address bar
     #wolne=<query>                the five analysis sheets below, with the state they were showing
     #porownaj=<query>
     #sala=<query>                 one room's day
     #odrab=<query>
     #sesja=<query>
     #mapa=<query>
     #przenies=dane=<settings>     settings from another device (transfer.js): asked about, then spent
   A tool query is key=value parts joined by &, each value percent-encoded (`:` and `,` stay readable).
   Tool sheets rewrite the address with replaceState as their state changes and drop the link when closed. */
var HASH_TOOLS = {  /* the keys each tool reads; anything else in a link is ignored */
  wolne: ['date', 'time', 'dur', 'bld', 'q', 'later'],
  porownaj: ['groups', 'week'],
  odrab: ['subject', 'type', 'n', 'of', 'date', 'free'],
  sala: ['room', 'date'],
  sesja: ['kind', 'past', 'remind'],
  mapa: ['tab', 'mode', 'arch', 'group'],
  przenies: ['dane']
};
function decodeParam(text) {
  try { return decodeURIComponent(text); } catch (e) { return null; }
}
function parseHash(hash) {
  hash = hash || '';
  if (hash === '#nastepne') return { kind: 'next' };
  var link = /^#d=(\d{4}-\d{2}-\d{2})&s=((?:[01]\d|2[0-3]):[0-5]\d)$/.exec(hash);
  if (link) return { kind: 'class', date: link[1], start: link[2] };
  var week = /^#d=(\d{4}-\d{2}-\d{2})$/.exec(hash);
  if (week) return { kind: 'week', date: week[1] };
  var tool = /^#([a-z]+)=(.*)$/.exec(hash);
  if (!tool || !Object.prototype.hasOwnProperty.call(HASH_TOOLS, tool[1])) return null;
  var params = {}, parts = tool[2].split('&');
  HASH_TOOLS[tool[1]].forEach(function (key) {
    parts.forEach(function (part) {
      if (part.indexOf(key + '=') !== 0) return;
      var value = decodeParam(part.slice(key.length + 1));
      if (value !== null) params[key] = value;
    });
  });
  return { kind: 'tool', tool: tool[1], params: params };
}
/* the one door the address bar uses, both on load and on hashchange */
function openLinkedClass() {
  var hash = parseHash(location.hash);
  if (!hash) return;
  if (hash.kind === 'class') {
    if (weekIndexOf(hash.date) < 0) return;
    history.replaceState(null, '', location.pathname + location.search);
    toWeekView();
    suppressHash = true;  /* the class link is spent: a reload still goes to now */
    goToLesson({ date: hash.date, start: hash.start });
    suppressHash = false;
    return;
  }
  if (hash.kind === 'week') {
    if (weekIndexOf(hash.date) < 0) return;  /* a date outside this term: the address bar stays as it is */
    toWeekView();
    setWeek(weekIndexOf(hash.date));
    return;
  }
  if (hash.kind === 'next') {
    history.replaceState(null, '', location.pathname + location.search);
    var next = nextTarget();
    if (!next) { toast('Brak nadchodzących zajęć w tym semestrze'); return; }
    toWeekView();
    suppressHash = true;  /* an action, not a state: the address bar stays clean */
    goToLesson(next);
    suppressHash = false;
    return;
  }
  if (hash.tool === 'wolne') useTool('openRooms', hash);
  else if (hash.tool === 'sala') useTool('openRoomLink', hash);
  else if (hash.tool === 'porownaj') useTool('openCompare', hash);
  else if (hash.tool === 'odrab') useTool('openCatchUpFromHash', hash);
  else if (hash.tool === 'sesja') useTool('openSession', hash);
  else if (hash.tool === 'mapa') useTool('openProfile', hash);
  else if (hash.tool === 'przenies') {
    history.replaceState(null, '', location.pathname + location.search);  /* private: not left in the address or its history */
    useTool('openReceived', hash.params.dane);
  }
}
function toWeekView() {
  if (state.view !== 'week') { var pref = state.view; setView('week', true); store.set('view', pref); }  /* a visit, not a new habit */
}

/* header text comes from the calendar's metadata; a field the file does not carry is hidden */
function applyMeta(data) {
  var m = data.meta;
  var weeks = data.weeks;
  function fact(id, value) {
    var row = $(id);
    row.hidden = !value;
    row.querySelector('dd').textContent = value || '';
  }
  if (m.group) {
    $('groupName').textContent = m.group;
    $('icsLink').setAttribute('download', 'plan-' + m.group.replace(/[^\w.-]+/g, '-') + '.ics');
  }
  /* the faculty may still show last semester's lessons: none of them falls into this semester yet */
  var stale = !!m.semesterStart && weeks.every(function (w) {
    return Object.keys(w.days).every(function (k) {
      return w.days[k].every(function (l) { return l.date < m.semesterStart; });
    });
  });
  $('staleNotice').hidden = !stale;
  $('termLine').textContent = m.term ? 'Plan zajęć · ' + m.term : 'Plan zajęć';
  fact('factFaculty', m.faculty);
  fact('factSemester', fmtFullDate(m.semesterStart || weeks[0].monday) + ' – ' +
    fmtFullDate(m.semesterEnd || isoOf(addDays(isoToLocalDate(weeks[weeks.length - 1].monday), 5))));
}

function fail(err) {
  var b = el('div', 'notice session-banner');
  b.setAttribute('role', 'alert');
  b.appendChild(icon('alert'));
  b.appendChild(el('span', 'notice-text', 'Nie udało się wczytać danych planu (' + err + ').'));
  $('weekBody').replaceChildren();
  $('notices').insertBefore(b, $('staleNotice'));
  ['prevBtn', 'nextBtn', 'weekBtn', 'calBtn', 'shareBtn', 'statsBtn', 'sessionBtn', 'compareBtn', 'roomsBtn', 'profileBtn', 'extrasBtn', 'favBtn'].forEach(function (id) { $(id).disabled = true; });
}
