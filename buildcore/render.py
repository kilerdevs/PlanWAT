"""The pages themselves: group, index, map, privacy and 404, from the templates in src/."""

import collections
import html
import re

from buildcore.assets import APP_CSP, MAP_APP_CSP, MAP_CSP, finish, merge_csp
from buildcore.common import FACULTIES, MAP_DIR, POLACZ_DIR, PRIVACY_DIR, SITE_NAME, _date, _stamp, faculty_of, plural_grup
from buildcore.seo import _json_ld, group_seo, index_seo, seo_head

__all__ = ['INTAKE_RE', 'MAP_DESCRIPTION', 'MAP_TITLE', 'POLACZ_DESCRIPTION', 'POLACZ_TITLE', 'PRIVACY_DESCRIPTION', 'PRIVACY_TITLE', 'STAR_SVG', 'plural_wydzial', 'render_404', 'render_group', 'render_index', 'render_map', 'render_polacz', 'render_privacy', 'term_label', 'term_switch']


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


def render_group(template, ics_js, term, refreshed=None, terms=(), assets=None, site_url='', og=(), history=False):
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
        '@@SEO@@': seo_head(site_url, f'{m["group"]}/', title, description, [crumbs], og),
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
        '@@QR@@': '' if site_url else ' hidden',
        '@@HISTORY@@': '' if history else ' hidden',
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

POLACZ_TITLE = f'Połącz plany grup WAT | {SITE_NAME}'
POLACZ_DESCRIPTION = ('Połącz plany do czterech grup z tego samego semestru w jeden: zajęcia wspólne i kolizje, '
                    'tygodnie semestru i eksport do kalendarza. Wszystko w Twojej przeglądarce, bez logowania.')


PRIVACY_TITLE = f'Prywatność i zasady · {SITE_NAME}'
PRIVACY_DESCRIPTION = 'Jakie dane przetwarza PlanWAT (żadnych kont ani śledzenia), zasady korzystania i kontakt.'


def render_map(template, ics_js, campus_js, places_js, assets=None, site_url=''):
    page = template.replace('@@ICS_JS@@', ics_js).replace('@@CAMPUS_JS@@', campus_js).replace('@@PLACES_JS@@', places_js)
    page = page.replace('@@SEO@@', seo_head(site_url, f'{MAP_DIR}/', MAP_TITLE, MAP_DESCRIPTION))
    page = page.replace('@@TITLE@@', html.escape(MAP_TITLE)).replace('@@DESCRIPTION@@', html.escape(MAP_DESCRIPTION, quote=True))
    return finish(page, connect=True, extra=merge_csp(MAP_APP_CSP, MAP_CSP), assets=assets, asset_prefix='../')


def render_polacz(template, ics_js, merge_js, assets=None, site_url=''):
    # the merged timetable lives entirely in the browser: the page fetches the groups' plan.ics files
    # and merges them there, so like the group pages it may connect to its own origin
    page = template.replace('@@ICS_JS@@', ics_js).replace('@@MERGE_JS@@', merge_js)
    page = page.replace('@@SEO@@', seo_head(site_url, f'{POLACZ_DIR}/', POLACZ_TITLE, POLACZ_DESCRIPTION))
    page = page.replace('@@TITLE@@', html.escape(POLACZ_TITLE)).replace('@@DESCRIPTION@@', html.escape(POLACZ_DESCRIPTION, quote=True))
    return finish(page, connect=True, extra=MAP_APP_CSP, assets=assets, asset_prefix='../')


def render_privacy(template, site_url='', assets=None):
    # the notice runs no script at all: it follows the system theme through CSS only (no stored choice)
    page = template.replace('@@SEO@@', seo_head(site_url, f'{PRIVACY_DIR}/', PRIVACY_TITLE, PRIVACY_DESCRIPTION))
    page = page.replace('@@TITLE@@', html.escape(PRIVACY_TITLE)).replace('@@DESCRIPTION@@', html.escape(PRIVACY_DESCRIPTION, quote=True))
    return finish(page.replace('@@THEME_HEAD@@' + chr(10), ''), connect=False, assets=assets, asset_prefix='../')


def render_404(template, base_path, assets=None):
    # served at any depth, so its font is named from the site root
    base = html.escape(base_path.rstrip('/'), quote=True)
    page = template.replace('@@BASE@@', base).replace('@@BASE_JSON@@', _json_ld(base_path.rstrip('/')))
    return finish(page, connect=True, assets=assets, asset_prefix=base + '/')
