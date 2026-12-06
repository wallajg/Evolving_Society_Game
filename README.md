# Epoch — Rival Civilizations

**Build a village. Advance through the ages. Defeat a rival empire.**

Epoch is a browser-based, turn-based strategy game in which you lead the **Dawn Republic** against the computer-controlled **Ember Dominion**. Starting with a small Stone Age settlement, you balance population growth, economic development, scientific research, and military strength. Your objective is to reduce the rival capital’s health to zero before your own capital falls.

This repository, `Evolving_Society_Game`, contains the complete game, its local server, and its automated tests. The game makes the relationship between investment and societal development visible: farms support more people, workshops fund expansion, research unlocks stronger weapons, and armies compete for survival. There is no timer, so you can consider and revise your plan before committing each year.

## Play locally

You need a modern browser. The included local server and tests also require Node.js. There are no packages to install and no build step.

```sh
git clone https://github.com/wallajg/Evolving_Society_Game.git
cd Evolving_Society_Game
node serve.cjs
```

Open **http://127.0.0.1:4173** in your browser. Stop the server with **Ctrl+C**.

You can also open `dist/index.html` directly, although the local server gives saves a consistent browser origin. The game uses plain HTML, CSS, JavaScript, and procedural SVG artwork. Google Fonts is optional; fallback fonts are provided.

## How to play

1. **Plan your investments.** Each year provides three units of decision budget. Enter a whole-number supply amount, use the minus/plus controls, or choose Max.
2. **Revise your choices.** Statistics preview your investments immediately. Undo last or Clear plan restores supplies and decision budget before you commit.
3. **Prepare for conflict.** A four-year truce gives both societies time to develop. Starting in year five, you can plan one attack per year, using one full decision.
4. **Commit the year.** Your attack, if planned, resolves after your investments. The computer then acts. If the campaign continues, both societies receive income, population growth, and research.
5. **Review the results.** Watch the villages develop and battles unfold, then review the changes before continuing to the next year.

Committed years cannot be undone. The campaign ends when either capital falls.

### Investment choices

All six investments appear in the council, with Plan attack below them.

| Decision | Investment | Benefit |
| --- | --- | --- |
| Cultivate land | 24 supplies per farm | More population capacity and annual growth |
| Build a workshop | 28 supplies per workshop | More annual supply income |
| Invest in discovery | 26 supplies per research center | More knowledge each year |
| Recruit soldiers | 3 supplies per soldier | A larger army, with ongoing supply upkeep |
| Fortify capital | 24 supplies per fortification | Better defense and more capital health |
| Restore capital | 1 supply per 2 health | Repairs damage, up to 20 supplies per year |

Investments can be incremental. For example, investing 12 supplies in a farm uses half a decision and funds half the project. Unfinished funding carries into later years; benefits begin when a project is completed. Max respects your supplies, remaining decision budget, and population, fortification, or repair limits.

### Evolution and the rival

Both civilizations progress through the **Stone, Bronze, Iron, Industrial, and Modern Ages**. Research thresholds are 60, 170, 340, and 600 total knowledge. Advancing equips existing soldiers with stronger weapons automatically and changes the settlement’s appearance.

- **Relaxed:** the rival has two decisions per year.
- **Standard:** both societies use the same resource rules and three decisions per year.
- **Formidable:** the rival also receives eight extra supplies per year.

Combat includes a small seeded random variation. Military strength depends on troop numbers, technological age, and defensive fortifications.

### Technology specializations

Starting in the Bronze Age, choose one specialization for the campaign. Foundation costs **40 supplies and one full decision**. Once you reach the Iron Age, upgrade the same path to Mastery for **60 supplies and one full decision**.

| Path | Foundation benefit | Mastery benefit (total) |
| --- | --- | --- |
| Economic | +8 supplies per year | +16 supplies per year |
| Scientific | +6 knowledge per year | +12 knowledge per year |
| Military | +15% army power in attack and defense | +30% army power in attack and defense |

Specializations are complete purchases rather than incremental projects. Their benefits preview immediately, and Undo last or Clear plan restores the purchase, resources, and decision budget. You can change an uncommitted choice by undoing it; after commitment, the selected path is fixed. The computer can purchase the same upgrades at the same prices and age prerequisites, within its usual decision budget.

The council displays both civilizations’ current specialization. Committed upgrades appear in the chronicle and year recap. CSV exports append specialization and level columns for each society. Older saves and records without technology fields continue to work as unspecialized civilizations. The existing automated campaign strategy does not buy specializations, so its win rates are a regression check rather than a balance assessment of the new choices.

## Year recaps and campaign records

Year transitions show dusk, battles actually fought, and village development. The recap reports real casualties, capital damage, new buildings, age changes, and before-and-after statistics for both societies. Skip animation jumps to the summary; Escape closes the recap. You can disable animation, and the game respects the system’s reduced-motion preference.

The simulation commits and saves before animation starts. Skipping an animation never runs another turn or changes battle results.

Progress, pending choices, and campaign records are saved in this browser’s local storage. Starting a new campaign replaces the active game but keeps previous yearly records for export. Saves do not synchronize across browsers or devices; clearing browser storage can remove them.

Use **Download current campaign CSV** or **Download all campaigns CSV** to keep a permanent copy. Each row captures a committed year, including both societies’ decisions, resources, population, technology, military strength, buildings, unfinished funding, and events. The final victory or defeat is recorded too. Exports use UTF-8 with an Excel-friendly BOM, quoted fields, and CRLF line endings. The game downloads a new file; it does not silently append to an existing file on disk.

## Campaign history dashboard

The **Campaign history** section compares Dawn Republic and Ember Dominion across four charts: population, supplies, knowledge, and military strength. Choose the current campaign or a saved archived campaign, then select a recorded year to inspect its values and milestones. Solid green and dashed orange lines distinguish the societies without relying only on color.

Charts use the same committed snapshots as CSV exports. Pending investments and undo operations do not change the history. Continuing years include growth, income, and research; the final year stops after combat. Military strength is offensive army power before random combat variation. Each chart has its own vertical scale, shared by both societies.

Expand **Battle and age milestones** for the event timeline, or **Exact yearly values** for an accessible data table. Empty campaigns show guidance until the first year is committed. Earlier saves without structured battle records use the recorded event text when available; years that were never logged cannot be reconstructed. Campaign selection and data remain local to the browser.

## Council advisor

The council now includes a live comparison of your society before the pending plan and with the plan applied. It shows annual supply income, population growth, knowledge gain, army power, and capital defense. Add or undo an investment to see the comparison update; partially funded projects only improve these figures once completed.

The next-year outlook projects supplies, population, knowledge, military power, and age **assuming the campaign continues without battles changing your society**. It accounts for population capacity, age advancement, army upkeep, and unpaid-upkeep desertions. Rival decisions, attacks, and further investments can change the actual result, so the forecast is conditional rather than a promise. Finished campaigns show no next-year outlook.

The attack assessment compares the current armies with the combat strength variation included. Favorable strength does not guarantee a victory or a particular amount of capital damage. The advisor also explains blocked decisions and warns about population capacity, shrinking reserves, and incomplete projects. Forecasts do not modify saves, commit turns, or consume the random sequence used for combat.

The feature is isolated in `dist/advisor.js` (pure calculations), `dist/advisor-view.js` (browser presentation), and `dist/advisor.css`. Run `node test-advisor.cjs` for comparison/undo, harvest order, action-limit, and state/random-purity tests, in addition to the existing `node test.cjs` suite.

## Code structure

The rules, interface, reports, and animation playback are separated so presentation changes do not alter the simulation.

| File | Purpose |
| --- | --- |
| `dist/index.html` | Page structure, council controls, and dialogs |
| `dist/style.css` | Responsive layout, visual styling, and animations |
| `dist/engine.js` | Game state, investments, undo, computer strategy, combat, progression, and yearly snapshots |
| `dist/app.js` | Browser events, rendering, SVG villages, local saves, and CSV downloads |
| `dist/reports.js` | Campaign archive helpers and CSV formatting |
| `dist/year-recap.js` | Before-and-after recap data and cancellable playback scheduling |
| `dist/year-view.js` | Animated village and battle scenes and the year summary dialog |
| `dist/history-model.js` | Read-only campaign selection, snapshot comparisons, milestones, and chart coordinates |
| `dist/history-view.js` | Campaign/year controls, SVG comparison charts, event timeline, and exact-value table |
| `dist/history.css` | Responsive dashboard presentation with distinct line styles |
| `dist/technology.js` | Specialization definitions, costs, prerequisites, and bonus calculations |
| `dist/technology-view.js` / `dist/technology.css` | Specialization choices and responsive council cards |
| `test-technology.cjs` | Upgrade costs, effects, undo, legacy saves, AI parity, CSV, and recap checks |
| `test.cjs` | Rules, reporting, and recap tests plus simulated campaigns |
| `test-history.cjs` | Dashboard snapshot accuracy, archive isolation, legacy records, and chart edge cases |
| `dist/advisor.js` | Read-only plan comparisons and conditional next-year forecasts |
| `dist/advisor-view.js`, `dist/advisor.css` | Council advisor presentation and responsive styling |
| `test-advisor.cjs` | Advisor comparisons, forecasts, action limits, and state/random purity tests |
| `serve.cjs` | Local HTTP server serving `dist/` on port 4173 |
| `.openai/hosting.json` | Configuration for the existing hosted Site |

The engine, reporting helpers, and recap scheduler run in Node.js without a browser. The interface uses browser APIs directly; there is no frontend framework, database, or game backend. Saved state includes the random seed. Fractional decision budgets use integer work units internally to avoid cumulative rounding errors.

## Validate changes

```sh
node test.cjs
node test-history.cjs
node test-advisor.cjs
node test-technology.cjs
```

The suite checks incremental funding, resource limits, proportional budgets, repairs, undo, save compatibility, yearly snapshots, archive persistence, CSV round trips, battle outcomes, and recap skip/cancel behavior. It also simulates 90 complete campaigns across the three difficulty levels.

For interface changes, also play through the affected controls in a browser and check desktop and narrow-screen layouts. Engine tests do not replace visual and interaction checks.

## Hosting

Deploy the contents of `dist/` to a static web host. Keep the files together so relative stylesheet and script paths resolve. The included `.openai/hosting.json` identifies the existing OpenAI Site; it is not required to run locally or host elsewhere. The local `serve.cjs` server is a development convenience, not a production hosting service.
