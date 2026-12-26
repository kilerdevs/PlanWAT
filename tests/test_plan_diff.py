"""tools/plan_diff.py: the pull request's timetable diff, one Markdown comment per group."""
import contextlib
import io
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'tools'))
import plan_diff  # noqa: E402

GROUP = 'WCY26KY3S1'
TERM = '2026-27-zima'


def ics(group, events):
    """A minimal calendar: events are (day, start, end, summary, kind, room) tuples."""
    lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//test//test//PL',
             f'X-PLAN-GROUP:{group}', 'X-PLAN-FACULTY:Cybernetyki', 'X-PLAN-TERM:term 2026-09-28',
             'X-PLAN-SEMESTER-START:20260928', 'X-PLAN-SEMESTER-END:20270222']
    for i, (day, start, end, summary, kind, room) in enumerate(events):
        lines += ['BEGIN:VEVENT', f'UID:{group}-{i}@test',
                  f'DTSTART:{day.replace("-", "")}T{start.replace(":", "")}00',
                  f'DTEND:{day.replace("-", "")}T{end.replace(":", "")}00', f'SUMMARY:{summary}']
        if kind:
            lines.append(f'CATEGORIES:{kind}')
        if room:
            lines.append(f'LOCATION:{room}')
        lines.append('END:VEVENT')
    return ('\r\n'.join(lines + ['END:VCALENDAR']) + '\r\n').encode('utf-8')


class LessonsTest(unittest.TestCase):
    def test_lessons_are_normalised_like_the_pages_tools(self):
        raw = ics(GROUP, [
            ('2026-10-05', '08:00', '09:35', 'Matematyka I (Wykład 3/15)', 'Wykład', '1.16/ 16'),
            ('2026-10-06', '10:00', '11:35', 'Wychowanie fizyczne', 'Ćwiczenia', ''),
        ])
        self.assertEqual(plan_diff.lessons_of(raw, TERM), {
            ('2026-10-05', '08:00', '09:35', 'Matematyka I', 'Wykład', '1.16/16'),
            ('2026-10-06', '10:00', '11:35', 'Wychowanie fizyczne', 'Ćwiczenia', 'SWF'),
        })

    def test_placeholders_survive_like_the_history_feed(self):
        # The site's own change feed (buildcore.history) keeps a placeholder summary — real calendars use
        # "-" for a reservation block — and skips only an empty one; the diff sees the same lessons.
        raw = ics(GROUP, [
            ('2026-10-05', '08:00', '09:35', '-', 'Rezerwacja', '101'),
            ('2026-10-06', '08:00', '09:35', '', 'Rezerwacja', '102'),
        ])
        self.assertEqual(plan_diff.lessons_of(raw, TERM), {
            ('2026-10-05', '08:00', '09:35', '-', 'Rezerwacja', '101'),
        })


class DiffTest(unittest.TestCase):
    def test_added_removed_and_moved(self):
        before = {
            ('2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '101'),
            ('2026-10-06', '10:00', '11:35', 'Fizyka', 'Lab', '201'),
            ('2026-10-07', '14:00', '15:35', 'Programowanie', 'Ćwiczenia', '307'),
        }
        after = {
            ('2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '101'),       # stays
            ('2026-10-06', '12:00', '13:35', 'Fizyka', 'Lab', '201'),              # moved: new time
            ('2026-10-07', '14:00', '15:35', 'Programowanie', 'Ćwiczenia', '308'),  # moved: new room
            ('2026-10-08', '09:00', '10:35', 'Sieci', 'Wykład', '110'),            # added
        }
        d = plan_diff.diff(before, after)
        self.assertEqual(d['added'], [('2026-10-08', '09:00', '10:35', 'Sieci', 'Wykład', '110')])
        self.assertEqual(d['removed'], [])
        self.assertEqual(sorted((old[1], new[1]) for old, new in d['moved']),
                         [('10:00', '12:00'), ('14:00', '14:00')])  # Fizyka's time, Programowanie's room
        for old, new in d['moved']:
            self.assertEqual(old[:1] + old[3:5], new[:1] + new[3:5])  # same day, subject and type

    def test_another_date_is_a_move_of_the_same_subject_and_type(self):
        def lesson(date, start='08:00', subject='M', kind='Wykład'):
            return (date, start, '23:00', subject, kind, '1 S')

        def moves(before, after):
            d = plan_diff.diff(set(before), set(after))
            return [(old[0], new[0]) for old, new in d['moved']], len(d['added']), len(d['removed'])
        self.assertEqual(moves([lesson('2026-12-11', '13:30')], [lesson('2026-12-16', '16:00')]),
                         ([('2026-12-11', '2026-12-16')], 0, 0))
        # more of one than of the other: the nearest date is the move
        self.assertEqual(moves([lesson('2026-11-02'), lesson('2026-12-14')], [lesson('2026-12-16')]),
                         ([('2026-12-14', '2026-12-16')], 0, 1))
        self.assertEqual(moves([lesson('2026-12-14')], [lesson('2026-10-05'), lesson('2026-12-16')]),
                         ([('2026-12-14', '2026-12-16')], 1, 0))
        # another type, or a block with no subject, is not the same class
        self.assertEqual(moves([lesson('2026-12-14')], [lesson('2026-12-16', kind='Ćwiczenia')]), ([], 1, 1))
        self.assertEqual(moves([lesson('2026-12-14', subject='-')], [lesson('2026-12-16', subject='-')]), ([], 1, 1))
        self.assertEqual(plan_diff._move_line(lesson('2026-12-11', '13:30'), lesson('2026-12-16', '16:00')),
                         '- M · Wykład: pt 11.12 · 13:30–23:00 · 1 S → śr 16.12 · 16:00–23:00 · 1 S')

    def test_weeks_touched_groups_by_monday(self):
        import datetime as dt
        d = {'added': [('2026-10-05', '08:00', '09:35', 'A', '', ''), ('2026-10-08', '08:00', '09:35', 'B', '', '')],
             'removed': [('2026-10-13', '08:00', '09:35', 'C', '', '')], 'moved': []}
        self.assertEqual(plan_diff.weeks_touched(d), [(dt.date(2026, 10, 5), 2), (dt.date(2026, 10, 12), 1)])

    def test_a_moved_lesson_counts_its_day_once(self):
        d = {'added': [], 'removed': [], 'moved': [
            (('2026-10-06', '10:00', '11:35', 'F', 'Lab', '201'),
             ('2026-10-06', '12:00', '13:35', 'F', 'Lab', '201'))]}
        self.assertEqual(len(plan_diff.weeks_touched(d)), 1)


class StaffTest(unittest.TestCase):
    def test_a_clean_calendar_has_no_problems(self):
        self.assertEqual(plan_diff.staff_problems(ics(GROUP, [
            ('2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '101')]), GROUP), [])

    def test_staff_properties_and_titles_are_reported(self):
        raw = ics(GROUP, [('2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '101')])
        raw = raw.replace(b'LOCATION:101\r\n', b'LOCATION:101\r\nCONTACT:dr Jan Kowalski\r\n')
        problems = plan_diff.staff_problems(raw, 'timetables/x.ics')
        self.assertEqual(len(problems), 1)
        self.assertIn('CONTACT', problems[0])


class CliTest(unittest.TestCase):
    """The whole tool on a throwaway git repository: base commit, head commit, comments."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.repo = self.tmp / 'repo'
        self.repo.mkdir()
        self.out = self.tmp / 'out'

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def git(self, *args):
        env = dict(os.environ, GIT_AUTHOR_NAME='Test', GIT_AUTHOR_EMAIL='test@example.com',
                   GIT_COMMITTER_NAME='Test', GIT_COMMITTER_EMAIL='test@example.com')
        return subprocess.run(['git', '-C', str(self.repo), '-c', 'commit.gpgsign=false', *args],
                              check=True, capture_output=True, env=env)

    def commit(self, files, message):
        for rel, data in files.items():
            path = self.repo / rel
            if data is None:  # a deletion
                path.unlink()
                continue
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        self.git('add', '-A')
        self.git('commit', '-q', '-m', message)
        return self.git('rev-parse', 'HEAD').stdout.decode().strip()

    def run_diff(self, base, head, extra=()):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = plan_diff.main(['--base', base, '--head', head, '--out', str(self.out),
                                   '--repo', str(self.repo), *extra])
        self.assertEqual(code, 0, out.getvalue())
        return out.getvalue()

    def test_a_changed_group_gets_added_removed_moved_weeks_and_the_staff_check(self):
        self.git('init', '-q')
        before = ics(GROUP, [
            ('2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '101'),
            ('2026-10-06', '10:00', '11:35', 'Fizyka', 'Lab', '201'),
            ('2026-10-07', '14:00', '15:35', 'Programowanie', 'Ćwiczenia', '307'),
        ])
        after = ics(GROUP, [
            ('2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '101'),
            ('2026-10-06', '12:00', '13:35', 'Fizyka', 'Lab', '201'),       # moved
            ('2026-10-07', '14:00', '15:35', 'Programowanie', 'Ćwiczenia', '307'),
            ('2026-10-08', '09:00', '10:35', 'Sieci', 'Wykład', '110'),     # added
            ('2026-10-14', '10:00', '11:35', 'Matematyka dyskretna', 'Wykład', '102'),  # another week
        ])
        base = self.commit({'timetables/2026-27-zima/WCY26KY3S1.ics': before}, 'base')
        head = self.commit({'timetables/2026-27-zima/WCY26KY3S1.ics': after}, 'head')
        log = self.run_diff(base, head)
        self.assertIn('+2 −0 1 moved', log)

        comment = (self.out / f'{GROUP}@{TERM}.md').read_text(encoding='utf-8')
        self.assertTrue(comment.startswith(f'<!-- planwat-plan-diff:{GROUP}@{TERM} -->'))
        self.assertIn(f'## {GROUP} · {TERM}', comment)
        self.assertIn('Zajęcia: 3 → 5 (+2)', comment)
        self.assertIn('### Dodano (2)', comment)
        self.assertIn('Sieci', comment)
        self.assertIn('Matematyka dyskretna', comment)
        self.assertIn('### Przeniesiono (1)', comment)
        self.assertIn('Fizyka', comment)
        self.assertNotIn('### Usunięto', comment)
        self.assertIn('### Tygodnie zmian', comment)
        self.assertIn('05.10–10.10 (2), 12.10–17.10 (1)', comment)
        self.assertIn('nie zawiera danych osobowych', comment)

        summary = (self.out / 'summary.md').read_text(encoding='utf-8')
        self.assertTrue(summary.startswith('<!-- planwat-plan-diff-summary -->'))
        self.assertIn(f'`{GROUP}` ({TERM}): zmieniona, +2, przeniesiono 1', summary)

    def test_a_new_group_and_a_removed_one_are_reported(self):
        self.git('init', '-q')
        first = ics('AAA26X1S1', [('2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '101')])
        second = ics('BBB26X1S1', [('2026-10-06', '08:00', '09:35', 'Fizyka', 'Wykład', '102')])
        base = self.commit({'timetables/2026-27-zima/BBB26X1S1.ics': second}, 'base')
        head = self.commit({'timetables/2026-27-zima/AAA26X1S1.ics': first,
                            'timetables/2026-27-zima/BBB26X1S1.ics': None}, 'head')

        self.run_diff(base, head)
        added = (self.out / f'AAA26X1S1@{TERM}.md').read_text(encoding='utf-8')
        self.assertIn('Nowa grupa w repozytorium: 1 zajęcie, od 05.10 do 05.10.', added)
        gone = (self.out / f'BBB26X1S1@{TERM}.md').read_text(encoding='utf-8')
        self.assertIn('Plik usunięty — ostatnia wersja miała 1 zajęcie.', gone)
        summary = (self.out / 'summary.md').read_text(encoding='utf-8')
        self.assertIn('nowa', summary)
        self.assertIn('usunięta', summary)
        self.assertIn('2 grupy', summary)

    def test_two_terms_of_one_group_are_two_plans(self):
        self.git('init', '-q')
        lesson = ('2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '101')
        winter = {f'timetables/{TERM}/{GROUP}.ics': ics(GROUP, [lesson])}
        base = self.commit(winter, 'base')
        head = self.commit({f'timetables/{TERM}/{GROUP}.ics': ics(GROUP, []), f'timetables/2026-27-lato/{GROUP}.ics':
                            ics(GROUP, [('2027-03-02', '08:00', '09:35', 'Matematyka', 'Wykład', '101')])}, 'head')
        self.run_diff(base, head)
        self.assertIn('Zajęcia: 1 → 0', (self.out / f'{GROUP}@{TERM}.md').read_text(encoding='utf-8'))
        self.assertIn('Nowa grupa', (self.out / f'{GROUP}@2026-27-lato.md').read_text(encoding='utf-8'))
        summary = (self.out / 'summary.md').read_text(encoding='utf-8')
        self.assertNotIn('przeniesiono', summary)

    def test_the_cap_keeps_the_largest_groups_and_names_the_rest(self):
        self.git('init', '-q')
        big = ics('AAA26X1S1', [('2026-10-05', '08:00', '09:35', 'Duże', 'Wykład', '101')] * 3)
        small = ics('BBB26X1S1', [('2026-10-05', '08:00', '09:35', 'Małe', 'Wykład', '102')])
        base = self.commit({'timetables/2026-27-zima/AAA26X1S1.ics': ics('AAA26X1S1', []),
                            'timetables/2026-27-zima/BBB26X1S1.ics': ics('BBB26X1S1', [])}, 'base')
        head = self.commit({'timetables/2026-27-zima/AAA26X1S1.ics': big,
                            'timetables/2026-27-zima/BBB26X1S1.ics': small}, 'head')
        self.run_diff(base, head, ('--max', '1'))
        self.assertTrue((self.out / f'AAA26X1S1@{TERM}.md').is_file())
        self.assertFalse((self.out / f'BBB26X1S1@{TERM}.md').exists())
        summary = (self.out / 'summary.md').read_text(encoding='utf-8')
        self.assertIn('BBB26X1S1', summary)  # the summary still names it
        self.assertIn('pozostałe', summary)

    def test_a_metadata_only_change_says_so(self):
        self.git('init', '-q')
        raw = ics(GROUP, [('2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '101')])
        base = self.commit({'timetables/2026-27-zima/WCY26KY3S1.ics': raw}, 'base')
        later = raw.replace(b'PRODID:-//test//test//PL', b'PRODID:-//test//later//PL')
        head = self.commit({'timetables/2026-27-zima/WCY26KY3S1.ics': later}, 'head')
        self.run_diff(base, head)
        # no lesson changed: the group gets no comment of its own, the summary says it all
        self.assertFalse((self.out / f'{GROUP}@{TERM}.md').exists())
        summary = (self.out / 'summary.md').read_text(encoding='utf-8')
        self.assertIn('Żadna zmiana nie dotyka zajęć', summary)


if __name__ == '__main__':
    unittest.main()
