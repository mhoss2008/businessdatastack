"""Capture a screenshot of every product app for product cards, the menu and product pages.

Usage (from site/):  npm run build && python3 scripts/screenshots.py [slug ...]
Needs: pip install playwright pillow && playwright install chromium
Each product in src/data/products.ts must have a screenshot; this regenerates them all.
"""
import functools, http.server, re, socketserver, sys, threading, pathlib
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'src/data/products.ts').read_text()
products = re.findall(r"slug: '([a-z0-9-]+)', appView: '([a-z0-9-]+)'", src)
if sys.argv[1:]: products = [x for x in products if x[0] in sys.argv[1:]]  # only the named products
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
handler = functools.partial(Quiet, directory=str(ROOT / "dist"))
httpd = socketserver.TCPServer(('127.0.0.1', 0), handler)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
out = ROOT / 'public/screens'; out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    for slug, view in products:
        pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        pg.goto(f'http://127.0.0.1:{port}/products/{slug}/app/?embed=1#{view}')
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(700)
        pg.add_style_tag(content='.banner{display:none!important}')
        png = pg.screenshot()
        Image.open(BytesIO(png)).convert('RGB').save(out / f'{slug}.webp', 'WEBP', quality=84, method=6)
        print('saved', slug)
        pg.close()
    b.close()
httpd.shutdown()
