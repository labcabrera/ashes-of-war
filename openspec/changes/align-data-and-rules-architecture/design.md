# Design

## Context

See proposal.md for the motivation. Current state that shapes the approach:

- `src/data` has 62 vehicles, 13 towed weapons, 19 infantry units, 60 weapons and 2 companies, one JSON file
  each. Infantry has no historical data. Six US vehicles lack weight, speed, production dates and source.
- `src/utils/conversions.ts` holds the formulas; `scripts/update-game-data.mjs` writes results into the JSON.
- Only one weapon (`german-kwk-36-l56`) has a penetration table; 76 profiles have a hand-written penetration.
- All vehicles have 8 hit points and all units have a resilience of 3.
- The rules describe D6 + ballistic ≥ to-hit (`shooting.adoc`) and penetration as `AP base/step/modifier`
  (`heavy-fire.adoc`). `light-fire.adoc` still uses a hit-on value per weapon, with sixes rolled again.
- Node.js 26 runs TypeScript directly, so scripts can import the domain code without compiling it.

## Goals / Non-Goals

**Goals:**

- One implementation of the calculation, used by the app, the balance page, the tests and the scripts.
- Every task group leaves the application working and can be released on its own.

**Non-Goals:**

- Final balance. Initial coefficients are a starting point for playtesting.
- Calculating resilience, recover, morale, resource costs, shots or ballistic bonus. They depend on training
  and doctrine, or lack enough data, and remain hand-written.
- Calculating infantry and towed weapon costs, hit points or movement.
- Simulating combat, and translating the remaining rules chapters into English.

## Decisions

**Calculate when the application loads.** A pure function, `deriveCatalogue(entries, ruleset)`, produces the
units and weapons the UI uses. Generating files at build time was rejected: it brings back stored copies, and
the balance page needs the calculation in the browser anyway. About 150 entries make the cost negligible.

**`src/domain` has no React, DOM or Vite imports.** It holds `schema/` (Zod), `ruleset/` (one file per
formula), `army/` (budget, company checks, migrations) and `search/` (filter and sort). `src/data` only loads
JSON. Reorganising the rest of `src` by feature was rejected: large diff, little gain.

**Entry shape.** All kinds share the same outline:

```json
{
  "id": "german-tiger-i", "name": "Tiger I", "type": "tank", "faction": "german",
  "from": 1942, "to": 1945, "reviewedAt": "2026-06-10",
  "historical": { "combatWeightTons": 56.9, "speedKmh": {}, "armor": {}, "sourceUrl": "" },
  "game": { "resilience": 3, "recover": 3, "morale": 4, "resourceCosts": {}, "weapons": [], "keywords": [] },
  "overrides": { "cost": { "value": 68, "reason": "Playtest 2027-01" } }
}
```

`game` only accepts values the ruleset does not calculate for that entry. TypeScript types are inferred from
the Zod schemas, which replaces the hand-maintained types and the validation functions in the tests.

**Ruleset file.** `src/data/ruleset.json` holds a semantic version and these groups:

| Group | Formula | Initial value |
| --- | --- | --- |
| Movement | road = road speed × pace; cross-country = off-road speed × pace; rough = cross-country × factor | paces 0.45 / 0.8 / 1; factor 0.5 |
| Armour | thickness ÷ cos(inclination) ÷ mm per point | 10 mm |
| Penetration | see below | 25 m per inch, base distance 24 inches |
| To-hit | infantry, towed and aircraft: fixed; vehicles: by weight band | 7; ≤10 t: 6, ≤30 t: 5, ≤40 t: 4, above: 3 |
| Vehicle hit points | base + weight ÷ tonnes per point, with a maximum | 4 + 1 per 8 t, maximum 12 |
| Vehicle cost | weighted sum of armour, best penetration, movement and hit points | fitted in task 4.4 |
| Resources | rate per 100 points by faction, with common rates | current limits ÷ 180 points; common: average |

The to-hit bands reproduce the KV-1 example in `shooting.adoc` (47 t, to-hit 3).

**Penetration profile.** Each table value is divided by the cosine of its plate angle, because armour values
already include slope; comparing a 30° table with them directly would understate every gun. The base value is
the penetration interpolated at the base distance. The step is the distance over which penetration falls by one
point beyond it, from a linear fit rounded to 5 inches, always with a −1 modifier. For the KwK 36 the
table gives about 12 at 24 inches, close to the `10 24/20/-1` example in the rules. Keeping several table rows
in the profile would be more exact but harder to use at the table.

**Ballistic bonus = 7 − hitOn.** With infantry at to-hit 7, every existing profile keeps its current odds
against infantry, including those above 6 that rely on rolling sixes again. A profile with `hitOn` 4 gets +3,
as the Panzer IV example in the rules has. The hit probabilities in the KwK 36 table stay as reference: one
weapon is not enough to justify a formula.

**Vehicle cost starts from a fit to the current costs, then is reviewed.** A linear fit on current data explains
79 % of the variation with a mean error of 6 points, but it gives no weight to side armour, so its raw
coefficients are not good balance. The fit is a reference and the chosen coefficients are reviewed by the
project owner. No override is created automatically to preserve an old cost.

**Overrides need a reason and never hide the calculated value.** The derived unit carries both, so the profile
page and the balance page can show them.

**Balance report.** `pnpm run report:balance <git-ref>` reads entries and ruleset from that revision with
`git show`, derives both sides with the current formulas and prints the differences. It cannot read revisions
older than the new entry shape; for the migration itself, a snapshot of today's values is used (task 1.1).

**Balance page.** Route `/balance`, loaded on demand, linked from the footer rather than the main menu and
marked as a design tool. The draft is stored under `aow:ruleset-draft` and passed to `deriveCatalogue` locally.

**Search state in the URL.** `useSearchParams` becomes the only state of the catalogue filters. Text input
replaces the history entry, so typing does not fill the browser history.

**Army storage version 4** adds optional `year` and `rulesetVersion` to armies, `companyTypeId` to company
nodes and `slotId` to unit nodes, and removes the unused `position`. The slot is stored because several slots of
a company accept the same unit type, so it cannot be deduced. Checks warn and never block, since lists are
often saved unfinished. The unknown-version path stops returning an empty store that is written back.

**Company labels become translation keys.** They are only in Spanish inside the JSON today.

**AsciiDoc is loaded on demand.** Rules and wiki routes become lazy, which takes Asciidoctor out of the main
bundle.

**Continuous integration with GitHub Actions**, using Node.js 26 and pnpm. This requires removing `.github`
from `.gitignore`.

## Risks / Trade-offs

- [Movement drops noticeably: cross-country tactical movement falls by 6 to 7 inches on average] → Intended by
  the decision to use historical off-road speeds; the snapshot report shows it and the pace is adjustable.
- [Most guns have no penetration table] → Hand-written values keep working and are marked; tables are added
  with a source, and never filled in from memory.
- [Historical corrections change balance unexpectedly] → Corrections are a separate group, reported first.
- [Users' lists change cost] → Lists record the ruleset version and show a notice.
- [The change is large] → Groups are ordered so that work can stop after any of them.

## Migration Plan

1. Record a snapshot of all current game values.
2. Correct data errors, then move entries to the new shape with a one-off script, deleted afterwards.
3. Compare derived values with the snapshot. Every difference must come from a listed decision.
4. Release. Armies migrate on load. Going back to the previous version is not possible for stored lists, so
   the release notes recommend a backup first.

## Open Questions

- Whether a natural 1 always misses. With to-hit 3 and a ballistic bonus of +3, a shot without negative
  modifiers cannot fail. This only affects the text of the rules.
