"""site/data/: the JSON files behind the group page's tools (compare groups, catch up, free rooms)."""

import re
import sys

from buildcore.common import ROOT, _tz, faculty_of
from buildcore.ical import EPOCH, calendar_lessons, split_rooms, year_of

# profiles.py sits next to build.py, at the repository root: putting the root on the path here keeps
# `import profiles` working no matter who imports buildcore.data first.
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
import profiles  # noqa: E402

__all__ = ['build_data']


def build_data(current, refreshed=None):
    """The JSON files behind the group page's tools, from every group's current term.

    groups.json            [[group, term label, year prefix], ...]
    profiles.json          every plan's week as numbers, its place on the map and its archetype, for "Mapa planów"
    rooms.json             rooms and every booking [room, day, start, end, ...], for "Wolne sale"; `asof` is the
                           date the crawler last checked the plans (null without a refresh state; the build date would make
                           every build's output differ)
    rooms-subjects.json    what each of those bookings is, as an index into its [subject, type] pairs: apart from
                           rooms.json, because only a room's own plan asks for it
    year/<PREFIX>.json     every class of the groups of one year, for "Odrabianie"
    Days are counted from 2000-01-01 and times are minutes after midnight, to keep the files small.
    """
    tz = _tz()
    groups = sorted(current)
    rooms, booked = {}, {}
    years, by_group = {}, {}
    for group in groups:
        term = current[group]
        lessons = calendar_lessons(term.data(), tz, term.end)
        by_group[group] = lessons
        year = year_of(group)
        if year:
            years.setdefault(year, []).append((group, lessons))
        for day, s, e, summary, category, location in lessons:
            for room in split_rooms(location):
                booked.setdefault((rooms.setdefault(room, len(rooms)), (day - EPOCH).days, s, e), set()).add((summary, category))
    room_names = sorted(rooms)
    remap = {rooms[name]: i for i, name in enumerate(room_names)}
    bookings, kinds, booked_as = [], {}, []
    for (r, d, s, e), what in sorted(((remap[r], d, s, e), what) for (r, d, s, e), what in booked.items()):
        bookings.extend((r, d, s, e))
        # one room at one hour: the groups of a shared class agree; where faculties name it differently, one name will do
        booked_as.append(kinds.setdefault(min(what), len(kinds)))
    checked = sorted(str(v.get('checked', ''))[:10] for v in (refreshed or {}).values() if isinstance(v, dict))
    asof = next((c for c in reversed(checked) if re.fullmatch(r'\d{4}-\d{2}-\d{2}', c)), None)
    files = {
        'groups.json': [[g, current[g].meta['term'] or current[g].term_id, year_of(g) or ''] for g in groups],
        'rooms.json': {'epoch': EPOCH.isoformat(), 'asof': asof, 'groups': len(groups), 'rooms': room_names,
                       'b': bookings},
        'rooms-subjects.json': {'names': [list(k) for k in kinds], 'n': booked_as},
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
