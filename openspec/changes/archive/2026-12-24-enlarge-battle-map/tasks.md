# Tasks

## 1. Camera

- [x] 1.1 Add the calculation of the camera (zoom towards a point, limits, whole table) apart from React; verify with unit tests that the point under the pointer does not move and that the table never gets out of sight
- [x] 1.2 Add a frame with wheel, drag, two fingers, buttons and keys; verify with browser tests in a map

## 2. Screen of the battle

- [x] 2.1 Divide `BattleGame` into `BattleTable`, `UnitPanel` and `BattleBar` without changing what it does; verify that every existing test passes
- [x] 2.2 Give the table all the room, with the list of units, the log and the keys over it; verify in a browser test the width of the table at 1920 by 1080, and that the page does not scroll at 900 by 700
- [x] 2.3 Use the new frame, telling apart dragging a unit, turning it and moving the table; verify each row of the table of `design.md` with browser tests
- [x] 2.4 Put the orders, the weapons and the reaction in the floating panel, with the profile folded; verify movement, actions, combat and watch, with the pointer and the keyboard
- [x] 2.5 Add the two bars to the panel and to the units on the table; verify with component tests, a gun with crew casualties included
- [x] 2.6 Place the units to deploy over the edges of the table; verify the deployment with the pointer and the keyboard
- [x] 2.7 Draw the zones only until the first turn; verify with a test

## 3. Terrain

- [x] 3.1 Add `relief` to the three themes and draw the hills with it; verify its contrast in `tests/theme.test.ts` and look at them in grey
- [x] 3.2 Add the detail from near and outlines that do not grow; measure the time of a zoom in a map with 300 elements

## 4. Editor

- [x] 4.1 Use the new frame; verify that dragging elements, points and zones still works
- [x] 4.2 Replace the switch of whole inches with the two steps, ignored with Shift; verify with component tests

## 5. Whole check

- [x] 5.1 Update both translation files and `AGENTS.md`
- [x] 5.2 Run lint, unit tests, build and browser tests
- [x] 5.3 Compare screenshots of the four ready-made maps, before and after, at 1920 by 1080 and 1400 by 900, in the three themes
