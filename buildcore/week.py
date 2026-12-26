"""One week of a group's plan as plain HTML (for a browser without JavaScript) and as schema.org data."""

import datetime as dt
import html
import re

from buildcore.common import SITE_NAME, _tz
from buildcore.ical import NO_TITLE, SESSION_RE, _norm, calendar_lessons, plain_title, typed_title

__all__ = ['schedule_ld', 'week_html', 'week_of']

BREAK_RE = re.compile('przerwa|święt|wolne|ferie|urlop', re.I)  # as in insights.js
DAYS = ('Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela')
MONTHS = ('stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października',
          'listopada', 'grudnia')
CAMPUS = {'@type': 'PostalAddress', 'streetAddress': 'ul. gen. Sylwestra Kaliskiego 2', 'postalCode': '00-908',
          'addressLocality': 'Warszawa', 'addressCountry': 'PL'}


def week_of(term, today):
    """(monday, classes) of the week the page opens on (ics.js initialWeekIndex): today's, the next one on a weekend
    with nothing on it, the first or last one outside the term. Classes are calendar_lessons tuples, each once; breaks
    and session periods are left out, a slot reserved without a subject ("-") goes by its type."""
    lessons = sorted({(day, start, end, plain_title(title, kind), kind, ' '.join(re.sub(r'\s*/\s*', '/', room).split()))
                      for day, start, end, title, kind, room in calendar_lessons(term.data(), _tz(), term.end) if title})
    monday_of = lambda day: day - dt.timedelta(days=day.weekday())  # noqa: E731
    first, last = monday_of(term.start), monday_of(term.end)
    monday = min(max(monday_of(today), first), last)
    if (today.weekday() >= 5 and first <= monday_of(today) < last
            and not any(monday + dt.timedelta(days=5) <= day <= monday + dt.timedelta(days=6) for day, *_ in lessons)):
        monday += dt.timedelta(days=7)
    return monday, [(day, start, end, kind if title in NO_TITLE else title, kind, room)
                    for day, start, end, title, kind, room in lessons
                    if monday <= day <= monday + dt.timedelta(days=6) and not SESSION_RE.match(_norm(kind))
                    and not (title in NO_TITLE and (kind in NO_TITLE or BREAK_RE.search(kind)))]


def _title(title, kind):
    return title if title == kind else typed_title(title, kind)


def _day(day):
    return f'{day.day} {MONTHS[day.month - 1]}'


def _clock(minutes):
    return f'{minutes // 60:02d}:{minutes % 60:02d}'


def week_html(monday, lessons):
    e = html.escape
    out = [f'<h2>Tydzień {_day(monday)} – {_day(monday + dt.timedelta(days=6))}</h2>']
    for day in sorted({lesson[0] for lesson in lessons}):
        rows = ''.join(f'<li>{_clock(start)}–{_clock(end)} {e(_title(title, kind))}'
                       + (f', {e(room)}' if room not in NO_TITLE else '') + '</li>'
                       for on, start, end, title, kind, room in lessons if on == day)
        out.append(f'<h3>{DAYS[day.weekday()]}, {_day(day)}</h3><ul>{rows}</ul>')
    if not lessons:
        out.append('<p>Brak zajęć w tym tygodniu.</p>')
    return ''.join(out)


def schedule_ld(term, lessons, url=''):
    """The semester as an EventSeries, the week's classes its events."""
    def at(day, minutes):  # 24:00 is the next day's midnight; without a time zone database the time has no offset
        return (dt.datetime.combine(day, dt.time(), _tz()) + dt.timedelta(minutes=minutes)).isoformat()

    m = term.meta
    return {
        '@context': 'https://schema.org', '@type': 'EventSeries', 'name': f'Plan zajęć {m["group"]} – {SITE_NAME}',
        'startDate': m['semester_start'].isoformat(), 'endDate': m['semester_end'].isoformat(), 
        'location': {'@type': 'Place', 'name': 'Wojskowa Akademia Techniczna', 'address': CAMPUS},
        **({'url': url} if url else {}),
        'subEvent': [{'@type': 'EducationEvent', 'name': _title(title, kind),
                      'startDate': at(day, start), 'endDate': at(day, end),
                      # a room has a digit in it; "Teams" or "-" is no place
                      **({'location': {'@type': 'Place', 'name': room}} if re.search(r'\d', room) else {})}
                     for day, start, end, title, kind, room in lessons],
    }
