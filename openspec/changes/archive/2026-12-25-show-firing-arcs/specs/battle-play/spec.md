## ADDED Requirements

### Requirement: Firing angles of the chosen unit
The table SHALL show where the weapons of the chosen unit, of any side, can fire: a ring for every direction, and an angle to the edge of the table for the rest. It MUST use the same rules as shots, and follow the unit while it is moved or turned.
Angles with only machine guns MUST have another stroke. It does not say whether the unit sees a target or reaches it.

#### Scenario: Assault gun
- **WHEN** a player chooses a vehicle whose gun is in the hull
- **THEN** its frontal angle of 90 degrees is shown

#### Scenario: Tank with a machine gun in the hull
- **WHEN** a player chooses a tank with a turret
- **THEN** a ring is shown for the turret, and a frontal angle with another stroke for the machine gun

#### Scenario: Turret that has fired
- **WHEN** the main gun of a KV-1 has fired to one side
- **THEN** the angle of the machine gun in the rear of its turret is only the opposite side

### Requirement: Firing angles can be hidden
A button over the table SHALL show and hide the firing angles, and the choice MUST be remembered. They MUST NOT get in the way of the pointer.

#### Scenario: Hidden by the player
- **WHEN** a player hides them and opens the battle again
- **THEN** choosing a unit does not show them
