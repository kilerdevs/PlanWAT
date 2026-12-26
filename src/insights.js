/* Plan insights: pure functions over the plan model from PlanICS.toPlan and the JSON files written by
   build.py (data/year/<PREFIX>.json). No DOM access, so node:test covers them.
   Times are "HH:MM" strings in the plan model and minutes after midnight everywhere else. */
/* global require */
(function (/** @type {any} */ root) {
  'use strict';

  /** @type {any} */
  var ICS = typeof module === 'object' && module.exports ? require('./ics.js') : root.PlanICS;  /* bundled ahead of this file */

  var DAY_KEYS = ['PONIEDZIAŁEK', 'WTOREK', 'ŚRODA', 'CZWARTEK', 'PIĄTEK', 'SOBOTA', 'NIEDZIELA'];
  var EXAM_TYPES = ['Zaliczenie', 'Egzamin', 'Kolokwium'];

  function pad2(n) { return String(n).padStart(2, '0'); }
  function toMin(hhmm) { var p = String(hhmm).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function hhmm(min) { return pad2(Math.floor(min / 60)) + ':' + pad2(min % 60); }
  function fromIso(iso) { var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function isoOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function addDays(d, n) { var c = new Date(d.getTime()); c.setDate(c.getDate() + n); return c; }
  /* local calendar days between two ISO dates, immune to DST */
  function dayNumber(iso) { var p = String(iso).split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }
  function isoFromDayNumber(n) { var d = new Date(n * 864e5); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }

  /* "1 h 35 min", "45 min", "2 h" */
  function fmtDuration(min) {
    var h = Math.floor(min / 60), m = min % 60;
    if (!h) return m + ' min';
    return h + ' h' + (m ? ' ' + m + ' min' : '');
  }
  /* Polish plural: plural(5, 'zajęcia', 'zajęcia', 'zajęć') */
  function plural(n, one, few, many) {
    if (n === 1) return one;
    var m10 = n % 10, m100 = n % 100;
    return m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
  }
  function norm(s) { return String(s || '').toLocaleLowerCase('pl').replace(/\s+/g, ' ').trim(); }

  /* every lesson of the plan in date and time order */
  function lessons(plan) {
    var out = [];
    plan.weeks.forEach(function (w) {
      DAY_KEYS.forEach(function (k) { ((w.days && w.days[k]) || []).forEach(function (l) { out.push(l); }); });
    });
    return out;
  }

  /* breaks of at least minGap minutes between consecutive classes of one day: [{index, from, to, minutes}],
     index being the lesson the break follows; overlapping classes (subgroups) are merged first */
  function gaps(dayLessons, minGap) {
    var out = [], end = -1;
    dayLessons.forEach(function (l, i) {
      var s = toMin(l.start), e = toMin(l.end);
      if (end >= 0 && s - end >= minGap) out.push({ index: i - 1, from: end, to: s, minutes: s - end });
      end = Math.max(end, e);
    });
    return out;
  }

  /* ---------- what a lesson is: class, reservation, break, session block, exam, credit ---------- */
  var BREAK_RE = /przerwa|święt|wolne|ferie|urlop/i;
  var SESSION_RE = /^sesja\b/i;

  function subjectText(l) { return String((l && l.subject_full) || '').trim(); }
  function hasSubject(l) { var s = subjectText(l); return !!s && s !== '-' && s !== '–'; }
  function isDash(l) { var s = subjectText(l); return s === '-' || s === '–'; }
  function isSessionBlock(l) { return SESSION_RE.test(norm(l && l.type_full)); }
  /* a reservation is any "-" block that is neither a break/holiday nor a session period */
  function isReservation(l) { return isDash(l) && !isBreak(l) && !isSessionBlock(l); }
  function isBreak(l) {
    return isDash(l) && BREAK_RE.test(norm(l && l.type_full)) && !isSessionBlock(l);
  }
  /* a string keeps the old isExam('Egzamin') API; a lesson needs a real subject and an exam type */
  function isExam(l) {
    if (typeof l === 'string') return EXAM_TYPES.indexOf(l) >= 0;
    /* the language centre lists its exams as "Język angielski - egzamin" of the type "Zajęcia informacyjne" */
    return hasSubject(l) && !isSessionBlock(l) && (/egzamin/i.test(ICS.typeName(l.type_full)) || /\begzamin\b/i.test(l.subject_full));
  }
  function isCredit(l) {
    /* WEL books whole session weeks as "Sesja zasadnicza" of the type "wyk zal": a period, not a date */
    if (!hasSubject(l) || SESSION_RE.test(norm(l.subject_full))) return false;
    var type = ICS.typeName(l.type_full);
    return /zaliczeni/i.test(type) || / zal$/i.test(type);
  }

  /* "przerwa  świąteczna" -> "Przerwa świąteczna" */
  function capitalise(s) {
    var x = String(s || '').replace(/\s+/g, ' ').trim();
    return x ? x.charAt(0).toUpperCase() + x.slice(1) : '';
  }

  /* consecutive dates of blocks with the same label -> [{from, to, label, type?}], sorted by from */
  function mergedRanges(plan, keep, withType) {
    var byDate = {}, out = [], cur = null;
    lessons(plan).forEach(function (l) {
      if (!keep(l) || byDate[l.date]) return;
      byDate[l.date] = { label: capitalise(l.type_full), type: norm(l.type_full) };
    });
    Object.keys(byDate).sort().forEach(function (date) {
      var r = byDate[date];
      if (cur && cur.label === r.label && dayNumber(date) === dayNumber(cur.to) + 1) {
        cur.to = date;
        return;
      }
      cur = { from: date, to: date, label: r.label };
      if (withType) cur.type = r.type;
      out.push(cur);
    });
    return out;
  }
  /* breaks and holidays of the plan, one range per run of consecutive dates */
  function breaks(plan) { return mergedRanges(plan, isBreak, true); }
  /* session periods ("Sesja egz. zasadnicza", ...), one range per run of consecutive dates */
  function sessionRanges(plan) { return mergedRanges(plan, isSessionBlock, false); }
  function breaksOn(list, iso) {
    if (!list || !iso) return null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].from <= iso && iso <= list[i].to) return list[i];
    }
    return null;
  }

  /* exams and credits from today (or opts.from) to the semester end (or opts.to), in date and time order */
  function session(plan, todayIso, opts) {
    opts = opts || {};
    var meta = plan.meta || {};
    var from = opts.from || todayIso;
    var to = opts.to || meta.semesterEnd || null;
    var today = dayNumber(todayIso), out = [];
    lessons(plan).forEach(function (l) {
      if (!l.extra && (l.date < from || (to && l.date > to))) return;  /* an own date counts wherever it falls */
      var kind = isExam(l) ? 'exam' : isCredit(l) ? 'credit' : null;
      if (!kind) return;
      var row = { date: l.date, start: l.start, end: l.end, subject: l.subject_full, type: l.type_full,
        room: l.room, kind: kind, daysUntil: dayNumber(l.date) - today };
      if (l.extra) row.extra = l.extra;  /* a date the student added: the sheet offers to edit it */
      out.push(row);
    });
    out.sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 :
        a.start < b.start ? -1 : a.start > b.start ? 1 :
        a.end < b.end ? -1 : a.end > b.end ? 1 : 0;
    });
    return out;
  }

  /* the weeks of a plan, and empty ones up to own dates outside it: an exam after the semester or before the next one.
     `before`: how many were put in front. Dates over 12 weeks away stay out, or one from a link could add thousands */
  function stretch(weeks, dates) {
    var first = dayNumber(weeks[0].monday), last = dayNumber(weeks[weeks.length - 1].monday), lo = first, hi = last;
    dates.forEach(function (iso) {
      var monday = first + Math.floor((dayNumber(iso) - first) / 7) * 7;
      if (monday >= first - 84 && monday < lo) lo = monday;
      if (monday <= last + 84 && monday > hi) hi = monday;
    });
    var out = weeks.slice(), n;
    for (n = first - 7; n >= lo; n -= 7) out.unshift(ICS.emptyWeek(fromIso(isoFromDayNumber(n))));
    for (n = last + 7; n <= hi; n += 7) out.push(ICS.emptyWeek(fromIso(isoFromDayNumber(n))));
    return { weeks: out, before: (first - lo) / 7 };
  }

  var WEEKDAY_NAMES = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
  /* a short text digest of one day for sharing: header, then a line per class, reservation or exam;
     breaks and session blocks are left out. No trailing newline. */
  function dayDigest(plan, iso) {
    var meta = plan.meta || {};
    var rows = (byDate(plan)[iso] || []).slice().sort(function (a, b) {
      return a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : a.end > b.end ? 1 : 0;
    }).map(function (l) {
      if (isBreak(l) || isSessionBlock(l)) return null;
      var label = isReservation(l) ? (String(l.type_full || '').replace(/\s+/g, ' ').trim() || 'Rezerwacja')
        : String(l.subject_full || '').trim();
      var room = String(l.room || '').trim();
      return l.start + '–' + l.end + ' ' + label + (room && room !== '-' ? ' · ' + room : '');
    }).filter(function (row) { return row !== null; });
    if (!rows.length) return 'Brak zajęć.';
    var date = fromIso(iso);
    var head = 'Plan ' + (meta.group || '') + ' · ' + WEEKDAY_NAMES[date.getDay()] + ' ' +
      pad2(date.getDate()) + '.' + pad2(date.getMonth() + 1);
    return head + '\n' + rows.join('\n');
  }

  /* per subject: how many of its classes are over, by type, and the next one */
  function subjectProgress(plan, todayIso, nowMin) {
    var by = {};
    lessons(plan).forEach(function (l) {
      /* a reservation is not a subject: its "-" summary would otherwise sit in the progress list */
      if (l.subject_full === '-' || l.subject_full === '–') return;
      var s = by[l.subject_full] = by[l.subject_full] || { subject: l.subject_full, total: 0, done: 0, byType: {}, types: {}, next: null, last: null };
      var type = l.type_full || 'Inne';
      s.total++;
      s.byType[type] = (s.byType[type] || 0) + 1;
      /* per type too: a lecture and its exercises progress at their own pace, and each meeting is listed */
      var t = s.types[type] = s.types[type] || { type: type, total: 0, done: 0, lessons: [] };
      var over = l.date < todayIso || (l.date === todayIso && toMin(l.end) <= nowMin);
      t.total++;
      t.lessons.push({ lesson: l, n: t.total, done: over });
      if (over) { s.done++; t.done++; }
      else if (!s.next) s.next = l;
      s.last = l;
    });
    return Object.keys(by).sort(function (a, b) { return a.localeCompare(b, 'pl'); }).map(function (k) {
      var s = by[k];
      s.types = Object.keys(s.types).map(function (t) { return s.types[t]; });
      s.types.forEach(function (t) { t.lessons.forEach(function (m) { m.of = t.total; }); });
      return s;
    });
  }

  /* the class types a missed meeting can be made up in another group: exercises, labs, seminars and projects
     (attendance counts there), never a lecture, an exam or an organisational meeting */
  function canCatchUp(type) { return /^(ćwicz|lab|semin|projekt)/.test(norm(type)); }

  /* one class, named the way the ordinals below are looked up */
  function lessonKey(l) { return [l.date, l.start, l.end, l.subject_full, l.type_full, l.room].join('|'); }
  /* which meeting of its subject and type each class is: lessonKey -> {n, of}, e.g. the 3rd of 15 lectures.
     Counted over the whole term in date order, the same way catchUp numbers the classes of other groups. */
  function ordinals(plan) {
    var all = lessons(plan), seen = {}, totals = {}, out = {};
    var kind = function (l) { return norm(l.subject_full) + '|' + (norm(l.type_full) || 'inne'); };
    all.forEach(function (l) { totals[kind(l)] = (totals[kind(l)] || 0) + 1; });
    all.forEach(function (l) {
      var k = kind(l);
      seen[k] = (seen[k] || 0) + 1;
      out[lessonKey(l)] = { n: seen[k], of: totals[k] };
    });
    return out;
  }

  /* numbers for the statistics sheet */
  function stats(plan) {
    var all = lessons(plan);
    var minutes = 0, teachingMinutes = 0, reservationMinutes = 0, breakMinutes = 0, sessionMinutes = 0;
    var byType = {}, byDow = [0, 0, 0, 0, 0, 0, 0], rooms = {}, subjects = {}, days = {};
    var earliest = null, latest = null;
    all.forEach(function (l) {
      var s = toMin(l.start), e = toMin(l.end), len = e - s;
      minutes += len;
      if (isSessionBlock(l)) sessionMinutes += len;
      else if (isBreak(l)) breakMinutes += len;
      else if (isReservation(l)) reservationMinutes += len;
      else teachingMinutes += len;
      var t = l.type_full || 'Inne';
      byType[t] = byType[t] || { type: t, count: 0, minutes: 0 };
      byType[t].count++;
      byType[t].minutes += len;
      byDow[(fromIso(l.date).getDay() + 6) % 7] += len;
      if (l.room && l.room !== '-') rooms[l.room] = (rooms[l.room] || 0) + 1;
      if (l.subject_full !== '-' && l.subject_full !== '–') subjects[l.subject_full] = 1;
      var d = days[l.date] = days[l.date] || { date: l.date, start: s, end: e, minutes: 0, lessons: [] };
      d.start = Math.min(d.start, s);
      d.end = Math.max(d.end, e);
      d.minutes += len;
      d.lessons.push(l);
      if (!earliest || s < earliest.min) earliest = { min: s, date: l.date };
      if (!latest || e > latest.min) latest = { min: e, date: l.date };
    });
    var dayList = Object.keys(days).sort().map(function (k) { return days[k]; });
    var longest = null, gapMinutes = 0, gapCount = 0;
    dayList.forEach(function (d) {
      if (!longest || d.end - d.start > longest.end - longest.start) longest = d;
      gaps(d.lessons, 30).forEach(function (g) { gapMinutes += g.minutes; gapCount++; });
    });
    var weekly = plan.weeks.map(function (w) {
      var m = 0;
      DAY_KEYS.forEach(function (k) { ((w.days && w.days[k]) || []).forEach(function (l) { m += toMin(l.end) - toMin(l.start); }); });
      return { monday: w.monday, label: w.label, minutes: m };
    });
    var active = weekly.filter(function (w) { return w.minutes > 0; });
    var topRoom = Object.keys(rooms).sort(function (a, b) { return rooms[b] - rooms[a] || a.localeCompare(b); })[0] || null;
    return {
      lessons: all.length,
      minutes: minutes,
      teachingMinutes: teachingMinutes,
      reservationMinutes: reservationMinutes,
      breakMinutes: breakMinutes,
      sessionMinutes: sessionMinutes,
      subjects: Object.keys(subjects).length,
      days: dayList.length,
      activeWeeks: active.length,
      avgWeekMinutes: active.length ? Math.round(minutes / active.length) : 0,
      byType: Object.keys(byType).map(function (k) { return byType[k]; }).sort(function (a, b) { return b.minutes - a.minutes; }),
      byDow: byDow,
      weekly: weekly,
      earliest: earliest,
      latest: latest,
      longest: longest ? { date: longest.date, start: longest.start, end: longest.end } : null,
      gapCount: gapCount,
      gapMinutes: gapMinutes,
      topRoom: topRoom ? { room: topRoom, count: rooms[topRoom] } : null
    };
  }

  /* one row per plan week for the semester heatmap: all blocks in the week, the teaching minutes inside it,
     and how many exams and credits fall in it. Teaching minutes leave out reservations, breaks and session blocks,
     like stats().teachingMinutes; lessons and the marks count every block, so a session week still shows. */
  function weekStats(plan) {
    return (plan.weeks || []).map(function (w) {
      var list = [];
      DAY_KEYS.forEach(function (k) { ((w.days && w.days[k]) || []).forEach(function (l) { list.push(l); }); });
      var minutes = 0, teachingMinutes = 0, exams = 0, credits = 0;
      list.forEach(function (l) {
        var len = toMin(l.end) - toMin(l.start);
        minutes += len;
        if (!isReservation(l) && !isBreak(l) && !isSessionBlock(l)) teachingMinutes += len;
        if (isExam(l)) exams++;
        else if (isCredit(l)) credits++;
      });
      return { monday: w.monday, label: w.label, lessons: list.length, minutes: minutes,
        teachingMinutes: teachingMinutes, exams: exams, credits: credits };
    });
  }

  /* ---------- comparing groups ---------- */
  /* stretches of at least minLen minutes inside [dayStart, dayEnd] that no list of intervals touches */
  function freeWindows(intervalLists, dayStart, dayEnd, minLen) {
    var busy = [];
    intervalLists.forEach(function (list) { list.forEach(function (iv) { busy.push([iv[0], iv[1]]); }); });
    busy.sort(function (x, y) { return x[0] - y[0]; });
    var out = [], cur = dayStart;
    busy.forEach(function (iv) {
      if (iv[0] - cur >= minLen && iv[0] <= dayEnd) out.push({ from: cur, to: Math.min(iv[0], dayEnd) });
      cur = Math.max(cur, iv[1]);
    });
    if (dayEnd - cur >= minLen) out.push({ from: cur, to: dayEnd });
    return out.filter(function (w) { return w.to - w.from >= minLen; });
  }
  function intervals(dayLessons) { return dayLessons.map(function (l) { return [toMin(l.start), toMin(l.end)]; }); }
  function overlaps(dayLessons, s, e) {
    return dayLessons.some(function (l) { return toMin(l.start) < e && toMin(l.end) > s; });
  }
  /* lessons of one date from a plan, as a map built once */
  function byDate(plan) {
    var m = {};
    lessons(plan).forEach(function (l) { (m[l.date] = m[l.date] || []).push(l); });
    return m;
  }

  /* ---------- "Odrabianie": the same class in another group of the year ---------- */
  function yearOf(group) { var m = /^([A-Za-z]{3}\d{2})/.exec(group || ''); return m ? m[1].toUpperCase() : null; }

  /* peer groups of one major and year: same faculty + year, same leading-letter major of the code
     remainder, same code shape. WCY26KY3S1 pairs with WCY26KY1S1 (the 1st group of the same major),
     but not with WCY26EL2S6 (another major) or WEL26ELTS6 (another code shape). */
  function peerStem(group) {
    var m = /^([A-Za-z]{3}\d{2})([A-Za-z]*)/.exec(group || '');
    if (!m) return null;
    return (m[1] + '|' + m[2] + '|' + String(group).length).toUpperCase();
  }
  function peersOf(myGroup, groups) {
    var stem = peerStem(myGroup);
    if (!stem) return [];
    return groups.filter(function (g) { return g !== myGroup && peerStem(g) === stem; });
  }

  /* a lecture several groups attend together is the same class, not another chance to catch up */
  function shared(dayLessons, s, e, room, subject) {
    return dayLessons.some(function (l) {
      return toMin(l.start) === s && toMin(l.end) === e && l.room === room && norm(l.subject_full) === norm(subject);
    });
  }
  /* year/<PREFIX>.json -> the classes of one subject (and type, when given) in the peer groups of the
     same major and year, from today on, each marked with whether it clashes with my own classes and
     with its ordinal within its group's (subject, type), `of` how many there and `mine` how many in my
     plan: the Nth class covers the same material as my Nth class, so only ordinals my own program also has are offered. Classes my group attends
     together with the peer group are left out. */
  function catchUp(yearData, myGroup, myByDate, subject, type, todayIso) {
    var epoch = dayNumber(yearData.epoch), names = yearData.names, e = yearData.e, out = [];
    var want = norm(subject), wantType = type ? norm(type) : null;
    var today = dayNumber(todayIso);
    var peers = {};
    peersOf(myGroup, yearData.groups).forEach(function (g) { peers[g] = 1; });
    var myTotals = {};
    Object.keys(myByDate).forEach(function (date) {
      (myByDate[date] || []).forEach(function (l) {
        var k = norm(l.subject_full) + '|' + norm(l.type_full || 'Inne');
        myTotals[k] = (myTotals[k] || 0) + 1;
      });
    });
    var ord = {}, totals = {};
    var keyAt = function (i) { return yearData.groups[e[i]] + '|' + norm(names[e[i + 1]]) + '|' + (norm(names[e[i + 2]]) || 'inne'); };
    for (var j = 0; j + 6 < e.length; j += 7) totals[keyAt(j)] = (totals[keyAt(j)] || 0) + 1;
    for (var i = 0; i + 6 < e.length; i += 7) {
      var group = yearData.groups[e[i]];
      if (group === myGroup || !peers[group]) continue;
      var sname = names[e[i + 1]], tname = names[e[i + 2]];
      if (norm(sname) !== want) continue;
      var tn = norm(tname), tkey = tn || 'inne';
      if (wantType && tn !== wantType) continue;
      var key = keyAt(i), mine = myTotals[norm(sname) + '|' + tkey] || 0;
      var n = (ord[key] || 0) + 1;
      ord[key] = n;
      var day = epoch + e[i + 4];
      if (day < today) continue;
      var date = isoFromDayNumber(day), s = e[i + 5], en = e[i + 6], room = names[e[i + 3]];
      if (n > mine) continue;
      if (shared(myByDate[date] || [], s, en, room, sname)) continue;
      out.push({
        group: group, date: date, start: s, end: en, type: tname, room: room, n: n, of: totals[key], mine: mine,
        clash: overlaps(myByDate[date] || [], s, en)
      });
    }
    out.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : x.start - y.start || (x.group < y.group ? -1 : 1); });
    return out;
  }

  /* ---------- month view ---------- */
  /* the Monday-first weeks covering a month: arrays of 7 ISO dates, null outside the month */
  function monthGrid(year, month) {
    var first = new Date(year, month, 1), weeks = [], week = [];
    var lead = (first.getDay() + 6) % 7;
    for (var i = 0; i < lead; i++) week.push(null);
    for (var d = first; d.getMonth() === month; d = addDays(d, 1)) {
      week.push(isoOf(d));
      if (week.length === 7) { weeks.push(week); week = []; }
    }
    if (week.length) { while (week.length < 7) week.push(null); weeks.push(week); }
    return weeks;
  }

  /* ---------- "Wolne sale" ---------- */
  var DAY_END = 24 * 60;
  var NEAR_DAYS = 14;  /* a room counts as known on a day when it has a class within two weeks of it */

  /* "308 S" -> "S", "0.24/135" -> "135", "T3.1W" -> "" : the building a room belongs to */
  function building(room) {
    if (/^AW \d/.test(room)) return '';  /* a military dormitory, not building 1 */
    var m = /\/\s*(\w+)\s*$/.exec(room) || /^\S+\s+([A-Za-zĄĆĘŁŃÓŚŹŻ]{1,3}|\d{1,3}[A-Z]?)$/.exec(room);
    return m ? m[1] : '';
  }
  function dataRange(roomData) {
    var epoch = dayNumber(roomData.epoch), b = roomData.b, lo = Infinity, hi = -Infinity;
    for (var i = 1; i < b.length; i += 4) { lo = Math.min(lo, b[i]); hi = Math.max(hi, b[i]); }
    return lo > hi ? null : { from: isoFromDayNumber(epoch + lo), to: isoFromDayNumber(epoch + hi) };
  }
  /* The earliest window of at least `need` minutes at or after `from`, given a room's merged busy spans
     [[start, end], ...] sorted by start: { start, until } (until null: free for the rest of the day), or null. */
  function firstWindow(busy, from, need) {
    var at = from;
    for (var i = 0; i < busy.length; i++) {
      if (busy[i][1] <= at) continue;
      if (busy[i][0] >= at + need) return { start: at, until: busy[i][0] };
      at = Math.max(at, busy[i][1]);
    }
    return at + need <= DAY_END ? { start: at, until: null } : null;
  }
  /* rooms.json -> the rooms with no class for `need` minutes from `from` on the date.
     Each is { room, building, start, until, free (free from `from` on), busy: [[s, e], ...] } ordered best-first:
     free now before free later, then the longest stretch. With `later`, rooms whose window opens after `from`
     are listed too. Rooms with no class within two weeks of the date are not guessed at: they are counted in
     `skipped`. Null when the date lies outside the data. */
  function freeRooms(roomData, iso, from, need, later) {
    var epoch = dayNumber(roomData.epoch), day = dayNumber(iso) - epoch, b = roomData.b;
    var byRoom = {}, known = {}, first = Infinity, last = -Infinity;
    for (var i = 0; i + 3 < b.length; i += 4) {
      first = Math.min(first, b[i + 1]);
      last = Math.max(last, b[i + 1]);
      if (Math.abs(b[i + 1] - day) <= NEAR_DAYS) known[b[i]] = true;
      if (b[i + 1] === day) (byRoom[b[i]] = byRoom[b[i]] || []).push([b[i + 2], b[i + 3]]);
    }
    if (day < first || day > last) return null;
    var list = [], skipped = 0;
    roomData.rooms.forEach(function (name, r) {
      if (!known[r]) { skipped++; return; }
      var busy = (byRoom[r] || []).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
      var win = firstWindow(busy, from, need);
      if (!win || (!later && win.start !== from)) return;
      list.push({ room: name, building: building(name), start: win.start, until: win.until, free: win.start === from, busy: busy });
    });
    list.sort(function (x, y) {
      var ux = x.until == null ? 1e9 : x.until - x.start, uy = y.until == null ? 1e9 : y.until - y.start;
      return (y.free - x.free) || (x.free ? 0 : x.start - y.start) || (uy - ux) ||
        x.room.localeCompare(y.room, 'pl', { numeric: true });
    });
    return { list: list, skipped: skipped };
  }

  /* ---------- absences ---------- */
  /* a class as it is kept: the room may change later, the hour of a past class does not */
  function absenceId(l) { return [l.date, l.start, l.subject_full, l.type_full].join('|'); }
  /* `marks`: ids of missed classes; `limits`: [subject, type, how many may be missed]; `madeUp(id)`: made up in another group.
     One row per subject and type of `list`: the missed ones first, then by name */
  function absences(list, marks, limits, madeUp) {
    var rows = {}, key = function (subject, type) { return subject + '|' + type; };
    list.forEach(function (l) {
      var k = key(l.subject_full, l.type_full);
      rows[k] = rows[k] || { subject: l.subject_full, type: l.type_full, total: 0, missed: 0, made: 0, limit: null };
      rows[k].total++;
    });
    marks.forEach(function (id) {
      var r = rows[String(id).split('|').slice(2).join('|')];
      if (!r) return;
      r.missed++;
      if (madeUp(id)) r.made++;
    });
    limits.forEach(function (x) { var r = rows[key(x[0], x[1])]; if (r) r.limit = x[2]; });
    return Object.keys(rows).map(function (k) { return rows[k]; }).sort(function (a, b) {
      return Number(!a.missed) - Number(!b.missed) || a.subject.localeCompare(b.subject, 'pl') || a.type.localeCompare(b.type, 'pl');
    });
  }

  /* ---------- one room ---------- */
  /* the rooms of data/rooms.json named in a class's room text, which may list several */
  function roomsIn(roomData, text) {
    /* rooms are joined with ";" and may stand after a note and a comma, as buildcore/ical.py split_rooms reads them */
    var parts = String(text).split(';').map(function (part) { return part.slice(part.lastIndexOf(',') + 1).trim(); });
    return roomData.rooms.filter(function (name) {
      return parts.some(function (part) {
        return part === name || (roomData.rooms.indexOf(part) < 0 && (' ' + part + ' ').indexOf(' ' + name + ' ') >= 0);
      });
    });
  }
  /* a room's day: its classes in order, and the free time of at least half an hour between 8:00 and 21:00.
     `what`: data/rooms-subjects.json, or null when it could not be read */
  function roomDay(roomData, what, room, iso) {
    var r = roomData.rooms.indexOf(room), day = dayNumber(iso) - dayNumber(roomData.epoch), b = roomData.b, list = [], busy = [];
    for (var i = 0; i < b.length; i += 4) {
      if (b[i] !== r || b[i + 1] !== day) continue;
      var name = (what && what.names[what.n[i / 4]]) || ['', ''];
      busy.push([b[i + 2], b[i + 3]]);
      list.push({ start: hhmm(b[i + 2]), end: hhmm(b[i + 3]), subject_full: name[0], type_full: name[1] });
    }
    return { list: list, free: freeWindows([busy], 480, 1260, 30) };
  }

  /* ---------- "Mapa planów" ---------- */
  /* data/profiles.json rows: [group, faculty, x, y, percentile, archetype, load, z1 ... z13], x and y in 0..1000,
     z-scores in hundredths. The first PROFILE_Z columns are everything before the z-scores. */
  var PROFILE_Z = 7;
  function profileRow(data, code) {
    var rows = (data && data.groups) || [];
    for (var i = 0; i < rows.length; i++) if (rows[i][0] === code) return rows[i];
    return null;
  }
  function zOf(row, i) { return row[PROFILE_Z + i] / 100; }
  function strengthLabel(z) {
    var a = Math.abs(z);
    return a >= 1.5 ? 'duża różnica' : a >= 0.8 ? 'różnica' : 'drobna różnica';
  }
  /* what sets one plan apart: the features furthest from the average, strongest first
     ({ key, label, z, strength, tone: 'heavier' | 'lighter' | 'plain' }) */
  function traits(data, row, n) {
    var out = [];
    data.features.forEach(function (f, i) {
      var z = zOf(row, i);
      if (Math.abs(z) < 0.4) return;
      out.push({ key: f.key, label: z > 0 ? f.high : f.low, z: z, strength: strengthLabel(z),
        tone: !f.w ? 'plain' : (z > 0) === (f.w > 0) ? 'heavier' : 'lighter' });
    });
    out.sort(function (a, b) { return Math.abs(b.z) - Math.abs(a.z) || (a.key < b.key ? -1 : 1); });
    return out.slice(0, n || 5);
  }
  var PLAN_MODES = {
    near: null,
    lighter: function (row, other) { return other[6] < row[6]; },
    gaps: function (row, other, at) { return zOf(other, at.gaps) <= zOf(row, at.gaps) - 0.5; },
    short: function (row, other, at) { return zOf(other, at.span) <= zOf(row, at.span) - 0.5; },
    late: function (row, other, at) { return zOf(other, at.early) <= zOf(row, at.early) - 0.5; }
  };
  /* other plans like this one, nearest first: by the distance between their weeks (all features alike), or only among
     those that also are lighter / have fewer gaps / shorter days / later starts than this one */
  function similarPlans(data, row, mode, n) {
    var at = {};
    data.features.forEach(function (f, i) { at[f.key] = i; });
    var keep = PLAN_MODES[mode] || null, out = [];
    data.groups.forEach(function (other) {
      if (other[0] === row[0] || (keep && !keep(row, other, at))) return;
      var d = 0;
      for (var i = 0; i < data.features.length; i++) { var diff = zOf(row, i) - zOf(other, i); d += diff * diff; }
      out.push({ code: other[0], faculty: other[1], pct: other[4], arch: other[5], dist: Math.sqrt(d) });
    });
    out.sort(function (a, b) { return a.dist - b.dist || (a.code < b.code ? -1 : 1); });
    return out.slice(0, n || 6);
  }
  /* a feature's real value for a plan (from its z-score) and how the page prints it */
  function featureValue(data, row, i) {
    var f = data.features[i];
    return f.mean + zOf(row, i) * f.std;
  }
  function fmtFeature(f, v) {
    var n1 = function (x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); };
    if (f.unit === 'h') return n1(v) + ' h';
    if (f.unit === 'min') return fmtDuration(Math.max(0, Math.round(v)));
    if (f.unit === 'pct') return Math.round(Math.max(0, v) * 100) + '%';
    return v >= 10 ? String(Math.round(v)) : n1(Math.max(0, v));
  }
  /* "typical week" of an archetype: [hours, days, gaps minutes, day length minutes] */
  function fmtTypical(t) {
    return fmtFeature({ unit: 'h' }, t[0]) + ' zajęć · ' + fmtFeature({ unit: 'n' }, t[1]) + ' ' + plural(Math.round(t[1]), 'dzień', 'dni', 'dni') +
      ' · okienka ' + fmtFeature({ unit: 'min' }, t[2]) + ' · dzień ' + fmtFeature({ unit: 'min' }, t[3]);
  }

  /* how another plan differs from this one in words: the features where they are far apart, biggest gap first
     ("krótsze dni na uczelni", "bez weekendów", ...), at most n */
  function differences(data, row, other, n) {
    var out = [];
    data.features.forEach(function (f, i) {
      var d = zOf(other, i) - zOf(row, i);
      if (Math.abs(d) >= 0.6) out.push({ d: d, key: f.key, text: d > 0 ? f.high : f.low });
    });
    out.sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d) || (a.key < b.key ? -1 : 1); });
    return out.slice(0, n || 2).map(function (x) { return x.text; });
  }
  /* how alike two plans are, in words, from the distance between their weeks */
  function likeness(dist) {
    return dist < 1 ? 'bardzo podobny' : dist < 2 ? 'podobny' : 'trochę inny';
  }
  /* the plans nearest to one on the map, for "moje otoczenie": a box in map units that holds `count` of them */
  function neighbourhood(data, row, count) {
    var near = data.groups.slice().sort(function (a, b) {
      return Math.hypot(a[2] - row[2], a[3] - row[3]) - Math.hypot(b[2] - row[2], b[3] - row[3]);
    }).slice(0, count || 40);
    var r = 0;
    near.forEach(function (o) { r = Math.max(r, Math.hypot(o[2] - row[2], o[3] - row[3])); });
    return { x: row[2], y: row[3], r: Math.max(r, 40) };
  }
  /* the dot under a point, within `reach` map units, or null */
  function hitDot(data, x, y, reach) {
    var best = null, bd = reach;
    data.groups.forEach(function (g) {
      var d = Math.hypot(g[2] - x, g[3] - y);
      if (d <= bd) { bd = d; best = g; }
    });
    return best;
  }

  var PlanInsights = {
    toMin: toMin, hhmm: hhmm, fmtDuration: fmtDuration, plural: plural, norm: norm,
    lessons: lessons, gaps: gaps, isExam: isExam, isCredit: isCredit, isReservation: isReservation, isBreak: isBreak,
    isSessionBlock: isSessionBlock, breaks: breaks, breaksOn: breaksOn, sessionRanges: sessionRanges, session: session, stretch: stretch,
    dayDigest: dayDigest, subjectProgress: subjectProgress, canCatchUp: canCatchUp, ordinals: ordinals, stats: stats,
    weekStats: weekStats,
    lessonKey: lessonKey,
    freeWindows: freeWindows, intervals: intervals, overlaps: overlaps, byDate: byDate,
    yearOf: yearOf, peersOf: peersOf, catchUp: catchUp,
    differences: differences, likeness: likeness, featureValue: featureValue, fmtFeature: fmtFeature, fmtTypical: fmtTypical, profileRow: profileRow, traits: traits, similarPlans: similarPlans, neighbourhood: neighbourhood, hitDot: hitDot,
    absenceId: absenceId, absences: absences, roomsIn: roomsIn, roomDay: roomDay,
    freeRooms: freeRooms, firstWindow: firstWindow, dataRange: dataRange, building: building,
    monthGrid: monthGrid, dayNumber: dayNumber, isoFromDayNumber: isoFromDayNumber
  };
  if (typeof module === 'object' && module.exports) module.exports = PlanInsights;
  else root.PlanInsights = PlanInsights;
})(this);
