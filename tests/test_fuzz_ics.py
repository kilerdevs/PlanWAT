"""Fuzz tests for build.py's calendar readers.

Contract: read_calendar either returns (props, dates) or raises BuildError -- the build turns every
broken calendar into a refusal with a reason, never into a traceback. calendar_lessons must survive
every calendar read_calendar accepted (in the build it runs right after, so non-UTF-8 inputs are
already refused). Any other exception is a bug.

The mutations are seeded, so a failure reproduces: the seed and the mutation index are in the
failure message. Run: python3 -m unittest discover -s tests -v
"""
import datetime as dt
import random
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402

REAL = (ROOT / 'timetables' / '2026-27-zima' / 'WCY26KY3S1.ics').read_bytes()
SEED = 20261219
# calendar_lessons' limit is a date (the build passes term.end), not a count: it caps recurrence.
TERM_END = dt.date(2027, 2, 28)


def calendar(lines):
    head = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PlanWAT//fuzz//PL']
    return ('\r\n'.join(head + list(lines) + ['END:VCALENDAR']) + '\r\n').encode('utf-8')


def base_event(extra=()):
    return ['BEGIN:VEVENT',
            'UID:fuzz@planwat',
            'DTSTART;TZID=Europe/Warsaw:20261005T080000',
            'DTEND;TZID=Europe/Warsaw:20261005T093000',
            'SUMMARY:Przedmiot testowy',
            'CATEGORIES:Wykład',
            'LOCATION:134 K'] + list(extra) + ['END:VEVENT']


# Curated edge cases: each is a named calendar exercising one corner the readers must survive.
# The RRULE/DURATION cases are the ones a broken converter could actually leave behind.
CASES = {
    'empty': b'',
    'whitespace': b'  \r\n\t\r\n \r\n',
    'no_begin': 'Zwykły tekst, żaden kalendarz\r\n'.encode('utf-8'),
    'truncated_early': REAL[:500],
    'truncated_mid_value': REAL[:34567],
    'truncated_late': REAL[:-30],
    'unterminated_calendar': REAL[:-len('END:VCALENDAR\r\n')],
    'junk_after_end': REAL + 'SUMMARY:po zakończeniu\r\nEND:VCALENDAR\r\n'.encode('utf-8'),
    'broken_fold': REAL.replace(b'\r\n ', b'\r\n').replace(b'\r\n\t', b'\r\n'),
    'nul_byte': REAL[:5000] + b'\x00' + REAL[5000:],
    'bad_utf8': REAL[:5000] + b'\xc3\x28' + REAL[5002:],
    'lone_cr': REAL.replace(b'\r\n', b'\r'),
    'bom': b'\xef\xbb\xbf' + REAL,
    'empty_vevent': calendar(['BEGIN:VEVENT', 'END:VEVENT']),
    'event_without_end': calendar(['BEGIN:VEVENT', 'UID:x', 'SUMMARY:bez zakończenia']),
    'line_without_colon': calendar(['linia bez dwukropka'] + base_event()),
    'nested_garbage': calendar(['BEGIN:VTIMEZONE', 'BEGIN:BOGUS', 'X:1', 'END:BOGUS',
                                'END:VTIMEZONE'] + base_event()),
    'weird_escapes': calendar(base_event(['SUMMARY:A\\\\nB\\\\,C\\\\;D\\\\', 'LOCATION:"cytowana" \\sala'])),
    'bad_colors': calendar(base_event(['X-PLAN-COLOR:zzz', 'X-PLAN-COLOR:#12345'])),
    'quoted_param': calendar(base_event(['DTSTART;TZID="Europe/Warsaw";VALUE=DATE-TIME:20261005T080000'])),
    'huge_interval': calendar(base_event(['RRULE:FREQ=DAILY;INTERVAL=999999999999;COUNT=5'])),
    'interval_junk': calendar(base_event(['RRULE:FREQ=WEEKLY;INTERVAL=abc;BYDAY=MO,WE,XX'])),
    # '²'.isdigit() is True, yet int('²') is not a number: the COUNT guard must not trust isdigit alone
    'unicode_count': calendar(base_event(['RRULE:FREQ=DAILY;COUNT=²'])),
    'huge_count': calendar(base_event(['RRULE:FREQ=DAILY;COUNT=999999999'])),
    'huge_until': calendar(base_event(['RRULE:FREQ=DAILY;UNTIL=99991231T235959Z'])),
    'huge_duration_hours': calendar(['BEGIN:VEVENT', 'UID:f', 'DTSTART;TZID=Europe/Warsaw:20261005T080000',
                                     'SUMMARY:bez końca', 'DURATION:PT99999999999H', 'END:VEVENT']),
    # a duration that fits timedelta() yet overflows any datetime it is added to
    'huge_duration_days': calendar(['BEGIN:VEVENT', 'UID:f', 'DTSTART;TZID=Europe/Warsaw:20261005T080000',
                                    'SUMMARY:bez końca', 'DURATION:P300000000D', 'END:VEVENT']),
    'long_line': calendar(base_event(['SUMMARY:' + 'a' * 300000])),
    # a run of academic titles: the staff-name regex must finish, not backtrack forever
    'titled_run': calendar(base_event(['SUMMARY:' + 'dr ' * 60 + 'abc'])),
}


def mutate(data, rnd):
    """One random byte-level mutation of the real calendar."""
    op = rnd.random()
    if op < 0.14:  # truncate
        return data[:rnd.randrange(len(data) + 1)]
    if op < 0.28:  # delete a span
        i = rnd.randrange(len(data))
        j = min(len(data), i + 1 + rnd.randrange(2000))
        return data[:i] + data[j:]
    if op < 0.44:  # insert random bytes, printable and control alike
        i = rnd.randrange(len(data) + 1)
        junk = bytes(rnd.randrange(256) for _ in range(1 + rnd.randrange(48)))
        return data[:i] + junk + data[i:]
    if op < 0.56:  # duplicate a span
        i = rnd.randrange(len(data))
        j = min(len(data), i + 1 + rnd.randrange(500))
        return data[:j] + data[i:j] + data[j:]
    if op < 0.72:  # flip a few bytes
        b = bytearray(data)
        for _ in range(1 + rnd.randrange(3)):
            if b:
                b[rnd.randrange(len(b))] = rnd.randrange(256)
        return bytes(b)
    if op < 0.80:  # CRLF -> LF
        return data.replace(b'\r\n', b'\n')
    if op < 0.86:  # CRLF -> CR
        return data.replace(b'\r\n', b'\r')
    if op < 0.92:  # a NUL somewhere
        i = rnd.randrange(len(data) + 1)
        return data[:i] + b'\x00' + data[i:]
    # break the folds
    return data.replace(b'\r\n ', b'\r\n')


class FuzzCalendar(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory(prefix='planwat-fuzz-')
        self.addCleanup(self._dir.cleanup)
        self.counter = 0

    def write(self, data):
        self.counter += 1
        path = Path(self._dir.name) / f'fuzz-{self.counter}.ics'
        path.write_bytes(data)
        return path

    def read(self, data):
        """read_calendar must raise BuildError or return; anything else is a bug."""
        try:
            return build.read_calendar(self.write(data))
        except build.BuildError:
            return None

    def expand(self, data):
        """calendar_lessons on a calendar read_calendar accepted; anything else is a bug."""
        try:
            return build.calendar_lessons(self.write(data), None, TERM_END)
        except Exception as err:  # noqa: BLE001 - the point of the fuzz is to surface the unexpected
            raise self._bug(err, data) from None

    def _bug(self, err, data):
        hint = data[:60].hex(' ') + ('…' if len(data) > 60 else '')
        return AssertionError(f'unexpected {type(err).__name__}: {err} (input starts: {hint})')

    def test_curated_cases_are_controlled(self):
        for name, data in CASES.items():
            with self.subTest(name):
                try:
                    self.read(data)
                except Exception as err:  # noqa: BLE001
                    raise self._bug(err, data) from None

    def test_calendar_lessons_survives_curated_cases(self):
        for name, data in CASES.items():
            with self.subTest(name):
                try:
                    if self.read(data) is None:
                        continue  # a refused calendar never reaches expansion in the build
                    self.expand(data)
                except AssertionError:
                    raise  # already carries the input hint from _bug()
                except Exception as err:  # noqa: BLE001
                    raise self._bug(err, data) from None

    def test_random_mutations_are_controlled(self):
        rnd = random.Random(SEED)
        for i in range(300):
            data = mutate(REAL, rnd)
            with self.subTest(mutation=i, seed=SEED):
                try:
                    if self.read(data) is None:
                        continue
                    self.expand(data)
                except AssertionError:
                    raise  # already carries the input hint from _bug()
                except Exception as err:  # noqa: BLE001
                    raise self._bug(err, data) from None

    def test_real_calendar_still_reads(self):
        props, dates = self.read(REAL)
        self.assertIsNotNone(props)
        self.assertTrue(dates, 'the fixture calendar has dated events')


if __name__ == '__main__':
    unittest.main()
