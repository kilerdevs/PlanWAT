// Tests for src/merge.js (merging several groups' plans for /polacz/).
// Run: node --test tests/merge.test.js
process.env.TZ = 'Europe/Warsaw';

const test = require('node:test');
const assert = require('node:assert/strict');
const PlanMerge = require('../src/merge.js');

function plan(group, term, days) {
  // days: { 'YYYY-MM-DD': [[start, end, subject, type, room], ...] }
  const weeks = [];
  const byMonday = {};
  const lessons = [];
  Object.keys(days).sort().forEach((date) => {
    days[date].forEach(([start, end, subject, type, room]) => {
      lessons.push({ date, start, end, subject_full: subject, type_full: type, room });
    });
  });
  lessons.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  lessons.forEach((l) => {
    const d = new Date(l.date + 'T00:00:00');
    const monday = new Date(d);
    monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const pad = (n) => String(n).padStart(2, '0');
    const iso = monday.getFullYear() + '-' + pad(monday.getMonth() + 1) + '-' + pad(monday.getDate());
    if (!byMonday[iso]) {
      const w = { monday: iso, label: iso, days: {} };
      byMonday[iso] = w;
      weeks.push(w);
    }
    const key = ['NIEDZIELA', 'PONIEDZIAŁEK', 'WTOREK', 'ŚRODA', 'CZWARTEK', 'PIĄTEK', 'SOBOTA'][d.getDay()];
    (byMonday[iso].days[key] = byMonday[iso].days[key] || []).push(l);
  });
  return { meta: { group, term, semesterStart: '2026-09-28', semesterEnd: '2027-02-22' }, subjectColors: {}, weeks };
}

function entry(group, term, days) {
  return { group, plan: plan(group, term, days) };
}

test('merges two groups of one term into shared weeks', () => {
  const a = entry('AAA26X1S1', 'semestr zimowy 2026/27', {
    '2026-10-05': [['08:00', '09:35', 'Matematyka I', 'Wykład', '101']],
    '2026-10-06': [['10:00', '11:35', 'Fizyka', 'Wykład', '102']],
  });
  const b = entry('AAA26X1S2', 'semestr zimowy 2026/27', {
    '2026-10-06': [['10:00', '11:35', 'Fizyka', 'Wykład', '102'], ['14:00', '15:35', 'Programowanie', 'Ćwiczenia', '201']],
  });
  const m = PlanMerge.merge([a, b]);
  assert.equal(m.term, 'semestr zimowy 2026/27');
  assert.equal(m.skipped.length, 0);
  // the shared Fizyka is one lesson listing both groups; the other two stay separate
  assert.equal(m.lessons.length, 3);
  assert.equal(m.shared, 1);
  assert.equal(m.clashes, 0);
  const fizyka = m.lessons.find((l) => l.subject_full === 'Fizyka');
  assert.deepEqual(fizyka.groups.slice().sort(), ['AAA26X1S1', 'AAA26X1S2']);
  assert.equal(fizyka.shared, true);
  // both weeks of the term survive, lessons sorted by start within a day
  assert.ok(m.weeks.length >= 1);
  const tuesday = m.weeks.find((w) => w.monday === '2026-10-05');
  assert.equal(tuesday.days['WTOREK'].length, 2);
  assert.equal(tuesday.days['WTOREK'][0].subject_full, 'Fizyka');
  assert.equal(tuesday.days['WTOREK'][1].subject_full, 'Programowanie');
});

test('a lesson overlapping a lesson of another group is a clash, one group\'s subgroups are not', () => {
  const a = entry('AAA26X1S1', 'zimowy', {
    '2026-10-05': [['08:00', '09:35', 'Matematyka', 'Wykład', '101'], ['09:00', '10:35', 'Informatyka', 'Lab', '102']],
  });
  const b = entry('BBB26X1S1', 'zimowy', {
    '2026-10-05': [['09:35', '11:00', 'Fizyka', 'Lab', '201']],
  });
  const m = PlanMerge.merge([a, b]);
  // A's two lessons overlap but share group A: alternatives, no clash. B's Fizyka clashes with both.
  assert.equal(m.clashes, 2);
  const clash = m.lessons.filter((l) => l.clash);
  assert.deepEqual(clash.map((l) => l.subject_full).sort(), ['Fizyka', 'Informatyka']);
  assert.equal(m.lessons.find((l) => l.subject_full === 'Matematyka').clash, false);
});

test('lessons that touch but do not overlap are no clash', () => {
  const a = entry('AAA26X1S1', 'zimowy', { '2026-10-05': [['08:00', '09:35', 'Matematyka', 'Wykład', '101']] });
  const b = entry('BBB26X1S1', 'zimowy', { '2026-10-05': [['09:35', '11:00', 'Fizyka', 'Wykład', '201']] });
  const m = PlanMerge.merge([a, b]);
  assert.equal(m.clashes, 0);
});

test('groups of another term are skipped and reported', () => {
  const a = entry('AAA26X1S1', 'semestr zimowy 2026/27', { '2026-10-05': [['08:00', '09:35', 'Matematyka', 'Wykład', '101']] });
  const b = entry('AAA26X2S1', 'semestr letni 2026/27', { '2026-10-05': [['10:00', '11:35', 'Fizyka', 'Wykład', '102']] });
  const m = PlanMerge.merge([a, b]);
  assert.equal(m.lessons.length, 1);
  assert.deepEqual(m.skipped, [{ group: 'AAA26X2S1', term: 'semestr letni 2026/27' }]);
});

test('the term falls back to the semester dates when no X-PLAN-TERM', () => {
  const withTerm = entry('AAA26X1S1', '', { '2026-10-05': [['08:00', '09:35', 'Matematyka', 'Wykład', '101']] });
  withTerm.plan.meta.term = '';
  const same = entry('AAA26X1S2', '', { '2026-10-06': [['08:00', '09:35', 'Fizyka', 'Wykład', '101']] });
  same.plan.meta.term = '';
  const other = entry('AAA26X2S1', '', { '2026-10-07': [['08:00', '09:35', 'Hurtownia', 'Wykład', '101']] });
  other.plan.meta.term = '';
  other.plan.meta.semesterStart = '2026-03-01';
  other.plan.meta.semesterEnd = '2026-06-30';
  const m = PlanMerge.merge([withTerm, same, other]);
  assert.equal(m.term, '2026-09-28…2027-02-22');
  assert.deepEqual(m.skipped, [{ group: 'AAA26X2S1', term: '2026-03-01…2026-06-30' }]);
  assert.equal(m.lessons.length, 2);
});

test('the same group twice is merged once', () => {
  const a = entry('AAA26X1S1', 'zimowy', { '2026-10-05': [['08:00', '09:35', 'Matematyka', 'Wykład', '101']] });
  const m = PlanMerge.merge([a, { group: 'AAA26X1S1', plan: a.plan }]);
  assert.equal(m.lessons.length, 1);
  assert.deepEqual(m.lessons[0].groups, ['AAA26X1S1']);
});

test('garbage entries are dropped', () => {
  const a = entry('AAA26X1S1', 'zimowy', { '2026-10-05': [['08:00', '09:35', 'Matematyka', 'Wykład', '101']] });
  const m = PlanMerge.merge([null, {}, { group: 'X' }, a]);
  assert.equal(m.lessons.length, 1);
  assert.equal(PlanMerge.merge([]).lessons.length, 0);
  assert.equal(PlanMerge.merge([]).term, '');
});

test('subject colours merge, first plan wins', () => {
  const a = entry('AAA26X1S1', 'zimowy', { '2026-10-05': [['08:00', '09:35', 'Matematyka', 'Wykład', '101']] });
  a.plan.subjectColors = { Matematyka: '#2563A8', Fizyka: '#1d8a7a' };
  const b = entry('BBB26X1S1', 'zimowy', { '2026-10-06': [['08:00', '09:35', 'Fizyka', 'Wykład', '201']] });
  b.plan.subjectColors = { Fizyka: '#ffffff', Inne: 'nie-kolor' };
  const m = PlanMerge.merge([a, b]);
  assert.deepEqual(m.colors, { Matematyka: '#2563a8', Fizyka: '#1d8a7a' });
});

test('termOf reads the calendar metadata', () => {
  assert.equal(PlanMerge.termOf({ meta: { term: 'zimowy', semesterStart: 'a', semesterEnd: 'b' } }), 'zimowy');
  assert.equal(PlanMerge.termOf({ meta: { semesterStart: '2026-09-28', semesterEnd: '2027-02-22' } }), '2026-09-28…2027-02-22');
  assert.equal(PlanMerge.termOf({ meta: {} }), '');
  assert.equal(PlanMerge.termOf(null), '');
});

test('MAX_GROUPS is the page\'s limit', () => {
  assert.equal(PlanMerge.MAX_GROUPS, 4);
});
