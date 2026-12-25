## MODIFIED Requirements

### Requirement: Organisation is recovered in the command phase
Lost organisation SHALL go from 0 to 6. In its command phase a unit rolls a D6 for every two lost points, rounded up, and recovers a point for each of those that reach its recover value, but MUST NOT go
below its lost hit points in infantry. A unit with 6 points lost MUST NOT shoot or move closer to an enemy in sight.

#### Scenario: Squad with casualties
- **WHEN** a squad with 3 hit points and 4 points of organisation lost recovers organisation with the best rolls
- **THEN** it still has 3 points lost

#### Scenario: Pinned squad
- **WHEN** a squad has lost 6 points of organisation without casualties
- **THEN** it rolls three dice, and has at least 3 points lost after its command phase

#### Scenario: Squad in command
- **WHEN** a squad that recovers with 3+ is 24 inches from the HQ of its company, which has a radio
- **THEN** each of its dice recovers a point with 2 or more

#### Scenario: Shaken command
- **WHEN** the only HQ near a squad fails its morale in the same command phase
- **THEN** the squad recovers without the bonus

#### Scenario: Tank beside a command of infantry
- **WHEN** a tank recovers organisation next to a friendly HQ of infantry
- **THEN** it recovers with the value of its profile

## ADDED Requirements

### Requirement: Units in command recover better
Units in command SHALL add 1 to each recovery die of their command phase, and a 1 MUST always fail. A unit is in command when another friendly unit with the HQ ability is on the table at its distance or less, between centres, without being shaken nor having lost 6 points.
An HQ that is a vehicle helps vehicles, and any other helps infantry and towed weapons. Several MUST NOT add up, and the dice of the action Reorganise MUST NOT have this bonus.

#### Scenario: Command tank
- **WHEN** a tank recovers organisation near the command tank of a company
- **THEN** it has the bonus

### Requirement: HQ is an ability of a place
A unit SHALL have the HQ ability only by its place in its company when the battle starts, and never by its profile. Its distance is 12 inches, or 24 for the HQ of a company whose unit has a radio.

#### Scenario: Free list
- **WHEN** a unit of the HQ kind fights in a free list
- **THEN** it does not have others in command

#### Scenario: HQ of a section with a radio
- **WHEN** a unit with a radio is the HQ of a section
- **THEN** its distance is 12 inches
