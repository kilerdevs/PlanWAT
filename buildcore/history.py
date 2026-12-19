"""A group's recent plan changes, read from the `data` branch's git history.

The refresh workflow commits a calendar only when its plan changed (see docs/REFRESH.md), so the
history of `timetables/<term>/<GROUP>.ics` is the plan's own change log. build_history() walks
the commits of the last HISTORY_DAYS days up to HEAD, compares consecutive versions the way the
page's insights.js compares lessons (same lesson key, room normalisation, duplicates shown once),
and returns one compact feed per group: added and removed lessons of each real change, newest
first, at most HISTORY_CHANGES changes. Commits that only touched metadata (DTSTAMP, generated
dates) are skipped, a first publication is not a change, and a version whose lesson text names
staff is never used.

The build reads history from a full git checkout of `data` (--history), not from the working
tree, so a plain checkout or a local build without it simply has no history tool.
"""

import collections
import datetime as dt
import re
import subprocess
from pathlib import Path

from buildcore.common import BuildError, _tz
from buildcore.ical import _TITLED, _names_person, calendar_lessons, clip_to_term, plain_title

__all__ = ['HISTORY_CHANGES', 'HISTORY_DAYS', 'HISTORY_FILE', 'build_history']

HISTORY_DAYS = 30
HISTORY_CHANGES = 20
HISTORY_FILE = 'zmiany.json'  # next to plan.ics, like the calendar the page displays


def _hhmm(minutes):
    return f'{minutes // 60:02d}:{minutes % 60:02d}'


def _room_parts(location):
    """A LOCATION's ';'-separated parts, each without spaces around '/' or runs of spaces."""
    return [p for p in (' '.join(re.sub(r'\s*/\s*', '/', part).split()) for part in location.split(';')) if p]


def _public_room(location, public):
    """The parts of an old room text that some current calendar also publishes. An older converter left
    lecturers' short names in rooms ('142 MaO; Kowk; Walcz', '19 36 mora') that no rule tells from a room,
    and the history must not bring back what the current calendars no longer say."""
    return ';'.join(p for p in _room_parts(location) if p in public)


def published_words(current, tz):
    """(room parts, subjects) the current calendars publish ({group: Term}): what a history may repeat.
    An old version's lesson whose subject no group has today was most likely a misparsed cell (a lecturer's
    short name as the subject), so it is left out rather than shown."""
    rooms, subjects = set(), set()
    for term in current.values():
        for _, _, _, summary, category, location in calendar_lessons(term.data(), tz, term.end):
            rooms.update(_room_parts(location.strip()))
            subjects.add(plain_title(summary.strip(), category.strip()))
    return rooms, subjects


def _lessons(raw, term_id, end, tz, public):
    """The published lessons of one calendar version as a set of lesson keys, or None when it names staff.

    A key is (date, start, end, subject, type, room), matching insights.js lessonKey() over what
    PlanICS.toPlan() builds from the published calendar: clip_to_term, the class type taken back off
    the summary (untype/plain_title), rooms without spaces around '/', physical education at the
    sports centre, and duplicates shown once."""
    try:
        lessons = calendar_lessons(clip_to_term(raw, term_id), tz, end)
    except (UnicodeDecodeError, ValueError, OverflowError):
        return None
    out = set()
    for day, start, end_min, summary, category, location in lessons:
        summary, category, location = summary.strip(), category.strip(), location.strip()
        if not summary:
            continue
        if ('prowadzący:' in summary.lower() or _TITLED.search(summary)
                or 'prowadzący:' in category.lower() or _TITLED.search(category)
                or 'prowadzący:' in location.lower() or _names_person(location)):
            return None
        subject = plain_title(summary, category)
        if subject not in public[1]:
            continue
        room = _public_room(location, public[0])
        if not room and re.search(r'wychowanie fizyczne', subject, re.I):
            room = 'SWF'
        out.add((day.isoformat(), _hhmm(start), _hhmm(end_min), subject, category, room))
    return out


def _git(repo, *args):
    try:
        return subprocess.run(['git', '-C', str(repo), *args], check=True, capture_output=True)
    except FileNotFoundError:
        raise BuildError('git is needed for --history') from None
    except subprocess.CalledProcessError as err:
        why = err.stderr.decode('utf-8', 'replace').strip().splitlines()
        raise BuildError(f'--history {repo}: {why[-1] if why else f"git exited {err.returncode}"}') from None


def _head_time(repo):
    out = _git(repo, 'log', '-1', '--format=%ct', 'HEAD').stdout.decode('ascii', 'replace').strip()
    try:
        return int(out)
    except ValueError:
        raise BuildError(f'--history {repo}: no commits in the repository') from None


def _history_log(repo, cutoff, paths):
    """{path: [(commit_ts, old_sha, new_sha), ...]} from the commits since cutoff, newest first."""
    if not paths:
        return {}
    since = dt.datetime.fromtimestamp(cutoff, dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    out = _git(repo, 'log', 'HEAD', f'--since={since}', '--root', '--raw', '--no-abbrev', '--no-renames',
               '--format=commit %H %ct', '--', *sorted(paths)).stdout.decode('utf-8', 'replace')
    wanted = set(paths)
    entries, commit = collections.defaultdict(list), None
    for line in out.splitlines():
        if line.startswith('commit '):
            parts = line.split()
            commit = int(parts[2]) if len(parts) >= 3 and parts[2].isdigit() else None
        elif line.startswith(':') and '\t' in line and commit is not None:
            meta, path = line.split('\t', 1)
            fields = meta.split()
            if path in wanted and len(fields) >= 5:
                entries[path].append((commit, fields[2], fields[3]))
    return entries


def _blobs(repo, wanted, meta, tz, public):
    """Read the needed blobs from one `git cat-file --batch`; {(sha, group): lesson set or None}."""
    by_sha = collections.defaultdict(list)
    for sha, group in wanted:
        by_sha[sha].append(group)
    cache = {}
    if not by_sha:
        return cache
    proc = subprocess.Popen(['git', '-C', str(repo), 'cat-file', '--batch'],
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    try:
        for sha in sorted(by_sha):
            proc.stdin.write((sha + '\n').encode('ascii'))
            proc.stdin.flush()
            header = proc.stdout.readline().split()
            usable = len(header) >= 3 and header[1] == b'blob' and header[2].isdigit()
            raw = None
            if usable:
                raw = proc.stdout.read(int(header[2]))
                proc.stdout.read(1)  # the newline after the object
            for group in by_sha[sha]:
                term_id, end = meta[group]
                cache[(sha, group)] = _lessons(raw, term_id, end, tz, public) if usable else None
    finally:
        if proc.stdin:
            proc.stdin.close()
        if proc.stdout:
            proc.stdout.close()
        code = proc.wait()
    if code:
        raise BuildError(f'--history {repo}: git cat-file exited {code}')
    return cache


def build_history(repo, current, days=HISTORY_DAYS, max_changes=HISTORY_CHANGES, tz=None):
    """{group: feed} for every group in `current` ({group: Term}) from the git repo at `repo`.

    A feed is {'days': days, 'changes': [{'at': 'YYYY-MM-DDTHH:MM' (Warsaw time),
    'added': [[date, start, end, subject, type, room], ...], 'removed': [...]}]}, newest first.
    Only commits touching the group's current-term calendar are read; a commit whose lessons
    did not move, a first publication, or a snapshot naming staff adds no change.
    Raises BuildError when `repo` is not a git repository with a commit."""
    repo = Path(repo)
    if not repo.is_dir():
        raise BuildError(f'--history {repo}: directory does not exist')
    head_ts = _head_time(repo)
    cutoff_ts = head_ts - days * 86400
    local = tz or _tz()
    paths = {f'timetables/{term.term_id}/{group}.ics': group for group, term in current.items()}
    meta = {group: (term.term_id, term.end) for group, term in current.items()}
    entries = _history_log(repo, cutoff_ts, set(paths))
    zero = '0' * 40  # git's null object id in --raw output (a file added or deleted in that commit)

    wanted = set()
    for path, changes in entries.items():
        group = paths[path]
        for _, old, new in changes:
            if old != zero and new != zero:  # only compare two versions of the same calendar
                wanted.add((old, group))
                wanted.add((new, group))
    blobs = _blobs(repo, wanted, meta, tz=local, public=published_words(current, local))

    def when(ts):
        moment = dt.datetime.fromtimestamp(ts, dt.timezone.utc)
        if local:
            moment = moment.astimezone(local)
        return moment.strftime('%Y-%m-%dT%H:%M')

    feeds = {}
    for group, term in current.items():
        path = f'timetables/{term.term_id}/{group}.ics'
        changes = []
        for commit_ts, old, new in entries.get(path, []):
            if commit_ts < cutoff_ts or old == zero or new == zero:
                continue
            before = blobs.get((old, group))
            after = blobs.get((new, group))
            if before is None or after is None:
                continue
            added, removed = after - before, before - after
            if not added and not removed:
                continue
            changes.append({'at': when(commit_ts),
                            'added': [list(lesson) for lesson in sorted(added)],
                            'removed': [list(lesson) for lesson in sorted(removed)]})
            if len(changes) >= max_changes:
                break
        feeds[group] = {'days': days, 'changes': changes}
    return feeds
