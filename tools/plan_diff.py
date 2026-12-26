#!/usr/bin/env python3
"""What a pull request changed in the timetables, one Markdown comment per group.

The bot behind .github/workflows/plan-diff.yml. For every calendar the pull request adds, changes or
removes under timetables/, it compares the lessons of the two versions the way the site's own tools
compare them (lessons outside the term's window clipped away, then the same lesson key: date, time,
subject with the class type taken back off, type, room normalised), and reports:

- the lessons added and removed,
- the lessons that only moved (the same subject and type on a new date, at a new time or in a new room),
- the weeks the changes touch and the plan's coverage (lesson count, first and last day),
- whether the new version still keeps staff data out — the build refuses those (see buildcore.ical),
  the comment tells the author before the merge does.

Only the standard library, like the build itself. Usage:

    python3 tools/plan_diff.py --base <ref> --head <ref> --out <dir> [--max N] [--repo DIR]

It writes <dir>/summary.md and at most --max <dir>/<GROUP>@<term>.md files (the groups with the largest
changes first; the summary lists every group the cap left out). The first line of every file is the
comment's marker, so the workflow can update it in place on the next push.
"""
import argparse
import collections
import datetime as dt
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from buildcore.common import BuildError, plural  # noqa: E402
from buildcore.ical import calendar_lessons, clip_to_term, plain_title, read_calendar  # noqa: E402

DOW = ['pon', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd']
MAX_COMMENTS = 10  # the summary names every group; only the largest get their own comment by default


def _hhmm(minutes):
    return f'{minutes // 60:02d}:{minutes % 60:02d}'


def lessons_of(raw, term_id):
    """One calendar's lessons as the site's tools see them: {(date, start, end, subject, type, room)}.

    The same normalisation buildcore.history applies: lessons dated outside the term's window are
    clipped away first (the build never publishes them), the class type comes back off the summary,
    rooms lose the spaces around '/', physical education sits at the sports centre, and a lesson
    with no subject is not a lesson. A calendar that names staff still yields its lessons — the
    staff check reports that separately."""
    out = set()
    for day, start, end, summary, category, location in calendar_lessons(clip_to_term(raw, term_id)):
        summary, category, location = summary.strip(), category.strip(), location.strip()
        if not summary:
            continue
        subject = plain_title(summary, category)
        room = ' '.join(re.sub(r'\s*/\s*', '/', location).split())
        if not room and re.search(r'wychowanie fizyczne', subject, re.I):
            room = 'SWF'
        if not subject:
            continue
        out.add((day.isoformat(), _hhmm(start), _hhmm(end), subject, category, room))
    return out


def diff(before, after):
    """The lessons added, removed and moved between two versions.

    A move is a removed and an added lesson of one subject and type; the pair leaves both lists, so a
    moved lesson is not counted twice. First the same day (a new time or room), then any other date: as
    many removed as added pair in time order, otherwise the nearest dates pair and the rest stay. A block
    with no subject ("-") only pairs within its day. The page's rule too (pairMoves in src/ics.js)."""
    added, removed = after - before, before - after
    moves = []

    def pair(kind):
        kinds = collections.defaultdict(lambda: ([], []))
        for side, lessons in enumerate((removed, added)):
            for lesson in sorted(lessons):
                kinds[kind(lesson)][side].append(lesson)
        for gone, new in kinds.values():
            even, fewer, more = len(gone) == len(new), *((gone, new) if len(gone) < len(new) else (new, gone))
            for lesson in fewer:
                day = dt.date.fromisoformat(lesson[0])
                other = more[0] if even else min(more, key=lambda x: abs(dt.date.fromisoformat(x[0]) - day))
                more.remove(other)
                old, fresh = (lesson, other) if fewer is gone else (other, lesson)
                removed.discard(old)
                added.discard(fresh)
                moves.append((old, fresh))

    pair(lambda x: (x[0], *x[3:5]))
    pair(lambda x: (x[0] if x[3] in ('', '-', '–') else '', *x[3:5]))
    return {'added': sorted(added), 'removed': sorted(removed), 'moved': sorted(moves, key=lambda m: m[1])}


def weeks_touched(difference):
    """The Monday weeks the changes fall in, as (monday, changed-days) pairs.

    A lesson that moved counts its new day, and its old day too when the move crossed into another
    week; a day counts once however many changes landed in it."""
    days = {lesson[0] for lesson in difference['added'] + difference['removed']}
    days |= {day for pair in difference['moved'] for day in (pair[0][0], pair[1][0])}
    counts = collections.Counter()
    for iso in days:
        day = dt.date.fromisoformat(iso)
        counts[day - dt.timedelta(days=day.weekday())] += 1
    return sorted(counts.items())


def staff_problems(raw, name):
    """What the build would refuse in this calendar, as messages; empty when it is clean.

    The check is the build's own (buildcore.ical.read_calendar): staff properties, a "Prowadzący:"
    line, a title before a name in any text property or a LOCATION naming a person."""
    with tempfile.NamedTemporaryFile(suffix='.ics', delete=False) as handle:
        handle.write(raw)
        path = Path(handle.name)
    try:
        read_calendar(path)
        return []
    except BuildError as err:
        return [str(err).replace(str(path), name)]
    finally:
        path.unlink(missing_ok=True)


def _day(lesson):
    day = dt.date.fromisoformat(lesson[0])
    return f'{DOW[day.weekday()]} {day.day:02d}.{day.month:02d}'


def _line(lesson):
    date, start, end, subject, kind, room = lesson
    parts = [f'{_day(lesson)}', f'{start}–{end}', subject]
    if kind:
        parts.append(kind)
    if room:
        parts.append(room)
    return '- ' + ' · '.join(parts)


def _move_line(old, new):
    same_day = old[0] == new[0]
    parts = ([_day(old)] if same_day else []) + [old[3]]
    if old[4]:
        parts.append(old[4])

    def side(lesson):
        return ([] if same_day else [_day(lesson)]) + [lesson[1] + '–' + lesson[2]] + ([lesson[5]] if lesson[5] else [])
    before, after = side(old), side(new)
    return f'- {" · ".join(parts)}: {" · ".join(before)} → {" · ".join(after)}'


def coverage(after):
    """The plan's shape after the change: lesson count, first and last day."""
    if not after:
        return 'Plan pusty.'
    dates = sorted(lesson[0] for lesson in after)
    first, last = dt.date.fromisoformat(dates[0]), dt.date.fromisoformat(dates[-1])
    return (f'{len(after)} {plural(len(after), "zajęcie", "zajęcia", "zajęć")}, '
            f'od {first.day:02d}.{first.month:02d} do {last.day:02d}.{last.month:02d}.')


def group_comment(group, term_id, status, difference, before, after, staff):
    """One group's Markdown comment; `status` is 'A' (added), 'M' (changed) or 'D' (removed)."""
    lines = [f'<!-- planwat-plan-diff:{group}@{term_id} -->', f'## {group} · {term_id}', '']
    if staff:
        lines += ['### Kontrola wersji', '']
        lines += [f'- {message}' for message in staff]
        lines += ['', 'Takie pliki odrzuca budowa (`build.py`) — pull request nie przejdzie CI, dopóki ich nie usuniesz.', '']
    if status == 'A':
        lines += [f'Nowa grupa w repozytorium: {coverage(after)}', '']
        if difference['added']:
            lines += [f'### Zajęcia ({len(difference["added"])})', '']
            lines += [_line(lesson) for lesson in difference['added'][:40]]
            if len(difference['added']) > 40:
                lines.append(f'- … i {len(difference["added"]) - 40} więcej')
            lines.append('')
        return '\n'.join(lines)
    if status == 'D':
        lines += ['Plik usunięty — ostatnia wersja '
                  + (f'miała {len(before)} {plural(len(before), "zajęcie", "zajęcia", "zajęć")}.'
                     if before else 'nie zawierała zajęć (np. same zajęcia poza semestrem).'), '']
        return '\n'.join(lines)
    delta = len(after) - len(before)
    if not after:
        lines += [f'Zajęcia: {len(before)} → 0 — plan pusty.', '']
    else:
        dates = sorted(lesson[0] for lesson in after)
        first, last = dt.date.fromisoformat(dates[0]), dt.date.fromisoformat(dates[-1])
        how = f'{"+" if delta > 0 else ""}{delta}' if delta else 'bez zmian liczby'
        lines += [f'Zajęcia: {len(before)} → {len(after)} ({how}), '
                  f'od {first.day:02d}.{first.month:02d} do {last.day:02d}.{last.month:02d}.', '']
    for title, key in (('Dodano', 'added'), ('Usunięto', 'removed')):
        items = difference[key]
        if items:
            lines += [f'### {title} ({len(items)})', '']
            lines += [_line(lesson) for lesson in items[:40]]
            if len(items) > 40:
                lines.append(f'- … i {len(items) - 40} więcej')
            lines.append('')
    if difference['moved']:
        lines += [f'### Przeniesiono ({len(difference["moved"])})', '']
        lines += [_move_line(old, new) for old, new in difference['moved'][:20]]
        if len(difference['moved']) > 20:
            lines.append(f'- … i {len(difference["moved"]) - 20} więcej')
        lines.append('')
    weeks = weeks_touched(difference)
    if weeks:
        lines += ['### Tygodnie zmian', '']
        lines.append(', '.join(f'{mon.day:02d}.{mon.month:02d}–{(mon + dt.timedelta(days=5)).day:02d}.'
                               f'{(mon + dt.timedelta(days=5)).month:02d} ({n})' for mon, n in weeks[:12]))
        if len(weeks) > 12:
            lines[-1] += f' … i {len(weeks) - 12} więcej'
        lines.append('')
    if not staff:
        lines += ['### Dane kadry', '', 'Nowa wersja nie zawiera danych osobowych. ✓', '']
    return '\n'.join(lines)


def summary_comment(changed, skipped):
    """The pull request's overview: every group the diff touched, its size and where its details live."""
    lines = ['<!-- planwat-plan-diff-summary -->', '## Plany zajęć w tym pull requeście', '']
    if not changed:
        lines += ['Zmiany w plikach `timetables/` nie zmieniają żadnej lekcji — porównanie wersji nie widzi '
                  'różnic w samych zajęciach.']
        return '\n'.join(lines)
    lines += [f'Zmiany w planach: {len(changed)} {plural(len(changed), "grupa", "grupy", "grup")}.', '']
    # groups whose files changed but whose published plan did not (metadata, out-of-term lessons)
    # are one line, not one line each
    real = [e for e in changed if e['status'] != 'M' or e['delta']['added'] or e['delta']['removed']
            or e['delta']['moved'] or e['staff']]
    quiet = len(changed) - len(real)
    if not real:
        lines += ['Żadna zmiana nie dotyka zajęć na stronie — w plikach poszły metadane '
                  'albo zajęcia poza semestrem.']
        return '\n'.join(lines)
    for entry in real:
        mark = {'A': 'nowa', 'M': 'zmieniona', 'D': 'usunięta'}[entry['status']]
        delta = entry['delta']
        size_bits = []
        if delta['added']:
            size_bits.append(f'+{delta["added"]}')
        if delta['removed']:
            size_bits.append(f'−{delta["removed"]}')
        if delta['moved']:
            size_bits.append(f'przeniesiono {delta["moved"]}')
        if size_bits:
            size = ', '.join(size_bits)
        elif entry['status'] == 'D':
            size = 'bez zajęć w ostatniej wersji'
        else:
            size = 'bez zmian w zajęciach'
        lines.append(f'- `{entry["group"]}` ({entry["term_id"]}): {mark}, {size}')
    if quiet:
        lines += ['', f'{quiet} {plural(quiet, "grupa", "grupy", "grup")} bez zmian w zajęciach — '
                      'w plikach poszły metadane albo zajęcia poza semestrem.']
    if skipped:
        lines += ['', 'Pełne komentarze mają grupy z największymi zmianami; pozostałe: '
                  + ', '.join(f'`{g}`' for g in skipped) + '.']
    return '\n'.join(lines)


def changed_files(repo, base, head):
    """[(status, path)] for the calendars under timetables/ the pull request touches, oldest first."""
    out = subprocess.run(['git', '-C', str(repo), 'diff', '--name-status', '--no-renames', base, head,
                          '--', 'timetables/'], check=True, capture_output=True).stdout.decode('utf-8', 'replace')
    changes = []
    for line in out.splitlines():
        fields = line.split('\t')
        if len(fields) >= 2 and fields[0][0] in 'AMD' and fields[-1].endswith('.ics'):
            changes.append((fields[0][0], fields[-1]))
    return changes


def merge_base(repo, base, head):
    """The commit the two refs have in common, so the diff is what the pull request changes and not
    what its base branch moved on to in the meantime."""
    out = subprocess.run(['git', '-C', str(repo), 'merge-base', base, head],
                         check=True, capture_output=True).stdout.decode('ascii', 'replace').strip()
    if not out:
        raise BuildError(f'{base} and {head} have no common commit')
    return out


def blob(repo, ref, path):
    """One file's bytes at `ref`, or None when the ref does not have it."""
    try:
        return subprocess.run(['git', '-C', str(repo), 'show', f'{ref}:{path}'],
                              check=True, capture_output=True).stdout
    except subprocess.CalledProcessError:
        return None


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--base', required=True, help='the pull request\'s base commit or branch')
    parser.add_argument('--head', required=True, help='the pull request\'s head commit')
    parser.add_argument('--out', required=True, help='directory for the Markdown comments')
    parser.add_argument('--repo', default=str(ROOT), help='the git repository to diff (default: this checkout)')
    parser.add_argument('--max', type=int, default=MAX_COMMENTS, help='how many groups get their own comment')
    args = parser.parse_args(argv)
    repo = Path(args.repo)

    try:
        base_ref = merge_base(repo, args.base, args.head)
    except (BuildError, subprocess.CalledProcessError) as err:
        print(f'plan_diff: {err}')
        return 1
    changes = changed_files(repo, base_ref, args.head)
    if not changes:
        print('no calendar under timetables/ changed')
        return 0

    groups = collections.OrderedDict()
    for status, path in changes:
        parts = path.split('/')
        term_id, group = parts[-2], Path(parts[-1]).stem
        before = blob(repo, base_ref, path)
        after = blob(repo, args.head, path)
        entry = groups.setdefault((group, term_id), {'group': group, 'term_id': term_id, 'status': status,
                                          'before': set(), 'after': set(), 'staff': [], 'files': []})
        if before is not None:
            entry['before'] |= lessons_of(before, term_id)
        if after is not None:
            entry['after'] |= lessons_of(after, term_id)
            entry['staff'] += staff_problems(after, path)
        entry['files'].append(path)

    for entry in groups.values():
        difference = diff(entry['before'], entry['after'])
        entry['difference'] = difference
        entry['delta'] = {'added': len(difference['added']), 'removed': len(difference['removed']),
                          'moved': len(difference['moved'])}
        # a changed calendar whose lessons did not change (a timestamp, a comment) gets no comment of its own;
        # the summary still names it
        entry['size'] = (entry['delta']['added'] + entry['delta']['removed']
                         + entry['delta']['moved'] + len(entry['staff']))

    ordered = sorted(groups.values(), key=lambda e: (-e['size'], e['group'], e['term_id']))
    worth = [e for e in ordered if e['size'] or e['status'] != 'M']
    shown, skipped = worth[:args.max], worth[args.max:]

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    for entry in shown:
        text = group_comment(entry['group'], entry['term_id'], entry['status'], entry['difference'],
                             entry['before'], entry['after'], entry['staff'])
        (out / f'{entry["group"]}@{entry["term_id"]}.md').write_text(text, encoding='utf-8')
        print(f'{entry["group"]}: +{entry["delta"]["added"]} −{entry["delta"]["removed"]} '
              f'{entry["delta"]["moved"]} moved, {len(entry["staff"])} staff problem(s)')
    (out / 'summary.md').write_text(summary_comment(ordered, [e['group'] for e in skipped]), encoding='utf-8')
    return 0


if __name__ == '__main__':
    sys.exit(main())
