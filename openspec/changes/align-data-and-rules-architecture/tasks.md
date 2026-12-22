# Tasks

## 1. Safety net and data corrections

- [x] 1.1 Save a snapshot of every current unit and weapon game value as a test fixture; verify a test compares it with the loaded catalogue
- [ ] 1.2 Track `.github` and add a workflow with Node.js 26 and pnpm that runs lint, tests and build on pushes and pull requests; verify the commands pass locally and the workflow run is green once pushed
- [x] 1.3 Complete weight, speeds, crew, production dates and source for the six US vehicles, citing each source; verify none of these fields is missing
- [x] 1.4 Correct the frontal slope of the IS-1 with a cited source; verify the value in the entry matches the source
- [x] 1.5 Correct service years that disagree with production (Panzer IV A, B/C and D, Tiger II, Kradschützen) and review Tiger I, which starts in 1944 but was produced from 1942; verify with a test that `from` lies within production years

## 2. Domain and schemas

- [x] 2.1 Add Zod and define schemas for entries, companies, army types and the ruleset in `src/domain/schema`, with inferred types; verify tests accept valid entries and reject each invalid case of the `historical-catalogue` spec
- [x] 2.2 Create `src/data/ruleset.json` with the initial values from design.md; verify it passes its schema
- [x] 2.3 Add a lint rule that forbids React, MUI and `src/components` imports in `src/domain`; verify a temporary violation is reported

## 3. Movement and armour from the ruleset

- [x] 3.1 Implement movement and armour formulas and `deriveCatalogue` in `src/domain/ruleset`, with override support; verify unit tests cover the movement, armour and exception scenarios of the `game-ruleset` spec
- [x] 3.2 Move all vehicle, towed and infantry entries to the new shape with a one-off script; verify all entries pass the schema and no calculated value remains stored
- [x] 3.3 Load units through `deriveCatalogue` and remove the adapters; verify the snapshot test differs only in cross-country and rough movement, and in the values corrected in group 1
- [x] 3.4 Show value in use, calculated value and reason for overrides in the unit profile, in both languages; verify with a component test
- [x] 3.5 Implement `pnpm run report:balance <git-ref>`; verify it lists the expected changes after editing one coefficient
- [x] 3.6 Remove `conversions.ts`, the three data scripts, their package scripts and the root CSV files, after confirming with the project owner that the CSV files hold nothing to keep; verify no references remain
- [x] 3.7 Update the data sections of `AGENTS.md` and `README.md` and the movement chapter of the rules; verify the commands they mention run

## 4. Penetration, hitting, hit points and cost

- [x] 4.1 Implement the penetration profile; verify tests for the KwK 36 table, plate angle conversion and the hand-written fallback
- [x] 4.2 Replace `hitOn` with `ballistic` in all weapons and add the calculated `toHit` to units; verify a test shows every profile keeps its odds against infantry
- [x] 4.3 Implement vehicle hit points; verify the light and heavy vehicle scenario
- [x] 4.4 Implement vehicle cost, choose coefficients using the fit described in design.md, and present the differences with current costs to the project owner; verify the owner has accepted the coefficients
- [x] 4.5 Show penetration profile, ballistic, to-hit and missing historical basis in unit, weapon and comparison views, in both languages; verify with component tests
- [x] 4.6 Update the shooting, light fire, heavy fire and unit profile chapters to these values, in inches, and remove the obsolete notes they replace; verify each example gives the result the app calculates
- [x] 4.7 Add sourced penetration tables for the main armour-piercing ammunition of anti-tank and tank guns, leaving out any without a reliable source; verify each table cites its source and list the guns still missing

## 5. Balance page

- [x] 5.1 Build the `/balance` page with editable coefficients and the comparison table with faction and type filters; verify that editing a coefficient updates the table and leaves the catalogue unchanged
- [x] 5.2 Keep, discard, export and import the draft; verify an exported file passes the ruleset schema, and that an invalid import keeps the draft
- [x] 5.3 Document in `README.md` how to adopt an exported ruleset, including raising its version; verify by following the steps

## 6. Unit search

- [x] 6.1 Move filtering and sorting to `src/domain/search`, with the year filter excluding units, the weapon filter and the sort options; verify tests for each scenario of the `unit-search` spec
- [x] 6.2 Keep filters, sorting, view and page in the URL; verify that going back from a profile restores the search and that unknown values are ignored
- [x] 6.3 Add the weapon filter and sort controls to the interface, in both languages; verify at desktop and phone widths

## 7. Army builder

- [x] 7.1 Move budget and migrations to `src/domain/army` and add storage version 4 with migrations from 1 to 3; verify existing migration tests still pass and that data with an unknown version is preserved
- [x] 7.2 Scale resource limits by points and faction; verify the two resource limit scenarios
- [x] 7.3 Add company types to companies, slot assignment to units and slot checks, and move company labels to translations; verify each company scenario
- [x] 7.4 Add list year, name search, type filter and repeated adding to the unit selector; verify that a 1941 list does not offer later units
- [x] 7.5 Add duplication, delete confirmation, save failure notice, ruleset version notice, and backup of all lists; verify each scenario of the `saved-armies` and `army-builder` specs
- [x] 7.6 Add the printable view; verify in the browser print preview that it has no controls
- [x] 7.7 Update the saved armies section of `AGENTS.md`; verify it matches the new storage version

## 8. Loading and integration checks

- [x] 8.1 Load the rules, wiki and balance routes on demand; verify Asciidoctor is not in the main bundle and compare its size with the current 1.78 MB
- [x] 8.2 Run lint, tests and build, and go through every route in the browser in both languages; verify there are no console errors
- [x] 8.3 Load an army saved by 0.1.1 and one saved by the current version; verify units, points and notices are correct
