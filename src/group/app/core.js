var DOW_PL = {
  'PONIEDZIAŁEK': 'Poniedziałek',
  'WTOREK': 'Wtorek',
  'ŚRODA': 'Środa',
  'CZWARTEK': 'Czwartek',
  'PIĄTEK': 'Piątek',
  'SOBOTA': 'Sobota',
  'NIEDZIELA': 'Niedziela'
};
var DAY_ORDER = ['PONIEDZIAŁEK','WTOREK','ŚRODA','CZWARTEK','PIĄTEK','SOBOTA','NIEDZIELA'];
var WEEKEND = ['SOBOTA','NIEDZIELA'];
var typeName = window.PlanICS.typeName;
var MONTHS_PL_SHORT = ['sty','lut','mar','kwi','maj','cze','lip','sie','wrz','paź','lis','gru'];
var HEX = /^#[0-9a-fA-F]{6}$/;
var FALLBACK_COLOR = '#8e8e93';
var SVGNS = 'http://www.w3.org/2000/svg';
var CHECK_PATH = 'M20 6 9 17l-5-5';
var GAP_MIN = 30; /* a break this long between two classes is shown as an "okienko" */

var root = document.documentElement;
function mql(q) { return window.matchMedia ? window.matchMedia(q) : null; }
function mq(q) { var m = mql(q); return !!(m && m.matches); }
var reduceMotion = mq('(prefers-reduced-motion: reduce)');
var finePointer = mq('(hover: hover) and (pointer: fine)');
var gridQuery = mql('(min-width: 1080px)');
function isGrid() { return !!(gridQuery && gridQuery.matches); }
var state = { weekIndex: 0, currentIndex: 0, data: null, official: null, byDate: {}, officialByDate: {}, dir: 0, focus: null, pending: null, booted: false, liveTarget: null, subjects: [], hidden: [], rawText: '', days: DAY_ORDER, view: 'week', showPast: false, month: null, sessionRanges: [], absent: [], extraItems: [], extraTitles: [] };
var revealIO = null;

function noop() {}
function $(id) { return document.getElementById(id); }
function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
/* a sideways scroller gets a soft fade on its right edge while there is something to swipe to */
function refreshEdge(el) {
  if (!el) return;
  var more = el.scrollWidth - el.clientWidth - el.scrollLeft > 2;
  el.setAttribute('data-more', more ? '1' : '0');
}
function edgeFade(el) {
  if (!el) return;
  el.classList.add('fade-end');
  refreshEdge(el);
  el.addEventListener('scroll', function () { refreshEdge(el); }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(function () { refreshEdge(el); }).observe(el);
}
function icon(name, cls) {
  var s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('class', 'i' + (cls ? ' ' + cls : ''));
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  var u = document.createElementNS(SVGNS, 'use');
  u.setAttribute('href', '#i-' + name);
  s.appendChild(u);
  return s;
}
/* drawn inline (not via <use>) so the stroke can animate */
function checkIcon(cls) {
  var s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('class', 'i ' + cls);
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  var p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', CHECK_PATH);
  s.appendChild(p);
  return s;
}
function safeColor(c) { return HEX.test(c) ? c : FALLBACK_COLOR; }
function pad2(n) { return String(n).padStart(2, '0'); }
function isoOf(dt) { return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate()); }
function todayIso() { return isoOf(window.PlanICS.now()); }
function isoToLocalDate(iso) {
  var p = String(iso).split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}
function addDays(dt, n) {
  var d = new Date(dt.getTime());
  d.setDate(d.getDate() + n);
  return d;
}
function toMin(hhmm) {
  var p = String(hhmm).split(':');
  return Number(p[0]) * 60 + Number(p[1]);
}
function fmtDayDate(dt) { return dt.getDate() + ' ' + MONTHS_PL_SHORT[dt.getMonth()]; }
function fmtFullDate(iso) { var p = String(iso).split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
function blocks(n) {
  if (n === 1) return '1 blok';
  var m10 = n % 10, m100 = n % 100;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return n + ' bloki';
  return n + ' bloków';
}
function fmtCountdown(mins) {
  if (mins < 60) return 'za ' + mins + ' min';
  var h = Math.floor(mins / 60), m = mins % 60;
  return 'za ' + h + ' h' + (m ? ' ' + m + ' min' : '');
}
function restartAnim(node, cls) {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}
/* a view switched to settles in once; the class goes when it is done, so it never replays with a week's own animation */
function settleIn(node) {
  if (reduceMotion) return;
  restartAnim(node, 'view-in');
  node.addEventListener('animationend', function done(e) {
    if (e.target !== node) return;
    node.classList.remove('view-in');
    node.removeEventListener('animationend', done);
  });
}
/* a segmented control's selection is one pill that slides to the chosen button (its first placement does not animate) */
function setPill(box, on) {
  var items = Array.prototype.slice.call(box.children);
  box.style.setProperty('--n', String(items.length));
  box.style.setProperty('--i', String(Math.max(0, items.indexOf(on))));
  box.classList.add('has-pill');
}
function weekLessonCount(week) {
  var n = 0;
  Object.keys(week.days || {}).forEach(function (k) {
    (week.days[k] || []).forEach(function (l) { if (isShownLesson(l)) n++; });
  });
  return n;
}

/* "Mapa" link from a day header to that day's buildings on the campus map (only when one is known) */
function appendDayMap(parent, iso, lessons) {
  if (!lessons.some(function (l) { return Campus.roomBuilding(l.room); })) return;
  var a = el('a', 'daymap');
  a.href = '../mapa/?g=' + encodeURIComponent(groupCode()) + '&d=' + iso +
    (planFile === 'plan.ics' ? '' : '&t=' + encodeURIComponent(planFile.slice(5, -4)));  /* the other semester's plan */
  /* The name starts with the visible "Mapa", so voice control finds the link by what it shows (WCAG 2.5.3). */
  a.setAttribute('aria-label', 'Mapa: budynki zajęć tego dnia na kampusie');
  a.appendChild(icon('map', 'i-sm'));
  a.appendChild(el('span', null, 'Mapa'));
  parent.appendChild(a);
}

/* The faculties mark a reserved slot, a break or a session block with SUMMARY "-". PlanInsights tells
   them apart; until it is available the older, coarser rule is used. */
function isReservation(ev) {
  if (PI && PI.isReservation) return PI.isReservation(ev);
  return ev.subject_full === '-' || ev.subject_full === '–';
}
function isBreakLesson(ev) {
  if (PI && PI.isBreak) return PI.isBreak(ev);
  return (ev.subject_full === '-' || ev.subject_full === '–') && /przerwa|święt|wolne|ferie|urlop/i.test(ev.type_full || '');
}
function isSessionLesson(ev) {
  if (PI && PI.isSessionBlock) return PI.isSessionBlock(ev);
  return /^sesja\b/i.test(ev.type_full || '');
}
/* break and session markers are periods, not rows: the week shows a banner instead */
function isShownLesson(ev) { return !isBreakLesson(ev) && !isSessionLesson(ev); }
function isTeaching(ev) { return !isReservation(ev) && isShownLesson(ev); }
/* "Ćw. nr 4 · WCY26KY2S1" (short) or "Ćwiczenia nr 4 · WCY26KY2S1" */
function catchupLine(c, short) {
  var type = short ? typeName(c.type) : c.type;
  return (type ? type + ' ' : '') + 'nr ' + c.n + ' · ' + c.group;
}
/* "Gdzie odrobić?" reads the plans of the running semester, kept per faculty and year of a code like WCY26… */
function hasCatchUp(type) { return planFile === 'plan.ics' && !!PI.yearOf(groupCode()) && PI.canCatchUp(type); }
function subjectLabel(ev) { return ev.extra ? ev.subject_full : (isReservation(ev) ? (ev.type_full || 'Rezerwacja') : ev.subject_full); }
/* "Wykład · 3/15": the class type and which meeting of its subject and type it is (no number for a one-off) */
function typeLine(ev) {
  if (ev.catchup) return 'Odrabianie · ' + catchupLine(ev.catchup, true);
  if (ev.extra) return ev.type_full === 'Moje zajęcia' ? ev.type_full : ev.type_full + ' · mój termin';
  if (isReservation(ev)) return '';
  var type = typeName(ev.type_full);
  var o = state.ord && state.ord[PI.lessonKey(ev)];
  if (!o || o.of < 2) return type;
  return (type ? type + ' · ' : '') + o.n + '/' + o.of;
}

/* one class as a row (phone list, list view) or a tile (desktop week grid) */
function lessonRow(ev, dtIso) {
  var row = el('div', 'lesson');
  row.style.setProperty('--c', safeColor(state.data.subjectColors[ev.subject_full]));
  row.setAttribute('data-date', dtIso);
  row.setAttribute('data-start', ev.start);
  row.setAttribute('data-end', ev.end);
  row.setAttribute('data-subject', ev.subject_full);
  if (ev.extra) {
    row.classList.add('is-extra');
    row.setAttribute('data-extra', ev.extra);
  }

  var time = el('div', 'time');
  time.appendChild(el('b', null, ev.start));
  time.appendChild(el('span', 'end', ev.end));
  time.appendChild(el('span', 'dur', (toMin(ev.end) - toMin(ev.start)) + ' min'));
  time.appendChild(checkIcon('i-sm tick'));
  row.appendChild(time);
  row.appendChild(el('span', 'cap'));

  var info = el('div', 'info');
  var st = el('div', 'st');
  st.appendChild(el('span', 'dot'));
  st.appendChild(icon('clock', 'i-sm st-clock'));
  st.appendChild(el('span', 'st-text'));
  info.appendChild(st);
  /* tapping the class finds where to make up this very meeting ("Gdzie odrobić?"); the subject is the
     keyboard-reachable button for it, and links inside the row (the room) keep their own job */
  var subj;
  if (ev.catchup) {
    /* a make-up class I added: open it in its group's plan, or take it out of mine */
    subj = el('button', 'subj', ev.subject_full);
    subj.type = 'button';
    subj.title = 'Odrabianie: otwórz lub usuń z planu';
    row.setAttribute('data-catchup-of', ev.catchup.group);
    row.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) return;
      useTool('openAdded', ev.extra);
    });
  } else if (isReservation(ev) || ev.extra || !hasCatchUp(ev.type_full)) {
    subj = el('span', 'subj', subjectLabel(ev));
  } else {
    subj = el('button', 'subj', ev.subject_full);
    subj.type = 'button';
    subj.title = 'Gdzie odrobić to spotkanie?';
    row.setAttribute('data-catchup', '');
    row.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) return;
      useTool('openMeeting', ev);
    });
  }
  info.appendChild(subj);
  info.appendChild(el('div', 'type', typeLine(ev)));

  var metaRow = el('div', 'meta');
  if (ev.room && ev.room !== '-') {
    var code = Campus.roomBuilding(ev.room);
    var room = el('span', 'room');
    room.appendChild(icon('map-pin', 'i-sm'));
    /* only the room text goes to the campus map; the rest of the class opens "Gdzie odrobić?" */
    var where = room.appendChild(el(code ? 'a' : 'span', null, ev.room));
    if (code) {
      where.href = '../mapa/?b=' + encodeURIComponent(code);
      where.title = 'Pokaż budynek na mapie kampusu';
    }
    metaRow.appendChild(room);
  }
  var change = state.changed && !ev.extra && state.changed[window.PlanICS.lessonKey(ev)];
  if (change) metaRow.appendChild(el('span', 'tag', change));
  if (!ev.extra && state.absent.indexOf(PI.absenceId(ev)) >= 0) metaRow.appendChild(el('span', 'tag', 'Nieobecność'));
  if (metaRow.childNodes.length) info.appendChild(metaRow);
  row.appendChild(info);
  return row;
}

/* the SWF is named by its abbreviation everywhere on the plan; other places keep their name */
function buildingLabel(b) { return /^\d/.test(b.code) ? 'bud. ' + b.code : Campus.linkCode(b) === 'OSS' ? 'SWF' : b.name; }

/* After the class at index li: a free stretch before the next one ("okienko") and/or the walk to the next
   class's building, flagged when the walk takes longer than the break. Overlapping classes (subgroups) get none. */
function appendGap(group, dayGaps, lessons, li) {
  var gap = dayGaps.filter(function (g) { return g.index === li; })[0];
  var next = lessons[li + 1], end = 0, walk = null, brk = 0;
  for (var k = 0; k <= li; k++) end = Math.max(end, toMin(lessons[k].end));
  if (next) {
    brk = toMin(next.start) - end;
    if (brk >= 0) walk = Campus.transfer(lessons[li].room, next.room);
  }
  if (!gap && !walk) return;
  var tight = !!walk && walk.minutes > brk;
  var row = el('div', tight ? 'gap tight' : 'gap');
  row.appendChild(icon(tight ? 'alert' : gap ? 'clock' : 'footprints', 'i-sm'));
  var text = row.appendChild(el('span'));
  if (gap) {
    text.appendChild(document.createTextNode('Okienko · ' + window.PlanInsights.fmtDuration(gap.minutes) +
      ' (' + window.PlanInsights.hhmm(gap.from) + '–' + window.PlanInsights.hhmm(gap.to) + ')'));
  }
  if (walk) {
    text.appendChild(document.createTextNode(gap ? ' · przejście do ' : 'Do '));
    var toCode = Campus.linkCode(walk.to);
    var to = text.appendChild(el(toCode ? 'a' : 'span', null, buildingLabel(walk.to)));
    if (toCode) {
      to.href = '../mapa/?b=' + encodeURIComponent(toCode);
      to.title = 'Pokaż budynek na mapie kampusu';
    }
    text.appendChild(document.createTextNode(' · ~' + walk.minutes + ' min pieszo' + (tight ? ', przerwa ' + brk + ' min' : '')));
  }
  group.appendChild(row);
}
