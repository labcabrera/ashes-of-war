## MODIFIED Requirements

### Requirement: A battle is prepared with a map and two lists
A user SHALL be able to start a battle with any ready-made map or map of their own and two saved lists, which may be the same one. The application MUST show the points
of each side, and warn when they differ by more than 10 percent. One of the sides,
either of them, MAY be given to the computer, with its level. At least one side MUST be of a person.

#### Scenario: Without lists
- **WHEN** a user without saved lists opens the page
- **THEN** it explains that lists are needed and leads to the army builder

#### Scenario: Against the computer
- **WHEN** a user gives side B to the computer at the normal level and starts the battle
- **THEN** the battle shows that side B is played by the computer, and the user plays side A

#### Scenario: Only one computer
- **WHEN** side B is of the computer and the user gives it side A
- **THEN** side B goes back to a person

### Requirement: Sides deploy one unit at a time
Sides SHALL deploy alternately, one unit each time, inside their zone and without overlapping others or impassable ground. When only one side has units left, it MUST place them in a row. The
unit can be moved, turned or changed for another until the player confirms it, and MUST NOT change afterwards. Units SHALL be dragged from the list of available units and on the table. The
application MUST be able to place one unit, or all the remaining ones, by itself. The units of the computer SHALL be placed with its own criteria.

#### Scenario: Different number of units
- **WHEN** a side with four units and one with two deploy, and the first has the initiative
- **THEN** they place them in the order A, B, A, B, A, A

#### Scenario: Outside the zone
- **WHEN** a player drops a unit outside their zone
- **THEN** the unit returns to where it was and the application says why

### Requirement: The battle ends with a result
At the end, the application SHALL show the cost destroyed by each side and who wins. A difference below 10 percent of the larger force is a draw. A player MUST be able to
concede, after confirming it. Against the computer, it is always the person who concedes.

#### Scenario: Close battle
- **WHEN** two forces of 500 points end with 180 and 210 points destroyed
- **THEN** the result is a draw

#### Scenario: Conceding in the turn of the computer
- **WHEN** the player concedes during the turn of the computer
- **THEN** the computer wins

### Requirement: Battles are kept in the browser
Each battle SHALL be saved after each step, with its own copy of the map and of the units of both lists, apart from lists and maps. A user MUST be able to
continue or delete it. Failed saves MUST be reported. Data that cannot be read MUST be kept until the user discards it, and data of an unknown version MUST NOT be overwritten.

#### Scenario: Editing a list during a battle
- **WHEN** a user changes or deletes a list that is being used in a battle
- **THEN** the battle goes on with the units it started with

#### Scenario: The rules changed
- **WHEN** a battle is continued after the ruleset has a new version
- **THEN** a notice says that values may have changed

#### Scenario: Battle from before the computer
- **WHEN** a battle saved before the computer could play is opened
- **THEN** both sides are of people, and it goes on as it was

### Requirement: Dice are rolled by the players
When something needs dice, the application SHALL open a dialog that says what they are for and what each one needs, and the player SHALL choose between rolling them at random and entering the results.
The results MUST be shown as faces of a six-sided die, with a sign other than colour for those that pass, fail or are rolled again. Everything MUST be possible with the keyboard.
Against the computer, each side SHALL roll its own dice: who shoots, those to hit, of penetration and of damage; the side of the target, its checks and saves; and each side, the morale, the recovery and its die of the initiative.
Those of the computer SHALL be rolled at random without asking, and the player MUST NOT be able to enter them, change them or roll them again.

#### Scenario: Real dice
- **WHEN** a player enters a 5 for a shot that needs 3 or more
- **THEN** the die is shown with its five pips as a pass, and the battle goes on with that result

#### Scenario: Sixes
- **WHEN** some shots roll a 6
- **THEN** the dialog asks for those dice again

#### Scenario: Leaving a roll
- **WHEN** a player closes the dialog of a shot before rolling
- **THEN** nothing has been fired, and once a group has been rolled the dialog can no longer be closed

#### Scenario: Nothing to roll
- **WHEN** a command phase starts and no unit has to check its morale or recover
- **THEN** no dialog is shown

#### Scenario: Shot of the computer
- **WHEN** the computer shoots at a unit of the player
- **THEN** its dice are shown already rolled, and the dialog stops for the player to roll the checks and saves of their unit, at random or entering the results

#### Scenario: Shot at the computer
- **WHEN** the player shoots at a unit of the computer
- **THEN** the player rolls to hit, to penetrate and the damage, and the checks and saves of the target are rolled by themselves

#### Scenario: Shot of the computer that misses
- **WHEN** the computer shoots and nothing is asked of the player
- **THEN** its turn goes on without waiting for them

#### Scenario: Initiative against the computer
- **WHEN** the initiative is rolled against the computer
- **THEN** the player rolls one die and the computer the other
