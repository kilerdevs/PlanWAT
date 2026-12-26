"""The calendar side of the build: reading, validating, expanding and rewriting iCalendar files, plus the term logic a calendar needs (which term a group is in today, which lessons fall in it)."""

from pathlib import Path
import collections
import dataclasses
import datetime as dt
import re

from buildcore.common import BuildError, GROUP_RE, REMINDER_MINUTES, TERM_RE, _tz, faculty_of

__all__ = ['CAPS', 'COMPONENTS', 'EPOCH', 'NO_TITLE', 'PROPERTIES', 'ROOM_RE', 'SESSION_RE', 'STAFF_PROPS', 'TEXT_PROPS', 'Term', 'YEAR_RE', '_ALIAS', '_BYDAY', '_DESCRIPTION_LINE', '_LINK', '_TITLED', '_TITLES', '_ZONE', '_duration', '_escape', '_event_lessons', '_expand', '_fold', '_local_dt', '_names_person', '_norm', '_unescape', '_unfold', '_ymd', 'calendar_lessons', 'class_numbers', 'clip_to_term', 'description_line_ok', 'event_kinds', 'fix_semester_bounds', 'load_publishable', 'load_term', 'names_person', 'pick_term', 'plain_title', 'read_calendar', 'semester_fits_term', 'split_rooms', 'term_window', 'typed_title', 'window_dates', 'with_reminders', 'with_semester', 'with_type_titles', 'year_of']


@dataclasses.dataclass
class Term:
    term_id: str
    path: Path | None
    start: dt.date
    end: dt.date
    meta: dict = dataclasses.field(default_factory=dict)
    dates: list = dataclasses.field(default_factory=list)  # the lessons' days inside the term's window
    bad_bounds: bool = False  # X-PLAN-SEMESTER-START/END name another semester (see fix_semester_bounds)
    _published: bytes | None = dataclasses.field(default=None, init=False, repr=False, compare=False)

    def data(self):
        """The calendar as published: the file's bytes, minus lessons that belong to another semester, and with
        semester dates that belong to this one. Worked out once: the build asks for it several times per group."""
        if self._published is None:
            raw = clip_to_term(self.path.read_bytes(), self.term_id)
            if self.bad_bounds:
                raw = with_semester(raw, self.meta['semester_start'], self.meta['semester_end'])
            self._published = raw
        return self._published


# ---------------------------------------------------------------- calendars


def term_window(term_id):
    """(first, last) day, as YYYYMMDD, that lessons of the term `2026-27-zima` / `2026-27-lato` may fall on.

    Wide on purpose (winter: 1 September to the end of February, summer: 1 February to the end of September):
    groups of a higher year start before the official semester date, and sessions run past it."""
    year, _, season = term_id.split('-')
    year = int(year)
    return (f'{year}0901', f'{year + 1}0229') if season == 'zima' else (f'{year + 1}0201', f'{year + 1}0930')


def clip_to_term(raw, term_id):
    """A calendar (bytes) without the VEVENTs dated outside its term's window.

    The faculties' pages sometimes carry two semesters at once (last semester's lessons below this one's), and the
    page would then show March to July under a winter term. Every byte of what stays is untouched, and the input
    comes back as it is when nothing falls outside. When everything does, the faculty has not published this term
    yet and is still showing the last one: the term goes out with no lessons at all, and the page says so, instead
    of presenting last semester's plan as this one."""
    try:
        first, last = term_window(term_id)
    except ValueError:
        return raw
    text = raw.decode('utf-8')
    lines = text.splitlines(keepends=True)
    out, block, dropped, kept = [], None, 0, 0
    for line in lines:
        bare = line.rstrip('\r\n')
        if block is None:
            if bare.upper() == 'BEGIN:VEVENT':
                block = [line]
            else:
                out.append(line)
            continue
        block.append(line)
        if bare.upper() == 'END:VEVENT':
            unfolded = re.sub(r'\r?\n[ \t]', '', ''.join(block))
            m = re.search(r'^DTSTART[^:\r\n]*:(\d{8})', unfolded, re.M)
            if m and not first <= m.group(1) <= last:
                dropped += 1
            else:
                kept += 1
                out.extend(block)
            block = None
    if block is not None:  # an unterminated event: leave the file alone
        return raw
    if not dropped:
        return raw
    return ''.join(out).encode('utf-8')


def window_dates(term_id):
    """term_window() as dates, its "29 February" made the last day of February; None for a free-form term name."""
    try:
        first, last = term_window(term_id)
    except ValueError:
        return None
    last_day = _ymd(last) or dt.date(int(last[:4]), 3, 1) - dt.timedelta(days=1)
    return _ymd(first), last_day


def semester_fits_term(start, end, term_id):
    """Whether the declared semester dates (either may be missing) can belong to the term.

    The start decides where the page's week grid begins, so it must fall inside the term's window. The end only has
    to follow it, by two weeks at most: converters that count 21 weeks from the start legitimately end a winter semester
    in early March, while a page of the whole year declares the end of summer."""
    window = window_dates(term_id)
    if window is None:
        return True
    if start and not window[0] <= start <= window[1]:
        return False
    if end and not (start or window[0]) <= end <= window[1] + dt.timedelta(days=14):
        return False
    return True


def with_semester(raw, start, end):
    """A calendar (bytes) with its X-PLAN-SEMESTER-START/END set to `start`/`end`; every other byte untouched.

    Only the calendar's own header (before its first component) is touched, so no event property is ever rewritten.
    There each property keeps its place (written in any case, with parameters, folded); repeats of it are dropped, and
    a missing one is added right after BEGIN:VCALENDAR -- first, so it is the one every reader takes."""
    whole = raw.decode('utf-8')
    nl = '\r\n' if '\r\n' in whole else '\n'
    component = re.search(r'^BEGIN:', whole[1:], flags=re.I | re.M)
    split = component.start() + 1 if component else len(whole)
    text, rest = whole[:split], whole[split:]
    for name, day in (('X-PLAN-SEMESTER-START', start), ('X-PLAN-SEMESTER-END', end)):
        line = f'{name}:{day:%Y%m%d}{nl}'
        pattern = re.compile(rf'^{name}(?:;[^:\r\n]*)?:[^\r\n]*(?:\r?\n[ \t][^\r\n]*)*(?:\r?\n|$)', re.I | re.M)
        seen = []
        text = pattern.sub(lambda m: '' if seen or seen.append(1) else line, text)
        if not seen:  # the end goes after the start, the start after BEGIN:VCALENDAR
            after = r'^X-PLAN-SEMESTER-START:\d{8}\r?\n' if name.endswith('END') else r'^BEGIN:VCALENDAR\r?\n'
            if not re.search(after, text, flags=re.I | re.M):
                after = r'^BEGIN:VCALENDAR\r?\n'
            text = re.sub(after, lambda m: m.group(0) + line, text, count=1, flags=re.I | re.M)
    return (text + rest).encode('utf-8')


def fix_semester_bounds(by_group):
    """Give every term whose declared semester belongs to another one the dates its faculty agrees on.

    A converter takes the semester from what the faculty's page shows, and a page that still lists a lesson of the
    last semester (a WCY page with one March class under a winter plan) yields last semester's dates: the page's
    week grid then starts months before the first class, and its semester progress counts those empty months. The
    dates most calendars of the same faculty and term declare replace them (faculties keep different calendars, so
    no other faculty votes), else the span of the lessons themselves (Monday of the first week to the Saturday of
    the last), else the term's whole window. The end never comes before the last lesson: the page stops expanding
    a weekly class at the semester's end."""
    votes = {}
    for terms in by_group.values():
        for t in terms:
            if not t.bad_bounds:
                key = (t.term_id, faculty_of(t.meta['group']))
                votes.setdefault(key, collections.Counter())[(t.meta['semester_start'], t.meta['semester_end'])] += 1
    for terms in by_group.values():
        for t in terms:
            if not t.bad_bounds:
                continue
            agreed = votes.get((t.term_id, faculty_of(t.meta['group'])))
            if agreed:
                start, end = agreed.most_common(1)[0][0]
            elif t.dates:
                first, last = min(t.dates), max(t.dates)
                start, end = first - dt.timedelta(days=first.weekday()), last + dt.timedelta(days=5 - last.weekday())
            else:
                start, end = window_dates(t.term_id) or (t.start, t.end)
            if t.dates:
                end = max(end, max(t.dates))
            t.meta['semester_start'], t.meta['semester_end'] = start, end
            t.start = min([start] + t.dates)
            t.end = max([end] + t.dates)
            t.end += dt.timedelta(days=6 - t.end.weekday())


def _unescape(value):
    return re.sub(r'\\([\\;,nN])', lambda m: '\n' if m.group(1) in 'nN' else m.group(1), value).strip()


def _ymd(value):
    m = re.match(r'(\d{4})(\d{2})(\d{2})', value.strip())
    if not m:
        return None
    try:
        return dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None


def read_calendar(path):  # noqa: C901
    """Check a calendar's structure and return its calendar-level properties and event dates."""
    try:
        text = path.read_bytes().decode('utf-8')
    except UnicodeDecodeError as err:
        raise BuildError(f'{path}: not UTF-8 ({err})') from None
    unfolded = re.sub(r'\r?\n[ \t]', '', text.lstrip('\ufeff'))
    lines = [l for l in unfolded.splitlines() if l]
    if lines != [l for l in re.split(r'\r?\n', unfolded) if l]:  # a lone CR, U+2028...: other readers see other lines
        raise BuildError(f'{path}: lines must end with CRLF or LF, nothing else may break them')
    if not lines or lines[0] != 'BEGIN:VCALENDAR' or lines[-1] != 'END:VCALENDAR':
        raise BuildError(f'{path}: must start with BEGIN:VCALENDAR and end with END:VCALENDAR')

    props, dates, stack, event = {}, [], [], None
    for line in lines:
        name, _, value = line.partition(':')
        key = name.split(';', 1)[0].upper()
        if len(_unescape(value)) > CAPS.get(key, 2000):  # first: the patterns below are slow on a very long value
            raise BuildError(f'{path}: a {key} is longer than {CAPS.get(key, 2000)} characters')
        if '@@' in value:
            raise BuildError(f'{path}: a {key} holds "@@", which marks a blank in the page templates')
        # PlanWAT keeps no personal data of staff: a calendar that names who teaches is refused, at any level (the
        # whole file is published, its header and nested components included).
        if key in STAFF_PROPS or 'prowadzący:' in value.lower():
            raise BuildError(f'{path}: calendars must not name staff (remove the {key} line)')
        if key == 'LOCATION' and _names_person(value):
            raise BuildError(f'{path}: a LOCATION names a person (a title such as "dr inż." or an alias such as "AKowalski"): calendars must not name staff')
        if (key in TEXT_PROPS or stack == ['VCALENDAR']) and _TITLED.search(value):
            raise BuildError(f'{path}: a {key} names a person (a title such as "dr inż." before a name): calendars must not name staff')
        # An allowlist, not a denylist: the files go to every subscriber's calendar app nearly verbatim, so a property
        # PlanWAT does not write (URL, ATTACH, an alarm, a link in the text) never gets through.
        where = stack[-1] if stack else None
        if key == 'BEGIN':
            if value.upper() not in COMPONENTS.get(where, ()):
                raise BuildError(f'{path}: BEGIN:{value} is not allowed {f"in {where}" if where else "here"} (docs/ICS-FORMAT.md)')
        elif key != 'END' and key not in PROPERTIES.get(where, ()) and not (where == 'VCALENDAR' and key.startswith('X-PLAN-')):
            raise BuildError(f'{path}: {key} is not allowed in {where} (docs/ICS-FORMAT.md lists what is)')
        if _LINK.search(value):
            raise BuildError(f'{path}: a {key} holds a link: calendars carry no links')
        if key == 'BEGIN':
            stack.append(value.upper())
            if value.upper() == 'VEVENT':
                event = {}
        elif key == 'END':
            if not stack or stack[-1] != value.upper():
                raise BuildError(f'{path}: END:{value} does not close {stack[-1] if stack else "anything"}')
            stack.pop()
            if value.upper() == 'VEVENT':
                missing = {'UID', 'DTSTART', 'SUMMARY'} - event.keys()
                if missing:
                    raise BuildError(f'{path}: an event has no {", ".join(sorted(missing))}')
                kinds = event_kinds(event.get('CATEGORIES', ''))
                if not all(description_line_ok(l, kinds) for l in _unescape(event.get('DESCRIPTION', '')).split('\n')):
                    raise BuildError(f'{path}: a DESCRIPTION may hold only the class type (one of the CATEGORIES), '
                                     f'an "Uwaga: ..." note and "Grupy: <codes>": calendars must not name staff')
                event = None
        elif stack and stack[-1] == 'VEVENT':
            if key == 'DESCRIPTION' and key in event:
                event[key] += '\\n' + value  # every DESCRIPTION is checked, not only the first
            event.setdefault(key, value)
            if key == 'DTSTART' and _ymd(value):
                dates.append(_ymd(value))
        elif stack == ['VCALENDAR']:
            props.setdefault(key, _unescape(value))
    if stack:
        raise BuildError(f'{path}: unclosed {stack[-1]}')
    return props, dates


# What a calendar may hold, per component (docs/ICS-FORMAT.md): what the converters write, plus what that page documents.
# VCALENDAR also takes any X-PLAN-* property.
COMPONENTS = {None: {'VCALENDAR'}, 'VCALENDAR': {'VTIMEZONE', 'VEVENT'}, 'VTIMEZONE': {'STANDARD', 'DAYLIGHT'}}
_ZONE = {'TZOFFSETFROM', 'TZOFFSETTO', 'TZNAME', 'DTSTART', 'RRULE'}
PROPERTIES = {
    'VCALENDAR': {'VERSION', 'PRODID', 'CALSCALE', 'METHOD', 'X-WR-CALNAME', 'X-WR-CALDESC', 'X-WR-TIMEZONE',
                  'REFRESH-INTERVAL', 'X-PUBLISHED-TTL'},
    'VTIMEZONE': {'TZID', 'X-LIC-LOCATION'},
    'STANDARD': _ZONE,
    'DAYLIGHT': _ZONE,
    'VEVENT': {'UID', 'DTSTAMP', 'DTSTART', 'DTEND', 'DURATION', 'SUMMARY', 'LOCATION', 'DESCRIPTION', 'CATEGORIES',
               'STATUS', 'RRULE', 'EXDATE', 'X-PLAN-COLOR'},
}
# Longest value (unescaped) per property; anything else gets 2000. Longest seen on 2026-11-19: SUMMARY 118, LOCATION 387
# (a joint class lists every group), CATEGORIES 27, DESCRIPTION 405.
CAPS = {'SUMMARY': 300, 'LOCATION': 1000, 'CATEGORIES': 100}
_LINK = re.compile(r'://|\bwww\.', re.I)
# Properties that name a person by definition: refused wherever they appear.
STAFF_PROPS = {'CONTACT', 'ORGANIZER', 'ATTENDEE'}
# Free text a calendar app shows, checked for a title before a name wherever it appears (every calendar-level
# property, X-WR-CALNAME and X-WR-CALDESC among them, is checked the same way). LOCATION also refuses aliases.
TEXT_PROPS = {'SUMMARY', 'CATEGORIES', 'COMMENT', 'DESCRIPTION'}
# What the converters write in a DESCRIPTION besides the class type: the faculty's note on the class (a partial
# group's share, a subgroup, a topic) and the groups taught together.
_DESCRIPTION_LINE = re.compile(r'Uwaga: .+|Grupy: \S*\d\S*(?:, \S*\d\S*)*')


def event_kinds(categories):
    """An event's CATEGORIES value as the set of its class types."""
    return {_unescape(c) for c in re.split(r'(?<!\\),', categories)} - {''}


def description_line_ok(line, kinds):
    """Whether a DESCRIPTION line is one the converters write: a class type of the event, a note or its groups.

    An allowlist, since a bare name ("Jan Kowalski") has no title to catch: an unlabelled line must be one of the
    event's CATEGORIES."""
    line = line.strip()
    return not line or line in kinds or bool(_DESCRIPTION_LINE.fullmatch(line))


def load_term(path):
    term_id, group = path.parent.name, path.stem
    if path.is_symlink() or path.parent.is_symlink() or not path.is_file():
        raise BuildError(f'{path}: not a regular file (a symlink?): calendars are plain files')
    if not TERM_RE.match(term_id):
        raise BuildError(f'{path}: term folder "{term_id}" must be lowercase letters, digits and dashes')
    if not GROUP_RE.match(group):
        raise BuildError(f'{path}: group code "{group}" must be 2-32 letters, digits and underscores')
    props, dates = read_calendar(path)
    declared = props.get('X-PLAN-GROUP')
    if declared and declared != group:
        raise BuildError(f'{path}: file is named {group} but X-PLAN-GROUP is {declared}')
    window = window_dates(term_id)
    stray = bool(dates)
    if window:  # lessons outside the term's window are not published (clip_to_term), so they do not date it either
        dates = [d for d in dates if window[0] <= d <= window[1]]
    declared_start = _ymd(props.get('X-PLAN-SEMESTER-START', ''))
    declared_end = _ymd(props.get('X-PLAN-SEMESTER-END', ''))
    bad = not semester_fits_term(declared_start, declared_end, term_id)
    start = (None if bad else declared_start) or (min(dates) if dates else None)
    end = (None if bad else declared_end) or (max(dates) if dates else None)
    if not start or not end:
        if window and (bad or stray):  # nothing of this term in it yet: the term's window dates it (published empty)
            start, end = window
        else:
            raise BuildError(f'{path}: no X-PLAN-SEMESTER-START/END and no events to infer the term from')
    if dates:
        start, end = min(start, min(dates)), max(end, max(dates))
    end += dt.timedelta(days=6 - end.weekday())  # a term runs to the Sunday of its last week
    meta = {
        'group': group,
        'faculty': props.get('X-PLAN-FACULTY', ''),
        'term': props.get('X-PLAN-TERM', ''),
        'semester_start': (None if bad else declared_start) or start,
        'semester_end': (None if bad else declared_end) or end - dt.timedelta(days=1),
        'generated': _ymd(props.get('X-PLAN-GENERATED', '')),
    }
    return group, Term(term_id, path, start, end, meta, dates, bad)


def load_publishable(path):
    """load_term, plus what the build later works out from the calendar: a file that passes cannot stop a build."""
    group, term = load_term(path)
    try:
        with_type_titles(term.data())
        calendar_lessons(term.data(), _tz(), term.end)
    except (ValueError, OverflowError) as err:
        raise BuildError(f'{path}: its dates or repeat rules cannot be worked out ({err})') from None
    return group, term


def _unfold(source):
    """A calendar's content lines, unfolded; `source` is a path or the bytes of the calendar."""
    text = (source if isinstance(source, bytes) else source.read_bytes()).decode('utf-8')
    return [l for l in re.sub(r'\r?\n[ \t]', '', text.lstrip('﻿')).splitlines() if l]


# Academic and military titles. A room part that is such a title followed by a capitalised name is a person.
# 'dra'/'drem': dr declined, as in a note 'tylko podgrupa dra Kowalskiego'
_TITLES = {'dr', 'dra', 'drem', 'hab', 'prof', 'inż', 'inz', 'mgr', 'lic', 'płk', 'ppłk', 'plk', 'pplk', 'mjr', 'kpt', 'por', 'ppor', 'gen', 'bryg', 'rez', 'ucz',
           'chor', 'sierż', 'kmdr'}


# A lecturer alias left in the room: initial(s) glued to a capitalised surname ('AKowalski'). Real rooms never have
# two capitals followed by lowercase letters ('Teams', '314 S'); U+FFFD stands in for a letter lost to a code page.
_ALIAS = re.compile('[A-ZĄĆĘŁŃÓŚŹŻ�]{1,2}[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż�]{2,}(?:-[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż�]+)?')


# A title (or a run of them) followed by a capitalised name, anywhere in a text: 'dr inż. Kowalski', and also
# 'Podstawy toksykologii plk dr Wachna Piotr', a subject with its lecturer glued on. 'arch.' or 'med.' counts only after
# a title ('mgr inż. arch.'), since alone it opens a subject's name.
_TITLED = re.compile(r'(?<!\w)(?:(?i:' + '|'.join(sorted(_TITLES, key=len, reverse=True)) + r')[\s.()]+'
                     r'(?:(?i:dypl|arch|n|nauk|med)[\s.()]+)*)+(?=[A-ZĄĆĘŁŃÓŚŹŻ])')


def names_person(part):
    """True when one part of a LOCATION holds a title followed by a name, or is a bare lecturer alias."""
    return bool(_ALIAS.fullmatch(part.strip()) or _TITLED.search(part))


def _names_person(location):
    """True when any ';'/','-separated part of a LOCATION value names a person (names_person)."""
    return any(names_person(part) for part in re.split(r'(?:\\[;,]|[;,])', location))


def _fold(line):
    """An iCalendar content line folded at 75 octets (RFC 5545 3.1), never inside a UTF-8 character."""
    parts, cur, size = [], '', 0
    for ch in line:
        n = len(ch.encode('utf-8'))
        if size + n > 75:
            parts.append(cur)
            cur, size = ' ', 1
        cur += ch
        size += n
    return '\r\n'.join(parts + [cur])


NO_TITLE = ('', '-', '–')  # the faculties' placeholder titles (a reserved slot, a break): never typed


def _escape(value):
    return value.replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,').replace('\n', '\\n')


def typed_title(subject, kind, nth=None):
    """ "Matematyka I" + "Wykład" -> "Matematyka I (Wykład)", with `nth` = (3, 15) "Matematyka I (Wykład 3/15)";
    placeholders stay as they are and an already typed title is typed afresh, never twice."""
    if subject in NO_TITLE or kind in NO_TITLE:
        return subject
    subject = plain_title(subject, kind)
    return f'{subject} ({kind} {nth[0]}/{nth[1]})' if nth else f'{subject} ({kind})'


def plain_title(summary, kind):
    """The subject of a typed title: "Fizyka (Ćwiczenia)" and "Fizyka (Ćwiczenia 2/7)" -> "Fizyka", but only for the
    event's own type (ics.js plainTitle)."""
    if kind in NO_TITLE:
        return summary
    m = re.fullmatch(r'(.+) \(' + re.escape(kind) + r'(?: \d+/\d+)?\)', summary, re.S)
    return m.group(1) if m else summary


# A session period ("Sesja egz. zasadnicza"), not a class: the page shows it as a banner, never numbered (insights.js).
SESSION_RE = re.compile(r'^sesja\b', re.I)


def _norm(value):
    return ' '.join(value.lower().split())


def class_numbers(events, tz=None):
    """Which meeting of its subject and type each event is, as the page numbers it (insights.js ordinals: "Wykład ·
    3/15"): {event index: (n, of)}. Counted over the whole calendar in date and time order, a class the faculty listed
    twice (same time, subject, type and room) once, the way the page reads the file (ics.js toPlan). `events` are the
    property dicts calendar_lessons reads. Only real classes of a kind that meets more than once get a number: no
    placeholder ("-"), no session period, no class that recurs (one event, several dates)."""
    kept, seen, single = [], set(), {}  # single: event index -> its one class
    for i, ev in enumerate(events):
        found = _event_lessons(ev, tz, None)
        for day, start, end, summary, category, location in found:
            subject = plain_title(summary, category)
            if not subject:
                continue
            room = ' '.join(re.sub(r'\s*/\s*', '/', location).split())
            key = (day, start, end, subject, category, room)
            if key not in seen:
                seen.add(key)
                kept.append((day, start, key, f'{_norm(subject)}|{_norm(category) or "inne"}'))
            if len(found) == 1:
                single[i] = key
    kept.sort(key=lambda k: (k[0], k[1]))
    totals, counted, numbers = {}, {}, {}
    for *_, kind in kept:
        totals[kind] = totals.get(kind, 0) + 1
    for _, _, key, kind in kept:
        counted[kind] = counted.get(kind, 0) + 1
        numbers[key] = (counted[kind], totals[kind])
    out = {}
    for i, key in single.items():
        subject, category = key[3], key[4]
        if subject in NO_TITLE or category in NO_TITLE or SESSION_RE.match(_norm(category)):
            continue
        if numbers[key][1] >= 2:
            out[i] = numbers[key]
    return out


def with_type_titles(raw, tz=None):
    """The calendar with each class's type after its subject in SUMMARY, and which meeting of that subject and type it
    is: "Matematyka I (Wykład 3/15)" (class_numbers; a one-off keeps "(Wykład)"). Calendar apps show the title and
    little else, a subscription included. The type is the first of the event's CATEGORIES; events without one keep
    their title. Only the published files get it: the build's own data and the source calendars keep the plain
    subject, and the page takes the type and the number off again when it reads the file (ics.js). CRLF, refolded."""
    text = raw.decode('utf-8').lstrip('﻿')
    tz = tz or _tz()
    out, stack, event, summary, kind, props = [], [], None, None, '', None
    events = []  # (out index of the event's lines, SUMMARY's index in them, kind, properties)
    for line in (l for l in re.sub(r'\r?\n[ \t]', '', text).splitlines() if l):
        name, _, value = line.partition(':')
        key, _, params = name.partition(';')
        name = key.upper()
        if name == 'BEGIN':
            stack.append(value.strip().upper())
            if stack[-1] == 'VEVENT':
                event, summary, kind, props = [], None, '', {'EXDATE': []}
        elif name == 'END':
            if value.strip().upper() == 'VEVENT' and stack[-1:] == ['VEVENT'] and event is not None:
                event.append(line)
                events.append((len(out), summary, kind, props))
                out.append(event)
                event = None
                stack.pop()
                continue
            if stack:
                stack.pop()
        elif stack[-1:] == ['VEVENT'] and event is not None:
            if name == 'SUMMARY' and summary is None:
                summary = len(event)
            elif name == 'CATEGORIES' and not kind:
                kind = _unescape(re.split(r'(?<!\\),', value, maxsplit=1)[0])
            if name == 'EXDATE':
                props['EXDATE'].extend(value.split(','))
            elif name not in props:
                props[name] = (params, value)
        (event if event is not None else out).append(line)
    numbers = class_numbers([props for _, _, _, props in events], tz)
    for i, (at, summary, kind, _) in enumerate(events):
        if summary is not None and kind:
            lines = out[at]
            head, _, title = lines[summary].partition(':')
            lines[summary] = head + ':' + _escape(typed_title(_unescape(title), kind, numbers.get(i)))
    flat = [l for item in out for l in (item if isinstance(item, list) else [item])]
    return ''.join(_fold(l) + '\r\n' for l in flat).encode('utf-8')


def with_reminders(raw):
    """The calendar with a display alarm REMINDER_MINUTES before each event that has none; CRLF, refolded."""
    text = raw.decode('utf-8').lstrip('\ufeff')
    out, stack, summary, has_alarm = [], [], '', False
    for line in (l for l in re.sub(r'\r?\n[ \t]', '', text).splitlines() if l):
        name, _, value = line.partition(':')
        name = name.split(';', 1)[0].upper()
        kind = value.strip().upper()
        if name == 'BEGIN':
            stack.append(kind)
            if kind == 'VEVENT':
                summary, has_alarm = '', False
            elif kind == 'VALARM':
                has_alarm = True
        elif name == 'END':
            if kind == 'VEVENT' and stack[-1:] == ['VEVENT'] and not has_alarm:
                out += ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + (summary or 'Zajęcia'),
                        f'TRIGGER:-PT{REMINDER_MINUTES}M', 'END:VALARM']
            if stack:
                stack.pop()
        elif name == 'SUMMARY' and stack[-1:] == ['VEVENT']:
            summary = value
        elif name == 'X-WR-CALNAME' and stack == ['VCALENDAR']:
            line += ' (przypomnienia)'
        out.append(line)
    return ''.join(_fold(l) + '\r\n' for l in out).encode('utf-8')


def _local_dt(value, params, tz):
    """A DTSTART/DTEND value as a naive Warsaw wall-clock datetime; None for all-day or unreadable values."""
    m = re.match(r'(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z?)$', value.strip())
    if not m or 'VALUE=DATE' in params.upper().replace('VALUE=DATE-TIME', ''):
        return None
    y, mo, d, h, mi = (int(m.group(i)) for i in range(1, 6))
    try:
        when = dt.datetime(y, mo, d, h, mi)
    except ValueError:
        return None
    if m.group(7) and tz:
        when = when.replace(tzinfo=dt.timezone.utc).astimezone(tz).replace(tzinfo=None)
    return when


def _duration(value):
    m = re.match(r'P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$', value.strip())
    if not m:
        return None
    w, d, h, mi, s = (int(g or 0) for g in m.groups())
    try:
        return dt.timedelta(weeks=w, days=d, hours=h, minutes=mi, seconds=s)
    except OverflowError:  # a duration no datetime could ever be given
        return None


_BYDAY = {'MO': 0, 'TU': 1, 'WE': 2, 'TH': 3, 'FR': 4, 'SA': 5, 'SU': 6}


def _expand(start, rule, until_limit):
    """Occurrences of a DAILY/WEEKLY RRULE (INTERVAL, COUNT, UNTIL, BYDAY), as the browser reader expands them."""
    parts = dict(p.split('=', 1) for p in rule.split(';') if '=' in p)
    freq = parts.get('FREQ', '').upper()
    if freq not in ('DAILY', 'WEEKLY'):
        return [start]
    # A broken converter could leave a rule the reader cannot expand: junk, a Unicode digit ('²'.isdigit()
    # is True, int() disagrees) or an interval no datetime survives. An unreadable INTERVAL counts as 1 and an
    # unreadable COUNT as no count (the rule runs to UNTIL or the term's end); a huge INTERVAL is capped at 1000.
    try:
        interval = min(max(1, int(parts.get('INTERVAL', '1') or 1)), 1000)
    except ValueError:
        interval = 1
    try:
        count = int(parts['COUNT']) if parts.get('COUNT', '').isdigit() else None
    except ValueError:
        count = None
    until = _ymd(parts.get('UNTIL', '')) or until_limit
    days = sorted({_BYDAY[d[-2:].upper()] for d in parts.get('BYDAY', '').split(',') if d[-2:].upper() in _BYDAY})
    out, step = [], 0
    while len(out) < 1000:
        if freq == 'DAILY':
            cands = [start + dt.timedelta(days=step * interval)]
        else:
            monday = start - dt.timedelta(days=start.weekday()) + dt.timedelta(weeks=step * interval)
            cands = [monday + dt.timedelta(days=wd) for wd in (days or [start.weekday()])]
            cands = [c.replace(hour=start.hour, minute=start.minute) for c in cands if c >= start]
        for c in cands:
            if (until and c.date() > until) or (count is not None and len(out) >= count):
                return out
            out.append(c)
        step += 1
        if not until and count is None:
            return out
    return out


def calendar_lessons(path, tz=None, limit=None):
    """Timed events of a calendar as (date, start_min, end_min, summary, category, location) tuples."""
    lessons, ev, depth = [], None, []
    for line in _unfold(path):
        name, _, value = line.partition(':')
        key, _, params = name.partition(';')
        key = key.upper()
        if key == 'BEGIN':
            depth.append(value.upper())
            if value.upper() == 'VEVENT':
                ev = {'EXDATE': []}
        elif key == 'END':
            if depth:
                depth.pop()
            if value.upper() == 'VEVENT' and ev is not None:
                lessons.extend(_event_lessons(ev, tz, limit))
                ev = None
        elif ev is not None and depth and depth[-1] == 'VEVENT':
            if key == 'EXDATE':
                ev['EXDATE'].extend(v for v in value.split(','))
            elif key not in ev:
                ev[key] = (params, value)
    return lessons


def _event_lessons(ev, tz, limit):
    if 'DTSTART' not in ev or 'SUMMARY' not in ev or ev.get('STATUS', ('', ''))[1].strip().upper() == 'CANCELLED':
        return []
    start = _local_dt(ev['DTSTART'][1], ev['DTSTART'][0], tz)
    if not start:
        return []
    end = _local_dt(ev['DTEND'][1], ev['DTEND'][0], tz) if 'DTEND' in ev else None
    if not end and 'DURATION' in ev:
        dur = _duration(ev['DURATION'][1])
        try:
            end = start + dur if dur else None
        except OverflowError:  # the duration fits timedelta but not any calendar
            end = None
    if not end or end <= start:
        return []
    length = end - start
    starts = _expand(start, ev['RRULE'][1], limit) if 'RRULE' in ev else [start]
    excluded = {_ymd(x) for x in ev['EXDATE']}
    summary = _unescape(ev['SUMMARY'][1])
    category = _unescape(re.split(r'(?<!\\),', ev['CATEGORIES'][1])[0]) if 'CATEGORIES' in ev else ''
    location = _unescape(ev['LOCATION'][1]) if 'LOCATION' in ev else ''
    out = []
    for s in starts:
        if s.date() in excluded:
            continue
        e = s + length
        out.append((s.date(), s.hour * 60 + s.minute, e.hour * 60 + e.minute if e.date() == s.date() else 24 * 60,
                    summary, category, location))
    return out


# A room is a LOCATION part with a digit in it ("314 S", "0.24/ 135"); anything else ("-", "Teams", "Wyjazd")
# cannot be told apart from a non-room and stays out of the free-rooms list. So do the other things with a digit that
# planners write there: a group ("WEL25EX8S0", "S.WOJ22", "1pl/33kp"), a topic ("T4.2Ć"), an hour or "on-line2".
ROOM_RE = re.compile(r'\d')
_NOT_A_ROOM = re.compile(r'[A-Z]{3}\d\d[A-Z]{2}|^S\.WOJ|^T[-.]?\d+(?:\.\d+)?\s?[A-ZĆ]|^\d+(?i:pl|rblog)/|(?i:on-?line|godz\b)')
# WCY joins the rooms of one class with a space: '134 K 133 K' is two rooms, as '204 65 205 65'; '2 55A' is one
_JOINED_ROOMS = re.compile(r'(?<=\d [KSC]) (?=\d)|(?<=\d/\d\d) (?=\d+/\d\d)|(?<=\d{3} \d\d) (?=\d{3} (?:\d\d|[KSC])\b)')
YEAR_RE = re.compile(r'^([A-Za-z]{3}\d{2})')
EPOCH = dt.date(2000, 1, 1)  # day numbers in the data files count from here


def year_of(group):
    """The faculty + intake-year prefix that groups of one year share (WCY26KY3S1 -> WCY26), or None."""
    m = YEAR_RE.match(group)
    return m.group(1).upper() if m else None


def split_rooms(location):
    """The rooms of a LOCATION, normalised: "1.16/ 16;1.17/16" -> ["1.16/16", "1.17/16"]."""
    rooms = []
    for part in _JOINED_ROOMS.sub(';', re.sub(r'\s*/\s*', '/', location)).split(';'):
        part = ' '.join(part.rsplit(',', 1)[-1].split())
        if ROOM_RE.search(part) and not _NOT_A_ROOM.search(part) and part not in rooms:
            rooms.append(part)
    return rooms


def pick_term(terms, today):
    """The term running today, one with lessons first; between terms the next one; after the last term the latest one."""
    running = [t for t in terms if t.start <= today <= t.end]
    if running:
        return max(running, key=lambda t: (bool(t.dates), t.start))
    upcoming = [t for t in terms if t.start > today]
    if upcoming:
        return min(upcoming, key=lambda t: t.start)
    return max(terms, key=lambda t: t.start)
