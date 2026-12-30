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

### Add automated zero-tax strategy recommender engine (`optimierer.ts`)

- **Rank:** Feature model. Total 31/40 (use 9, tax 9, harmony 7, safety 6). Effort M. Estimate.
- **Area:** feature, tax, tax-optimization.
- **Code:** new `src/lib/calculations/optimierer.ts`, `src/lib/types.ts`, new `src/__tests__/optimierer.test.ts`.
- **Problem:** Users must manually test dozens of combinations of salary, loan interest, distributions, and expenses to find a configuration with near-zero tax burden.
- **Goal:** Build a pure calculation module that inspects `CalculatorState` and returns ranked, deterministic parameter recommendations to reduce corporate and personal taxes toward 0 EUR.
- **Acceptance test:** `src/__tests__/optimierer.test.ts` verifies that the engine recommends valid parameter changes that strictly lower total tax burden on a high-tax baseline state.

### Add one-click zero-tax and zero-expense recommendation panel (`SteuerOptimiererPanel.tsx`)

- **Rank:** Feature model. Total 30/40 (use 9, tax 7, harmony 8, safety 6). Effort M. Estimate.
- **Area:** feature, ui, tax-optimization.
- **Code:** new `src/components/SteuerOptimiererPanel.tsx`, `src/app/page.tsx`, `src/store/calculatorStore.ts`.
- **Problem:** Even when optimal tax combinations exist in the math, users have no interactive suggestion panel to preview tax savings in euros and apply recommendations in one click.
- **Goal:** Display current effective tax rate, top zero-tax and minimal-cost suggestions with euro savings, and a one-click apply button that updates `calculatorStore`.
- **Acceptance test:** A component test verifies that clicking apply updates store parameters and reduces the displayed tax burden.

### Add Grundfreibetrag zero-tax payout solver in `ende.ts`

- **Rank:** Feature model. Total 29/40 (use 8, tax 9, harmony 7, safety 5). Effort M. Estimate.
- **Area:** feature, tax, withdrawal, tax-optimization.
- **Code:** `src/lib/calculations/ende/steuern.ts`, `src/lib/calculations/ende.ts`, `src/__tests__/ende.test.ts`.
- **Problem:** Users cannot automatically solve for the exact combination of GF salary, loan interest, and distribution that keeps taxable personal income at or below `Grundfreibetrag` (0 EUR income tax and 0 EUR Soli).
- **Goal:** Add a pure solver function that calculates the maximum tax-free gross payout mix within `Grundfreibetrag` for the selected `Steuerjahr`.
- **Acceptance test:** `src/__tests__/ende.test.ts` checks that the solved payout produces 0 EUR `einkommensteuer` and 0 EUR `soli`.

### Add joint-filing (`Zusammenveranlagung`) multiplier for `Grundfreibetrag` and `Sparerpauschbetrag`

- **Rank:** Feature model. Total 28/40 (use 8, tax 8, harmony 7, safety 5). Effort M. Estimate.
- **Area:** feature, tax, withdrawal, tax-optimization.
- **Code:** `src/lib/types.ts`, `src/lib/calculations/steuer.ts`, `src/lib/calculations/privatvergleich.ts`, `src/lib/calculations/ende/steuern.ts`, `src/components/betrieb/KapitalEtfSection.tsx`.
- **Problem:** The calculator assumes single filing (`Einzelveranlagung`), which halves the zero-tax zone for married shareholders who use `Ehegattensplitting` and doubled `Sparerpauschbetrag` (2,000 EUR).
- **Goal:** Add a `zusammenveranlagung` toggle that doubles `Grundfreibetrag`, `Sparerpauschbetrag`, and `Soli-Freigrenze` across personal tax and private comparison paths.
- **Acceptance test:** Unit tests verify that enabling `zusammenveranlagung` doubles the zero-tax income threshold in `Ende` and `Privatvergleich`.

### Add minimum required capital deployment (`Minimaler Geldeinsatz`) calculator

- **Rank:** Feature model. Total 28/40 (use 9, tax 6, harmony 7, safety 6). Effort M. Estimate.
- **Area:** feature, etf, tax-optimization.
- **Code:** `src/lib/calculations/optimierer.ts`, `src/lib/calculations/betrieb.ts`, `src/components/SteuerOptimiererPanel.tsx`, `src/__tests__/optimierer.test.ts`.
- **Problem:** Users do not know the minimum `Startkapital` and `Darlehen` required so that after-tax ETF returns cover operating costs and target zero-tax payouts without shrinking capital.
- **Goal:** Compute the minimum initial capital deployment (`minimalerGeldeinsatz`) for self-sustaining costs, zero-tax `Grundfreibetrag` withdrawals, and GmbH-vs-Privat break-even.
- **Acceptance test:** `src/__tests__/optimierer.test.ts` verifies that lower operating costs or higher ETF returns reduce the computed `minimalerGeldeinsatz` and that investing that amount preserves capital.

### Add zero-tax `Teileinkünfteverfahren` + `Grundfreibetrag` dividend calculator

- **Rank:** Feature model. Total 28/40 (use 8, tax 9, harmony 6, safety 5). Effort M. Estimate.
- **Area:** feature, tax, withdrawal, tax-optimization.
- **Code:** `src/lib/calculations/ende/steuern.ts`, `src/components/ende/Bereich2Section.tsx`, `src/__tests__/ende.test.ts`.
- **Problem:** At 25 % flat Abgeltungsteuer, every euro of dividend is taxed, whereas under `Teileinkünfteverfahren` (§ 3 Nr. 40 + § 32d Abs. 2 Nr. 3 EStG) only 60 % is taxable and can be absorbed by `Grundfreibetrag` for 0 EUR tax.
- **Goal:** Compute and display the maximum annual gross dividend with 0 EUR personal dividend tax under `Teileinkünfteverfahren` given other income.
- **Acceptance test:** `src/__tests__/ende.test.ts` checks that distributing up to the calculated threshold yields 0 EUR `ausschuettungsteuer`.

### Add direct-equity (§ 8b Abs. 2 KStG) vs. equity-ETF (§ 20 InvStG) corporate tax comparison

- **Rank:** Feature model. Total 27/40 (use 7, tax 9, harmony 6, safety 5). Effort M. Estimate.
- **Area:** feature, tax, etf, tax-optimization.
- **Code:** `src/lib/calculations/steuer.ts`, `src/lib/calculations/etf.ts`, `src/lib/types.ts`, `src/components/betrieb/KapitalEtfSection.tsx`.
- **Problem:** Equity ETFs receive 80 % `Teilfreistellung` (~6 % corporate tax on gains) in a GmbH, whereas direct stocks qualify for 95 % exemption under § 8b Abs. 2 KStG (~1.5 % effective tax) with 0 EUR Vorabpauschale.
- **Goal:** Add a `direktaktien` option (95 % GmbH exemption, 0 EUR Vorabpauschale) alongside ETF types and show the tax difference in `Betrieb`.
- **Acceptance test:** Unit tests verify that `direktaktien` applies 95 % tax exemption on realized gains and 0 EUR `vorabpauschale` in the GmbH path.

### Add effective tax rate (`Effektive Steuerquote`) KPI in dashboard and yearly tables

- **Rank:** Feature model. Total 27/40 (use 8, tax 4, harmony 8, safety 7). Effort S. Estimate.
- **Area:** feature, ui, tax-optimization.
- **Code:** `src/lib/calculations/gesamtvergleich.ts`, `src/app/page.tsx`, `src/components/JahresUebersicht.tsx`.
- **Problem:** Users see absolute euro tax totals, but cannot see at a glance whether their strategy achieves an effective tax rate near 0 %.
- **Goal:** Compute cumulative and yearly effective tax rates (`steuer / bruttogewinn`) and display them in the dashboard KPI cards and `JahresUebersicht`.
- **Acceptance test:** Unit tests check that zero-tax configurations report `0,00 %` effective tax rate without division-by-zero errors.

### Add zero-expense and pure-ETF compounding presets (`Steuer-Minimum` & `ETF-Pur`)

- **Rank:** Feature model. Total 26/40 (use 8, tax 6, harmony 8, safety 4). Effort S. Estimate.
- **Area:** feature, scenarios, etf, tax-optimization.
- **Code:** `src/lib/calculations/szenarien.ts`, `src/components/SzenarioVergleich.tsx`, `src/__tests__/szenarien.test.ts`.
- **Problem:** Users must clear costs, salary, and benefits manually to simulate a pure ETF compounding GmbH with minimal expenses and minimal tax drag.
- **Goal:** Add preset generators for `ETF-Pur (Minimal-Kosten)` and `0-EUR-Steuer-Entnahme` in `szenarien.ts` with one-click loading in `SzenarioVergleich.tsx`.
- **Acceptance test:** `src/__tests__/szenarien.test.ts` checks that the new presets reduce operating expenses and total tax below the default baseline.

### Add `Einlagenrückgewähr` (§ 27 KStG steuerliches Einlagekonto) tracking

- **Rank:** Feature model. Total 26/40 (use 7, tax 9, harmony 5, safety 5). Effort L. Estimate.
- **Area:** feature, tax, withdrawal, tax-optimization.
- **Code:** `src/lib/types.ts`, `src/lib/calculations/betrieb.ts`, `src/lib/calculations/ende.ts`, `src/lib/calculations/ende/bereich2.ts`.
- **Problem:** Cash injections (`jaehrlicherCashZuschuss` and capital reserves) are not tracked in a separate `Einlagekonto`, so distributions cannot use tax-free `Einlagenrückgewähr` (0 EUR tax) before retained profits.
- **Goal:** Track `steuerlichesEinlagekonto` from `Betrieb` into `Ende` and allow tax-free capital-reserve payouts when retained earnings are exhausted or structured accordingly.
- **Acceptance test:** `src/__tests__/ende.test.ts` checks that payouts from `steuerlichesEinlagekonto` incur 0 EUR `ausschuettungsteuer`.

## Priority 3

### Add ultra-lean zero-cost GmbH operating expense preset

- **Rank:** Feature model. Total 25/40 (use 8, tax 2, harmony 8, safety 7). Effort S. Estimate.
- **Area:** feature, ui, tax-optimization.
- **Code:** `src/components/KostenListe.tsx`, `src/store/calculatorStore.ts`, `src/__tests__/BetriebSection.test.tsx`.
- **Problem:** `defaultBetriebskosten` includes recurring software, bank, and fee items (~1,420 EUR/year) that create forced ETF sales or tax drag in small portfolios.
- **Goal:** Add a one-click `Minimal-Kosten (0-EUR-Konto / DIY)` preset action in `KostenListe.tsx` that resets optional expenses to 0 EUR and keeps only statutory minimums or zero cost.
- **Acceptance test:** `src/__tests__/BetriebSection.test.tsx` checks that applying the minimal-cost preset reduces annual operating expenses toward 0 EUR.

### Add zero-salary and zero-benefit pure compounding toggle in `Betrieb`

- **Rank:** Feature model. Total 25/40 (use 8, tax 4, harmony 8, safety 5). Effort S. Estimate.
- **Area:** feature, ui, etf, tax-optimization.
- **Code:** `src/components/BetriebSection.tsx`, `src/components/betrieb/KapitalEtfSection.tsx`, `src/store/calculatorStore.ts`.
- **Problem:** Disabling `geschaeftsfuehrergehalt`, `zielnettoGesellschafter`, and all benefits requires editing multiple sections across the `Betrieb` tab.
- **Goal:** Add a single `Reine Thesaurierung (0 EUR Entnahme / 0 EUR Benefits)` quick-action button in `BetriebSection.tsx`.
- **Acceptance test:** Clicking the quick-action sets `geschaeftsfuehrergehalt = 0`, `zielnettoGesellschafter = 0`, and disables active benefit expenses.

### Add tax-loss harvesting (`Verlustverrechnung`) ETF lot matcher

- **Rank:** Feature model. Total 25/40 (use 7, tax 8, harmony 6, safety 4). Effort M. Estimate.
- **Area:** feature, tax, etf, tax-optimization.
- **Code:** `src/lib/calculations/etf.ts`, `src/__tests__/betrieb.test.ts`.
- **Problem:** `verkaufeEtfLotsSteueroptimal` sorts lots by gain ratio, but does not model explicit loss-harvesting pairs that offset realized gains to 0 EUR taxable ETF profit.
- **Goal:** Add a loss-harvesting helper in `etf.ts` that pairs loss lots with gain lots to target 0 EUR net taxable ETF gain when losses exist.
- **Acceptance test:** Unit tests verify that pairing a loss lot with a gain lot reduces `etfVerkaufssteuer` to 0 EUR.

### Add `Verlustvortrag` & corporate-profit zeroing solver in `betrieb.ts`

- **Rank:** Feature model. Total 24/40 (use 7, tax 8, harmony 5, safety 4). Effort M. Estimate.
- **Area:** feature, tax, tax-optimization.
- **Code:** `src/lib/calculations/betrieb.ts`, `src/lib/calculations/steuer.ts`, `src/__tests__/betrieb.test.ts`.
- **Problem:** Users cannot see the exact `simulierterGewinn` or realized ETF gain that is fully absorbed by deductible costs, loan interest, and `Verlustvortrag` with 0 EUR corporate tax.
- **Goal:** Add a helper that computes the corporate zero-tax profit ceiling per year (`betriebsausgaben + zinsen + verlustvortrag`).
- **Acceptance test:** Unit tests verify that setting `simulierterGewinn` to the computed ceiling yields 0 EUR `gmbhSteuer`.

### Add `NV-Bescheinigung` (Nichtveranlagungsbescheinigung) private zero-tax mode

- **Rank:** Feature model. Total 24/40 (use 7, tax 8, harmony 5, safety 4). Effort M. Estimate.
- **Area:** feature, tax, etf, tax-optimization.
- **Code:** `src/lib/calculations/privatvergleich.ts`, `src/lib/types.ts`, `src/components/betrieb/KapitalEtfSection.tsx`.
- **Problem:** `privatvergleich.ts` taxes capital gains above `Sparerpauschbetrag` at 26.375 %, even when total private income is below `Grundfreibetrag` (where an NV-Bescheinigung gives 0 EUR tax).
- **Goal:** Add an `nvBescheinigungAktiv` option in `Privatvergleich` that applies `Grundfreibetrag + Sparerpauschbetrag` against private ETF gains when other income is minimal.
- **Acceptance test:** Unit tests verify that enabling `nvBescheinigungAktiv` with 0 EUR other income reduces private ETF tax to 0 EUR up to the combined allowance.

### Add `Tax-Trap` and leakage detector in `validations.ts`

- **Rank:** Feature model. Total 24/40 (use 8, tax 6, harmony 7, safety 3). Effort S. Estimate.
- **Area:** feature, tax, ui, tax-optimization.
- **Code:** `src/lib/validations.ts`, `src/components/EingabeWarnungen.tsx`, `src/__tests__/validations.test.ts`.
- **Problem:** Users accidentally trigger avoidable taxes (such as `Abgeltungsteuer` when `Teileinkünfteverfahren` is cheaper, or unused `Sparerpauschbetrag`) without warning.
- **Goal:** Add tax-efficiency warnings in `ermittleEingabeWarnungen` when an input leaves obvious zero-tax allowances unused.
- **Acceptance test:** `src/__tests__/validations.test.ts` checks that choosing `abgeltung` at a 15 % personal tax rate emits a tax-leakage warning.

### Add multi-year tax-free withdrawal ladder (`Steuerfreie Entnahme-Leiter`) in `ende.ts`

- **Rank:** Feature model. Total 23/40 (use 7, tax 8, harmony 5, safety 3). Effort L. Estimate.
- **Area:** feature, tax, withdrawal, tax-optimization.
- **Code:** `src/lib/calculations/ende.ts`, `src/lib/calculations/ende/bereich2.ts`, `src/components/ende/Bereich2Section.tsx`.
- **Problem:** `Ende` uses static annual `gewinnausschuettung` and `tilgungsrate` values across all years instead of sequencing loan principal, `Grundfreibetrag` salary, and `Teileinkünfte` dividends year by year.
- **Goal:** Add an optional auto-ladder mode in `Bereich 2` that sequences tax-free principal repayments and `Grundfreibetrag`-capped payouts to maintain 0 EUR personal tax per year.
- **Acceptance test:** `src/__tests__/ende.test.ts` checks that auto-ladder mode maintains 0 EUR personal income tax while meeting target net cashflow when funds allow.

### Add shareholder-loan interest shield & § 8 Nr. 1 GewStG add-back check

- **Rank:** Feature model. Total 23/40 (use 6, tax 8, harmony 5, safety 4). Effort M. Estimate.
- **Area:** feature, tax, tax-optimization.
- **Code:** `src/lib/calculations/betrieb.ts`, `src/lib/calculations/steuer.ts`, `src/__tests__/betrieb.test.ts`.
- **Problem:** Interest on a shareholder loan lowers corporate profit toward 0 EUR, but the model does not check the 25 % `Gewerbesteuer` add-back (§ 8 Nr. 1 GewStG) when annual financing charges exceed 200,000 EUR.
- **Goal:** Model the 200,000 EUR `Finanzierungsfreibetrag` and 25 % GewSt add-back in `betrieb.ts`, and compute the optimal loan interest that shields corporate profit without triggering add-back.
- **Acceptance test:** Unit tests verify 0 EUR GewSt add-back below 200,000 EUR interest and 25 % add-back above 200,000 EUR.

### Add silent-partner (`Stiller Gesellschafter`) profit-zeroing calculator

- **Rank:** Feature model. Total 22/40 (use 6, tax 8, harmony 5, safety 3). Effort M. Estimate.
- **Area:** feature, tax, tax-optimization.
- **Code:** `src/lib/calculations/steuer.ts`, `src/components/betrieb/StillerGesellschafterSection.tsx`, `src/__tests__/betrieb.test.ts`.
- **Problem:** Users must guess `einlage` and `gewinnbeteiligungProzent` to shift corporate profit to a silent partner's `Grundfreibetrag` without leaving residual taxable profit in the GmbH.
- **Goal:** Add a helper that suggests the silent-partner profit share needed to bring GmbH taxable profit to 0 EUR while respecting the partner's zero-tax threshold.
- **Acceptance test:** Unit tests verify that applying the suggested share reduces GmbH corporate tax to 0 EUR.

### Add distributing vs. accumulating ETF Vorabpauschale comparison in GmbH

- **Rank:** Feature model. Total 22/40 (use 7, tax 7, harmony 5, safety 3). Effort M. Estimate.
- **Area:** feature, tax, etf, tax-optimization.
- **Code:** `src/lib/calculations/etf.ts`, `src/lib/calculations/betrieb.ts`, `src/__tests__/betrieb.test.ts`.
- **Problem:** `etf.ts` models accumulating ETFs (`Vorabpauschale`) only, so users cannot compare whether distributing ETFs with cash dividends cover `Vorabpauschale` or small operating costs without forced share sales.
- **Goal:** Add an optional annual dividend-yield parameter (`etfAusschuettungsrendite`) in `BetriebState` that credits cash distributions against `Vorabpauschale` and operating expenses.
- **Acceptance test:** Unit tests verify that an ETF whose distribution equals `Vorabpauschale` pays 0 EUR additional `vorabpauschalesteuer` and avoids forced ETF sales for small expenses.

### Add `Erweiterte Gewerbesteuerkürzung` (§ 9 Nr. 1 Satz 2 GewStG) for real-estate assets

- **Rank:** Feature model. Total 22/40 (use 6, tax 8, harmony 4, safety 4). Effort M. Estimate.
- **Area:** feature, tax, tax-optimization.
- **Code:** `src/lib/types.ts`, `src/lib/calculations/betrieb.ts`, `src/components/betrieb/InvestitionenSection.tsx`.
- **Problem:** Real-estate investments inside a GmbH are taxed at ~29.83 % (KSt + GewSt), even though pure property-managing GmbHs qualify for `Erweiterte Gewerbesteuerkürzung` (0 % GewSt).
- **Goal:** Add an `erweiterteGewStKuerzung` toggle on investments/GmbH mode that reduces GewSt on qualifying real-estate income to 0 %.
- **Acceptance test:** Unit tests verify that enabling `erweiterteGewStKuerzung` reduces `gmbhSteuerGewSt` to 0 EUR on qualifying investment profits.

### Add FIFO vs. tax-optimal ETF lot disposal comparison

- **Rank:** Feature model. Total 21/40 (use 6, tax 7, harmony 5, safety 3). Effort M. Estimate.
- **Area:** feature, tax, etf, tax-optimization.
- **Code:** `src/lib/calculations/etf.ts`, `src/__tests__/betrieb.test.ts`.
- **Problem:** Users cannot see how much tax is saved by selling high-cost-basis ETF lots first (`zuzahlung` / `darlehen`) compared to strict FIFO order.
- **Goal:** Add a `FIFO` vs. `Steueroptimal` comparison helper in `etf.ts` and expose the saved tax euros in `BetriebErgebnisSection`.
- **Acceptance test:** Unit tests verify that tax-optimal lot order produces lower or equal `etfVerkaufssteuer` than FIFO when newer lots have higher cost basis.

### Add § 17 Abs. 3 EStG zero-tax liquidation equity ceiling calculator

- **Rank:** Feature model. Total 21/40 (use 6, tax 8, harmony 4, safety 3). Effort S. Estimate.
- **Area:** feature, tax, withdrawal, tax-optimization.
- **Code:** `src/lib/calculations/ende/liquidation.ts`, `src/components/ende/EndeSetupSection.tsx`, `src/__tests__/ende.test.ts`.
- **Problem:** When `liquidationAktiv` is enabled, users do not know the maximum remaining equity (`Stammkapital + Freibetrag + Grundfreibetrag`) that can be liquidated with 0 EUR § 17 EStG exit tax.
- **Goal:** Export `berechneSteuerfreiesLiquidationsLimit` in `liquidation.ts` and show it as a hint in `EndeSetupSection.tsx`.
- **Acceptance test:** `src/__tests__/ende.test.ts` checks that liquidating at `berechneSteuerfreiesLiquidationsLimit` results in 0 EUR `paragraph17Steuer`.

### Add `ErbStG` tax-free share gifting & `Familienstiftung` transfer optimizer

- **Rank:** Feature model. Total 21/40 (use 6, tax 7, harmony 5, safety 3). Effort M. Estimate.
- **Area:** feature, tax, withdrawal, tax-optimization.
- **Code:** `src/lib/calculations/stiftungTransfer.ts`, `src/components/ende/EndeBenefitsTransferSection.tsx`, `src/__tests__/stiftungTransfer.test.ts`.
- **Problem:** Exiting a large GmbH triggers § 17 EStG or dividend tax, whereas gifting shares within 10-year `ErbStG` allowances (400,000 EUR per child / 500,000 EUR spouse) or transferring to a `Familienstiftung` can avoid exit tax.
- **Goal:** Compute remaining wealth vs. `ErbStG` 10-year gift-tax allowances in `stiftungTransfer.ts` and display the tax-free transfer capacity.
- **Acceptance test:** `src/__tests__/stiftungTransfer.test.ts` checks that transfers within configured family allowances report 0 EUR gift tax.

## Priority 4

### Add IHK-Beitrag small-profit exemption (§ 3 Abs. 3 IHKG) toggle

- **Rank:** Feature model. Total 20/40 (use 6, tax 3, harmony 6, safety 5). Effort S. Estimate.
- **Area:** feature, ui, tax-optimization.
- **Code:** `src/store/calculatorStore.ts`, `src/components/KostenListe.tsx`, `src/lib/calculations/betrieb.ts`.
- **Problem:** `defaultBetriebskosten` charges 250 EUR/year `IHK-Beitrag` even when GmbH `Gewerbeertrag` is below the 5,200 EUR statutory exemption threshold.
- **Goal:** Add an option or automatic check that sets `IHK-Beitrag` to 0 EUR in years where taxable profit is <= 5,200 EUR.
- **Acceptance test:** Unit tests verify that small-profit GmbHs with the exemption active incur 0 EUR IHK cost.

### Add Minijob vs. Midijob salary tax-and-GKV cliff analyzer

- **Rank:** Feature model. Total 20/40 (use 6, tax 5, harmony 5, safety 4). Effort M. Estimate.
- **Area:** feature, tax, withdrawal, tax-optimization.
- **Code:** `src/lib/calculations/ende/steuern.ts`, `src/components/ende/Bereich2Section.tsx`, `src/__tests__/ende.test.ts`.
- **Problem:** Choosing a GF salary just above or below `Grundfreibetrag` or `Midijob` limits creates sharp changes in combined income tax + GKV contributions.
- **Goal:** Compute net-to-gross efficiency points (0 EUR, Minijob, Grundfreibetrag, Midijob) and show the 0 %-tax salary sweet spot in `Bereich2Section.tsx`.
- **Acceptance test:** `src/__tests__/ende.test.ts` checks that the sweet-spot helper identifies the salary with minimal combined tax and GKV rate.

### Add private ETF `Entnahmeplan` (living off ETF gains) zero-tax comparison

- **Rank:** Feature model. Total 20/40 (use 6, tax 6, harmony 5, safety 3). Effort M. Estimate.
- **Area:** feature, tax, etf, tax-optimization.
- **Code:** `src/lib/calculations/privatvergleich.ts`, `src/__tests__/betrieb.test.ts`.
- **Problem:** In `Privatvergleich`, selling ETF units only taxes the gain portion (`etfGewinn * 0.7`), so moderate withdrawals often stay below `Sparerpauschbetrag` (0 EUR tax), which is not highlighted against GmbH payouts.
- **Goal:** Track and expose the tax-free gain fraction during private withdrawals and compare effective tax rate vs. GmbH payout.
- **Acceptance test:** `src/__tests__/betrieb.test.ts` checks that private withdrawals whose taxable gain is <= `Sparerpauschbetrag` incur 0 EUR `etfVerkaufssteuer`.

### Add `UG (haftungsbeschränkt)` low-cost formation & § 5a GmbHG reserve model

- **Rank:** Feature model. Total 19/40 (use 6, tax 4, harmony 5, safety 4). Effort M. Estimate.
- **Area:** feature, ui, tax-optimization.
- **Code:** `src/lib/calculations/gruendung.ts`, `src/lib/calculations/betrieb.ts`, `src/components/GruendungSection.tsx`.
- **Problem:** `GruendungSection` assumes a 25,000 EUR GmbH with ~2,780 EUR formation costs, preventing users from modeling an ultra-low-cost `UG` (`Musterprotokoll`, 1 EUR+ capital) and its 25 % statutory reserve rule.
- **Goal:** Add a `UG (Musterprotokoll)` preset in `GruendungSection` and track the mandatory 25 % profit retention until 25,000 EUR capital is reached.
- **Acceptance test:** `src/__tests__/gruendung.test.ts` verifies that selecting `UG` lowers initial formation cash outlay below 1,000 EUR.

### Add Holding-to-Holding 100 % reinvestment cascade model

- **Rank:** Feature model. Total 19/40 (use 5, tax 7, harmony 4, safety 3). Effort M. Estimate.
- **Area:** feature, tax, etf, tax-optimization.
- **Code:** `src/lib/calculations/ende/holdingVergleich.ts`, `src/components/ende/EndeSetupSection.tsx`.
- **Problem:** `holdingVergleich.ts` compares Holding vs. non-Holding in `Ende`, but does not model continuous multi-year reinvestment of 95 %-exempt gains at ~1.5 % tax without private payout.
- **Goal:** Add a pure reinvestment horizon metric in `holdingVergleich.ts` showing the compound wealth difference between 1.5 % Holding tax and 26.375 % private tax.
- **Acceptance test:** Unit tests verify higher net compounded wealth in Holding reinvestment mode over 15+ years.

### Add § 6b EStG reinvestment reserve tax deferral for investment disposals

- **Rank:** Feature model. Total 18/40 (use 5, tax 7, harmony 3, safety 3). Effort M. Estimate.
- **Area:** feature, tax, tax-optimization.
- **Code:** `src/lib/calculations/investition.ts`, `src/lib/types.ts`, `src/components/betrieb/InvestitionenSection.tsx`.
- **Problem:** Disposing long-term real-estate investments in a GmbH triggers immediate corporate tax instead of allowing tax-free rollover into a § 6b EStG reserve.
- **Goal:** Add an optional `paragraph6bRuecklage` toggle on `InvestitionsPosition` that defers capital-gain tax to 0 EUR in the sale year when reinvested.
- **Acceptance test:** Unit tests verify 0 EUR immediate disposal tax when `paragraph6bRuecklage` is active.

### Add zero-waste benefit filter (tax-free benefits vs. zero-cost cash retention)

- **Rank:** Feature model. Total 18/40 (use 6, tax 4, harmony 5, safety 3). Effort S. Estimate.
- **Area:** feature, tax, ui, tax-optimization.
- **Code:** `src/lib/calculations/benefits.ts`, `src/components/betrieb/BenefitsSection.tsx`.
- **Problem:** Benefits like `Tankgutschein` or `Strategieessen` are tax-free, but still consume GmbH cash; when a user wants expenses near 0 EUR, it is unclear which benefits actually improve net wealth.
- **Goal:** Compute net wealth impact (`Steuerersparnis + Konsumwert - Kosten`) per benefit in `benefits.ts` and flag net-negative benefits when minimizing costs.
- **Acceptance test:** Unit tests verify that `berechneBenefitNettoEffekt` accurately separates wealth-increasing benefits from pure consumption outflows.

## Priority 5

### Add `Basiszins = 0 %` / negative-market stress test for zero Vorabpauschale

- **Rank:** Maintenance model. Total 15/40 (reach 5, safety 5, speed 3, unblocks 2). Effort S. Estimate.
- **Area:** testing, etf, tax-optimization.
- **Code:** `src/__tests__/betrieb.test.ts`, `src/lib/calculations/etf.ts`.
- **Problem:** `etf.ts` handles `Vorabpauschale = 0` when `Basiszins <= 0` or annual return <= 0, but needs explicit regression tests for multi-year zero-Vorabpauschale compounding.
- **Goal:** Add dedicated unit tests covering `basiszins = 0`, negative market years, and subsequent recovery years without double taxation.
- **Acceptance test:** `npx jest src/__tests__/betrieb.test.ts` passes all zero-Vorabpauschale edge cases.

### Add JSON export of `SteuerOptimierer` recommendations for tax advisor review

- **Rank:** Feature model. Total 14/40 (use 4, tax 1, harmony 5, safety 4). Effort S. Estimate.
- **Area:** feature, export, ui, tax-optimization.
- **Code:** `src/components/SteuerOptimiererPanel.tsx`, `src/lib/calculations/optimierer.ts`.
- **Problem:** Users who generate a zero-tax strategy cannot export the recommended parameter changes and legal basis notes for their Steuerberater.
- **Goal:** Add a `Vorschläge kopieren / exportieren` button in `SteuerOptimiererPanel.tsx` that exports a structured summary with legal references.
- **Acceptance test:** A component test verifies that clicking export generates a non-empty summary containing all active recommendations.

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
