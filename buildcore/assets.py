"""The shared files: content-hashed assets/, the CSP they pin, and the fonts."""

from pathlib import Path
import base64
import hashlib
import re
import textwrap

from buildcore.common import ASSETS_DIR, BuildError, SRC

__all__ = ['APP_CSP', 'AssetHub', 'FONTS', 'MAP_APP_CSP', 'MAP_CSP', '_sha', 'csp', 'externalize', 'finish', 'font_faces', 'included', 'inline_hashes', 'merge_csp', 'themed']

# Inter, served from the site's own assets/ (src/fonts/, SIL OFL 1.1) in the two subsets Polish text needs. It sits
# behind SF Pro in every font stack, so the unicode-range rules let a browser fetch only what it actually draws with it,
# and Apple devices nothing at all.
FONTS = (
    ('inter-latin', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, '
                    'U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'),
    ('inter-latin-ext', 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, '
                        'U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF'),
)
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


def merge_csp(*extras):
    out = {}
    for extra in extras:
        for name, sources in extra.items():
            out[name] = out.get(name, []) + [s for s in sources if s not in out.get(name, [])]
    return out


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


def included(page):
    """The template with each line `@@INCLUDE <file under src/>@@` replaced by that file, indented like the line.
    The parts share one scope and one cascade, so their order in the template is part of the code."""
    page = re.sub(r'^( *)@@INCLUDE ([\w/.-]+)@@$', lambda m: textwrap.indent(
        (SRC / m.group(2)).read_text(encoding='utf-8').rstrip('\n'), m.group(1)), page, flags=re.M)
    if '@@INCLUDE' in page:
        raise BuildError('an @@INCLUDE must stand alone on its line of the template, never inside an included file')
    return page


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
