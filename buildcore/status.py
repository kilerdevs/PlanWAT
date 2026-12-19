"""The refresh history (stan/): how the runs went, which servers crawled, what changed, and the statistics and coverage chart built from the same numbers."""

from pathlib import Path
import datetime as dt
import html
import json
import re

from buildcore.assets import finish
from buildcore.common import FACULTIES, MONTHS_SHORT, POKRYCIE_DIR, REPO_URL, SITE_NAME, STATUS_DIR, _ago, _day_label, _local, _stamp, _tz, count, faculty_of, plural, plural_grup, plural_wydzialy
from buildcore.seo import seo_head

__all__ = ['CHANGE_DAYS', 'CHEVRON', 'COVERAGE_COLORS', 'COVERAGE_DAYS', 'FRESH_BUCKETS', 'FRESH_NONE', 'FRESH_NOPLAN', 'GRAPH_LEGEND', 'LIST_LEN', 'POKRYCIE_DESCRIPTION', 'POKRYCIE_TITLE', 'RUN_CAUSES', 'RUN_EVENTS', 'RUN_RESULTS', 'SERVER_TONE', 'STATUS_DESCRIPTION', 'STATUS_TITLE', 'TONE_RANK', '_bar_rects', '_changes_label', '_coverage_chart', '_fac_node', '_facs', '_faculties_done', '_group_list', '_state_groups', '_status_faculties', '_status_graph', '_status_link', '_status_parts', '_status_section', '_status_servers', '_strs', '_swatch', '_valid_run', 'count_up', 'count_up_rules', 'crawl_skipped', 'faculty_notes', 'latest_label', 'load_coverage', 'load_refresh_state', 'load_runs', 'minutes_label', 'plan_stats', 'render_coverage', 'render_plan_stats', 'render_pokrycie', 'render_skipped', 'render_status', 'render_status_runs', 'run_event', 'run_explanation', 'run_minutes', 'run_result_label', 'run_servers', 'run_tone', 'run_when', 'runner_role', 'runner_share', 'runner_state', 'share_parts', 'utc_moment']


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


STATUS_TITLE = f'Odświeżanie planów · {SITE_NAME}'
STATUS_DESCRIPTION = ('Ostatnie przebiegi pobierania planów ze stron wydziałów: kiedy, na których serwerach '
                      'i co się zmieniło.')
POKRYCIE_TITLE = f'Pokrycie wydziałów · {SITE_NAME}'
POKRYCIE_DESCRIPTION = ('Które wydziały WAT mają plany zajęć na stronie, ile grup każdy opublikował i kiedy plany '
                        'były ostatnio sprawdzane. Jak zgłosić brakujący plan.')


RUN_RESULTS = ('ok', 'changed', 'degraded', 'incomplete', 'blocked', 'idle')
RUN_EVENTS = {'schedule': 'automatyczny', 'workflow_dispatch': 'uruchomiony ręcznie'}


def run_event(run):
    """How a pass was started: 'automatyczny' or 'uruchomiony ręcznie'."""
    return RUN_EVENTS.get(run.get('event'), '')


RUN_CAUSES = {'wall': 'blokada Incapsula', 'listing': 'nie udało się pobrać listy grup'}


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


def render_pokrycie(template, current, refreshed, runs=(), site_url='', assets=None):
    """The /pokrycie/ page: which faculties publish plans, how many groups each has and when they were last
    checked, plus the latest pass and the way to ask for a missing plan. Like /stan/ it runs no script, and
    every age is written against the last pass (or check), so rebuilding without new data says the same."""
    e = lambda v: html.escape(str(v), quote=True)  # noqa: E731
    refreshed = refreshed or {}
    stats = plan_stats(current, refreshed, runs)
    stamps = {}
    for group in sorted(current):
        entry = refreshed.get(group) if isinstance(refreshed.get(group), dict) else {}
        if isinstance(entry.get('gone'), dict):
            continue  # the faculty took the page down: a last check cannot make it fresh again
        stamps[group] = utc_moment(entry.get('checked')) if isinstance(entry.get('checked'), str) else None
    ref = utc_moment(runs[0]['ended']) if runs and runs[0].get('ended') else None
    ref = ref or max((c for c in stamps.values() if c), default=None)
    counts, latest = {}, {}
    for group in sorted(current):
        code = faculty_of(group)
        counts[code] = counts.get(code, 0) + 1
        moment = stamps.get(group)
        if moment and (code not in latest or moment > latest[code]):
            latest[code] = moment
    fresh = ({code: row['fr1'] + stats['asked'].get(code, 0) for code, row in stats['faculties']}
             if stats else {})
    names = dict(FACULTIES)
    codes = [code for code, _ in FACULTIES] + (['OTHER'] if counts.get('OTHER') else [])
    top = max(counts.values(), default=0) or 1
    rows = []
    for code in codes:
        n = counts.get(code, 0)
        label = 'Pozostałe' if code == 'OTHER' else code
        name = names.get(code, 'Pozostałe grupy')
        code_html = (f'<a class="fcode" href="../?w={e(code)}">{e(label)}</a>' if n
                     else f'<span class="fcode off">{e(label)}</span>')
        bar = (f'<svg class="fbar" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" '
               f'aria-label="{e(label)}: {plural_grup(n)}">'
               f'<rect x="0" y="0" width="{100 * n / top:.2f}" height="10"></rect></svg>')
        bits = []
        if not n:
            bits.append('brak opublikowanych planów')
        else:
            last = latest.get(code)
            if last:
                bits.append('ostatnio sprawdzono ' + _stamp(last.isoformat(), with_time=True))
                if ref and ref >= last:
                    bits.append(_ago(last, ref) + ' temu')
            else:
                bits.append('brak danych o sprawdzeniu')
            if code in fresh:
                bits.append(f'w ostatnich 6 h: {fresh[code]} z {n}')
        rows.append(
            f'<li class="covrow{"" if n else " empty"}">{code_html}<span class="fname">{e(name)}</span>'
            f'<span class="fval">{plural_grup(n)}</span>{bar if n else ""}'
            f'<span class="clast">{e(" · ".join(bits))}</span></li>')
    faculties = '<ul class="cov">' + ''.join(rows) + '</ul>'
    total = len(current)
    with_plans = sum(1 for code, _ in FACULTIES if counts.get(code)) + (1 if counts.get('OTHER') else 0)
    tiles = [('Grupy na stronie', str(total)), ('Wydziały z planami', str(with_plans)),
             ('Sprawdzone w ostatnich 6 h', f"{stats['fresh']} z {stats['total']}" if stats else '—')]
    summary = ('<dl class="stats" aria-label="Podsumowanie">'
               + ''.join(f'<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>' for k, v in tiles) + '</dl>')
    if stats and ref:
        asof = f'<p class="asof">Stan na koniec ostatniego przebiegu: {e(run_when(ref.isoformat()))}.</p>'
    elif ref:
        asof = f'<p class="asof">Stan na podstawie ostatniego sprawdzenia: {e(run_when(ref.isoformat()))}.</p>'
    else:
        asof = '<p class="asof">Jeszcze nie sprawdzono planów — godziny pojawią się po pierwszym przebiegu odświeżania.</p>'
    if runs:
        last = runs[0]
        refresh = ('<section class="card" aria-labelledby="passTitle">'
                   '<h2 class="sub" id="passTitle">Ostatnie odświeżanie</h2>'
                   f'<p class="passtime"><span class="dot {run_tone(last)}" aria-hidden="true"></span>'
                   f'Ostatni przebieg · {e(run_when(last["planned"]))}</p>'
                   f'<p class="passres">{e(run_result_label(last))}</p>'
                   f'<p class="why">{e(run_explanation(last))}</p>'
                   '<p class="morelink"><a href="../stan/">Przebiegi odświeżania, serwery i statystyki planów</a></p>'
                   '</section>')
    else:
        refresh = ('<section class="card" aria-labelledby="passTitle">'
                   '<h2 class="sub" id="passTitle">Odświeżanie planów</h2>'
                   '<p class="why">Brak zapisanej historii przebiegów. Plany są sprawdzane automatycznie kilka razy '
                   'na dobę; po pierwszym przebiegu pojawi się tu jego data i wynik.</p>'
                   '<p class="morelink"><a href="../stan/">Historia odświeżania planów</a></p></section>')
    page = template.replace('@@ASOF@@', asof).replace('@@SUMMARY@@', summary)
    page = page.replace('@@FACULTIES@@', faculties).replace('@@REFRESH@@', refresh)
    page = page.replace('@@SEO@@', seo_head(site_url, f'{POKRYCIE_DIR}/', POKRYCIE_TITLE, POKRYCIE_DESCRIPTION))
    page = page.replace('@@TITLE@@', html.escape(POKRYCIE_TITLE)).replace('@@DESCRIPTION@@', html.escape(POKRYCIE_DESCRIPTION, quote=True))
    return finish(page.replace('@@THEME_HEAD@@' + chr(10), ''), connect=False, assets=assets, asset_prefix='../')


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
