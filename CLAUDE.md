# CLAUDE.md

BTU Calculator is a heat loss calculator for rooms in UK homes. Read [PLAN.md](PLAN.md) for the
method, sources and plans, and record new decisions there. [README.md](README.md) has the code map.

- No build step. Serve the folder (`python3 -m http.server`); ES modules don't load from `file://`.
- Every figure comes from `js/heat.js`. Keep it metric, in watts, and free of DOM code.
- Each U-value or allowance needs a source, or must be called typical or rough on the page.
- The page has a strict Content-Security-Policy: no inline styles or scripts, including in HTML made by scripts. Set styles through the CSSOM.
- Plain English, British spelling. Explain terms with `<abbr title>`.
- What people enter stays on their device.
- Keep `abbr-tips.js` and `csp-report.js` in step with MisterZeus/sound-intact.
- The price cap rates change every three months: update `BASE.price` in `js/heat.js`, the two rates in `js/main.js` and the note in `index.html`.
- A new module needs a `modulepreload` line in `index.html`.
- Run `python3 tests/check.py` before pushing.
