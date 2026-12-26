/* ================= first-visit tour, "Jak korzystać" and "Co nowego": one swipeable sheet of slides ================= */
/* p: the sheet's id prefix (tourSheet, tourTrack, ...); returns open(opener) */
function slideSheet(p, step, doneLabel) {
  var d = $(p + 'Sheet'), track = $(p + 'Track'), dotsBox = $(p + 'Dots'), nextBtn = $(p + 'Next'), skipBtn = $(p + 'Skip'), opener = null;
  var last = track.children.length - 1, dots = [], pending = -1, settled; /* pending: the slide a smooth scroll is heading to */
  function current() { return Math.max(0, Math.min(last, Math.round(track.scrollLeft / Math.max(1, track.clientWidth)))); }
  /* a second tap while a slide is still gliding jumps instead: the browser drops a smooth scroll started mid-glide */
  function goTo(n) {
    var gliding = pending >= 0;
    clearTimeout(settled);
    pending = n;
    track.scrollTo({ left: n * track.clientWidth, behavior: reduceMotion || gliding ? 'auto' : 'smooth' });
  }
  for (var i = 0; i <= last; i++) {
    (function (n) {
      var b = el('button'), name = step + ' ' + (n + 1) + ' z ' + (last + 1);
      b.type = 'button';
      b.setAttribute('aria-label', name);
      b.addEventListener('click', function () { goTo(n); });
      dotsBox.appendChild(b);
      dots.push(b);
      track.children[n].setAttribute('aria-label', name);
    })(i);
  }
  function update() {
    var n = current();
    dots.forEach(function (b, k) { b.setAttribute('aria-current', String(k === n)); track.children[k].classList.toggle('is-on', k === n); });
    var label = n === last ? doneLabel : 'Dalej';
    if (nextBtn.textContent !== label) nextBtn.textContent = label; /* Safari drops clicks on replaced text */
    skipBtn.hidden = n === last;
  }
  var ticking = false;
  track.addEventListener('scroll', function () {
    clearTimeout(settled);
    settled = setTimeout(function () { pending = -1; }, 200); /* the glide has stopped */
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }, { passive: true });
  nextBtn.addEventListener('click', function () {
    var at = pending >= 0 ? pending : current();
    if (at < last) goTo(at + 1); else sheetOut(d);
  });
  skipBtn.addEventListener('click', function () { sheetOut(d); });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' && current() < last) { goTo(current() + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' && current() > 0) { goTo(current() - 1); e.preventDefault(); }
  });
  initDialog(d, $(p + 'Head'), $(p + 'Close'), function () {
    if (opener && document.body.contains(opener)) opener.focus({ preventScroll: true });
    opener = null;
  });
  return function open(from) {
    if (d.open || sheet.open || tool.open || $('tourSheet').open || $('newsSheet').open) return;
    opener = from || null;
    d.showModal();
    track.scrollLeft = 0;
    update();
    sheetIn(d);
    nextBtn.focus({ preventScroll: true });
  };
}
function initTour() {
  /* newest first: slides from the release seen last on are dropped, the rest is one slideshow */
  var slides = Array.from($('newsTrack').children), versions = slides.map(function (s) { return s.getAttribute('data-version'); });
  var news = versions[0], at = versions.indexOf(store.get('news', '')); /* 0: nothing is new */
  if (at >= 0) slides.slice(at).forEach(function (s) { s.remove(); });
  var openTour = slideSheet('tour', 'Krok', 'Zaczynamy'), openNews = slideSheet('news', 'Nowość', 'Gotowe');
  $('tourBtn').addEventListener('click', function (e) { store.set('tour', 1); openTour(e.currentTarget); });
  /* each once per browser, on every layout, only on the week view; automated browsers need ?tour=1 / ?news=1 */
  function later(fn) { setTimeout(function () { if (!document.hidden && state.view === 'week' && !tool.open) fn(); }, 1400); }
  var asked = function (name) { return !navigator.webdriver || new RegExp('[?&]' + name + '=1(&|$)').test(location.search); };
  /* a first visit: everything is new to them, so the tour stands in for this release's news too */
  if (!store.get('tour', 0)) { if (asked('tour')) later(function () { store.set('tour', 1); store.set('news', news); openTour(null); }); }
  else if (at && asked('news')) later(function () { store.set('news', news); openNews(null); });
}
