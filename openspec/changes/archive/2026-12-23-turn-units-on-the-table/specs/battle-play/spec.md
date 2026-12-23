## ADDED Requirements

### Requirement: Units are turned on the table
The chosen unit SHALL have a handle on the table while its player can turn it. Dragging it MUST show where the unit would look, and releasing it SHALL turn the unit without moving it.

#### Scenario: Turning after moving
- **WHEN** a player has moved a vehicle and drags its handle
- **THEN** the vehicle looks there and stays in its place

#### Scenario: Infantry
- **WHEN** a player turns an infantry unit
- **THEN** its arrow looks there, and it can still shoot in any direction

### Requirement: The chosen unit is deselected on the map
Clicking on the map out of the units SHALL deselect the chosen unit without giving it any order. The targets of its weapons MUST be kept. While a unit is being deployed, clicking places it instead.

#### Scenario: Inside its zone
- **WHEN** a player chooses a unit that can move and clicks on an empty place of its zone
- **THEN** the unit is deselected and stays where it was

## MODIFIED Requirements

### Requirement: A movement can be undone
A player SHALL be able to undo their last movements while nothing has been rolled since. What has been rolled MUST NOT be undone. In the movement phase, the last unit that has moved SHALL have an
icon under it that undoes its movement and its turns since then, until another unit moves.

#### Scenario: Movement seen by a unit on watch
- **WHEN** a movement has caused a shot of an enemy on watch
- **THEN** it can no longer be undone

#### Scenario: Another unit moves
- **WHEN** a player moves a unit and then another one
- **THEN** only the second one has the icon

#### Scenario: Another unit has been turned
- **WHEN** a player moves a unit, turns another one and undoes the movement
- **THEN** the first one goes back to its place and the other stays turned

### Requirement: Units are moved by dragging them
In the movement phase, choosing a unit that can move SHALL show the zone where it can go at the chosen speed, with the terrain, the enemies and its state taken into account. Dragging the unit to a
place of the zone SHALL move it there by the way that uses least movement. It MUST also be possible to trace the way by hand or with the keyboard
and confirm, and on a touch screen to press a place of the zone and confirm.

#### Scenario: Behind a building
- **WHEN** a player drags a unit to the other side of a building and it has movement enough to go round it
- **THEN** the unit goes round it, and the distance is that of the whole way

#### Scenario: Out of the zone
- **WHEN** a player drags a unit where it cannot get
- **THEN** the unit stays at the last place where it can end in that direction, and moves there when it is dropped

#### Scenario: Without anywhere to go
- **WHEN** a player drags a unit in a direction in which it cannot advance
- **THEN** the unit stays where it was and the application says so
