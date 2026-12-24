/* What a student keeps in this browser, on the move: to another device in a link, and to the next semester.
   The link: favourite groups, hidden subjects and own classes. The data sits after
   the # of the address, a part browsers never send to a server. Everything read back is checked here, field by field:
   a link can come from anyone. No DOM access, so node:test covers it. */
(function (/** @type {any} */ root) {
  'use strict';

  var GROUP = /^[A-Za-z][\w.-]{0,39}$/;
  var KEY = /^[A-Za-z][\w.-]{0,39}(:plan-[\w.-]{1,40}\.ics)?$/;  /* a group, or a group and its other term (group.html hideKey) */
  var CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
  var DAY = /^\d{4}-\d{2}-\d{2}$/;
  var KINDS = ['exam', 'credit'];
  var PER_TERM = ['hide:', 'extras:', 'seen:'];  /* saved separately for each term of a group */
  var MAX_ITEMS = 100, MAX_TEXT = 20000;

  function toText(value) {
    var bin = '';
    new TextEncoder().encode(JSON.stringify(value)).forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromText(text) {
    var bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, function (c) { return c.charCodeAt(0); })));
  }

  /* an own class as a short list, so the code stays small enough to scan */
  function pack(x) {
    var c = x.catchup;
    return [x.id, x.title, x.room || '', x.start, x.end, x.weekly ? Number(x.dow) : x.date, x.from || '', x.kind || 0]
      .concat(c ? [c.group, c.type, c.n] : []);
  }
  function str(v, max) { return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : ''; }
  function unpack(p) {
    if (!Array.isArray(p)) return null;
    var weekly = typeof p[5] === 'number', title = str(p[1], 80);
    if (!/^\w{1,40}$/.test(str(p[0], 41)) || !title || !CLOCK.test(p[3]) || !CLOCK.test(p[4]) || p[3] >= p[4]) return null;
    if (weekly ? [0, 1, 2, 3, 4, 5, 6].indexOf(p[5]) < 0 : !DAY.test(p[5])) return null;
    var x = { id: str(p[0], 40), title: title, room: str(p[2], 40), start: p[3], end: p[4], weekly: weekly,
      dow: weekly ? p[5] : null, date: weekly ? null : p[5] };
    if (DAY.test(p[6])) x.from = p[6];
    if (!weekly && KINDS.indexOf(p[7]) >= 0) x.kind = p[7];
    if (!weekly && GROUP.test(p[8]) && p[10] >= 1 && p[10] === Math.floor(p[10])) x.catchup = { group: p[8], type: str(p[9], 40), n: p[10] };
    return x;
  }

  function entries(o) { return o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).filter(function (k) { return KEY.test(k); }).slice(0, MAX_ITEMS) : []; }
  function hiddenList(list) {
    return (Array.isArray(list) ? list : []).slice(0, MAX_ITEMS).filter(function (h) {
      var ok = function (s) { return typeof s === 'string' && s.length <= 200; };
      return ok(h) || (Array.isArray(h) && h.length === 2 && ok(h[0]) && ok(h[1]));
    });
  }

  /* { favs: [group], hide: { key: [subject | [subject, type]] }, extras: { key: [own class] } } -> text for a link */
  function encode(data) {
    var out = { v: 1 }, hide = {}, extras = {};
    entries(data.hide).forEach(function (k) { if (data.hide[k].length) hide[k] = data.hide[k]; });
    entries(data.extras).forEach(function (k) { if (data.extras[k].length) extras[k] = data.extras[k].map(pack); });
    if (data.favs && data.favs.length) out.f = data.favs;
    if (Object.keys(hide).length) out.h = hide;
    if (Object.keys(extras).length) out.x = extras;
    return toText(out);
  }
  /* the same shape back, only what is valid; null when the text is not such a link, or carries nothing */
  function decode(text) {
    var raw = null;
    if (typeof text !== 'string' || text.length > MAX_TEXT) return null;
    try { raw = fromText(text); } catch { /* cut short, or not ours */ }
    if (!raw || raw.v !== 1) return null;
    var out = { favs: [], hide: {}, extras: {} };
    (Array.isArray(raw.f) ? raw.f : []).slice(0, MAX_ITEMS).forEach(function (g) {
      if (typeof g === 'string' && GROUP.test(g) && out.favs.indexOf(g) < 0) out.favs.push(g);
    });
    entries(raw.h).forEach(function (k) { var list = hiddenList(raw.h[k]); if (list.length) out.hide[k] = list; });
    entries(raw.x).forEach(function (k) {
      var list = (Array.isArray(raw.x[k]) ? raw.x[k] : []).slice(0, MAX_ITEMS).map(unpack).filter(Boolean);
      if (list.length) out.extras[k] = list;
    });
    return out.favs.length || Object.keys(out.hide).length || Object.keys(out.extras).length ? out : null;
  }
  /* own classes from a link added to the ones here: the same entry (by id) is replaced, not doubled; at most `limit` */
  function mergeExtras(mine, theirs, limit) {
    var ids = theirs.map(function (x) { return x.id; });
    return mine.filter(function (x) { return ids.indexOf(x.id) < 0; }).concat(theirs).slice(0, limit);
  }

  /* "2026-27-lato" -> "2026-27-zima", "2027-28-zima" -> "2026-27-lato"; null for any other name */
  function termBefore(id) {
    var m = /^(\d{4})-\d{2}-(zima|lato)$/.exec(id);
    if (!m) return null;
    var y = Number(m[1]) - (m[2] === 'zima' ? 1 : 0);
    return y + '-' + String((y + 1) % 100).padStart(2, '0') + (m[2] === 'zima' ? '-lato' : '-zima');
  }
  /* A group's current term is kept under the group's own name, any other under "<group>:plan-<term>.ics" (group.html
     hideKey). When the page turns to a new term, what was saved for the old one moves to its own name, and what was
     set up early for the new one becomes current. Own dates still to come stay in sight: retakes outlast a semester.
     `plan`: { start, seen } of the plan on show, or null when it is not the current term's. Returns whether hidden subjects
     or own classes moved away. */
  function turnTerm(store, group, term, plan, today, limit) {
    var last = store.get('term:' + group, null), moved = false;
    if (!term || last === term) return false;
    var list = function (key) { var v = store.get(key, []); return Array.isArray(v) ? v : []; };
    if (!last) {
      /* the last visit was before terms were noted: a plan seen then, all of it older than this term, was the one before */
      if (!plan) return false;
      var seen = list('seen:' + group);
      if (seen.length && seen.every(function (k) { return String(k) < plan.start && plan.seen.indexOf(k) < 0; })) last = termBefore(term);
    }
    store.set('term:' + group, term);
    if (!last) return false;
    PER_TERM.forEach(function (kind) {
      var old = list(kind + group), early = kind + group + ':plan-' + term + '.ics', next = list(early);
      if (!old.length && !next.length) return;
      store.set(kind + group + ':plan-' + last + '.ics', old);
      store.set(early, []);
      if (kind === 'extras:') next = mergeExtras(next, old.filter(function (x) { return x && !x.weekly && x.date >= today; }), limit);
      store.set(kind + group, next);
      if (kind !== 'seen:' && old.length) moved = true;
    });
    return moved;
  }

  var PlanTransfer = { encode: encode, decode: decode, mergeExtras: mergeExtras, turnTerm: turnTerm };
  if (typeof module === 'object' && module.exports) module.exports = PlanTransfer;
  else root.PlanTransfer = PlanTransfer;
})(this);
