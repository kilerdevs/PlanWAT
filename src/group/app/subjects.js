/* ---------- my subjects ---------- */
/* "Moje przedmioty": untick what you do not attend; kept in this browser only, per group and term */
function hideKey() {
  var parts = location.pathname.split('/').filter(Boolean);
  return (parts[parts.length - 1] || '') + (planFile === 'plan.ics' ? '' : ':' + planFile);
}
/* the saved choice: a subject's name hides all of it, a [name, type] pair only its classes of that type (shared with
   the campus map, in ics.js) */
function hiddenFor(saved, subjects) { return window.PlanICS.hiddenFor(saved, subjects); }
function initHidden() {
  var whole = state.hidden.filter(function (h) { return typeof h === 'string'; }).length;
  var parts = state.hidden.length - whole;
  $('hiddenNotice').hidden = !state.hidden.length;
  if (state.hidden.length) {
    var what = [];
    if (whole) what.push(whole + ' ' + PI.plural(whole, 'przedmiot', 'przedmioty', 'przedmiotów'));
    if (parts) what.push(parts + ' ' + PI.plural(parts, 'rodzaj zajęć', 'rodzaje zajęć', 'rodzajów zajęć'));
    $('hiddenText').textContent = 'Ukryto ' + what.join(' i ') + ' (tylko w tej przeglądarce). Statystyki i pobrany plik też ich nie zawierają.';
    var href = URL.createObjectURL(new Blob([window.PlanICS.filterText(state.rawText, state.hidden)], { type: 'text/calendar' }));
    $('icsLink').setAttribute('href', href);
  }
}

function initTools() {
  initTool();
  initFavourite();
  setTimeout(initChanges, 0);
  /* subject progress is built when its panel is first opened */
  $('progress').addEventListener('toggle', function () { if ($('progress').open) renderProgress(); });
  [['calBtn', 'openCalendar'], ['qrBtn', 'openQr'], ['shareBtn', 'openShare'], ['statsBtn', 'openStats'], ['sessionBtn', 'openSession'],
   ['historyBtn', 'openHistory'], ['moveBtn', 'openMove'], ['subjectsBtn', 'openSubjects'], ['hiddenEdit', 'openSubjects'],
   ['extrasBtn', 'openExtras'], ['absentBtn', 'openAbsences'], ['compareBtn', 'openCompare'], ['roomsBtn', 'openRooms'], ['profileBtn', 'openProfile']].forEach(function (b) {
    $(b[0]).addEventListener('click', function () { useTool(b[1]); });
  });
  initHidden();
  $('printBtn').addEventListener('click', function () { window.print(); });
  var seg = $('viewSeg').querySelectorAll('button');
  for (var i = 0; i < seg.length; i++) {
    seg[i].addEventListener('click', function (e) { setView(e.currentTarget.getAttribute('data-view')); });
  }
  $('monthPrev').addEventListener('click', function () { showMonth(state.month - 1); });
  $('monthNext').addEventListener('click', function () { showMonth(state.month + 1); });
}

function boot(data) {
  state.official = data;
  state.officialByDate = window.PlanInsights.byDate(data);
  state.sessionRanges = window.PlanInsights.sessionRanges ? window.PlanInsights.sessionRanges(data) : [];
  state.extraItems = loadExtras();
  state.absent = store.get('absent:' + hideKey(), []);
  if (!Array.isArray(state.absent)) state.absent = [];
  data = withExtras(data, state.extraItems);
  state.data = data;
  state.extraTitles = data.extraTitles || [];
  state.ord = window.PlanInsights.ordinals(state.official);
  findChanges();
  state.byDate = window.PlanInsights.byDate(data);
  state.days = DAY_ORDER.filter(function (k) {
    return WEEKEND.indexOf(k) < 0 || data.weeks.some(function (w) { return ((w.days && w.days[k]) || []).length > 0; });
  });
  /* the "faculty has not published it" check is about the official calendar, never the student's additions */
  applyMeta(state.official);
  state.currentIndex = findCurrentWeekIndex(data);
  state.weekIndex = state.currentIndex;

  $('prevBtn').addEventListener('click', function () { go(-1); });
  $('nextBtn').addEventListener('click', function () { go(1); });
  $('todayBtn').addEventListener('click', function () { setWeek(state.currentIndex); });
  /* while a week slides, the bar is a picture and a tap on it lands on <html>: pass it on to the button under it */
  root.addEventListener('click', function (e) {
    if (e.target !== root) return;
    ['prevBtn', 'nextBtn', 'todayBtn'].forEach(function (id) {
      var r = $(id).getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) $(id).click();
    });
  });
  $('live').addEventListener('click', function () {
    if (state.view !== 'week') setView('week', true);
    goToLesson(state.liveTarget);
  });
  initSheet();

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || sheet.open || tool.open || $('tourSheet').open || $('newsSheet').open || $('tools').classList.contains('open')) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    /* each view's keys, as its hint line says: arrows step its unit (the list has none), T goes to now */
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      var dir = e.key === 'ArrowLeft' ? -1 : 1;
      if (state.view === 'week') go(dir);
      else if (state.view === 'month') showMonth(state.month + dir);
      else return;
      e.preventDefault();
    } else if (e.key === 't' || e.key === 'T') {
      if (state.view === 'week') setWeek(state.currentIndex);
      else if (state.view === 'month') showMonth(thisMonth());
      else listToNow();
    } else if (e.key === 'Escape' && state.focus) { state.focus = null; applyFocus(); }
  });

  var touch = null;
  var body = $('weekBody');
  body.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { touch = null; return; }
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  body.addEventListener('touchend', function (e) {
    if (!touch) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* cursor-following light on timetable tiles (desktop) */
  if (finePointer && !reduceMotion) {
    var raf = 0, lastMove = null;
    body.addEventListener('pointermove', function (e) {
      lastMove = e;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var tile = lastMove.target.closest && lastMove.target.closest('.lesson');
        if (!tile) return;
        var r = tile.getBoundingClientRect();
        tile.style.setProperty('--mx', (lastMove.clientX - r.left) + 'px');
        tile.style.setProperty('--my', (lastMove.clientY - r.top) + 'px');
      });
    });
  }

  var nav = $('nav');
  if ('IntersectionObserver' in window) {
    var sentinel = el('div');
    nav.parentNode.insertBefore(sentinel, nav);
    new IntersectionObserver(function (entries) {
      nav.classList.toggle('stuck', !entries[0].isIntersecting);
    }).observe(sentinel);
  }
  if (gridQuery && gridQuery.addEventListener) gridQuery.addEventListener('change', clearReveal);

  /* a page may stay open for days (a phone resumes it from memory): a new day moves "today" and asks for the plan again */
  var day = todayIso(), planDay = day, newer = false;
  var tick = function () {
    if (todayIso() !== day) {
      day = todayIso();
      if (state.weekIndex === state.currentIndex) state.weekIndex = findCurrentWeekIndex(state.data);
      state.month = null;
      applyExtras();
      renderSemester();
      var hash = parseHash(location.hash);
      if (!hash || hash.kind !== 'tool') writeWeekHash(state.weekIndex);
    }
    updateLive(false);
    if (planDay !== day && navigator.onLine !== false) {
      planDay = day;
      fetch(planFile, { credentials: 'same-origin' }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.arrayBuffer();
      }).then(function (buf) {
        newer = window.PlanICS.decode(buf) !== state.rawText;
        if (newer) tick();
      }).catch(function () { planDay = ''; });  /* the next tick tries again */
    }
    /* never under an open sheet: a form may be half filled in */
    if (newer && !document.querySelector('dialog[open]')) location.reload();
  };
  setInterval(tick, 30000);
  window.addEventListener('pageshow', tick);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    tick();
    if ($('progress').open) renderProgress();
  });

  renderLegend();
  renderSemester();
  render();
  /* the tools come after the first paint of the timetable */
  initTools();
  initTour();
  setView(store.get('view', 'week'), true);
  state.booted = true;
  /* from here on, what a tap shows settles in (see @starting-style); the first paint is the entrance's job */
  requestAnimationFrame(function () { document.documentElement.classList.add('motion-ready'); });

  if (!reduceMotion) {
    var caps = document.querySelectorAll('#liveCap, .lesson.is-now');
    for (var c = 0; c < caps.length; c++) caps[c].style.setProperty('--prog', '0');
    setTimeout(function () { updateLive(true); }, 700);
  }
  autoScrollToNow();
  openLinkedClass();
  window.addEventListener('hashchange', openLinkedClass);
}
