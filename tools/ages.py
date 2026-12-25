"""Makes data/ages/, which js/age.js reads to suggest a building's age from its postcode.

    python3 tools/ages.py CTSOP_4_1.zip POSTCODES.zip

1. "CTSOP4.1", from https://www.gov.uk/government/statistics/council-tax-stock-of-properties-2026
2. "Postcode to OA (2021) to LSOA to MSOA to LAD ... Best Fit Lookup in the UK",
   from https://geoportal.statistics.gov.uk

Each can be the zip as downloaded, or the CSV inside it. It stops if a column can't be found or the
two don't match up, because a wrong guess here would look just like a right one.
"""
import collections, csv, io, json, pathlib, re, shutil, sys, zipfile

OUT = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'ages'
STARTS = [0, 1900, 1919, 1930, 1945, 1955, 1965, 1973, 1983, 1993, 2000, 2009, 2012]   # PERIODS in js/age.js


def tables(path):
    """Every CSV in a zip, or the one CSV given, as (name, reader)."""
    if not zipfile.is_zipfile(path):
        with open(path, encoding='utf-8-sig', errors='replace', newline='') as f:
            yield str(path), csv.reader(f)
        return
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            if name.lower().endswith('.csv'):
                with z.open(name) as f:
                    yield name, csv.reader(io.TextIOWrapper(f, 'utf-8-sig', errors='replace', newline=''))


def period(heading):
    """The place in STARTS that a build period's column belongs, or None."""
    h = heading.lower()
    years = [int(y) for y in re.findall(r'(?:18|19|20)\d\d', h)]
    if not years:
        return None
    if 'pre' in h or 'before' in h:
        return 0
    return max(i for i, start in enumerate(STARTS) if start <= years[0])


def count(cell):
    digits = cell.replace(',', '').strip()
    return int(digits) if digits.isdigit() else 0   # [c] is under five; a dash or blank is none


def read_homes(path):
    for name, rows in tables(path):
        head = next((r for r in rows if len({period(c) for c in r} - {None}) == len(STARTS)), None)
        if not head:
            continue
        columns = [(i, period(c)) for i, c in enumerate(head) if period(c) is not None]
        band = next((i for i, c in enumerate(head) if 'band' in c.lower()), None)
        if band is None:
            sys.exit(f'{name}: no council tax band column in {head}')
        homes = {}
        for row in rows:
            if len(row) < len(head) or row[band].strip().lower() not in ('all', 'total', 'all bands'):
                continue
            code = next((c for c in row if re.fullmatch(r'[EW]01\d{6}', c.strip())), None)
            if code:
                if code in homes:
                    sys.exit(f'{name}: {code} appears twice, so this may hold more than one year')
                homes[code] = [0] * len(STARTS)
                for i, p in columns:
                    homes[code][p] += count(row[i])
        if homes:
            print(f'{name}: build periods for {len(homes):,} small areas')
            return homes
    sys.exit('No table of build periods found')


def read_postcodes(path):
    for name, rows in tables(path):
        head = [c.strip().lower() for c in next(rows, [])]
        if 'pcds' not in head or 'lsoa21cd' not in head:
            continue
        pc, area, ended = head.index('pcds'), head.index('lsoa21cd'), head.index('doterm')
        for row in rows:
            if not row[ended].strip() and re.match(r'[EW]01', row[area]):
                yield row[pc].split(), row[area]
        return
    sys.exit('No table with pcds and lsoa21cd columns found')


homes = read_homes(sys.argv[1])
districts = collections.defaultdict(lambda: collections.defaultdict(list))
found = lost = 0
for (out, inn), area in read_postcodes(sys.argv[2]):
    if area in homes:
        districts[out][area].append(inn)
        found += 1
    else:
        lost += 1
print(f'{found:,} postcodes matched, {lost:,} not')
if found < 20 * lost or not found:
    sys.exit('Too many postcodes have no build periods. The two files may use small areas from different censuses.')

shutil.rmtree(OUT, ignore_errors=True)
OUT.mkdir(parents=True)
for out, areas in districts.items():
    data = [[homes[a], ''.join(sorted(ends))] for a, ends in sorted(areas.items())]
    (OUT / f'{out}.json').write_text(json.dumps(data, separators=(',', ':')))
print(f'{len(districts):,} districts, {sum(f.stat().st_size for f in OUT.iterdir()) / 1e6:.1f} MB')
