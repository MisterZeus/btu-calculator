"""Opens the page in Chromium and checks it. Needs Playwright: python3 tests/check.py"""
import functools, http.server, json, pathlib, shutil, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/'



def check_ages_tool():
    """Runs tools/ages.py, in a copy of the folder, on small made-up files."""
    with tempfile.TemporaryDirectory() as d:
        d = pathlib.Path(d)
        (d / 'tools').mkdir()
        shutil.copy(ROOT / 'tools' / 'ages.py', d / 'tools')
        periods = ['pre_1900', '1900_1918', '1919_1929', '1930_1939', '1945_1954', '1955_1964', '1965_1972', '1973_1982',
                   '1983_1992', '1993_1999', '2000_2008', *map(str, range(2009, 2027))]
        def row(code, band, **n):
            return ','.join(['LSOA', code, band, *(n.get('p' + x, '0') for x in periods), '10', '"1,000"'])
        (d / 'homes.csv').write_text('\n'.join([
            ','.join(['geography', 'ecode', 'band', *('bp_' + x for x in periods), 'bp_unknown', 'all_properties']),
            row('E01000001', 'A', p1930_1939='90'), row('E01000001', 'All', p1930_1939='"1,200"', p2011='[c]', p2012='20', p2026='30'),
            row('E01000002', 'All', ppre_1900='300'), row('E02000001', 'All', ppre_1900='999')]))
        (d / 'pc.csv').write_text('pcds,doterm,lsoa21cd\nZZ1 1AB,,E01000001\nZZ1 1AA,,E01000001\nZZ1 2AA,,E01000002\nZZ1 9ZZ,202001,E01000002\nEH1 1AA,,S01000001\n')
        run = lambda: subprocess.run([sys.executable, d / 'tools' / 'ages.py', d / 'homes.csv', d / 'pc.csv'], capture_output=True, text=True)
        r = run()
        assert r.returncode == 0, r.stdout + r.stderr
        assert json.loads((d / 'data' / 'ages' / 'ZZ1.json').read_text()) == [
            [[0, 0, 0, 1200, 0, 0, 0, 0, 0, 0, 0, 0, 50], '1AA1AB'], [[300] + [0] * 12, '2AA']]
        assert [f.name for f in (d / 'data' / 'ages').iterdir()] == ['ZZ1.json']
        (d / 'pc.csv').write_text('pcds,doterm,lsoa21cd\nZZ1 1AB,,E01999999\n')
        assert run().returncode != 0, 'files that do not match up should stop it'


check_ages_tool()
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

    # Building ages, from a made-up district
    asked = []
    def district(route):
        asked.append(route.request.url)
        route.fulfill(json=[[[0, 0, 0, 300, 0, 100, 0, 0, 0, 0, 0, 0, 0], '1AA1AB'], [[0] * 13, '2AA']])
    page.route('**/data/ages/M99.json', district)
    page.fill('#pc', 'm99 1ab')
    page.press('#pc', 'Enter')
    page.click('text=1930–1939, 75% of homes')
    assert (page.input_value('#age'), page.input_value('#wall')) == ('2', 'auto')
    assert asked == [URL + 'data/ages/M99.json'], asked   # only the first half of the postcode
    for typed, said in {'M99 2AA': 'don’t say when', 'M99 3AA': 'isn’t in the records', 'EH1 1AA': 'Scotland', 'M99': 'full postcode'}.items():
        page.fill('#pc', typed)
        page.press('#pc', 'Enter')
        page.wait_for_function('t => document.getElementById("pcOut").textContent.includes(t)', arg=said)

    # Tapping a wall changes what's behind it
    page.click('text=1930s semi, living room')
    page.locator('#pic [data-w=C]').dispatch_event('click')
    assert page.input_value('#wC') == 'cold'

    assert page.evaluate('document.documentElement.scrollWidth') <= 360, 'the page scrolls sideways'
    assert not problems, problems
    browser.close()
print('All checks passed.')
