## ADDED Requirements

### Requirement: What the chosen unit sees is shown
The table SHALL show what the chosen unit, of any side, sees from its place, in translucent colours: green where a target would have no cover, and orange where the terrain would give it cover. What it does not see has no colour. While it is dragged or has a
path traced, it SHALL be what it would see from where it would end. It MUST use the same rules of sight and cover as shots.

#### Scenario: Choosing and turning a unit
- **WHEN** a player chooses a unit, or turns it
- **THEN** what it sees from its place is shown, together with its firing angles

#### Scenario: Behind the woods
- **WHEN** a player drags a unit to a place with woods in front of it
- **THEN** the open ground before the woods is green, the woods are orange, and what is behind them has no colour

#### Scenario: No unit is chosen
- **WHEN** the player leaves the chosen unit
- **THEN** the area is no longer shown

### Requirement: Enemies in sight are highlighted
The enemies that the chosen unit sees SHALL be highlighted and not dimmed: in green without cover, and in orange with a broken outline with cover, also when it comes from being dug in. The highlight MUST follow the unit while it is moved, and be part
of the name of each enemy for screen readers. Being in sight does not say that a weapon points at them or reaches them.

#### Scenario: One enemy behind the woods
- **WHEN** a player chooses a unit with an enemy in the open and another behind the woods
- **THEN** only the first one is highlighted

### Requirement: The area seen can be hidden
A button over the table SHALL show and hide what the chosen unit sees and its highlights, and the choice MUST be remembered. The areas with and without cover MUST NOT be told apart only by colour, and MUST NOT get in the way of the pointer.

#### Scenario: Hidden by the player
- **WHEN** a player hides it and opens the battle again
- **THEN** choosing or moving a unit does not show it
