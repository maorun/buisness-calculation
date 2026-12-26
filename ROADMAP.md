# Roadmap

This file lists the open work for `buisness-calculation`, a German GmbH wealth-building calculator (Next.js, React, TypeScript PWA).
The app models company formation (`Gründung`), ongoing operations (`Betrieb`), withdrawal phase (`Ende`), private comparison, and scenario management in the browser.
The list uses priorities. Priority 1 is the highest priority.
Do the work in priority order, unless the maintainer gives a different order.

Rules for this file:

- Write in ASD-STE100 Simplified Technical English.
- Add one entry for each open item. Do not give an entry a status. Each entry in this file is open.
- Do not number the entries. Numbering forces renumbering when an entry changes place.
- Remove an entry in the pull request that completes it. Describe the finished feature in `README.md`.
- Each entry names the code location, the problem, the goal, and the acceptance test.
- Each entry has an `Area` line with its tags. Write each tag in lowercase, and use a hyphen inside a tag, for example `tech-debt`. Separate the tags with a comma. Give each entry 2 to 4 tags. Write this line also for each new entry that you add or generate.
- Use a tag that another entry in this file already uses. Add a new tag only for a subject that no tag covers.
- Each entry has a `Rank` line with the model, the total score, the four single scores, and the effort size. See "Rules for ranking".
- Put each entry in the priority that matches its total score. Order the entries inside a priority by total score, highest first. For equal scores, put the smaller effort first. Put a dependency above the entry that needs it.
- Priority 1 is the exception. It holds faults that give a wrong calculation result or break local data, and has no score band.
- Keep `No open entry.` in a priority section that has no open item.
- Keep all data and calculations in the browser. Do not add user accounts, cloud storage, or external tracking.
- Do not record review findings in this file. Name them in the review report and in the pull request description.

## Priority 1: Faults that give a wrong result

No open entry.

## Priority 2

### Trigger CI on the default branch (`master`)

- **Rank:** Maintenance model. Total 31/40 (reach 10, safety 9, speed 6, unblocks 6). Effort S. Estimate.
- **Area:** ci, tech-debt.
- **Code:** `.github/workflows/ci.yml` (`on.push.branches`).
- **Problem:** `.github/workflows/ci.yml` runs on pushes to `main` only, while the default branch of this repository is `master`. Pushes to `master` skip lint, test, and production build checks.
- **Goal:** Add `master` to `on.push.branches` in `.github/workflows/ci.yml`.
- **Acceptance test:** The `ci` workflow runs on pull requests and on pushes to `master`.

### Add TypeScript typecheck script and CI step

- **Rank:** Maintenance model. Total 30/40 (reach 10, safety 9, speed 5, unblocks 6). Effort S. Estimate.
- **Area:** ci, tech-debt, testing.
- **Code:** `package.json` (`scripts`), `.github/workflows/ci.yml`, `tsconfig.json`.
- **Problem:** `package.json` has no `typecheck` script and `.github/workflows/ci.yml` does not run `tsc --noEmit` separately before `next build`.
- **Goal:** Add `"typecheck": "tsc --noEmit"` to `package.json` and run `npm run typecheck` in `.github/workflows/ci.yml`.
- **Acceptance test:** A pull request with a TypeScript error fails the `typecheck` step in CI.

### Split `BetriebSection.tsx` into focused subcomponents

- **Rank:** Maintenance model. Total 29/40 (reach 8, safety 6, speed 7, unblocks 8). Effort L. Estimate.
- **Area:** architecture, tech-debt, ui.
- **Code:** `src/components/BetriebSection.tsx`, new components under `src/components/betrieb/`.
- **Problem:** `src/components/BetriebSection.tsx` has 1,752 lines and mixes loan, ETF, benefits, company car, silent partner, holding, and investment forms in one file.
- **Goal:** Extract each domain section of `BetriebSection.tsx` into dedicated components under `src/components/betrieb/` while keeping `BetriebSection` as the container.
- **Acceptance test:** `npm run lint`, `npm test -- --runInBand`, and `npm run build` pass, and `src/__tests__/BetriebSection.test.tsx` passes with identical UI behavior.

### Add break-even year and GmbH advantage KPI card

- **Rank:** Feature model. Total 28/40 (use 9, tax 4, harmony 8, safety 7). Effort M. Estimate.
- **Area:** feature, ui, scenarios.
- **Code:** `src/lib/calculations/gesamtvergleich.ts` (`berechneGesamtvergleichKpi`), `src/app/page.tsx`, `src/components/VergleichsDiagramm.tsx`.
- **Problem:** The dashboard shows end wealth values, but does not calculate or display the break-even year when the GmbH overtakes the private portfolio across `Betrieb` and `Ende`.
- **Goal:** Compute the break-even year in `gesamtvergleich.ts` and show a clear winner badge and break-even indicator on the main dashboard.
- **Acceptance test:** `src/__tests__/gesamtvergleich.test.ts` checks the break-even year when GmbH overtakes private wealth and returns `null` when no break-even occurs.

### Split `EndeSection.tsx` into focused subcomponents

- **Rank:** Maintenance model. Total 28/40 (reach 7, safety 6, speed 7, unblocks 8). Effort L. Estimate.
- **Area:** architecture, tech-debt, ui.
- **Code:** `src/components/EndeSection.tsx`, new components under `src/components/ende/`.
- **Problem:** `src/components/EndeSection.tsx` has 938 lines and mixes withdrawal phase 1, phase 2, holding comparison, and private loan forms in one component.
- **Goal:** Extract each withdrawal area into dedicated components under `src/components/ende/` while keeping all store bindings intact.
- **Acceptance test:** `npm run lint`, `npm test -- --runInBand`, and `npm run build` pass, and `src/__tests__/EndeSection.test.tsx` passes without changes to rendered outputs.

### Split `ende.ts` into withdrawal phase modules

- **Rank:** Maintenance model. Total 28/40 (reach 7, safety 7, speed 6, unblocks 8). Effort L. Estimate.
- **Area:** architecture, tech-debt, withdrawal.
- **Code:** `src/lib/calculations/ende.ts`, new modules under `src/lib/calculations/ende/`.
- **Problem:** `src/lib/calculations/ende.ts` has 964 lines and combines phase 1 target-net calculation, phase 2 payouts, holding comparison, and ETF liquidation in one file.
- **Goal:** Move each responsibility into focused modules under `src/lib/calculations/ende/` and re-export the public API from `src/lib/calculations/ende.ts`.
- **Acceptance test:** All tests in `src/__tests__/ende.test.ts` pass with identical calculation results.

### Support church tax (Kirchensteuer) on personal income and capital gains

- **Rank:** Feature model. Total 27/40 (use 8, tax 9, harmony 6, safety 4). Effort M. Estimate.
- **Area:** feature, tax, withdrawal.
- **Code:** `src/lib/types.ts`, `src/lib/calculations/steuer.ts`, `src/lib/calculations/ende.ts`, `src/components/EndeSection.tsx`.
- **Problem:** `berechneEinkommensteuer` and `ABGELTUNGSSTEUER_GESAMT` ignore church tax (0 %, 8 %, or 9 %) and the reduced capital gains tax formula (`ESt / (4 + k)`).
- **Goal:** Add an optional church tax rate (0 %, 8 %, 9 %) to the state and apply it to salary income tax, loan interest tax, and Abgeltungsteuer.
- **Acceptance test:** Unit tests in `src/__tests__/ende.test.ts` verify that 9 % church tax increases personal income tax and reduces net dividend payouts.

### Model Teileinkünfteverfahren (§ 3 Nr. 40 EStG) for profit distributions

- **Rank:** Feature model. Total 27/40 (use 7, tax 9, harmony 6, safety 5). Effort M. Estimate.
- **Area:** feature, tax, withdrawal.
- **Code:** `src/lib/calculations/ende.ts`, `src/lib/calculations/steuer.ts`, `src/lib/types.ts`, `src/components/EndeSection.tsx`.
- **Problem:** Profit distributions in `ende.ts` always use Abgeltungsteuer and do not model the optional Teileinkünfteverfahren (40 % tax-free, 60 % taxed at personal rate) for shareholders with >= 25 % stake or >= 1 % plus employment.
- **Goal:** Add a toggle in `EndeState` to choose between Abgeltungsteuer and Teileinkünfteverfahren for `gewinnausschuettung`.
- **Acceptance test:** `src/__tests__/ende.test.ts` checks that Teileinkünfteverfahren taxes 60 % of the distribution at the personal rate and beats Abgeltungsteuer at low personal tax rates.

### Add JSON file download and upload for parameters and scenarios

- **Rank:** Feature model. Total 26/40 (use 9, tax 2, harmony 8, safety 7). Effort S. Estimate.
- **Area:** feature, export, scenarios.
- **Code:** `src/app/page.tsx` (`handleCopyParameters`, `handleOpenLoadDialog`), `src/store/calculatorStore.ts` (`loadState`).
- **Problem:** Users can copy and paste JSON through the clipboard only, which is error-prone on mobile devices and does not preserve named scenarios as portable files.
- **Goal:** Add `.json` file export and file upload buttons alongside the clipboard actions in `src/app/page.tsx`.
- **Acceptance test:** `src/__tests__/dashboard.test.tsx` checks that exporting and re-importing a JSON payload restores `gruendung`, `betrieb`, and `ende` state.

### Validate imported JSON payloads with a strict schema guard

- **Rank:** Maintenance model. Total 26/40 (reach 6, safety 9, speed 5, unblocks 6). Effort S. Estimate.
- **Area:** testing, tech-debt, scenarios.
- **Code:** `src/store/calculatorStore.ts` (`loadState`), `src/lib/validations.ts`, `src/__tests__/validations.test.ts`.
- **Problem:** `loadState` in `src/store/calculatorStore.ts` merges untrusted JSON without strict type and range checks, so malformed files can introduce `NaN` or missing nested objects.
- **Goal:** Add a runtime validator in `src/lib/validations.ts` that validates imported JSON before `loadState` updates the store and returns a clear error message on invalid input.
- **Acceptance test:** `src/__tests__/validations.test.ts` checks that malformed or non-numeric JSON payloads are rejected without mutating store state.

## Priority 3

### Add side-by-side baseline delta comparison in `SzenarioVergleich.tsx`

- **Rank:** Feature model. Total 25/40 (use 8, tax 2, harmony 8, safety 7). Effort M. Estimate.
- **Area:** feature, scenarios, ui.
- **Code:** `src/components/SzenarioVergleich.tsx`, `src/lib/calculations/szenarien.ts`, `src/__tests__/szenarien.test.ts`.
- **Problem:** `SzenarioVergleich.tsx` displays saved scenario cards, but does not let users pin one scenario as a baseline to see exact euro and percentage deltas.
- **Goal:** Allow selecting a baseline scenario and show `+/-` deltas for end wealth, tax burden, and average annual cashflow on every other scenario card.
- **Acceptance test:** `src/__tests__/szenarien.test.ts` checks delta calculations between two scenarios and `SzenarioVergleich` renders signed deltas.

### Add sensitivity matrix for ETF return and operating costs

- **Rank:** Feature model. Total 25/40 (use 8, tax 3, harmony 7, safety 7). Effort M. Estimate.
- **Area:** feature, ui, etf.
- **Code:** `src/lib/calculations/gesamtvergleich.ts`, new `src/components/SensitivitaetsMatrix.tsx`, `src/app/page.tsx`.
- **Problem:** Users must edit inputs manually to see how changes in ETF return (±1 to ±2 percentage points) or operating costs (±20 %) shift the GmbH vs. private result.
- **Goal:** Add a compact sensitivity table that computes the GmbH advantage across ETF return and cost variations.
- **Acceptance test:** A unit test verifies that higher ETF returns increase the GmbH advantage and higher fixed costs reduce it in the matrix output.

### Add one-click preset scenarios (conservative, realistic, optimistic)

- **Rank:** Feature model. Total 24/40 (use 8, tax 2, harmony 8, safety 6). Effort S. Estimate.
- **Area:** feature, scenarios, ui.
- **Code:** `src/lib/calculations/szenarien.ts`, `src/components/SzenarioVergleich.tsx`, `src/store/calculatorStore.ts`.
- **Problem:** `SzenarioVergleich.tsx` starts empty, so new users must configure and save multiple scenarios manually before comparing variants.
- **Goal:** Add preset generators for conservative, realistic, and optimistic assumptions in `szenarien.ts` with a one-click load button in `SzenarioVergleich.tsx`.
- **Acceptance test:** `src/__tests__/szenarien.test.ts` checks that all three presets produce valid `CalculatorState` objects and distinct `kennzahlen`.

### Add CSV export for yearly results in `JahresUebersicht.tsx`

- **Rank:** Feature model. Total 24/40 (use 8, tax 1, harmony 8, safety 7). Effort S. Estimate.
- **Area:** feature, export, ui.
- **Code:** `src/components/JahresUebersicht.tsx`, `src/__tests__/JahresUebersicht.test.tsx`.
- **Problem:** The yearly overview tables for `Betrieb` and `Ende` cannot be exported as CSV for external tax advisor review or spreadsheet analysis.
- **Goal:** Add a CSV download button to `JahresUebersicht.tsx` that exports the active yearly rows with German decimal/column formatting (`;`).
- **Acceptance test:** `src/__tests__/JahresUebersicht.test.tsx` checks that the CSV serializer produces headers and one row per simulated year.

### Add `Steuerjahr` 2027 parameter scaffold and dynamic year list

- **Rank:** Maintenance model. Total 24/40 (reach 7, safety 8, speed 5, unblocks 4). Effort S. Estimate.
- **Area:** tax, tech-debt, testing.
- **Code:** `src/lib/parameters.ts` (`Steuerjahr`, `STEUERJAHR_PARAMETER`), `src/components/Steuerannahmen.tsx`, `src/__tests__/parameters.test.ts`.
- **Problem:** `Steuerjahr` is limited to `2024 | 2025 | 2026`, and `Steuerannahmen.tsx` hardcodes `[2024, 2025, 2026]` instead of reading keys from `STEUERJAHR_PARAMETER`.
- **Goal:** Derive the year list in `Steuerannahmen.tsx` from `Object.keys(STEUERJAHR_PARAMETER)` and prepare the 2027 parameter entry structure.
- **Acceptance test:** `src/__tests__/parameters.test.ts` checks that every key in `STEUERJAHR_PARAMETER` has valid tax brackets and renders in `Steuerannahmen`.

### Add configurable ETF Teilfreistellung (0 %, 30 %, 60 %, 80 %)

- **Rank:** Feature model. Total 23/40 (use 7, tax 8, harmony 5, safety 3). Effort M. Estimate.
- **Area:** feature, tax, etf.
- **Code:** `src/lib/calculations/etf.ts`, `src/lib/calculations/steuer.ts`, `src/lib/types.ts`, `src/components/BetriebSection.tsx`.
- **Problem:** `etf.ts` assumes equity ETFs with fixed 80 % GmbH and 30 % private Teilfreistellung, which prevents modeling bond, mixed, or real-estate ETFs (§ 20 InvStG).
- **Goal:** Add an ETF fund-type selector (equity, mixed, real estate, bond) that maps to the corresponding statutory GmbH and private Teilfreistellung rates.
- **Acceptance test:** Unit tests verify that selecting a bond ETF (0 % Teilfreistellung) taxes 100 % of Vorabpauschale and realized gains in both GmbH and private paths.

### Model GmbH liquidation and § 17 EStG exit taxation in `ende.ts`

- **Rank:** Feature model. Total 23/40 (use 6, tax 9, harmony 4, safety 4). Effort L. Estimate.
- **Area:** feature, tax, withdrawal.
- **Code:** `src/lib/calculations/ende.ts`, `src/lib/types.ts`, `src/components/EndeSection.tsx`.
- **Problem:** The `Ende` phase models ongoing payouts, but does not model final GmbH liquidation (Sperrjahr) or capital gain taxation on remaining equity under § 17 EStG.
- **Goal:** Add an optional final liquidation year in `ende.ts` that distributes remaining net assets after settling loans and applies § 17 EStG / Teileinkünfteverfahren.
- **Acceptance test:** `src/__tests__/ende.test.ts` checks that final liquidation brings remaining GmbH equity to zero and computes the shareholder's net liquidation proceeds.

### Replace `Math.random()` ID generation in `calculatorStore.ts`

- **Rank:** Maintenance model. Total 22/40 (reach 5, safety 7, speed 5, unblocks 5). Effort S. Estimate.
- **Area:** tech-debt, scenarios.
- **Code:** `src/store/calculatorStore.ts` (`generateId`).
- **Problem:** `generateId()` in `src/store/calculatorStore.ts` uses `Math.random().toString(36).slice(2, 11)`, which risks collisions when creating cost items or scenarios in tests or batch imports.
- **Goal:** Use `crypto.randomUUID()` with a deterministic counter fallback when `crypto.randomUUID` is unavailable.
- **Acceptance test:** Creating 100 cost items and scenarios in a unit test produces 100 unique IDs without collisions.

### Split `JahresUebersicht.tsx` into `Betrieb` and `Ende` table components

- **Rank:** Maintenance model. Total 22/40 (reach 5, safety 6, speed 6, unblocks 5). Effort M. Estimate.
- **Area:** architecture, tech-debt, ui.
- **Code:** `src/components/JahresUebersicht.tsx`, `src/__tests__/JahresUebersicht.test.tsx`.
- **Problem:** `src/components/JahresUebersicht.tsx` has 720 lines and renders both `Betrieb` and `Ende` yearly tables in one file.
- **Goal:** Split the `Betrieb` table, `Ende` table, and shared formatting helpers into dedicated files while keeping `JahresUebersicht.tsx` as the wrapper.
- **Acceptance test:** `src/__tests__/JahresUebersicht.test.tsx`, `npm run lint`, and `npm run build` pass with identical rendered tables.

### Apply `realwerteAnzeigen` inflation adjustment in `EndeSection.tsx` and `VergleichsDiagramm.tsx`

- **Rank:** Feature model. Total 21/40 (use 7, tax 1, harmony 7, safety 6). Effort M. Estimate.
- **Area:** feature, ui, withdrawal.
- **Code:** `src/lib/types.ts` (`realwerteAnzeigen`), `src/components/EndeSection.tsx`, `src/components/VergleichsDiagramm.tsx`, `src/components/JahresUebersicht.tsx`.
- **Problem:** `realwerteAnzeigen` is configurable in `BetriebState`, but `EndeSection.tsx` and `VergleichsDiagramm.tsx` still show nominal euro values without cumulative inflation discounting.
- **Goal:** Discount displayed `Ende` and chart values by `(1 + inflationsrate / 100) ** jahr` when `realwerteAnzeigen` is active, without altering nominal tax calculations.
- **Acceptance test:** `src/__tests__/VergleichsDiagramm.test.tsx` checks that enabling `realwerteAnzeigen` with `inflationsrate > 0` reduces displayed end-of-horizon chart values.

## Priority 4

### Add Steuerberater and Jahresabschluss cost presets

- **Rank:** Feature model. Total 20/40 (use 7, tax 2, harmony 6, safety 5). Effort S. Estimate.
- **Area:** feature, ui.
- **Code:** `src/store/calculatorStore.ts` (`defaultBetriebskosten`), `src/components/BetriebSection.tsx`, `src/components/KostenListe.tsx`.
- **Problem:** `defaultBetriebskosten` includes accounting software and mandatory fees, but has no preset for annual Steuerberater and Jahresabschluss costs, which are a major cost driver for small asset-holding GmbHs.
- **Goal:** Add an optional Jahresabschluss / Steuerberater preset button in `KostenListe.tsx` with typical fee tiers based on GmbH balance-sheet volume.
- **Acceptance test:** Clicking the preset adds the cost item to `betrieb.kosten` and updates annual operating expenses.

### Differentiate Streubesitzdividenden (§ 8b Abs. 4 KStG) in holding mode

- **Rank:** Feature model. Total 20/40 (use 5, tax 8, harmony 4, safety 3). Effort M. Estimate.
- **Area:** feature, tax, etf.
- **Code:** `src/lib/types.ts` (`HoldingConfig`), `src/lib/calculations/steuer.ts`, `src/lib/calculations/ende.ts`.
- **Problem:** `HoldingConfig` applies a single `steuerfreibetragProzent` (default 95 %), without distinguishing qualifying participations (>= 10 % stake) from Streubesitzdividenden (< 10 %, fully taxable under § 8b Abs. 4 KStG).
- **Goal:** Add a participation-share option to `HoldingConfig` so users can model whether dividend inflows qualify for the 95 % exemption or full KSt.
- **Acceptance test:** Unit tests verify that dividends below the 10 % threshold are taxed at full KSt + GewSt while capital gains retain the 95 % exemption.

### Add Gewerbesteuer Hebesatz input helper

- **Rank:** Feature model. Total 19/40 (use 6, tax 4, harmony 6, safety 3). Effort S. Estimate.
- **Area:** feature, tax, ui.
- **Code:** `src/lib/calculations/steuer.ts` (`berechneGmbhSteuerRaten`), `src/components/BetriebSection.tsx`.
- **Problem:** Users must calculate their effective Gewerbesteuer rate manually instead of entering their municipality's Hebesatz (e.g., 400 % resulting in 14.0 % via `3.5 % × Hebesatz`).
- **Goal:** Add a Hebesatz input or quick-calculator next to `gewerbesteuerSatz` in `BetriebSection.tsx` that sets `gewerbesteuerSatz = 3.5 * hebesatz / 100`.
- **Acceptance test:** `src/__tests__/BetriebSection.test.tsx` checks that entering a Hebesatz of 400 % updates `gewerbesteuerSatz` to 14 %.

### Add Escape-to-close and focus management to modals in `Steuerannahmen.tsx` and `page.tsx`

- **Rank:** Feature model. Total 19/40 (use 6, tax 0, harmony 6, safety 7). Effort S. Estimate.
- **Area:** ui, tech-debt.
- **Code:** `src/components/Steuerannahmen.tsx`, `src/app/page.tsx` (`showLoadDialog`).
- **Problem:** The `Steuerannahmen` dialog and the JSON import dialog in `src/app/page.tsx` do not close on pressing `Escape` and do not restore focus to the trigger button when closed.
- **Goal:** Handle `keydown` `Escape` and focus restoration in both modal dialogs.
- **Acceptance test:** `src/__tests__/dashboard.test.tsx` checks that pressing `Escape` closes the open dialog.

### Add unit tests for `calculatorStore.ts` persistence and actions

- **Rank:** Maintenance model. Total 18/40 (reach 5, safety 8, speed 3, unblocks 2). Effort M. Estimate.
- **Area:** testing, tech-debt, scenarios.
- **Code:** `src/store/calculatorStore.ts`, new `src/__tests__/calculatorStore.test.ts`.
- **Problem:** All calculation modules have unit tests, but Zustand store actions (`saveScenario`, `loadScenario`, `deleteScenario`, `loadState`, `reset`) have no direct unit test coverage.
- **Goal:** Add `src/__tests__/calculatorStore.test.ts` covering state updates, scenario CRUD, and `localStorage` persistence.
- **Acceptance test:** `npm test -- --runInBand` runs `calculatorStore.test.ts` and passes.

### Enforce pure calculation boundaries in `eslint.config.mjs`

- **Rank:** Maintenance model. Total 17/40 (reach 4, safety 6, speed 3, unblocks 4). Effort S. Estimate.
- **Area:** architecture, ci, tech-debt.
- **Code:** `eslint.config.mjs`, `src/lib/calculations/`.
- **Problem:** `AGENTS.md` requires calculation functions in `src/lib/calculations/` to stay pure, but `eslint.config.mjs` does not forbid imports from `src/components/`, `src/store/`, or `react`.
- **Goal:** Add an ESLint `no-restricted-imports` rule for `src/lib/calculations/**` blocking React, Next.js UI, and Zustand store imports.
- **Acceptance test:** Adding a `@/store/` or `react` import inside `src/lib/calculations/` fails `npm run lint`.

### Configure Jest coverage collection and thresholds in `jest.config.mjs`

- **Rank:** Maintenance model. Total 16/40 (reach 5, safety 6, speed 3, unblocks 2). Effort S. Estimate.
- **Area:** testing, ci, tech-debt.
- **Code:** `jest.config.mjs`, `package.json`.
- **Problem:** `jest.config.mjs` sets `coverageProvider: "v8"`, but defines no `collectCoverageFrom` scope or minimum coverage thresholds for `src/lib/calculations/`.
- **Goal:** Add `collectCoverageFrom` for `src/lib/**` and conservative `coverageThreshold` values in `jest.config.mjs`.
- **Acceptance test:** `npx jest --coverage --runInBand` reports coverage for `src/lib/` and passes the configured thresholds.

## Priority 5

### Add dark mode CSS tokens and theme toggle

- **Rank:** Feature model. Total 15/40 (use 4, tax 0, harmony 5, safety 6). Effort M. Estimate.
- **Area:** feature, ui.
- **Code:** `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`.
- **Problem:** The UI uses fixed light-mode Tailwind classes (`bg-white`, `text-slate-900`), which does not adapt to system dark-mode preferences.
- **Goal:** Define semantic CSS color variables in `src/app/globals.css` and add a light/dark theme toggle in the header.
- **Acceptance test:** `npm run build` passes and toggling the theme switches the root class and persisted preference.

### Add print stylesheet for KPI summary and yearly tables

- **Rank:** Feature model. Total 14/40 (use 4, tax 0, harmony 5, safety 5). Effort S. Estimate.
- **Area:** feature, ui, export.
- **Code:** `src/app/globals.css`, `src/app/page.tsx`, `src/components/JahresUebersicht.tsx`.
- **Problem:** Printing the page includes navigation tabs, buttons, and form inputs instead of a clean summary of KPIs and yearly tables.
- **Goal:** Add `@media print` utility rules in `src/app/globals.css` to hide interactive controls and format tables across page breaks.
- **Acceptance test:** `npm run build` passes and print styles hide navigation and action buttons.

### Document `localStorage` persistence and migration policy in `README.md`

- **Rank:** Maintenance model. Total 13/40 (reach 3, safety 5, speed 3, unblocks 2). Effort S. Estimate.
- **Area:** tech-debt, scenarios.
- **Code:** `src/store/calculatorStore.ts`, `README.md`.
- **Problem:** `README.md` does not explain how `calculatorStore` stores user scenarios in `localStorage` or how state migrations are handled across releases.
- **Goal:** Add a short section in `README.md` documenting browser-only storage, JSON backup, and `localStorage` key versioning.
- **Acceptance test:** `README.md` contains the documented storage key and backup instructions.

## Rules for ranking

Rate each entry with one of two models. Each model has four criteria. Each criterion has a value from 0 to 10. The total score is the sum, with a maximum of 40.
Both models use the same scale. Therefore, one priority table applies to both models.
Effort does not add to the total. Give the effort as a size: S (one small pull request), M (one large pull request), L (several pull requests).

**Feature model.** Use it for an entry that changes the calculation or the user interface:

1. **Use:** How much does the idea help a typical user plan a GmbH wealth-building strategy and compare scenarios?
2. **Tax:** How much does the idea improve the accuracy or coverage of German tax rules?
3. **Harmony:** How well does the idea extend existing calculations, state, and UI?
4. **Safety:** How small is the risk of a wrong calculation or a privacy problem? 10 means no risk.

**Maintenance model.** Use it for an entry that changes code structure, tests, PWA packaging, or tooling with no direct change to calculation outputs:

1. **Reach:** How many modules or features gain from the change?
2. **Safety:** How many bugs or regressions does the change prevent or find?
3. **Speed:** How much does the change speed up the daily work of maintainers?
4. **Unblocks:** How many other entries need this entry or become cheaper after it?

If an entry fits neither model, add a model here first. Do not reinterpret the criteria of a model.

The mark `Estimate` means that the maintainer did not rate the entry. Replace the estimate when the maintainer rates the entry.

Put a new entry in the priority that matches its total score:

| Total score | Priority |
|---|---|
| 26 or more | 2 |
| 21 to 25 | 3 |
| 16 to 20 | 4 |
| below 16 | 5 |

Follow these rules for each new feature:

- Keep all calculations deterministic and client-side.
- Model German tax law only.
- Write unit tests for new calculation functions in `src/lib/calculations/`.
- Run `npm run lint`, `npm test -- --runInBand`, and `npm run build` before every pull request.
