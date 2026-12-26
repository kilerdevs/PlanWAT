/* ---------- favourites and recent groups (shown on the front page) ---------- */
function initFavourite() {
  var g = groupCode();
  var list = function (k) { var v = store.get(k, []); return Array.isArray(v) ? v : []; };
  var recent = list('recent').filter(function (x) { return x !== g; });
  recent.unshift(g);
  store.set('recent', recent.slice(0, 8));
  var btn = $('favBtn');
  var paint = function () {
    var on = list('favs').indexOf(g) >= 0;
    btn.setAttribute('aria-pressed', String(on));
    $('favText').textContent = on ? 'W ulubionych' : 'Dodaj do ulubionych';
  };
  btn.addEventListener('click', function () {
    var favs = list('favs');
    var at = favs.indexOf(g);
    if (at >= 0) favs.splice(at, 1); else favs.push(g);
    store.set('favs', favs);
    paint();
    toast(at >= 0 ? 'Usunięto z ulubionych' : 'Dodano do ulubionych: znajdziesz ją na stronie głównej');
  });
  paint();
}

/* ---------- "the plan changed since your last visit" ---------- */
function seenKey() { return 'seen:' + hideKey(); }  /* per group and term, like the hidden subjects */
/* before the first render, so a changed class carries its tag from the start */
function findChanges() {
  var before = store.get(seenKey(), null);
  var hidden = store.get('hide:' + hideKey(), []);  /* as saved: state.hidden has lost the subjects this plan dropped */
  var d = Array.isArray(before) && before.length ?
    window.PlanICS.planChanges(before.map(String), state.fingerprint, Array.isArray(hidden) ? hidden : []) : null;
  state.changes = d;
  state.changed = null;
  /* an emptied plan is no news and no visit: the next classes are compared with the last ones seen */
  if (!d) { if (state.fingerprint.length) store.set(seenKey(), state.fingerprint); return; }
  state.changed = {};
  d.added.forEach(function (l) { state.changed[window.PlanICS.lessonKey(l)] = 'Nowe'; });
  d.moved.forEach(function (m) {
    var when = m.from.date !== m.to.date ? 'terminu' : m.from.start !== m.to.start || m.from.end !== m.to.end ? 'godziny' : '';
    state.changed[window.PlanICS.lessonKey(m.to)] = 'Zmiana ' + [when, m.from.room !== m.to.room ? 'sali' : ''].filter(Boolean).join(' i ');
  });
}
function initChanges() {
  var d = state.changes;
  if (!d) return;
  var parts = [];
  if (d.moved.length) parts.push(d.moved.length + ' ' + PI.plural(d.moved.length, 'przeniesione zajęcia', 'przeniesione zajęcia', 'przeniesionych zajęć'));
  if (d.added.length) parts.push(d.added.length + ' ' + PI.plural(d.added.length, 'nowe zajęcia', 'nowe zajęcia', 'nowych zajęć'));
  if (d.removed.length) parts.push(d.removed.length + ' ' + PI.plural(d.removed.length, 'usunięte', 'usunięte', 'usuniętych'));
  $('changeText').textContent = 'Plan zmienił się od ostatniej wizyty: ' + parts.join(', ') + '.';
  $('changeNotice').hidden = false;
  $('changeOk').addEventListener('click', function () {
    store.set(seenKey(), state.fingerprint);
    state.changes = state.changed = null;
    $('changeNotice').hidden = true;
    render();
    if (state.view === 'list') { renderList(); applyFocus(); }
  });
  $('changeShow').addEventListener('click', function () {
    openTool('Zmiany w planie', function (body) {
      drawChanges(body, d, h3);
      para(body, 'Nowe i przeniesione zajęcia mają w planie etykietę. „OK” pod komunikatem zapisuje obecny plan jako przejrzany i ją usuwa.', 'muted');
    });
  });
}
/* moved, new and removed classes as lists; `title` writes a list's heading */
function drawChanges(body, d, title) {
  var section = function (name, items, row) {
    if (!items.length) return;
    title(body, name + ' (' + items.length + ')');
    var ul = body.appendChild(el('ul', 'mylist'));
    items.forEach(function (x) { ul.appendChild(row(x)); });
  };
  var hours = function (l) { return l.start + '–' + l.end; };
  var row = function (l, time, room) {
    return dateRow('', l.date, l.subject_full, [time, isReservation(l) ? '' : typeName(l.type_full), room], subjectLabel(l));
  };
  var plain = function (l) { return row(l, hours(l), roomOf(l)); };
  section('Przeniesione', d.moved, function (m) {
    var newDay = m.from.date !== m.to.date, newTime = hours(m.from) !== hours(m.to), newRoom = m.from.room !== m.to.room;
    var side = function (l) { return [newDay ? DOW_SHORT[dowIndex(l.date)] + ' ' + l.date.slice(8) + '.' + l.date.slice(5, 7) : '', newTime ? hours(l) : '', newRoom ? (roomOf(l) ? 'sala ' + roomOf(l) : 'bez sali') : ''].filter(Boolean).join(', '); };
    var li = row(m.to, newTime ? '' : hours(m.to), newRoom ? '' : roomOf(m.to));
    var what = li.querySelector('.my-main').appendChild(el('span', 'my-move', side(m.from) + ' → '));
    what.appendChild(el('b', null, side(m.to)));
    return li;
  });
  section('Nowe', d.added, plain);
  section('Usunięte', d.removed, plain);
}

function roomOf(x) { return x.room && x.room !== '-' ? x.room : ''; }
/* a row of the session sheet, of my own classes, of a change or of a comparison: capsule, name, details */
function myRow(tag, cls, name, details, label) {
  var row = el(tag, cls);
  row.style.setProperty('--c', safeColor(state.data.subjectColors[name]));
  row.appendChild(el('span', 'cap'));
  var main = row.appendChild(el('span', 'my-main'));
  main.appendChild(el('b', null, label || name));
  var bits = main.appendChild(el('span', 'my-bits'));
  details.filter(Boolean).forEach(function (d, i, all) {
    bits.append(el('span', null, d + (i < all.length - 1 ? ' ·' : '')), ' ');
  });
  return row;
}
/* what stands before the capsule: a day over its month, a start over its end */
function rowTile(row, big, small) {
  var tile = el('span', 'my-date');
  tile.append(el('b', null, big), ' ' + small);
  row.prepend(tile);
  return row;
}
function dateRow(cls, iso, name, details, label) {
  var day = fmtDayDate(isoToLocalDate(iso)).split(' ');
  return rowTile(myRow('li', 'session-row' + cls, name, [DOW_SHORT[dowIndex(iso)] + ' ' + details[0]].concat(details.slice(1)), label), day[0], day[1]);
}
