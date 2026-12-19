"""Names, paths, faculties and small helpers every other module needs."""

from pathlib import Path
import datetime as dt
import re

__all__ = ['ASSETS_DIR', 'BuildError', 'DATA_DIR', 'FACULTIES', 'FACULTY_CODES', 'GROUP_RE', 'ICONS_DIR', 'MAP_DIR', 'MARKER', 'MONTHS_SHORT', 'MOJE_DIR', 'NOINDEX', 'OG_IMAGE', 'POKRYCIE_DIR', 'PRIVACY_DIR', 'REMINDER_FILE', 'REMINDER_MINUTES', 'REPO_URL', 'ROOT', 'RUNS_FILE', 'SITE_NAME', 'SRC', 'STATUS_DIR', 'SW_FILE', 'TERM_RE', '_ago', '_date', '_day_label', '_local', '_stamp', '_tz', 'count', 'faculty_name', 'faculty_of', 'plural', 'plural_grup', 'plural_wydzialy']

ROOT = Path(__file__).resolve().parent.parent  # the repository root: this file lives in buildcore/
SRC = ROOT / 'src'

# Polish month abbreviations, for the dates /stan/ and the coverage chart word.
MONTHS_SHORT = ('sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru')


def _tz():
    try:
        from zoneinfo import ZoneInfo
        return ZoneInfo('Europe/Warsaw')
    except Exception:  # no tz database: UTC times are kept as they are
        return None


MARKER = '.planwat-site'
DATA_DIR = 'data'  # site/data/: the JSON files behind the group page's tools
GROUP_RE = re.compile(r'^[A-Za-z0-9_]{2,32}$')
TERM_RE = re.compile(r'^[a-z0-9][a-z0-9-]{0,47}$')
# Inter, served from the site's own assets/ (src/fonts/, SIL OFL 1.1) in the two subsets Polish text needs. It sits
# behind SF Pro in every font stack, so the unicode-range rules let a browser fetch only what it actually draws with it,
# and Apple devices nothing at all.
MAP_DIR = 'mapa'  # site/mapa/: the campus map
REMINDER_FILE = 'plan-przypomnienia.ics'  # <GROUP>/plan.ics with an alarm before every class
REMINDER_MINUTES = 15
ICONS_DIR = 'icons'  # site/icons/: app icons named by the manifests
PRIVACY_DIR = 'prywatnosc'  # site/prywatnosc/: privacy notice and terms of use
POKRYCIE_DIR = 'pokrycie'  # site/pokrycie/: which faculties publish plans, their groups and last check
MOJE_DIR = 'moje'  # site/moje/: two to four groups of one term merged into a single timetable in the browser
ASSETS_DIR = 'assets'  # site/assets/: styles and scripts shared by the pages, named after their content hash
REPO_URL = 'https://github.com/kilerdevs/PlanWAT'
SITE_NAME = 'PlanWAT'  # the name search engines and link previews show
OG_IMAGE = f'{ICONS_DIR}/icon-512.png'  # the link-preview picture
NOINDEX = '<meta name="robots" content="noindex, nofollow">'
SW_FILE = 'sw.js'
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


# ---------------------------------------------------------------- refresh history (stan/)
# tools/refresh/runs.py keeps the last passes in the data branch's refresh-runs.json and writes its README.md from
# them; the helpers that word a run the same way for that README and for this page live in buildcore.status.
STATUS_DIR = 'stan'  # site/stan/: the last refresh passes
RUNS_FILE = 'refresh-runs.json'


def plural(n, one, few, many):
    """The Polish form for n: 1 przebieg, 2 przebiegi, 5 przebiegów (and 22 przebiegi, 12 przebiegów)."""
    if n == 1:
        return one
    return few if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14) else many


def count(value):
    """A count from a run record: a non-negative int, anything else 0."""
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else 0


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


def faculty_name(group, declared=''):
    """The faculty a group belongs to, by its code, else by its calendar ('Cybernetyki' -> 'Wydział Cybernetyki')."""
    names = dict(FACULTIES)
    if faculty_of(group) in names:
        return names[faculty_of(group)]
    return f'Wydział {declared}' if declared else ''
