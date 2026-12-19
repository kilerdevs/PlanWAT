// Fuzz tests for src/ics.js (the in-browser iCalendar reader): curated edge cases plus seeded random
// mutations of a real calendar, fed through decode -> parse -> toPlan.
//
// Contract: the reader either returns a well-formed plan or throws the one documented error
// ('To nie jest plik iCalendar'); anything else (TypeError, RangeError, a hang, a malformed shape)
// is a bug. The mutations are seeded, so a failure reproduces: the seed is printed on failure.
// Run: node --test tests/ics-fuzz.test.js
process.env.TZ = 'Europe/Warsaw';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const PlanICS = require('../src/ics.js');

const ROOT = path.join(__dirname, '..');
const REAL = fs.readFileSync(path.join(ROOT, 'timetables', '2026-27-zima', 'WCY26KY3S1.ics'));

/* A real calendar, byte for byte, as latin1: round-trips every byte value 1:1 for byte surgery. */
const REAL_LATIN = REAL.toString('latin1');
function latin(s) { return Buffer.from(s, 'latin1'); }

function cal(lines) {
  return Buffer.from(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PlanWAT//fuzz//PL']
    .concat(lines, ['END:VCALENDAR']).join('\r\n') + '\r\n', 'utf8');
}
function ev(props) {
  return ['BEGIN:VEVENT'].concat(props, ['END:VEVENT']);
}
/* A minimal event every case can extend: one 90-minute lecture on a Monday morning. */
function baseEvent(extra) {
  return ev(['UID:fuzz@planwat',
    'DTSTART;TZID=Europe/Warsaw:20261005T080000',
    'DTEND;TZID=Europe/Warsaw:20261005T093000',
    'SUMMARY:Przedmiot testowy',
    'CATEGORIES:Wykład',
    'LOCATION:134 K'].concat(extra || []));
}

/* Curated edge cases: each is a named byte string exercising one corner of RFC 5545 the reader must survive. */
const CASES = {
  empty: Buffer.alloc(0),
  whitespace: latin('  \r\n\t\r\n \r\n'),
  noBegin: latin('Zwykły tekst, żaden kalendarz\r\n'),
  truncatedEarly: REAL.subarray(0, 500),
  truncatedMidValue: REAL.subarray(0, 34567),
  truncatedLate: REAL.subarray(0, REAL.length - 30),
  unterminatedCalendar: REAL.subarray(0, REAL.length - 'END:VCALENDAR\r\n'.length),
  junkAfterEnd: Buffer.concat([REAL, latin('SUMMARY:po zakończeniu\r\nEND:VCALENDAR\r\n')]),
  /* every folded continuation line loses its leading space: values stay split in half */
  brokenFold: latin(REAL_LATIN.replace(/\r\n[ \t]/g, '\r\n')),
  /* ...and lines folded again behind the fold: double unfolding must not merge anything twice */
  foldedTwice: latin(REAL_LATIN.replace(/\r\n[ \t]/g, '\r\n \r\n')),
  nulByte: Buffer.concat([REAL.subarray(0, 5000), Buffer.from([0]), REAL.subarray(5000)]),
  /* 0xC3 0x28 is an invalid UTF-8 pair: decode must replace, not throw */
  badUtf8: Buffer.concat([REAL.subarray(0, 5000), latin('\xc3\x28'), REAL.subarray(5002)]),
  loneCr: latin(REAL_LATIN.replace(/\r\n/g, '\r')),
  bom: Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), REAL]),
  emptyVEvent: cal(ev([])),
  eventWithoutEnd: cal(['BEGIN:VEVENT', 'UID:x', 'SUMMARY:bez zako\u0144czenia']),
  lineWithoutColon: cal(['linia bez dwukropka'].concat(baseEvent())),
  nestedGarbage: cal(['BEGIN:VTIMEZONE', 'BEGIN:BOGUS', 'X:1', 'END:BOGUS', 'END:VTIMEZONE'].concat(baseEvent())),
  /* nasty escapes: an escaped backslash, an escaped comma and semicolon, a trailing lone backslash */
  weirdEscapes: cal(baseEvent(['SUMMARY:A\\\\nB\\\\,C\\\\;D\\\\', 'LOCATION:"cytowana" \\sala'])),
  /* a colour the palette must refuse: not #rrggbb, and not even close */
  badColors: cal(baseEvent(['X-PLAN-COLOR:zzz', 'X-PLAN-COLOR:#12345', 'X-PLAN-COLOR:#GGGGGG'])),
  quotedParam: cal(baseEvent(['DTSTART;TZID="Europe/Warsaw";VALUE=DATE-TIME:20261005T080000'])),
  hugeInterval: cal(baseEvent(['RRULE:FREQ=DAILY;INTERVAL=999999999999;COUNT=5'])),
  hugeCount: cal(baseEvent(['RRULE:FREQ=DAILY;COUNT=999999999'])),
  hugeUntil: cal(baseEvent(['RRULE:FREQ=DAILY;UNTIL=99991231T235959Z'])),
  intervalJunk: cal(baseEvent(['RRULE:FREQ=WEEKLY;INTERVAL=abc;BYDAY=MO,WE,XX'])),
  /* a 300 kB single property: folding limits do not apply to the reader's patience */
  longLine: cal(baseEvent(['SUMMARY:' + 'a'.repeat(300000)])),
};

/* mulberry32: a tiny seeded PRNG, so every run replays exactly the same mutations. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* One random byte-level mutation of the real calendar. */
function mutate(bytes, rnd) {
  const out = Buffer.from(bytes);
  const op = rnd();
  if (op < 0.14) return out.subarray(0, Math.floor(rnd() * (out.length + 1))); /* truncate */
  if (op < 0.28) { /* delete a span */
    const i = Math.floor(rnd() * out.length);
    const j = Math.min(out.length, i + 1 + Math.floor(rnd() * 2000));
    return Buffer.concat([out.subarray(0, i), out.subarray(j)]);
  }
  if (op < 0.44) { /* insert random bytes, printable and control alike */
    const i = Math.floor(rnd() * (out.length + 1));
    const junk = Buffer.alloc(1 + Math.floor(rnd() * 48));
    for (let k = 0; k < junk.length; k++) junk[k] = Math.floor(rnd() * 256);
    return Buffer.concat([out.subarray(0, i), junk, out.subarray(i)]);
  }
  if (op < 0.56) { /* duplicate a span */
    const i = Math.floor(rnd() * out.length);
    const j = Math.min(out.length, i + 1 + Math.floor(rnd() * 500));
    return Buffer.concat([out.subarray(0, j), out.subarray(i, j), out.subarray(j)]);
  }
  if (op < 0.72) { /* flip a few bytes */
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n && out.length; k++) {
      out[Math.floor(rnd() * out.length)] = Math.floor(rnd() * 256);
    }
    return out;
  }
  if (op < 0.80) return latin(REAL_LATIN.replace(/\r\n/g, '\n')); /* CRLF -> LF */
  if (op < 0.86) return latin(REAL_LATIN.replace(/\r\n/g, '\r')); /* CRLF -> CR */
  if (op < 0.92) { /* a NUL somewhere */
    const i = Math.floor(rnd() * (out.length + 1));
    return Buffer.concat([out.subarray(0, i), Buffer.from([0]), out.subarray(i)]);
  }
  return latin(REAL_LATIN.replace(/\r\n[ \t]/g, '\r\n')); /* break the folds */
}

/* The reader's only acceptable error: input that never contained BEGIN:VCALENDAR. */
const NOT_ICALENDAR = 'To nie jest plik iCalendar (brak BEGIN:VCALENDAR)';

function run(bytes) {
  return PlanICS.toPlan(PlanICS.parse(PlanICS.decode(bytes)));
}

/* What a successful run must look like, whatever the input was. */
function assertPlan(p) {
  assert.ok(p && typeof p === 'object', 'plan is an object');
  assert.ok(Array.isArray(p.weeks), 'weeks is an array');
  p.weeks.forEach(function (w) {
    assert.ok(w.days && typeof w.days === 'object', 'week has days');
    Object.keys(w.days).forEach(function (k) {
      const day = w.days[k];
      assert.ok(Array.isArray(day), 'day is an array');
      day.forEach(function (l) {
        assert.match(l.date, /^\d{4}-\d{2}-\d{2}$/, 'lesson date');
        assert.match(l.start, /^\d{2}:\d{2}$/, 'lesson start');
        assert.match(l.end, /^\d{2}:\d{2}$/, 'lesson end');
        assert.equal(typeof l.subject_full, 'string');
        assert.ok(l.subject_full.length > 0, 'lesson has a subject');
      });
    });
  });
  assert.ok(p.subjectColors && typeof p.subjectColors === 'object', 'subjectColors is an object');
  Object.keys(p.subjectColors).forEach(function (s) {
    assert.match(p.subjectColors[s], /^#[0-9a-f]{6}$/, 'colour is #rrggbb');
  });
}

/* One input through the pipeline: a well-formed plan, or the documented error. Nothing else. */
function assertControlled(bytes, what) {
  try {
    assertPlan(run(bytes));
  } catch (err) {
    assert.ok(err instanceof Error, what + ': threw a non-Error: ' + err);
    assert.equal(err.message, NOT_ICALENDAR, what + ': unexpected error: ' + err.message);
  }
}

test('curated edge cases stay controlled', { timeout: 120000 }, function () {
  Object.keys(CASES).forEach(function (name) {
    assertControlled(CASES[name], 'case ' + name);
  });
});

test('random mutations of a real calendar stay controlled', { timeout: 180000 }, function () {
  const SEED = 20261219;
  const rnd = mulberry32(SEED);
  for (let i = 0; i < 300; i++) {
    const bytes = mutate(REAL, rnd);
    try {
      assertControlled(bytes, 'mutation ' + i);
    } catch (err) {
      err.message = 'seed ' + SEED + ', mutation ' + i + ': ' + err.message;
      throw err;
    }
  }
});

test('the real calendar still reads clean (the fuzzer never corrupts the fixture)', function () {
  const p = run(REAL);
  assertPlan(p);
  assert.ok(p.weeks.length > 20, 'a semester has weeks');
});
