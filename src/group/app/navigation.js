/* ---------- reveal: day groups below the fold rise in as they scroll into view ---------- */
function prepareReveal(first) {
  if (isGrid()) return;
  var canReveal = !reduceMotion && 'IntersectionObserver' in window;
  if (!canReveal && !first) return;
  if (canReveal && !revealIO) {
    revealIO = new IntersectionObserver(function (entries) {
      var k = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var t = en.target;
        revealIO.unobserve(t);
        t.style.setProperty('--k', String(k++));
        t.classList.add('in');
        t.addEventListener('transitionend', function done(ev) {
          if (ev.target !== t || ev.propertyName !== 'transform') return;
          t.classList.remove('rv', 'in');
          t.removeEventListener('transitionend', done);
        });
      });
    }, { rootMargin: '0px 0px -8% 0px' });
  }
  var days = $('weekBody').querySelectorAll('.day, .session-banner');
  var vh = window.innerHeight;
  var n = 0;
  for (var i = 0; i < days.length; i++) {
    var top = days[i].getBoundingClientRect().top;
    if (top > vh) {
      if (!canReveal) continue;
      days[i].classList.add('rv');
      revealIO.observe(days[i]);
    } else if (first) {
      days[i].classList.add('enter');
      days[i].style.setProperty('--d', String(6 + n++));
    }
  }
}
function clearReveal() {
  var items = document.querySelectorAll('.rv');
  for (var i = 0; i < items.length; i++) {
    if (revealIO) revealIO.unobserve(items[i]);
    items[i].classList.remove('rv', 'in');
  }
}

/* ---------- navigation ---------- */
/* the address bar follows the week on screen: navigating writes #d=<monday> with replaceState (no history
   noise), so the link can be copied or reloaded. Programmatic jumps (a link being consumed, a reset) mute it. */
var suppressHash = false;
function writeWeekHash(i) {
  /* back on the current week, the address goes clean: a reload days later must open "now", not a stale week */
  if (i === state.currentIndex) { if (location.hash) history.replaceState(null, '', location.pathname + location.search); return; }
  var m = /^#d=(\d{4}-\d{2}-\d{2})$/.exec(location.hash);
  if (m && weekIndexOf(m[1]) === i) return;  /* the hash already points into this week */
  history.replaceState(null, '', '#d=' + state.data.weeks[i].monday);
}
function setWeek(i, dir, after) {
  if (i < 0 || i >= state.data.weeks.length) return;
  if (i === state.weekIndex) { if (!suppressHash) writeWeekHash(i); if (after) after(); return; }
  state.dir = dir != null ? dir : (i > state.weekIndex ? 1 : -1);
  var body = $('weekBody');
  var sync = !suppressHash;
  var apply = function () {
    state.weekIndex = i;
    render();
    /* the reading position stays; only a shorter week that would end mid-screen pulls the page up, just far enough
       to end at the screen's foot (never above the week's start, under the stuck bar) */
    var top = docTop(body) - $('nav').offsetHeight;
    if (window.scrollY > top) {
      /* the week's real end: its lowest box (the desktop days are display: contents, so no child stands for it) */
      var end = -Infinity, all = body.querySelectorAll('*');
      for (var k = 0; k < all.length; k++) { var r = all[k].getBoundingClientRect(); if (r.height) end = Math.max(end, r.bottom); }
      var gap = end === -Infinity ? 0 : window.innerHeight - end - 24;
      if (gap > 0) window.scrollTo({ top: Math.max(top, window.scrollY - gap), behavior: 'auto' });
    }
    if (sync) writeWeekHash(i);
  };
  if (state.pending) {
    clearTimeout(state.pending);
    state.pending = null;
    body.classList.remove('is-leaving');
  }
  if (document.startViewTransition && !document.hidden) {
    root.setAttribute('data-vt', state.dir > 0 ? 'next' : 'prev');
    var vt = document.startViewTransition(apply);
    var done = function () { root.removeAttribute('data-vt'); if (after) after(); };
    vt.ready.catch(noop);
    vt.finished.then(done, done);
    return;
  }
  body.setAttribute('data-dir', state.dir > 0 ? 'next' : 'prev');
  body.classList.add('is-leaving');
  state.pending = setTimeout(function () {
    state.pending = null;
    body.classList.remove('is-leaving');
    apply();
    restartAnim(body, 'is-entering');
    if (after) setTimeout(after, 380);
  }, 150);
}
function go(delta) { setWeek(state.weekIndex + delta, delta); }

function goToLesson(target) {
  if (!target) return;
  var show = function () {
    var sel = '.lesson[data-date="' + target.date + '"][data-start="' + target.start + '"]';
    var row = $('weekBody').querySelector(sel);
    if (!row) return;
    var day = row.closest('.day');
    if (day) day.classList.remove('rv', 'in');
    row.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    restartAnim(row, 'flash');
  };
  var i = weekIndexOf(target.date);
  setWeek(i >= 0 ? i : state.currentIndex, null, show);
}

/* ---------- on phones, glide to the class that is on now (or the next one) ---------- */
function docTop(node) {
  var y = 0;
  while (node) { y += node.offsetTop; node = node.offsetParent; }
  return y;
}
function firstOpenLesson(box) {
  var now = window.PlanICS.now();
  var today = isoOf(now);
  var mins = now.getHours() * 60 + now.getMinutes();
  var rows = (box || $('weekBody')).querySelectorAll('.lesson');
  for (var i = 0; i < rows.length; i++) {
    var d = rows[i].getAttribute('data-date');
    if (d > today || (d === today && toMin(rows[i].getAttribute('data-end')) > mins)) return rows[i];
  }
  return null;
}
/* the list's T: glide to the class on now, or the next one, and flash it */
function listToNow() {
  var row = firstOpenLesson($('listView'));
  if (!row) return;
  row.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
  restartAnim(row, 'flash');
}
function autoScrollToNow() {
  if (isGrid() || location.hash || window.scrollY > 0) return;
  var row = firstOpenLesson();
  if (!row) return;
  var userMoved = false;
  var EVENTS = ['touchstart', 'wheel', 'keydown', 'pointerdown'];
  var stop = function () { userMoved = true; };
  EVENTS.forEach(function (ev) { window.addEventListener(ev, stop, { passive: true }); });
  var glide = function () {
    EVENTS.forEach(function (ev) { window.removeEventListener(ev, stop); });
    if (userMoved || window.scrollY > 0 || sheet.open || tool.open || state.view !== 'week' || !document.body.contains(row) || isGrid()) return;
    var head = row.closest('.day').querySelector('.dayhead');
    var barH = $('nav').offsetHeight;
    var view = window.innerHeight;
    var headTop = docTop(head);
    var rowTop = docTop(row);
    var rowBottom = rowTop + row.offsetHeight;
    if (rowBottom <= view) return;
    /* show the day header with the class when both fit under the bar, otherwise lead with the class */
    var y = rowBottom - headTop <= view - barH - 24 ? headTop - barH - 8 : rowTop - barH - 16;
    if (y > 0) window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 800); })]).then(function () {
    setTimeout(glide, reduceMotion ? 0 : 350);
  });
}

function findCurrentWeekIndex(data) {
  return window.PlanICS.initialWeekIndex(data.weeks, todayIso(), window.PlanICS.now().getDay());
}
