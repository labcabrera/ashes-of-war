## MODIFIED Requirements

### Requirement: Organisation is recovered in the command phase
Lost organisation SHALL go from 0 to 6. In its command phase a unit rolls a D6 for each lost point and recovers those that reach its recover value, but MUST NOT go
below its lost hit points in infantry. A unit with 6 points lost MUST NOT shoot or move closer to an enemy in sight.

Infantry and towed weapons in command SHALL add 1 to each of these dice, and a 1 MUST always fail. A unit is in command when another friendly unit with a command keyword is on
the table at its distance or less, between centres, without being shaken nor having lost 6 points. Several commands MUST NOT add up, and the dice of the action Reorganise MUST NOT have this bonus.

#### Scenario: Squad with casualties
- **WHEN** a squad with 3 hit points lost recovers organisation with the best rolls
- **THEN** it still has 3 points lost

#### Scenario: Squad in command
- **WHEN** a squad that recovers with 3+ is 16 inches from a friendly unit with `hq-3-16` in its command phase
- **THEN** each of its dice recovers a point with 2 or more

#### Scenario: Shaken command
- **WHEN** the only command near a squad fails its morale in the same command phase
- **THEN** the squad recovers without the bonus

#### Scenario: Tank beside a command of infantry
- **WHEN** a tank recovers organisation next to a friendly command unit
- **THEN** it recovers with the value of its profile
