function hiddenTypes(hidden, sub) { return window.PlanICS.hiddenTypes(hidden, sub); }
function hidesAll(hidden, subjects) { return window.PlanICS.hidesAll(hidden, subjects); }
/* "Ćwiczenia" -> "ćwiczenia", "Wykład" -> "wykłady": how a row under the subject names its classes */
var TYPE_PLURAL = { 'Wykład': 'wykłady', 'Ćwiczenia': 'ćwiczenia', 'Laboratorium': 'laboratoria', 'Projekt': 'projekty',
  'Seminarium': 'seminaria', 'Egzamin': 'egzaminy', 'Zaliczenie': 'zaliczenia' };
function typeLabel(type) { return type ? TYPE_PLURAL[type] || typeName(type) : 'bez rodzaju'; }
function openSubjects() {
  /* subject name -> the types unticked in the sheet */
  var off = {};
  state.subjects.forEach(function (sub) { off[sub.name] = hiddenTypes(state.hidden, sub); });
  var pending = function () {
    var out = [];
    state.subjects.forEach(function (sub) {
      if (off[sub.name].length >= sub.types.length) out.push(sub.name);
      else sub.types.forEach(function (t) { if (off[sub.name].indexOf(t.type) >= 0) out.push([sub.name, t.type]); });
    });
    return out;
  };
  var saved = JSON.stringify(pending());
  openTool('Moje przedmioty', function (body) {
    para(body, 'Odznacz to, czego nie masz, np. lektorat do wyboru. Zniknie z planu, statystyk i pobranego pliku .ics, ale tylko w tej przeglądarce. Subskrypcja kalendarza nadal zawiera cały plan.');
    var list = body.appendChild(el('ul', 'mylist mysubjects'));
    var syncs = [];
    var check = function (parent, content) {
      var row = parent.appendChild(el('label', 'check'));
      var cb = row.appendChild(el('input'));
      cb.type = 'checkbox';
      row.append(content);
      return cb;
    };
    state.subjects.forEach(function (sub, i) {
      var item = list.appendChild(el('li', 'mysub'));
      var head = item.appendChild(el('div', 'mysub-head'));
      var row = myRow('span', 'mysub-row', sub.name, sub.types.map(function (t, k) {
        var kind = typeLabel(t.type);
        return (k ? kind : kind.charAt(0).toUpperCase() + kind.slice(1)) + ' ' + t.count;
      }));
      row.style.setProperty('--c', safeColor(sub.color));  /* a hidden subject has no colour in the plan on screen */
      var cb = check(head, row);
      var boxes = [];
      /* ticked while any of it is shown; part-hidden shows as mixed, and a click on it shows everything again */
      var sync = function () {
        var n = off[sub.name].length;
        cb.indeterminate = n > 0 && n < sub.types.length;
        cb.checked = n === 0;
        boxes.forEach(function (b, k) { b.checked = off[sub.name].indexOf(sub.types[k].type) < 0; });
        item.classList.toggle('is-off', n === sub.types.length);
        refresh();
      };
      cb.addEventListener('change', function () {
        off[sub.name] = cb.checked ? [] : sub.types.map(function (t) { return t.type; });
        sync();
      });
      if (sub.types.length > 1) {
        var parts = item.appendChild(el('div', 'mysub-parts'));
        parts.id = 'mysub-' + i;
        parts.hidden = !(off[sub.name].length && off[sub.name].length < sub.types.length); /* open when part of it is hidden */
        var toggle = head.appendChild(el('button', 'mysub-toggle'));
        toggle.type = 'button';
        toggle.setAttribute('aria-controls', parts.id);
        toggle.setAttribute('aria-expanded', String(!parts.hidden));
        toggle.setAttribute('aria-label', 'Rodzaje zajęć: ' + sub.name);
        toggle.appendChild(icon('chevron-down'));
        toggle.addEventListener('click', function () {
          parts.hidden = !parts.hidden;
          toggle.setAttribute('aria-expanded', String(!parts.hidden));
        });
        sub.types.forEach(function (t) {
          var b = check(parts, typeLabel(t.type));
          b.addEventListener('change', function () {
            off[sub.name] = off[sub.name].filter(function (x) { return x !== t.type; });
            if (!b.checked) off[sub.name].push(t.type);
            sync();
          });
          boxes.push(b);
        });
      }
      syncs.push(sync);
    });
    /* the buttons stay in view under a long list */
    var foot = body.appendChild(el('div', 'sheet-foot'));
    var none = foot.appendChild(el('p', null, 'Zostaw przynajmniej jeden przedmiot.'));
    var actions = foot.appendChild(el('div', 'session-actions'));
    var apply = actions.appendChild(el('button', 'dl primary', 'Zastosuj'));
    apply.type = 'button';
    apply.addEventListener('click', function () {
      store.set('hide:' + hideKey(), pending());
      location.reload();
    });
    var refresh = function () {
      var now = pending(), all = hidesAll(now, state.subjects);
      none.hidden = !all;
      apply.disabled = all || JSON.stringify(now) === saved;
      reset.disabled = !now.length && saved === '[]';
    };
    var reset = actions.appendChild(el('button', 'link', 'Pokaż wszystkie'));
    reset.type = 'button';
    reset.addEventListener('click', function () {
      store.set('hide:' + hideKey(), []);
      location.reload();
    });
    syncs.forEach(function (f) { f(); });
  });
}
