## ADDED Requirements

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
