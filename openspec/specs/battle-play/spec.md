# battle-play Specification

## Purpose
Lets two players prepare, play, save and finish a battle with their lists and maps on the same screen.

## Requirements

### Requirement: A battle is prepared with a map and two lists
A user SHALL be able to start a battle with any ready-made map or map of their own and two saved lists, which may be the same one. The application MUST show the points
of each side, and warn when they differ by more than 10 percent.

#### Scenario: Without lists
- **WHEN** a user without saved lists opens the page
- **THEN** it explains that lists are needed and leads to the army builder

### Requirement: Units that cannot fight yet are left out
Aircraft, medics, mortars and towed or self-propelled artillery SHALL be left out of the battle, and their cost MUST NOT count. The
application MUST name them before the battle starts, with the reason.

#### Scenario: List with a mortar
- **WHEN** a user chooses a list that has a mortar team
- **THEN** the preparation says that it will not take part, and the points of that side do not include it

### Requirement: The initiative decides the zones
Before the deployment each side SHALL roll a D6, again if they tie. The highest has the initiative: it chooses its deployment zone, deploys first and has the first turn.

#### Scenario: Choosing the other zone
- **WHEN** the side with the initiative chooses a zone
- **THEN** the other side gets the other one, and the units of both face the enemy

### Requirement: Sides deploy one unit at a time
Sides SHALL deploy alternately, one unit each time, inside their zone and without overlapping others or impassable ground. When only one side has units left, it MUST place them in a row. The
unit can be moved, turned or changed for another until the player confirms it, and MUST NOT change afterwards. Units SHALL be dragged from the list of available units and on the table. The
application MUST be able to place one unit, or all the remaining ones, by itself.

#### Scenario: Different number of units
- **WHEN** a side with four units and one with two deploy, and the first has the initiative
- **THEN** they place them in the order A, B, A, B, A, A

#### Scenario: Outside the zone
- **WHEN** a player drops a unit outside their zone
- **THEN** the unit returns to where it was and the application says why

### Requirement: What can be done is seen before doing it
The application SHALL show, for the chosen unit, how far it can go, and for each target the distance, the modifiers and the chance to hit before shooting. When a
unit or a target cannot be used, it MUST say why.

#### Scenario: Shot without sight
- **WHEN** a player points at an enemy that is behind a building
- **THEN** the application says that the building blocks the sight

### Requirement: Results are explained
Each roll SHALL appear in a log with its dice, its modifiers and its result, in the language of the interface. Rolls MUST NOT change after reloading the page.

#### Scenario: Reloading to try again
- **WHEN** a player reloads the page after a shot
- **THEN** the result of the shot is the same, and so are the next rolls

### Requirement: A movement can be undone
A player SHALL be able to undo their last movements while nothing has been rolled since. What has been rolled MUST NOT be undone.

#### Scenario: Movement seen by a unit on watch
- **WHEN** a movement has caused a shot of an enemy on watch
- **THEN** it can no longer be undone

### Requirement: The battle ends with a result
At the end, the application SHALL show the cost destroyed by each side and who wins. A difference below 10 percent of the larger force is a draw. A player MUST be able to
concede, after confirming it.

#### Scenario: Close battle
- **WHEN** two forces of 500 points end with 180 and 210 points destroyed
- **THEN** the result is a draw

### Requirement: Battles are kept in the browser
Each battle SHALL be saved after each step, with its own copy of the map and of the units of both lists, apart from lists and maps. A user MUST be able to
continue or delete it. Failed saves MUST be reported. Data that cannot be read MUST be kept until the user discards it, and data of an unknown version MUST NOT be overwritten.

#### Scenario: Editing a list during a battle
- **WHEN** a user changes or deletes a list that is being used in a battle
- **THEN** the battle goes on with the units it started with

#### Scenario: The rules changed
- **WHEN** a battle is continued after the ruleset has a new version
- **THEN** a notice says that values may have changed

### Requirement: The state of the units can be told apart
Units SHALL be drawn with their NATO symbol, their side, their facing if they have one, and their hit points and lost organisation. Sides and states
MUST NOT be told apart only by colour.

#### Scenario: Printed in grey
- **WHEN** a battle is seen without colours
- **THEN** the units of each side and the shaken ones can still be recognised

### Requirement: Battles are played on a large screen, also with the keyboard
Playing SHALL need a window of 900 pixels or more; in a smaller one the battle and its log MUST be shown without playing. Every step MUST be possible
with the keyboard, with units and targets in lists with names, and results MUST be announced.

#### Scenario: Shooting without a pointer
- **WHEN** a player chooses a unit, a target and a weapon in the lists and confirms with the keyboard
- **THEN** the shot is resolved and its result is announced

### Requirement: Units are moved by dragging them
In the movement phase, choosing a unit that can move SHALL show the zone where it can go at the chosen speed, with the terrain, the enemies and its state taken into account. Dragging the unit to a
place of the zone SHALL move it there by the way that uses least movement. It MUST also be possible to press a place and confirm, and to trace the way by hand or with the keyboard.

#### Scenario: Behind a building
- **WHEN** a player drags a unit to the other side of a building and it has movement enough to go round it
- **THEN** the unit goes round it, and the distance is that of the whole way

#### Scenario: Out of the zone
- **WHEN** a player drops a unit where it cannot get
- **THEN** the unit stays where it was and the application says why

### Requirement: The rules of the chosen unit are shown
Choosing a unit of either side SHALL show its game profile beside the table: values, movement, armour, weapons and special rules. Each special rule MUST open its explanation without leaving the battle.

#### Scenario: Enemy unit
- **WHEN** a player chooses an enemy unit in the movement phase
- **THEN** its profile is shown, without orders for it
