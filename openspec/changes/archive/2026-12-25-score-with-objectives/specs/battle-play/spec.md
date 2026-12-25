## ADDED Requirements

### Requirement: A layout of objectives is chosen with the map
When a battle is prepared, the player SHALL choose between several layouts of objectives, seen on the map before starting, and the number of turns. Every layout MUST be symmetric for both zones and work on every map, also on those of the user. A battle that has started MUST keep its objectives.

#### Scenario: Changing the map
- **WHEN** a player chooses three objectives in line and then another map
- **THEN** the preview shows them halfway between the zones of the new map

#### Scenario: Exchanging the zones
- **WHEN** the side with the initiative chooses the other zone
- **THEN** the objectives stay where they were, at the same distance from both sides

#### Scenario: Shorter battle
- **WHEN** a player chooses 4 turns and starts the battle
- **THEN** it ends after 4 turns of each side

### Requirement: Objectives are seen on the table
The table SHALL show each objective and which side controls it at that moment, not only by colour. A button MUST show and hide them, another one only their range, and the choices MUST be remembered. Objectives and ranges MUST NOT get in the way of choosing or moving units.

#### Scenario: Arriving at an objective
- **WHEN** a unit ends its movement within the range of an objective without other units
- **THEN** the objective is shown as controlled by its side

#### Scenario: Hiding the range
- **WHEN** a player hides the range and opens another battle
- **THEN** the objectives are shown without their range

#### Scenario: Hiding the objectives
- **WHEN** a player hides the objectives
- **THEN** neither they nor their range are drawn, and they still give the same points

### Requirement: The points of each side are always seen
The points of both sides SHALL always be in sight, with the detail of what gave them in each turn. Each time that a side scores, the log MUST say how many points, for which objectives and why, and it MUST be announced.

#### Scenario: Start of the command phase
- **WHEN** the command phase of a side that controls two objectives starts
- **THEN** its points go up by 20, and the log names both objectives

### Requirement: Battles from before the objectives go on
Battles saved before the objectives existed SHALL be readable, and go on without objectives and with their way of deciding who wins.

#### Scenario: Battle in its third turn
- **WHEN** a battle saved by the previous version is opened
- **THEN** it goes on as it was, without objectives or points

## MODIFIED Requirements

### Requirement: The battle ends with a result
At the end, the application SHALL show who wins, the points of each side and the cost that it has destroyed. A player MUST be able to
concede, after confirming it. Against the computer, it is always the person who concedes.

#### Scenario: Close battle
- **WHEN** a battle ends with the same points for both sides
- **THEN** the result is a draw

#### Scenario: Conceding in the turn of the computer
- **WHEN** the player concedes during the turn of the computer
- **THEN** the computer wins
