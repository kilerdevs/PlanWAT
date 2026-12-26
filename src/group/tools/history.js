/* ---------- server-built plan history (zmiany.json from the data branch's git history) ---------- */
var historyFeed = null;
function historyLesson(l) {
  return { date: l[0], start: l[1], end: l[2], subject_full: l[3], type_full: l[4], room: l[5] };
}
function drawHistory(body, feed) {
  body.replaceChildren();
  var days = Number(feed && feed.days) || 30;
  para(body, 'Zmiany planu z ostatnich ' + days + ' dni, od najnowszej.', 'muted');
  if (planFile !== 'plan.ics') para(body, 'Historia dotyczy bieżącego semestru grupy.', 'muted');
  var changes = (feed && feed.changes) || [];
  if (!changes.length) {
    para(body, 'Brak zmian w planie w ostatnich ' + days + ' dniach.', 'muted');
    return;
  }
  changes.forEach(function (change) {
    var at = String((change && change.at) || '');
    var title = at.length >= 10 ? fmtFullDate(at.slice(0, 10)) : 'Zmiana';
    if (at.length >= 16) title += ', ' + at.slice(11, 16);
    h3(body, title);
    drawChanges(body, window.PlanICS.pairMoves((change.added || []).map(historyLesson), (change.removed || []).map(historyLesson)),
      function (parent, text) { return para(parent, text, 'history-sub'); });
  });
  para(body, 'Porównujemy kolejne opublikowane wersje planu.', 'muted');
}
function openHistory() {
  openTool('Historia zmian', function (body) {
    if (historyFeed) { drawHistory(body, historyFeed); return; }
    skeleton(body, 'rows', 'Wczytywanie historii zmian…');
    fetch('zmiany.json', { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (feed) {
      historyFeed = feed;
      if (!tool || !tool.open || $('toolTitle').textContent !== 'Historia zmian') return;
      drawHistory(body, feed);
    }, function () {
      if (!tool || !tool.open || $('toolTitle').textContent !== 'Historia zmian') return;
      body.replaceChildren();
      para(body, 'Nie udało się wczytać historii zmian. Spróbuj ponownie później.', 'muted');
    });
  });
}
