/* ---------- week picker sheet ---------- */
var sheet = null;

function buildWeekList() {
  var list = $('weekList');
  var weeks = state.data.weeks;
  list.replaceChildren();
  weeks.forEach(function (w, i) {
    var n = weekLessonCount(w);
    var b = el('button', 'opt' + (n ? '' : ' is-empty'));
    b.type = 'button';
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', 'false');
    b.setAttribute('data-i', String(i));
    b.tabIndex = -1;
    var main = el('span', 'opt-main');
    main.appendChild(el('span', 'opt-label', w.label));
    main.appendChild(el('span', 'opt-meta', weekName(i) + (n ? ' · ' + blocks(n) : '')));
    b.appendChild(main);
    if (i === state.currentIndex) {
      var cur = el('span', 'opt-cur');
      cur.appendChild(el('span', 'dot'));
      cur.appendChild(document.createTextNode('Bieżący tydzień'));
      b.appendChild(cur);
    }
    b.appendChild(checkIcon('opt-check'));
    b.addEventListener('click', function () {
      closeSheet(function () { setWeek(i); });
    });
    list.appendChild(b);
  });
}
function initWeekList() {
  var list = $('weekList');
  buildWeekList();
  list.addEventListener('keydown', function (e) {
    var opts = list.querySelectorAll('.opt');
    var idx = Array.prototype.indexOf.call(opts, document.activeElement);
    var to = -1;
    if (e.key === 'ArrowDown') to = Math.min(opts.length - 1, idx + 1);
    else if (e.key === 'ArrowUp') to = Math.max(0, idx - 1);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = opts.length - 1;
    if (to < 0) return;
    e.preventDefault();
    opts[to].focus();
  });
}

/* sheets (the week picker and the tool sheet) rise from the bottom on phones and scale in on wider screens */
function sheetIn(d) {
  d.__closing = false;
  d.classList.remove('closing', 'dragging');
  d.style.setProperty('--drag', '0px');
  if (!d.animate) return;
  var wide = mq('(min-width: 768px)');
  if (reduceMotion) d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  else d.animate(
    wide ? [{ opacity: 0, transform: 'translateY(16px) scale(0.96)' }, { opacity: 1, transform: 'none' }]
         : [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }],
    { duration: wide ? 360 : 520, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
  );
}

function sheetOut(d, after) {
  if (!d.open) { if (after) after(); return; }
  if (d.__closing) return;
  d.__closing = true;
  d.classList.add('closing');
  var finish = function () {
    if (d.open) d.close();
    if (after) after();
  };
  if (!d.animate) { finish(); return; }
  var wide = mq('(min-width: 768px)');
  var from = getComputedStyle(d).transform;
  var a = reduceMotion
    ? d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' })
    : d.animate(
      wide ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px) scale(0.96)' }]
           : [{ transform: from === 'none' ? 'translateY(0)' : from }, { transform: 'translateY(100%)' }],
      { duration: wide ? 200 : 320, easing: wide ? 'cubic-bezier(0.55, 0, 1, 0.45)' : 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' }
    );
  a.onfinish = function () { finish(); a.cancel(); };
}

/* Escape, a tap on the backdrop and dragging the header down close a sheet; onClosed runs once it is shut */
function initDialog(d, head, closeBtn, onClosed) {
  closeBtn.addEventListener('click', function () { sheetOut(d); });
  d.addEventListener('cancel', function (e) { e.preventDefault(); sheetOut(d); });
  d.addEventListener('close', function () {
    d.__closing = false;
    d.classList.remove('closing', 'dragging');
    d.style.setProperty('--drag', '0px');
    onClosed();
  });
  d.addEventListener('click', function (e) {
    if (e.target !== d) return;
    var r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheetOut(d);
  });

  var drag = null;
  head.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || (e.target.closest && e.target.closest('button')) || mq('(min-width: 768px)')) return;
    drag = { y: e.clientY, lastY: e.clientY, lastT: performance.now(), v: 0, dy: 0 };
    head.setPointerCapture(e.pointerId);
    d.classList.add('dragging');
  });
  head.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var t = performance.now();
    var raw = e.clientY - drag.y;
    drag.dy = raw > 0 ? raw : raw / 4;
    drag.v = (e.clientY - drag.lastY) / Math.max(1, t - drag.lastT);
    drag.lastY = e.clientY;
    drag.lastT = t;
    d.style.setProperty('--drag', drag.dy + 'px');
  });
  var endDrag = function () {
    if (!drag) return;
    var dismiss = drag.dy > 120 || (drag.dy > 24 && drag.v > 0.5);
    drag = null;
    d.classList.remove('dragging');
    if (dismiss) sheetOut(d);
    else d.style.setProperty('--drag', '0px');
  };
  head.addEventListener('pointerup', endDrag);
  head.addEventListener('pointercancel', endDrag);
}

function openSheet() {
  if (sheet.open) return;
  var list = $('weekList');
  var opts = list.querySelectorAll('.opt');
  var selected = null;
  for (var i = 0; i < opts.length; i++) {
    var on = i === state.weekIndex;
    opts[i].setAttribute('aria-selected', String(on));
    opts[i].tabIndex = on ? 0 : -1;
    if (on) selected = opts[i];
  }
  sheet.showModal();
  $('weekBtn').setAttribute('aria-expanded', 'true');
  if (selected) {
    list.scrollTop = selected.offsetTop - list.clientHeight / 2 + selected.offsetHeight / 2;
    selected.focus({ preventScroll: true });
  }
  sheetIn(sheet);
}

function closeSheet(after) { sheetOut(sheet, after); }

function initSheet() {
  sheet = $('weekSheet');
  initWeekList();
  $('weekBtn').addEventListener('click', openSheet);
  $('weekCopyLink').addEventListener('click', function () {
    var monday = state.data.weeks[state.weekIndex].monday;
    copyText(location.href.split('#')[0] + '#d=' + monday, 'Skopiowano link do tygodnia');
  });
  initDialog(sheet, $('sheetHead'), $('sheetClose'), function () {
    $('weekBtn').setAttribute('aria-expanded', 'false');
    $('weekBtn').focus({ preventScroll: true });
  });
}
