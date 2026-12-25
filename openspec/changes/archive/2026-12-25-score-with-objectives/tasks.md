# Tasks

## 1. Rules

- [x] 1.1 Range and points in `battle.json`, layouts in `objectives.json`, and their schemas; verify that every layout is symmetric, on the table and valid on every ready-made map and on one with its zones at the sides
- [x] 1.2 `controlOf` in `objectives.ts`; verify the limit of 6 inches, ties, and units that are shaken, destroyed, fled or not deployed
- [x] 1.3 Points at the start of the command phase and at the end of the turn, with the event `score`; verify the 10, 3, 5 and 8 points, that only the active side scores, and the first and last turns
- [x] 1.4 Points for destroyed units, chosen turns, result by points, and turns passed over of a side without units; verify that a battle saved without objectives ends as before
- [x] 1.5 Version 8 of the saved battles; verify versions 1 to 7, and that objectives, `held` and events are kept after reloading

## 2. Screen

- [x] 2.1 Choice of the layout and of the turns in the preparation, with the preview on the map
- [x] 2.2 Objectives on the table with who controls them, and the button of the range, remembered; look at it with the three themes and with photographs
- [x] 2.3 Points in the bar with their detail, log, announcements and result, in both languages

## 3. Computer

- [x] 3.1 Objectives in the value of a place, the deployment and the posture; verify the scenes of the specification, and that battles without objectives have the same orders as before
- [ ] 3.2 Layout as an option of `report:opponent`, with the points; try the weights of both levels, and review them with the owner

## 4. Rulebook and documentation

- [x] 4.1 `round.adoc` and `missions.adoc`, and the wiki; compare the values with `tests/data/battle-rules.test.ts`
- [x] 4.2 `AGENTS.md` and `docs`, and version 9 and the result of a battle in the change `add-computer-opponent`

## 5. Whole check

- [x] 5.1 Browser test: preparing a battle with objectives, scoring, hiding the range and reloading
- [x] 5.2 Lint, unit tests, build and browser tests
- [x] 5.3 Button that hides the objectives, with its browser test
