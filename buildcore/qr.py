"""The group page's QR code: the build draws a page's public URL as an SVG, sharp at any size.

The encoder is python-qrcode, vendored in vendor/qrcode (BSD-3-Clause, see THIRD-PARTY-NOTICES.md);
everything around it is the standard library. The import stays lazy and the path setup harmless, so
`import build` keeps working where vendor/ is absent (the crawler image carries buildcore/ but never
generates codes: only the site build, with --site-url, asks for one).
"""
import re
import sys

from buildcore.common import ROOT, BuildError

# vendor/qrcode sits at the repository root, next to build.py; the build may run from anywhere, so
# the root goes on the path here rather than trusting the caller's working directory.
_VENDOR = ROOT / 'vendor'
if str(_VENDOR) not in sys.path:
    sys.path.insert(0, str(_VENDOR))

# The "Kod QR" dialog shows the code at 290 px; the same number is the file's intrinsic size, so a
# browser opened straight on qr.svg draws it at a sensible scale too.
_WIDTH_PX = 290
# the logo in the middle of the code: the site's own icon, the same file the home screen gets
_LOGO = ROOT / 'src' / 'icons' / 'icon.svg'

__all__ = ['qr_svg']


def qr_svg(url):
    """The page at `url` as a QR code in SVG: black modules on white with the standard quiet zone, one
    <path> like the encoder's SvgPathImage draws, and the PlanWAT logo in the middle. The logo hides a few
    modules, so the code carries the highest error correction (H, 30%) to read through it. Deterministic:
    the same url always produces the same bytes (a golden file pins them, so an encoder change is noticed)."""
    try:
        import qrcode
        import qrcode.image.svg  # the package's image/ init is empty; pil.py would need Pillow
    except ImportError as err:
        raise BuildError(f'vendor/qrcode is missing, and the build needs it for QR codes: {err}') from err
    qr = qrcode.QRCode(error_correction=qrcode.ERROR_CORRECT_H, box_size=10, border=4)
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
    svg = img.to_string().decode('ascii')
    # the encoder sizes the file in millimetres (its viewBox is the module grid); the page scales the
    # code with CSS anyway, so the file carries pixels for anyone opening it directly
    svg = re.sub(r'(width|height)="[\d.]+mm"', rf'\1="{_WIDTH_PX}"', svg)
    n = qr.modules_count + 2 * qr.border  # the viewBox side, in modules
    side = round(n * 0.22)  # the logo: about 5% of the code's area, well inside what H recovers
    at = (n - side) / 2
    logo = _LOGO.read_text(encoding='utf-8').strip()
    logo = logo.replace('<svg ', f'<svg x="{at:g}" y="{at:g}" width="{side}" height="{side}" ', 1)
    # white under the whole code (it prints and shows on dark screens as scanned) and a white margin round the logo
    back = f'<rect width="{n}" height="{n}" fill="#fff"/>'
    pad = f'<rect x="{at - 1:g}" y="{at - 1:g}" width="{side + 2}" height="{side + 2}" rx="2" fill="#fff"/>'
    svg = svg.replace(' />', '/>')  # ElementTree's empty-tag spacing differs between Python versions; the golden file must not
    head, rest = svg.split('<path', 1)
    return head + back + '<path' + rest.replace('</svg>', pad + logo + '</svg>')
