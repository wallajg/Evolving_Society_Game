# Epoch — Rival Civilizations

A standalone, turn-based civilization strategy game. Open `dist/index.html` in a browser, or run `node serve.cjs` and visit http://127.0.0.1:4173.

Invest three decisions per year into population, economy, research, soldiers, and fortifications. Advance through five ages and reduce the computer capital to zero health. There is no timer. Progress saves in local browser storage. New campaign replaces that save; three difficulty settings are available.

Game rules and deterministic random combat are in `dist/engine.js`; interface and procedural SVG settlements are in `dist/app.js`. No runtime packages or build step are required. Google Fonts is optional; the game works offline with fallback fonts.

Selections now form an undoable yearly plan. Investment effects appear as a preview; Undo last or Clear plan restores supplies, decisions, and previous stats. Attacks are queued and resolve after all investments when Commit & end year is pressed. Committed turns cannot be undone. Pending plans and their undo history survive a reload. Existing saves remain compatible; choices made in the earlier release are retained as the starting point for new plans.

Run `node test.cjs` to verify game rules and simulate complete campaigns.

Campaign records are logged automatically for each committed year, including the final victory or defeat. Each immutable row captures both societies after combat and, for continuing campaigns, the growth/income/research that prepares the next year. Uncommitted and undone choices are excluded. Player and computer decisions, battle and era events, population, supplies, knowledge, weapons, military power, health, and buildings are exported.

Investments accept any positive whole number of supplies, with − / + and Max controls. The maximum respects treasury, remaining yearly work, eight required civilian workers, five fortification levels, and repair limits. Full farm/workshop/lab/recruitment/fortification/repair budgets cost 24/28/26/18/24/20 supplies per decision respectively; smaller investments consume proportional decision budget. Integer work ticks prevent rounding exploits. Attacks still require a full decision.

Funding carries across years until a farm (24), workshop (28), research center (26), soldier (3), or fortification (24) completes. Partial projects give no benefits until completion. Repairs restore two health per supply, limited to missing health and 20 supplies per year. Undo restores funding and fractional decision budget. Older saves and CSV history remain readable; new CSV rows include exact investment amounts, total spending, and unfinished funding for both societies.

Committing a year now opens an animated recap: dusk, actual battles, then village development and the next year's announcement. Both societies show population, soldiers, knowledge, capital health, new buildings, and era changes. Battles use structured results recorded by the engine and show troop losses and actual capital damage. Peaceful years take about 2.25 seconds, plus 1.65 seconds per battle, before the review screen. Continue returns to planning; Skip animation jumps to the review, and Escape closes it. Campaign-ending recaps lead to the victory/defeat screen without announcing a nonexistent next year.

The simulation commits and saves exactly once before playback. Animation does not affect combat randomness, investment rules, or CSV records. Animation can be disabled with Animate year changes; system reduced-motion preferences also skip movement. A persistent year-complete banner remains visible after the recap.

Use Campaign records to download the current campaign or all campaigns as UTF-8 CSV (with a BOM for Excel, quoted fields, and CRLF rows). Starting a new campaign retains previous yearly records, marking unfinished campaigns as ended early. Records persist in this browser's local storage, not across devices or browsers. Downloads are permanent copies; the app cannot silently append to a file on disk. Existing saves begin logging at their current year; historical totals cannot be reconstructed. Local storage failures display a prompt to download the records before closing the tab.
