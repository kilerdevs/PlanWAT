"""What search engines and link previews see: meta tags, JSON-LD, sitemap, robots, security.txt, the web app manifests, icons and the service worker."""

import datetime as dt
import hashlib
import html
import json
import re
import shutil

from buildcore.common import ASSETS_DIR, BuildError, DATA_DIR, ICONS_DIR, MAP_DIR, MOJE_DIR, OG_IMAGE, POKRYCIE_DIR, PRIVACY_DIR, REPO_URL, SITE_NAME, SRC, SW_FILE, faculty_name, faculty_of

__all__ = ['_json_ld', '_lastmod', 'group_seo', 'index_seo', 'manifest', 'robots_txt', 'security_txt', 'seo_head', 'sitemap_xml', 'write_app']


def robots_txt(base_path, noindex, site_url=''):
    if noindex:  # the dev preview: keep it out of search engines altogether
        return 'User-agent: *\nDisallow: /\n'
    base = base_path.rstrip('/')
    # Crawlers read robots.txt only at the root of a host, so under a base path this file speaks for the site only
    # once it has its own domain; the sitemap line is harmless until then (submit it in Search Console meanwhile).
    return (f'# PlanWAT: nieoficjalne plany zajęć WAT\nUser-agent: *\nAllow: {base}/\n'
            f'Disallow: {base}/{DATA_DIR}/\nDisallow: {base}/dev/\n'
            + (f'\nSitemap: {site_url}/sitemap.xml\n' if site_url else ''))


def _json_ld(data):
    # inside <script>, "</" would end the block early: escape "<" the way JSON allows
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')


def seo_head(site_url, rel, title, description, ld=(), og=()):
    """Social cards, the canonical URL and JSON-LD for the page at <site_url>/<rel>.

    Without a site URL (local and Docker builds) the absolute parts are left out: a relative canonical or
    og:url would be wrong for any copy of the site served from somewhere else. `og` swaps the logo card
    for this page's own: a (path under the site, width, height, alt) tuple, used only when there is a
    site URL to make it absolute with."""
    e = lambda v: html.escape(v, quote=True)  # noqa: E731
    if og and site_url:
        img, w, h, alt = og
        img_url = f'{site_url}/{img}'
        card_type = 'summary_large_image'
    else:
        img_url = f'{site_url}/{OG_IMAGE}' if site_url else ''
        w = h = 512
        alt = f'Logo {SITE_NAME}'
        card_type = 'summary'
    tags = [
        f'<meta property="og:site_name" content="{SITE_NAME}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:locale" content="pl_PL">',
        f'<meta property="og:title" content="{e(title)}">',
        f'<meta property="og:description" content="{e(description)}">',
        f'<meta name="twitter:card" content="{card_type}">',
    ]
    if site_url:
        url = f'{site_url}/{rel}'
        tags[:0] = [f'<link rel="canonical" href="{e(url)}">']
        tags += [f'<meta property="og:url" content="{e(url)}">',
                 f'<meta property="og:image" content="{e(img_url)}">',
                 f'<meta property="og:image:width" content="{w}">',
                 f'<meta property="og:image:height" content="{h}">',
                 f'<meta property="og:image:alt" content="{e(alt)}">']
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
    entries = [('', newest), (f'{MAP_DIR}/', None), (f'{PRIVACY_DIR}/', None), (f'{POKRYCIE_DIR}/', None),
               (f'{MOJE_DIR}/', None)]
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
        # the app opens at the group; its scope is the whole site so the map and the front page stay inside it.
        # "Następne zajęcia" carries #nastepne, which the group page spends on a jump to the next class.
        (out / group / 'manifest.webmanifest').write_text(manifest(f'PlanWAT · {group}', group, '../', '../', [
            ('Mój plan', './'), ('Następne zajęcia', './#nastepne'), ('Mapa kampusu', f'../{MAP_DIR}/')]), encoding='utf-8')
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
