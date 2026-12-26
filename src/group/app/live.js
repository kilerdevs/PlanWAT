/* ---------- live status: rows in the shown week + the Live card ---------- */
function updateLive(fresh) {
  var now = window.PlanICS.now();
  var today = isoOf(now);
  var mins = now.getHours() * 60 + now.getMinutes();
  ['weekBody', 'listView'].forEach(function (id) { updateRows($(id).querySelectorAll('.lesson'), today, mins, fresh); });
  updateLiveCard(today, mins);
}

function updateRows(rows, today, mins, fresh) {
  var nextFound = false;
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var date = row.getAttribute('data-date');
    var s = toMin(row.getAttribute('data-start'));
    var e = toMin(row.getAttribute('data-end'));
    var text = row.querySelector('.st-text');
    var wasDone = row.classList.contains('is-done');
    row.classList.remove('is-now', 'is-next', 'is-done');
    row.style.removeProperty('--prog');
    if (date !== today) {
      if (date < today) row.classList.add('is-done'); /* every earlier day is finished, not only today's classes */
      continue;
    }
    if (mins >= e) {
      row.classList.add('is-done');
      if (!wasDone && !fresh) restartAnim(row, 'just-done');
    } else if (mins >= s) {
      row.classList.add('is-now');
      row.style.setProperty('--prog', String((mins - s) / (e - s)));
      text.textContent = 'Teraz · do ' + row.getAttribute('data-end');
    } else if (!nextFound) {
      nextFound = true;
      row.classList.add('is-next');
      text.textContent = 'Następne · ' + fmtCountdown(s - mins);
    }
  }
}

function lessonsOn(iso) {
  var weeks = state.data.weeks;
  for (var i = 0; i < weeks.length; i++) {
    var mon = isoToLocalDate(weeks[i].monday);
    for (var k = 0; k < DAY_ORDER.length; k++) {
      if (isoOf(addDays(mon, k)) === iso) return ((weeks[i].days && weeks[i].days[DAY_ORDER[k]]) || []).filter(isShownLesson);
    }
  }
  return [];
}

/* the next class after now, for the #nastepne home-screen shortcut and the Live card: today's rest first, then the days after */
function nextTarget() {
  var now = window.PlanICS.now();
  var today = isoOf(now);
  var mins = now.getHours() * 60 + now.getMinutes();
  var weeks = state.data.weeks;
  for (var i = 0; i < weeks.length; i++) {
    var mon = isoToLocalDate(weeks[i].monday);
    for (var k = 0; k < DAY_ORDER.length; k++) {
      var iso = isoOf(addDays(mon, k));
      if (iso < today) continue;
      var list = ((weeks[i].days && weeks[i].days[DAY_ORDER[k]]) || []).filter(function (l) { return isShownLesson(l) && !isReservation(l); });
      list.sort(function (a, b) { return toMin(a.start) - toMin(b.start); });
      for (var j = 0; j < list.length; j++) {
        if (iso !== today || toMin(list[j].start) > mins) return list[j];
      }
    }
  }
  return null;
}

/* "jutro", "pojutrze", "czw 07.01 (za 14 dni)" */
function dayAhead(today, iso) {
  var n = PI.dayNumber(iso) - PI.dayNumber(today);
  return n === 1 ? 'jutro' : n === 2 ? 'pojutrze' : shortDate(iso) + ' (za ' + n + ' dni)';
}

function updateLiveCard(today, mins) {
  var card = $('live');
  var list = lessonsOn(today).filter(function (l) { return !isReservation(l); });
  var cur = null, next = null;
  for (var i = 0; i < list.length; i++) {
    var s = toMin(list[i].start), e = toMin(list[i].end);
    if (mins >= s && mins < e && !cur) cur = list[i];
    else if (s > mins && !next) next = list[i];
  }
  var later = cur || next ? null : nextTarget();  /* today is over, or free: the card turns to the next day with classes */
  var main = cur || next || later;
  if (!main) { card.hidden = true; state.liveTarget = null; return; }
  state.liveTarget = { date: main.date, start: main.start };
  var color = safeColor(state.data.subjectColors[main.subject_full]);
  card.style.setProperty('--c', color);
  card.classList.toggle('is-now', !!cur);
  var cap = $('liveCap');
  if (cur) cap.style.setProperty('--prog', String((mins - toMin(cur.start)) / (toMin(cur.end) - toMin(cur.start))));
  else cap.style.setProperty('--prog', '0');
  $('liveStatus').textContent = cur ? 'Teraz · do ' + cur.end :
    'Następne · ' + (next ? fmtCountdown(toMin(next.start) - mins) : dayAhead(today, later.date));
  $('liveSubj').textContent = subjectLabel(main);
  var hasRoom = main.room && main.room !== '-';
  $('liveRoomWrap').hidden = !hasRoom;
  $('liveRoom').textContent = hasRoom ? main.room : '';
  $('liveTime').textContent = main.start + '–' + main.end;
  $('liveType').textContent = typeLine(main);
  var nx = $('liveNext');
  if (cur && next) {
    var nextRoom = next.room && next.room !== '-' ? ' · ' + next.room : '';
    var walk = Campus.transfer(cur.room, next.room);
    if (walk) nextRoom += ' (~' + walk.minutes + ' min pieszo)';
    nx.textContent = 'Następne · ' + fmtCountdown(toMin(next.start) - mins) + ' · ' + subjectLabel(next) + nextRoom;
    nx.hidden = false;
  } else {
    nx.hidden = true;
  }
  card.hidden = false;
}

function applyFocus() {
  var body = $('weekBody');
  body.classList.toggle('has-focus', !!state.focus);
  $('listView').classList.toggle('has-focus', !!state.focus);
  var rows = document.querySelectorAll('#weekBody .lesson, #listView .lesson');
  for (var i = 0; i < rows.length; i++) {
    rows[i].classList.toggle('is-dim', !!state.focus && rows[i].getAttribute('data-subject') !== state.focus);
  }
  if (state.view === 'month') renderMonth();
  var items = $('legendGrid').querySelectorAll('.chip');
  for (var j = 0; j < items.length; j++) {
    items[j].setAttribute('aria-pressed', String(items[j].getAttribute('data-subject') === state.focus));
  }
}

function renderLegend() {
  var grid = $('legendGrid');
  grid.replaceChildren();
  Object.keys(state.data.subjectColors).filter(function (name) {
    return name !== '-' && name !== '–' && state.extraTitles.indexOf(name) < 0;
  }).sort().forEach(function (name, i) {
    var item = el('button', 'chip');
    item.type = 'button';
    item.setAttribute('data-subject', name);
    item.setAttribute('aria-pressed', 'false');
    item.style.setProperty('--sw', safeColor(state.data.subjectColors[name]));
    item.style.setProperty('--i', String(i));
    item.appendChild(el('span', 'sw'));
    item.appendChild(el('span', null, name));
    item.addEventListener('click', function () {
      state.focus = state.focus === name ? null : name;
      applyFocus();
    });
    grid.appendChild(item);
  });
}

/* the term on the progress bar: from the first Monday to the last week's Sunday, in ms */
function semBounds() {
  var weeks = state.official.weeks;
  return [isoToLocalDate(weeks[0].monday).getTime(), addDays(isoToLocalDate(weeks[weeks.length - 1].monday), 6).getTime()];
}
/* marks the week on screen on the semester bar, forwards or back; the current week needs no mark (the fill ends there) */
function markSemWeek() {
  var wk = $('semWeek');
  if (!wk) return;
  var b = semBounds(), span = b[1] - b[0];
  var from = isoToLocalDate(state.data.weeks[state.weekIndex].monday).getTime();
  wk.style.setProperty('--wl', String(Math.max(0, Math.min(100, (from - b[0]) / span * 100))));
  wk.style.setProperty('--ww', String(Math.min(100, 7 * 864e5 / span * 100)));
  wk.classList.toggle('on', state.weekIndex !== state.currentIndex);
}
function renderSemester() {
  var bounds = semBounds(), start = bounds[0], end = bounds[1];
  var pct = Math.round(Math.max(0, Math.min(1, (Date.now() - start) / (end - start))) * 100);
  var label = $('semPct');
  $('semTrack').setAttribute('aria-valuenow', String(pct));
  if (reduceMotion) {
    $('semFill').style.setProperty('--p', String(pct));
    label.textContent = pct + '%';
    return;
  }
  setTimeout(function () {
    $('semFill').style.setProperty('--p', String(pct));
    var t0 = null;
    (function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / 1600);
      var eased = 1 - Math.pow(1 - k, 4);
      label.textContent = Math.round(pct * eased) + '%';
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }, 450);
}
