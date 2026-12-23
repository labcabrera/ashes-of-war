# Tasks

## 1. Values and rulebook

- [x] 1.1 Add the damage bands to the ruleset, its schema and version 0.4.0, calculate the damage of each weapon and show it in its page and in the unit profiles; verify with unit tests the 75 mm, each limit and a shaped charge, and with `report:balance` that no cost changes
- [x] 1.2 Add the draft high explosive profiles of the eleven guns listed in the design; verify the diff of `catalogue-values.txt` only adds them
- [x] 1.3 Create `src/data/battle.json`, marked as draft, with its schema; verify with a test that it is valid
- [x] 1.4 Update the chapters of shooting, light fire, heavy fire, organisation, morale, movement, actions and turns, removing the contradictions; verify with a test that the values of their tables match both files, and that links and keyword dialogs still work

## 2. Engine

- [x] 2.1 Define the state, the orders, the events and the seeded dice; verify with unit tests that the same seed and orders give the same battle, and that an order against the rules changes nothing
- [x] 2.2 Create the forces from a list, leaving out the units that cannot fight, and the deployment, also automatic; verify with unit tests quantities, a mortar, an aircraft, a unit outside the zone and a full zone
- [x] 2.3 Implement movement by paths; verify with unit tests a wood, a road, a bridge, a river, the edge of the table, enemies and a stationary vehicle that dashes
- [x] 2.4 Implement sight, cover, sides and angles; verify with unit tests a building between, both units in a wood, a wall near and far, a hull weapon, and the four sides of a turned vehicle
- [x] 2.5 Implement the roll to hit with its modifiers and its chance; verify with unit tests each modifier, the open roll, the natural 1, and that the chance agrees with many rolls
- [x] 2.6 Implement penetration and damage to vehicles, wrecks and light fire on them; verify with unit tests the scenarios of the Tiger I and each band of damage
- [x] 2.7 Implement the checks of infantry and guns, bases, weakened squads and direct high explosive; verify with unit tests each result of the check and the threshold of a gun
- [x] 2.8 Implement organisation and morale; verify with unit tests each reason to check, shaken units, fleeing, the limit of the casualties and the unit disorganised but determined
- [x] 2.9 Implement the four actions and the special rules of weapons; verify each with unit tests, among them a tank seen only in the middle of its path
- [x] 2.10 Implement turns, end and result; verify with unit tests the last turn, a side without units, a draw and conceding, and with a test that plays 200 battles with random valid orders without breaking any limit
- [x] 2.11 Compare the engine with the averages of the approved rules (Panzer IV G and T-34/76, Tiger I and T-34/85, squads in the open and in cover); verify that they differ less than 10 percent, or explain why

## 3. Keeping the battles

- [x] 3.1 Read, check and keep battles, and create `useBattles`; verify with unit tests current data, an unknown version, a damaged battle among good ones, a unit that no longer exists and a full storage
- [x] 3.2 Document in `AGENTS.md` the engine, both files of values, the key and the format; verify that it names existing files

## 4. Playing

- [x] 4.1 Create the page with the battles in progress and the preparation, and the links in the header and the footer; verify with a browser test the lack of lists, the warning of points and the units left out, and that the header fits in both languages
- [x] 4.2 Draw the units over the map with symbol, side, facing and state, in the three themes; verify with a component test their names and by eye in shades of grey
- [x] 4.3 Add the deployment; verify with a browser test placing, turning, a rejected place and the automatic one
- [x] 4.4 Add the phases and movement, with the reach, the points of the path and undo; verify with a browser test
- [x] 4.5 Add shooting, with targets, reasons, modifiers and chance, the actions and the question to the player on watch; verify with browser tests of fixed seed
- [x] 4.6 Add the log, the result and conceding, in both languages; verify with a component test that every kind of event has its text
- [x] 4.7 Make every step possible with the keyboard, with announcements; verify with a browser test that plays a turn without a pointer
- [x] 4.8 Show battles without playing on small screens, and the notices of failed saves, unreadable data and changed rules; verify with browser tests, one on a phone

## 5. Final check

- [x] 5.1 Play a whole battle with two lists of about 500 points, noting the time of a turn and the rules that feel wrong; verify that it ends with a result and give the notes to the owner
- [x] 5.2 Run lint, unit tests, build and browser tests; verify that all pass and that saved lists, maps and costs do not change
- [x] 5.3 Review screenshots of the preparation, the deployment, a turn and the result at 390, 900 and 1400 pixels in the three themes; verify that nothing is cut or overlaps

## 6. Deployment by turns

- [x] 6.1 Roll for the initiative, choose the zone and deploy alternately in the engine; verify with unit tests ties, both zones, different numbers of units, changing the unit before confirming and a full zone
- [x] 6.2 Drag units from the list of available ones and on the table, also with the keyboard; verify with browser tests
- [x] 6.3 Update the chapter of turns of the rulebook and check everything again, with screenshots
