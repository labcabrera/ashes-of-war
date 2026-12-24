# Tasks

## 1. Ruleset

- [x] 1.1 Replace `towed` with bands by weight in the schema and in `toHitValue`; verify with unit tests at both sides of each limit, and that unsorted bands are rejected
- [x] 1.2 Set the new values in `ruleset.json` with version 0.6.0, and the ballistic of the ZiS-2 to +3; verify with `pnpm run report:balance HEAD` that only the to-hit of infantry, towed weapons and the ten vehicles, and the ZiS-2, change, and that no cost does
- [x] 1.3 Review the diff of `catalogue-values.txt` against the proposal before accepting it

## 2. Battles

- [x] 2.1 Raise `open` and `exposed` in `battle.json`; verify with unit tests that rifles, machine guns in each mode, submachine guns and dashing infantry need the same as before in the open
- [x] 2.2 Test that a gun is easier to hit than a squad in light, heavy and fortified cover, for rifles and machine guns
- [x] 2.3 Replace the averages in cover of the tests with those of `design.md`, with a tolerance of 10 %, and keep those in the open and of the tanks, except the Panther G against the T-34-85, which goes from 3.7 to 4.8 turns; verify that they pass

## 3. Balance page

- [x] 3.1 Show the bands of towed weapons with their names in both languages; verify with a test of the page
- [x] 3.2 Complete the drafts and files that have a single value for towed weapons; verify with a test that the rest of the draft is kept

## 4. Rulebook and guide

- [x] 4.1 Update the table of to-hit, the modifiers and the examples in `shooting`, `light-fire`, `unit-profile` and `movement`; verify with `tests/data/battle-rules.test.ts`, extended to the table of to-hit
- [x] 4.2 Update `AGENTS.md` if it says something that is no longer true

## 5. Whole check

- [x] 5.1 Run lint, unit tests, build and browser tests
- [x] 5.2 Compare the engine with the tables of `design.md`; verify that the differences are inside their margin of error
- [x] 5.3 Look at a unit, the comparison and the balance page in the browser, with an infantry squad and guns of each band
