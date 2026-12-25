/* ---------- subject progress ---------- */
function renderProgress() {
  var list = $('subjList');
  list.replaceChildren();
  var year = PI.yearOf(groupCode());
  PI.subjectProgress(state.official, todayIso(), nowMinutes()).forEach(function (sp) {
    var li = el('li', 'subj-row');
    var sw = el('span', 'sw');
    sw.style.setProperty('--sw', safeColor(state.data.subjectColors[sp.subject]));
    li.appendChild(sw);
    li.appendChild(el('span', 'subj-name', sp.subject));
    li.appendChild(el('span', 'subj-n', sp.done + ' z ' + sp.total));
    var next = sp.next
      ? 'Następne: ' + shortDate(sp.next.date) + ', ' + sp.next.start + (sp.next.room && sp.next.room !== '-' ? ' · ' + sp.next.room : '')
      : 'Wszystkie zajęcia już się odbyły';
    li.appendChild(el('span', 'subj-meta', next));
    /* one small tile per type (a lecture and its exercises keep their own pace); a tile opens the list of its
       meetings under the tiles, and a meeting of a type that is made up opens "Gdzie odrobić?" for that very one */
    var tiles = li.appendChild(el('div', 'ptypes'));
    var panel = el('div', 'meet-panel');
    panel.hidden = true;
    panel.id = 'meets-' + list.children.length;
    sp.types.forEach(function (t) {
      var label = typeName(t.type);
      var tile = tiles.appendChild(el('button', 'ptype'));
      tile.type = 'button';
      tile.setAttribute('aria-expanded', 'false');
      tile.setAttribute('aria-controls', panel.id);
      var head = tile.appendChild(el('span', 'ptype-head'));
      head.appendChild(el('span', 'ptype-name', label));
      head.appendChild(el('span', 'ptype-n', t.done + ' z ' + t.total));
      var track = tile.appendChild(el('span', 'track'));
      track.setAttribute('role', 'progressbar');
      track.setAttribute('aria-label', sp.subject + ', ' + label + ': odbyte zajęcia');
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', String(t.total));
      track.setAttribute('aria-valuenow', String(t.done));
      track.appendChild(el('span', 'fill')).style.setProperty('--p', String(Math.round(t.done / t.total * 100)));
      tile.addEventListener('click', function () {
        var open = tile.getAttribute('aria-expanded') !== 'true';
        tiles.querySelectorAll('.ptype').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
        tile.setAttribute('aria-expanded', String(open));
        panel.hidden = !open;
        if (open) fillMeetings(panel, sp.subject, t, label, !!year && PI.canCatchUp(t.type));
      });
    });
    li.appendChild(panel);
    list.appendChild(li);
  });
}

/* the meetings of one type of a subject, as small chips: the done ones solid, the coming ones outlined */
function fillMeetings(panel, subject, t, label, makeUp) {
  panel.replaceChildren();
  var head = panel.appendChild(el('div', 'meet-head'));
  head.appendChild(el('span', null, makeUp ? 'Wybierz spotkanie, aby znaleźć, gdzie je odrobić.' : label + ': wszystkie spotkania.'));
  if (makeUp) {
    var all = head.appendChild(el('button', 'link tint'));
    all.type = 'button';
    all.append(icon('search'), 'Gdzie odrobić?');
    all.setAttribute('aria-label', 'Gdzie odrobić: ' + subject);
    all.addEventListener('click', function () { useTool('openCatchUp', subject, [t.type]); });
  }
  var ol = panel.appendChild(el('ol', 'meet-list'));
  t.lessons.forEach(function (m) {
    var l = m.lesson;
    var when = shortDate(l.date) + ', ' + l.start + (l.room && l.room !== '-' ? ' · ' + l.room : '');
    var chip = ol.appendChild(el('li')).appendChild(el(makeUp ? 'button' : 'span', 'meet' + (m.done ? ' is-done' : '')));
    chip.appendChild(el('b', null, String(m.n)));
    chip.appendChild(el('span', null, shortDate(l.date)));
    chip.title = label + ' nr ' + m.n + ' · ' + when + (m.done ? ' · odbyte' : '');
    if (makeUp) {
      chip.type = 'button';
      chip.setAttribute('aria-label', 'Gdzie odrobić: ' + label + ' nr ' + m.n + ', ' + when + (m.done ? ', odbyte' : ''));
      chip.addEventListener('click', function () { useTool('openMeeting', l); });
    }
  });
}
