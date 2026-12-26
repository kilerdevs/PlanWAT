/* another group's page at one class: it opens that week and flashes the class */
function classUrl(group, date, start) {
  return siteUrl(encodeURIComponent(group) + '/').href + '#d=' + date + '&s=' + start;
}
/* a late download draws only into the sheet that asked for it, still open */
function toolShows(title) { return tool.open && $('toolTitle').textContent === title; }
var MAX_COMPARE = 3;
var jsonCache = {};
function getJSON(rel) {
  if (!jsonCache[rel]) {
    jsonCache[rel] = fetch(siteUrl(rel), { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
    jsonCache[rel].catch(function () { delete jsonCache[rel]; });
  }
  return jsonCache[rel];
}
/* placeholder while a tool's data loads, shaped like what replaces it (kind: rows, cards or hero); the caller's
   render clears it. Screen readers get the label, the shapes are hidden from them. */
function skeleton(parent, kind, label) {
  var s = el('div', 'skel skel-' + kind);
  s.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < (kind === 'cards' ? 6 : 4); i++) s.appendChild(el('span'));
  parent.appendChild(s);
  var p = parent.appendChild(el('p', 'vh', label));
  p.setAttribute('role', 'status');
  return s;
}
function field(label, control) {
  var f = el('label', 'field');
  f.appendChild(el('span', null, label));
  f.appendChild(control);
  return f;
}
function option(value) {
  var o = el('option');
  o.value = value;
  return o;
}
/* one-of-several choice as toggle chips; used instead of <select>, whose WebKit rendering trips the CSP */
/* a choice row as one line of equal buttons; short labels, if given, replace long ones, the long one stays the label */
function evenChoices(wrap, short) {
  var row = wrap.querySelector('.choices');
  row.classList.add('even');
  Array.prototype.forEach.call(row.children, function (b, i) {
    var long = b.textContent;
    if (!short || short[i] === long) return;
    // the spoken name must contain the visible text (WCAG 2.5.3): "Nd" is not in "Niedziela"
    b.setAttribute('aria-label', long.toLowerCase().indexOf(short[i].toLowerCase()) >= 0 ? long : long + ' (' + short[i] + ')');
    b.textContent = short[i];
  });
  return wrap;
}
function choices(label, id, items, current, onPick) {
  var wrap = el('div', 'field');
  wrap.appendChild(el('span', null, label));
  var row = el('div', 'choices');
  row.id = id;
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', label);
  items.forEach(function (it) {
    var b = el('button', 'choice', it[1]);
    b.type = 'button';
    b.setAttribute('data-value', String(it[0]));
    b.setAttribute('aria-pressed', String(String(it[0]) === String(current)));
    b.addEventListener('click', function () {
      // the pressed state moves here once, for callers that do not redraw (the day picker kept the old day lit)
      Array.prototype.forEach.call(row.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      onPick(it[0]);
    });
    row.appendChild(b);
  });
  wrap.appendChild(row);
  return wrap;
}
function rowItem(t, m) {
  var li = el('li');
  li.appendChild(el('span', 't', t));
  li.appendChild(el('span', 'm', m));
  return li;
}
