"""Prints CITIES for js/heat.js: a cold-day temperature and latitude for each large UK city or town.

MCS's method: the nearest of its 14 weather stations, less 0.6°C for each whole 100 m the place is
above it. Where two stations are about as near (within 10%), this takes the colder, so that a heater
isn't undersized. https://heatloadcalculator.mcscertified.com/docs/reference-sources/design-conditions
"""
import math

STATIONS = {   # latitude, longitude, height in m, 99% temperature
    'Belfast': (54.66, -6.22, 63, -1.5), 'Birmingham': (52.48, -1.69, 96, -3.2), 'Cardiff': (51.40, -3.44, 49, -1.5),
    'Edinburgh': (55.93, -3.34, 57, -3.2), 'Glasgow': (55.91, -4.53, 59, -3.5), 'Leeds': (53.83, -1.20, 8, -1.9),
    'London': (51.48, -0.45, 25, -1.7), 'Manchester': (53.34, -2.15, 88, -2.7), 'Newcastle': (55.02, -1.88, 142, -2.0),
    'Norwich': (52.65, 0.57, 21, -3.1), 'Nottingham': (53.01, -1.25, 117, -2.4), 'Plymouth': (50.35, -4.12, 50, -0.2),
    'Southampton': (50.78, -1.84, 10, -3.4), 'Swindon': (51.76, -1.58, 82, -2.9)}
OWN = {'Belfast': 54.6, 'Birmingham': 52.5, 'Cardiff': 51.5, 'Edinburgh': 55.9, 'Glasgow': 55.9, 'Leeds': 53.8, 'London': 51.5,
       'Manchester': 53.5, 'Newcastle': 55.0, 'Norwich': 52.6, 'Nottingham': 53.0, 'Plymouth': 50.4, 'Southampton': 50.9, 'Swindon': 51.6}
OTHERS = {   # latitude, longitude, rough height of the centre in m
    'Aberdeen': (57.15, -2.10, 30), 'Bournemouth': (50.72, -1.88, 30), 'Bradford': (53.79, -1.75, 130), 'Brighton': (50.82, -0.14, 20),
    'Bristol': (51.45, -2.59, 20), 'Coventry': (52.41, -1.51, 85), 'Derby': (52.92, -1.48, 55), 'Hull': (53.75, -0.34, 5),
    'Leicester': (52.64, -1.13, 65), 'Liverpool': (53.41, -2.98, 30), 'Luton': (51.88, -0.42, 115), 'Milton Keynes': (52.04, -0.76, 100),
    'Northampton': (52.24, -0.90, 75), 'Portsmouth': (50.80, -1.09, 5), 'Reading': (51.45, -0.97, 45), 'Sheffield': (53.38, -1.47, 75),
    'Stoke-on-Trent': (53.00, -2.18, 125), 'Wolverhampton': (52.59, -2.13, 140)}


def km(a, b):
    return 111.2 * math.hypot(a[0] - b[0], (a[1] - b[1]) * math.cos(math.radians((a[0] + b[0]) / 2)))


out = {name: (STATIONS[name][3], lat) for name, lat in OWN.items()}
for name, place in OTHERS.items():
    far = {s: km(place, v) for s, v in STATIONS.items()}
    near = [s for s in far if far[s] <= 1.1 * min(far.values())]
    temp = {s: STATIONS[s][3] - .6 * max(0, (place[2] - STATIONS[s][2]) // 100) for s in near}
    pick = min(temp, key=temp.get)
    out[name] = (round(temp[pick], 1), round(place[0], 1))
    print(f'// {name}: {pick}, {far[pick]:.0f} km' + (f' (of {", ".join(near)})' if len(near) > 1 else ''))
print('export const CITIES={' + ','.join(f"'{n}':[{t:g},{l:g}]" for n, (t, l) in sorted(out.items())) + '};')
