/* ---------- absences (kept in this browser only, per group and term) ---------- */
function isAbsent(l) { return state.absent.indexOf(PI.absenceId(l)) >= 0; }
function hasStarted(l) { return l.date < todayIso() || (l.date === todayIso() && toMin(l.start) <= nowMinutes()); }
function setAbsent(l, on) {
  var id = PI.absenceId(l), saved = store.get('absent:' + hideKey(), state.absent);  /* another tab may have saved */
  state.absent = (Array.isArray(saved) ? saved : []).filter(function (x) { return x !== id; });
  if (on) state.absent.push(id);
  store.set('absent:' + hideKey(), state.absent);
  render();
  if (state.view === 'list') { renderList(); applyFocus(); }
}
/* the classes a student can miss: not reservations, exams or credits */
function missable() {
  return PI.lessons(state.official).filter(function (l) { return isTeaching(l) && !PI.isExam(l) && !PI.isCredit(l); });
}
function meetingLesson(meeting, subject) {
  return missable().filter(function (l) {
    var o = state.ord[PI.lessonKey(l)];
    return l.date === meeting.date && l.subject_full === subject && PI.norm(l.type_full) === PI.norm(meeting.type) && o && o.n === meeting.n;
  })[0];
}
/* the same meeting of the class stands in my plan as a make-up class ("Gdzie odrobić?") */
function isMadeUp(l) {
  var o = l && state.ord[PI.lessonKey(l)];
  return !!o && state.extraItems.some(function (x) {
    return x.catchup && x.title === l.subject_full && PI.norm(x.catchup.type) === PI.norm(l.type_full) && x.catchup.n === o.n;
  });
}
function absentButton(l, id, redraw) {
  var b = el('button', 'choice', 'Nie było mnie');
  b.type = 'button';
  b.id = id;
  b.setAttribute('aria-pressed', String(isAbsent(l)));
  b.setAttribute('aria-label', 'Nie było mnie: ' + l.subject_full + ', ' + shortDate(l.date) + ', ' + l.start);
  b.addEventListener('click', function () {
    setAbsent(l, !isAbsent(l));
    var at = $('toolBody').scrollTop;
    redraw();
    $('toolBody').scrollTop = at;
    if ($(id)) $(id).focus({ preventScroll: true });
  });
  return b;
}
function absenceRows(list) {
  var by = {};
  list.forEach(function (l) { by[PI.absenceId(l)] = l; });
  var limits = store.get('limit:' + hideKey(), []);
  return PI.absences(list, state.absent, Array.isArray(limits) ? limits : [], function (id) { return isMadeUp(by[id]); });
}
function countAbsences(r) {
  return r.missed ? r.missed + ' ' + PI.plural(r.missed, 'nieobecność', 'nieobecności', 'nieobecności') + (r.made ? ', w tym odrabiane: ' + r.made : '') : 'Bez nieobecności';
}
/* "1 z 2": what counts against the limit; a make-up class takes an absence off */
function limitTag(r) {
  var n = r.missed - r.made;
  return el('span', 'tag' + (n >= r.limit && n ? ' over' : ''), n + ' z ' + r.limit + (n > r.limit ? ' · ponad limit' : ''));
}
function openAbsences() {
  var list = missable();
  openTool('Nieobecności', function (body) {
    para(body, 'Zaznacz zajęcia, na których Cię nie było. Widzisz to tylko Ty, w tej przeglądarce. Ile wolno opuścić, ustala prowadzący.');
    var last = list.filter(hasStarted).slice(-5).reverse();
    if (last.length) {
      h3(body, 'Ostatnie zajęcia');
      var ul = body.appendChild(el('ul', 'mylist'));
      ul.id = 'absentLast';
      last.forEach(function (l, i) {
        ul.appendChild(dateRow('', l.date, l.subject_full, [l.start, typeName(l.type_full)]))
          .appendChild(el('span', 'my-side')).appendChild(absentButton(l, 'absentLast' + i, openAbsences));
      });
    }
    h3(body, 'Przedmioty');
    var all = body.appendChild(el('ul', 'mylist'));
    all.id = 'absentAll';
    absenceRows(list).forEach(function (r) {
      var li = all.appendChild(myRow('li', '', r.subject, [typeName(r.type), countAbsences(r)]));
      if (r.limit != null) li.appendChild(el('span', 'my-side')).appendChild(limitTag(r));
      var open = li.querySelector('.my-main').appendChild(el('span', 'my-acts')).appendChild(el('button', 'link', 'Zajęcia i limit'));
      open.type = 'button';
      open.setAttribute('aria-label', 'Zajęcia i limit: ' + r.subject + ', ' + typeName(r.type));
      open.addEventListener('click', function () { openAbsence(r.subject, r.type); });
    });
  });
}
function openAbsence(subject, type) {
  var list = missable().filter(function (l) { return l.subject_full === subject && l.type_full === type; });
  var again = function () { openAbsence(subject, type); };
  openTool(subject, function (body) {
    var r = absenceRows(list)[0];
    var back = body.appendChild(el('button', 'link tint'));
    back.type = 'button';
    back.id = 'absentBack';
    back.append(icon('chevron-left'), 'Wszystkie przedmioty');
    back.addEventListener('click', function () { openAbsences(); $('toolClose').focus({ preventScroll: true }); });
    var sum = para(body, typeName(type) + ' (' + r.total + ' w semestrze) · ' + countAbsences(r).toLowerCase() + ' ');
    sum.setAttribute('role', 'status');
    if (r.limit != null) sum.appendChild(limitTag(r));
    body.appendChild(evenChoices(choices('Ile wolno opuścić', 'absentLimit',
      [['', 'Nie ustawiam'], [0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], r.limit == null ? '' : r.limit, function (v) {
        var rest = store.get('limit:' + hideKey(), []);
        rest = (Array.isArray(rest) ? rest : []).filter(function (x) { return x[0] !== subject || x[1] !== type; });
        if (v !== '') rest.push([subject, type, v]);
        store.set('limit:' + hideKey(), rest);
        again();
        $('absentLimit').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      }), ['–', '0', '1', '2', '3', '4', '5']));
    /* the faculty moved or removed a class marked as missed: only here can the mark be taken off */
    var ids = list.map(PI.absenceId);
    var gone = state.absent.filter(function (id) { return id.split('|').slice(2).join('|') === subject + '|' + type && ids.indexOf(id) < 0; });
    if (gone.length) {
      h3(body, 'Nie ma ich już w planie');
      var old = body.appendChild(el('ul', 'mylist'));
      old.id = 'absentGone';
      gone.sort().forEach(function (id, i) {
        var at = id.split('|'), l = { date: at[0], start: at[1], subject_full: subject, type_full: type };
        old.appendChild(dateRow('', l.date, subject, [l.start, 'zmienione przez wydział']))
          .appendChild(el('span', 'my-side')).appendChild(absentButton(l, 'absentGone' + i, again));
      });
    }
    var past = list.filter(hasStarted).reverse();
    if (!past.length) { para(body, 'Te zajęcia jeszcze się nie zaczęły.', 'muted'); return; }
    var ul = body.appendChild(el('ul', 'mylist'));
    ul.id = 'absentList';
    past.forEach(function (l) {
      var o = state.ord[PI.lessonKey(l)], li = ul.appendChild(dateRow('', l.date, subject, [l.start + '–' + l.end, roomOf(l)], 'Nr ' + (o ? o.n : 1)));
      li.appendChild(el('span', 'my-side')).appendChild(absentButton(l, 'absent' + PI.dayNumber(l.date) + '-' + toMin(l.start), again));
      if (!isAbsent(l)) return;
      var acts = li.querySelector('.my-main').appendChild(el('span', 'my-acts'));
      if (isMadeUp(l)) acts.appendChild(el('span', 'tag', 'Odrabiasz w innej grupie'));
      else if (hasCatchUp(type)) {
        var find = acts.appendChild(el('button', 'link', 'Gdzie odrobić?'));
        find.type = 'button';
        find.setAttribute('aria-label', 'Gdzie odrobić? Nr ' + (o ? o.n : 1) + ', ' + shortDate(l.date));
        find.addEventListener('click', function () { openMeeting(l); });
      }
    });
  });
}
