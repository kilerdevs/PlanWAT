/* Merging the timetables of several groups into one, for /polacz/.
   merge(entries) takes [{group, plan}] — plan being PlanICS.toPlan's output — and returns one model
   shaped like a plan (weeks with per-day lessons) where every lesson also knows which groups it comes
   from (groups), whether several groups share it (shared) and whether another group's lesson collides
   with it in time (clash). Groups of a different term are left out and reported.
   Pure functions over the plan model, no DOM access, so node:test covers them. */
(function (/** @type {any} */ root) {
  'use strict';

  /* index = Date#getDay(), the way ics.js numbers them */
  var DAY_KEYS = ['NIEDZIELA', 'PONIEDZIAŁEK', 'WTOREK', 'ŚRODA', 'CZWARTEK', 'PIĄTEK', 'SOBOTA'];
  var MAX_GROUPS = 4;  /* what the page offers; merge() itself accepts any number */

  function pad2(n) { return String(n).padStart(2, '0'); }
  function toMin(hhmm) { var p = String(hhmm).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function fromIso(iso) { var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function isoOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function addDays(d, n) { var c = new Date(d.getTime()); c.setDate(c.getDate() + n); return c; }
  function mondayOf(d) { var c = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(c, -((c.getDay() + 6) % 7)); }

  /* the term a plan belongs to in one string: its X-PLAN-TERM, else its semester dates, else '' */
  function termOf(plan) {
    var m = (plan && plan.meta) || {};
    if (m.term) return String(m.term);
    if (m.semesterStart && m.semesterEnd) return m.semesterStart + '…' + m.semesterEnd;
    return '';
  }

  /* lessons in date and time order, then by subject */
  function byStart(a, b) {
    return toMin(a.start) - toMin(b.start) ||
      (a.subject_full < b.subject_full ? -1 : a.subject_full > b.subject_full ? 1 : 0);
  }
  function byDateThenStart(a, b) {
    return a.date < b.date ? -1 : a.date > b.date ? 1 : byStart(a, b);
  }

  /* merge(entries): entries = [{group, plan}], plan from PlanICS.toPlan.
     Returns { term, weeks, lessons, shared, clashes, colors, skipped }:
       weeks   the plans' weeks merged (union of their mondays), each day's lessons sorted by start;
       lessons the flat merged list (each lesson also carries groups, shared and clash);
       shared  how many lessons more than one group has (the same class, not another chance to catch up);
       clashes how many lessons collide in time with a lesson of a group that never shares them;
       colors  the plans' subject colours merged, first one wins;
       skipped groups left out because their term differs from the first group's. */
  function merge(entries) {
    var valid = [], seen = {}, colors = {};
    (entries || []).forEach(function (e) {
      if (!e || !e.group || seen[e.group] || !e.plan || !e.plan.weeks) return;
      seen[e.group] = true;
      valid.push(e);
    });
    var term = valid.length ? termOf(valid[0].plan) : '';
    var skipped = [];
    valid = valid.filter(function (e) {
      if (termOf(e.plan) === term) return true;
      skipped.push({ group: e.group, term: termOf(e.plan) });
      return false;
    });

    /* every lesson with its source groups: the same class (same date, time, subject, type and room)
       in two groups is one entry listing both */
    var byKey = {}, lessons = [];
    valid.forEach(function (e) {
      var found = e.plan.subjectColors || {};
      Object.keys(found).forEach(function (s) {
        if (!colors[s] && /^#[0-9a-fA-F]{6}$/.test(found[s])) colors[s] = found[s].toLowerCase();
      });
      e.plan.weeks.forEach(function (w) {
        DAY_KEYS.forEach(function (k) {
          ((w.days && w.days[k]) || []).forEach(function (l) {
            var key = [l.date, l.start, l.end, l.subject_full, l.type_full, l.room].join('|');
            var hit = byKey[key];
            if (hit) {
              if (hit.groups.indexOf(e.group) < 0) hit.groups.push(e.group);
              return;
            }
            var entry = { date: l.date, start: l.start, end: l.end, subject_full: l.subject_full,
              type_full: l.type_full, room: l.room, groups: [e.group] };
            byKey[key] = entry;
            lessons.push(entry);
          });
        });
      });
    });
    lessons.sort(byDateThenStart);

    /* a clash: two lessons overlapping in time with no group having both — the student cannot be in
       two places. Lessons one group runs in parallel (subgroups) are alternatives, not a clash. */
    var perDate = {};
    lessons.forEach(function (l) {
      l.shared = l.groups.length > 1;
      l.clash = false;
      (perDate[l.date] = perDate[l.date] || []).push(l);
    });
    Object.keys(perDate).forEach(function (date) {
      var list = perDate[date];
      for (var i = 0; i < list.length; i++) {
        for (var j = i + 1; j < list.length; j++) {
          var a = list[i], b = list[j];
          if (toMin(a.end) <= toMin(b.start)) continue;  /* sorted by start: nothing later overlaps */
          var common = a.groups.some(function (g) { return b.groups.indexOf(g) >= 0; });
          if (!common) { a.clash = b.clash = true; }
        }
      }
    });

    /* the weeks: the union of the plans' weeks, in order; a lesson whose week is missing (a plan
       without semester bounds) gets one built around it */
    var weeks = [], byMonday = {};
    valid.forEach(function (e) {
      e.plan.weeks.forEach(function (w) {
        if (byMonday[w.monday]) return;
        var week = { monday: w.monday, label: w.label, days: {} };
        byMonday[w.monday] = week;
        weeks.push(week);
      });
    });
    weeks.sort(function (a, b) { return a.monday < b.monday ? -1 : a.monday > b.monday ? 1 : 0; });
    lessons.forEach(function (l) {
      var monday = isoOf(mondayOf(fromIso(l.date)));
      var week = byMonday[monday];
      if (!week) {
        week = { monday: monday, label: '', days: {} };
        byMonday[monday] = week;
        weeks.push(week);
      }
      var key = DAY_KEYS[fromIso(l.date).getDay()];
      (week.days[key] = week.days[key] || []).push(l);
    });
    weeks.forEach(function (w) {
      Object.keys(w.days).forEach(function (k) { w.days[k].sort(byStart); });
    });
    weeks.sort(function (a, b) { return a.monday < b.monday ? -1 : a.monday > b.monday ? 1 : 0; });

    return {
      term: term,
      weeks: weeks,
      lessons: lessons,
      shared: lessons.filter(function (l) { return l.groups.length > 1; }).length,
      clashes: lessons.filter(function (l) { return l.clash; }).length,
      colors: colors,
      skipped: skipped
    };
  }

  var PlanMerge = { MAX_GROUPS: MAX_GROUPS, termOf: termOf, merge: merge };
  if (typeof module === 'object' && module.exports) module.exports = PlanMerge;
  else root.PlanMerge = PlanMerge;
})(this);
