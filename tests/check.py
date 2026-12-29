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
    page.add_init_script("""window.shift = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) window.shift += e.value })
        .observe({type: 'layout-shift', buffered: true})""")
    page.goto(URL)
    page.wait_for_function("() => document.getElementById('big').textContent")

    # A room worked out by hand: 0.55 x 17.6 x 20, 2.8 x 2.4 x 20, 0.15 x 20 x 20 and 0.33 x 40 x 20 watts
    for k, v in dict(L=4, W=4, H=2.5, Ti=21, To=1, gD=2.4, Uw=.55).items():
        page.fill('#' + k, str(v))
    for k, v in dict(wA='out', wB='heat', wC='heat', wD='out', glass='2.8', ceil='0', floor='heated', ach='1').items():
        page.select_option('#' + k, v)
    assert '652 watts' in page.inner_text('#sub'), page.inner_text('#sub')

    # The answer written into the page is the one it works out, so nothing jumps as it loads
    fresh = browser.new_page(viewport={'width': 390, 'height': 844})
    fresh.route('**/*', lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    fresh.route('**/main.js', lambda r: r.abort())
    fresh.goto(URL)
    written = [fresh.inner_text('#' + i) for i in ('bigN', 'sub', 'range')]
    fresh.unroute('**/main.js')
    fresh.goto(URL)
    fresh.wait_for_selector('#loss .b')
    assert written == [fresh.inner_text('#' + i) for i in ('bigN', 'sub', 'range')], written
    fresh.close()
    assert page.evaluate('shift') < .05, page.evaluate('shift')

    # Every control has a name, and every explained term can be reached with Tab
    assert page.evaluate("""[...document.querySelectorAll('input:not([hidden]),select,textarea')].every(e => e.labels.length)
        && [...document.querySelectorAll('abbr')].every(a => a.title && a.tabIndex === 0 && !a.closest('a'))""")
    # Screen readers hear the answer once, after typing stops
    page.wait_for_function("() => document.getElementById('said').textContent.includes('Heating: 2,220 BTU/h')")

    # Feet change what's shown, not the answer
    page.click('#units')
    assert page.input_value('#L') == '13.12' and '652 watts' in page.inner_text('#sub')
    page.click('#units')

    # Impossible input is marked and ignored
    page.fill('#L', '')
    assert page.get_attribute('#L', 'aria-invalid') == 'true' and '652 watts' in page.inner_text('#sub')
    assert 'from 1 to 30' in page.inner_text('#L-e') and page.get_attribute('#L', 'aria-describedby') == 'L-e'
    page.fill('#L', '4')
    assert page.locator('#L-e').count() == 0

    # Settings are kept, and bars have widths under the security policy
    page.reload()
    page.wait_for_function("() => document.getElementById('big').textContent")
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

    # Rooms saved before each wall had its own windows
    old = page.evaluate("""async () => { const {upToDate} = await import('./js/rooms.js'), {facing} = await import('./js/cool.js');
        const o = upToDate({wA: 'heat', wB: 'heat', wC: 'out', wD: 'out', Aw: 1.8, face: '225'}); return [o.gC, o.gD, facing(o).C, facing(o).D] }""")
    assert old == [1.8, 0, 225, 135], old

    # A year's heating. With no free heat used up and no breaks, it's just degree days: check against SAP's own steps
    y = page.evaluate("""async () => { const {year, wallSun, PLACE} = await import('./js/year.js'), {BASE, CITIES, calc} = await import('./js/heat.js');
        const k = o => year({...BASE, ...o});
        return {base: k({}), all: k({hrs: 24}), none: k({hrs: 0}).kwh, cold: k({place: 'Aberdeen'}).kwh, warm: k({place: 'Plymouth'}).kwh, elec: k({src: 'elec'}).kwh,
                north: k({turn: '270'}).kwh, south: k({turn: '90'}).kwh, H: calc({...BASE, Ti: 1, To: 0}).total,
                sun: [0, 90, 180].map(f => wallSun(0, 0, f)), midsummer: wallSun(0, 5, 180), places: Object.keys(CITIES).every(c => PLACE[c] in Object.fromEntries([...Array(22).keys()].map(i => [i, 1])))} }""")
    assert y['places'] and y['none'] == 0 and y['cold'] > y['base']['kwh'] > y['warm'], y
    assert y['north'] > y['south'] and y['all']['kwh'] > y['base']['kwh'], y      # an unsunny window, and heating all day, use more
    assert abs(y['elec'] / y['base']['kwh'] - .85) < 1e-9, y
    january = .024 * 31 * y['H'] * (21 - 4.7) / .85
    assert .7 * january < y['all']['months'][0] < january, (january, y)          # free heat takes a slice off
    assert y['base']['months'][5:9] == [0] * 4
    assert 8 < y['sun'][0] < 15 and 40 < y['sun'][2] < 55 and y['sun'][0] < y['sun'][1] < y['sun'][2], y  # SAP: about 11, 20 and 47 in January
    page.click('text=1930s semi, living room')
    assert page.inner_text('#yearCost') == f"£{round(y['base']['cost'])} a year" and page.locator('#months .b').count() == 8

    # Room types set the usual temperature, which follows the building's age unless changed by hand
    page.click('text=1930s semi, living room')
    page.select_option('#kind', 'bathroom')
    assert page.input_value('#Ti') == '22'
    page.select_option('#kind', 'bedroom')
    assert page.input_value('#Ti') == '18'
    page.select_option('#age', '10')
    assert page.input_value('#Ti') == '21'
    page.fill('#Ti', '19')
    page.select_option('#age', '2')
    page.select_option('#kind', 'other')
    assert page.input_value('#Ti') == '19'

    # One tap adds a window, in feet too
    page.click('#winD [data-add="0"]')
    page.click('#winD >> text=+ Medium')
    page.click('#winD >> text=+ Small')
    assert page.input_value('#gD') == '1.9'
    page.click('#units')
    page.click('#winD >> text=+ Small')
    assert page.input_value('#gD') == '25.8'
    page.click('#units')
    assert page.input_value('#gD') == '2.4'

    # Radiators, against Stelrad's own table: 600 x 1000 double is 1732 W and single 923 W at 50 degrees
    size = page.evaluate("""async () => { const {radiator: r, nextSize: n} = await import('./js/sizes.js');
        return [r(1732, 50, 'double'), r(1733, 50, 'double'), r(923, 50, 'single'), r(5000, 50, 'double'), r(866, 30, 'double'), r(9000, 50, 'single', 1), r(0, 50, 'double'),
                n(9000, 'split'), n(9010, 'split'), n(15000, 'hose')] }""")
    assert size == [{'count': 1, 'mm': 1000}, {'count': 1, 'mm': 1100}, {'count': 1, 'mm': 1000}, {'count': 2, 'mm': 1600}, {'count': 1, 'mm': 1000}, None, None, 9000, 12000, 0], size

    # A room with nothing to the outside has no draughts, and doesn't break the yearly sum
    page.click('text=1930s semi, living room')
    page.select_option('#floor', 'heated')
    page.select_option('#wD', 'cold')
    assert 'Draughts' not in page.inner_text('#loss') and 'Walls next to unheated spaces' in page.inner_text('#loss')
    page.select_option('#wD', 'heat')
    assert 'heated room on every side' in page.inner_text('#range') and page.inner_text('#yearCost') == '£0 a year' and 'NaN' not in page.inner_text('main')
    page.click('[data-m=cool]')
    assert 'Draughts' not in page.inner_text('#loss') and 'NaN' not in page.inner_text('main')
    page.click('[data-m=heat]')
    page.select_option('#floor', 'solid')
    assert 'Draughts' in page.inner_text('#loss')

    # Every city sets its temperature, and one saved by an older version is let go without changing it
    names = page.eval_on_selector_all('#city option', 'o => o.map(x => x.value).filter(Boolean)')
    assert len(names) == 32 and names == sorted(names)
    page.select_option('#city', 'Bradford')
    assert page.input_value('#To') == '-2.5'
    page.evaluate("localStorage.setItem('room-heat', JSON.stringify({...JSON.parse(localStorage.getItem('room-heat')), city: '-3.20', To: -3.2, place: undefined}))")
    page.reload()
    page.wait_for_function("() => document.getElementById('big').textContent")
    assert (page.input_value('#city'), page.input_value('#To')) == ('', '-3.2')
    assert 'average UK year' in page.inner_text('#yearSub')
    page.select_option('#city', 'Leeds')
    page.fill('#To', '-5')
    assert page.input_value('#city') == '' and 'in Leeds' in page.inner_text('#yearSub')

    # Stone and cob walls, by hand: 2.0 and 0.8 in place of 1.5 for cavity walls
    page.click('text=1930s semi, living room')
    page.fill('#epc', 'Wall\tSandstone or limestone, as built, no insulation (assumed)')
    page.click('#read')
    assert page.input_value('#wall') == 'sand'

    # Cooling. The sun sums: symmetrical at midday, and a west wall gets the afternoon
    sun = page.evaluate("""async () => { const {sun} = await import('./js/cool.js');
        return {noon: sun(12, 51.5, null), night: sun(1, 51.5, null), east: sun(9, 51.5, 90), west: sun(15, 51.5, 270), north: sun(12, 51.5, 0)} }""")
    assert 850 < sun['noon'] < 1000 and sun['night'] == 0 and abs(sun['east'] - sun['west']) < .01 and sun['north'] < 200, sun
    page.click('[data-m=cool]')
    assert page.is_visible('#Tc') and not page.is_visible('#Ti') and 'sunny 30°C day' in page.inner_text('#sub')
    watts = lambda: int(page.inner_text('#sub').split(' watts')[0].replace(',', ''))
    bare = watts()
    page.select_option('#shade', '0.24')
    shaded = watts()
    page.fill('#people', '3')
    assert shaded < bare and abs(watts() - shaded - 115) <= 1   # one more person is 115 W
    page.fill('#gD', '0')
    page.fill('#kit', '1000')
    busy = watts()
    page.fill('#kit', '0')
    assert abs(busy - watts() - 1000) <= 1
    # Turning one wall turns them all: from above, clockwise, they run A, D, C, B
    page.select_option('#wA', 'out')
    page.select_option('#fA', '45')
    assert page.input_value('#fD') == '135' and not page.is_visible('#winB')
    page.select_option('#fD', '180')
    assert page.input_value('#fA') == '90'

    # Windows on two walls: each lets in its own sun, and heating doesn't mind which wall they're on
    two = page.evaluate("""async () => { const {cool, sun} = await import('./js/cool.js'), {calc, BASE} = await import('./js/heat.js');
        const room = {...BASE, L: 4, W: 4, wA: 'out', turn: '90', people: 0, kit: 0}, at = o => ({...room, ...o});
        const [d, a, both] = [{gA: 0, gD: 2}, {gA: 2, gD: 0}, {gA: 1, gD: 1}].map(at);
        return {heat: [d, a, both].map(s => calc(s).total), clock: [d, a, both].map(s => cool(s).clock),
                parts: cool(both).p.sun, over: calc(at({gA: 11, gD: 0})).over, fits: calc(at({gA: 6, gD: 6})).over} }""")
    assert max(two['heat']) - min(two['heat']) < .001, two
    assert two['clock'][1] < two['clock'][0], two   # an east window peaks before a south one
    assert two['over'] and not two['fits'], two     # each wall has 10 m2 of room

    # Rooms are saved, added up and kept, and a name can't be markup
    page.click('[data-m=heat]')
    page.click('text=New-build bedroom')
    for name in ('<b>Den</b>', 'Study', 'study'):
        page.fill('#roomName', name)
        page.click('#roomForm button')
    one = int(page.inner_text('#rooms li span >> nth=0').split(' ')[0].replace(',', ''))
    assert page.locator('#rooms li').count() == 2 and page.inner_text('#rooms b >> nth=0') == '<b>Den</b>'
    page.click('text=1930s semi, living room')
    page.reload()
    page.wait_for_function("() => document.getElementById('big').textContent")
    assert page.locator('#rooms li').count() == 2
    both = int(page.inner_text('#roomSum').split(' ')[1].replace(',', ''))
    assert abs(both - 2 * one) <= 10, (one, both)
    page.click('[aria-label="Open study"]')
    assert page.input_value('#L') == '3.4'
    page.click('[aria-label="Remove study"]')
    assert page.locator('#rooms li').count() == 1

    # Everything goes into a file, and comes back from it
    page.fill('#L', '5.5')
    with page.expect_download() as d:
        page.click('#toFile')
    saved = pathlib.Path(d.value.path()).read_bytes()
    assert d.value.suggested_filename.startswith('btu-calculator-20') and json.loads(saved)['rooms'][0]['name'] == '<b>Den</b>'
    page.fill('#L', '3')
    page.click('[aria-label="Remove <b>Den</b>"]')
    page.fill('#roomName', 'Kitchen')
    page.click('#roomForm button')
    give = lambda data: page.set_input_files('#file', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': data})
    give(saved)
    page.wait_for_function("() => document.getElementById('fileSaid').textContent.includes('It had 1 room.')")
    assert page.input_value('#L') == '5.5' and page.locator('#rooms li').count() == 2
    for bad in (b'hello', b'{"rooms": []}', b'null'):
        give(bad)
        page.wait_for_function("() => document.getElementById('fileSaid').textContent.includes('Nothing has changed')")
    # A file with nonsense in it can't break the page
    odd = json.loads(saved)
    odd['settings'].update(L=1e9, wall='<img>', city='constructor', turn='7', gD='x', H=None)
    odd['rooms'] = [{'name': 'Odd', 'room': {'L': -5, 'age': '99', 'glass': 'x'}}, {'name': 5}, None]
    give(json.dumps(odd).encode())
    page.wait_for_function("() => document.getElementById('fileSaid').textContent.includes('It had 1 room.')")
    assert page.input_value('#L') == '4' and 'NaN' not in page.inner_text('main') and page.locator('#rooms li').count() == 3

    assert page.evaluate('document.documentElement.scrollWidth') <= 360, 'the page scrolls sideways'
    assert not problems, problems
    browser.close()
print('All checks passed.')
