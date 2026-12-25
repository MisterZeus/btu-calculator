"""Opens the page in Chromium and checks it. Needs Playwright: python3 tests/check.py"""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/'

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 360, 'height': 780})
    problems = []
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.on('pageerror', lambda e: problems.append(str(e)))
    page.on('console', lambda m: 'Security Policy' in m.text and problems.append(m.text))
    page.goto(URL)
    page.wait_for_function("document.getElementById('big').textContent")

    # A room worked out by hand: 0.55 x 17.6 x 20, 2.8 x 2.4 x 20, 0.15 x 20 x 20 and 0.33 x 40 x 20 watts
    for k, v in dict(L=4, W=4, H=2.5, Ti=21, To=1, Aw=2.4, Uw=.55).items():
        page.fill('#' + k, str(v))
    for k, v in dict(wA='out', wB='heat', wC='heat', wD='out', glass='2.8', ceil='0', floor='heated', ach='1').items():
        page.select_option('#' + k, v)
    assert '652 watts' in page.inner_text('#sub'), page.inner_text('#sub')

    # Feet change what's shown, not the answer
    page.click('#units')
    assert page.input_value('#L') == '13.12' and '652 watts' in page.inner_text('#sub')
    page.click('#units')

    # Impossible input is marked and ignored
    page.fill('#L', '')
    assert page.get_attribute('#L', 'aria-invalid') == 'true' and '652 watts' in page.inner_text('#sub')
    page.fill('#L', '4')

    # Settings are kept, and bars have widths under the security policy
    page.reload()
    page.wait_for_function("document.getElementById('big').textContent")
    assert '652 watts' in page.inner_text('#sub')
    assert page.evaluate("document.querySelector('#loss i').offsetWidth") > 200

    # A certificate
    page.click('text=Top-floor bedroom')
    page.fill('#epc', 'Wall\tSolid brick, as built, no insulation (assumed)\nRoof\tPitched, 270 mm loft insulation\nWindow\tSingle glazed\nFloor\tSuspended, no insulation (assumed)')
    page.click('#read')
    got = {k: page.input_value('#' + k) for k in ('wall', 'ceil', 'glass', 'floor')}
    assert got == dict(wall='solid', ceil='0.16', glass='4.8', floor='heated'), got

    # Tapping a wall changes what's behind it
    page.click('text=1930s semi, living room')
    page.locator('#pic [data-w=C]').dispatch_event('click')
    assert page.input_value('#wC') == 'cold'

    assert page.evaluate('document.documentElement.scrollWidth') <= 360, 'the page scrolls sideways'
    assert not problems, problems
    browser.close()
print('All checks passed.')
