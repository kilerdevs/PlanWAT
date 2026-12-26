#!/usr/bin/env python3
"""The performance budget: the raw sizes of the site's biggest shipped files.

A group page is a phone's download, and every feature adds bytes to the files under assets/ —
the styles, the scripts and the fonts every visit pulls. The ceilings below are each file's size
when this budget was written, plus ~15%: growth stays possible, but it becomes a decision made in
the open rather than a habit. When a feature genuinely needs more room, raise the ceiling in the
same commit and say why (CHANGELOG.md); an unexplained raise is how a budget stops being one.

Run it with no arguments to build a one-group site in a temp directory and measure that (the
assets do not depend on how many groups a site has, so one is enough):

    python3 tests/check_budget.py

or point it at a build that already exists:

    python3 tests/check_budget.py site
"""
import datetime as dt
import fnmatch
import shutil
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402

# (pattern, ceiling in bytes) for everything in site/assets/. A file matching two patterns is
# measured against the first; a new file without a pattern here is reported, not silently free.
BUDGETS = (
    ('group-app-*.js', 115_000),          # 100 630 B: the page's own code, without the tools since 2.3
    ('group-tools-*.js', 138_000),        # 132 310 B: the tools, loaded with the first one opened
    ('group-*.css', 151_400),             # 131 666 B: theme.css + the group page's styles
    # 87 532 B: ics.js + insights.js + campus.js, and since 2.3 qr.js + transfer.js (a QR code of private settings must
    # be drawn in the browser, so the encoder ships with the page)
    ('group-support-*.js', 100_700),
    ('index-app-*.js', 19_800),           # 17 176 B
    # 31 159 B: ics.js; since 2.3 it names the short types ("Zp."), and since 2.3.2 it tells the time on campus
    ('index-support-*.js', 32_000),
    ('index-*.css', 31_500),              # 27 373 B
    ('map-app-*.js', 38_900),             # 33 800 B
    ('map-support-*.js', 70_700),         # 61 506 B
    ('map-*.css', 17_000),                # 14 752 B
    # latin-ext before latin: the broader pattern would also match the ext file, and the first
    # match wins — the specific one has to come first
    ('inter-latin-ext-*.woff2', 153_300),  # 133 336 B
    ('inter-latin-*.woff2', 83_900),       # 72 920 B: the font is vendored, not downloaded from a CDN
)


def one_group_site(tmp):
    """A site with a single group, built in `tmp`: enough to measure what ships, far quicker
    than building every timetable. The calendar mirrors tests/test_build.calendar()."""
    timetables = Path(tmp) / 'timetables' / '2026-27-zima'
    timetables.mkdir(parents=True)
    group, start, end, first = 'WCY26KY3S1', '2026-09-28', '2027-02-22', '2026-10-05'
    ymd = first.replace('-', '')
    (timetables / f'{group}.ics').write_text('\r\n'.join([
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//budget//test//PL',
        f'X-PLAN-GROUP:{group}', 'X-PLAN-FACULTY:Cybernetyki', f'X-PLAN-TERM:term {start}',
        f'X-PLAN-SEMESTER-START:{start.replace("-", "")}', f'X-PLAN-SEMESTER-END:{end.replace("-", "")}',
        'BEGIN:VEVENT', f'UID:{ymd}@budget', f'DTSTART:{ymd}T080000', f'DTEND:{ymd}T093500',
        'SUMMARY:Matematyka', 'END:VEVENT', 'END:VCALENDAR', '']), encoding='utf-8', newline='')
    out = Path(tmp) / 'site'
    build.build(timetables.parent, out, dt.date(2026, 10, 15), nginx_conf=None, state_path=Path(tmp) / 'no-state.json')
    return out


def measure(site):
    """Print the budget table for `site`/assets; 0 when every file is within its ceiling."""
    rows, failures, unknown = [], [], []
    matched = set()
    for path in sorted((Path(site) / 'assets').iterdir()):
        if not path.is_file():
            continue
        for i, (pattern, limit) in enumerate(BUDGETS):
            if fnmatch.fnmatch(path.name, pattern):
                matched.add(i)
                rows.append((path.name, path.stat().st_size, limit))
                if rows[-1][1] > limit:
                    failures.append(f'{path.name}: {rows[-1][1]:,} B over the {limit:,} B ceiling')
                break
        else:
            unknown.append(path.name)
    for i, (pattern, _) in enumerate(BUDGETS):
        if i not in matched:
            failures.append(f'no {pattern} file in {site}/assets — the build changed shape')
    print(f'{"asset":42} {"size":>10} {"ceiling":>10}  headroom')
    for name, size, limit in rows:
        free = (limit - size) / limit * 100
        print(f'{name:42} {size:>9,} B {limit:>9,} B  {free:4.1f}%' + ('  <-- OVER' if size > limit else ''))
    for name in unknown:
        print(f'{name:42} {"?":>10} {"—":>10}  no ceiling yet — add one to tests/check_budget.py')
    if failures:
        for line in failures:
            print(f'budget: {line}', file=sys.stderr)
        return 1
    print(f'budget ok: {len(rows)} file(s), {sum(s for _, s, _ in rows):,} B total')
    return 0


def main(argv):
    if len(argv) > 1:
        site = Path(argv[1])
        if not (site / 'assets').is_dir():
            print(f'{site} has no assets/ — build the site first (python3 build.py)', file=sys.stderr)
            return 2
        return measure(site)
    tmp = Path(tempfile.mkdtemp(prefix='planwat-budget-'))
    try:
        return measure(one_group_site(tmp))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    sys.exit(main(sys.argv))
