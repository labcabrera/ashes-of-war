# Tasks

## 1. Values

- [x] 1.1 Add the new values to `battle.json`, its type and its schema, with 6 turns; verify with the test of the schema
- [x] 1.2 Set the ballistic of the M1 Garand to +1 and raise the ruleset to 0.5.0; verify that the diff of `catalogue-values.txt` only has the Garand and that no cost changes

## 2. Rules

- [x] 2.1 Add the modifier for infantry in the open and the part of the cover that automatic fire ignores; verify with unit tests for rifles, machine guns in each mode, submachine guns, crews, dug-in and dashing infantry, and vehicles
- [x] 2.2 Take 2 points of organisation with a natural 1; verify with unit tests, also with 5 and 6 points already lost
- [x] 2.3 Add the saves as one group of dice; verify with unit tests by cover, with high explosive, at 8 inches and just over, with a unit that is destroyed before using them all, and that the same dice always give the same result
- [x] 2.4 Replace the averages of infantry in the tests with those of `design.md`, with a tolerance of 10 %, and keep those of the tanks; verify that they pass
- [x] 2.5 Update the sections of the rulebook on shooting, light and heavy fire, organisation, movement and turns, with their examples calculated again; verify with `tests/data/battle-rules.test.ts`, extended to every new value
- [x] 2.6 Make a 1 miss also after a 6, unless the 6 was already enough; verify with unit tests of the shot and of its chance, and with the step shown in the dialog

## 3. Saved battles

- [x] 3.1 Raise the battles to version 3 with `saves` in the event of the check; verify with tests that versions 1 and 2 are read whole and an unknown one blocks saving
- [x] 3.2 End a battle that is beyond the last turn at the end of the current one; verify with a unit test for a battle in its seventh turn

## 4. Screen

- [x] 4.1 Show the step of the saves, its reason and the casualties avoided in the dialog and the log, in both languages; verify with unit tests of the texts and a browser test of a shot at a squad in cover
- [x] 4.2 Explain the bonus for infantry in the open in the modifiers and the modes, and stop offering "exposed target" with it; verify with unit and browser tests
- [x] 4.3 Look at the dialog with saves in the three themes, and with only the keyboard

## 5. Whole check

- [x] 5.1 Update `AGENTS.md` with the new kind of roll and the values of the open and the saves; verify that it matches the code
- [x] 5.2 Run lint, unit tests, build and browser tests
- [x] 5.3 Compare the engine with the results of `docs/reports/propuesta-letalidad-cobertura.md` for fire of one, two and three squads; verify that the differences are inside its margin of error
