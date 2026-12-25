"""Makes og-image.png here, and the preview animation and its still in the folder given.

    python3 tools/pictures.py ../misterzeus.github.io/images
"""
import functools, http.server, io, pathlib, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1])
HOLD, MOVE, TWEENS = 1500, 70, 8


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/tools/pictures.html'
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 664, 'height': 496})
    page.goto(url)
    page.wait_for_function('!!window.frame')
    shot = lambda: Image.open(io.BytesIO(page.screenshot())).convert('RGB')
    frames, times = [], []
    for i in range(4):
        for k in range(TWEENS):
            page.evaluate('([i, f]) => frame(i, f)', [i, k / TWEENS])
            frames.append(shot())
            times.append(MOVE if k else HOLD)
    frames[0].save(OUT / 'btu-calculator.webp', save_all=True, append_images=frames[1:], duration=times, loop=0, quality=80, method=6)
    frames[0].quantize(64).save(OUT / 'btu-calculator-still.png')
    page.set_viewport_size({'width': 1200, 'height': 630})
    page.evaluate('og()')
    shot().quantize(128).save(ROOT / 'og-image.png')
    browser.close()
