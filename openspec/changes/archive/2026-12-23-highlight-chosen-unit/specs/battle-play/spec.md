## ADDED Requirements

### Requirement: The chosen unit stands out
While a unit of the table is chosen, the other units MUST be dimmed, except its targets and the enemies that its chosen weapon can shoot at. Dimmed units MUST still be
possible to choose.

#### Scenario: Choosing a unit
- **WHEN** a player chooses a unit
- **THEN** the others are dimmed, and it has no circle or light around it

#### Scenario: Choosing a weapon
- **WHEN** a player chooses a weapon of the unit
- **THEN** the enemies that it can shoot at are no longer dimmed

### Requirement: Units can be shown with photographs
A button over the table SHALL change between the symbols of the units and their photographs, and the choice MUST be remembered. With photographs, the side, the facing, the hit points and the state
of each unit MUST still be seen, around the photograph and not over it.

#### Scenario: Coming back
- **WHEN** a player chooses photographs and opens the battle again
- **THEN** the units are shown with photographs

#### Scenario: Photograph that cannot be loaded
- **WHEN** the photograph of a unit cannot be loaded
- **THEN** its symbol is shown

## MODIFIED Requirements

### Requirement: The state of the units can be told apart
Units SHALL be drawn with their NATO symbol, or their photograph if the player asks for it, their side, their facing if they have one, and their hit points and lost organisation. Sides and states
MUST NOT be told apart only by colour.

#### Scenario: Printed in grey
- **WHEN** a battle is seen without colours
- **THEN** the units of each side and the shaken ones can still be recognised
