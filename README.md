# Epoch — Rival Civilizations

A standalone, turn-based civilization strategy game. Open `dist/index.html` in a browser, or run `node serve.cjs` and visit http://127.0.0.1:4173.

Invest three decisions per year into population, economy, research, soldiers, and fortifications. Advance through five ages and reduce the computer capital to zero health. There is no timer. Progress saves in local browser storage. New campaign replaces that save; three difficulty settings are available.

Game rules and deterministic random combat are in `dist/engine.js`; interface and procedural SVG settlements are in `dist/app.js`. No runtime packages or build step are required. Google Fonts is optional; the game works offline with fallback fonts.

Run `node test.cjs` to verify game rules and simulate complete campaigns.
