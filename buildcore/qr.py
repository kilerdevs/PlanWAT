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

__all__ = ['qr_svg']


def qr_svg(url):
    """The page at `url` as a QR code in SVG: black modules on a transparent background, the
    standard quiet zone, one <path> like the encoder's SvgPathImage draws. Deterministic: the same
    url always produces the same bytes (a golden file pins them, so an encoder change is noticed)."""
    try:
        import qrcode
        import qrcode.image.svg  # the package's image/ init is empty; pil.py would need Pillow
    except ImportError as err:
        raise BuildError(f'vendor/qrcode is missing, and the build needs it for QR codes: {err}') from err
    qr = qrcode.QRCode(error_correction=qrcode.ERROR_CORRECT_M, box_size=10, border=4)
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
    svg = img.to_string().decode('ascii')
    # the encoder sizes the file in millimetres (its viewBox is the module grid); the page scales the
    # code with CSS anyway, so the file carries pixels for anyone opening it directly
    return re.sub(r'(width|height)="[\d.]+mm"', rf'\1="{_WIDTH_PX}"', svg)
