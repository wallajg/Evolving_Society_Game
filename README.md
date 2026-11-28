# Epoch — Rival Civilizations

A standalone, turn-based civilization strategy game. Open `dist/index.html` in a browser, or run `node serve.cjs` and visit http://127.0.0.1:4173.

Invest three decisions per year into population, economy, research, soldiers, and fortifications. Advance through five ages and reduce the computer capital to zero health. There is no timer. Progress saves in local browser storage. New campaign replaces that save; three difficulty settings are available.

Game rules and deterministic random combat are in `dist/engine.js`; interface and procedural SVG settlements are in `dist/app.js`. No runtime packages or build step are required. Google Fonts is optional; the game works offline with fallback fonts.

Selections now form an undoable yearly plan. Investment effects appear as a preview; Undo last or Clear plan restores supplies, decisions, and previous stats. Attacks are queued and resolve after all investments when Commit & end year is pressed. Committed turns cannot be undone. Pending plans and their undo history survive a reload. Existing saves remain compatible; choices made in the earlier release are retained as the starting point for new plans.

Run `node test.cjs` to verify game rules and simulate complete campaigns.
