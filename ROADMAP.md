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

No open entry.

## Priority 3

No open entry.

## Priority 4

No open entry.

## Priority 5

No open entry.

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
