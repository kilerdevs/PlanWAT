// Tests for src/qr.js (the in-browser QR encoder) and src/transfer.js (settings carried in a link).
// tests/fixtures/qr-l.json holds the same texts drawn by python-qrcode (vendor/qrcode, level L, byte mode): for each
// of the eight masks, the start of the sha256 of the modules row by row as 0 and 1.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const QR = require('../src/qr.js');
const T = require('../src/transfer.js');
const GOLDEN = require('./fixtures/qr-l.json');

const bits = (grid) => grid.map((row) => row.map((c) => (c ? '1' : '0')).join('')).join('');
const hash = (grid) => crypto.createHash('sha256').update(bits(grid)).digest('hex').slice(0, 16);

test('every module matches python-qrcode, for every mask and for versions 1 to 25', () => {
  for (const { text, version, masks } of GOLDEN) {
    masks.forEach((want, m) => {
      const grid = QR.matrix(text, m);
      assert.equal(grid.length, version * 4 + 17, `${text.length} characters`);
      assert.equal(hash(grid), want, `version ${version}, mask ${m}`);
    });
    assert.ok(masks.includes(hash(QR.matrix(text))));  // the mask it picks by itself is one of them
  }
  assert.equal(new Set(GOLDEN.map((g) => g.version)).size, 25);
});

test('a text too long to scan gives no code', () => {
  assert.equal(QR.matrix('q'.repeat(1274)), null);
});

test('the path covers exactly the dark modules', () => {
  const grid = QR.matrix('PlanWAT');
  let dark = 0;
  for (const m of QR.path(grid, 4).matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    for (let i = 0; i < +m[3]; i++) assert.ok(grid[+m[2] - 4][+m[1] - 4 + i]);
    dark += +m[3];
  }
  assert.equal(dark, grid.flat().filter(Boolean).length);
});

const DATA = {
  favs: ['WCY26KY3S1', 'WEL25EA1S1'],
  hide: { WCY26KY3S1: ['Język angielski', ['Fizyka', 'Wykład']], 'WCY26KY3S1:plan-2026-27-lato.ics': ['WF'] },
  extras: { WCY26KY3S1: [
    { id: 'xa1', title: 'SKS „żagle”', room: 'SWF', start: '18:00', end: '19:30', weekly: true, dow: 3, date: null, from: '2026-10-15' },
    { id: 'xb2', title: 'Matematyka II', room: '', start: '10:00', end: '12:00', weekly: false, dow: null, date: '2027-02-08', from: '2026-12-24', kind: 'exam' },
    { id: 'xc3', title: 'Fizyka', room: '1.12', start: '08:00', end: '09:35', weekly: false, dow: null, date: '2027-01-12', from: '2026-12-24',
      catchup: { group: 'WCY26KY2S1', type: 'Ćwiczenia', n: 4 } },
  ] },
  absent: { WCY26KY3S1: ['2026-10-15|09:50|Matematyka II|Ćwiczenia'] },
  limit: { WCY26KY3S1: [['Matematyka II', 'Ćwiczenia', 2]] },
};

test('settings survive the trip through a link', () => {
  const text = T.encode(DATA);
  assert.match(text, /^[\w-]+$/);  // nothing an address would escape
  assert.deepEqual(T.decode(text), DATA);
  assert.equal(T.decode(T.encode({ favs: [], hide: { WCY26KY3S1: [] }, extras: {}, absent: {}, limit: {} })), null);  // nothing to carry
});

test('a damaged or hostile link gives nothing, or only its valid parts', () => {
  const link = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  for (const bad of ['', '%%%', 'AAAA', link([]), link({ v: 2, f: ['A'] }), link({ v: 1, f: 'A', h: [], x: 7 }), 'A'.repeat(20001), undefined]) {
    assert.equal(T.decode(bad), null);
  }
  const got = T.decode(link({
    v: 1, f: ['../evil', '<b>', 'WCY26KY3S1', 'WCY26KY3S1', 5],
    h: { ['__proto__']: ['x'], 'a/b': ['x'], WCY26KY3S1: ['Fizyka', 7, ['a'], ['a', 'b'], 'x'.repeat(300)] },
    x: { WCY26KY3S1: [['id', 'T', '', '10:00', '09:00', 1], ['id', '', '', '08:00', '09:00', 1], ['i d', 'T', '', '08:00', '09:00', 1],
      ['id', 'T', '', '08:00', '09:00', 9], ['id', 'T', '', '08:00', '09:00', 'jutro'], 'x', null,
      ['ok', '  Moje   zajęcia ', 5, '08:00', '09:00', 1, 'x', 'exam', 'G', 'T', 1]] },
    a: { WCY26KY3S1: ['jutro', 5, '2026-10-15|09:50|A|B'] }, l: { WCY26KY3S1: [['A', 'B', -1], ['A', 'B', 99], ['A', 'B', 'x'], ['A', 'B', 0], 7] },
  }));
  assert.deepEqual(got.favs, ['WCY26KY3S1']);
  assert.deepEqual(got.hide, { WCY26KY3S1: ['Fizyka', ['a', 'b']] });
  assert.deepEqual([got.absent, got.limit], [{ WCY26KY3S1: ['2026-10-15|09:50|A|B'] }, { WCY26KY3S1: [['A', 'B', 0]] }]);
  assert.deepEqual(got.extras, { WCY26KY3S1: [{ id: 'ok', title: 'Moje zajęcia', room: '', start: '08:00', end: '09:00', weekly: true, dow: 1, date: null }] });
});

test('opening the same link twice does not double own classes', () => {
  const [a, b, c] = DATA.extras.WCY26KY3S1;
  assert.deepEqual(T.mergeExtras([a, b], [{ ...b, room: '2 S' }, c], 30).map((x) => x.id + x.room), ['xa1SWF', 'xb22 S', 'xc31.12']);
  assert.equal(T.mergeExtras([a, b], [c], 2).length, 2);
  assert.deepEqual(T.mergeLimits([['A', 'B', 1], ['A', 'C', 2]], [['A', 'B', 3]]), [['A', 'C', 2], ['A', 'B', 3]]);
});

/* a browser's storage, as the page's `store` */
function memory(init) {
  const m = JSON.parse(JSON.stringify(init));
  return { all: m, get: (k, d) => (k in m ? m[k] : d), set: (k, v) => { m[k] = v; } };
}
const SUMMER = { start: '2027-03-01', seen: ['2027-03-02|08:00|A'] };
const [SKS, EXAM, MAKEUP] = DATA.extras.WCY26KY3S1;

test('a new semester starts clean and keeps what was set up early, the old one keeps its own', () => {
  const s = memory({ 'term:G': '2026-27-zima', 'hide:G': ['WF'], 'extras:G': [SKS, EXAM, MAKEUP], 'seen:G': ['2026-10-05|08:00|A'],
    'hide:G:plan-2026-27-lato.ics': ['Etyka'], 'hide:H': ['WF'], 'absent:G': ['2026-10-05|08:00|A|B'] });
  assert.equal(T.turnTerm(s, 'G', '2026-27-zima', null, '2027-01-20', 30), false);  // the same term: nothing happens
  assert.equal(T.turnTerm(s, 'G', '2026-27-lato', SUMMER, '2027-02-01', 30), true);
  assert.deepEqual([s.all['hide:G'], s.all['seen:G'], s.all['term:G']], [['Etyka'], [], '2026-27-lato']);
  assert.deepEqual(s.all['extras:G'], [EXAM]);  // the exam is still to come; the weekly class and the past make-up were winter's
  assert.deepEqual(s.all['hide:G:plan-2026-27-zima.ics'], ['WF']);
  assert.equal(s.all['extras:G:plan-2026-27-zima.ics'].length, 3);
  assert.deepEqual(s.all['hide:H'], ['WF']);
  assert.deepEqual([s.all['absent:G'], s.all['absent:G:plan-2026-27-zima.ics'].length], [[], 1]);
  assert.equal(T.turnTerm(s, 'G', '2026-27-lato', SUMMER, '2027-02-02', 30), false);
  // the site may turn back (a faculty moved its dates): each term finds its own again
  T.turnTerm(s, 'G', '2026-27-zima', null, '2027-02-02', 30);
  assert.deepEqual([s.all['hide:G'], s.all['hide:G:plan-2026-27-lato.ics']], [['WF'], ['Etyka']]);
});

test('a last visit from before terms were noted is told by the plan seen then', () => {
  const winter = { 'hide:G': ['WF'], 'seen:G': ['2026-10-05|08:00|A', '2027-01-20|08:00|A'] };
  let s = memory(winter);
  assert.equal(T.turnTerm(s, 'G', '2026-27-lato', SUMMER, '2027-03-01', 30), true);
  assert.deepEqual([s.all['hide:G'], s.all['hide:G:plan-2026-27-zima.ics']], [[], ['WF']]);
  s = memory(winter);  // still the same plan: only the term is noted
  assert.equal(T.turnTerm(s, 'G', '2026-27-zima', { start: '2026-09-28', seen: winter['seen:G'] }, '2027-01-02', 30), false);
  assert.deepEqual([s.all['hide:G'], s.all['term:G']], [['WF'], '2026-27-zima']);
  s = memory(winter);  // another term's plan is on show, so nothing can be told yet
  assert.equal(T.turnTerm(s, 'G', '2026-27-lato', null, '2027-03-01', 30), false);
  assert.ok(!('term:G' in s.all));
  s = memory({ 'hide:G': 'broken', 'seen:G': ['2026-10-05|08:00|A'], 'extras:G': [null] });
  T.turnTerm(s, 'G', '2027-28-zima', { start: '2027-10-01', seen: [] }, '2027-10-01', 30);
  assert.ok('seen:G:plan-2026-27-lato.ics' in s.all);  // winter follows the summer before it
});
