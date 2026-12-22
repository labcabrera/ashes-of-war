# Tasks

## 1. Map and terrain

- [x] 1.1 Define the types and the Zod schema of maps, elements and zones, with their limits; verify with unit tests valid maps of the three shapes, and maps out of limits, with repeated ids or with invalid numbers
- [x] 1.2 Add `src/data/terrain.json` with the draft effects and its schema; verify with a test that every kind has effects and a name in both languages
- [x] 1.3 Calculate the terrain at a point, with turned elements, lines and order; verify with unit tests a bridge over a river, a turned building, a bend of a road and open ground
- [x] 1.4 Implement the changes of a map (add, move, turn, resize, points, effects, copy, order, delete, size and zones) and the history; verify each with unit tests, among them a smaller table and undoing a deletion

## 2. Keeping the maps

- [x] 2.1 Read, migrate and keep unreadable maps, and read files; verify with unit tests current data, an unknown version, a damaged map among good ones, a backup and the file of a list
- [x] 2.2 Create `useMaps`, with saving, failures, export and import; verify with unit tests as in `useArmyList`, and that the tests of saved lists still pass without changes
- [x] 2.3 Document in `AGENTS.md` the key, the format, the terrain file and how to change them; verify that it names existing files

## 3. Viewing

- [x] 3.1 Draw a map as SVG with patterns, grid, zones, scale and legend; verify with a component test the names of its elements, and by eye the ten kinds in the three themes and in shades of grey
- [x] 3.2 Add the four ready-made maps with texts in both languages; verify with a test that they follow the schema, that their zones do not overlap and that one is asymmetric
- [x] 3.3 Create the page with the ready-made maps and those of the user, and the links in the header and the footer; verify that `pages.spec.ts` opens every ready-made map and that the header fits from 900 pixels in both languages (the menu button stays up to 960)
- [x] 3.4 Show a map on small screens with zoom, copy, export and delete, and the notice about editing; verify with a browser test on a phone that it fits the width

## 4. Editor

- [x] 4.1 Create the editor with the palette of terrain, choosing, dragging, turning and resizing with whole inches; verify with a browser test that adds a wood, moves and turns it, and finds it the same after reloading
- [x] 4.2 Edit the points of roads and rivers, and the deployment zones with the notice of overlap; verify with browser tests
- [x] 4.3 Add the panel of the chosen element with numbers, effects, order, copy and delete; verify with component tests that a changed effect is marked and can be returned to the original one
- [x] 4.4 Add undo, redo and zoom, with their usual keys; verify with component tests, and with a browser test that a drag is undone at once
- [x] 4.5 Make every action possible from the list of elements with the keyboard, with announcements; verify with a browser test that builds a small map without a pointer

## 5. Files

- [x] 5.1 Add export, backup, import, and the notices of failed saves and unreadable maps to the page; verify with browser tests a round trip of a map, a file of a list and data of a newer version

## 6. Final check

- [x] 6.1 Run lint, unit tests, build and browser tests; verify that all pass and that saved lists and game values do not change
- [x] 6.2 Review screenshots of the list of maps, each ready-made map and the editor at 390, 900 and 1400 pixels in the three themes; verify that nothing is cut or overlaps
