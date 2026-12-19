#!/usr/bin/env python3
"""Build the static site from the timetables in timetables/<term>/<GROUP>.ics.

Output (default: site/):
    index.html            group list (redirects straight to the group while there is only one)
    <GROUP>/index.html    the timetable page; it fetches ./plan.ics and renders it in the browser
    <GROUP>/plan.ics      the group's current term, byte-for-byte (minus lessons of another semester, see clip_to_term)
    <GROUP>/plan-przypomnienia.ics   the same calendar with a reminder 15 minutes before each class
    mapa/index.html       campus map: MapLibre, OpenFreeMap's style, tiles, glyphs and sprites, all vendored in src/map/
    prywatnosc/index.html privacy notice and terms of use
    stan/index.html       the last refresh passes (refresh-runs.json next to --state), without a line of script
    assets/               the styles and scripts the pages share (each name carries a hash of its bytes)
    pokrycie-wydzialow.svg  faculty coverage chart for README.md, drawn from the groups of this build
    sw.js, manifest.webmanifest, <GROUP>/manifest.webmanifest, icons/   offline worker and home-screen app
    robots.txt, .well-known/security.txt
    sitemap.xml           every indexable page, written when --site-url gives the absolute address (not for --noindex)
    404.html

Every page carries a hash-pinned Content-Security-Policy in a <meta> tag (GitHub Pages cannot send
headers): inline code by hash, the shared files under assets/ by origin — a meta hash cannot cover an
external file, so each of those is instead pinned by the integrity attribute of the tag that loads it.
For the Docker/nginx deployment, --nginx writes the union of those hashes (plus frame-ancestors, which
only works as a header) into the given nginx.conf; the Dockerfile does this on its own copy of
deploy/nginx.conf, so no tracked file is ever rewritten.

    python3 build.py                                  # site/, terms picked for today
    python3 build.py --base-path /PlanWAT --today 2026-10-15
    python3 build.py --out /site --nginx deploy/nginx.conf   # inside the Docker build
    python3 build.py --base-path /PlanWAT --site-url https://kilerdevs.github.io/PlanWAT   # GitHub Pages

With --site-url the pages also carry a canonical URL, absolute Open Graph links and a sitemap; titles,
descriptions and structured data (JSON-LD) are written either way.
"""
import argparse
import base64
import collections
import dataclasses
import datetime as dt
import hashlib
import html
import json
import re
import shutil
import sys
from pathlib import Path

import profiles  # plan profiles for data/profiles.json; sits next to this file

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
MARKER = '.planwat-site'
DATA_DIR = 'data'  # site/data/: the JSON files behind the group page's tools
GROUP_RE = re.compile(r'^[A-Za-z0-9_]{2,32}$')
TERM_RE = re.compile(r'^[a-z0-9][a-z0-9-]{0,47}$')
# Inter, served from the site's own assets/ (src/fonts/, SIL OFL 1.1) in the two subsets Polish text needs. It sits
# behind SF Pro in every font stack, so the unicode-range rules let a browser fetch only what it actually draws with it,
# and Apple devices nothing at all.
FONTS = (
    ('inter-latin', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, '
                    'U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'),
    ('inter-latin-ext', 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, '
                        'U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF'),
)
MAP_DIR = 'mapa'  # site/mapa/: the campus map
REMINDER_FILE = 'plan-przypomnienia.ics'  # <GROUP>/plan.ics with an alarm before every class
REMINDER_MINUTES = 15
# Extra CSP sources of the map page only: the blob: worker MapLibre renders in and the blob: images it decodes.
# Everything else the map needs (engine, style, tiles, glyphs, sprites) is vendored in src/map/ and served from
# mapa/ on the site's own origin (tools/map/vendor_map.py refreshes it).
MAP_CSP = {
    'img-src': ['blob:'],
    'worker-src': ['blob:'],
    'child-src': ['blob:'],
}
# The index and group pages register the offline service worker (site/sw.js) and link a web app manifest
# with same-origin icons.
APP_CSP = {
    'img-src': ["'self'"],
    'worker-src': ["'self'"],
    'manifest-src': ["'self'"],
}
# The map links the manifest too (so it can be installed from there), but registers no worker of its own.
MAP_APP_CSP = {'manifest-src': ["'self'"]}
ICONS_DIR = 'icons'  # site/icons/: app icons named by the manifests
PRIVACY_DIR = 'prywatnosc'  # site/prywatnosc/: privacy notice and terms of use
ASSETS_DIR = 'assets'  # site/assets/: styles and scripts shared by the pages, named after their content hash
REPO_URL = 'https://github.com/kilerdevs/PlanWAT'
SITE_NAME = 'PlanWAT'  # the name search engines and link previews show
OG_IMAGE = f'{ICONS_DIR}/icon-512.png'  # the link-preview picture
NOINDEX = '<meta name="robots" content="noindex, nofollow">'
SW_FILE = 'sw.js'


def merge_csp(*extras):
    out = {}
    for extra in extras:
        for name, sources in extra.items():
            out[name] = out.get(name, []) + [s for s in sources if s not in out.get(name, [])]
    return out

# Canonical faculties offered on the front page (code -> Polish name).
# A group belongs to the faculty matching the first three letters of its code;
# anything else is listed under "Pozostałe grupy".
FACULTIES = [
    ('IOE', 'Instytut Optoelektroniki'),
    ('WCY', 'Wydział Cybernetyki'),
    ('WEL', 'Wydział Elektroniki'),
    ('WIG', 'Wydział Inżynierii Lądowej i Geodezji'),
    ('WIM', 'Wydział Inżynierii Mechanicznej'),
    ('WLO', 'Wydział Bezpieczeństwa, Logistyki i Zarządzania'),
    ('WML', 'Wydział Mechatroniki, Uzbrojenia i Lotnictwa'),
    ('WTC', 'Wydział Nowych Technologii i Chemii'),
]
FACULTY_CODES = {code for code, _ in FACULTIES}


def faculty_of(group):
    prefix = group[:3].upper()
    if prefix == 'WMT':
        return 'WML'  # WML publishes its plans under WMT group codes
    if prefix == 'WME':
        return 'WIM'  # WIM publishes its plans under WME group codes
    return prefix if prefix in FACULTY_CODES else 'OTHER'


def plural_grup(n):
    if n == 1:
        return '1 grupa'
    m10, m100 = n % 10, n % 100
    if 2 <= m10 <= 4 and not 12 <= m100 <= 14:
        return f'{n} grupy'
    return f'{n} grup'


def plural_wydzialy(n):
    if n == 1:
        return '1 wydział'
    m10, m100 = n % 10, n % 100
    if 2 <= m10 <= 4 and not 12 <= m100 <= 14:
        return f'{n} wydziały'
    return f'{n} wydziałów'


class BuildError(Exception):
    """A timetable or the output directory is not usable; the message says which and why."""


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
    to follow it: converters that count 21 weeks from the start legitimately end a winter semester in early March."""
    window = window_dates(term_id)
    if window is None:
        return True
    if start and not window[0] <= start <= window[1]:
        return False
    if end and end < (start or window[0]):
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


def read_calendar(path):
    """Check a calendar's structure and return its calendar-level properties and event dates."""
    try:
        text = path.read_bytes().decode('utf-8')
    except UnicodeDecodeError as err:
        raise BuildError(f'{path}: not UTF-8 ({err})') from None
    lines = [l for l in re.sub(r'\r?\n[ \t]', '', text.lstrip('\ufeff')).splitlines() if l]
    if not lines or lines[0] != 'BEGIN:VCALENDAR' or lines[-1] != 'END:VCALENDAR':
        raise BuildError(f'{path}: must start with BEGIN:VCALENDAR and end with END:VCALENDAR')

    props, dates, stack, event = {}, [], [], None
    for line in lines:
        name, _, value = line.partition(':')
        key = name.split(';', 1)[0].upper()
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
        if len(_unescape(value)) > CAPS.get(key, 2000):
            raise BuildError(f'{path}: a {key} is longer than {CAPS.get(key, 2000)} characters')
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


def _unfold(source):
    """A calendar's content lines, unfolded; `source` is a path or the bytes of the calendar."""
    text = (source if isinstance(source, bytes) else source.read_bytes()).decode('utf-8')
    return [l for l in re.sub(r'\r?\n[ \t]', '', text.lstrip('﻿')).splitlines() if l]


# Academic and military titles. A room part that is such a title followed by a capitalised name is a person.
_TITLES = {'dr', 'hab', 'prof', 'inż', 'inz', 'mgr', 'lic', 'płk', 'ppłk', 'plk', 'pplk', 'mjr', 'kpt', 'por', 'ppor', 'gen', 'bryg', 'rez', 'ucz'}


# A lecturer alias left in the room: initial(s) glued to a capitalised surname ('AKowalski'). Real rooms never have
# two capitals followed by lowercase letters ('Teams', '314 S'); U+FFFD stands in for a letter lost to a code page.
_ALIAS = re.compile('[A-ZĄĆĘŁŃÓŚŹŻ�]{1,2}[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż�]{3,}(?:-[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż�]+)?')


# A title (or a run of them) followed by a capitalised name, anywhere in a text: 'dr inż. Kowalski', and also
# 'Podstawy toksykologii plk dr Wachna Piotr', a subject with its lecturer glued on.
_TITLED = re.compile(r'(?<!\w)(?:(?i:' + '|'.join(sorted(_TITLES, key=len, reverse=True)) + r')[\s.()]+)+'
                     r'(?=[A-ZĄĆĘŁŃÓŚŹŻ])')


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
    # is True, int() disagrees) or an interval no datetime survives. Treat it as a single occurrence.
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
# cannot be told apart from a non-room and stays out of the free-rooms list.
ROOM_RE = re.compile(r'\d')
YEAR_RE = re.compile(r'^([A-Za-z]{3}\d{2})')
EPOCH = dt.date(2000, 1, 1)  # day numbers in the data files count from here


def year_of(group):
    """The faculty + intake-year prefix that groups of one year share (WCY26KY3S1 -> WCY26), or None."""
    m = YEAR_RE.match(group)
    return m.group(1).upper() if m else None


def split_rooms(location):
    """The rooms of a LOCATION, normalised: "1.16/ 16;1.17/16" -> ["1.16/16", "1.17/16"]."""
    rooms = []
    for part in location.split(';'):
        part = re.sub(r'\s*/\s*', '/', ' '.join(part.rsplit(',', 1)[-1].split()))
        if ROOM_RE.search(part) and part not in rooms:
            rooms.append(part)
    return rooms


def _tz():
    try:
        from zoneinfo import ZoneInfo
        return ZoneInfo('Europe/Warsaw')
    except Exception:  # no tz database: UTC times are kept as they are
        return None


def build_data(current, refreshed=None):
    """The JSON files behind the group page's tools, from every group's current term.

    groups.json            [[group, term label, year prefix], ...]
    profiles.json          every plan's week as numbers, its place on the map and its archetype, for "Mapa planów"
    rooms.json             rooms and every booking [room, day, start, end, ...], for "Wolne sale"; `asof` is the
                           date the crawler last checked the plans (null without a refresh state; the build date would make
                           every build's output differ)
    year/<PREFIX>.json     every class of the groups of one year, for "Odrabianie"
    Days are counted from 2000-01-01 and times are minutes after midnight, to keep the files small.
    """
    tz = _tz()
    groups = sorted(current)
    rooms, booked = {}, set()
    years, by_group = {}, {}
    for group in groups:
        term = current[group]
        lessons = calendar_lessons(term.data(), tz, term.end)
        by_group[group] = lessons
        year = year_of(group)
        if year:
            years.setdefault(year, []).append((group, lessons))
        for day, s, e, _, _, location in lessons:
            for room in split_rooms(location):
                booked.add((rooms.setdefault(room, len(rooms)), (day - EPOCH).days, s, e))
    room_names = sorted(rooms)
    remap = {rooms[name]: i for i, name in enumerate(room_names)}
    bookings = []
    for r, d, s, e in sorted((remap[r], d, s, e) for r, d, s, e in booked):
        bookings.extend((r, d, s, e))
    checked = sorted(str(v.get('checked', ''))[:10] for v in (refreshed or {}).values() if isinstance(v, dict))
    asof = next((c for c in reversed(checked) if re.fullmatch(r'\d{4}-\d{2}-\d{2}', c)), None)
    files = {
        'groups.json': [[g, current[g].meta['term'] or current[g].term_id, year_of(g) or ''] for g in groups],
        'rooms.json': {'epoch': EPOCH.isoformat(), 'asof': asof, 'groups': len(groups), 'rooms': room_names,
                       'b': bookings},
    }
    profile = profiles.build(by_group, faculty_of, asof)
    if profile:
        files['profiles.json'] = profile
    for year, members in sorted(years.items()):
        names, idx, flat = [], {}, []
        def ix(v):  # noqa: E306
            if v not in idx:
                idx[v] = len(names)
                names.append(v)
            return idx[v]
        for gi, (group, lessons) in enumerate(members):
            for day, s, e, summary, category, location in sorted(set(lessons)):
                flat.extend((gi, ix(summary), ix(category), ix(location), (day - EPOCH).days, s, e))
        files[f'year/{year}.json'] = {'epoch': EPOCH.isoformat(), 'groups': [g for g, _ in members],
                                      'names': names, 'e': flat}
    return files


def pick_term(terms, today):
    """The term running today; between terms the next one; after the last term the latest one."""
    running = [t for t in terms if t.start <= today <= t.end]
    if running:
        return max(running, key=lambda t: t.start)
    upcoming = [t for t in terms if t.start > today]
    if upcoming:
        return min(upcoming, key=lambda t: t.start)
    return max(terms, key=lambda t: t.start)


# ---------------------------------------------------------------- pages

def _sha(text):
    return "'sha256-" + base64.b64encode(hashlib.sha256(text.encode('utf-8')).digest()).decode() + "'"


def inline_hashes(page):
    scripts = [_sha(s) for s in re.findall(r'<script>(.*?)</script>', page, re.S | re.I)]
    styles = [_sha(s) for s in re.findall(r'<style>(.*?)</style>', page, re.S)]
    return scripts, styles


class AssetHub:
    """The styles and scripts every page used to carry inline, written once per build under assets/.

    A file's name carries a hash of its bytes, so one name never means two different files: browsers
    and the service worker may cache it forever, and a rebuild that changes the code ships a new name.
    build() hands the hub to the page renderers, then lists what was written for src/sw.js."""

    def __init__(self, out):
        self.dir = Path(out) / ASSETS_DIR
        self.written = {}  # name -> None, in write order

    def put(self, slug, ext, code, prefix=''):
        """Store `code` (text or bytes) as assets/<slug>-<hash8>.<ext>; return its url and the SRI digest of its bytes."""
        data = code if isinstance(code, bytes) else code.encode('utf-8')
        digest = hashlib.sha256(data)
        name = f'{slug}-{digest.hexdigest()[:8]}.{ext}'
        if name not in self.written:
            self.dir.mkdir(parents=True, exist_ok=True)
            (self.dir / name).write_bytes(data)
            self.written[name] = None
        return f'{prefix}{ASSETS_DIR}/{name}', base64.b64encode(digest.digest()).decode()


def externalize(page, assets, prefix):
    """Replace the blocks marked data-asset with shared files under assets/, integrity-pinned in the tag."""
    found = set()

    def style(m):
        url, digest = assets.put(m.group(1), 'css', m.group(2), prefix)
        found.add('style')
        return f'<link rel="stylesheet" href="{url}" integrity="sha256-{digest}">'

    def script(m):
        url, digest = assets.put(m.group(1), 'js', m.group(2), prefix)
        found.add('script')
        return f'<script src="{url}" integrity="sha256-{digest}" defer></script>'

    page = re.sub(r'<style data-asset="([a-z0-9-]+)">(.*?)</style>', style, page, flags=re.S)
    page = re.sub(r'<script data-asset="([a-z0-9-]+)">(.*?)</script>', script, page, flags=re.S)
    return page, found


def csp(scripts, styles, connect, frame_ancestors=False, extra=None):
    extra = extra or {}
    more = lambda name: extra.get(name, [])  # noqa: E731
    parts = [
        "default-src 'none'",
        'script-src ' + (' '.join(scripts + more('script-src')) if scripts else "'none'"),
        'style-src ' + ' '.join(styles + more('style-src')),
        "font-src 'self'",
        'img-src ' + ' '.join(['data:'] + more('img-src')),
        'connect-src ' + (' '.join(["'self'"] + more('connect-src')) if connect else "'none'"),
    ]
    parts += [f'{name} ' + ' '.join(more(name)) for name in ('worker-src', 'child-src', 'manifest-src') if more(name)]
    parts += [
        "base-uri 'none'",
        "form-action 'none'",
    ]
    if frame_ancestors:  # header only
        parts.append("frame-ancestors 'none'")  # browsers ignore it in a meta tag
        # Redundant in the meta CSP (every source is https or 'self'), where WebKit would also apply it to
        # http://127.0.0.1 and break local previews; the header (always served over https) keeps it.
        parts.append('upgrade-insecure-requests')
    return '; '.join(parts)


def themed(page):
    """Fill the theme markers (light tokens, the switch's styles, the early script). Pages without them stay as they are."""
    if '@@THEME_HEAD@@' not in page and '/*@@THEME_CSS@@*/' not in page:
        return page
    light = ''.join('    ' + line + chr(10) for line in (SRC / 'theme-light.css').read_text(encoding='utf-8').splitlines())
    css = (SRC / 'theme.css').read_text(encoding='utf-8').replace('@@LIGHT@@', light.rstrip(chr(10)))
    js = (SRC / 'theme.js').read_text(encoding='utf-8')
    for name, code in (('theme.css', css), ('theme.js', js)):
        if '@@' in code:
            raise BuildError(f'src/{name} must not contain "@@"')
    return page.replace('@@THEME_HEAD@@', '<script>' + js + '</script>').replace('/*@@THEME_CSS@@*/', css)


def font_faces(assets, prefix):
    """The @font-face rules for Inter, its files stored in assets/ and named from the page by `prefix`."""
    rules = []
    for slug, unicode_range in FONTS:
        url, _ = assets.put(slug, 'woff2', (SRC / 'fonts' / f'{slug}.woff2').read_bytes(), prefix)
        rules.append(f'@font-face {{ font-family: "Inter"; font-style: normal; font-weight: 400 700; font-display: swap; '
                     f'src: url("{url}") format("woff2"); unicode-range: {unicode_range}; }}')
    return '<style>' + ' '.join(rules) + '</style>'


def finish(page, connect, extra=None, assets=None, asset_prefix=''):
    """Pin the page's inline code into its meta CSP and sanity-check the result.

    Blocks marked data-asset move out of the page into shared files under assets/ (see AssetHub).
    Those are allowed by origin: a meta CSP hash cannot cover an external file, so each file is
    instead pinned by the integrity attribute of the tag that loads it. Everything left inline is
    pinned by hash, exactly as before. @@FONTS@@ becomes the page's @font-face rules (without a hub,
    for a page rendered on its own, the system font stack simply takes over)."""
    page = page.replace('@@FONTS@@\n', font_faces(assets, asset_prefix) + '\n' if assets is not None else '')
    page = themed(page)
    if 'style="' in page:
        raise BuildError('inline style attributes would be blocked by the CSP')
    found = set()
    if assets is not None:
        page, found = externalize(page, assets, asset_prefix)
    scripts, styles = inline_hashes(page)
    if 'script' in found:
        scripts = ["'self'"] + scripts
    if 'style' in found:
        styles = ["'self'"] + styles
    policy = csp(scripts, styles, connect, extra=extra)
    page = page.replace('@@CSP@@', f'<meta http-equiv="Content-Security-Policy" content="{policy}">')
    left = re.findall(r'@@[A-Z_]+@@', page)
    if left:
        raise BuildError(f'unfilled template placeholders: {sorted(set(left))}')
    return page, scripts, styles


def _date(d):
    return d.strftime('%d.%m.%Y')


def _stamp(iso, with_time=False):
    """A UTC timestamp from refresh-state.json as a Warsaw-time date (and time) for the page, or ''."""
    try:
        moment = dt.datetime.fromisoformat(iso).replace(tzinfo=dt.timezone.utc)
    except (TypeError, ValueError):
        return ''
    tz = _tz()
    if tz:
        moment = moment.astimezone(tz)
    return moment.strftime('%d.%m.%Y %H:%M' if with_time else '%d.%m.%Y')


def _state_groups(path):
    try:
        groups = json.loads(Path(path).read_text(encoding='utf-8')).get('groups', {})
    except (OSError, ValueError, AttributeError):
        return {}
    return groups if isinstance(groups, dict) else {}


def load_refresh_state(path):
    """Per-group refresh times written by tools/refresh (refresh-state.json); {} when there is none.

    Checks the volunteer coordinator accepted (volunteer-state.json next to it, keyed GROUP@term) count too:
    whichever stamp is newer wins, so "Sprawdzono" shows the latest check by anyone the site trusts."""
    groups = _state_groups(path)
    for key, stamps in _state_groups(Path(path).with_name('volunteer-state.json')).items():
        code, _, tid = str(key).partition('@')
        if not tid or not isinstance(stamps, dict):
            continue
        own = groups.get(code)
        # The plain key is the running term's entry; a volunteer stamp for another term goes under GROUP@term.
        target = code if not isinstance(own, dict) or own.get('term') in (None, tid) else key
        entry = dict(groups.get(target) or {})
        for field in ('checked', 'changed'):
            theirs = stamps.get(field)
            if isinstance(theirs, str) and theirs > str(entry.get(field) or ''):
                entry[field] = theirs
        groups[target] = entry
    return groups


def term_label(term_id):
    """'2026-27-zima' -> 'Zima 2026/27' (anything else is shown as it is)."""
    m = re.fullmatch(r'(\d{4})-(\d{2})-(zima|lato)', term_id)
    return f'{m.group(3).capitalize()} {m.group(1)}/{m.group(2)}' if m else term_id


def term_switch(term, terms):
    """The Zima/Lato links of a group that has more than one term; empty for the usual single term."""
    if len(terms) < 2:
        return ''
    links = []
    for t in sorted(terms, key=lambda t: t.start):
        href = './' if t.term_id == term.term_id else f'./?t={t.term_id}'
        here = ' aria-current="true"' if t.term_id == term.term_id else ''
        links.append(f'<a href="{html.escape(href, quote=True)}" data-term="{t.term_id}"{here}>{html.escape(term_label(t.term_id))}</a>')
    return '<nav class="termswitch" id="termSwitch" aria-label="Semestr">' + ''.join(links) + '</nav>'


def render_group(template, ics_js, term, refreshed=None, terms=(), assets=None, site_url=''):
    m = term.meta
    e = lambda v: html.escape(v, quote=True)  # noqa: E731
    title, description = group_seo(term)
    crumbs = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': SITE_NAME, **({'item': f'{site_url}/'} if site_url else {})},
        {'@type': 'ListItem', 'position': 2, 'name': f'Plan zajęć {m["group"]}',
         **({'item': f'{site_url}/{m["group"]}/'} if site_url else {})},
    ]}
    refreshed = refreshed or {}
    # Last change of the plan (from the refresh), else the date the calendar says it was generated.
    updated = _stamp(refreshed.get('changed') or refreshed.get('checked')) or (_date(m['generated']) if m['generated'] else '')
    checked = _stamp(refreshed.get('checked'), with_time=True)
    values = {
        '@@SEO@@': seo_head(site_url, f'{m["group"]}/', title, description, [crumbs]),
        '@@TITLE@@': e(title),
        '@@GROUP@@': e(m['group']),
        '@@TERM_SWITCH@@': term_switch(term, terms),
        '@@DESCRIPTION@@': e(description),
        '@@TERM_LINE@@': 'Plan zajęć &middot; ' + e(m['term']) if m['term'] else 'Plan zajęć',
        '@@FACULTY@@': e(m['faculty']),
        '@@HIDE_FACULTY@@': '' if m['faculty'] else ' hidden',
        '@@SEMESTER@@': f'{_date(m["semester_start"])} &ndash; {_date(m["semester_end"])}',
        '@@UPDATED@@': e(updated),
        '@@HIDE_UPDATED@@': '' if updated else ' hidden',
        '@@CHECKED@@': e(checked),
        '@@HIDE_CHECKED@@': '' if checked else ' hidden',
    }
    page = template.replace('@@ICS_JS@@', ics_js)  # first: the scripts' own text is never substituted into
    for key, value in values.items():
        page = page.replace(key, value)
    return finish(page, connect=True, extra=APP_CSP, assets=assets, asset_prefix='../')


def plural_wydzial(n):
    if n == 1:
        return '1 wydział'
    m10, m100 = n % 10, n % 100
    if 2 <= m10 <= 4 and not 12 <= m100 <= 14:
        return f'{n} wydziały'
    return f'{n} wydziałów'


INTAKE_RE = re.compile(r'^[A-Za-z]{3}(\d{2})')
STAR_SVG = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6'
            'L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>')


def render_index(template, current, ics_js='', assets=None, site_url=''):
    names = {code: pl for code, pl in FACULTIES}
    order = {code: i for i, (code, _) in enumerate(FACULTIES)}
    groups = sorted(current.items(), key=lambda kv: (order.get(faculty_of(kv[0]), len(order)), kv[0]))
    labels = {code: term.meta['term'] or term_label(term.term_id) for code, term in groups}
    # the term most groups share is said once, up top; a row names its term only when it differs
    common = collections.Counter(t.term_id for _, t in groups).most_common(1)[0][0] if groups else ''

    def intake(code):
        m = INTAKE_RE.match(code)
        return 2000 + int(m.group(1)) if m else None

    sections, cards, fac, rows = [], [], None, []
    totals = {}
    for code, _ in groups:
        totals[faculty_of(code)] = totals.get(faculty_of(code), 0) + 1

    def flush():
        if rows:
            if fac == 'OTHER':
                title, short, name = 'Pozostałe grupy', 'Inne', 'Pozostałe grupy'
            else:
                title, short, name = f'{fac} &middot; {html.escape(names[fac])}', fac, html.escape(names[fac])
            cards.append(f'    <li><button class="fac-card" type="button" data-fac-card="{fac}">'
                         f'<span class="fac-code">{short}</span><span class="fac-name">{name}</span>'
                         f'<span class="fac-n">{plural_grup(totals[fac])}</span></button></li>')
            lis, last = [], None
            years = {intake(c) for c, _ in rows_src}
            for code, row in rows_src:
                year = intake(code)
                if len(years) > 1 and year != last:
                    lis.append(f'    <li class="yr">Rocznik {year}</li>' if year else '    <li class="yr">Pozostałe</li>')
                    last = year
                lis.append(row)
            sections.append(f'  <section class="fac" data-fac-section="{fac}" hidden>\n'
                            f'    <h3 class="fac-title">{title}</h3>\n'
                            '  <ul class="tiles">\n' + '\n'.join(lis) + '\n  </ul>\n  </section>')

    rows_src = []
    for code, term in groups:
        if faculty_of(code) != fac:
            flush()
            fac, rows, rows_src = faculty_of(code), [], []
        term_html = '' if term.term_id == common else f'<span class="term">{html.escape(labels[code])}</span>'
        intake_year = intake(code)
        row = (f'    <li class="row" data-group="{code}" data-fac="{faculty_of(code)}" data-year="{intake_year or ""}">'
               f'<a class="group" href="{code}/"><span class="code">{code}</span>{term_html}</a>'
               f'<button class="star" type="button" data-star="{code}" aria-pressed="false" '
               f'aria-label="Dodaj {code} do ulubionych">{STAR_SVG}</button></li>')
        rows.append(row)
        rows_src.append((code, row))
    flush()
    facs = [f for f in totals if f != 'OTHER']
    stats = plural_grup(len(groups)) + ' &middot; ' + plural_wydzial(len(facs))
    if common:
        said = next((t.meta['term'] for _, t in groups if t.term_id == common and t.meta['term']), term_label(common))
        stats += ' &middot; ' + html.escape(said)
    redirect = f'<meta http-equiv="refresh" content="0; url={groups[0][0]}/">' if len(groups) == 1 else ''
    page = template.replace('@@ICS_JS@@', ics_js)  # first: the script's own text is never substituted into
    page = page.replace('@@GROUPS@@', '\n'.join(sections))
    page = page.replace('@@FACULTIES@@', '\n'.join(cards))
    page = page.replace('@@STATS@@', stats)
    page = page.replace('@@REDIRECT@@', redirect)
    title, description = index_seo(current)
    website = {'@context': 'https://schema.org', '@type': 'WebSite', 'name': SITE_NAME,
               'alternateName': ['Plan WAT', 'Plan zajęć WAT'], 'inLanguage': 'pl', 'description': description,
               **({'url': f'{site_url}/'} if site_url else {})}
    page = page.replace('@@SEO@@', seo_head(site_url, '', title, description, [website]))
    page = page.replace('@@TITLE@@', html.escape(title)).replace('@@DESCRIPTION@@', html.escape(description, quote=True))
    return finish(page, connect=True, extra=APP_CSP, assets=assets)


MAP_TITLE = f'Mapa kampusu WAT – budynki, wydziały i sale | {SITE_NAME}'
MAP_DESCRIPTION = ('Mapa kampusu Wojskowej Akademii Technicznej: budynki, wydziały i sale z Twojego planu zajęć, '
                   'a wokół przystanki, akademiki, jedzenie i parkingi.')
PRIVACY_TITLE = f'Prywatność i zasady · {SITE_NAME}'
PRIVACY_DESCRIPTION = 'Jakie dane przetwarza PlanWAT (żadnych kont ani śledzenia), zasady korzystania i kontakt.'


def render_map(template, ics_js, campus_js, places_js, assets=None, site_url=''):
    page = template.replace('@@ICS_JS@@', ics_js).replace('@@CAMPUS_JS@@', campus_js).replace('@@PLACES_JS@@', places_js)
    page = page.replace('@@SEO@@', seo_head(site_url, f'{MAP_DIR}/', MAP_TITLE, MAP_DESCRIPTION))
    page = page.replace('@@TITLE@@', html.escape(MAP_TITLE)).replace('@@DESCRIPTION@@', html.escape(MAP_DESCRIPTION, quote=True))
    return finish(page, connect=True, extra=merge_csp(MAP_APP_CSP, MAP_CSP), assets=assets, asset_prefix='../')


def render_privacy(template, site_url='', assets=None):
    # the notice runs no script at all: it follows the system theme through CSS only (no stored choice)
    page = template.replace('@@SEO@@', seo_head(site_url, f'{PRIVACY_DIR}/', PRIVACY_TITLE, PRIVACY_DESCRIPTION))
    page = page.replace('@@TITLE@@', html.escape(PRIVACY_TITLE)).replace('@@DESCRIPTION@@', html.escape(PRIVACY_DESCRIPTION, quote=True))
    return finish(page.replace('@@THEME_HEAD@@' + chr(10), ''), connect=False, assets=assets, asset_prefix='../')


# ---------------------------------------------------------------- refresh history (stan/)
# tools/refresh/runs.py keeps the last passes in the data branch's refresh-runs.json and writes its README.md from
# them; the helpers below word a run the same way for that README and for this page.

STATUS_DIR = 'stan'  # site/stan/: the last refresh passes
RUNS_FILE = 'refresh-runs.json'
STATUS_TITLE = f'Odświeżanie planów · {SITE_NAME}'
STATUS_DESCRIPTION = ('Ostatnie przebiegi pobierania planów ze stron wydziałów: kiedy, na których serwerach '
                      'i co się zmieniło.')
RUN_RESULTS = ('ok', 'changed', 'degraded', 'incomplete', 'blocked', 'idle')
RUN_EVENTS = {'schedule': 'automatyczny', 'workflow_dispatch': 'uruchomiony ręcznie'}


def run_event(run):
    """How a pass was started: 'automatyczny' or 'uruchomiony ręcznie'."""
    return RUN_EVENTS.get(run.get('event'), '')
RUN_CAUSES = {'wall': 'blokada Incapsula', 'listing': 'nie udało się pobrać listy grup'}
MONTHS_SHORT = ('sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru')


def plural(n, one, few, many):
    """The Polish form for n: 1 przebieg, 2 przebiegi, 5 przebiegów (and 22 przebiegi, 12 przebiegów)."""
    if n == 1:
        return one
    return few if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14) else many


def count(value):
    """A count from a run record: a non-negative int, anything else 0."""
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else 0


def utc_moment(iso):
    try:
        moment = dt.datetime.fromisoformat(str(iso))
    except ValueError:
        return None
    return moment.replace(tzinfo=dt.timezone.utc) if moment.tzinfo is None else moment


def _valid_run(run):
    return (isinstance(run, dict) and count(run.get('id')) > 0 and run.get('result') in RUN_RESULTS
            and utc_moment(run.get('planned')) is not None and isinstance(run.get('runners'), list)
            and all(isinstance(r, dict) and isinstance(r.get('name'), str) for r in run['runners']))


def load_runs(path):
    """The passes in refresh-runs.json, newest first; a missing or damaged file (or entry) is no history."""
    try:
        data = json.loads(Path(path).read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return []
    runs = data.get('runs') if isinstance(data, dict) and data.get('version') == 1 else None
    return [r for r in runs if _valid_run(r)] if isinstance(runs, list) else []


def load_coverage(path):
    """The "Sprawdzone w ostatnich 6 h" series next to the passes (tools/refresh/runs.py: [ended, fresh, total] per
    pass, oldest first); [] without one, damaged points dropped."""
    try:
        data = json.loads(Path(path).read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return []
    points = data.get('coverage') if isinstance(data, dict) and data.get('version') == 1 else None
    if not isinstance(points, list):
        return []
    return [p for p in points if isinstance(p, list) and len(p) == 3 and isinstance(p[0], str)
            and utc_moment(p[0]) is not None and count(p[1]) == p[1] and count(p[2]) >= p[1] and p[2] > 0
            and not isinstance(p[1], bool)]


def run_when(iso, year=False):
    """'25 paź · 19:23' in Warsaw time ('… UTC' without a tz database), '?' for no time."""
    moment = utc_moment(iso)
    if moment is None:
        return '?'
    tz = _tz()
    local = moment.astimezone(tz) if tz else moment.astimezone(dt.timezone.utc)
    return (f"{local.day} {MONTHS_SHORT[local.month - 1]}{f' {local.year}' if year else ''} · "
            f"{local:%H:%M}{'' if tz else ' UTC'}")


def run_minutes(run):
    """From the plan to the report, in whole minutes; None when unknown."""
    start, end = utc_moment(run.get('planned')), utc_moment(run.get('ended'))
    return max(0, round((end - start).total_seconds() / 60)) if start and end else None


def minutes_label(minutes):
    """'34 min', or '<1 min' for a share that took seconds (0 min reads as if nothing ran)."""
    return '<1 min' if minutes == 0 else f'{minutes} min'


def _changes_label(n):
    return 'Bez zmian' if not n else 'Zmiana w 1 planie' if n == 1 else f'Zmiany w {n} planach'


def _faculties_done(run):
    """(faculties this pass has data for and did not end blocked, all its faculties)"""
    facs = [f for f in run.get('faculties', []) if isinstance(f, dict)]
    return sum(1 for f in facs if f.get('fresh') and not f.get('blocked')), len(facs)


def run_result_label(run):
    """A pass's title, worded like its colour (run_tone): a green one says what the plans got, a yellow one how much
    of the work got done, only a red one names what went wrong."""
    if run['result'] == 'idle':
        return 'Serwery wyłączone'
    tone = run_tone(run)
    if tone == 'ok':
        return _changes_label(count(run.get('changed')))
    if tone == 'warn':
        done, total = _faculties_done(run)
        return f'Sprawdzono {done} z {total} wydziałów'
    return 'Zablokowany' if run['result'] == 'blocked' else 'Niedokończony'


def _facs(run, keep):
    return ', '.join(f['id'].upper() for f in run.get('faculties', [])
                     if isinstance(f, dict) and isinstance(f.get('id'), str) and keep(f))


def run_explanation(run):
    """One plain sentence under a pass's verdict: what it means for the plans people see."""
    result, n = run['result'], count(run.get('changed'))
    got = ('Sprawdzono wszystkie wydziały, żaden plan się nie zmienił.' if not n else
           'Pobrano nową wersję 1 planu.' if n == 1 else f'Pobrano nowe wersje {n} planów.')
    if result in ('ok', 'changed'):
        return got
    if result == 'degraded':
        where = _facs(run, lambda f: f.get('fresh') and f.get('degraded'))
        return (f"{got} Część stron{' (' + where + ')' if where else ''} nie przeszła kontroli, "
                'więc dla nich zostają poprzednie wersje.')
    if result != 'idle' and run_tone(run) == 'ok':
        # blocked or unfinished somewhere, yet every faculty got this pass's data (another server took over)
        return f'{got} Nie wszystko udało się za pierwszym podejściem, ale każdy wydział ma dane z tego przebiegu.'
    if result == 'incomplete':
        where = _facs(run, lambda f: not f.get('fresh') or f.get('cause') == 'listing')
        return (f"Nie wszystko zostało sprawdzone{' (' + where + ')' if where else ''}. Zostają poprzednie plany, "
                'resztę dokończy następny przebieg.')
    if result == 'blocked':
        where = _facs(run, lambda f: f.get('fresh') and f.get('blocked'))
        return (f"Strona wydziału{' ' + where if where else ''} zablokowała pobieranie. Zostają poprzednie plany, "
                'następny przebieg spróbuje znowu.')
    return 'Żaden serwer projektu nie był włączony, więc nic nie sprawdzono.'


def runner_state(r):
    """What one server did in a pass: '34 min', '34 min, zablokowany', 'nie zaczął na czas'…"""
    if r.get('status') == 'skipped':
        return 'nie zaczął na czas'
    if r.get('status') == 'missing':
        return 'brak raportu'
    took = minutes_label(r['minutes']) if count(r.get('minutes')) or r.get('minutes') == 0 else ''
    blocked_on = [str(f).upper() for f in r.get('blocked_on', []) if isinstance(f, str)]
    degraded_on = [str(f).upper() for f in r.get('degraded_on', []) if isinstance(f, str)]
    cant = r.get('cant') if isinstance(r.get('cant'), dict) else {}
    unlisted = [str(f).upper() for f, c in cant.items() if isinstance(f, str) and c != 'wall']
    if blocked_on:
        extra = f"zablokowany na {', '.join(blocked_on)}"
    elif unlisted:
        extra = f"bez listy grup {', '.join(unlisted)}"
    elif r.get('status') == 'degraded':
        extra = f"odrzucone strony{' na ' + ', '.join(degraded_on) if degraded_on else ''}"
    else:
        extra = {'blocked': 'zablokowany', 'incomplete': 'niedokończony'}.get(r.get('status'))
    return ', '.join(x for x in (took, extra) if x) or 'gotowe'


def runner_share(r):
    """A server's faculties in a pass: those it led, then those it helped another server with: 'WML (pomoc dla
    plebania)'. In an older pass a takeover says whose they were: 'WTC (od oracle)', or 'WTC (ponownie)' when the server
    got back what it let go after a short wait."""
    return ', '.join(label for _, label in share_parts(r))


def _strs(value):
    return [v for v in value if isinstance(v, str)] if isinstance(value, list) else []


def share_parts(r):
    """runner_share's pieces, per faculty: [(faculty, label)]."""
    took = r.get('from') if isinstance(r.get('from'), dict) else {}

    def note(f):
        if not isinstance(took.get(f), str):
            return ''
        return ' (ponownie)' if took[f] == r.get('name') else f' (od {took[f]})'
    own = [f for f in r.get('faculties', []) if isinstance(f, str)]
    helped = r.get('helped') if isinstance(r.get('helped'), dict) else {}
    pooled = {f for f in r.get('via_pool', []) if isinstance(f, str)} if isinstance(r.get('via_pool'), list) else set()
    tor = set(_strs(r.get('via_tor')))

    def via(f):
        return ' przez Tor' if f in pooled and f in tor else ' przez proxy' if f in pooled else ''
    return ([(f, f.upper() + note(f) + via(f)) for f in own]
            + [(f, f'{f.upper()} (pomoc dla {who}{via(f)})') for f, who in helped.items()
               if isinstance(f, str) and isinstance(who, str) and f not in own])


def runner_role(r):
    """'przejęcie' for a server's second-wave share, 'ponowna próba' when it only got its own faculties back."""
    if count(r.get('wave')) < 2:
        return ''
    took = r.get('from') if isinstance(r.get('from'), dict) else {}
    return 'ponowna próba' if took and all(v == r.get('name') for v in took.values()) else 'przejęcie'


def run_servers(run):
    """The servers that took part in a pass, each once, in the order they started."""
    return list(dict.fromkeys(r['name'] for r in run['runners']))


def faculty_notes(f):
    notes = []
    handed = f.get('from') if isinstance(f.get('from'), dict) else None
    if handed and isinstance(handed.get('runner'), str):
        if handed['runner'] == f.get('runner'):
            notes.append('druga próba po blokadzie')
        else:
            notes.append(f"przejęty po blokadzie na {handed['runner']}" if handed.get('why') == 'blocked'
                         else f"przejęty od {handed['runner']}, który go nie skończył")
    helpers = [h for h in f.get('helpers', []) if isinstance(h, str)] if isinstance(f.get('helpers'), list) else []
    if helpers:
        notes.append(f"z pomocą {', '.join(helpers)}")
    cant = f.get('cant') if isinstance(f.get('cant'), dict) else {}
    walled = [r for r, c in cant.items() if isinstance(r, str) and c == 'wall']
    unlisted = [r for r, c in cant.items() if isinstance(r, str) and c != 'wall']
    pooled = [r for r in f.get('via_pool', []) if isinstance(r, str)] if isinstance(f.get('via_pool'), list) else []
    tor = [r for r in pooled if r in _strs(f.get('via_tor'))]
    proxied = [r for r in pooled if r not in tor]
    if proxied:
        # the hunt (docs/EGRESS.md): public proxies that got through the wall the servers' own lines met
        notes.append(f"przez proxy (pula) na {', '.join(proxied)}")
    if tor:
        notes.append(f"przez Tor na {', '.join(tor)}")  # the egress's own Tor ports, Polish exits
    if walled and not f.get('blocked'):
        notes.append(f"blokada dla {', '.join(walled)}")
    if unlisted:
        notes.append(f"bez listy grup na {', '.join(unlisted)}")
    if not f.get('fresh'):
        return notes + ['brak danych z tego przebiegu']
    cause = f.get('cause')
    if f.get('blocked') or cause:
        notes.append(RUN_CAUSES.get(cause) or ('blokada' if f.get('blocked') else str(cause)))
    skipped, checked = count(f.get('skipped')), count(f.get('checked'))
    if skipped:
        # the skips are what flagged it (refresh.py: over 30% of 5+ pages); say how many of how many, once
        notes.append(f'odrzucone strony: {skipped} z {checked}' if f.get('degraded') and checked else
                     f'odrzucone strony: {skipped}')
    elif f.get('degraded'):
        notes.append('lista grup podejrzanie krótka')
    if count(f.get('not_ready')):
        notes.append(f"bez planu na ten semestr: {f['not_ready']}")
    return notes


CHEVRON = ('<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" '
           'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>')


SERVER_TONE = {'done': 'ok', 'degraded': 'warn', 'incomplete': 'warn', 'blocked': 'bad'}
TONE_RANK = ('ok', 'warn', 'bad', 'off')


def run_tone(run):
    """A pass's colour (the strip, its row, the latest card), by what the plans got out of it."""
    if run['result'] == 'idle':
        return 'off'
    if run['result'] in ('ok', 'changed', 'degraded'):
        return 'ok'
    facs = [f for f in run.get('faculties', []) if isinstance(f, dict)]
    done = sum(1 for f in facs if f.get('fresh') and not f.get('blocked'))
    if facs and done == len(facs):
        return 'ok'
    return 'warn' if facs and 2 * done >= len(facs) else 'bad'


def _fac_node(f):
    """A faculty in the graph: its tone and one short tag."""
    if not f.get('fresh'):
        return 'off', 'bez danych'
    if f.get('blocked'):
        return 'bad', 'blokada'
    if f.get('degraded'):
        return 'warn', 'odrzucone'
    pooled = _strs(f.get('via_pool'))
    if pooled and set(pooled) <= set(_strs(f.get('via_tor'))):
        return 'ok', 'tor'
    return 'ok', 'proxy' if pooled else ''


def _status_graph(run, e, small=False):
    """Who crawled what, as a graph: the servers on the left, the faculties on the right, a line per share (solid: led,
    dashed: helped, blue: through the proxy pool, red dots: the faculty's wall stopped that server). Pure HTML and SVG:
    both columns are grids of 22 px half-rows, so the SVG between them knows every node's height without measuring."""
    runners = [r for r in run['runners']]
    names = run_servers(run)
    offline = [n for n in run.get('offline', []) if isinstance(n, str) and n not in names]
    facs = [f for f in run.get('faculties', []) if isinstance(f, dict) and isinstance(f.get('id'), str)]
    ids = [f['id'] for f in facs]
    for r in runners:  # a share the faculty list does not name (an older record) still gets its node
        ids += [f for f, _ in share_parts(r) if f not in ids]
    lead = {f['id']: f.get('runner') for f in facs}
    order = {n: i for i, n in enumerate(names)}
    # each server's own faculties next to it: fewer crossing lines
    ids.sort(key=lambda f: (order.get(lead.get(f), len(names)), f))
    by_id = {f['id']: f for f in facs}
    nodes = names + offline
    # a server's name and state need two rows (its state wraps); a faculty one
    rows = max(len(ids), 2 * len(nodes), 1)

    def spread(items):
        """Each item's centre, in half-rows, spread evenly over `rows` (item j spans rows a..b: centre a + b)."""
        k = len(items)
        return {x: round(j * rows / k) + round((j + 1) * rows / k) for j, x in enumerate(items)}

    def column(centres, render):
        out, at = [], 0
        for x, c in centres.items():  # a node spans two half-rows around its centre; spacers fill the gaps
            out.append('<span class="gsp" aria-hidden="true"></span>' * (c - 1 - at))
            out.append(render(x))
            at = c + 1
        # down to the last half-row, so both columns are exactly as tall as the SVG's viewBox
        return ''.join(out) + '<span class="gsp" aria-hidden="true"></span>' * (2 * rows - at)
    centre, fy = spread(nodes), spread(ids)

    def server(n):
        mine = [r for r in runners if r['name'] == n]
        if not mine:
            return (f'<span class="gn srvn off"><span class="gname">{e(n)}<span class="dot off" aria-hidden="true">'
                    '</span></span><span class="gstate">wyłączony</span></span>')
        tone = max((SERVER_TONE.get(r.get('status'), 'off') for r in mine), key=TONE_RANK.index)
        said = ' · '.join((f'{runner_role(r)}: ' if runner_role(r) else '') + runner_state(r) for r in mine)
        return (f'<span class="gn srvn"><span class="gname">{e(n)}<span class="dot {tone}" aria-hidden="true">'
                f'</span></span><span class="gstate">{e(said)}</span></span>')

    def faculty(f):
        tone, tag = _fac_node(by_id.get(f, {'fresh': True}))
        notes = ' · '.join(faculty_notes(by_id[f])) if f in by_id else ''
        hint = f' title="{e(notes)}"' if notes else ''
        return (f'<span class="gn facn"{hint}>'
                f'<span class="dot {tone}" aria-hidden="true"></span><span class="gname">{e(f.upper())}</span>'
                + (f'<span class="gtag {e(tag)}">{e(tag)}</span>' if tag else '') + '</span>')
    left, right = column(centre, server), column(fy, faculty)

    edges, drawn = [], set()

    def edge(name, f, cls, title):
        y0, y1 = centre[name], fy[f]
        edges.append(f'<path class="{cls}" d="M0 {y0} C50 {y0} 50 {y1} 100 {y1}">'
                     f'<title>{e(title)}</title></path>')
    for r in runners:
        name = r['name']
        own = [f for f in r.get('faculties', []) if isinstance(f, str)]
        pooled = set(_strs(r.get('via_pool')))
        tor = set(_strs(r.get('via_tor'))) & pooled
        walled = {f for f in r.get('blocked_on', []) if isinstance(f, str)}
        cant = r.get('cant') if isinstance(r.get('cant'), dict) else {}
        walled |= {f for f, c in cant.items() if isinstance(f, str) and c == 'wall'}
        for f, label in share_parts(r):
            if f not in fy or (name, f) in drawn:
                continue
            drawn.add((name, f))
            cls = (('led' if f in own else 'help') + (' tor' if f in tor else ' proxy' if f in pooled else '')
                   + (' wall' if f in walled else ''))
            edge(name, f, cls, f'{name}: {label}' + (' · zablokowany' if f in walled else ''))
        for f in sorted(walled):
            if f in fy and (name, f) not in drawn:
                drawn.add((name, f))
                edge(name, f, 'wall', f'{name}: {f.upper()} – blokada')
    summary = '; '.join(f"{r['name']}: {runner_share(r) or '–'}" for r in runners) or 'brak serwerów'
    return (f'<div class="graph{" sm" if small else ""}" role="img" aria-label="Kto co sprawdził. {e(summary)}">'
            f'<div class="gcol gleft">{left}</div>'
            f'<div class="gmid"><svg viewBox="0 0 100 {2 * rows}" preserveAspectRatio="none" aria-hidden="true">'
            + ''.join(edges) + '</svg></div>'
            f'<div class="gcol gright">{right}</div></div>')


GRAPH_LEGEND = ('<ul class="legendrow glegend" aria-hidden="true"><li><svg class="ek" viewBox="0 0 20 4"><path class="led" '
                'd="M0 2H20"/></svg>prowadził</li><li><svg class="ek" viewBox="0 0 20 4"><path class="help" d="M0 2H20"/>'
                '</svg>pomagał</li><li><svg class="ek" viewBox="0 0 20 4"><path class="led proxy" d="M0 2H20"/></svg>'
                'przez proxy</li><li><svg class="ek" viewBox="0 0 20 4"><path class="led tor" d="M0 2H20"/></svg>przez Tor'
                '</li><li><svg class="ek" viewBox="0 0 20 4"><path class="wall" d="M0 2H20"/></svg>blokada'
                '</li></ul>')


def _status_servers(run, e):
    """The servers of a pass as chips: those that crawled, then those that were off (struck through)."""
    chips = [f'<span class="srv">{e(name)}</span>' for name in run_servers(run)]
    chips += [f'<span class="srv off">{e(n)}<span class="vh"> (wyłączony)</span></span>'
              for n in run.get('offline', []) if isinstance(n, str)]
    return ''.join(chips)


def _status_parts(run, e):
    rows = []
    for r in run['runners']:
        role = runner_role(r)
        rows.append(f'<li><span class="pname">{e(r["name"])}'
                    + (f'<span class="prole">{e(role)}</span>' if role else '') + '</span>'
                    f'<span class="pfacs">{e(runner_share(r)) or "–"}</span>'
                    f'<span class="pstate">{e(runner_state(r))}</span></li>')
    for n in run.get('offline', []):
        if isinstance(n, str):
            rows.append(f'<li class="off"><span class="pname">{e(n)}</span><span class="pfacs">–</span>'
                        '<span class="pstate">wyłączony</span></li>')
    return '<ul class="parts" aria-label="Serwery">' + ''.join(rows) + '</ul>'


def _status_faculties(run, e):
    rows = []
    for f in run.get('faculties', []):
        if not isinstance(f, dict) or not isinstance(f.get('id'), str):
            continue
        nums = (f"sprawdzono {count(f.get('checked'))} · zmieniono {count(f.get('changed'))}"
                if f.get('fresh') else '')
        notes = ' · '.join(faculty_notes(f))
        rows.append(f'<li><span class="fcode">{e(f["id"].upper())}</span>'
                    f'<span class="fsrv">{e(str(f.get("runner") or ""))}</span>'
                    f'<span class="fnum">{e(nums)}</span>'
                    + (f'<span class="fnote">{e(notes)}</span>' if notes else '') + '</li>')
    return '<ul class="facs" aria-label="Wydziały">' + ''.join(rows) + '</ul>' if rows else ''


def _status_section(title, body):
    """A titled block of an opened pass: the servers and the faculties read as two lists, not one long one."""
    return f'<h3 class="sub">{title}</h3>{body}' if body else ''


def _status_link(run, e):
    number = count(run.get('number')) or run['id']
    url = run.get('url') if isinstance(run.get('url'), str) and run['url'].startswith('https://') else ''
    bits = [run_event(run),
            f'trwał {minutes_label(run_minutes(run))}' if run_minutes(run) is not None else '']
    if count(run.get('attempt')) > 1:
        bits.append(f"próba {run['attempt']}")
    link = f'<a href="{e(url)}">Przebieg #{number} na GitHubie</a>' if url else f'Przebieg #{number}'
    return f'<p class="runlink">{link}' + ''.join(f' · {e(b)}' for b in bits if b) + '</p>'


def render_status_runs(runs):
    """The page's two blocks: the latest pass in a card, then every pass as an expandable row."""
    e = lambda v: html.escape(str(v), quote=True)  # noqa: E731
    if not runs:
        latest = ('<section class="latest empty" aria-label="Ostatni przebieg"><p class="verdict">Brak zapisanych '
                  'przebiegów</p><p class="lead2">Historia pojawi się tu po pierwszym przebiegu odświeżania.</p></section>')
        return latest, ''
    last = runs[0]
    minutes = run_minutes(last)
    took = '–' if minutes is None else '&lt;1 min' if minutes == 0 else f'{count_up(minutes)} min'
    stats = [('Sprawdzone plany', count_up(last.get('checked'))), ('Zmienione plany', count_up(last.get('changed'))),
             ('Czas', took)]
    # a hover title for the pointer, the same words for a screen reader; the label says which end is newest
    strip = ''.join(f'<li class="{run_tone(r)}" title="{e(run_when(r["planned"]))}: {e(run_result_label(r))}">'
                    f'<span class="vh">{e(run_when(r["planned"]))}: {e(run_result_label(r))}</span></li>'
                    for r in reversed(runs))
    # two parts: the verdict, its numbers and the strip of the last passes, then who crawled what (on a phone the strip
    # is read before the tall graph)
    latest = (
        '<section class="latest" aria-labelledby="latestTitle"><div class="lsum">'
        f'<p class="lstatus"><span class="dot {run_tone(last)}" aria-hidden="true"></span>'
        f'Ostatni przebieg · {e(run_when(last["planned"]))}</p>'
        f'<h2 class="verdict" id="latestTitle">{e(run_result_label(last))}</h2>'
        f'<p class="lead2">{e(run_explanation(last))}</p>'
        '<dl class="stats">' + ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in stats) + '</dl>'
        + f'<div class="striprow"><span class="striplabel">{e(latest_label(len(runs)))}'
        + (', najnowszy z prawej' if len(runs) > 1 else '') + '</span>'
        f'<ol class="strip" aria-label="Wyniki od najstarszego">{strip}</ol></div>'
        '</div><div class="lmap">'
        '<h3 class="sub">Kto co sprawdził</h3>' + _status_graph(last, e) + GRAPH_LEGEND
        + '<details class="tview"><summary>Szczegóły</summary>'
        + _status_section('Serwery', _status_parts(last, e)) + _status_section('Wydziały', _status_faculties(last, e))
        + '</details>'
        + '</div></section>')
    rows = []
    for run in runs:
        tone = run_tone(run)
        rows.append(
            '<li class="run"><details><summary>'
            f'<span class="dot {tone}" aria-hidden="true"></span>'
            f'<span class="rwhen">{e(run_when(run["planned"]))}</span>'
            f'<span class="rres">{e(run_result_label(run))}</span>{CHEVRON}'
            f'<span class="rsrv">{_status_servers(run, e)}</span>'
            '</summary><div class="more">'
            f'<p class="why">{e(run_explanation(run))}</p>'
            + _status_graph(run, e, small=True)
            + _status_section('Wydziały', _status_faculties(run, e))
            + '<details class="tview"><summary>Serwery w szczegółach</summary>'
            + _status_section('Serwery', _status_parts(run, e)) + '</details>'
            + _status_link(run, e)
            + '</div></details></li>')
    return latest, '<ol class="runs">' + ''.join(rows) + '</ol>'


# How long ago a published plan was last confirmed, as the ordinal steps of the /stan/ freshness bars (hours; None:
# older). A plan never confirmed this semester is one of two buckets: the crawler found that the faculty still shows
# another semester for the group (no plan of this one to confirm), or it has nothing on record at all.
FRESH_BUCKETS = (('fr1', 'do 6 h', 6), ('fr2', '6–24 h', 24), ('fr3', '1–3 dni', 72), ('fr4', 'dawniej', None))
FRESH_NOPLAN = ('frx', 'wydział nie ma planu')
FRESH_NONE = ('frn', 'bez potwierdzenia')
CHANGE_DAYS = 14
LIST_LEN = 5


def _local(moment):
    tz = _tz()
    return moment.astimezone(tz) if tz else moment.astimezone(dt.timezone.utc)


def _day_label(day):
    return f'{day.day} {MONTHS_SHORT[day.month - 1]}'


def _ago(moment, ref):
    """'5 h', '3 dni', '<1 h' between a stamp and the page's reference moment."""
    hours = max(0.0, (ref - moment).total_seconds() / 3600)
    if hours < 1:
        return '<1 h'
    if hours < 48:
        return f'{round(hours)} h'
    days = round(hours / 24)
    return f"{days} {plural(days, 'dzień', 'dni', 'dni')}"


def plan_stats(current, refreshed, runs):
    """What /stan/ tells about the published plans, as of the end of the last pass (or the newest check when no pass
    is on record): how long ago each faculty's plans were confirmed, when plans last changed, and the extremes.
    None when nothing was ever checked. Every age is against that moment, not the build's clock, so a page rebuilt
    later without a new pass says the same."""
    stamps, noplan = {}, {}
    for g in sorted(current):
        entry = refreshed.get(g) if isinstance(refreshed.get(g), dict) else {}
        if isinstance(entry.get('gone'), dict):
            continue  # the faculty took the page down: no check can make it fresh again
        stamps[g] = (utc_moment(entry.get('checked')) if entry.get('checked') else None,
                     utc_moment(entry.get('changed')) if entry.get('changed') else None)
        mark, term = entry.get('not_ready'), getattr(current[g], 'term_id', None)
        if isinstance(mark, dict) and (term is None or mark.get('term') == term):
            # tools/refresh: the page still shows another semester, as of the last ask
            noplan[g] = utc_moment(mark['at']) if isinstance(mark.get('at'), str) else None
    ref = utc_moment(runs[0]['ended']) if runs and runs[0].get('ended') else None
    ref = ref or max((c for c, _ in stamps.values() if c), default=None)
    if ref is None or not stamps:
        return None
    faculties, asked = {}, {}
    for g, (checked, _) in stamps.items():
        row = faculties.setdefault(faculty_of(g), {k: 0 for k, _, _ in FRESH_BUCKETS}
                                   | {FRESH_NOPLAN[0]: 0, FRESH_NONE[0]: 0})
        if checked is None:
            row[(FRESH_NOPLAN if g in noplan else FRESH_NONE)[0]] += 1
            if noplan.get(g) and noplan[g] <= ref and (ref - noplan[g]).total_seconds() <= FRESH_BUCKETS[0][2] * 3600:
                asked[faculty_of(g)] = asked.get(faculty_of(g), 0) + 1  # asked lately: a check like any other
            continue
        hours = (ref - checked).total_seconds() / 3600
        row[next(k for k, _, limit in FRESH_BUCKETS if limit is None or hours <= limit)] += 1
    order = [code for code, _ in FACULTIES if code in faculties] + (['OTHER'] if 'OTHER' in faculties else [])
    last_day = _local(ref).date()
    days = [last_day - dt.timedelta(days=i) for i in range(CHANGE_DAYS - 1, -1, -1)]
    per_day = dict.fromkeys(days, 0)
    for _, changed in stamps.values():
        if changed is not None and _local(changed).date() in per_day:
            per_day[_local(changed).date()] += 1
    dated = [(c, g) for g, (_, c) in stamps.items() if c is not None]
    confirmed = sorted((c, g) for g, (c, _) in stamps.items() if c is not None)
    week = ref - dt.timedelta(days=7)
    return {
        'ref': ref, 'total': len(stamps),
        'fresh': sum(row['fr1'] for row in faculties.values()) + sum(asked.values()),
        'asked': asked,  # per faculty, the no-plan pages asked in the last 6 h (they count as checked)
        'week': sum(1 for c, _ in dated if c >= week),
        'faculties': [(code, faculties[code]) for code in order],
        'days': [(day, per_day[day]) for day in days],
        'recent': sorted(dated, reverse=True)[:LIST_LEN],
        'quiet': sorted(dated)[:LIST_LEN],
        'never_changed': sum(1 for _, c in stamps.values() if c is None),
        # only what is a day or more behind is worth naming; the bars already show the rest
        'stale': [(c, g) for c, g in confirmed if (ref - c).total_seconds() >= 86400][:LIST_LEN],
    }


def _bar_rects(parts, total):
    """A 100-wide stacked bar: one rect per non-empty part, with a surface-coloured gap line between neighbours."""
    rects, gaps, x = [], [], 0.0
    for cls, label, n in parts:
        if not n:
            continue
        w = 100 * n / total
        rects.append(f'<rect class="{cls}" x="{x:.2f}" y="0" width="{w:.2f}" height="10"><title>{label}</title></rect>')
        if x > 0:
            gaps.append(f'<line class="gap" x1="{x:.2f}" x2="{x:.2f}" y1="0" y2="10"/>')
        x += w
    return ''.join(rects + gaps)


def _swatch(cls):
    return f'<svg class="sw" viewBox="0 0 10 10" aria-hidden="true"><rect class="{cls}" width="10" height="10" rx="3"/></svg>'


def _group_list(items, e, what):
    rows = ''.join(f'<li><a href="../{e(g)}/">{e(g)}</a><span>{e(what(c))}</span></li>' for c, g in items)
    return f'<ol class="glist">{rows}</ol>'


COVERAGE_DAYS = 14


def _coverage_chart(stats, coverage, e):
    """"Sprawdzone w ostatnich 6 h" over the last COVERAGE_DAYS: a line over 0–100 %, the last point the tile's own."""
    ref = stats['ref']
    since = ref - dt.timedelta(days=COVERAGE_DAYS)
    points = {utc_moment(t): (fresh, total) for t, fresh, total in coverage}
    points = {t: v for t, v in points.items() if since <= t < ref - dt.timedelta(minutes=5)}
    points[ref] = (stats['fresh'], stats['total'])
    series = sorted(points.items())
    if len(series) < 2:
        return ('<h3 class="sub">Pokrycie w czasie</h3><p class="quietnote">Wykres pojawi się po kolejnych '
                'przebiegach.</p>')
    t0, span = series[0][0], max((ref - series[0][0]).total_seconds(), 1)
    xy = [(100 * (t - t0).total_seconds() / span, 100 - 100 * f / n, t, f, n) for t, (f, n) in series]
    line = ' '.join(f'{x:.2f},{y:.2f}' for x, y, *_ in xy)
    hits = []
    for i, (x, _, t, f, n) in enumerate(xy):
        a = (xy[i - 1][0] + x) / 2 if i else 0
        b = (x + xy[i + 1][0]) / 2 if i + 1 < len(xy) else 100
        hits.append(f'<rect class="hit" x="{a:.2f}" y="0" width="{max(b - a, 0.2):.2f}" height="100">'
                    f'<title>{e(run_when(t.isoformat()))}: {round(100 * f / n)}% ({f} z {n})</title></rect>')
    low = min(xy, key=lambda p: p[3] / p[4])
    label = (f'Plany sprawdzone w ostatnich 6 h, od {_day_label(_local(t0).date())} do {_day_label(_local(ref).date())}: '
             f'teraz {round(100 * stats["fresh"] / stats["total"])}%, najmniej {round(100 * low[3] / low[4])}% '
             f'({run_when(low[2].isoformat())}).')
    table = ('<details class="tview"><summary>Liczby w tabeli</summary><table><thead><tr><th>Przebieg</th>'
             '<th>Sprawdzone</th><th>Udział</th></tr></thead><tbody>'
             + ''.join(f'<tr><th scope="row">{e(run_when(t.isoformat()))}</th><td>{f} z {n}</td>'
                       f'<td>{round(100 * f / n)}%</td></tr>' for _, _, t, f, n in reversed(xy))
             + '</tbody></table></details>')
    return ('<h3 class="sub">Pokrycie w czasie</h3>'
            '<p class="axisnote">Jaka część planów była sprawdzona w ostatnich 6 h, po każdym przebiegu.</p>'
            '<div class="cov"><div class="covy" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>'
            f'<svg class="covc" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="{e(label)}">'
            '<line class="grid" x1="0" x2="100" y1="0.5" y2="0.5"/><line class="grid" x1="0" x2="100" y1="50" y2="50"/>'
            f'<polygon class="area" points="0,100 {line} 100,100"/><polyline class="line" points="{line}"/>'
            + ''.join(hits) + '</svg>'
            f'<div class="haxis cova"><span>{_day_label(_local(t0).date())}</span><span>{_day_label(_local(ref).date())}</span></div>'
            '</div>' + table)


def render_plan_stats(stats, coverage=()):
    """The /stan/ cards about the published plans (see plan_stats); '' without any."""
    if not stats:
        return ''
    e = lambda v: html.escape(str(v), quote=True)  # noqa: E731
    ref, total = stats['ref'], stats['total']
    names = dict(FACULTIES)
    share = round(100 * stats['fresh'] / total)
    tiles = [('Wszystkie plany', count_up(total)), ('Sprawdzone w ostatnich 6 h', f"{count_up(stats['fresh'])} <small>{count_up(share)}%</small>"),
             ('Zmienione w ostatnich 7 dniach', count_up(stats['week']))]
    buckets = [(k, label) for k, label, _ in FRESH_BUCKETS] + [FRESH_NOPLAN, FRESH_NONE]
    legend = ''.join(f'<li>{_swatch(k)}{e(label)}</li>' for k, label in buckets)
    rows, table = [], []
    for code, row in stats['faculties']:
        n = sum(row.values())
        name = names.get(code, 'Inne')
        parts = [(k, f'{code}: {row[k]} z {n} – {label}', row[k]) for k, label in buckets]
        said = ', '.join(f'{label}: {row[k]}' for k, label in buckets if row[k])
        rows.append(f'<li><abbr class="fcode" title="{e(name)}">{e(code if code != "OTHER" else "inne")}</abbr>'
                    f'<svg class="fbar" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" '
                    f'aria-label="{e(code)}: {e(said)}">{_bar_rects(parts, n)}</svg>'
                    f'<span class="fval">{row["fr1"] + stats["asked"].get(code, 0)} z {n}</span></li>')
        table.append(f'<tr><th scope="row">{e(code)}</th>' + ''.join(f'<td>{row[k]}</td>' for k, _ in buckets) + '</tr>')
    fresh_table = ('<details class="tview"><summary>Liczby w tabeli</summary><table><thead><tr><th>Wydział</th>'
                   + ''.join(f'<th>{e(label)}</th>' for _, label in buckets) + '</tr></thead><tbody>'
                   + ''.join(table) + '</tbody></table></details>')
    stale = (_group_list(stats['stale'], e, lambda c: f'{run_when(c.isoformat())} · {_ago(c, ref)} temu')
             if stats['stale'] else '<p class="quietnote">Każdy potwierdzony plan sprawdzono w ostatniej dobie.</p>')

    days = stats['days']
    top = max((n for _, n in days), default=0) or 1
    slot = 100 / len(days)
    bars = []
    for i, (day, n) in enumerate(days):
        h = max(1.5, 100 * n / top) if n else 1.5  # an empty day keeps a stub on the baseline
        cls = 'hbar' if n else 'hbar zero'
        word = plural(n, 'plan', 'plany', 'planów')
        bars.append(f'<rect class="{cls}" x="{i * slot + slot * 0.15:.2f}" y="{100 - h:.2f}" width="{slot * 0.7:.2f}" '
                    f'height="{h:.2f}"><title>{_day_label(day)}: {n} {word}</title></rect>')
    peak_day, peak = max(days, key=lambda d: (d[1], d[0]))
    hist_label = (f'Dzień ostatniej zmiany planu, {CHANGE_DAYS} dni do {_day_label(days[-1][0])}. '
                  f'Najwięcej: {_day_label(peak_day)}, {peak} {plural(peak, "plan", "plany", "planów")}.')
    day_table = ('<details class="tview"><summary>Liczby w tabeli</summary><table><thead><tr><th>Dzień</th>'
                 '<th>Plany</th></tr></thead><tbody>'
                 + ''.join(f'<tr><th scope="row">{_day_label(d)}</th><td>{n}</td></tr>' for d, n in reversed(days))
                 + '</tbody></table></details>')
    recent = _group_list(stats['recent'], e, lambda c: f'{run_when(c.isoformat())}')
    quiet = _group_list(stats['quiet'], e, lambda c: f'od {_day_label(_local(c).date())} · {_ago(c, ref)}')
    never = stats['never_changed']
    never_note = (f'<p class="quietnote">Bez żadnej zmiany, odkąd serwis je śledzi: {never} '
                  f'{plural(never, "plan", "plany", "planów")}.</p>' if never else '')
    return (
        '<section class="stack" aria-labelledby="plansTitle">'
        '<h2 class="sect" id="plansTitle">Plany na stronie</h2>'
        f'<p class="asof">Stan na koniec ostatniego przebiegu: {e(run_when(ref.isoformat()))}.</p>'
        '<div class="card">'
        '<dl class="stats">' + ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in tiles) + '</dl>'
        + _coverage_chart(stats, coverage, e) +
        '<h3 class="sub">Kiedy plany sprawdzono ostatnio</h3>'
        f'<ul class="legendrow" aria-hidden="true">{legend}</ul>'
        f'<ul class="fresh">{"".join(rows)}</ul>'
        '<p class="axisnote">Liczba po prawej: plany sprawdzone w ostatnich 6 h, z wszystkich planów wydziału.</p>'
        + fresh_table +
        '<h3 class="sub">Najdawniej sprawdzone</h3>' + stale +
        '</div><div class="card">'
        '<h3 class="sub first">Dzień ostatniej zmiany planu</h3>'
        f'<p class="axisnote">Ile planów zmieniło się po raz ostatni danego dnia. Najwięcej: {_day_label(peak_day)}, '
        f'{peak} {plural(peak, "plan", "plany", "planów")}.</p>'
        f'<svg class="hist" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="{e(hist_label)}">'
        + ''.join(bars) + '</svg>'
        f'<div class="haxis"><span>{_day_label(days[0][0])}</span><span>{_day_label(days[-1][0])}</span></div>'
        + day_table +
        '<div class="two">'
        f'<div><h3 class="sub">Ostatnio zmienione</h3>{recent}</div>'
        f'<div><h3 class="sub">Najdłużej bez zmian</h3>{quiet}{never_note}</div>'
        '</div></div></section>')


def count_up(n):
    """A number that counts up from 0 as the page arrives (stan.html's .cu: a registered integer property shown through
    a CSS counter, no script). The digits themselves stay in the text for screen readers and copying, and are what a
    browser without @property shows."""
    n = count(n)
    return f'<span class="vh">{n}</span><span class="cu" data-n="{n}" aria-hidden="true"></span>'


def count_up_rules(page):
    """One rule per number the page counts up to: the target can only come from the stylesheet (CSP: no style
    attributes), so each value gets its own selector."""
    values = sorted({int(v) for v in re.findall(r'class="cu" data-n="(\d+)"', page)})
    return ''.join(f'.cu[data-n="{v}"]{{--to:{v}}}' for v in values)


def latest_label(n):
    return 'Ostatni przebieg' if n == 1 else f"Ostatnie {n} {plural(n, '', 'przebiegi', 'przebiegów')}"


def crawl_skipped(refreshed, current):
    """The groups the crawler kept on an older calendar (tools/refresh marks them in refresh-state.json): a new one it
    refused, or a page the faculty took down. In the shape overlay() reports, for render_skipped."""
    out = []
    for group, entry in sorted(refreshed.items()):
        if not isinstance(entry, dict):
            continue
        term = getattr(current.get(group), 'term_id', None)
        for mark, why in (('rejected', None), ('gone', 'wydział już nie publikuje tej grupy (strona zwraca 404)')):
            m = entry.get(mark)
            if not isinstance(m, dict):
                continue
            if group in current and m.get('term') not in (None, term):
                continue  # a mark from another term than the one published
            if group not in current and mark == 'gone':
                continue  # never published: nothing kept, nothing to tell
            out.append({'group': group, 'term': str(m.get('term') or term or ''),
                        'why': why or str(m.get('why') or ''), 'kept': group in current})
    return out


def render_skipped(skipped):
    """The refreshed calendars the build left out (overlay), so a bad file shows instead of silently going stale."""
    if not skipped:
        return ''
    e = html.escape
    rows = ''
    for s in skipped:
        name = f'<a href="../{e(s["group"])}/">{e(s["group"])}</a>' if s['kept'] else e(s['group'])
        fate = 'zostaje poprzednia wersja' if s['kept'] else 'grupa bez planu'
        rows += f'<li>{name}<span>{e(s["term"])}: {e(s["why"][:200])} · {fate}</span></li>'
    return ('<div class="card skipped"><h3 class="sub first">Pominięte kalendarze</h3><p class="quietnote">Odświeżony '
            'plan nie przeszedł sprawdzenia albo wydział zdjął stronę grupy, więc nowej wersji nie opublikowano.</p>'
            f'<ol class="glist stacked">{rows}</ol></div>')


def render_status(template, runs, site_url='', assets=None, current=None, refreshed=None, coverage=(), skipped=()):
    # like the privacy notice: no script at all, the theme follows the system through CSS; rows open with <details>
    latest, rows = render_status_runs(runs)
    template = template.replace('@@PLANS@@', render_plan_stats(plan_stats(current or {}, refreshed or {}, runs), coverage)
                                + render_skipped(skipped))
    page = template.replace('@@SEO@@', seo_head(site_url, f'{STATUS_DIR}/', STATUS_TITLE, STATUS_DESCRIPTION))
    page = page.replace('@@TITLE@@', html.escape(STATUS_TITLE)).replace('@@DESCRIPTION@@', html.escape(STATUS_DESCRIPTION, quote=True))
    # the data branch's README.md is written together with the first pass on record; before that, the runs list
    history = f'{REPO_URL}/blob/data/README.md' if runs else f'{REPO_URL}/actions/workflows/refresh.yml'
    page = page.replace('@@LATEST@@', latest).replace('@@RUNS@@', rows).replace('@@HISTORY_URL@@', history)
    page = page.replace('/*@@COUNTERS@@*/', count_up_rules(page))
    return finish(page.replace('@@THEME_HEAD@@' + chr(10), ''), connect=False, assets=assets, asset_prefix='../')


def robots_txt(base_path, noindex, site_url=''):
    if noindex:  # the dev preview: keep it out of search engines altogether
        return 'User-agent: *\nDisallow: /\n'
    base = base_path.rstrip('/')
    # Crawlers read robots.txt only at the root of a host, so under a base path this file speaks for the site only
    # once it has its own domain; the sitemap line is harmless until then (submit it in Search Console meanwhile).
    return (f'# PlanWAT: nieoficjalne plany zajęć WAT\nUser-agent: *\nAllow: {base}/\n'
            f'Disallow: {base}/{DATA_DIR}/\nDisallow: {base}/dev/\n'
            + (f'\nSitemap: {site_url}/sitemap.xml\n' if site_url else ''))


# ---------------------------------------------------------------- search engines

def faculty_name(group, declared=''):
    """The faculty a group belongs to, by its code, else by its calendar ('Cybernetyki' -> 'Wydział Cybernetyki')."""
    names = dict(FACULTIES)
    if faculty_of(group) in names:
        return names[faculty_of(group)]
    return f'Wydział {declared}' if declared else ''


def _json_ld(data):
    # inside <script>, "</" would end the block early: escape "<" the way JSON allows
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')


def seo_head(site_url, rel, title, description, ld=()):
    """Social cards, the canonical URL and JSON-LD for the page at <site_url>/<rel>.

    Without a site URL (local and Docker builds) the absolute parts are left out: a relative canonical or
    og:url would be wrong for any copy of the site served from somewhere else."""
    e = lambda v: html.escape(v, quote=True)  # noqa: E731
    tags = [
        f'<meta property="og:site_name" content="{SITE_NAME}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:locale" content="pl_PL">',
        f'<meta property="og:title" content="{e(title)}">',
        f'<meta property="og:description" content="{e(description)}">',
        '<meta name="twitter:card" content="summary">',
    ]
    if site_url:
        url = f'{site_url}/{rel}'
        tags[:0] = [f'<link rel="canonical" href="{e(url)}">']
        tags += [f'<meta property="og:url" content="{e(url)}">',
                 f'<meta property="og:image" content="{e(site_url)}/{OG_IMAGE}">',
                 '<meta property="og:image:width" content="512">',
                 '<meta property="og:image:height" content="512">',
                 f'<meta property="og:image:alt" content="Logo {SITE_NAME}">']
    tags += [f'<script type="application/ld+json">{_json_ld(obj)}</script>' for obj in ld]
    return '\n'.join(tags)


def index_seo(current):
    groups = len(current)
    facs = len({faculty_of(g) for g in current} - {'OTHER'})
    title = f'Plan zajęć WAT – plan Twojej grupy na telefonie | {SITE_NAME}'
    description = (f'Plan zajęć WAT dla {groups} {"grupy" if groups == 1 else "grup"} z {facs} '
                   f'{"wydziału" if facs == 1 else "wydziałów"} Wojskowej Akademii Technicznej: zajęcia na dziś '
                   'i na cały tydzień, sale, wolne sale, mapa kampusu i eksport do kalendarza. Za darmo, bez logowania.')
    return title, description


def group_seo(term):
    m = term.meta
    fac = faculty_name(m['group'], m['faculty'])
    title = f'Plan zajęć {m["group"]} – ' + (f'{fac}, WAT' if fac else 'WAT') + f' | {SITE_NAME}'
    description = (f'Plan zajęć grupy {m["group"]} (' + (f'{fac} WAT' if fac else 'WAT') + ')'
                   + (f', {m["term"]}' if m['term'] else '')
                   + ': zajęcia na dziś i na cały tydzień, sale, godziny, wolne sale i eksport do kalendarza.')
    return title, description


def _lastmod(term, refreshed):
    """When a group's plan last changed: the refresh's record, else the calendar's own X-PLAN-GENERATED."""
    stamp = str((refreshed or {}).get('changed') or (refreshed or {}).get('checked') or '')
    if re.match(r'\d{4}-\d{2}-\d{2}', stamp):
        return stamp[:10]
    return term.meta['generated'].isoformat() if term.meta['generated'] else None


def sitemap_xml(site_url, current, refreshed):
    """Every page a search engine should index: the front page, the map, the privacy notice and each group."""
    e = lambda v: html.escape(v, quote=False)  # noqa: E731
    stamps = {g: _lastmod(t, refreshed.get(g)) for g, t in current.items()}
    newest = max((d for d in stamps.values() if d), default=None)
    entries = [('', newest), (f'{MAP_DIR}/', None), (f'{PRIVACY_DIR}/', None)]
    entries += [(f'{g}/', stamps[g]) for g in sorted(current)]
    rows = []
    for rel, lastmod in entries:
        row = f'  <url><loc>{e(site_url)}/{e(rel)}</loc>'
        rows.append(row + (f'<lastmod>{lastmod}</lastmod>' if lastmod else '') + '</url>')
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(rows) + '\n</urlset>\n')


def security_txt(today):
    # RFC 9116: Expires must be less than a year away; the site is rebuilt daily, so 180 days stays fresh
    expires = dt.datetime.combine(today + dt.timedelta(days=180), dt.time(), dt.timezone.utc)
    return (f'Contact: {REPO_URL}/security/advisories/new\n'
            f'Expires: {expires.strftime("%Y-%m-%dT%H:%M:%SZ")}\n'
            'Preferred-Languages: pl, en\n'
            f'Policy: {REPO_URL}/blob/master/SECURITY.md\n')


def render_404(template, base_path, assets=None):
    # served at any depth, so its font is named from the site root
    base = html.escape(base_path.rstrip('/'), quote=True)
    page = template.replace('@@BASE@@', base).replace('@@BASE_JSON@@', _json_ld(base_path.rstrip('/')))
    return finish(page, connect=True, assets=assets, asset_prefix=base + '/')


# one colour per faculty, taken from the hand-drawn chart this file replaced, so a bar keeps its colour as counts move
COVERAGE_COLORS = {
    'WML': '#0aa5aa', 'WCY': '#ff9f0a', 'WEL': '#b565a7', 'WLO': '#a2845e',
    'WIM': '#68ab40', 'WTC': '#3a6ea5', 'IOE': '#f07a64', 'WIG': '#e5484d',
}


def render_coverage(current):
    """Draw the faculty coverage chart that README.md shows from the deployed site.

    README.md embeds site/pokrycie-wydzialow.svg, so the bars follow every refresh without a hand
    edit; inside the build the file counts as another page asset and joins the worker's version, and
    with no clock in it a quiet rebuild leaves that version (and everyone's offline copy) alone."""
    order = {code: i for i, (code, _) in enumerate(FACULTIES)}
    counts = {}
    for group in current:
        code = faculty_of(group)
        counts[code] = counts.get(code, 0) + 1
    rows = sorted(counts.items(), key=lambda row: (-row[1], order.get(row[0], len(order))))
    total = sum(counts.values())
    top = rows[0][1] if rows else 0
    # a round axis wide enough for the longest bar: 200 maps to 2.2 px per group, like the old drawing
    axis = next((step for step in (50, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 3000) if step >= top),
                (top + 499) // 500 * 500)
    scale = 440 / axis
    height = 100 + len(rows) * 40

    def num(value):
        return f'{value:.1f}'.rstrip('0').rstrip('.')

    def label(code):
        return 'Pozostałe' if code == 'OTHER' else code

    ticks = 0, axis // 2, axis
    grid = ''.join(f'<path d="M{num(120 + t * scale)} 64V{height - 42}"/>' for t in ticks)
    axis_line = ''.join(f'<text x="{num(120 + t * scale)}" y="{height - 22}">{t}{" grup" if t == axis else ""}</text>'
                        for t in ticks)
    labels = '\n'.join(f'  <text x="104" y="{88 + i * 40}">{label(code)}</text>' for i, (code, _) in enumerate(rows))
    bars, values = [], []
    for i, (code, n) in enumerate(rows):
        width = n * scale
        y = 70 + i * 40
        bars.append(f'  <rect x="120" y="{y}" width="{num(width)}" height="24" rx="{4 if width < 16 else 7}" '
                    f'fill="{COVERAGE_COLORS.get(code, "#86868b")}"/>')
        values.append(f'    <text x="{num(130 + width)}" y="{y + 18}">{n}</text>')
    faculties = len(rows) - (1 if 'OTHER' in counts else 0)
    listed = ', '.join(f'{label(code)} {n} grup' if i == 0 else f'{label(code)} {n}'
                       for i, (code, n) in enumerate(rows))
    desc = (f'Wykres słupkowy: {listed}. Razem {total} grup.' if rows
            else 'Wykres słupkowy: brak opublikowanych grup.')
    bars_svg, values_svg = '\n'.join(bars), '\n'.join(values)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 {height}" role="img" aria-labelledby="t d" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif">
  <title id="t">Grupy według wydziału</title>
  <desc id="d">{desc}</desc>
  <rect width="800" height="{height}" rx="18" fill="#0b0f17"/>
  <text x="40" y="42" fill="#f5f5f7" font-size="18" font-weight="700">{plural_grup(total)}, {plural_wydzialy(faculties)}</text>

  <g stroke="#1c1c1e" stroke-width="1">{grid}</g>
  <g fill="#86868b" font-size="11" text-anchor="middle">{axis_line}</g>

  <g font-size="14" font-weight="600" fill="#f5f5f7" text-anchor="end">
{labels}
  </g>

  <g>
{bars_svg}
  </g>

  <g fill="#f5f5f7" font-size="13" font-weight="600">
{values_svg}
  </g>
</svg>
'''


def manifest(name, short_name, scope, up, shortcuts=()):
    """A web app manifest; every URL is relative to the manifest so the site works under any base path.

    `shortcuts` are (label, url) pairs; their urls are relative to the manifest and its scope, like every other url."""
    icon = lambda f, size, kind, purpose='any': {'src': f'{up}{ICONS_DIR}/{f}', 'sizes': size, 'type': kind, 'purpose': purpose}  # noqa: E731
    data = {
        'id': './', 'name': name, 'short_name': short_name, 'lang': 'pl', 'dir': 'ltr',
        'description': 'Nieoficjalny, czytelny na telefonie plan zajęć grup WAT.',
        'start_url': './', 'scope': scope, 'display': 'standalone',
        'background_color': '#000000', 'theme_color': '#000000',
        'icons': [icon('icon-192.png', '192x192', 'image/png'), icon('icon-512.png', '512x512', 'image/png'),
                  icon('maskable-512.png', '512x512', 'image/png', 'maskable'), icon('icon.svg', 'any', 'image/svg+xml')],
    }
    if shortcuts:
        data['shortcuts'] = [
            {'name': label, 'short_name': label, 'url': url,
             'icons': [icon('icon-192.png', '192x192', 'image/png')]}
            for label, url in shortcuts
        ]
    return json.dumps(data, ensure_ascii=False, indent=1)


def write_app(out, groups, assets=()):
    """Icons, manifests and the service worker; written last, so its version covers every other file.

    `assets` lists the shared files from AssetHub: the worker precaches the styles and scripts, so offline
    pages carry their whole style and code with them like the inline versions used to. Fonts are left to the
    first page that draws with them (most phones never do), then kept like the rest of assets/."""
    (out / ICONS_DIR).mkdir()
    for f in sorted((SRC / 'icons').glob('*')):
        if f.suffix in ('.png', '.svg'):
            shutil.copyfile(f, out / ICONS_DIR / f.name)
    (out / 'manifest.webmanifest').write_text(manifest('PlanWAT', 'PlanWAT', './', '', [
        ('Wszystkie plany', './'), ('Mapa kampusu', f'{MAP_DIR}/')]), encoding='utf-8')
    for group in groups:
        # the app opens at the group; its scope is the whole site so the map and the front page stay inside it
        (out / group / 'manifest.webmanifest').write_text(manifest(f'PlanWAT · {group}', group, '../', '../', [
            ('Mój plan', './'), ('Mapa kampusu', f'../{MAP_DIR}/')]), encoding='utf-8')
    digest = hashlib.sha256()
    # .well-known/security.txt changes its expiry date daily; it must not reset everyone's offline copy
    for f in sorted(p for p in out.rglob('*') if p.is_file() and p.relative_to(out).parts[0] != '.well-known'):
        digest.update(f.relative_to(out).as_posix().encode() + b'\0' + f.read_bytes())
    sw = (SRC / SW_FILE).read_text(encoding='utf-8')
    left = ''.join(f", '{ASSETS_DIR}/{name}'" for name in assets if not name.endswith('.woff2'))
    for placeholder in ('@@VERSION@@', '@@ASSETS@@'):
        if sw.count(placeholder) != 1:
            raise BuildError(f'src/sw.js must contain "{placeholder}" exactly once')
    sw = sw.replace('@@VERSION@@', digest.hexdigest()[:16]).replace('@@ASSETS@@', left)
    (out / SW_FILE).write_text(sw, encoding='utf-8')


# ---------------------------------------------------------------- build

def _prepare_out(out):
    if out.exists():
        if any(out.iterdir()) and not (out / MARKER).exists():
            raise BuildError(f'{out} is not empty and was not created by build.py; refusing to delete it')
        shutil.rmtree(out)
    out.mkdir(parents=True)
    (out / MARKER).write_text('generated by build.py\n')


def update_nginx(conf_path, scripts, styles):
    # One header for every page: the union of their hashes and the map's sources. Each page's meta CSP
    # still applies on top, so the pages other than the map stay as strict as before.
    policy = csp(sorted(set(scripts)), sorted(set(styles)), connect=True, frame_ancestors=True,
                 extra=merge_csp(APP_CSP, MAP_CSP))
    conf, n = re.subn(r'add_header Content-Security-Policy "[^"]*"',
                      f'add_header Content-Security-Policy "{policy}"', conf_path.read_text())
    if n != 1:
        raise BuildError(f'{conf_path}: expected exactly one Content-Security-Policy add_header line, found {n}')
    conf_path.write_text(conf)


def reserved_names():
    return (DATA_DIR, MAP_DIR, ICONS_DIR, PRIVACY_DIR, STATUS_DIR, ASSETS_DIR)


def overlay(src, timetables):
    """Lay the refreshed calendars of `src` (the data branch's timetables/) over `timetables`, one checked file at a
    time. A file the build would refuse (or a symlink, or a reserved name) is skipped: the tree keeps its own copy of
    that group, if it has one, and every other plan still goes live. Returns the skipped ones for /stan/."""
    skipped = []
    for path in sorted(Path(src).glob('*/*.ics')):
        target = Path(timetables) / path.parent.name / path.name
        try:
            if path.stem.lower() in reserved_names():
                raise BuildError(f'{path}: group code "{path.stem}" is reserved for the site\'s own pages')
            load_term(path)
        except (BuildError, OSError) as err:
            why = str(err).removeprefix(f'{path}: ')
            skipped.append({'group': path.stem, 'term': path.parent.name, 'why': why, 'kept': target.is_file()})
            print(f'overlay: skipped {path.parent.name}/{path.name}: {why}', file=sys.stderr)
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        target.unlink(missing_ok=True)  # replace, never write through whatever stands there
        shutil.copyfile(path, target)
    return skipped


def build(timetables, out, today, base_path='', nginx_conf=None, state_path=None, noindex=False, site_url='',
          runs_path=None, skipped=()):
    files = sorted(Path(timetables).glob('*/*.ics'))
    if not files:
        raise BuildError(f'no calendars found in {timetables}/<term>/<GROUP>.ics')
    by_group = {}
    for path in files:
        group, term = load_term(path)
        by_group.setdefault(group, []).append(term)
    clash = [g for g in by_group if g.lower() in reserved_names()]
    if clash:
        raise BuildError(f'group code "{clash[0]}" is reserved for the site\'s own pages and data files')
    fix_semester_bounds(by_group)
    current = {group: pick_term(terms, today) for group, terms in by_group.items()}

    group_tpl = (SRC / 'group.html').read_text(encoding='utf-8')
    ics_js = (SRC / 'ics.js').read_text(encoding='utf-8')
    insights_js = (SRC / 'insights.js').read_text(encoding='utf-8')
    campus_js = (SRC / 'campus.js').read_text(encoding='utf-8')
    places_js = (SRC / 'places.js').read_text(encoding='utf-8')
    for name, code in (('ics.js', ics_js), ('insights.js', insights_js), ('campus.js', campus_js), ('places.js', places_js)):
        if '@@' in code:
            raise BuildError(f'src/{name} must not contain "@@"')

    refreshed = load_refresh_state(state_path or ROOT / 'refresh-state.json')
    runs_path = runs_path or Path(state_path or ROOT / 'refresh-state.json').with_name(RUNS_FILE)
    runs, coverage = load_runs(runs_path), load_coverage(runs_path)
    site_url = site_url.rstrip('/')
    if site_url and not re.match(r'^https?://[^/\s]+(/[^\s]*)?$', site_url):
        raise BuildError(f'--site-url must be an absolute http(s) URL, not "{site_url}"')

    out = Path(out)
    _prepare_out(out)
    all_scripts, all_styles = [], []
    assets = AssetHub(out)

    def write(rel, page_scripts_styles):
        page, scripts, styles = page_scripts_styles
        target = out / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        if noindex and NOINDEX not in page:
            page = page.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + NOINDEX, 1)
        target.write_text(page.replace('\r\n', '\n'), encoding='utf-8')
        all_scripts.extend(scripts)
        all_styles.extend(styles)

    for group, term in sorted(current.items()):
        write(f'{group}/index.html', render_group(group_tpl, '\n'.join((ics_js, insights_js, campus_js)), term,
                                                  refreshed.get(group), by_group[group], assets=assets, site_url=site_url))
        published = with_type_titles(term.data())
        (out / group / 'plan.ics').write_bytes(published)
        (out / group / REMINDER_FILE).write_bytes(with_reminders(published))
        for other in by_group[group]:  # the group's other terms: plan-<term>.ics, opened by the page's ?t=<term>
            if other.term_id != term.term_id:
                published = with_type_titles(other.data())
                (out / group / f'plan-{other.term_id}.ics').write_bytes(published)
                (out / group / f'plan-{other.term_id}-przypomnienia.ics').write_bytes(with_reminders(published))
    write('index.html', render_index((SRC / 'index.html').read_text(encoding='utf-8'), current, ics_js, assets=assets, site_url=site_url))
    shutil.copytree(SRC / 'map', out / MAP_DIR, dirs_exist_ok=True)
    write(f'{MAP_DIR}/index.html', render_map((SRC / 'mapa.html').read_text(encoding='utf-8'), ics_js, campus_js, places_js, assets=assets, site_url=site_url))
    write(f'{PRIVACY_DIR}/index.html', render_privacy((SRC / 'prywatnosc.html').read_text(encoding='utf-8'), site_url, assets))
    write(f'{STATUS_DIR}/index.html', render_status((SRC / 'stan.html').read_text(encoding='utf-8'), runs, site_url, assets,
                                                    current, refreshed, coverage,
                                                    list(skipped) + crawl_skipped(refreshed, current)))
    (out / 'robots.txt').write_text(robots_txt(base_path, noindex, site_url), encoding='utf-8')
    if site_url and not noindex:
        (out / 'sitemap.xml').write_text(sitemap_xml(site_url, current, refreshed), encoding='utf-8')
    (out / '.well-known').mkdir()
    (out / '.well-known' / 'security.txt').write_text(security_txt(today), encoding='utf-8')
    write('404.html', render_404((SRC / '404.html').read_text(encoding='utf-8'), base_path, assets))
    for rel, data in build_data(current, refreshed).items():
        target = out / DATA_DIR / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    # the README chart lives among the deployed files: it can never drift from what the build published
    (out / 'pokrycie-wydzialow.svg').write_text(render_coverage(current), encoding='utf-8')

    write_app(out, sorted(current), assets.written)
    if nginx_conf:
        update_nginx(Path(nginx_conf), all_scripts, all_styles)
    return {group: term.term_id for group, term in current.items()}


def _today_in_warsaw():
    try:
        from zoneinfo import ZoneInfo
        return dt.datetime.now(ZoneInfo('Europe/Warsaw')).date()
    except Exception:  # no tz database: the UTC date is off by at most one night
        return dt.datetime.now(dt.timezone.utc).date()


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('--timetables', default=ROOT / 'timetables', type=Path)
    ap.add_argument('--out', default=ROOT / 'site', type=Path)
    ap.add_argument('--today', type=dt.date.fromisoformat, help='pick terms as of this date (YYYY-MM-DD)')
    ap.add_argument('--base-path', default='', help='URL path the site is served under, e.g. /PlanWAT')
    ap.add_argument('--state', type=Path, help='refresh-state.json with per-group refresh times (default: ./refresh-state.json)')
    ap.add_argument('--runs', type=Path, help=f'{RUNS_FILE} with the last refresh passes for {STATUS_DIR}/ '
                    '(default: next to --state)')
    ap.add_argument('--nginx', type=Path, help='nginx.conf whose CSP header to pin (Docker build only)')
    ap.add_argument('--noindex', action='store_true', help='ask search engines to skip the whole site (the dev preview)')
    ap.add_argument('--site-url', default='', help='absolute address of the site, e.g. https://kilerdevs.github.io/PlanWAT '
                    '(canonical URLs, social cards and sitemap.xml)')
    ap.add_argument('--overlay', type=Path, help="lay this directory's <term>/<GROUP>.ics over --timetables first, "
                    'skipping (and listing on /stan/) any the build would refuse')
    args = ap.parse_args(argv)
    try:
        skipped = overlay(args.overlay, args.timetables) if args.overlay else ()
        picked = build(args.timetables, args.out, args.today or _today_in_warsaw(), args.base_path, args.nginx, args.state, args.noindex,
                       args.site_url, args.runs, skipped)
    except BuildError as err:
        print(f'build failed: {err}', file=sys.stderr)
        return 1
    for group, term_id in sorted(picked.items()):
        print(f'{group}: {term_id}')
    print(f'built {len(picked)} group page(s) into {args.out}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
