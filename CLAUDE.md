# CLAUDE.md

BTU Calculator is a heating and cooling calculator for rooms in UK homes. Read [PLAN.md](PLAN.md) for the
method, sources and plans, and record new decisions there. [README.md](README.md) has the code map.

- No build step. Serve the folder (`python3 -m http.server`); ES modules don't load from `file://`.
- Every figure comes from `js/heat.js`, `js/cool.js` and `js/year.js`. Keep them metric, in watts, and free of DOM code.
- Each U-value or allowance needs a source, or must be called typical or rough on the page.
- The page has a strict Content-Security-Policy: no inline styles or scripts, including in HTML made by scripts. Set styles through the CSSOM.
- Plain English, British spelling. Explain terms with `<abbr title>`.
- What people enter stays on their device.
- Keep `abbr-tips.js` and `csp-report.js` in step with MisterZeus/sound-intact.
- The price cap rates change every three months: update `BASE.price` and `BASE.pe` in `js/heat.js`, the two rates in `js/main.js` and the note in `index.html`.
- Words or controls for one mode only have the class `heat` or `cool`.
- A setting that belongs to a room goes in `ROOM` in `js/rooms.js` as well as `BASE`, so that it's saved with the room.
- The hero's answer is also written into `index.html`, so that nothing jumps while loading. If the starting room's answer changes, the checks say so: update it.
- Anything read from storage or a file goes through `fit()` in `js/main.js`, which drops what's out of range. A new choice needs its values in `PICK` or `OPT`.
- An `<abbr>` made by a script needs `tabindex="0"`. Don't put one inside a link: tapping it would follow the link.
- A new module needs a `modulepreload` line in `index.html`.
- Run `python3 tests/check.py` before pushing.
