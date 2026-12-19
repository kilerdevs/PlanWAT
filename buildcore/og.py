"""The group page's social card: a dark 1200x630 PNG, shot with Playwright behind the build's --og.

Playwright is a node devDependency and never runs inside the build itself: --og shells out to the
Playwright from node (buildcore/og-shoot.js, one browser for every card), so the build stays standard-library and cards are
only made where a browser is installed (pages.yml runs `npm ci` + `npx playwright install chromium`
first). The card is self-contained — the Inter subsets and the logo travel as data URIs and inline
markup — so the shot never depends on the site being served, and the same group always produces the
same card.
"""
import base64
import html
import subprocess
import sys
import tempfile
from pathlib import Path

from buildcore.assets import FONTS
from buildcore.common import ROOT, SRC, BuildError, SITE_NAME, _date, _tz, faculty_name, plural
from buildcore.ical import calendar_lessons
from buildcore.render import term_label

CARD_W = 1200
CARD_H = 630

__all__ = ['CARD_H', 'CARD_W', 'card_html', 'card_stats', 'make_og_cards', 'shoot']

# the card's own palette: the site's dark theme in the few grays a poster needs
_BG = '#000000'
_FG = '#f5f5f7'
_DIM = '#86868b'


def _font_faces():
    """The two Inter subsets as data URIs, with the site's unicode-ranges: the shot draws the same
    faces the pages do, wherever it is taken from."""
    rules = []
    for slug, unicode_range in FONTS:
        b64 = base64.b64encode((SRC / 'fonts' / f'{slug}.woff2').read_bytes()).decode('ascii')
        rules.append(f'@font-face {{ font-family: "Inter"; font-style: normal; font-weight: 400 700; '
                     f'src: url(data:font/woff2;base64,{b64}) format("woff2"); unicode-range: {unicode_range}; }}')
    return ' '.join(rules)


def card_stats(lessons):
    """The card's numbers row for calendar_lessons tuples: subjects, classes and hours in the term."""
    if not lessons:
        return ()
    subjects = len({lesson[3] for lesson in lessons})
    hours = round(sum(end - start for _, start, end, *_ in lessons) / 60)
    return ((subjects, plural(subjects, 'przedmiot', 'przedmioty', 'przedmiotów')),
            (len(lessons), plural(len(lessons), 'zajęcia', 'zajęcia', 'zajęć')),
            (hours, plural(hours, 'godzina', 'godziny', 'godzin')))


def card_html(meta, icon, faces, stats=()):
    """The card document for one group's calendar metadata: brand, the group's code, its faculty and
    its term, and the term's numbers (card_stats). Everything the shot needs is inside the file."""
    e = html.escape
    lines = []
    fac = faculty_name(meta['group'], meta.get('faculty', ''))
    lines.append(f'Plan zajęć · {e(fac)}' if fac else 'Plan zajęć')
    term = []
    if meta.get('term'):
        term.append(e(term_label(meta['term'])))
    if meta.get('semester_start') and meta.get('semester_end'):
        term.append(f'{_date(meta["semester_start"])} – {_date(meta["semester_end"])}')
    if term:
        lines.append(' · '.join(term))
    body = [f'<h1>{e(meta["group"])}</h1>'] + [f'<p class="sub">{line}</p>' for line in lines]
    if stats:
        body.append('<div class="stats">' + ''.join(f'<div><b>{n}</b><span>{e(label)}</span></div>'
                                                    for n, label in stats) + '</div>')
    return f'''<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<style>
{faces}
* {{ margin: 0; box-sizing: border-box; }}
html, body {{ width: {CARD_W}px; height: {CARD_H}px; overflow: hidden; }}
body {{ position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 20px;
        padding: 72px; background: {_BG}; color: {_FG};
        font-family: "Inter", -apple-system, "SF Pro Text", "Segoe UI", Roboto, sans-serif; }}
.brand {{ position: absolute; top: 64px; left: 72px; display: flex; align-items: center; gap: 14px;
          color: {_DIM}; font-size: 26px; font-weight: 600; }}
.brand svg {{ width: 52px; height: 52px; }}
h1 {{ font-size: 96px; font-weight: 700; letter-spacing: -0.02em; color: #fff; }}
.sub {{ font-size: 34px; font-weight: 500; color: {_FG}; }}
.sub + .sub {{ font-size: 28px; color: {_DIM}; }}
.stats {{ display: flex; gap: 16px; margin-top: 20px; }}
.stats div {{ display: flex; align-items: baseline; gap: 10px; padding: 14px 24px; border-radius: 18px;
              background: #1c1c1e; }}
.stats b {{ font-size: 40px; font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; }}
.stats span {{ font-size: 26px; font-weight: 500; color: {_DIM}; }}
</style>
</head>
<body>
<div class="brand">{icon}<span>{e(SITE_NAME)}</span></div>
{chr(10).join(body)}
<script>document.fonts.ready.then(function () {{ var s = document.createElement('span');
s.id = 'shot-ready'; s.style.cssText = 'position:absolute; width:1px; height:1px';
document.body.appendChild(s); }});</script>
</body>
</html>
'''


def shoot(cards, out):
    """Every card file in `cards` to <out>/<group>/og.png, in one browser (buildcore/og-shoot.js); the
    browser must be installed (`npx playwright install chromium`) and node_modules present in the root."""
    if not (ROOT / 'node_modules' / '@playwright' / 'test').is_dir():
        raise BuildError('og: node_modules/@playwright/test is missing; run npm ci and '
                         'npx playwright install chromium first')
    # absolute paths: node runs from the repository root, which need not be the caller's working directory
    cmd = ['node', str(Path(__file__).with_name('og-shoot.js')), str(Path(cards).resolve()), str(Path(out).resolve())]
    try:
        run = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True, timeout=900)
    except OSError as err:
        raise BuildError(f'og: cannot run node ({err})') from err
    except subprocess.TimeoutExpired:
        raise BuildError('og: Playwright timed out shooting the cards') from None
    if run.returncode != 0:
        raise BuildError(f'og: Playwright failed: {(run.stderr or run.stdout).strip()[-400:]}')


def make_og_cards(out, terms):
    """Every group's card, rendered to temporary files and shot into <out>/<group>/og.png. A card is an
    extra, never a reason to stop the deploy: when shooting fails, the groups without a card keep the logo."""
    icon = (SRC / 'icons' / 'icon.svg').read_text(encoding='utf-8')
    faces = _font_faces()
    with tempfile.TemporaryDirectory(prefix='planwat-og-') as tmp:
        for group, term in sorted(terms.items()):
            stats = card_stats(calendar_lessons(term.data(), _tz(), term.end))
            (Path(tmp) / f'{group}.html').write_text(card_html(term.meta, icon, faces, stats), encoding='utf-8')
        try:
            shoot(tmp, out)
        except BuildError as err:
            print(f'warning: {err}; groups without a card keep the logo', file=sys.stderr)
