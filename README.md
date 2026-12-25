# BTU Calculator

Works out how much heating or cooling a room in a UK home needs, in BTU per hour and watts, shows
where heat gets out or in, and compares ways to cut it. It's at <https://greeky.org/btu-calculator/>.

Everything runs in the browser, and nothing you enter is sent anywhere. No build step. ES modules need HTTP, so to run it locally:

```sh
python3 -m http.server
# then open http://localhost:8000
```

## Code layout

| File | Role |
|---|---|
| `js/heat.js` | The heating sums, the U-value tables, and the starting rooms. No DOM |
| `js/age.js` | Suggests a building's age from its postcode. No DOM |
| `js/cool.js` | The cooling sums, with sunshine through the day. No DOM |
| `js/year.js` | A year's heating, month by month. No DOM |
| `js/epc.js` | Reads a pasted energy certificate. No DOM |
| `js/room.js` | Draws the cutaway room |
| `js/sizes.js` | Radiator, air conditioner and window sizes. No DOM |
| `js/file.js` | Everything entered, as a file. No DOM |
| `js/rooms.js` | Rooms saved in the browser |
| `js/main.js` | The controls and the results |
| `js/abbr-tips.js`, `js/csp-report.js` | Shared with the other greeky.org projects |
| `tests/check.py` | Checks, in Chromium through Playwright |
| `tools/ages.py` | Makes `data/ages/`, the building ages by postcode district |
| `tools/cities.py` | Works out the cold-day temperature for each city |
| `tools/pictures.py` | Makes the link picture, and the preview on greeky.org |

[PLAN.md](PLAN.md) has the method, its sources and what's planned.

## Licence

[Mozilla Public License 2.0](LICENSE)
